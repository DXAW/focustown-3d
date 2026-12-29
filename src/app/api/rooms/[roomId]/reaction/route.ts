import { NextResponse } from 'next/server';
import { getRoomHub, sanitizeRoomId } from '@/lib/roomHub';
import { firestorePublishReaction } from '@/lib/roomFirestore';
import type { ReactionEvent } from '@/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** 广播真人玩家之间的实时互动（送冰美式 / 拍一拍加油 / 组队专注光束 / 静音小纸条） */
export async function POST(request: Request, context: { params: { roomId: string } }) {
  const roomId = sanitizeRoomId(context.params.roomId);
  const hub = getRoomHub();

  try {
    const body = (await request.json()) as { event?: ReactionEvent };
    const ev = body.event;
    if (!ev || !ev.fromId || !ev.toId || !ev.type) {
      return NextResponse.json({ ok: false, error: 'invalid reaction' }, { status: 400 });
    }
    const cleanEv: ReactionEvent = {
      ...ev,
      fromName: String(ev.fromName || '同桌').slice(0, 16),
      note: typeof ev.note === 'string' ? ev.note.trim().slice(0, 24) : undefined,
      at: typeof ev.at === 'number' ? ev.at : Date.now(),
    };
    hub.broadcastReaction(roomId, cleanEv);
    void firestorePublishReaction(roomId, cleanEv);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'bad json' }, { status: 400 });
  }
}
