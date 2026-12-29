import { NextResponse } from 'next/server';
import { getQrSession, updateQrSession } from '@/lib/qrSessionStore';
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
 * PC 端在轮询到 status === 'confirmed' 后调用本接口：
 * - 核销一次性二维码 Ticket（防重放）
 * - 自动从 GCP Cloud Firestore / 服务端持久库读取或创建微信账号全量档案
 * - 签发 30 天 HttpOnly 安全 Cookie，PC 端即刻自动登录落座
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      ticket?: string;
      guestSnapshot?: Partial<PersistedUserSnapshot>;
    };
    const ticket = String(body.ticket || '').trim();
    const sess = await getQrSession(ticket);
    if (!sess || Date.now() > sess.expiresAt) {
      return NextResponse.json({ ok: false, error: '二维码已过期，请刷新重扫' }, { status: 410 });
    }
    if (sess.status !== 'confirmed' || !sess.openid) {
      return NextResponse.json({ ok: false, error: '请先在手机微信中点击确认登录' }, { status: 409 });
    }

    // 一次性核销
    await updateQrSession(ticket, { status: 'claimed' });

    const openid = sess.openid;
    const nickname = sess.nickname || '微信旅人';
    const accountKey = `wx:${sess.unionid || openid}`;
    const existing = await getPersistedAccount(accountKey);
    const nowIso = new Date().toISOString();
    const userId = existing?.userId || `wx_${openid.slice(-10)}`;

    let isNew = false;
    let finalSnapshot: PersistedUserSnapshot;
    let persistedTo: StorageBackendKind = 'server_file';

    if (existing) {
      finalSnapshot = existing.snapshot;
      // 若用户在手机端修改了微信昵称，顺手同步最新昵称
      if (nickname && nickname !== existing.nickname) {
        finalSnapshot = { ...finalSnapshot, nickname };
      }
      const saved = await savePersistedAccount({ ...existing, nickname, snapshot: finalSnapshot, updatedAt: nowIso });
      persistedTo = saved.persistedTo;
    } else {
      isNew = true;
      const base = makeDefaultSnapshot(nickname);
      const guest = body.guestSnapshot || {};
      const baseBeans = typeof guest.beans === 'number' ? guest.beans + 80 : base.beans;
      const baseTotalBeans = typeof guest.totalBeansEarned === 'number' ? guest.totalBeansEarned + 80 : base.totalBeansEarned;
      finalSnapshot = {
        ...base,
        ...guest,
        nickname,
        beans: baseBeans,
        totalBeansEarned: baseTotalBeans,
      };
      const saved = await savePersistedAccount({
        accountKey,
        userId,
        provider: 'wechat',
        wechatOpenId: openid,
        wechatUnionId: sess.unionid ?? null,
        nickname,
        avatarUrl: sess.avatarUrl ?? null,
        snapshot: finalSnapshot,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      persistedTo = saved.persistedTo;
    }

    const cfg = getWeChatConfig();
    const origin = resolveSiteOrigin(request, cfg.siteUrl);
    const createdAt = existing?.createdAt || nowIso;
    const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;

    const wxPayload: WeChatSessionPayload = {
      openid,
      unionid: sess.unionid,
      nickname: finalSnapshot.nickname,
      avatarUrl: sess.avatarUrl,
      createdAt,
      exp,
    };
    const unifiedPayload: UnifiedSessionPayload = {
      accountKey,
      userId,
      provider: 'wechat',
      nickname: finalSnapshot.nickname,
      openid,
      unionid: sess.unionid,
      avatarUrl: sess.avatarUrl,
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
    return NextResponse.json({ ok: false, error: '登录核销失败，请重试' }, { status: 500 });
  }
}
