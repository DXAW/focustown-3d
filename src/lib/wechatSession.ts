import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export interface WeChatSessionPayload {
  openid: string;
  unionid?: string;
  nickname: string;
  avatarUrl?: string;
  createdAt: string;
  exp: number;
}

export interface UnifiedSessionPayload {
  accountKey: string;
  userId: string;
  provider: 'wechat' | 'email';
  nickname: string;
  email?: string;
  openid?: string;
  unionid?: string;
  avatarUrl?: string;
  createdAt: string;
  exp: number;
}

export const WX_SESSION_COOKIE = 'focustown_wx_session';
export const WX_STATE_COOKIE = 'focustown_wx_state';
export const AUTH_SESSION_COOKIE = 'focustown_auth_session';

export function getWeChatConfig() {
  const appId = process.env.WECHAT_APP_ID?.trim() || '';
  const appSecret = process.env.WECHAT_APP_SECRET?.trim() || '';
  const mpAppId = process.env.WECHAT_MP_APP_ID?.trim() || appId;
  const miniAppId = process.env.WECHAT_MINIAPP_ID?.trim() || 'wx2c95d308fa28e09d';
  const miniAppSecret = process.env.WECHAT_MINIAPP_SECRET?.trim() || '';
  const sessionSecret =
    process.env.WECHAT_SESSION_SECRET?.trim() ||
    appSecret ||
    miniAppSecret ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    'focustown-dev-wechat-secret';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '') || '';
  return {
    appId,
    appSecret,
    mpAppId,
    miniAppId,
    miniAppSecret,
    sessionSecret,
    siteUrl,
    configured: Boolean(appId && appSecret),
    miniConfigured: Boolean(miniAppId && miniAppSecret),
  };
}

function signJson(payload: object, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyJson<T extends { exp?: number }>(token: string | undefined, secret: string): T | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signWeChatSession(payload: WeChatSessionPayload, secret: string): string {
  return signJson(payload, secret);
}

export function verifyWeChatSession(token: string | undefined, secret: string): WeChatSessionPayload | null {
  const p = verifyJson<WeChatSessionPayload>(token, secret);
  return p?.openid ? p : null;
}

export function signUnifiedSession(payload: UnifiedSessionPayload, secret: string): string {
  return signJson(payload, secret);
}

export function verifyUnifiedSession(token: string | undefined, secret: string): UnifiedSessionPayload | null {
  const p = verifyJson<UnifiedSessionPayload>(token, secret);
  return p?.accountKey && p?.userId ? p : null;
}

/** 从请求 Cookie 或 Bearer Token 读取已验签的统一登录会话（同时兼容 PC Web 与微信小程序） */
export function readRequestSession(request?: Request): UnifiedSessionPayload | null {
  const cfg = getWeChatConfig();
  if (request) {
    const authHeader = request.headers.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      const bearer = verifyUnifiedSession(authHeader.slice(7).trim(), cfg.sessionSecret);
      if (bearer) return bearer;
    }
  }
  const store = cookies();
  const unified = verifyUnifiedSession(store.get(AUTH_SESSION_COOKIE)?.value, cfg.sessionSecret);
  if (unified) return unified;
  const wx = verifyWeChatSession(store.get(WX_SESSION_COOKIE)?.value, cfg.sessionSecret);
  if (wx) {
    const keyId = wx.unionid || wx.openid;
    return {
      accountKey: `wx:${keyId}`,
      userId: `wx_${keyId.slice(-10)}`,
      provider: 'wechat',
      nickname: wx.nickname,
      openid: wx.openid,
      unionid: wx.unionid,
      avatarUrl: wx.avatarUrl,
      createdAt: wx.createdAt,
      exp: wx.exp,
    };
  }
  return null;
}

export function resolveSiteOrigin(request: Request, configuredSiteUrl: string): string {
  if (configuredSiteUrl) return configuredSiteUrl;
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.includes('localhost') ? 'http' : 'https');
    return `${proto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}
