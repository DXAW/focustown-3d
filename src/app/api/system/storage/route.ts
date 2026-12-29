import { NextResponse } from 'next/server';
import { getStorageStatusAsync } from '@/lib/serverStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = await getStorageStatusAsync();
  return NextResponse.json({
    ok: true,
    ...status,
  });
}
