'use client';
/**
 * 实时联机适配层
 * - 若配置了 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY：使用 Supabase Realtime Presence + Broadcast，真实跨设备同步
 * - 否则降级为 BroadcastChannel：同一浏览器多标签页之间实时联机（便于本地演示），并配合 Mock Bot
 */
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { ReactionEvent, RoomOccupant } from '@/types';

export interface RealtimeHandlers {
  onSync: (occupants: Record<string, RoomOccupant>) => void;
  onReaction: (ev: ReactionEvent) => void;
}

export interface RealtimeAdapter {
  kind: 'supabase' | 'local';
  track: (self: RoomOccupant) => void;
  send: (ev: ReactionEvent) => void;
  disconnect: () => void;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
export function getSupabase() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY);
  return client;
}

export function connectRoom(roomId: string, selfId: string, h: RealtimeHandlers): RealtimeAdapter {
  const sb = getSupabase();
  return sb ? connectSupabase(sb, roomId, selfId, h) : connectLocal(roomId, selfId, h);
}

function connectSupabase(sb: SupabaseClient, roomId: string, selfId: string, h: RealtimeHandlers): RealtimeAdapter {
  const channel: RealtimeChannel = sb.channel(`focustown:${roomId}`, {
    config: { presence: { key: selfId }, broadcast: { self: false } },
  });
  let latest: RoomOccupant | null = null;
  let subscribed = false;

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<{ occ: RoomOccupant }>();
      const out: Record<string, RoomOccupant> = {};
      Object.values(state).forEach((metas) => {
        const m = metas[metas.length - 1];
        if (m?.occ && m.occ.userId !== selfId) out[m.occ.userId] = m.occ;
      });
      h.onSync(out);
    })
    .on('broadcast', { event: 'reaction' }, ({ payload }) => h.onReaction(payload as ReactionEvent))
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        subscribed = true;
        if (latest) void channel.track({ occ: latest });
      }
    });

  return {
    kind: 'supabase',
    track: (self) => {
      latest = self;
      if (subscribed) void channel.track({ occ: self });
    },
    send: (ev) => void channel.send({ type: 'broadcast', event: 'reaction', payload: ev }),
    disconnect: () => void sb.removeChannel(channel),
  };
}

type LocalMsg =
  | { t: 'hello'; from: string }
  | { t: 'state'; occ: RoomOccupant }
  | { t: 'leave'; id: string }
  | { t: 'reaction'; ev: ReactionEvent };

function connectLocal(roomId: string, selfId: string, h: RealtimeHandlers): RealtimeAdapter {
  if (typeof BroadcastChannel === 'undefined') {
    return { kind: 'local', track: () => undefined, send: () => undefined, disconnect: () => undefined };
  }
  const bc = new BroadcastChannel(`focustown:${roomId}`);
  const peers = new Map<string, { occ: RoomOccupant; seen: number }>();
  let latest: RoomOccupant | null = null;

  const emit = () => {
    const out: Record<string, RoomOccupant> = {};
    peers.forEach((p, id) => (out[id] = p.occ));
    h.onSync(out);
  };

  bc.onmessage = (e: MessageEvent<LocalMsg>) => {
    const m = e.data;
    if (m.t === 'hello' && latest) bc.postMessage({ t: 'state', occ: latest } satisfies LocalMsg);
    else if (m.t === 'state' && m.occ.userId !== selfId) {
      peers.set(m.occ.userId, { occ: m.occ, seen: Date.now() });
      emit();
    } else if (m.t === 'leave') {
      peers.delete(m.id);
      emit();
    } else if (m.t === 'reaction') h.onReaction(m.ev);
  };
  bc.postMessage({ t: 'hello', from: selfId } satisfies LocalMsg);

  const heartbeat = window.setInterval(() => {
    if (latest) bc.postMessage({ t: 'state', occ: latest } satisfies LocalMsg);
    const now = Date.now();
    let pruned = false;
    peers.forEach((p, id) => {
      if (now - p.seen > 12000) {
        peers.delete(id);
        pruned = true;
      }
    });
    if (pruned) emit();
  }, 4000);

  const onUnload = () => bc.postMessage({ t: 'leave', id: selfId } satisfies LocalMsg);
  window.addEventListener('beforeunload', onUnload);

  return {
    kind: 'local',
    track: (self) => {
      latest = self;
      bc.postMessage({ t: 'state', occ: self } satisfies LocalMsg);
    },
    send: (ev) => bc.postMessage({ t: 'reaction', ev } satisfies LocalMsg),
    disconnect: () => {
      onUnload();
      window.removeEventListener('beforeunload', onUnload);
      clearInterval(heartbeat);
      bc.close();
    },
  };
}
