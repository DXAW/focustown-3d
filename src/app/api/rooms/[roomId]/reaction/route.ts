import { NextResponse } from 'next/server';
import { getRoomHub, sanitizeRoomId } from '@/lib/roomHub';
import type { ReactionEvent } from '@/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** 广播真人玩家之间的实时互动（送冰美式 / 拍一拍加油 / 组队专注光束） */
export async function POST(request: Request, context: { params: { roomId: string } }) {
  const roomId = sanitizeRoomId(context.params.roomId);
  const hub = getRoomHub();

  try {
    const body = (await request.json()) as { event?: ReactionEvent };
    const ev = body.event;
    if (!ev || !ev.fromId || !ev.toId || !ev.type) {
      return NextResponse.json({ ok: false, error: 'invalid reaction' }, { status: 400 });
    }
    hub.broadcastReaction(roomId, ev);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'bad json' }, { status: 400 });
  }
}
