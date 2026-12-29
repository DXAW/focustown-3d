import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getWeChatConfig, resolveSiteOrigin, WX_STATE_COOKIE } from '@/lib/wechatSession';

export const dynamic = 'force-dynamic';

/**
 * 发起微信 OAuth 2.0 授权登录：
 * - 在微信内置浏览器中自动使用公众号网页授权（snsapi_userinfo 一键登录）
 * - 在 PC / 外部手机浏览器中自动使用微信开放平台网站应用扫码登录（snsapi_login）
 */
export async function GET(request: Request) {
  const cfg = getWeChatConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        message: '尚未配置 WECHAT_APP_ID 与 WECHAT_APP_SECRET 环境变量，请先在微信开放平台申请网站应用或在前端使用微信演示扫码登录。',
      },
      { status: 400 },
    );
  }

  const origin = resolveSiteOrigin(request, cfg.siteUrl);
  const redirectUri = encodeURIComponent(`${origin}/api/auth/wechat/callback`);
  const state = crypto.randomBytes(16).toString('hex');
  const ua = request.headers.get('user-agent') || '';
  const isInWeChat = /MicroMessenger/i.test(ua);

  const authUrl = isInWeChat
    ? `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${encodeURIComponent(cfg.mpAppId)}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_userinfo&state=${state}#wechat_redirect`
    : `https://open.weixin.qq.com/connect/qrconnect?appid=${encodeURIComponent(cfg.appId)}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_login&state=${state}#wechat_redirect`;

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(WX_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https://'),
    path: '/',
    maxAge: 600,
  });
  return res;
}
