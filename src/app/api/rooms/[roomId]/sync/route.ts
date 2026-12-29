import { NextResponse } from 'next/server';
import { getRoomHub, sanitizeRoomId } from '@/lib/roomHub';
import type { RoomOccupant } from '@/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * 同步当前玩家在线状态（入座、沙发位、换装、专注计时、状态标签）或安全离场，
 * 并同步返回房间内最新真人快照作为 SSE 之外的双重保底。
 */
export async function POST(request: Request, context: { params: { roomId: string } }) {
  const roomId = sanitizeRoomId(context.params.roomId);
  const hub = getRoomHub();

  try {
    const body = (await request.json()) as
      | { action?: 'upsert'; occupant?: RoomOccupant }
      | { action: 'leave'; userId?: string };

    if (body.action === 'leave') {
      if (body.userId && typeof body.userId === 'string') {
        const occupants = hub.removeOccupant(roomId, body.userId.slice(0, 64));
        return NextResponse.json({ ok: true, occupants });
      }
      return NextResponse.json({ ok: true, occupants: hub.getSnapshot(roomId) });
    }

    const occ = body.occupant;
    if (!occ || typeof occ.userId !== 'string' || !occ.userId) {
      return NextResponse.json({ ok: false, error: 'invalid occupant' }, { status: 400 });
    }

    const sanitized: RoomOccupant = {
      userId: occ.userId.slice(0, 64),
      nickname: (occ.nickname || '深夜旅人').slice(0, 16),
      seatIndex: typeof occ.seatIndex === 'number' ? occ.seatIndex : -1,
      statusTag: (occ.statusTag || '专注中').slice(0, 16),
      focusState: occ.focusState === 'focusing' || occ.focusState === 'break' ? occ.focusState : 'idle',
      timerEndsAt: typeof occ.timerEndsAt === 'number' ? occ.timerEndsAt : null,
      avatar: occ.avatar,
      teamGroupId: occ.teamGroupId ?? null,
      region: typeof occ.region === 'string' ? occ.region.slice(0, 8) : '🇨🇳',
      isBot: false,
    };

    const occupants = hub.upsertOccupant(roomId, sanitized);
    return NextResponse.json({ ok: true, occupants, onlineCount: Object.keys(occupants).length });
  } catch {
    return NextResponse.json({ ok: false, error: 'bad json' }, { status: 400 });
  }
}
