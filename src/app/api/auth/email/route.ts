import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  AUTH_SESSION_COOKIE,
  getWeChatConfig,
  resolveSiteOrigin,
  signUnifiedSession,
  type UnifiedSessionPayload,
} from '@/lib/wechatSession';
import {
  getPersistedAccount,
  hashServerPassword,
  makeDefaultSnapshot,
  savePersistedAccount,
  verifyServerPassword,
  type PersistedUserSnapshot,
  type StorageBackendKind,
} from '@/lib/serverStore';

export const dynamic = 'force-dynamic';

/**
 * 服务端邮箱注册 / 登录（scrypt 加盐哈希 + 30 天 HttpOnly Cookie + GCP Cloud Firestore / 服务端持久化）
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: 'signup' | 'signin';
      email?: string;
      password?: string;
      snapshot?: Partial<PersistedUserSnapshot>;
    };
    const action = body.action === 'signin' ? 'signin' : 'signup';
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ ok: false, error: '请输入有效的邮箱地址' }, { status: 400 });
    }
    if (action === 'signup' && password.length < 6) {
      return NextResponse.json({ ok: false, error: '密码长度至少需要 6 位' }, { status: 400 });
    }
    if (action === 'signin' && !password) {
      return NextResponse.json({ ok: false, error: '请输入登录密码' }, { status: 400 });
    }

    const existing = await getPersistedAccount(email);
    const nowIso = new Date().toISOString();
    let userId: string;
    let createdAt: string;
    let finalSnapshot: PersistedUserSnapshot;
    let persistedTo: StorageBackendKind = 'server_file';

    if (action === 'signup') {
      if (existing) {
        return NextResponse.json({ ok: false, error: '该邮箱已注册，请切换到「登录账号」直接登录' }, { status: 409 });
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashServerPassword(password, salt);
      userId = `acc_${crypto.randomBytes(6).toString('hex')}`;
      createdAt = nowIso;
      const cleanName = String(body.snapshot?.nickname || '').trim().slice(0, 12) || '深夜旅人';
      finalSnapshot = {
        ...makeDefaultSnapshot(cleanName),
        ...(body.snapshot || {}),
        nickname: cleanName,
      };
      const saved = await savePersistedAccount({
        accountKey: email,
        userId,
        provider: 'email',
        email,
        nickname: cleanName,
        passwordSalt: salt,
        passwordHash,
        snapshot: finalSnapshot,
        createdAt,
        updatedAt: nowIso,
      });
      persistedTo = saved.persistedTo;
    } else {
      if (!existing || !existing.passwordSalt || !existing.passwordHash) {
        return NextResponse.json({ ok: false, error: '未找到该邮箱账号，请先免费注册' }, { status: 404 });
      }
      if (!verifyServerPassword(password, existing.passwordSalt, existing.passwordHash)) {
        return NextResponse.json({ ok: false, error: '密码不正确，请检查后重试' }, { status: 401 });
      }
      userId = existing.userId;
      createdAt = existing.createdAt;
      finalSnapshot = existing.snapshot;
      const saved = await savePersistedAccount({ ...existing, updatedAt: nowIso });
      persistedTo = saved.persistedTo;
    }

    const cfg = getWeChatConfig();
    const origin = resolveSiteOrigin(request, cfg.siteUrl);
    const payload: UnifiedSessionPayload = {
      accountKey: email,
      userId,
      provider: 'email',
      email,
      nickname: finalSnapshot.nickname,
      createdAt,
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };

    const res = NextResponse.json({
      ok: true,
      session: {
        userId,
        email,
        provider: persistedTo === 'gcp_firestore' || persistedTo === 'supabase_postgres' ? 'supabase' : 'local',
        createdAt,
      },
      persistedTo,
      snapshot: finalSnapshot,
    });
    res.cookies.set(AUTH_SESSION_COOKIE, signUnifiedSession(payload, cfg.sessionSecret), {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https://'),
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: '账号服务暂时不可用，请稍后重试' }, { status: 500 });
  }
}
