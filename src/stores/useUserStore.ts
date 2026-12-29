'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AvatarConfig, BookItem, FocusSessionRecord, GraphicsQuality, HudSkin, ThemeId } from '@/types';
import { DEFAULT_AVATAR, DEFAULT_UNLOCKED } from '@/constants/shopItems';
import { uid } from '@/lib/utils';

const NICKNAMES = ['深夜旅人', '雨夜听书人', '晚风', '小熊软糖', '橘子汽水', '星星收集者', '慢热的猫'];

export interface UserSettings {
  showNameTags: boolean;
  ambientBots: boolean;
  strictMode: boolean;
  showTimerOnTag: boolean;
  quality: GraphicsQuality;
  hudSkin?: HudSkin;
  dndNotes?: boolean;
}

interface UserState {
  userId: string;
  registered: boolean;
  accountEmail: string | null;
  authMode: 'guest' | 'local' | 'supabase' | 'wechat';
  authCreatedAt: string | null;
  nickname: string;
  region: string;
  avatar: AvatarConfig;
  beans: number;
  totalBeansEarned: number;
  unlocked: string[];
  sessions: FocusSessionRecord[];
  books: BookItem[];
  statusTag: string;
  preferredTheme: ThemeId;
  settings: UserSettings;
  lastCheckInDate: string;
  checkInDates: string[];
  visitedThemes: ThemeId[];
  claimedQuests: string[];
  petBond: number; // 桌宠亲密度
  petName: string; // 自定义宠物昵称
  lastFortuneDate: string;
  todayFortune: { badge: string; title: string; message: string; lucky: string } | null;
  journalEntries: Record<string, { mood: string; note: string; updatedAt: string }>;
  stickyNotes: { id: string; author: string; text: string; color: string; emoji: string; createdAt: string }[];
  lastSyncedAt: string | null;
  storageBackend: 'gcp_firestore' | 'supabase_postgres' | 'server_file' | 'local';
  dailyGoalMinutes: number;
  setDailyGoalMinutes: (m: number) => void;
  setSyncMeta: (meta: {
    lastSyncedAt?: string | null;
    storageBackend?: 'gcp_firestore' | 'supabase_postgres' | 'server_file' | 'local';
  }) => void;
  completeOnboarding: (payload: {
    nickname: string;
    region: string;
    statusTag: string;
    avatar: AvatarConfig;
    accountEmail?: string | null;
    authMode?: 'guest' | 'local' | 'supabase' | 'wechat';
    userId?: string;
    authCreatedAt?: string;
  }) => void;
  hydrateAccount: (payload: {
    userId: string;
    accountEmail: string;
    authMode: 'local' | 'supabase' | 'wechat';
    authCreatedAt: string;
    snapshot?: Partial<{
      nickname: string;
      region: string;
      statusTag: string;
      avatar: AvatarConfig;
      beans: number;
      totalBeansEarned: number;
      unlocked: string[];
      sessions: FocusSessionRecord[];
      books: BookItem[];
      preferredTheme: ThemeId;
      petBond: number;
      petName: string;
      checkInDates: string[];
      lastCheckInDate: string;
      claimedQuests: string[];
      visitedThemes: ThemeId[];
      journalEntries: Record<string, { mood: string; note: string; updatedAt: string }>;
    }>;
  }) => void;
  logoutToGuest: () => void;
  setNickname: (n: string) => void;
  setRegion: (r: string) => void;
  setAvatar: (a: AvatarConfig) => void;
  setStatusTag: (t: string) => void;
  setPreferredTheme: (t: ThemeId) => void;
  updateSettings: (s: Partial<UserSettings>) => void;
  addBeans: (n: number) => void;
  purchase: (itemId: string, price: number) => boolean;
  addSession: (s: FocusSessionRecord) => void;
  addBook: (b: Omit<BookItem, 'id' | 'currentPage' | 'totalFocusMinutes' | 'status'>) => void;
  updateBook: (id: string, patch: Partial<BookItem>) => void;
  removeBook: (id: string) => void;
  claimDailyCheckIn: (today: string) => boolean;
  markThemeVisited: (t: ThemeId) => void;
  claimQuest: (id: string, reward: number) => boolean;
  addPetBond: (delta: number) => void;
  setPetName: (name: string) => void;
  drawDailyFortune: (today: string, fortune: { badge: string; title: string; message: string; lucky: string }) => boolean;
  saveJournalEntry: (date: string, mood: string, note: string) => void;
  addStickyNote: (payload: { author: string; text: string; color: string; emoji: string }) => void;
  removeStickyNote: (id: string) => void;
}

const DEFAULT_STICKY_NOTES = [
  { id: 'sn-1', author: '晚风', text: '今晚把论文第三章初稿写完，冲呀！', color: '#fef08a', emoji: '✨', createdAt: '2026-12-28T10:00:00Z' },
  { id: 'sn-2', author: '橘子汽水', text: '背完 100 个核心单词就去泡热可可 ☕', color: '#fbcfe8', emoji: '☕', createdAt: '2026-12-28T12:00:00Z' },
  { id: 'sn-3', author: '林深', text: '给此时此刻也在安静努力的你点个赞！', color: '#bbf7d0', emoji: '🌿', createdAt: '2026-12-28T14:00:00Z' },
  { id: 'sn-4', author: '小熊软糖', text: '窗外雪景好治愈，保持心流慢慢来 ❄️', color: '#bae6fd', emoji: '❄️', createdAt: '2026-12-28T16:00:00Z' },
  { id: 'sn-5', author: '星辰', text: '写完这组算法题就早点休息，明天继续！', color: '#fed7aa', emoji: '🔥', createdAt: '2026-12-28T18:00:00Z' },
];

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      userId: uid('u'),
      registered: false,
      accountEmail: null,
      authMode: 'guest',
      authCreatedAt: null,
      nickname: NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)],
      region: '🇨🇳',
      avatar: DEFAULT_AVATAR,
      beans: 120,
      totalBeansEarned: 120,
      unlocked: DEFAULT_UNLOCKED,
      sessions: [],
      books: [
        {
          id: 'book-demo',
          title: '小王子',
          author: '圣埃克苏佩里',
          totalPages: 120,
          currentPage: 18,
          coverColor: '#e0a458',
          totalFocusMinutes: 25,
          status: 'reading',
        },
      ],
      statusTag: '看书',
      preferredTheme: 'manhattan_park',
      settings: { showNameTags: true, ambientBots: true, strictMode: false, showTimerOnTag: true, quality: 'cinema' },
      lastCheckInDate: '',
      checkInDates: [],
      visitedThemes: ['manhattan_park'],
      claimedQuests: [],
      petBond: 10,
      petName: '小橘',
      lastFortuneDate: '',
      todayFortune: null,
      journalEntries: {},
      stickyNotes: DEFAULT_STICKY_NOTES,
      lastSyncedAt: null,
      storageBackend: 'server_file',
      dailyGoalMinutes: 120,
      setDailyGoalMinutes: (m) => set({ dailyGoalMinutes: Math.max(15, Math.min(480, Math.round(m))) }),
      setSyncMeta: (meta) =>
        set((prev) => ({
          lastSyncedAt: meta.lastSyncedAt !== undefined ? meta.lastSyncedAt : prev.lastSyncedAt,
          storageBackend: meta.storageBackend !== undefined ? meta.storageBackend : prev.storageBackend,
        })),
      completeOnboarding: ({ nickname, region, statusTag, avatar, accountEmail, authMode, userId, authCreatedAt }) =>
        set((prev) => ({
          registered: true,
          userId: userId ?? prev.userId,
          accountEmail: accountEmail !== undefined ? accountEmail : prev.accountEmail,
          authMode: authMode ?? prev.authMode,
          authCreatedAt: authCreatedAt ?? prev.authCreatedAt,
          nickname: nickname.trim().slice(0, 12) || '深夜旅人',
          region,
          statusTag,
          avatar,
        })),
      hydrateAccount: ({ userId, accountEmail, authMode, authCreatedAt, snapshot }) =>
        set((prev) => ({
          ...prev,
          registered: true,
          userId,
          accountEmail,
          authMode,
          authCreatedAt,
          ...(snapshot ?? {}),
          unlocked: snapshot?.unlocked?.length ? Array.from(new Set([...DEFAULT_UNLOCKED, ...snapshot.unlocked])) : prev.unlocked,
        })),
      logoutToGuest: () =>
        set({
          userId: uid('u'),
          accountEmail: null,
          authMode: 'guest',
          authCreatedAt: null,
          registered: false,
          beans: 120,
          totalBeansEarned: 120,
          unlocked: DEFAULT_UNLOCKED,
          sessions: [],
          lastCheckInDate: '',
          checkInDates: [],
          claimedQuests: [],
          journalEntries: {},
          petBond: 10,
          petName: '小橘',
          lastSyncedAt: null,
        }),
      setNickname: (nickname) => set({ nickname: nickname.slice(0, 12) || '深夜旅人' }),
      setRegion: (region) => set({ region }),
      setAvatar: (avatar) => set({ avatar }),
      setStatusTag: (statusTag) => set({ statusTag }),
      setPreferredTheme: (preferredTheme) => {
        const visited = get().visitedThemes ?? ['rainy_cafe'];
        set({
          preferredTheme,
          visitedThemes: visited.includes(preferredTheme) ? visited : [...visited, preferredTheme],
        });
      },
      updateSettings: (s) => set({ settings: { ...get().settings, ...s } }),
      addBeans: (n) => set({ beans: get().beans + n, totalBeansEarned: get().totalBeansEarned + Math.max(0, n) }),
      purchase: (itemId, price) => {
        const { beans, unlocked } = get();
        if (unlocked.includes(itemId)) return true;
        if (beans < price) return false;
        set({ beans: beans - price, unlocked: [...unlocked, itemId] });
        return true;
      },
      addSession: (s) => set({ sessions: [...get().sessions, s].slice(-2000) }),
      addBook: (b) =>
        set({
          books: [
            ...get().books,
            { ...b, id: uid('book'), currentPage: 0, totalFocusMinutes: 0, status: 'reading' },
          ],
        }),
      updateBook: (id, patch) =>
        set({ books: get().books.map((b) => (b.id === id ? { ...b, ...patch } : b)) }),
      removeBook: (id) => set({ books: get().books.filter((b) => b.id !== id) }),
      claimDailyCheckIn: (today) => {
        if (get().lastCheckInDate === today) return false;
        const prevDates = get().checkInDates ?? [];
        const nextDates = prevDates.includes(today) ? prevDates : [...prevDates, today];
        set({
          lastCheckInDate: today,
          checkInDates: nextDates,
          beans: get().beans + 50,
          totalBeansEarned: get().totalBeansEarned + 50,
        });
        return true;
      },
      markThemeVisited: (t) => {
        const visited = get().visitedThemes ?? ['rainy_cafe'];
        if (!visited.includes(t)) set({ visitedThemes: [...visited, t] });
      },
      claimQuest: (id, reward) => {
        const claimed = get().claimedQuests ?? [];
        if (claimed.includes(id)) return false;
        set({
          claimedQuests: [...claimed, id],
          beans: get().beans + reward,
          totalBeansEarned: get().totalBeansEarned + reward,
        });
        return true;
      },
      addPetBond: (delta) => set({ petBond: Math.max(0, (get().petBond ?? 10) + delta) }),
      setPetName: (petName) => set({ petName: petName.trim().slice(0, 8) || '小橘' }),
      drawDailyFortune: (today, fortune) => {
        const isFirstToday = get().lastFortuneDate !== today;
        set({
          lastFortuneDate: today,
          todayFortune: fortune,
          beans: get().beans + (isFirstToday ? 10 : 0),
          totalBeansEarned: get().totalBeansEarned + (isFirstToday ? 10 : 0),
          petBond: (get().petBond ?? 10) + (isFirstToday ? 5 : 1),
        });
        return isFirstToday;
      },
      saveJournalEntry: (date, mood, note) =>
        set((prev) => ({
          journalEntries: {
            ...(prev.journalEntries ?? {}),
            [date]: { mood, note: note.trim().slice(0, 140), updatedAt: new Date().toISOString() },
          },
        })),
      addStickyNote: ({ author, text, color, emoji }) =>
        set((prev) => ({
          stickyNotes: [
            {
              id: uid('sn'),
              author: author.trim().slice(0, 12) || '旅人',
              text: text.trim().slice(0, 60),
              color,
              emoji,
              createdAt: new Date().toISOString(),
            },
            ...(prev.stickyNotes ?? DEFAULT_STICKY_NOTES),
          ].slice(0, 24),
        })),
      removeStickyNote: (id) =>
        set((prev) => ({
          stickyNotes: (prev.stickyNotes ?? DEFAULT_STICKY_NOTES).filter((n) => n.id !== id),
        })),
    }),
    { name: 'focustown-user', version: 5 },
  ),
);
