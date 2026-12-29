import { NextResponse } from 'next/server';
import { getQrSession, updateQrSession } from '@/lib/qrSessionStore';

export const dynamic = 'force-dynamic';

/** 手机微信扫码打开确认页时自动调用：将状态从 pending 更新为 scanned，PC 端即时提示「已扫码」 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { ticket?: string };
    const ticket = String(body.ticket || '').trim();
    const sess = await getQrSession(ticket);
    if (!sess || Date.now() > sess.expiresAt) {
      return NextResponse.json({ ok: false, status: 'expired', error: '二维码已过期，请在电脑端刷新后重扫' }, { status: 410 });
    }
    if (sess.status === 'claimed' || sess.status === 'confirmed') {
      return NextResponse.json({ ok: true, status: sess.status });
    }
    if (sess.status === 'cancelled') {
      return NextResponse.json({ ok: false, status: 'cancelled', error: '本次扫码登录已取消' }, { status: 409 });
    }

    const updated = await updateQrSession(ticket, {
      status: 'scanned',
      scannedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, status: updated?.status ?? 'scanned' });
  } catch {
    return NextResponse.json({ ok: false, error: '扫码状态同步失败' }, { status: 400 });
  }
}
