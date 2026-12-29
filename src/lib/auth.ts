'use client';
/**
 * 商用级用户认证与账号数据同步层
 * - 若配置了 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY：自动走 Supabase Auth（邮箱注册/登录）与 Postgres profiles 云端跨设备同步
 * - 若尚未配置云端密钥：自动降级为安全的浏览器本地多账号库（SHA-256 加盐哈希密码），支持多用户注册、登录、切换账号、退出并保留全部咖啡豆与装扮数据
 */
import { getSupabase } from '@/lib/supabase';
import type { AvatarConfig, BookItem, FocusSessionRecord, ThemeId } from '@/types';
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
}

export interface AuthSession {
  userId: string;
  email: string;
  provider: 'supabase' | 'local';
  createdAt: string;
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
  // 非 HTTPS 环境下确定性退回哈希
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

export async function signUpAccount(params: {
  email: string;
  password: string;
  snapshot: AccountSnapshot;
}): Promise<{ ok: true; session: AuthSession; needsEmailConfirm?: boolean } | { ok: false; error: string }> {
  const email = params.email.trim().toLowerCase();
  if (!isValidEmail(email)) return { ok: false, error: '请输入有效的邮箱地址' };
  if (params.password.length < 6) return { ok: false, error: '密码长度至少需要 6 位' };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.auth.signUp({
      email,
      password: params.password,
      options: { data: { nickname: params.snapshot.nickname, region: params.snapshot.region } },
    });
    if (error) {
      const msg = error.message.includes('already registered') ? '该邮箱已被注册，请直接登录' : error.message;
      return { ok: false, error: msg };
    }
    const uidCloud = data.user?.id ?? uid('u');
    if (data.session) {
      await sb.from('profiles').upsert({
        id: uidCloud,
        email,
        nickname: params.snapshot.nickname,
        region: params.snapshot.region,
        beans: params.snapshot.beans,
        avatar_config: params.snapshot.avatar,
        unlocked_items: params.snapshot.unlocked,
        pet_bond: params.snapshot.petBond,
        pet_name: params.snapshot.petName,
      });
    }
    return {
      ok: true,
      session: { userId: uidCloud, email, provider: 'supabase', createdAt: new Date().toISOString() },
      needsEmailConfirm: !data.session,
    };
  }

  // 本地商用演示多账号库
  const vault = readLocalVault();
  if (vault[email]) {
    return { ok: false, error: '该邮箱已注册，请切换到「登录账号」直接登录' };
  }
  const salt = uid('s');
  const passwordHash = await hashPassword(params.password, salt);
  const createdAt = new Date().toISOString();
  const userId = uid('acc');
  vault[email] = {
    userId,
    email,
    salt,
    passwordHash,
    createdAt,
    snapshot: params.snapshot,
  };
  writeLocalVault(vault);
  return {
    ok: true,
    session: { userId, email, provider: 'local', createdAt },
  };
}

export async function signInAccount(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession; snapshot?: Partial<AccountSnapshot> } | { ok: false; error: string }> {
  const email = params.email.trim().toLowerCase();
  if (!isValidEmail(email)) return { ok: false, error: '请输入有效的邮箱地址' };
  if (!params.password) return { ok: false, error: '请输入登录密码' };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password: params.password });
    if (error || !data.user) {
      return { ok: false, error: '邮箱或密码不正确，请检查后重试' };
    }
    const { data: prof } = await sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
    const snapshot: Partial<AccountSnapshot> | undefined = prof
      ? {
          nickname: prof.nickname,
          region: prof.region ?? '🇨🇳',
          beans: prof.beans,
          avatar: prof.avatar_config,
          unlocked: prof.unlocked_items,
          petBond: prof.pet_bond ?? 10,
          petName: prof.pet_name ?? '小橘',
        }
      : undefined;
    return {
      ok: true,
      session: {
        userId: data.user.id,
        email: data.user.email ?? email,
        provider: 'supabase',
        createdAt: data.user.created_at ?? new Date().toISOString(),
      },
      snapshot,
    };
  }

  const vault = readLocalVault();
  const rec = vault[email];
  if (!rec) return { ok: false, error: '未找到该邮箱账号，请先免费注册' };
  const check = await hashPassword(params.password, rec.salt);
  if (check !== rec.passwordHash) return { ok: false, error: '密码不正确，请重试' };
  return {
    ok: true,
    session: { userId: rec.userId, email: rec.email, provider: 'local', createdAt: rec.createdAt },
    snapshot: rec.snapshot,
  };
}

export async function syncAccountSnapshot(email: string | null, userId: string, snapshot: AccountSnapshot): Promise<void> {
  if (!email) return;
  const key = email.trim().toLowerCase();
  const sb = getSupabase();
  if (sb) {
    const { data } = await sb.auth.getSession();
    if (data.session?.user?.id) {
      await sb.from('profiles').upsert({
        id: data.session.user.id,
        email: key,
        nickname: snapshot.nickname,
        region: snapshot.region,
        beans: snapshot.beans,
        avatar_config: snapshot.avatar,
        unlocked_items: snapshot.unlocked,
        pet_bond: snapshot.petBond,
        pet_name: snapshot.petName,
        updated_at: new Date().toISOString(),
      });
    }
    return;
  }
  const vault = readLocalVault();
  if (vault[key]) {
    vault[key] = { ...vault[key], userId, snapshot };
    writeLocalVault(vault);
  }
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
