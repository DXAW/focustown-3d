import { getWeChatConfig } from '@/lib/wechatSession';

/**
 * 微信小程序官方服务端 API 客户端：
 * 1. 自动获取并缓存小程序 access_token（100 分钟缓存，自动刷新）
 * 2. 调用微信官方 wxa/getwxacodeunlimit 生成真实可扫的小程序太阳码（支持 trial 体验版 & release 正式版自动兼容）
 * 3. 调用微信官方 sns/jscode2session 用 wx.login() 的 code 换取真实微信 openid / unionid
 */

interface AccessTokenCache {
  token: string;
  appId: string;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __focustownWxMiniToken: AccessTokenCache | undefined;
}

export async function getMiniProgramAccessToken(): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const cfg = getWeChatConfig();
  if (!cfg.miniConfigured) {
    return { ok: false, error: '尚未配置 WECHAT_MINIAPP_ID 或 WECHAT_MINIAPP_SECRET' };
  }

  const cached = globalThis.__focustownWxMiniToken;
  if (cached && cached.appId === cfg.miniAppId && cached.expiresAt > Date.now()) {
    return { ok: true, token: cached.token };
  }

  try {
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(cfg.miniAppId)}&secret=${encodeURIComponent(cfg.miniAppSecret)}`;
    const res = await fetch(url, { cache: 'no-store' });
    const data = (await res.json()) as { access_token?: string; expires_in?: number; errcode?: number; errmsg?: string };
    if (!data.access_token) {
      return { ok: false, error: `获取微信 access_token 失败：${data.errmsg || data.errcode || 'unknown'}` };
    }
    globalThis.__focustownWxMiniToken = {
      token: data.access_token,
      appId: cfg.miniAppId,
      expiresAt: Date.now() + Math.max(300, (data.expires_in ?? 7200) - 600) * 1000,
    };
    return { ok: true, token: data.access_token };
  } catch {
    return { ok: false, error: '请求微信 access_token 网络异常' };
  }
}

export type MiniProgramEnvVersion = 'release' | 'trial' | 'develop';

export async function generateMiniProgramSunCode(
  scene: string,
): Promise<
  | { ok: true; qrDataUrl: string; envVersion: MiniProgramEnvVersion }
  | { ok: false; error: string }
> {
  const tokenRes = await getMiniProgramAccessToken();
  if (!tokenRes.ok) return tokenRes;

  const preferred = (process.env.WECHAT_MINIAPP_ENV?.trim() as MiniProgramEnvVersion | undefined) || 'trial';
  const order: MiniProgramEnvVersion[] =
    preferred === 'release'
      ? ['release', 'trial']
      : preferred === 'develop'
        ? ['develop', 'trial']
        : ['trial', 'release'];

  let lastErr = '生成微信太阳码失败';

  for (const envVersion of order) {
    try {
      const apiUrl = `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${encodeURIComponent(tokenRes.token)}`;
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene: scene.slice(0, 32),
          page: 'pages/pc-login/index',
          check_path: false,
          env_version: envVersion,
          width: 280,
          auto_color: false,
          line_color: { r: 7, g: 120, b: 64 },
          is_hyaline: false,
        }),
        cache: 'no-store',
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('image/')) {
        const buf = Buffer.from(await res.arrayBuffer());
        const mime = contentType.split(';')[0].trim() || 'image/jpeg';
        return {
          ok: true,
          qrDataUrl: `data:${mime};base64,${buf.toString('base64')}`,
          envVersion,
        };
      }

      // 微信返回 JSON 错误码
      const errJson = (await res.json().catch(() => ({}))) as { errcode?: number; errmsg?: string };
      lastErr = `微信太阳码错误 ${errJson.errcode ?? res.status}: ${errJson.errmsg ?? 'unknown'}`;

      // 若 token 失效（40001 / 42001），清空缓存
      if (errJson.errcode === 40001 || errJson.errcode === 42001) {
        globalThis.__focustownWxMiniToken = undefined;
      }
    } catch {
      lastErr = '调用微信 getwxacodeunlimit 网络异常';
    }
  }

  return { ok: false, error: lastErr };
}

export async function exchangeMiniProgramCode(
  code: string,
): Promise<
  | { ok: true; openid: string; unionid?: string }
  | { ok: false; error: string }
> {
  const cfg = getWeChatConfig();
  if (!cfg.miniConfigured) {
    return { ok: false, error: '服务端未配置 WECHAT_MINIAPP_SECRET' };
  }
  try {
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${encodeURIComponent(cfg.miniAppId)}&secret=${encodeURIComponent(cfg.miniAppSecret)}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
    const res = await fetch(url, { cache: 'no-store' });
    const data = (await res.json()) as { openid?: string; unionid?: string; errcode?: number; errmsg?: string };
    if (!data.openid) {
      return { ok: false, error: `微信身份校验失败（${data.errcode ?? res.status}）：${data.errmsg ?? '请重新扫码'}` };
    }
    return { ok: true, openid: data.openid, unionid: data.unionid };
  } catch {
    return { ok: false, error: '连接微信认证服务器失败，请重试' };
  }
}
