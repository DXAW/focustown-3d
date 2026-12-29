'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Monitor, ShieldCheck, Sparkles, XCircle, Loader2 } from 'lucide-react';

const DEVICE_ID_KEY = 'focustown-wx-phone-device-id';
const SAVED_NAME_KEY = 'focustown-wx-phone-nickname';

function getOrCreatePhoneDeviceId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const created = `wxp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return `wxp_${Date.now().toString(36)}`;
  }
}

export default function WeChatScanConfirmPage({ params }: { params: { ticket: string } }) {
  const ticket = params.ticket;
  const [phase, setPhase] = useState<'loading' | 'ready' | 'confirmed' | 'cancelled' | 'expired'>('loading');
  const [nickname, setNickname] = useState('微信旅人');
  const [isReturning, setIsReturning] = useState(false);
  const [isWeChatUA, setIsWeChatUA] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsWeChatUA(/MicroMessenger/i.test(navigator.userAgent));
      setDeviceId(getOrCreatePhoneDeviceId());
      try {
        const saved = localStorage.getItem(SAVED_NAME_KEY);
        if (saved && saved.trim()) {
          setNickname(saved.trim());
          setIsReturning(true);
        }
      } catch {
        // ignore
      }
    }

    // 扫码打开页面后立即通知 PC 端进入「手机已扫码，等待确认」状态
    void (async () => {
      try {
        const res = await fetch('/api/auth/wechat/qr/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticket }),
        });
        const data = (await res.json()) as { ok?: boolean; status?: string; error?: string };
        if (res.status === 410 || data.status === 'expired') {
          setPhase('expired');
        } else if (data.status === 'cancelled') {
          setPhase('cancelled');
        } else if (data.status === 'confirmed' || data.status === 'claimed') {
          setPhase('confirmed');
        } else {
          setPhase('ready');
        }
      } catch {
        setPhase('ready');
      }
    })();
  }, [ticket]);

  const onConfirm = async () => {
    const clean = nickname.trim().slice(0, 12) || '微信旅人';
    setBusy(true);
    setError(null);
    try {
      localStorage.setItem(SAVED_NAME_KEY, clean);
    } catch {
      // ignore
    }
    try {
      const res = await fetch('/api/auth/wechat/qr/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket,
          action: 'confirm',
          nickname: clean,
          deviceId: deviceId || getOrCreatePhoneDeviceId(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      setBusy(false);
      if (!res.ok || !data.ok) {
        if (res.status === 410) {
          setPhase('expired');
        } else {
          setError(data.error || '登录确认失败，请重试');
        }
        return;
      }
      setPhase('confirmed');
    } catch {
      setBusy(false);
      setError('网络不太稳定，请点击再试一次');
    }
  };

  const onCancel = async () => {
    setBusy(true);
    await fetch('/api/auth/wechat/qr/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket, action: 'cancel' }),
    }).catch(() => undefined);
    setBusy(false);
    setPhase('cancelled');
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0d141b] px-5 py-10 text-[#f8f3e8]">
      <div className="w-full max-w-[380px] rounded-3xl border border-white/10 bg-[#15202b]/95 p-6 shadow-2xl">
        {/* 顶部品牌区 */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#07C160]/20 text-[#07C160] ring-1 ring-[#07C160]/40">
            <Monitor className="h-7 w-7" />
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-lg font-extrabold tracking-wide">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>FocusTown 3D 自习小镇</span>
          </div>
          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#07C160]/15 px-3 py-0.5 text-[11px] font-semibold text-[#6cf5a6]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isWeChatUA ? '微信安全扫码登录确认' : '手机扫码授权电脑端登录'}
          </div>
        </div>

        {/* 主体状态机 */}
        {phase === 'loading' && (
          <div className="flex flex-col items-center py-10 text-sm text-white/70">
            <Loader2 className="h-7 w-7 animate-spin text-[#07C160]" />
            <p className="mt-3">正在安全连接电脑端会话...</p>
          </div>
        )}

        {phase === 'ready' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl bg-black/30 p-4 text-center">
              <p className="text-sm font-bold text-white">即将登录 FocusTown 电脑端</p>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                {isReturning
                  ? '已识别你的微信专属档案，确认后将自动同步全部咖啡豆、签到热力图与 AI 学习计划'
                  : '确认后自动绑定本机微信专属档案并同步至云端，首次登录即赠 80 咖啡豆 ☕'}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-white/75">
                {isReturning ? '你的自习昵称（已记住，可直接确认）' : '设置你的微信自习昵称（下次扫码免填）'}
              </label>
              <input
                id="input-phone-wx-nickname"
                type="text"
                maxLength={12}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="输入昵称..."
                className="w-full rounded-xl bg-white/10 px-3.5 py-2.5 text-sm text-white outline-none ring-1 ring-white/15 focus:ring-[#07C160]"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-center text-xs text-rose-200 ring-1 ring-rose-400/30">
                {error}
              </div>
            )}

            <button
              id="btn-phone-confirm-login"
              type="button"
              disabled={busy}
              onClick={() => void onConfirm()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#07C160] py-3.5 text-base font-extrabold text-white shadow-lg shadow-[#07C160]/25 transition hover:bg-[#06ad56] active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
              {busy ? '正在授权登录...' : '确认登录电脑端'}
            </button>

            <button
              id="btn-phone-cancel-login"
              type="button"
              disabled={busy}
              onClick={() => void onCancel()}
              className="w-full rounded-2xl bg-white/8 py-2.5 text-xs font-semibold text-white/70 transition hover:bg-white/12"
            >
              取消本次登录
            </button>
          </div>
        )}

        {phase === 'confirmed' && (
          <div className="mt-6 flex flex-col items-center rounded-2xl bg-[#07C160]/12 px-4 py-8 text-center ring-1 ring-[#07C160]/35">
            <CheckCircle2 className="h-12 w-12 text-[#07C160]" />
            <h2 className="mt-3 text-lg font-extrabold text-white">已确认登录电脑端！</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/75">
              欢迎 <strong className="text-amber-200">{nickname}</strong>，你的电脑屏幕会在 1 秒内自动进入自习室并恢复全部云端数据，现在可以关闭此页面了。
            </p>
          </div>
        )}

        {phase === 'cancelled' && (
          <div className="mt-6 flex flex-col items-center rounded-2xl bg-white/5 px-4 py-8 text-center">
            <XCircle className="h-11 w-11 text-white/50" />
            <h2 className="mt-3 text-base font-bold text-white">已取消登录</h2>
            <p className="mt-1 text-xs text-white/60">你可以安全关闭此页面，电脑端不会登录。</p>
          </div>
        )}

        {phase === 'expired' && (
          <div className="mt-6 flex flex-col items-center rounded-2xl bg-amber-400/10 px-4 py-8 text-center ring-1 ring-amber-300/30">
            <XCircle className="h-11 w-11 text-amber-300" />
            <h2 className="mt-3 text-base font-bold text-amber-100">二维码已过期</h2>
            <p className="mt-1 text-xs text-white/70">请在电脑端点击「刷新二维码」，再用微信扫一扫重新扫描即可。</p>
          </div>
        )}
      </div>
    </main>
  );
}
