'use client';
import { useMemo } from 'react';
import type { RoomOccupant, UserFocusState } from '@/types';
import { useRoomStore } from './useRoomStore';
import { useUserStore } from './useUserStore';
import { useTimerStore, type TimerPhase } from './useTimerStore';

type RoomSlice = Pick<ReturnType<typeof useRoomStore.getState>, 'remote' | 'bots' | 'mySeat' | 'previewAvatar' | 'teamId' | 'wardrobeOpen'>;

export function toFocusState(phase: TimerPhase, paused: boolean): UserFocusState {
  if (phase === 'focus' && !paused) return 'focusing';
  if (phase === 'break') return 'break';
  return 'idle';
}

export function buildSelf(room: RoomSlice): RoomOccupant {
  const u = useUserStore.getState();
  const t = useTimerStore.getState();
  return {
    userId: u.userId,
    nickname: u.nickname,
    seatIndex: room.mySeat ?? -1,
    statusTag: u.statusTag,
    focusState: toFocusState(t.phase, t.paused),
    timerEndsAt: t.paused ? null : t.endsAt,
    avatar: room.wardrobeOpen && room.previewAvatar ? room.previewAvatar : u.avatar,
    teamGroupId: room.teamId,
    region: u.region,
  };
}

/** 非 React 场景使用：所有在线成员（含自己、远端真人、Bot） */
export function selectAllOccupants(room: RoomSlice): RoomOccupant[] {
  const self = buildSelf(room);
  const remote = Object.values(room.remote).filter((o) => o.userId !== self.userId);
  return [self, ...remote, ...room.bots];
}

/** React Hook：已落座的全部角色 */
export function useSeatedOccupants(): RoomOccupant[] {
  const remote = useRoomStore((s) => s.remote);
  const bots = useRoomStore((s) => s.bots);
  const mySeat = useRoomStore((s) => s.mySeat);
  const previewAvatar = useRoomStore((s) => s.previewAvatar);
  const wardrobeOpen = useRoomStore((s) => s.wardrobeOpen);
  const teamId = useRoomStore((s) => s.teamId);
  const userId = useUserStore((s) => s.userId);
  const nickname = useUserStore((s) => s.nickname);
  const avatar = useUserStore((s) => s.avatar);
  const statusTag = useUserStore((s) => s.statusTag);
  const region = useUserStore((s) => s.region);
  const phase = useTimerStore((s) => s.phase);
  const paused = useTimerStore((s) => s.paused);
  const endsAt = useTimerStore((s) => s.endsAt);

  return useMemo(() => {
    const self: RoomOccupant = {
      userId,
      nickname,
      seatIndex: mySeat ?? -1,
      statusTag,
      focusState: toFocusState(phase, paused),
      timerEndsAt: paused ? null : endsAt,
      avatar: wardrobeOpen && previewAvatar ? previewAvatar : avatar,
      teamGroupId: teamId,
      region,
    };
    const list = [self, ...Object.values(remote).filter((o) => o.userId !== userId), ...bots];
    const taken = new Set<number>();
    return list.filter((o) => {
      if (o.seatIndex < 0 || taken.has(o.seatIndex)) return false;
      taken.add(o.seatIndex);
      return true;
    });
  }, [remote, bots, mySeat, previewAvatar, wardrobeOpen, teamId, userId, nickname, avatar, statusTag, region, phase, paused, endsAt]);
}
