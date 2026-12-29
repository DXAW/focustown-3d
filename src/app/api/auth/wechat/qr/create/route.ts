import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { createQrSession } from '@/lib/qrSessionStore';
import { getWeChatConfig, resolveSiteOrigin } from '@/lib/wechatSession';

export const dynamic = 'force-dynamic';

/**
 * 生成真实可用手机微信「扫一扫」识别的登录二维码：
 * - 创建 5 分钟一次性扫码会话 Ticket（写入 GCP Firestore / 服务端持久库）
 * - 生成指向 /wx-scan/<ticket> 的高清标准二维码图片，供手机微信直接扫码打开确认
 */
export async function POST(request: Request) {
  try {
    const cfg = getWeChatConfig();
    const origin = resolveSiteOrigin(request, cfg.siteUrl);
    const session = await createQrSession();
    const scanUrl = `${origin}/wx-scan/${session.ticket}`;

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
