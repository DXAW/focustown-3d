import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  getWeChatConfig,
  resolveSiteOrigin,
  signWeChatSession,
  WX_SESSION_COOKIE,
  WX_STATE_COOKIE,
  type WeChatSessionPayload,
} from '@/lib/wechatSession';

export const dynamic = 'force-dynamic';

/**
 * 微信 OAuth 2.0 回调：校验 state → 换取 access_token & openid → 拉取微信昵称头像 → 写入签名 HttpOnly Cookie 并回到自习室
 */
export async function GET(request: Request) {
  const cfg = getWeChatConfig();
  const origin = resolveSiteOrigin(request, cfg.siteUrl);
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');

  const cookieStore = cookies();
  const savedState = cookieStore.get(WX_STATE_COOKIE)?.value;

  if (!cfg.configured || !code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${origin}/?wx_login=error`);
  }

  try {
    const tokenUrl = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${encodeURIComponent(cfg.appId)}&secret=${encodeURIComponent(cfg.appSecret)}&code=${encodeURIComponent(code)}&grant_type=authorization_code`;
    const tokenRes = await fetch(tokenUrl, { cache: 'no-store' });
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      openid?: string;
      unionid?: string;
      errcode?: number;
    };

    if (!tokenData.access_token || !tokenData.openid) {
      return NextResponse.redirect(`${origin}/?wx_login=token_failed`);
    }

    let nickname = '微信旅人';
    let avatarUrl: string | undefined;
    try {
      const infoUrl = `https://api.weixin.qq.com/sns/userinfo?access_token=${encodeURIComponent(tokenData.access_token)}&openid=${encodeURIComponent(tokenData.openid)}&lang=zh_CN`;
      const infoRes = await fetch(infoUrl, { cache: 'no-store' });
      const infoData = (await infoRes.json()) as { nickname?: string; headimgurl?: string };
      if (infoData.nickname) nickname = infoData.nickname.slice(0, 12);
      if (infoData.headimgurl) avatarUrl = infoData.headimgurl;
    } catch {
      // 用户信息拉取失败时保留默认昵称，不阻断登录
    }

    const payload: WeChatSessionPayload = {
      openid: tokenData.openid,
      unionid: tokenData.unionid,
      nickname,
      avatarUrl,
      createdAt: new Date().toISOString(),
      exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };

    const signed = signWeChatSession(payload, cfg.sessionSecret);
    const res = NextResponse.redirect(`${origin}/?wx_login=success`);
    res.cookies.delete(WX_STATE_COOKIE);
    res.cookies.set(WX_SESSION_COOKIE, signed, {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https://'),
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/?wx_login=network_error`);
  }
}
