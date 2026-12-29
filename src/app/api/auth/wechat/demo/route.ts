import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  AUTH_SESSION_COOKIE,
  getWeChatConfig,
  resolveSiteOrigin,
  signUnifiedSession,
  signWeChatSession,
  WX_SESSION_COOKIE,
  type UnifiedSessionPayload,
  type WeChatSessionPayload,
} from '@/lib/wechatSession';
import {
  getPersistedAccount,
  makeDefaultSnapshot,
  savePersistedAccount,
  type PersistedUserSnapshot,
  type StorageBackendKind,
} from '@/lib/serverStore';

export const dynamic = 'force-dynamic';

/**
 * 微信快速体验登录（服务端真实落库 + 签发 30 天 HttpOnly Cookie）：
 * 即使尚未完成微信开放平台网站应用年审，依然能通过服务端数据库（GCP Firestore / 服务端持久库）持久化全部微信账号档案。
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      nickname?: string;
      openid?: string;
      snapshot?: Partial<PersistedUserSnapshot>;
    };
    const cleanName = String(body.nickname || '').trim().slice(0, 12) || '微信旅人';
    const rawOpenId = String(body.openid || '').trim();
    const digest = crypto.createHash('sha256').update(`wx_demo::${cleanName.toLowerCase()}`).digest('hex').slice(0, 18);
    const openid = rawOpenId || `wx_demo_${digest}`;
    const accountKey = `wx:${openid}`;

    const existing = await getPersistedAccount(accountKey);
    const nowIso = new Date().toISOString();
    const userId = existing?.userId || `wx_${openid.slice(-10)}`;

    let isNew = false;
    let finalSnapshot: PersistedUserSnapshot;
    let persistedTo: StorageBackendKind = 'server_file';

    if (existing) {
      finalSnapshot = existing.snapshot;
      // 更新最近登录时间
      const saved = await savePersistedAccount({ ...existing, updatedAt: nowIso });
      persistedTo = saved.persistedTo;
    } else {
      isNew = true;
      const base = makeDefaultSnapshot(cleanName);
      finalSnapshot = {
        ...base,
        ...(body.snapshot || {}),
        nickname: cleanName,
      };
      const saved = await savePersistedAccount({
        accountKey,
        userId,
        provider: 'wechat',
        wechatOpenId: openid,
        wechatUnionId: null,
        nickname: cleanName,
        snapshot: finalSnapshot,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      persistedTo = saved.persistedTo;
    }

    const cfg = getWeChatConfig();
    const origin = resolveSiteOrigin(request, cfg.siteUrl);
    const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const createdAt = existing?.createdAt || nowIso;

    const wxPayload: WeChatSessionPayload = {
      openid,
      nickname: finalSnapshot.nickname,
      createdAt,
      exp,
    };
    const unifiedPayload: UnifiedSessionPayload = {
      accountKey,
      userId,
      provider: 'wechat',
      nickname: finalSnapshot.nickname,
      openid,
      createdAt,
      exp,
    };

    const cookieOpts = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: origin.startsWith('https://'),
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    };

    const res = NextResponse.json({
      ok: true,
      isNew,
      userId,
      accountKey,
      createdAt,
      persistedTo,
      snapshot: finalSnapshot,
    });
    res.cookies.set(WX_SESSION_COOKIE, signWeChatSession(wxPayload, cfg.sessionSecret), cookieOpts);
    res.cookies.set(AUTH_SESSION_COOKIE, signUnifiedSession(unifiedPayload, cfg.sessionSecret), cookieOpts);
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: '微信登录请求解析失败' }, { status: 400 });
  }
}
