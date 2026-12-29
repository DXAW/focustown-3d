'use client';
/**
 * 实时联机适配层（跨设备真联网）
 * - 优先：若配置了 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY → 使用 Supabase Realtime Presence + Broadcast（多实例全局同步）
 * - 默认（零配置开箱即用）：使用内置 Next.js 服务端实时联机枢纽（SSE 实时推送 + REST 心跳保底），支持不同手机、电脑跨设备实时看到彼此与互送咖啡/加油！
 */
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { ReactionEvent, RoomOccupant } from '@/types';

export interface RealtimeHandlers {
  onSync: (occupants: Record<string, RoomOccupant>) => void;
  onReaction: (ev: ReactionEvent) => void;
}

export interface RealtimeAdapter {
  kind: 'supabase' | 'server' | 'local';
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
  if (sb) return connectSupabase(sb, roomId, selfId, h);
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    return connectServer(roomId, selfId, h);
  }
  return connectLocal(roomId, selfId, h);
}

function connectServer(roomId: string, selfId: string, h: RealtimeHandlers): RealtimeAdapter {
  const safeRoom = encodeURIComponent(roomId || 'public');
  const streamUrl = `/api/rooms/${safeRoom}/stream?userId=${encodeURIComponent(selfId)}`;
  const syncUrl = `/api/rooms/${safeRoom}/sync`;
  const reactionUrl = `/api/rooms/${safeRoom}/reaction`;

  let latest: RoomOccupant | null = null;
  let lastSentJson = '';
  let debounceTimer: number | null = null;
  let closed = false;
  let es: EventSource | null = null;
  let reconnectTimer: number | null = null;

  const filterRemote = (all: Record<string, RoomOccupant>) => {
    const out: Record<string, RoomOccupant> = {};
    Object.values(all).forEach((o) => {
      if (o && o.userId && o.userId !== selfId) {
        out[o.userId] = { ...o, isBot: false };
      }
    });
    return out;
  };

  const pushState = async (force = false) => {
    if (closed || !latest) return;
    const serialized = JSON.stringify(latest);
    if (!force && serialized === lastSentJson) return;
    lastSentJson = serialized;
    try {
      const res = await fetch(syncUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert', occupant: latest }),
        keepalive: true,
      });
      if (res.ok) {
        const data = (await res.json()) as { occupants?: Record<string, RoomOccupant> };
        if (data.occupants && !closed) {
          h.onSync(filterRemote(data.occupants));
        }
      }
    } catch {
      // 网络抖动时由下次心跳自动重试
    }
  };

  const openStream = () => {
    if (closed || typeof EventSource === 'undefined') return;
    try {
      es?.close();
      es = new EventSource(streamUrl);
      es.onmessage = (e) => {
        if (closed) return;
        try {
          const msg = JSON.parse(e.data) as
            | { type: 'sync'; occupants: Record<string, RoomOccupant> }
            | { type: 'reaction'; event: ReactionEvent };
          if (msg.type === 'sync' && msg.occupants) {
            h.onSync(filterRemote(msg.occupants));
          } else if (msg.type === 'reaction' && msg.event && msg.event.fromId !== selfId) {
            h.onReaction(msg.event);
          }
        } catch {
          // ignore malformed event
        }
      };
      es.onerror = () => {
        if (closed) return;
        es?.close();
        es = null;
        if (reconnectTimer) window.clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(openStream, 3000);
      };
    } catch {
      // fallback to heartbeat polling automatically
    }
  };

  openStream();

  // 每 8 秒保活心跳 + 双向快照兜底（确保即使代理缓存 SSE 也能实时看见彼此）
  const heartbeat = window.setInterval(() => {
    void pushState(true);
  }, 8000);

  const sendLeave = () => {
    const payload = JSON.stringify({ action: 'leave', userId: selfId });
    try {
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(syncUrl, blob);
        return;
      }
      void fetch(syncUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true });
    } catch {
      // ignore
    }
  };

  window.addEventListener('pagehide', sendLeave);
  window.addEventListener('beforeunload', sendLeave);

  return {
    kind: 'server',
    track: (self) => {
      latest = self;
      if (debounceTimer) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void pushState(false);
      }, 180);
    },
    send: (ev) => {
      void fetch(reactionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: ev }),
      }).catch(() => undefined);
    },
    disconnect: () => {
      closed = true;
      if (debounceTimer) window.clearTimeout(debounceTimer);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      window.clearInterval(heartbeat);
      window.removeEventListener('pagehide', sendLeave);
      window.removeEventListener('beforeunload', sendLeave);
      es?.close();
      sendLeave();
    },
  };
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
