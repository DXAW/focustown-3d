import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getQrSession, updateQrSession } from '@/lib/qrSessionStore';
import { exchangeMiniProgramCode } from '@/lib/wechatMiniApi';

export const dynamic = 'force-dynamic';

/**
 * 手机微信 / 微信小程序点击「确认登录电脑端」或「取消登录」：
 * - 微信小程序端传入 wx.login() 获得的真实 code → 服务端调用腾讯官方 sns/jscode2session 换取真实微信 openid & unionid！
 * - 网页扫码回退模式则使用手机微信本机稳定身份 ID。
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      ticket?: string;
      action?: 'confirm' | 'cancel';
      code?: string; // 微信小程序 wx.login() 真实登录凭证
      nickname?: string;
      avatarUrl?: string;
      deviceId?: string;
    };
    const ticket = String(body.ticket || '').trim();
    const action = body.action === 'cancel' ? 'cancel' : 'confirm';

    const sess = await getQrSession(ticket);
    if (!sess || Date.now() > sess.expiresAt) {
      return NextResponse.json({ ok: false, error: '二维码已过期，请在电脑端点击刷新后重扫' }, { status: 410 });
    }
    if (sess.status === 'claimed') {
      return NextResponse.json({ ok: true, status: 'claimed' });
    }

    if (action === 'cancel') {
      await updateQrSession(ticket, { status: 'cancelled' });
      return NextResponse.json({ ok: true, status: 'cancelled' });
    }

    const cleanName = String(body.nickname || '').trim().slice(0, 12) || '微信旅人';
    const wxCode = String(body.code || '').trim();
    let openid = '';
    let unionid: string | undefined;
    let verifiedWeChat = false;

    if (wxCode) {
      // 真实微信小程序 wx.login() 凭证 → 腾讯官方换取真实微信 OpenID！
      const exchanged = await exchangeMiniProgramCode(wxCode);
      if (!exchanged.ok) {
        return NextResponse.json({ ok: false, error: exchanged.error }, { status: 401 });
      }
      openid = exchanged.openid;
      unionid = exchanged.unionid;
      verifiedWeChat = true;
    } else {
      const rawDevice = String(body.deviceId || '').trim();
      const identitySource = rawDevice ? `wx_phone::${rawDevice}` : `wx_name::${cleanName.toLowerCase()}`;
      openid = `wx_scan_${crypto.createHash('sha256').update(identitySource).digest('hex').slice(0, 18)}`;
    }

    await updateQrSession(ticket, {
      status: 'confirmed',
      openid,
      unionid,
      nickname: cleanName,
      avatarUrl: typeof body.avatarUrl === 'string' && body.avatarUrl ? body.avatarUrl : undefined,
      confirmedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      status: 'confirmed',
      verifiedWeChat,
      nickname: cleanName,
      openid,
    });
  } catch {
    return NextResponse.json({ ok: false, error: '确认请求异常，请重试' }, { status: 400 });
  }
}
