'use client';
import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Dices,
  MapPin,
  Check,
  Mail,
  Lock,
  LogIn,
  UserPlus,
  LogOut,
  ShieldCheck,
  Cloud,
  HardDrive,
  X,
  Sparkles,
  QrCode,
  ArrowLeft,
  RefreshCw,
  Smartphone,
  Loader2,
} from 'lucide-react';
import { useUserStore } from '@/stores/useUserStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { useSeatedOccupants } from '@/stores/selectors';
import {
  DEFAULT_AVATAR,
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_COLORS,
  STATUS_TAGS,
} from '@/constants/shopItems';
import { SEAT_COUNT } from '@/constants/seats';
import type { AvatarConfig, HairStyle, Outfit } from '@/types';
import { playChime } from '@/lib/audioEngine';
import {
  fetchWeChatStatus,
  isCloudAuthEnabled,
  pullServerSession,
  signInAccount,
  signInWeChatServer,
  signOutAccount,
  signUpAccount,
} from '@/lib/auth';

function WeChatIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8.69 3.5C4.45 3.5 1 6.38 1 9.93c0 2.01 1.11 3.81 2.86 4.98l-.72 2.18 2.54-1.27c.94.29 1.95.46 3.01.46.31 0 .61-.02.91-.05-.2-.63-.31-1.3-.31-1.99 0-3.44 3.24-6.23 7.23-6.23.25 0 .49.01.73.04C16.38 5.42 12.88 3.5 8.69 3.5zm-2.55 5.1c-.55 0-1-.43-1-.97s.45-.97 1-.97 1 .43 1 .97-.45.97-1 .97zm5.15 0c-.55 0-1-.43-1-.97s.45-.97 1-.97 1 .43 1 .97-.45.97-1 .97zM23 14.33c0-2.96-2.96-5.36-6.6-5.36-3.65 0-6.6 2.4-6.6 5.36s2.95 5.36 6.6 5.36c.76 0 1.5-.11 2.18-.3l2.06 1.03-.58-1.76c1.77-.97 2.94-2.55 2.94-4.33zm-8.75-.74c-.45 0-.82-.36-.82-.8s.37-.8.82-.8.82.36.82.8-.37.8-.82.8zm4.3 0c-.45 0-.82-.36-.82-.8s.37-.8.82-.8.82.36.82.8-.37.8-.82.8z" />
    </svg>
  );
}

const RANDOM_NAMES = ['深夜旅人', '雪山听风', '海港咖啡师', '星海漫游者', '云朵小熊', '松林书客', '晚风橘猫', '橘子汽水'];
const REGIONS = ['🇨🇳', '🇯🇵', '🇰🇷', '🇸🇬', '🇺🇸', '🇬🇧', '🇨🇦', ''];
const HAIRSTYLES: { id: HairStyle; label: string }[] = [
  { id: 'short', label: '清爽短发' },
  { id: 'bun', label: '丸子头' },
  { id: 'bob', label: '波波头' },
  { id: 'curly', label: '羊毛卷' },
];
const OUTFITS: { id: Outfit; label: string }[] = [
  { id: 'hoodie', label: '软糯卫衣' },
  { id: 'sweater', label: '围巾毛衣' },
  { id: 'cardigan', label: '针织开衫' },
  { id: 'shirt', label: '学院衬衫' },
];

/**
 * 商用级用户注册 / 登录 / 微信登录 / 账号中心弹窗：
 * - 支持「微信一键扫码登录（微信开放平台 OAuth 2.0 + 演示扫码体验）」「免费邮箱注册」「已有账号登录」与「游客先逛逛」
 * - 点击顶部账号按钮随时打开：已注册/微信登录用户可查看同步状态、资产概览或退出切换账号；游客可一键升级保留资产
 */
export function OnboardingModal() {
  const registered = useUserStore((s) => s.registered);
  const accountEmail = useUserStore((s) => s.accountEmail);
  const authMode = useUserStore((s) => s.authMode);
  const authOpen = useRoomStore((s) => s.authOpen);
  const setAuthOpen = useRoomStore((s) => s.setAuthOpen);
  const user = useUserStore();
  const occupants = useSeatedOccupants();

  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<'signup' | 'signin'>('signup');
  const [wechatPanel, setWechatPanel] = useState(false);
  const [wechatConfigured, setWechatConfigured] = useState(false);
  const [wxDemoName, setWxDemoName] = useState('微信旅人');
  const [showQuickFallback, setShowQuickFallback] = useState(false);
  const [qrTicket, setQrTicket] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrScanUrl, setQrScanUrl] = useState<string | null>(null);
  const [qrMode, setQrMode] = useState<'miniprogram' | 'web_qr'>('web_qr');
  const [qrEnvVersion, setQrEnvVersion] = useState<string | null>(null);
  const [qrMiniError, setQrMiniError] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<'loading' | 'pending' | 'scanned' | 'confirmed' | 'cancelled' | 'expired'>('loading');
  const [qrRemainingSec, setQrRemainingSec] = useState(300);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState(user.nickname);
  const [region, setRegion] = useState(user.region || '🇨🇳');
  const [statusTag, setStatusTag] = useState(user.statusTag || '看书');
  const [avatar, setAvatar] = useState<AvatarConfig>(user.avatar ?? DEFAULT_AVATAR);
  const [chosenSeat, setChosenSeat] = useState<number | 'auto'>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 向服务端申请一张真实可供手机微信「扫一扫」识别的动态二维码（配置小程序密钥后自动下发腾讯官方小程序太阳码） */
  const refreshWeChatQr = useCallback(async () => {
    setQrStatus('loading');
    setError(null);
    setQrMiniError(null);
    try {
      const res = await fetch('/api/auth/wechat/qr/create', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: 'miniprogram' | 'web_qr';
        envVersion?: string;
        miniError?: string | null;
        ticket?: string;
        scanUrl?: string;
        qrDataUrl?: string;
        expiresAt?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ticket || !data.qrDataUrl) {
        setQrStatus('expired');
        setError(data.error || '二维码生成失败，请点击重试');
        return;
      }
      setQrMode(data.mode === 'miniprogram' ? 'miniprogram' : 'web_qr');
      setQrEnvVersion(data.envVersion ?? null);
      setQrMiniError(data.miniError ?? null);
      setQrTicket(data.ticket);
      setQrDataUrl(data.qrDataUrl);
      setQrScanUrl(data.scanUrl ?? null);
      setQrRemainingSec(Math.max(60, Math.floor(((data.expiresAt ?? Date.now() + 300_000) - Date.now()) / 1000)));
      setQrStatus('pending');
    } catch {
      setQrStatus('expired');
      setError('网络繁忙，二维码加载失败');
    }
  }, []);

  // 打开扫码面板时自动生成真二维码并开启 1.4 秒实时轮询（pending → scanned → confirmed → 自动核销登录）
  useEffect(() => {
    if (!wechatPanel) return;
    if (!qrTicket) {
      void refreshWeChatQr();
      return;
    }
    if (qrStatus === 'expired' || qrStatus === 'cancelled' || qrStatus === 'confirmed') return;

    let stopped = false;
    const poll = async () => {
      if (stopped || !qrTicket) return;
      try {
        const res = await fetch(`/api/auth/wechat/qr/poll?ticket=${encodeURIComponent(qrTicket)}`, { cache: 'no-store' });
        if (!res.ok || stopped) return;
        const data = (await res.json()) as {
          status?: 'pending' | 'scanned' | 'confirmed' | 'cancelled' | 'expired' | 'claimed';
          remainingSec?: number;
        };
        if (typeof data.remainingSec === 'number') setQrRemainingSec(data.remainingSec);
        if (data.status === 'scanned') {
          setQrStatus('scanned');
        } else if (data.status === 'cancelled') {
          setQrStatus('cancelled');
        } else if (data.status === 'expired') {
          setQrStatus('expired');
        } else if (data.status === 'confirmed') {
          setQrStatus('confirmed');
          stopped = true;
          // 手机已确认！立刻向服务端核销一次性 Ticket，写入 30 天 HttpOnly Cookie 并拉取 GCP 云端档案
          const st = useUserStore.getState();
          const td = useTodoStore.getState();
          const claimRes = await fetch('/api/auth/wechat/qr/claim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ticket: qrTicket,
              guestSnapshot: {
                region: st.region,
                statusTag: st.statusTag,
                avatar: st.avatar,
                beans: st.beans,
                totalBeansEarned: st.totalBeansEarned,
                unlocked: st.unlocked,
                sessions: st.sessions,
                books: st.books,
                preferredTheme: st.preferredTheme,
                petBond: st.petBond,
                petName: st.petName,
                checkInDates: st.checkInDates,
                lastCheckInDate: st.lastCheckInDate,
                claimedQuests: st.claimedQuests,
                visitedThemes: st.visitedThemes,
                journalEntries: st.journalEntries,
                todos: td.items,
                activePlan: td.activePlan,
              },
            }),
          });
          const claimed = (await claimRes.json()) as {
            ok?: boolean;
            isNew?: boolean;
            userId?: string;
            accountKey?: string;
            createdAt?: string;
            persistedTo?: 'gcp_firestore' | 'supabase_postgres' | 'server_file';
            snapshot?: Parameters<typeof st.hydrateAccount>[0]['snapshot'] & {
              todos?: Parameters<typeof td.hydrateTodos>[0];
              activePlan?: Parameters<typeof td.hydrateTodos>[1];
            };
          };
          if (claimRes.ok && claimed.ok && claimed.userId && claimed.accountKey && claimed.createdAt) {
            st.hydrateAccount({
              userId: claimed.userId,
              accountEmail: claimed.accountKey,
              authMode: 'wechat',
              authCreatedAt: claimed.createdAt,
              snapshot: claimed.snapshot,
            });
            st.setSyncMeta({
              lastSyncedAt: new Date().toISOString(),
              storageBackend: claimed.persistedTo ?? 'server_file',
            });
            if (claimed.snapshot?.todos || claimed.snapshot?.activePlan !== undefined) {
              td.hydrateTodos(claimed.snapshot.todos, claimed.snapshot.activePlan);
            }
            const room = useRoomStore.getState();
            if (room.mySeat === null) room.sitAt(1);
            room.setAuthOpen(false);
            setWechatPanel(false);
            setQrTicket(null);
            playChime('complete');
            const storeTag =
              claimed.persistedTo === 'gcp_firestore'
                ? 'GCP Firestore 云数据库'
                : claimed.persistedTo === 'supabase_postgres'
                  ? 'Supabase 云数据库'
                  : '服务端持久库';
            room.toast(
              claimed.isNew
                ? `手机微信扫码登录成功！欢迎「${claimed.snapshot?.nickname ?? '微信旅人'}」，已赠 80 豆并写入${storeTag} 💚`
                : `手机微信扫码登录成功！「${claimed.snapshot?.nickname ?? '微信旅人'}」已从${storeTag}完整恢复全部档案 💚`,
              '💚',
            );
          } else {
            setQrStatus('expired');
            setError('扫码凭证核销失败，请刷新二维码重试');
          }
        }
      } catch {
        // ignore transient poll error
      }
    };

    const timer = window.setInterval(() => void poll(), 1400);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [wechatPanel, qrTicket, qrStatus, refreshWeChatQr]);

  useEffect(() => {
    setHydrated(true);
    const st = useUserStore.getState();
    setNickname(st.nickname);
    setWxDemoName(st.nickname || '微信旅人');
    setRegion(st.region || '🇨🇳');
    setStatusTag(st.statusTag || '看书');
    setAvatar(st.avatar ?? DEFAULT_AVATAR);

    // 检测微信开放平台配置状态，并自动恢复 30 天服务端持久化会话（微信 OAuth 回调 / 微信已登录 / 邮箱已登录）
    void (async () => {
      const [status, server] = await Promise.all([fetchWeChatStatus(), pullServerSession()]);
      setWechatConfigured(status.configured);

      if (server.storage) {
        useUserStore.getState().setSyncMeta({ storageBackend: server.storage.backend });
      }

      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const wxFlag = params.get('wx_login');
      if (wxFlag) {
        params.delete('wx_login');
        const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }

      // 只要服务端存在已验签的 30 天登录态（微信 OAuth 回调或刷新页面后自动续期），即拉取最新全量持久化档案
      if (server.authenticated && server.account) {
        const cur = useUserStore.getState();
        const acc = server.account;
        const authMode: 'wechat' | 'supabase' | 'local' =
          acc.provider === 'wechat'
            ? 'wechat'
            : server.storage?.backend === 'gcp_firestore' || server.storage?.backend === 'supabase_postgres'
              ? 'supabase'
              : 'local';
        cur.hydrateAccount({
          userId: acc.userId,
          accountEmail: acc.accountKey,
          authMode,
          authCreatedAt: acc.createdAt,
          snapshot: acc.snapshot,
        });
        cur.setSyncMeta({
          lastSyncedAt: acc.updatedAt,
          storageBackend: server.storage?.backend ?? 'server_file',
        });
        if (acc.snapshot?.todos || acc.snapshot?.activePlan !== undefined) {
          useTodoStore.getState().hydrateTodos(acc.snapshot.todos, acc.snapshot.activePlan);
        }
        const room = useRoomStore.getState();
        if (room.mySeat === null) room.sitAt(1);
        if (wxFlag === 'success') {
          room.setAuthOpen(false);
          playChime('complete');
          room.toast(`微信授权登录成功！欢迎「${acc.nickname}」，已同步全部云端专注档案 💚`, '💚');
        }
      } else if (wxFlag && wxFlag !== 'success') {
        setError('微信授权未完成或已取消，请重新扫码尝试');
      }
    })();
  }, []);

  if (!hydrated) return null;
  const visible = !registered || authOpen;
  if (!visible) return null;

  const isFormalAccount = !!accountEmail && authMode !== 'guest';
  const cloudReady = isCloudAuthEnabled();
  const takenSeats = new Set(occupants.map((o) => o.seatIndex));
  const freeSeats = Array.from({ length: SEAT_COUNT }, (_, i) => i).filter((i) => !takenSeats.has(i));

  const pickSeat = () => {
    const currentSeat = useRoomStore.getState().mySeat;
    if (registered && currentSeat !== null) return currentSeat;
    return chosenSeat !== 'auto' && !takenSeats.has(chosenSeat)
      ? chosenSeat
      : freeSeats.length
        ? freeSeats[Math.floor(Math.random() * freeSeats.length)]
        : 4;
  };

  const finishSit = (seat: number, toastMsg: string) => {
    const room = useRoomStore.getState();
    room.sitAt(seat);
    room.setAuthOpen(false);
    setWechatPanel(false);
    playChime('complete');
    room.toast(toastMsg, '✨');
  };

  const onClickWeChatLogin = () => {
    setError(null);
    if (wechatConfigured) {
      window.location.href = '/api/auth/wechat/start';
      return;
    }
    setQrTicket(null);
    setShowQuickFallback(false);
    setWechatPanel(true);
  };

  const onConfirmDemoWeChat = async () => {
    const cleanName = wxDemoName.trim().slice(0, 12) || nickname.trim() || '微信旅人';
    setBusy(true);
    setError(null);
    const st = useUserStore.getState();
    const td = useTodoStore.getState();
    const wxBonus = st.authMode === 'guest' ? 80 : 0;

    const record = await signInWeChatServer({
      nickname: cleanName,
      snapshot: {
        nickname: cleanName,
        region,
        statusTag,
        avatar,
        beans: st.beans + wxBonus,
        totalBeansEarned: st.totalBeansEarned + wxBonus,
        unlocked: st.unlocked,
        sessions: st.sessions,
        books: st.books,
        preferredTheme: st.preferredTheme,
        petBond: st.petBond,
        petName: st.petName,
        checkInDates: st.checkInDates,
        lastCheckInDate: st.lastCheckInDate,
        claimedQuests: st.claimedQuests,
        visitedThemes: st.visitedThemes,
        journalEntries: st.journalEntries,
        todos: td.items,
        activePlan: td.activePlan,
      },
    });
    setBusy(false);

    user.hydrateAccount({
      userId: record.userId,
      accountEmail: record.accountKey,
      authMode: 'wechat',
      authCreatedAt: record.createdAt,
      snapshot: record.snapshot,
    });
    user.setSyncMeta({
      lastSyncedAt: new Date().toISOString(),
      storageBackend: record.persistedTo,
    });
    if (record.snapshot.todos || record.snapshot.activePlan !== undefined) {
      useTodoStore.getState().hydrateTodos(record.snapshot.todos, record.snapshot.activePlan);
    }

    const seat = pickSeat();
    const storeTag =
      record.persistedTo === 'gcp_firestore'
        ? 'GCP Firestore 云数据库'
        : record.persistedTo === 'supabase_postgres'
          ? 'Supabase 云数据库'
          : '服务端持久库';
    finishSit(
      seat,
      record.isNew
        ? `微信登录成功！欢迎「${record.snapshot.nickname}」，已赠 80 豆并写入${storeTag} 💚`
        : `微信账号「${record.snapshot.nickname}」已从${storeTag}完整恢复全部数据 💚`,
    );
  };

  const onSubmitSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const cleanName = nickname.trim() || '深夜旅人';
    const st = useUserStore.getState();
    const td = useTodoStore.getState();
    const res = await signUpAccount({
      email,
      password,
      snapshot: {
        nickname: cleanName,
        region,
        statusTag,
        avatar,
        beans: st.beans + (st.authMode === 'guest' ? 80 : 0),
        totalBeansEarned: st.totalBeansEarned + (st.authMode === 'guest' ? 80 : 0),
        unlocked: st.unlocked,
        sessions: st.sessions,
        books: st.books,
        preferredTheme: st.preferredTheme,
        petBond: st.petBond,
        petName: st.petName,
        checkInDates: st.checkInDates,
        lastCheckInDate: st.lastCheckInDate,
        claimedQuests: st.claimedQuests,
        visitedThemes: st.visitedThemes,
        journalEntries: st.journalEntries,
        todos: td.items,
        activePlan: td.activePlan,
      },
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (st.authMode === 'guest') st.addBeans(80);
    user.completeOnboarding({
      nickname: cleanName,
      region,
      statusTag,
      avatar,
      accountEmail: res.session.email,
      authMode: res.session.provider,
      userId: res.session.userId,
      authCreatedAt: res.session.createdAt,
    });
    user.setSyncMeta({
      lastSyncedAt: new Date().toISOString(),
      storageBackend: res.persistedTo ?? 'server_file',
    });
    const seat = pickSeat();
    finishSit(
      seat,
      res.needsEmailConfirm
        ? `注册成功！验证邮件已发往 ${res.session.email}，已赠 80 咖啡豆并落座 ${seat + 1} 号位`
        : `欢迎加入 FocusTown！「${cleanName}」注册成功并已开启数据持久化 ☕`,
    );
  };

  const onSubmitSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await signInAccount({ email, password });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    user.hydrateAccount({
      userId: res.session.userId,
      accountEmail: res.session.email,
      authMode: res.session.provider,
      authCreatedAt: res.session.createdAt,
      snapshot: res.snapshot,
    });
    user.setSyncMeta({
      lastSyncedAt: new Date().toISOString(),
      storageBackend: res.persistedTo ?? 'server_file',
    });
    if (res.snapshot?.todos || res.snapshot?.activePlan !== undefined) {
      useTodoStore.getState().hydrateTodos(res.snapshot.todos, res.snapshot.activePlan);
    }
    const seat = pickSeat();
    finishSit(seat, `欢迎回来，${res.snapshot?.nickname ?? user.nickname}！已从服务端恢复全部专注档案 ☕`);
  };

  const onGuestTrial = () => {
    const cleanName = nickname.trim() || '深夜旅人';
    user.completeOnboarding({
      nickname: cleanName,
      region,
      statusTag,
      avatar,
      accountEmail: null,
      authMode: 'guest',
    });
    const seat = pickSeat();
    finishSit(seat, `以游客身份入座 ${seat + 1} 号位，随时可在右上角免费注册或微信登录保存进度～`);
  };

  const onSignOut = async () => {
    await signOutAccount();
    useRoomStore.getState().sitAt(null);
    user.logoutToGuest();
    useTodoStore.getState().resetTodos();
    setEmail('');
    setPassword('');
    setWechatPanel(false);
    setTab('signin');
    useRoomStore.getState().toast('已安全退出登录，可切换其他账号或微信重新登录', '👋');
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => registered && setAuthOpen(false)}
        className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-5"
      >
        <motion.div
          onClick={(e) => e.stopPropagation()}
          initial={{ y: 22, scale: 0.96 }}
          animate={{ y: 0, scale: 1 }}
          className="glass-panel relative max-h-[92vh] w-full max-w-[470px] overflow-y-auto rounded-3xl p-5 text-cream-50"
        >
          {registered && (
            <button
              onClick={() => {
                setWechatPanel(false);
                setAuthOpen(false);
              }}
              aria-label="关闭弹窗"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-cream-200/75 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {/* 情况 A：已登录正式账号 → 展示商用账号中心 */}
          {isFormalAccount && authOpen ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ring-1 ${
                    authMode === 'wechat'
                      ? 'bg-[#07C160]/20 text-[#5ae392] ring-[#07C160]/45'
                      : 'bg-amber-400/20 ring-amber-300/40'
                  }`}
                >
                  {authMode === 'wechat' ? <WeChatIcon className="h-6 w-6" /> : user.region || '✨'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-extrabold text-amber-100">{user.nickname}</h2>
                    {authMode === 'wechat' ? (
                      <span className="rounded-full bg-[#07C160]/25 px-2 py-0.5 text-[10px] font-semibold text-[#79f2a8]">
                        微信已绑定
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                        正式会员
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs text-cream-200/75">
                    {authMode === 'wechat' ? `微信授权账号（${accountEmail?.replace(/^wx:/, 'ID: ')}）` : accountEmail}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-black/25 p-3">
                  <div className="font-mono text-lg font-bold text-amber-300">{user.beans}</div>
                  <div className="text-[11px] text-cream-200/65">咖啡豆余额</div>
                </div>
                <div className="rounded-2xl bg-black/25 p-3">
                  <div className="font-mono text-lg font-bold text-emerald-300">{user.sessions.length}</div>
                  <div className="text-[11px] text-cream-200/65">专注轮次</div>
                </div>
                <div className="rounded-2xl bg-black/25 p-3">
                  <div className="font-mono text-lg font-bold text-rose-300">{user.petBond}</div>
                  <div className="text-[11px] text-cream-200/65">宠物亲密度</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl bg-white/6 px-3.5 py-2.5 text-xs text-cream-200/85">
                {authMode === 'supabase' ? (
                  <>
                    <Cloud className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>云端账号已实时同步，换设备登录即可自动恢复你的全部专注记录与装扮。</span>
                  </>
                ) : authMode === 'wechat' ? (
                  <>
                    <WeChatIcon className="h-4 w-4 shrink-0 text-[#07C160]" />
                    <span>
                      {wechatConfigured
                        ? '已通过微信开放平台 OAuth 2.0 正式授权登录，登录态经 HttpOnly 签名 Cookie 保护。'
                        : '已通过微信登录通道绑定当前档案；在 Cloud Run 配置 WECHAT_APP_ID 后即可切换正式扫码跨端同步。'}
                    </span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>账号数据已加密保存于本机多账号库，退出或切换账号后重新登录可完整找回。</span>
                  </>
                )}
              </div>

              <button
                id="btn-auth-logout"
                onClick={onSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500/20 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30"
              >
                <LogOut className="h-4 w-4" />
                退出当前账号 / 切换用户
              </button>
            </div>
          ) : wechatPanel ? (
            /* 情况 B-1：真手机微信扫一扫登录面板（实时动态二维码 + 4 状态联动 + GCP 云端持久化） */
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWechatPanel(false);
                    setQrTicket(null);
                  }}
                  className="rounded-xl bg-white/10 p-1.5 text-cream-100 hover:bg-white/20"
                  aria-label="返回"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5">
                  <WeChatIcon className="h-5 w-5 text-[#07C160]" />
                  <h2 className="text-base font-extrabold text-cream-50">微信扫码登录</h2>
                </div>
                <span className="ml-auto rounded-full bg-[#07C160]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#7ef2ab]">
                  {qrMode === 'miniprogram'
                    ? `官方小程序真扫码${qrEnvVersion === 'trial' ? ' · 体验版' : qrEnvVersion === 'release' ? ' · 正式版' : ''}`
                    : '手机微信扫一扫'}
                </span>
              </div>

              <div className="flex flex-col items-center rounded-2xl bg-white/95 p-4 text-night-900 shadow-inner">
                <div className="relative flex h-[212px] w-[212px] items-center justify-center overflow-hidden rounded-2xl border-2 border-[#07C160]/35 bg-white p-2 shadow-sm">
                  {qrStatus === 'loading' || !qrDataUrl ? (
                    <div className="flex flex-col items-center gap-2 text-xs text-slate-500">
                      <Loader2 className="h-8 w-8 animate-spin text-[#07C160]" />
                      <span>正在生成安全登录码...</span>
                    </div>
                  ) : (
                    <>
                      {/* 真实可被手机微信「扫一扫」识别的官方小程序太阳码或标准二维码 */}
                      <img
                        id="img-wechat-qr"
                        src={qrDataUrl}
                        alt="微信扫码登录 FocusTown 3D"
                        data-scan-url={qrScanUrl ?? ''}
                        data-qr-mode={qrMode}
                        className={`h-full w-full rounded-lg object-contain transition ${
                          qrStatus === 'scanned' || qrStatus === 'expired' || qrStatus === 'cancelled'
                            ? 'opacity-20 blur-[2px]'
                            : 'opacity-100'
                        }`}
                      />
                      {/* 仅标准二维码叠加中心微信角标；官方小程序太阳码自带中心徽标不遮挡 */}
                      {qrStatus === 'pending' && qrMode !== 'miniprogram' && (
                        <div className="pointer-events-none absolute flex h-8 w-8 items-center justify-center rounded-lg bg-[#07C160] text-white shadow-md ring-2 ring-white">
                          <WeChatIcon className="h-4 w-4" />
                        </div>
                      )}
                    </>
                  )}

                  {/* 状态遮罩：手机已扫码，等待确认 */}
                  {qrStatus === 'scanned' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/88 px-3 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#07C160]/15 text-[#07C160]">
                        <Smartphone className="h-6 w-6 animate-pulse" />
                      </div>
                      <p className="mt-2 text-xs font-extrabold text-emerald-800">手机微信已扫码</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {qrMode === 'miniprogram' ? '请在微信小程序内点击「确认登录电脑端」' : '请在手机上点击「确认登录电脑端」'}
                      </p>
                    </div>
                  )}

                  {/* 状态遮罩：已确认，正在自动拉取档案 */}
                  {qrStatus === 'confirmed' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/92 px-3 text-center">
                      <Loader2 className="h-8 w-8 animate-spin text-[#07C160]" />
                      <p className="mt-2 text-xs font-extrabold text-emerald-800">已确认！正在同步云端档案...</p>
                    </div>
                  )}

                  {/* 状态遮罩：过期或取消 */}
                  {(qrStatus === 'expired' || qrStatus === 'cancelled') && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/92 px-3 text-center">
                      <p className="text-xs font-bold text-slate-700">
                        {qrStatus === 'cancelled' ? '手机端已取消登录' : '二维码已过期'}
                      </p>
                      <button
                        id="btn-refresh-wechat-qr"
                        type="button"
                        onClick={() => void refreshWeChatQr()}
                        className="mt-2.5 inline-flex items-center gap-1 rounded-xl bg-[#07C160] px-3.5 py-1.5 text-xs font-bold text-white shadow hover:bg-[#06ad56]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        刷新二维码
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs font-bold text-slate-800">
                  <QrCode className="h-4 w-4 text-[#07C160]" />
                  <span>
                    {qrMode === 'miniprogram'
                      ? '打开手机微信「扫一扫」，识别官方小程序码授权登录'
                      : '打开手机微信「扫一扫」，扫描上方二维码'}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                  <span>
                    有效期 {String(Math.floor(qrRemainingSec / 60)).padStart(2, '0')}:
                    {String(qrRemainingSec % 60).padStart(2, '0')}
                  </span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => void refreshWeChatQr()}
                    className="inline-flex items-center gap-0.5 font-semibold text-[#07C160] hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    换一张码
                  </button>
                </div>
                <p className="mt-1.5 text-center text-[10px] text-slate-400">
                  {qrMode === 'miniprogram'
                    ? '腾讯官方 wx.login() 真实 OpenID 认证 · 确认后 1 秒自动登录并同步 GCP 云端档案'
                    : '首次扫码送 80 咖啡豆 · 手机确认后电脑端 1 秒自动登录并同步 GCP 云端档案'}
                </p>
                {qrMiniError && (
                  <p className="mt-1 text-center text-[10px] text-amber-600">
                    小程序太阳码未就绪（{qrMiniError}），已自动切换标准扫码模式
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-200 ring-1 ring-rose-400/30">
                  {error}
                </div>
              )}

              {wechatConfigured && (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = '/api/auth/wechat/start';
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#07C160] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#06ad56]"
                >
                  <WeChatIcon className="h-4 w-4" />
                  跳转微信开放平台官方授权页
                </button>
              )}

              {/* 手边无手机时的本机快捷微信登录折叠入口 */}
              <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                <button
                  id="btn-toggle-wechat-quick"
                  type="button"
                  onClick={() => setShowQuickFallback((v) => !v)}
                  className="flex w-full items-center justify-between text-[11px] text-cream-200/70 hover:text-cream-50"
                >
                  <span>手边没拿手机？使用本机微信昵称快捷登录</span>
                  <span className="text-[#6ef0a4]">{showQuickFallback ? '收起' : '展开'}</span>
                </button>
                {showQuickFallback && (
                  <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                    <input
                      id="input-wechat-demo-name"
                      value={wxDemoName}
                      onChange={(e) => setWxDemoName(e.target.value)}
                      maxLength={12}
                      placeholder="输入微信昵称..."
                      className="w-full rounded-xl bg-white/10 px-3 py-2 text-xs text-cream-50 outline-none ring-1 ring-white/15 focus:ring-[#07C160]"
                    />
                    <button
                      id="btn-wechat-demo-confirm"
                      type="button"
                      disabled={busy}
                      onClick={() => void onConfirmDemoWeChat()}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#07C160]/90 py-2 text-xs font-bold text-white transition hover:bg-[#07C160] disabled:opacity-60"
                    >
                      <WeChatIcon className="h-3.5 w-3.5" />
                      {busy ? '正在登录并同步...' : '确认快捷登录（送 80 豆）'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* 情况 B：首次入镇或游客升级 → 商用注册 / 登录表单 */
            <div>
              <div className="flex items-center justify-between gap-2 pr-7">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    <h1 className="font-display text-xl tracking-wide text-cream-50">FocusTown 3D</h1>
                  </div>
                  <p className="mt-0.5 text-xs text-cream-200/75">
                    {registered ? '绑定邮箱即可永久保存咖啡豆、装扮与专注档案，并赠 80 咖啡豆 ☕' : '你的 24 小时 3D 治愈系线上自习小镇'}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  {takenSeats.size} 人在座 · {freeSeats.length} 空位
                </span>
              </div>

              {/* 微信一键扫码登录（主推免密极速通道） */}
              <button
                id="btn-wechat-login"
                type="button"
                onClick={onClickWeChatLogin}
                className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#07C160] py-2.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#06ad56] active:scale-[0.99]"
              >
                <WeChatIcon className="h-4 w-4" />
                <span>{wechatConfigured ? '微信一键扫码登录（免密送 80 豆）' : '微信扫码登录（送 80 豆）'}</span>
              </button>

              <div className="my-2.5 flex items-center gap-2 text-[10px] text-cream-200/45">
                <div className="h-px flex-1 bg-white/10" />
                <span>或使用邮箱密码注册 / 登录</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* 注册 / 登录双标签切换 */}
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-black/30 p-1 text-xs font-bold">
                <button
                  id="tab-auth-signup"
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                    tab === 'signup' ? 'bg-amber-400 text-night-900 shadow-sm' : 'text-cream-200/80 hover:text-cream-50'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  免费注册（送 80 豆）
                </button>
                <button
                  id="tab-auth-signin"
                  type="button"
                  onClick={() => {
                    setTab('signin');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                    tab === 'signin' ? 'bg-amber-400 text-night-900 shadow-sm' : 'text-cream-200/80 hover:text-cream-50'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  已有账号登录
                </button>
              </div>

              {error && (
                <div className="mt-3 rounded-xl bg-rose-500/20 px-3 py-2 text-xs text-rose-200 ring-1 ring-rose-400/35">
                  {error}
                </div>
              )}

              {tab === 'signin' ? (
                <form onSubmit={onSubmitSignIn} className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-cream-200/85">邮箱地址</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-cream-200/45" />
                      <input
                        id="input-signin-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl bg-white/10 py-2 pl-9 pr-3 text-sm text-cream-50 outline-none ring-1 ring-white/15 focus:ring-amber-300"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-cream-200/85">登录密码</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-cream-200/45" />
                      <input
                        id="input-signin-password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="输入密码（至少 6 位）"
                        className="w-full rounded-xl bg-white/10 py-2 pl-9 pr-3 text-sm text-cream-50 outline-none ring-1 ring-white/15 focus:ring-amber-300"
                      />
                    </div>
                  </div>
                  <button
                    id="btn-auth-signin"
                    type="submit"
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-sm font-extrabold text-night-900 shadow-lg transition hover:bg-amber-300 disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" />
                    {busy ? '正在登录…' : '登录并回到自习室'}
                  </button>
                </form>
              ) : (
                <form onSubmit={onSubmitSignUp} className="mt-3.5 space-y-2.5">
                  {/* 邮箱与密码 */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-cream-200/85">注册邮箱</label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-cream-200/45" />
                        <input
                          id="input-auth-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl bg-white/10 py-2 pl-8 pr-2.5 text-xs text-cream-50 outline-none ring-1 ring-white/15 focus:ring-amber-300"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-cream-200/85">设置密码</label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-cream-200/45" />
                        <input
                          id="input-auth-password"
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="至少 6 位密码"
                          className="w-full rounded-xl bg-white/10 py-2 pl-8 pr-2.5 text-xs text-cream-50 outline-none ring-1 ring-white/15 focus:ring-amber-300"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 昵称与地区 */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-cream-200/85">旅人昵称</label>
                    <div className="flex gap-2">
                      <input
                        id="input-onboarding-nickname"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        maxLength={12}
                        placeholder="输入你的昵称..."
                        className="flex-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs text-cream-50 outline-none ring-1 ring-white/15 focus:ring-amber-300"
                      />
                      <button
                        type="button"
                        onClick={() => setNickname(RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)])}
                        title="随机昵称"
                        className="rounded-xl bg-white/10 px-2.5 py-1.5 text-cream-100 hover:bg-white/20"
                      >
                        <Dices className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[11px] text-cream-200/75">地区：</span>
                    {REGIONS.map((r) => (
                      <button
                        type="button"
                        key={r || 'none'}
                        onClick={() => setRegion(r)}
                        className={`rounded-lg px-2 py-0.5 text-xs transition ${
                          region === r ? 'bg-amber-400/30 text-amber-100 ring-1 ring-amber-300' : 'bg-white/8 hover:bg-white/15'
                        }`}
                      >
                        {r || '隐藏'}
                      </button>
                    ))}
                  </div>

                  {/* 初始形象精简选择器 */}
                  <div className="space-y-2 rounded-2xl bg-black/25 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-200">定制初始 3D 形象</span>
                      <div className="flex gap-1">
                        {STATUS_TAGS.slice(0, 4).map((tag) => (
                          <button
                            type="button"
                            key={tag}
                            onClick={() => setStatusTag(tag)}
                            className={`rounded-full px-2 py-0.5 text-[10px] ${
                              statusTag === tag ? 'bg-amber-400 font-bold text-night-900' : 'bg-white/10 text-cream-200'
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {HAIRSTYLES.map((h) => (
                        <button
                          type="button"
                          key={h.id}
                          onClick={() => setAvatar({ ...avatar, hairStyle: h.id })}
                          className={`rounded-lg px-2 py-1 text-[11px] ${
                            avatar.hairStyle === h.id ? 'bg-cream-100 font-bold text-night-900' : 'bg-white/8 text-cream-200'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                      {OUTFITS.map((o) => (
                        <button
                          type="button"
                          key={o.id}
                          onClick={() => setAvatar({ ...avatar, outfit: o.id })}
                          className={`rounded-lg px-2 py-1 text-[11px] ${
                            avatar.outfit === o.id ? 'bg-amber-300 font-bold text-night-900' : 'bg-white/8 text-cream-200'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-cream-200/70">发色</span>
                      {HAIR_COLORS.slice(0, 5).map((c) => (
                        <button
                          type="button"
                          key={c}
                          onClick={() => setAvatar({ ...avatar, hairColor: c })}
                          style={{ backgroundColor: c }}
                          className={`h-4 w-4 rounded-full border ${avatar.hairColor === c ? 'scale-110 border-white ring-2 ring-amber-300' : 'border-white/30'}`}
                        />
                      ))}
                      <span className="ml-1 text-[11px] text-cream-200/70">衣色</span>
                      {OUTFIT_COLORS.slice(0, 5).map((c) => (
                        <button
                          type="button"
                          key={c}
                          onClick={() => setAvatar({ ...avatar, outfitColor: c })}
                          style={{ backgroundColor: c }}
                          className={`h-4 w-4 rounded-full border ${avatar.outfitColor === c ? 'scale-110 border-white ring-2 ring-amber-300' : 'border-white/30'}`}
                        />
                      ))}
                      <span className="ml-1 text-[11px] text-cream-200/70">肤色</span>
                      {SKIN_COLORS.slice(0, 3).map((c) => (
                        <button
                          type="button"
                          key={c}
                          onClick={() => setAvatar({ ...avatar, skinColor: c })}
                          style={{ backgroundColor: c }}
                          className={`h-4 w-4 rounded-full border ${avatar.skinColor === c ? 'scale-110 border-white ring-2 ring-amber-300' : 'border-white/30'}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* 座位分配（首次入镇时显示） */}
                  {!registered && (
                    <div className="rounded-2xl bg-black/25 p-2.5 text-xs">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1 font-semibold text-cream-100">
                          <MapPin className="h-3.5 w-3.5 text-amber-300" />
                          选择空位（默认一半座位已有 NPC）
                        </span>
                        <button
                          type="button"
                          onClick={() => setChosenSeat('auto')}
                          className={`rounded-full px-2 py-0.5 text-[10px] ${
                            chosenSeat === 'auto' ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40' : 'bg-white/10 text-cream-200/70'
                          }`}
                        >
                          自动分配
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {Array.from({ length: SEAT_COUNT }, (_, idx) => {
                          const occ = occupants.find((o) => o.seatIndex === idx);
                          const selected = chosenSeat === idx;
                          return (
                            <button
                              type="button"
                              key={idx}
                              disabled={!!occ}
                              onClick={() => setChosenSeat(idx)}
                              className={`rounded-lg py-1 text-center text-[10px] transition ${
                                occ
                                  ? 'cursor-not-allowed bg-white/5 text-cream-200/35'
                                  : selected
                                    ? 'bg-amber-400 font-bold text-night-900'
                                    : 'bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/25'
                              }`}
                            >
                              {occ ? `${idx + 1}号·有人` : `${idx + 1}号·空`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    id="btn-complete-onboarding"
                    type="submit"
                    disabled={busy}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-sm font-extrabold text-night-900 shadow-lg transition hover:bg-amber-300 active:scale-[0.99] disabled:opacity-60"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    {busy ? '正在创建账号…' : registered ? '免费注册并绑定当前进度（+80 豆）' : '免费注册账号并落座自习'}
                  </button>
                </form>
              )}

              {/* 低门槛游客试玩 + 商用隐私安全提示 */}
              <div className="mt-3 flex flex-col items-center gap-2 border-t border-white/10 pt-3">
                {!registered && (
                  <button
                    id="btn-guest-trial"
                    type="button"
                    onClick={onGuestTrial}
                    className="text-xs font-medium text-cream-200/80 underline-offset-4 transition hover:text-amber-200 hover:underline"
                  >
                    先用游客身份逛逛 →
                  </button>
                )}
                <div className="flex items-center gap-1.5 text-[10px] text-cream-200/50">
                  <ShieldCheck className="h-3 w-3 text-emerald-300/80" />
                  <span>
                    {cloudReady ? '已开启 Supabase 云端加密认证' : '商用级密码哈希保护 · 配置云端环境变量后自动升级跨设备同步'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
