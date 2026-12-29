import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getQrSession, updateQrSession } from '@/lib/qrSessionStore';

export const dynamic = 'force-dynamic';

/** 手机微信点击「确认登录电脑端」或「取消登录」 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      ticket?: string;
      action?: 'confirm' | 'cancel';
      nickname?: string;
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
    const rawDevice = String(body.deviceId || '').trim();
    // 手机微信端绑定稳定身份哈希，确保同一部手机微信每次扫码都回到同一个 GCP Firestore 账号
    const identitySource = rawDevice ? `wx_phone::${rawDevice}` : `wx_name::${cleanName.toLowerCase()}`;
    const openid = `wx_scan_${crypto.createHash('sha256').update(identitySource).digest('hex').slice(0, 18)}`;

    await updateQrSession(ticket, {
      status: 'confirmed',
      openid,
      nickname: cleanName,
      confirmedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, status: 'confirmed', nickname: cleanName, openid });
  } catch {
    return NextResponse.json({ ok: false, error: '确认请求异常，请重试' }, { status: 400 });
  }
}
