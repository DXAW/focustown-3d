import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getGcpAuth } from '@/lib/serverStore';

/**
 * 微信真扫码跨端登录会话存储（PC 生成二维码 ↔ 手机微信扫一扫确认）
 * - 在 GCP Cloud Run 上自动写入 Firestore `focustown_qr_sessions` 集合，支持多实例跨容器实时同步
 * - 本地环境自动落盘 /tmp/focustown-data/qr-sessions.json（5 分钟自动过期）
 */

export type QrSessionStatus = 'pending' | 'scanned' | 'confirmed' | 'cancelled' | 'claimed';

export interface QrLoginSession {
  ticket: string;
  status: QrSessionStatus;
  createdAt: string;
  expiresAt: number;
  openid?: string;
  unionid?: string;
  nickname?: string;
  avatarUrl?: string;
  scannedAt?: string;
  confirmedAt?: string;
}

const QR_COLLECTION = 'focustown_qr_sessions';
const FIRESTORE_DATABASE = process.env.GCP_FIRESTORE_DATABASE?.trim() || '(default)';
const DATA_DIR = process.env.FOCUSTOWN_DATA_DIR || '/tmp/focustown-data';
const QR_FILE = path.join(DATA_DIR, 'qr-sessions.json');
const QR_TTL_MS = 5 * 60 * 1000; // 5 分钟有效

declare global {
  // eslint-disable-next-line no-var
  var __focustownQrCache: Record<string, QrLoginSession> | undefined;
}

async function readLocalQr(): Promise<Record<string, QrLoginSession>> {
  if (globalThis.__focustownQrCache) return globalThis.__focustownQrCache;
  try {
    const raw = await fs.readFile(QR_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, QrLoginSession>;
    globalThis.__focustownQrCache = parsed && typeof parsed === 'object' ? parsed : {};
    return globalThis.__focustownQrCache;
  } catch {
    globalThis.__focustownQrCache = {};
    return globalThis.__focustownQrCache;
  }
}

async function writeLocalQr(map: Record<string, QrLoginSession>): Promise<void> {
  // 顺手清理超过 30 分钟的旧二维码记录，防止体积增长
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const k of Object.keys(map)) {
    if (map[k].expiresAt < cutoff) delete map[k];
  }
  globalThis.__focustownQrCache = map;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${QR_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(map), 'utf8');
    await fs.rename(tmp, QR_FILE);
  } catch {
    // ignore readonly fs
  }
}

function qrDocUrl(projectId: string, ticket: string): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(FIRESTORE_DATABASE)}/documents/${QR_COLLECTION}/${encodeURIComponent(ticket)}`;
}

async function firestoreSaveQr(sess: QrLoginSession): Promise<void> {
  const auth = await getGcpAuth();
  if (!auth) return;
  try {
    await fetch(qrDocUrl(auth.projectId, sess.ticket), {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${auth.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          ticket: { stringValue: sess.ticket },
          status: { stringValue: sess.status },
          payloadJson: { stringValue: JSON.stringify(sess) },
          expiresAt: { integerValue: String(sess.expiresAt) },
        },
      }),
      cache: 'no-store',
    });
  } catch {
    // fallback to local store
  }
}

async function firestoreLoadQr(ticket: string): Promise<QrLoginSession | null> {
  const auth = await getGcpAuth();
  if (!auth) return null;
  try {
    const res = await fetch(qrDocUrl(auth.projectId, ticket), {
      headers: { Authorization: `Bearer ${auth.token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const doc = (await res.json()) as { fields?: { payloadJson?: { stringValue?: string } } };
    const raw = doc.fields?.payloadJson?.stringValue;
    return raw ? (JSON.parse(raw) as QrLoginSession) : null;
  } catch {
    return null;
  }
}

export async function createQrSession(): Promise<QrLoginSession> {
  const ticket = crypto.randomBytes(12).toString('hex');
  const now = Date.now();
  const sess: QrLoginSession = {
    ticket,
    status: 'pending',
    createdAt: new Date(now).toISOString(),
    expiresAt: now + QR_TTL_MS,
  };
  await firestoreSaveQr(sess);
  const map = await readLocalQr();
  map[ticket] = sess;
  await writeLocalQr(map);
  return sess;
}

export async function getQrSession(ticket: string): Promise<QrLoginSession | null> {
  const clean = ticket.trim();
  if (!/^[a-f0-9]{16,48}$/i.test(clean)) return null;
  const remote = await firestoreLoadQr(clean);
  if (remote) return remote;
  const map = await readLocalQr();
  return map[clean] ?? null;
}

export async function updateQrSession(
  ticket: string,
  patch: Partial<Omit<QrLoginSession, 'ticket' | 'createdAt' | 'expiresAt'>>,
): Promise<QrLoginSession | null> {
  const existing = await getQrSession(ticket);
  if (!existing) return null;
  const next: QrLoginSession = { ...existing, ...patch };
  await firestoreSaveQr(next);
  const map = await readLocalQr();
  map[existing.ticket] = next;
  await writeLocalQr(map);
  return next;
}
