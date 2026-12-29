import crypto from 'node:crypto';

export interface WeChatSessionPayload {
  openid: string;
  unionid?: string;
  nickname: string;
  avatarUrl?: string;
  createdAt: string;
  exp: number;
}

export const WX_SESSION_COOKIE = 'focustown_wx_session';
export const WX_STATE_COOKIE = 'focustown_wx_state';

export function getWeChatConfig() {
  const appId = process.env.WECHAT_APP_ID?.trim() || '';
  const appSecret = process.env.WECHAT_APP_SECRET?.trim() || '';
  const mpAppId = process.env.WECHAT_MP_APP_ID?.trim() || appId;
  const sessionSecret = process.env.WECHAT_SESSION_SECRET?.trim() || appSecret || 'focustown-dev-wechat-secret';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '') || '';
  return {
    appId,
    appSecret,
    mpAppId,
    sessionSecret,
    siteUrl,
    configured: Boolean(appId && appSecret),
  };
}

export function signWeChatSession(payload: WeChatSessionPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyWeChatSession(token: string | undefined, secret: string): WeChatSessionPayload | null {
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
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as WeChatSessionPayload;
    if (!parsed.openid || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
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
