import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { createQrSession } from '@/lib/qrSessionStore';
import { getWeChatConfig, resolveSiteOrigin } from '@/lib/wechatSession';
import { generateMiniProgramSunCode } from '@/lib/wechatMiniApi';

export const dynamic = 'force-dynamic';

/**
 * 生成真实可用手机微信「扫一扫」登录的二维码：
 * - 若已在 Cloud Run 配置 WECHAT_MINIAPP_ID + WECHAT_MINIAPP_SECRET：
 *   直接调用腾讯官方 wxa/getwxacodeunlimit 生成「微信小程序官方太阳码」（扫码直接拉起真小程序 wx.login() 获取真实微信 OpenID！）
 * - 若尚未配置小程序密钥（或太阳码接口报错）：
 *   自动回退为标准网页扫码二维码（/wx-scan/<ticket>），并附带诊断信息便于排查
 */
export async function POST(request: Request) {
  try {
    const cfg = getWeChatConfig();
    const origin = resolveSiteOrigin(request, cfg.siteUrl);
    const session = await createQrSession();
    const scanUrl = `${origin}/wx-scan/${session.ticket}`;

    // 优先生成腾讯官方微信小程序太阳码（100% 真微信 OpenID 登录）
    let miniError: string | null = null;
    if (cfg.miniConfigured) {
      const sunCode = await generateMiniProgramSunCode(session.ticket);
      if (sunCode.ok) {
        return NextResponse.json({
          ok: true,
          mode: 'miniprogram',
          envVersion: sunCode.envVersion,
          ticket: session.ticket,
          scanUrl,
          qrDataUrl: sunCode.qrDataUrl,
          expiresAt: session.expiresAt,
          officialOAuthAvailable: cfg.configured,
        });
      }
      miniError = sunCode.error;
    }

    const qrDataUrl = await QRCode.toDataURL(scanUrl, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f1f17',
        light: '#ffffff',
      },
    });

    return NextResponse.json({
      ok: true,
      mode: 'web_qr',
      miniError,
      ticket: session.ticket,
      scanUrl,
      qrDataUrl,
      expiresAt: session.expiresAt,
      officialOAuthAvailable: cfg.configured,
    });
  } catch {
    return NextResponse.json({ ok: false, error: '二维码生成失败，请稍后重试' }, { status: 500 });
  }
}
