import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getWeChatConfig, verifyWeChatSession, WX_SESSION_COOKIE } from '@/lib/wechatSession';

export const dynamic = 'force-dynamic';

/** 查询当前服务是否已配置正式微信开放平台密钥，并校验已登录的微信会话 */
export async function GET() {
  const cfg = getWeChatConfig();
  const token = cookies().get(WX_SESSION_COOKIE)?.value;
  const session = verifyWeChatSession(token, cfg.sessionSecret);
  return NextResponse.json({
    configured: cfg.configured,
    mode: cfg.configured ? 'live' : 'demo',
    session: session
      ? {
          openid: session.openid,
          unionid: session.unionid,
          nickname: session.nickname,
          avatarUrl: session.avatarUrl,
          createdAt: session.createdAt,
        }
      : null,
  });
}
