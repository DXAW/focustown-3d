import { NextResponse } from 'next/server';
import { readRequestSession } from '@/lib/wechatSession';
import {
  getPersistedAccount,
  getStorageStatusAsync,
  makeDefaultSnapshot,
  savePersistedAccount,
  type PersistedUserSnapshot,
} from '@/lib/serverStore';

export const dynamic = 'force-dynamic';

/**
 * 拉取当前登录账号（微信 / 邮箱 / 小程序）的服务端全量持久化数据
 */
export async function GET(request: Request) {
  const session = readRequestSession(request);
  const storage = await getStorageStatusAsync();
  if (!session) {
    return NextResponse.json({ ok: true, authenticated: false, account: null, storage });
  }

  const record = await getPersistedAccount(session.accountKey);
  return NextResponse.json({
    ok: true,
    authenticated: true,
    storage,
    account: record
      ? {
          accountKey: record.accountKey,
          userId: record.userId,
          provider: record.provider,
          email: record.email ?? null,
          nickname: record.snapshot?.nickname || record.nickname,
          avatarUrl: record.avatarUrl ?? null,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
          snapshot: record.snapshot,
        }
      : {
          accountKey: session.accountKey,
          userId: session.userId,
          provider: session.provider,
          email: session.email ?? null,
          nickname: session.nickname,
          avatarUrl: session.avatarUrl ?? null,
          createdAt: session.createdAt,
          updatedAt: session.createdAt,
          snapshot: makeDefaultSnapshot(session.nickname),
        },
  });
}

/**
 * 保存当前登录账号全量持久化快照（咖啡豆、专注历史、签到热力图、每日手账、AI 学习计划、今日任务、虚拟书架、装扮与桌宠）
 */
export async function POST(request: Request) {
  const session = readRequestSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: '未检测到有效登录态' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { snapshot?: Partial<PersistedUserSnapshot> };
    if (!body.snapshot || typeof body.snapshot !== 'object') {
      return NextResponse.json({ ok: false, error: '缺少快照数据' }, { status: 400 });
    }

    const existing = await getPersistedAccount(session.accountKey);
    const nowIso = new Date().toISOString();
    const base = existing?.snapshot || makeDefaultSnapshot(session.nickname);
    const mergedSnapshot: PersistedUserSnapshot = {
      ...base,
      ...body.snapshot,
    };

    const { persistedTo } = await savePersistedAccount({
      accountKey: session.accountKey,
      userId: existing?.userId || session.userId,
      provider: existing?.provider || session.provider,
      email: existing?.email ?? session.email ?? null,
      wechatOpenId: existing?.wechatOpenId ?? session.openid ?? null,
      wechatUnionId: existing?.wechatUnionId ?? session.unionid ?? null,
      nickname: mergedSnapshot.nickname || session.nickname,
      avatarUrl: existing?.avatarUrl ?? session.avatarUrl ?? null,
      passwordSalt: existing?.passwordSalt ?? null,
      passwordHash: existing?.passwordHash ?? null,
      snapshot: mergedSnapshot,
      createdAt: existing?.createdAt || session.createdAt || nowIso,
      updatedAt: nowIso,
    });

    return NextResponse.json({
      ok: true,
      persistedTo,
      updatedAt: nowIso,
    });
  } catch {
    return NextResponse.json({ ok: false, error: '云端同步保存失败' }, { status: 500 });
  }
}
