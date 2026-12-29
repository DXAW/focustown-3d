import type { ReactionEvent, RoomOccupant } from '@/types';

type HubEvent =
  | { type: 'sync'; occupants: Record<string, RoomOccupant>; serverTime: number }
  | { type: 'reaction'; event: ReactionEvent };

type Listener = (ev: HubEvent) => void;

interface RoomBucket {
  occupants: Map<string, { occ: RoomOccupant; seenAt: number }>;
  listeners: Set<Listener>;
}

const STALE_MS = 28_000;

class RoomHub {
  private rooms = new Map<string, RoomBucket>();
  private sweepTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.sweepTimer = setInterval(() => this.pruneAll(), 8_000);
    if (typeof this.sweepTimer.unref === 'function') this.sweepTimer.unref();
  }

  private getRoom(roomId: string): RoomBucket {
    const key = sanitizeRoomId(roomId);
    let bucket = this.rooms.get(key);
    if (!bucket) {
      bucket = { occupants: new Map(), listeners: new Set() };
      this.rooms.set(key, bucket);
    }
    return bucket;
  }

  private snapshotOf(bucket: RoomBucket): Record<string, RoomOccupant> {
    const now = Date.now();
    const out: Record<string, RoomOccupant> = {};
    bucket.occupants.forEach((entry, id) => {
      if (now - entry.seenAt <= STALE_MS) {
        out[id] = entry.occ;
      }
    });
    return out;
  }

  private broadcast(bucket: RoomBucket, ev: HubEvent) {
    bucket.listeners.forEach((fn) => {
      try {
        fn(ev);
      } catch {
        // ignore broken subscriber stream
      }
    });
  }

  private pruneAll() {
    const now = Date.now();
    this.rooms.forEach((bucket, roomId) => {
      let removed = false;
      bucket.occupants.forEach((entry, id) => {
        if (now - entry.seenAt > STALE_MS) {
          bucket.occupants.delete(id);
          removed = true;
        }
      });
      if (removed) {
        this.broadcast(bucket, { type: 'sync', occupants: this.snapshotOf(bucket), serverTime: now });
      }
      if (bucket.occupants.size === 0 && bucket.listeners.size === 0) {
        this.rooms.delete(roomId);
      }
    });
  }

  getSnapshot(roomId: string): Record<string, RoomOccupant> {
    return this.snapshotOf(this.getRoom(roomId));
  }

  upsertOccupant(roomId: string, occ: RoomOccupant): Record<string, RoomOccupant> {
    const bucket = this.getRoom(roomId);
    const prev = bucket.occupants.get(occ.userId);
    const now = Date.now();
    const changed = !prev || JSON.stringify(prev.occ) !== JSON.stringify(occ);
    bucket.occupants.set(occ.userId, { occ: { ...occ, isBot: false }, seenAt: now });
    const snap = this.snapshotOf(bucket);
    if (changed) {
      this.broadcast(bucket, { type: 'sync', occupants: snap, serverTime: now });
    }
    return snap;
  }

  removeOccupant(roomId: string, userId: string): Record<string, RoomOccupant> {
    const bucket = this.getRoom(roomId);
    const existed = bucket.occupants.delete(userId);
    const snap = this.snapshotOf(bucket);
    if (existed) {
      this.broadcast(bucket, { type: 'sync', occupants: snap, serverTime: Date.now() });
    }
    return snap;
  }

  broadcastReaction(roomId: string, event: ReactionEvent) {
    const bucket = this.getRoom(roomId);
    this.broadcast(bucket, { type: 'reaction', event });
  }

  subscribe(roomId: string, listener: Listener): () => void {
    const bucket = this.getRoom(roomId);
    bucket.listeners.add(listener);
    return () => {
      bucket.listeners.delete(listener);
      if (bucket.occupants.size === 0 && bucket.listeners.size === 0) {
        this.rooms.delete(sanitizeRoomId(roomId));
      }
    };
  }
}

export function sanitizeRoomId(raw: string): string {
  return (raw || 'public').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'public';
}

const globalHub = globalThis as unknown as { __focustownRoomHub?: RoomHub };

export function getRoomHub(): RoomHub {
  if (!globalHub.__focustownRoomHub) {
    globalHub.__focustownRoomHub = new RoomHub();
  }
  return globalHub.__focustownRoomHub;
}
