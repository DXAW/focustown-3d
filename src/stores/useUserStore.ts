'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AvatarConfig, BookItem, FocusSessionRecord, GraphicsQuality, ThemeId } from '@/types';
import { DEFAULT_AVATAR, DEFAULT_UNLOCKED } from '@/constants/shopItems';
import { uid } from '@/lib/utils';

const NICKNAMES = ['深夜旅人', '雨夜听书人', '晚风', '小熊软糖', '橘子汽水', '星星收集者', '慢热的猫'];

export interface UserSettings {
  showNameTags: boolean;
  ambientBots: boolean;
  strictMode: boolean;
  showTimerOnTag: boolean;
  quality: GraphicsQuality;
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
  visitedThemes: ThemeId[];
  claimedQuests: string[];
  petBond: number; // 桌宠亲密度
  petName: string; // 自定义宠物昵称
  lastFortuneDate: string;
  todayFortune: { badge: string; title: string; message: string; lucky: string } | null;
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
}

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
      visitedThemes: ['manhattan_park'],
      claimedQuests: [],
      petBond: 10,
      petName: '小橘',
      lastFortuneDate: '',
      todayFortune: null,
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
          petBond: 10,
          petName: '小橘',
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
        set({
          lastCheckInDate: today,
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
    }),
    { name: 'focustown-user', version: 4 },
  ),
);
