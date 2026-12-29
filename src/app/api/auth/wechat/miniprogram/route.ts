import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getWeChatConfig, signUnifiedSession, type UnifiedSessionPayload } from '@/lib/wechatSession';
import {
  getPersistedAccount,
  makeDefaultSnapshot,
  savePersistedAccount,
  type PersistedUserSnapshot,
  type StorageBackendKind,
} from '@/lib/serverStore';

export const dynamic = 'force-dynamic';

/**
 * 微信小程序 wx.login() 一键登录与云端数据互通接口：
 * - 小程序端传入 wx.login() 获取的 code，服务端调用微信 jscode2session 换取真实 openid/unionid
 * - 与 PC Web 端共用同一套 GCP Cloud Firestore（focustown_accounts）云端数据，返回 Bearer Token
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code?: string;
      nickname?: string;
      avatarUrl?: string;
      snapshot?: Partial<PersistedUserSnapshot>;
    };
    const code = String(body.code || '').trim();
    if (!code) {
      return NextResponse.json({ ok: false, error: '缺少微信小程序 wx.login() 返回的 code' }, { status: 400 });
    }

    const cfg = getWeChatConfig();
    let openid = '';
    let unionid: string | undefined;
    let mode: 'live' | 'demo' = 'demo';

    if (cfg.miniConfigured) {
      const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${encodeURIComponent(cfg.miniAppId)}&secret=${encodeURIComponent(cfg.miniAppSecret)}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
      const wxRes = await fetch(url, { cache: 'no-store' });
      const wxData = (await wxRes.json()) as { openid?: string; unionid?: string; errcode?: number; errmsg?: string };
      if (!wxData.openid) {
        return NextResponse.json(
          { ok: false, error: `微信凭证校验失败：${wxData.errmsg || wxData.errcode || 'unknown'}` },
          { status: 401 },
        );
      }
      openid = wxData.openid;
      unionid = wxData.unionid;
      mode = 'live';
    } else {
      // 未配置 WECHAT_MINIAPP_SECRET 时，使用稳定哈希模拟 openid 方便联调测试
      openid = `wx_mp_${crypto.createHash('sha256').update(code).digest('hex').slice(0, 18)}`;
    }

    const identityKey = unionid || openid;
    const accountKey = `wx:${identityKey}`;
    const existing = await getPersistedAccount(accountKey);
    const nowIso = new Date().toISOString();
    const userId = existing?.userId || `wx_${identityKey.slice(-10)}`;
    const cleanName = String(body.nickname || '').trim().slice(0, 12) || existing?.nickname || '微信自习生';

    let finalSnapshot: PersistedUserSnapshot;
    let isNew = false;
    let persistedTo: StorageBackendKind = 'server_file';

    if (existing) {
      finalSnapshot = existing.snapshot;
      const saved = await savePersistedAccount({ ...existing, updatedAt: nowIso });
      persistedTo = saved.persistedTo;
    } else {
      isNew = true;
      finalSnapshot = {
        ...makeDefaultSnapshot(cleanName),
        ...(body.snapshot || {}),
        nickname: cleanName,
      };
      const saved = await savePersistedAccount({
        accountKey,
        userId,
        provider: 'wechat',
        wechatOpenId: openid,
        wechatUnionId: unionid ?? null,
        nickname: cleanName,
        avatarUrl: body.avatarUrl ?? null,
        snapshot: finalSnapshot,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      persistedTo = saved.persistedTo;
    }

    const payload: UnifiedSessionPayload = {
      accountKey,
      userId,
      provider: 'wechat',
      nickname: finalSnapshot.nickname,
      openid,
      unionid,
      avatarUrl: body.avatarUrl ?? existing?.avatarUrl ?? undefined,
      createdAt: existing?.createdAt || nowIso,
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };

    const token = signUnifiedSession(payload, cfg.sessionSecret);
    return NextResponse.json({
      ok: true,
      mode,
      isNew,
      token,
      userId,
      accountKey,
      openid,
      unionid: unionid ?? null,
      persistedTo,
      snapshot: finalSnapshot,
    });
  } catch {
    return NextResponse.json({ ok: false, error: '小程序登录服务异常' }, { status: 500 });
  }
}
