import { NextResponse } from 'next/server';
import { getRoomHub, sanitizeRoomId } from '@/lib/roomHub';
import {
  firestoreListOccupants,
  firestoreRemoveOccupant,
  firestoreUpsertOccupant,
} from '@/lib/roomFirestore';
import type { RoomOccupant } from '@/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * 同步当前玩家在线状态（入座、沙发位、换装、专注计时、状态标签）或安全离场，
 * 在 GCP Cloud Run 上自动双写 Cloud Firestore，确保多实例扩容下跨容器实时同屏可见。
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
        const uid = body.userId.slice(0, 64);
        const localOcc = hub.removeOccupant(roomId, uid);
        await firestoreRemoveOccupant(roomId, uid);
        const cloudOcc = await firestoreListOccupants(roomId);
        const merged = cloudOcc ? { ...cloudOcc, ...localOcc } : localOcc;
        delete merged[uid];
        return NextResponse.json({ ok: true, occupants: merged });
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

    const localOcc = hub.upsertOccupant(roomId, sanitized);
    const syncedCloud = await firestoreUpsertOccupant(roomId, sanitized);
    const cloudOcc = syncedCloud ? await firestoreListOccupants(roomId) : null;
    const occupants = cloudOcc ? { ...cloudOcc, ...localOcc } : localOcc;
    return NextResponse.json({
      ok: true,
      occupants,
      onlineCount: Object.keys(occupants).length,
      crossInstance: syncedCloud,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'bad json' }, { status: 400 });
  }
}
