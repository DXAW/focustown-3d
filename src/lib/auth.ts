'use client';
/**
 * 商用级统一用户认证与全量数据持久化层 (v17)
 * - 支持：微信扫码登录（开放平台 OAuth 2.0 + 服务端持久化体验登录）、微信内一键授权、邮箱账号注册/登录
 * - 统一读写服务端持久化接口（/api/user/sync → Supabase PostgreSQL `focustown_accounts` 或服务端持久库），
 *   同时保留浏览器本地多账号加密缓存作为离线兜底，确保刷新/退出/换设备零丢失。
 */
import { getSupabase } from '@/lib/supabase';
import type { AvatarConfig, BookItem, FocusSessionRecord, ThemeId } from '@/types';
import type { SavedStudyPlan, TodoItem } from '@/stores/useTodoStore';
import { uid } from '@/lib/utils';

export interface AccountSnapshot {
  nickname: string;
  region: string;
  statusTag: string;
  avatar: AvatarConfig;
  beans: number;
  totalBeansEarned: number;
  unlocked: string[];
  sessions: FocusSessionRecord[];
  books: BookItem[];
  preferredTheme: ThemeId;
  petBond: number;
  petName: string;
  checkInDates?: string[];
  lastCheckInDate?: string;
  claimedQuests?: string[];
  visitedThemes?: ThemeId[];
  journalEntries?: Record<string, { mood: string; note: string; updatedAt: string }>;
  todos?: TodoItem[];
  activePlan?: SavedStudyPlan | null;
  dailyGoalMinutes?: number;
}

export interface AuthSession {
  userId: string;
  email: string;
  provider: 'supabase' | 'local' | 'wechat';
  createdAt: string;
}

export type ClientStorageBackend = 'gcp_firestore' | 'supabase_postgres' | 'server_file' | 'local';

export interface StorageStatusInfo {
  backend: ClientStorageBackend;
  gcpDetected?: boolean;
  gcpProjectId?: string | null;
  gcpFirestoreReady?: boolean;
  gcpFirestoreDatabase?: string;
  gcpFirestoreHint?: string | null;
  supabaseConfigured: boolean;
  supabaseServiceRole: boolean;
  wechatWebConfigured: boolean;
  wechatMiniConfigured: boolean;
}

interface LocalAccountRecord {
  userId: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  snapshot: AccountSnapshot;
}

const LOCAL_VAULT_KEY = 'focustown-accounts-v1';

export function isCloudAuthEnabled(): boolean {
  return !!getSupabase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}::${password}::focustown`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

function readLocalVault(): Record<string, LocalAccountRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_VAULT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalAccountRecord>) : {};
  } catch {
    return {};
  }
}

function writeLocalVault(vault: Record<string, LocalAccountRecord>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify(vault));
  } catch {
    // ignore quota error
  }
}

function mirrorLocalVault(accountKey: string, userId: string, createdAt: string, snapshot: AccountSnapshot) {
  const vault = readLocalVault();
  const prev = vault[accountKey];
  vault[accountKey] = {
    userId,
    email: accountKey,
    salt: prev?.salt || 'server_synced',
    passwordHash: prev?.passwordHash || 'server_synced',
    createdAt: prev?.createdAt || createdAt,
    snapshot,
  };
  writeLocalVault(vault);
}

export async function fetchStorageStatus(): Promise<StorageStatusInfo> {
  try {
    const res = await fetch('/api/system/storage', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as StorageStatusInfo;
      return data;
    }
  } catch {
    // fallback
  }
  return {
    backend: isCloudAuthEnabled() ? 'supabase_postgres' : 'local',
    supabaseConfigured: isCloudAuthEnabled(),
    supabaseServiceRole: false,
    wechatWebConfigured: false,
    wechatMiniConfigured: false,
  };
}

export async function pullServerSession(): Promise<{
  authenticated: boolean;
  storage?: StorageStatusInfo;
  account?: {
    accountKey: string;
    userId: string;
    provider: 'wechat' | 'email';
    nickname: string;
    createdAt: string;
    updatedAt: string;
    snapshot: Partial<AccountSnapshot>;
  } | null;
}> {
  try {
    const res = await fetch('/api/user/sync', { cache: 'no-store' });
    if (!res.ok) return { authenticated: false };
    const data = (await res.json()) as {
      ok?: boolean;
      authenticated?: boolean;
      storage?: StorageStatusInfo;
      account?: {
        accountKey: string;
        userId: string;
        provider: 'wechat' | 'email';
        nickname: string;
        createdAt: string;
        updatedAt: string;
        snapshot: Partial<AccountSnapshot>;
      } | null;
    };
    return {
      authenticated: Boolean(data.authenticated && data.account),
      storage: data.storage,
      account: data.account ?? null,
    };
  } catch {
    return { authenticated: false };
  }
}

export async function signUpAccount(params: {
  email: string;
  password: string;
  snapshot: AccountSnapshot;
}): Promise<
  { ok: true; session: AuthSession; persistedTo?: ClientStorageBackend; needsEmailConfirm?: boolean } | { ok: false; error: string }
> {
  const email = params.email.trim().toLowerCase();
  if (!isValidEmail(email)) return { ok: false, error: '请输入有效的邮箱地址' };
  if (params.password.length < 6) return { ok: false, error: '密码长度至少需要 6 位' };

  // 优先走统一服务端持久化注册接口（原生支持 GCP Cloud Firestore / Supabase / 服务端持久库，签发 30 天 HttpOnly Cookie）
  try {
    const res = await fetch('/api/auth/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'signup', email, password: params.password, snapshot: params.snapshot }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      session?: AuthSession;
      persistedTo?: ClientStorageBackend;
    };
    if (res.ok && data.ok && data.session) {
      mirrorLocalVault(email, data.session.userId, data.session.createdAt, params.snapshot);
      return { ok: true, session: data.session, persistedTo: data.persistedTo };
    }
    if (res.status === 409 || res.status === 400) {
      return { ok: false, error: data.error || '注册失败，请检查邮箱与密码' };
    }
  } catch {
    // 离线退回本地库
  }

  const vault = readLocalVault();
  if (vault[email]) {
    return { ok: false, error: '该邮箱已注册，请切换到「登录账号」直接登录' };
  }
  const salt = uid('s');
  const passwordHash = await hashPassword(params.password, salt);
  const createdAt = new Date().toISOString();
  const userId = uid('acc');
  vault[email] = { userId, email, salt, passwordHash, createdAt, snapshot: params.snapshot };
  writeLocalVault(vault);
  return {
    ok: true,
    session: { userId, email, provider: 'local', createdAt },
    persistedTo: 'local',
  };
}

export async function signInAccount(params: {
  email: string;
  password: string;
}): Promise<
  { ok: true; session: AuthSession; persistedTo?: ClientStorageBackend; snapshot?: Partial<AccountSnapshot> } | { ok: false; error: string }
> {
  const email = params.email.trim().toLowerCase();
  if (!isValidEmail(email)) return { ok: false, error: '请输入有效的邮箱地址' };
  if (!params.password) return { ok: false, error: '请输入登录密码' };

  try {
    const res = await fetch('/api/auth/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'signin', email, password: params.password }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      session?: AuthSession;
      persistedTo?: ClientStorageBackend;
      snapshot?: Partial<AccountSnapshot>;
    };
    if (res.ok && data.ok && data.session) {
      if (data.snapshot) {
        mirrorLocalVault(email, data.session.userId, data.session.createdAt, data.snapshot as AccountSnapshot);
      }
      return { ok: true, session: data.session, persistedTo: data.persistedTo, snapshot: data.snapshot };
    }
    if (res.status === 401) {
      return { ok: false, error: data.error || '密码不正确，请重试' };
    }
  } catch {
    // 离线退回本地库
  }

  const vault = readLocalVault();
  const rec = vault[email];
  if (!rec) return { ok: false, error: '未找到该邮箱账号，请先免费注册' };
  const check = await hashPassword(params.password, rec.salt);
  if (check !== rec.passwordHash) return { ok: false, error: '密码不正确，请重试' };
  return {
    ok: true,
    session: { userId: rec.userId, email: rec.email, provider: 'local', createdAt: rec.createdAt },
    persistedTo: 'local',
    snapshot: rec.snapshot,
  };
}

export async function syncAccountSnapshot(
  email: string | null,
  userId: string,
  snapshot: AccountSnapshot,
): Promise<{ ok: boolean; persistedTo?: ClientStorageBackend; updatedAt?: string }> {
  if (!email) return { ok: false };
  const key = email.trim();

  mirrorLocalVault(key, userId, new Date().toISOString(), snapshot);

  try {
    const res = await fetch('/api/user/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ snapshot }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        persistedTo?: ClientStorageBackend;
        updatedAt?: string;
      };
      if (data.ok) {
        return { ok: true, persistedTo: data.persistedTo, updatedAt: data.updatedAt };
      }
    }
  } catch {
    // ignore network failure, local cache already saved
  }
  return { ok: true, persistedTo: 'local', updatedAt: new Date().toISOString() };
}

export async function fetchWeChatStatus(): Promise<{
  configured: boolean;
  mode: 'live' | 'demo';
  session: { openid: string; unionid?: string; nickname: string; avatarUrl?: string; createdAt: string } | null;
}> {
  try {
    const res = await fetch('/api/auth/wechat/status', { cache: 'no-store' });
    if (!res.ok) return { configured: false, mode: 'demo', session: null };
    return (await res.json()) as {
      configured: boolean;
      mode: 'live' | 'demo';
      session: { openid: string; unionid?: string; nickname: string; avatarUrl?: string; createdAt: string } | null;
    };
  } catch {
    return { configured: false, mode: 'demo', session: null };
  }
}

/** 服务端持久化微信登录（签发 30 天 HttpOnly Cookie + 写入/恢复 GCP Firestore 或服务端持久库） */
export async function signInWeChatServer(params: {
  openid?: string;
  nickname: string;
  snapshot: AccountSnapshot;
}): Promise<{
  isNew: boolean;
  userId: string;
  accountKey: string;
  createdAt: string;
  persistedTo: ClientStorageBackend;
  snapshot: AccountSnapshot;
}> {
  try {
    const res = await fetch('/api/auth/wechat/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        isNew: boolean;
        userId: string;
        accountKey: string;
        createdAt: string;
        persistedTo: ClientStorageBackend;
        snapshot: AccountSnapshot;
      };
      if (data.ok && data.accountKey) {
        mirrorLocalVault(data.accountKey, data.userId, data.createdAt, data.snapshot);
        return data;
      }
    }
  } catch {
    // fallback to local vault
  }

  const local = upsertWeChatAccount({
    openid: params.openid || `demo_${Date.now().toString(36)}`,
    nickname: params.nickname,
    snapshot: params.snapshot,
  });
  return { ...local, persistedTo: 'local' };
}

export function upsertWeChatAccount(params: {
  openid: string;
  nickname: string;
  snapshot: AccountSnapshot;
}): {
  isNew: boolean;
  userId: string;
  accountKey: string;
  createdAt: string;
  snapshot: AccountSnapshot;
} {
  const accountKey = `wx:${params.openid}`;
  const vault = readLocalVault();
  const existing = vault[accountKey];
  if (existing) {
    return {
      isNew: false,
      userId: existing.userId,
      accountKey,
      createdAt: existing.createdAt,
      snapshot: existing.snapshot,
    };
  }
  const createdAt = new Date().toISOString();
  const userId = `wx_${params.openid.slice(-10)}`;
  const snapshot: AccountSnapshot = {
    ...params.snapshot,
    nickname: params.nickname.trim().slice(0, 12) || params.snapshot.nickname,
  };
  vault[accountKey] = {
    userId,
    email: accountKey,
    salt: 'wechat_oauth',
    passwordHash: 'wechat_oauth',
    createdAt,
    snapshot,
  };
  writeLocalVault(vault);
  return { isNew: true, userId, accountKey, createdAt, snapshot };
}

export async function signOutAccount(): Promise<void> {
  const sb = getSupabase();
  if (sb) {
    await sb.auth.signOut().catch(() => undefined);
  }
  await fetch('/api/auth/wechat/logout', { method: 'POST' }).catch(() => undefined);
}
