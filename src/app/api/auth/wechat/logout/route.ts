import { NextResponse } from 'next/server';
import { WX_SESSION_COOKIE, WX_STATE_COOKIE } from '@/lib/wechatSession';

export const dynamic = 'force-dynamic';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(WX_SESSION_COOKIE);
  res.cookies.delete(WX_STATE_COOKIE);
  return res;
}
