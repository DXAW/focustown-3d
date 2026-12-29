import { NextResponse } from 'next/server';
import { getQrSession } from '@/lib/qrSessionStore';

export const dynamic = 'force-dynamic';

/** PC 端轮询二维码状态：pending → scanned → confirmed / cancelled / expired */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ticket = url.searchParams.get('ticket') || '';
  if (!ticket) {
    return NextResponse.json({ ok: false, status: 'expired' }, { status: 400 });
  }

  const sess = await getQrSession(ticket);
  if (!sess) {
    return NextResponse.json({ ok: true, status: 'expired', remainingSec: 0 });
  }

  const remainingSec = Math.max(0, Math.floor((sess.expiresAt - Date.now()) / 1000));
  if (remainingSec <= 0 && sess.status !== 'confirmed' && sess.status !== 'claimed') {
    return NextResponse.json({ ok: true, status: 'expired', remainingSec: 0 });
  }

  return NextResponse.json({
    ok: true,
    status: sess.status,
    nickname: sess.nickname ?? null,
    remainingSec,
  });
}
