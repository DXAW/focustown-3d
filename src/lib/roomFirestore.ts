import { getGcpAuth } from '@/lib/serverStore';
import type { ReactionEvent, RoomOccupant } from '@/types';

/**
 * FocusTown 3D · GCP Cloud Firestore 跨实例全球多人房间同步引擎 (v23)
 * - 解决 Cloud Run 自动扩缩容至多容器实例时内存房间隔离的问题
 * - 每个在线真实用户独立写入 `focustown_rooms/{roomId}/occupants/{userId}`，零并发覆盖冲突
 * - 轻互动与静音传纸条写入 `focustown_rooms/{roomId}/reactions/{id}`，跨实例实时送达
 * - 无 GCP 凭据（如纯本地开发）时自动零耗时降级为单机内存 RoomHub
 */

const FIRESTORE_DATABASE = process.env.GCP_FIRESTORE_DATABASE?.trim() || '(default)';
const ROOMS_COLLECTION = 'focustown_rooms';
const OCCUPANT_TTL_MS = 45_000;
const REACTION_TTL_MS = 30_000;

function baseDocsUrl(projectId: string): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(FIRESTORE_DATABASE)}/documents`;
}

async function fetchJson(url: string, init: RequestInit, timeoutMs = 4500): Promise<Response | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, cache: 'no-store' });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 写入或更新当前房间内某位真实用户的实时状态至 Firestore */
export async function firestoreUpsertOccupant(roomId: string, occ: RoomOccupant): Promise<boolean> {
  const auth = await getGcpAuth();
  if (!auth) return false;
  const docUrl = `${baseDocsUrl(auth.projectId)}/${ROOMS_COLLECTION}/${encodeURIComponent(roomId)}/occupants/${encodeURIComponent(occ.userId)}`;
  const now = Date.now();
  const res = await fetchJson(docUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${auth.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        payloadJson: { stringValue: JSON.stringify({ ...occ, isBot: false }) },
        seenAt: { integerValue: String(now) },
      },
    }),
  });
  return !!res?.ok;
}

/** 玩家离场时从 Firestore 清除座位记录 */
export async function firestoreRemoveOccupant(roomId: string, userId: string): Promise<boolean> {
  const auth = await getGcpAuth();
  if (!auth) return false;
  const docUrl = `${baseDocsUrl(auth.projectId)}/${ROOMS_COLLECTION}/${encodeURIComponent(roomId)}/occupants/${encodeURIComponent(userId)}`;
  const res = await fetchJson(docUrl, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${auth.token}` },
  });
  return !!res?.ok;
}

/** 拉取房间内全实例活跃的真实玩家快照（自动过滤 45 秒未心跳的离线记录） */
export async function firestoreListOccupants(roomId: string): Promise<Record<string, RoomOccupant> | null> {
  const auth = await getGcpAuth();
  if (!auth) return null;
  const listUrl = `${baseDocsUrl(auth.projectId)}/${ROOMS_COLLECTION}/${encodeURIComponent(roomId)}/occupants?pageSize=40`;
  const res = await fetchJson(listUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${auth.token}` },
  });
  if (!res || !res.ok) return null;
  const data = (await res.json()) as {
    documents?: { fields?: { payloadJson?: { stringValue?: string }; seenAt?: { integerValue?: string } } }[];
  };
  const now = Date.now();
  const out: Record<string, RoomOccupant> = {};
  for (const doc of data.documents ?? []) {
    const seenAt = Number(doc.fields?.seenAt?.integerValue ?? 0);
    const raw = doc.fields?.payloadJson?.stringValue;
    if (!raw || now - seenAt > OCCUPANT_TTL_MS) continue;
    try {
      const occ = JSON.parse(raw) as RoomOccupant;
      if (occ?.userId) out[occ.userId] = { ...occ, isBot: false };
    } catch {
      // skip malformed
    }
  }
  return out;
}

/** 将轻互动 / 静音小纸条写入 Firestore，确保跨容器实例也能实时送达 */
export async function firestorePublishReaction(roomId: string, event: ReactionEvent): Promise<boolean> {
  const auth = await getGcpAuth();
  if (!auth) return false;
  const docUrl = `${baseDocsUrl(auth.projectId)}/${ROOMS_COLLECTION}/${encodeURIComponent(roomId)}/reactions/${encodeURIComponent(event.id)}`;
  const res = await fetchJson(docUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${auth.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        payloadJson: { stringValue: JSON.stringify(event) },
        at: { integerValue: String(event.at || Date.now()) },
      },
    }),
  });
  return !!res?.ok;
}

/** 读取最近 30 秒内的新互动事件（供跨实例 SSE 广播） */
export async function firestoreListRecentReactions(roomId: string, sinceMs: number): Promise<ReactionEvent[]> {
  const auth = await getGcpAuth();
  if (!auth) return [];
  const listUrl = `${baseDocsUrl(auth.projectId)}/${ROOMS_COLLECTION}/${encodeURIComponent(roomId)}/reactions?pageSize=25`;
  const res = await fetchJson(listUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${auth.token}` },
  });
  if (!res || !res.ok) return [];
  const data = (await res.json()) as {
    documents?: { fields?: { payloadJson?: { stringValue?: string }; at?: { integerValue?: string } } }[];
  };
  const cutoff = Math.max(sinceMs, Date.now() - REACTION_TTL_MS);
  const events: ReactionEvent[] = [];
  for (const doc of data.documents ?? []) {
    const at = Number(doc.fields?.at?.integerValue ?? 0);
    const raw = doc.fields?.payloadJson?.stringValue;
    if (!raw || at <= cutoff) continue;
    try {
      const ev = JSON.parse(raw) as ReactionEvent;
      if (ev?.id && ev?.type) events.push(ev);
    } catch {
      // ignore
    }
  }
  return events.sort((a, b) => a.at - b.at);
}
