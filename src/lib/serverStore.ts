import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * FocusTown 3D 统一服务端持久化引擎 (v18 · 原生支持 GCP Cloud Firestore)
 * 自动按优先级选择最佳持久化后端，同时支撑「微信扫码 / 微信内授权 / 微信小程序 / 邮箱账号」全量数据持久化：
 * 1. GCP Cloud Firestore（首选，推荐用于 Cloud Run）：
 *    - 部署在 GCP Cloud Run 上时，自动通过内置 Metadata Server 免密认证，零配置、免填密钥！
 *    - 本地开发或其他云主机也可通过配置 GCP_SERVICE_ACCOUNT_JSON（服务账号密钥 JSON）直连同一套 Firestore。
 * 2. Supabase PostgreSQL（可选备选）：若配置 NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY 则自动启用。
 * 3. 服务端本地持久文件（开发 / 降级兜底）：自动落盘至 FOCUSTOWN_DATA_DIR（默认 /tmp/focustown-data）。
 */

export type StorageBackendKind = 'gcp_firestore' | 'supabase_postgres' | 'server_file';

export interface PersistedUserSnapshot {
  nickname: string;
  region: string;
  statusTag: string;
  avatar: Record<string, unknown>;
  beans: number;
  totalBeansEarned: number;
  unlocked: string[];
  sessions: unknown[];
  books: unknown[];
  preferredTheme: string;
  petBond: number;
  petName: string;
  checkInDates?: string[];
  lastCheckInDate?: string;
  claimedQuests?: string[];
  visitedThemes?: string[];
  journalEntries?: Record<string, { mood: string; note: string; updatedAt: string }>;
  todos?: unknown[];
  activePlan?: unknown | null;
}

export interface PersistedAccountRecord {
  accountKey: string; // e.g. "wx:<openid>" or "email@example.com"
  userId: string;
  provider: 'wechat' | 'email';
  email?: string | null;
  wechatOpenId?: string | null;
  wechatUnionId?: string | null;
  nickname: string;
  avatarUrl?: string | null;
  passwordSalt?: string | null;
  passwordHash?: string | null;
  snapshot: PersistedUserSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface StorageStatusReport {
  backend: StorageBackendKind;
  gcpDetected: boolean;
  gcpProjectId: string | null;
  gcpFirestoreReady: boolean;
  gcpFirestoreDatabase: string;
  gcpFirestoreHint: string | null;
  supabaseConfigured: boolean;
  supabaseServiceRole: boolean;
  wechatWebConfigured: boolean;
  wechatMiniConfigured: boolean;
  dataDir: string;
}

// ==================== 1. GCP Cloud Firestore 零依赖免密直连层 ====================
interface GcpTokenCache {
  token: string;
  projectId: string;
  expiresAt: number;
  source: 'metadata' | 'service_account';
}

interface FirestoreProbeCache {
  checkedAt: number;
  detected: boolean;
  projectId: string | null;
  ready: boolean;
  hint: string | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __focustownGcpToken: GcpTokenCache | undefined;
  // eslint-disable-next-line no-var
  var __focustownFirestoreProbe: FirestoreProbeCache | undefined;
  // eslint-disable-next-line no-var
  var __focustownFileDbCache: Record<string, PersistedAccountRecord> | undefined;
}

const FIRESTORE_COLLECTION = process.env.GCP_FIRESTORE_COLLECTION?.trim() || 'focustown_accounts';
const FIRESTORE_DATABASE = process.env.GCP_FIRESTORE_DATABASE?.trim() || '(default)';

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

async function getTokenFromServiceAccount(saJson: string): Promise<GcpTokenCache | null> {
  try {
    const sa = JSON.parse(saJson) as {
      client_email?: string;
      private_key?: string;
      project_id?: string;
      token_uri?: string;
    };
    if (!sa.client_email || !sa.private_key) return null;
    const projectId = (process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || sa.project_id || '').trim();
    if (!projectId) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      }),
    ).toString('base64url');
    const signingInput = `${header}.${claim}`;
    const signature = crypto.createSign('RSA-SHA256').update(signingInput).sign(sa.private_key, 'base64url');
    const assertion = `${signingInput}.${signature}`;

    const res = await fetchWithTimeout(
      sa.token_uri || 'https://oauth2.googleapis.com/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion,
        }).toString(),
      },
      5000,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;
    return {
      token: data.access_token,
      projectId,
      expiresAt: Date.now() + Math.max(60, (data.expires_in ?? 3600) - 120) * 1000,
      source: 'service_account',
    };
  } catch {
    return null;
  }
}

async function getTokenFromCloudRunMetadata(): Promise<GcpTokenCache | null> {
  // 仅在 Cloud Run / GCE 环境中存在 Metadata Server，超时设短（1200ms）避免本地开发等待
  const isLikelyGcp = Boolean(
    process.env.K_SERVICE ||
      process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.GCP_PROJECT_ID ||
      process.env.GCLOUD_PROJECT,
  );
  if (!isLikelyGcp) return null;

  try {
    let projectId = (
      process.env.GCP_PROJECT_ID ||
      process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.GCLOUD_PROJECT ||
      ''
    ).trim();

    const headers = { 'Metadata-Flavor': 'Google' };
    if (!projectId) {
      const pRes = await fetchWithTimeout(
        'http://metadata.google.internal/computeMetadata/v1/project/project-id',
        { headers },
        1200,
      );
      if (pRes.ok) projectId = (await pRes.text()).trim();
    }
    if (!projectId) return null;

    const tRes = await fetchWithTimeout(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
      { headers },
      1500,
    );
    if (!tRes.ok) return null;
    const data = (await tRes.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;
    return {
      token: data.access_token,
      projectId,
      expiresAt: Date.now() + Math.max(60, (data.expires_in ?? 3000) - 120) * 1000,
      source: 'metadata',
    };
  } catch {
    return null;
  }
}

export async function getGcpAuth(): Promise<GcpTokenCache | null> {
  if (process.env.GCP_FIRESTORE_DISABLED === 'true') return null;
  const cached = globalThis.__focustownGcpToken;
  if (cached && cached.expiresAt > Date.now()) return cached;

  const saJson = process.env.GCP_SERVICE_ACCOUNT_JSON?.trim();
  const fresh = saJson ? await getTokenFromServiceAccount(saJson) : await getTokenFromCloudRunMetadata();
  if (fresh) {
    globalThis.__focustownGcpToken = fresh;
    return fresh;
  }
  return null;
}

function firestoreDocId(accountKey: string): string {
  return Buffer.from(accountKey, 'utf8').toString('base64url');
}

function firestoreDocUrl(projectId: string, accountKey: string): string {
  const db = encodeURIComponent(FIRESTORE_DATABASE);
  const col = encodeURIComponent(FIRESTORE_COLLECTION);
  const id = encodeURIComponent(firestoreDocId(accountKey));
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${db}/documents/${col}/${id}`;
}

interface FirestoreDoc {
  fields?: Record<string, { stringValue?: string; integerValue?: string; nullValue?: null }>;
}

function readFsStr(doc: FirestoreDoc, key: string): string | null {
  const v = doc.fields?.[key];
  return typeof v?.stringValue === 'string' ? v.stringValue : null;
}

function recordToFirestoreFields(rec: PersistedAccountRecord): FirestoreDoc {
  const sessions = Array.isArray(rec.snapshot.sessions) ? rec.snapshot.sessions : [];
  const totalFocusMinutes = sessions.reduce<number>((acc, s) => {
    const mins =
      typeof (s as { durationMinutes?: unknown })?.durationMinutes === 'number'
        ? (s as { durationMinutes: number }).durationMinutes
        : 0;
    return acc + mins;
  }, 0);
  const checkInDays = Array.isArray(rec.snapshot.checkInDates) ? rec.snapshot.checkInDates.length : 0;

  return {
    fields: {
      accountKey: { stringValue: rec.accountKey },
      userId: { stringValue: rec.userId },
      provider: { stringValue: rec.provider },
      nickname: { stringValue: rec.nickname },
      email: rec.email ? { stringValue: rec.email } : { nullValue: null },
      wechatOpenId: rec.wechatOpenId ? { stringValue: rec.wechatOpenId } : { nullValue: null },
      wechatUnionId: rec.wechatUnionId ? { stringValue: rec.wechatUnionId } : { nullValue: null },
      avatarUrl: rec.avatarUrl ? { stringValue: rec.avatarUrl } : { nullValue: null },
      passwordSalt: rec.passwordSalt ? { stringValue: rec.passwordSalt } : { nullValue: null },
      passwordHash: rec.passwordHash ? { stringValue: rec.passwordHash } : { nullValue: null },
      // 顶层保留直观业务指标，方便在 GCP Firestore 控制台一眼查看每位用户数据
      beans: { integerValue: String(Math.round(rec.snapshot.beans ?? 0)) },
      totalFocusMinutes: { integerValue: String(Math.round(totalFocusMinutes)) },
      checkInDays: { integerValue: String(checkInDays) },
      // 完整档案 JSON（规避 Firestore 嵌套数组和特殊日期键限制，100% 无损存取）
      snapshotJson: { stringValue: JSON.stringify(rec.snapshot) },
      createdAt: { stringValue: rec.createdAt },
      updatedAt: { stringValue: rec.updatedAt },
    },
  };
}

function firestoreDocToRecord(doc: FirestoreDoc): PersistedAccountRecord | null {
  const accountKey = readFsStr(doc, 'accountKey');
  const userId = readFsStr(doc, 'userId');
  const snapshotJson = readFsStr(doc, 'snapshotJson');
  if (!accountKey || !userId || !snapshotJson) return null;
  try {
    const snapshot = JSON.parse(snapshotJson) as PersistedUserSnapshot;
    const provider = readFsStr(doc, 'provider') === 'wechat' ? 'wechat' : 'email';
    return {
      accountKey,
      userId,
      provider,
      email: readFsStr(doc, 'email'),
      wechatOpenId: readFsStr(doc, 'wechatOpenId'),
      wechatUnionId: readFsStr(doc, 'wechatUnionId'),
      nickname: readFsStr(doc, 'nickname') || snapshot.nickname || '深夜旅人',
      avatarUrl: readFsStr(doc, 'avatarUrl'),
      passwordSalt: readFsStr(doc, 'passwordSalt'),
      passwordHash: readFsStr(doc, 'passwordHash'),
      snapshot,
      createdAt: readFsStr(doc, 'createdAt') || new Date().toISOString(),
      updatedAt: readFsStr(doc, 'updatedAt') || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function firestoreGetAccount(auth: GcpTokenCache, accountKey: string): Promise<{ ok: boolean; record: PersistedAccountRecord | null }> {
  try {
    const res = await fetchWithTimeout(
      firestoreDocUrl(auth.projectId, accountKey),
      {
        headers: {
          Authorization: `Bearer ${auth.token}`,
          Accept: 'application/json',
        },
      },
      4500,
    );
    if (res.status === 404) {
      // 区分「文档不存在（Firestore 正常）」和「数据库尚未创建」
      const text = await res.text().catch(() => '');
      if (text.includes('does not exist') && text.includes('database')) {
        return { ok: false, record: null };
      }
      return { ok: true, record: null };
    }
    if (!res.ok) return { ok: false, record: null };
    const doc = (await res.json()) as FirestoreDoc;
    return { ok: true, record: firestoreDocToRecord(doc) };
  } catch {
    return { ok: false, record: null };
  }
}

async function firestoreUpsertAccount(auth: GcpTokenCache, rec: PersistedAccountRecord): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      firestoreDocUrl(auth.projectId, rec.accountKey),
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(recordToFirestoreFields(rec)),
      },
      5000,
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function probeGcpFirestore(): Promise<FirestoreProbeCache> {
  const cached = globalThis.__focustownFirestoreProbe;
  if (cached && Date.now() - cached.checkedAt < 30_000) return cached;

  const auth = await getGcpAuth();
  if (!auth) {
    const miss: FirestoreProbeCache = {
      checkedAt: Date.now(),
      detected: false,
      projectId: null,
      ready: false,
      hint: null,
    };
    globalThis.__focustownFirestoreProbe = miss;
    return miss;
  }

  try {
    const db = encodeURIComponent(FIRESTORE_DATABASE);
    const col = encodeURIComponent(FIRESTORE_COLLECTION);
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(auth.projectId)}/databases/${db}/documents/${col}?pageSize=1`;
    const res = await fetchWithTimeout(
      url,
      { headers: { Authorization: `Bearer ${auth.token}`, Accept: 'application/json' } },
      3500,
    );
    if (res.ok) {
      const hit: FirestoreProbeCache = {
        checkedAt: Date.now(),
        detected: true,
        projectId: auth.projectId,
        ready: true,
        hint: null,
      };
      globalThis.__focustownFirestoreProbe = hit;
      return hit;
    }
    const errText = await res.text().catch(() => '');
    const hint =
      res.status === 404 || errText.includes('does not exist')
        ? `已自动识别 GCP 项目（${auth.projectId}），前往 GCP 控制台 → Firestore → 创建「Native 模式」数据库后即自动启用永久存储`
        : res.status === 403
          ? `已识别 GCP 项目（${auth.projectId}），请为 Cloud Run 服务账号授予 Cloud Datastore User（roles/datastore.user）权限`
          : `GCP Firestore 暂未就绪（HTTP ${res.status}），当前自动使用服务端持久库兜底`;
    const notReady: FirestoreProbeCache = {
      checkedAt: Date.now(),
      detected: true,
      projectId: auth.projectId,
      ready: false,
      hint,
    };
    globalThis.__focustownFirestoreProbe = notReady;
    return notReady;
  } catch {
    const fail: FirestoreProbeCache = {
      checkedAt: Date.now(),
      detected: true,
      projectId: auth.projectId,
      ready: false,
      hint: `检测到 GCP 项目（${auth.projectId}），等待 Firestore 数据库连通中`,
    };
    globalThis.__focustownFirestoreProbe = fail;
    return fail;
  }
}

// ==================== 2. Supabase PostgreSQL 可选备选层 ====================
interface SupabaseServerConfig {
  url: string;
  key: string;
  isServiceRole: boolean;
}

function getSupabaseServerConfig(): SupabaseServerConfig | null {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const key = serviceKey || anonKey;
  if (!url || !key) return null;
  return { url, key, isServiceRole: Boolean(serviceKey) };
}

interface SupabaseAccountRow {
  account_key: string;
  user_id: string;
  provider: 'wechat' | 'email';
  email: string | null;
  wechat_openid: string | null;
  wechat_unionid: string | null;
  nickname: string;
  avatar_url: string | null;
  password_salt: string | null;
  password_hash: string | null;
  snapshot: PersistedUserSnapshot;
  created_at: string;
  updated_at: string;
}

function rowToRecord(r: SupabaseAccountRow): PersistedAccountRecord {
  return {
    accountKey: r.account_key,
    userId: r.user_id,
    provider: r.provider,
    email: r.email,
    wechatOpenId: r.wechat_openid,
    wechatUnionId: r.wechat_unionid,
    nickname: r.nickname,
    avatarUrl: r.avatar_url,
    passwordSalt: r.password_salt,
    passwordHash: r.password_hash,
    snapshot: r.snapshot,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function recordToRow(rec: PersistedAccountRecord): SupabaseAccountRow {
  return {
    account_key: rec.accountKey,
    user_id: rec.userId,
    provider: rec.provider,
    email: rec.email ?? null,
    wechat_openid: rec.wechatOpenId ?? null,
    wechat_unionid: rec.wechatUnionId ?? null,
    nickname: rec.nickname,
    avatar_url: rec.avatarUrl ?? null,
    password_salt: rec.passwordSalt ?? null,
    password_hash: rec.passwordHash ?? null,
    snapshot: rec.snapshot,
    created_at: rec.createdAt,
    updated_at: rec.updatedAt,
  };
}

async function sbGetAccount(cfg: SupabaseServerConfig, accountKey: string): Promise<PersistedAccountRecord | null> {
  try {
    const endpoint = `${cfg.url}/rest/v1/focustown_accounts?account_key=eq.${encodeURIComponent(accountKey)}&select=*&limit=1`;
    const res = await fetch(endpoint, {
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as SupabaseAccountRow[];
    return rows[0] ? rowToRecord(rows[0]) : null;
  } catch {
    return null;
  }
}

async function sbUpsertAccount(cfg: SupabaseServerConfig, rec: PersistedAccountRecord): Promise<boolean> {
  try {
    const endpoint = `${cfg.url}/rest/v1/focustown_accounts?on_conflict=account_key`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(recordToRow(rec)),
      cache: 'no-store',
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ==================== 3. 服务端文件持久兜底存储 ====================
const DATA_DIR = process.env.FOCUSTOWN_DATA_DIR || '/tmp/focustown-data';
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');

type FileDbShape = Record<string, PersistedAccountRecord>;

async function readFileDb(): Promise<FileDbShape> {
  if (globalThis.__focustownFileDbCache) return globalThis.__focustownFileDbCache;
  try {
    const raw = await fs.readFile(ACCOUNTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as FileDbShape;
    globalThis.__focustownFileDbCache = parsed && typeof parsed === 'object' ? parsed : {};
    return globalThis.__focustownFileDbCache;
  } catch {
    globalThis.__focustownFileDbCache = {};
    return globalThis.__focustownFileDbCache;
  }
}

async function writeFileDb(db: FileDbShape): Promise<void> {
  globalThis.__focustownFileDbCache = db;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${ACCOUNTS_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmp, ACCOUNTS_FILE);
  } catch {
    // 只读文件系统场景下保留内存态，不阻断用户操作
  }
}

// ==================== 对外统一状态探测与数据持久化 API ====================
export async function getStorageStatusAsync(): Promise<StorageStatusReport> {
  const fsProbe = await probeGcpFirestore();
  const sb = getSupabaseServerConfig();
  const wechatWebConfigured = Boolean(process.env.WECHAT_APP_ID?.trim() && process.env.WECHAT_APP_SECRET?.trim());
  const wechatMiniConfigured = Boolean(
    process.env.WECHAT_MINIAPP_ID?.trim() && process.env.WECHAT_MINIAPP_SECRET?.trim(),
  );

  const backend: StorageBackendKind = fsProbe.ready
    ? 'gcp_firestore'
    : sb
      ? 'supabase_postgres'
      : 'server_file';

  return {
    backend,
    gcpDetected: fsProbe.detected,
    gcpProjectId: fsProbe.projectId,
    gcpFirestoreReady: fsProbe.ready,
    gcpFirestoreDatabase: FIRESTORE_DATABASE,
    gcpFirestoreHint: fsProbe.hint,
    supabaseConfigured: Boolean(sb),
    supabaseServiceRole: Boolean(sb?.isServiceRole),
    wechatWebConfigured,
    wechatMiniConfigured,
    dataDir: DATA_DIR,
  };
}

export async function getPersistedAccount(accountKey: string): Promise<PersistedAccountRecord | null> {
  const key = accountKey.trim();
  if (!key) return null;

  // 1. 优先读 GCP Cloud Firestore
  const gcpAuth = await getGcpAuth();
  if (gcpAuth) {
    const res = await firestoreGetAccount(gcpAuth, key);
    if (res.ok && res.record) return res.record;
  }

  // 2. 其次读 Supabase PostgreSQL
  const sb = getSupabaseServerConfig();
  if (sb) {
    const remote = await sbGetAccount(sb, key);
    if (remote) return remote;
  }

  // 3. 兜底读本地持久文件
  const db = await readFileDb();
  return db[key] ?? null;
}

export async function savePersistedAccount(rec: PersistedAccountRecord): Promise<{ persistedTo: StorageBackendKind }> {
  const clean: PersistedAccountRecord = {
    ...rec,
    accountKey: rec.accountKey.trim(),
    updatedAt: new Date().toISOString(),
  };

  // 1. 优先写 GCP Cloud Firestore（零配置免密直连）
  const gcpAuth = await getGcpAuth();
  if (gcpAuth) {
    const ok = await firestoreUpsertAccount(gcpAuth, clean);
    if (ok) {
      globalThis.__focustownFirestoreProbe = {
        checkedAt: Date.now(),
        detected: true,
        projectId: gcpAuth.projectId,
        ready: true,
        hint: null,
      };
      const db = await readFileDb();
      db[clean.accountKey] = clean;
      await writeFileDb(db);
      return { persistedTo: 'gcp_firestore' };
    }
  }

  // 2. 其次写 Supabase PostgreSQL
  const sb = getSupabaseServerConfig();
  if (sb) {
    const ok = await sbUpsertAccount(sb, clean);
    if (ok) {
      const db = await readFileDb();
      db[clean.accountKey] = clean;
      await writeFileDb(db);
      return { persistedTo: 'supabase_postgres' };
    }
  }

  // 3. 兜底落盘服务端持久文件
  const db = await readFileDb();
  db[clean.accountKey] = clean;
  await writeFileDb(db);
  return { persistedTo: 'server_file' };
}

export function hashServerPassword(password: string, salt: string): string {
  return crypto.scryptSync(`${salt}::${password}::focustown`, salt, 32).toString('hex');
}

export function verifyServerPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = hashServerPassword(password, salt);
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function makeDefaultSnapshot(nickname: string): PersistedUserSnapshot {
  return {
    nickname: nickname.trim().slice(0, 12) || '微信旅人',
    region: '🇨🇳',
    statusTag: '看书',
    avatar: {
      skinColor: '#f5d0b5',
      hairStyle: 'short',
      hairColor: '#2d232e',
      headwear: 'none',
      eyewear: 'none',
      outfit: 'hoodie',
      outfitColor: '#d97757',
      deskProp: 'orange_cat',
    },
    beans: 200,
    totalBeansEarned: 200,
    unlocked: [
      'hairStyle:short',
      'headwear:none',
      'eyewear:none',
      'outfit:hoodie',
      'deskProp:coffee',
      'deskProp:orange_cat',
      'theme:rainy_cafe',
      'theme:night_study',
      'theme:coastal_train',
      'theme:forest_lib',
      'theme:sakura_rooftop',
      'theme:space_pod',
      'theme:snow_chalet',
      'theme:harbor_cafe',
      'theme:manhattan_park',
      'theme:nyc_winter',
      'theme:jiangnan_teahouse',
      'theme:shanghai_bund',
      'theme:beijing_siheyuan',
    ],
    sessions: [],
    books: [
      {
        id: 'book-demo',
        title: '小王子',
        author: '圣埃克苏佩里',
        totalPages: 120,
        currentPage: 18,
        coverColor: '#e0a458',
        totalFocusMinutes: 25,
        status: 'reading',
      },
    ],
    preferredTheme: 'jiangnan_teahouse',
    petBond: 10,
    petName: '小橘',
    checkInDates: [],
    lastCheckInDate: '',
    claimedQuests: [],
    visitedThemes: ['jiangnan_teahouse'],
    journalEntries: {},
    todos: [],
    activePlan: null,
  };
}
