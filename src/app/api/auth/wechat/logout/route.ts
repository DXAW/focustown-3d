import { NextResponse } from 'next/server';
import { AUTH_SESSION_COOKIE, WX_SESSION_COOKIE, WX_STATE_COOKIE } from '@/lib/wechatSession';

export const dynamic = 'force-dynamic';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(WX_SESSION_COOKIE);
  res.cookies.delete(WX_STATE_COOKIE);
  res.cookies.delete(AUTH_SESSION_COOKIE);
  return res;
}
