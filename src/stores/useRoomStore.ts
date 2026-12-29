'use client';
import { create } from 'zustand';
import type { AvatarConfig, CameraMode, LightingMood, PetKind, ReactionEvent, RoomOccupant, ThemeId } from '@/types';

export interface OccupantMenuState {
  userId: string;
  x: number;
  y: number;
}

export interface Toast {
  id: string;
  text: string;
  emoji?: string;
}

export type WeatherFx = 'auto' | 'rain' | 'snow' | 'fireflies' | 'petals';

interface RoomState {
  roomId: string; // 'public' 或 6 位房间码
  theme: ThemeId;
  lightingMood: LightingMood;
  weatherFx: WeatherFx;
  connection: 'local' | 'server' | 'supabase';
  remote: Record<string, RoomOccupant>;
  bots: RoomOccupant[];
  mySeat: number | null;
  teamId: string | null;
  cameraMode: CameraMode;
  focusTargetId: string | null;
  cameraNonce: number;
  menu: OccupantMenuState | null;
  lastReaction: Record<string, { type: ReactionEvent['type']; at: number }>;
  toasts: Toast[];
  previewAvatar: AvatarConfig | null;
  wardrobeOpen: boolean;
  pureMode: boolean;
  panel: null | 'stats' | 'leaderboard' | 'bookshelf' | 'room' | 'settings' | 'quests';
  audioOpen: boolean;
  petChat: { kind: PetKind; at: number } | null;
  petPulseAt: number;
  breathingOpen: boolean;
  celebrationAt: number;
  authOpen: boolean;
  miniPiPOpen: boolean;
  streamPlayerOpen: boolean;
  stickyBoardOpen: boolean;
  polaroidOpen: boolean;
  commandOpen: boolean;
  weeklyReportOpen: boolean;

  setRoom: (roomId: string) => void;
  setTheme: (t: ThemeId) => void;
  setLightingMood: (m: LightingMood) => void;
  setWeatherFx: (w: WeatherFx) => void;
  setConnection: (c: 'local' | 'server' | 'supabase') => void;
  setRemote: (r: Record<string, RoomOccupant>) => void;
  setBots: (b: RoomOccupant[] | ((prev: RoomOccupant[]) => RoomOccupant[])) => void;
  sitAt: (seat: number | null) => void;
  setTeamId: (id: string | null) => void;
  setCamera: (mode: CameraMode, targetId?: string | null) => void;
  openMenu: (m: OccupantMenuState | null) => void;
  pushReaction: (ev: ReactionEvent) => void;
  toast: (text: string, emoji?: string) => void;
  dismissToast: (id: string) => void;
  setPreviewAvatar: (a: AvatarConfig | null) => void;
  setWardrobeOpen: (open: boolean) => void;
  setPureMode: (p: boolean) => void;
  setPanel: (p: RoomState['panel']) => void;
  setAudioOpen: (o: boolean) => void;
  openPetChat: (kind: PetKind | null) => void;
  pulsePet: () => void;
  setBreathingOpen: (o: boolean) => void;
  triggerCelebration: () => void;
  setAuthOpen: (o: boolean) => void;
  setMiniPiPOpen: (o: boolean) => void;
  setStreamPlayerOpen: (o: boolean) => void;
  setStickyBoardOpen: (o: boolean) => void;
  setPolaroidOpen: (o: boolean) => void;
  setCommandOpen: (o: boolean) => void;
  setWeeklyReportOpen: (o: boolean) => void;
}

export const useRoomStore = create<RoomState>()((set, get) => ({
  roomId: 'public',
  theme: 'rainy_cafe',
  lightingMood: 'warm',
  weatherFx: 'auto',
  connection: 'local',
  remote: {},
  bots: [],
  mySeat: null,
  teamId: null,
  cameraMode: 'overview',
  focusTargetId: null,
  cameraNonce: 0,
  menu: null,
  lastReaction: {},
  toasts: [],
  previewAvatar: null,
  wardrobeOpen: false,
  pureMode: false,
  panel: null,
  audioOpen: false,
  petChat: null,
  petPulseAt: 0,
  breathingOpen: false,
  celebrationAt: 0,
  authOpen: false,
  miniPiPOpen: false,
  streamPlayerOpen: false,
  stickyBoardOpen: false,
  polaroidOpen: false,
  commandOpen: false,
  weeklyReportOpen: false,

  setRoom: (roomId) =>
    set({ roomId, remote: {}, teamId: roomId === 'public' ? null : roomId, mySeat: null, cameraMode: 'overview' }),
  setTheme: (theme) => set({ theme }),
  setLightingMood: (lightingMood) => set({ lightingMood }),
  setWeatherFx: (weatherFx) => set({ weatherFx }),
  setConnection: (connection) => set({ connection }),
  setRemote: (remote) => set({ remote }),
  setBots: (b) => set({ bots: typeof b === 'function' ? b(get().bots) : b }),
  sitAt: (mySeat) => set({ mySeat }),
  setTeamId: (teamId) => set({ teamId }),
  setCamera: (cameraMode, targetId = null) =>
    set({ cameraMode, focusTargetId: targetId, cameraNonce: get().cameraNonce + 1, menu: null }),
  openMenu: (menu) => set({ menu }),
  pushReaction: (ev) =>
    set({ lastReaction: { ...get().lastReaction, [ev.toId]: { type: ev.type, at: Date.now() } } }),
  toast: (text, emoji) => {
    const id = Math.random().toString(36).slice(2);
    set({ toasts: [...get().toasts, { id, text, emoji }].slice(-4) });
    setTimeout(() => get().dismissToast(id), 4200);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setPreviewAvatar: (previewAvatar) => set({ previewAvatar }),
  setWardrobeOpen: (wardrobeOpen) => set({ wardrobeOpen }),
  setPureMode: (pureMode) => set({ pureMode }),
  setPanel: (panel) => set({ panel }),
  setAudioOpen: (audioOpen) => set({ audioOpen }),
  openPetChat: (kind) => set({ petChat: kind ? { kind, at: Date.now() } : null, petPulseAt: kind ? Date.now() : get().petPulseAt }),
  pulsePet: () => set({ petPulseAt: Date.now() }),
  setBreathingOpen: (breathingOpen) => set({ breathingOpen }),
  triggerCelebration: () => set({ celebrationAt: Date.now() }),
  setAuthOpen: (authOpen) => set({ authOpen }),
  setMiniPiPOpen: (miniPiPOpen) => set({ miniPiPOpen }),
  setStreamPlayerOpen: (streamPlayerOpen) => set({ streamPlayerOpen }),
  setStickyBoardOpen: (stickyBoardOpen) => set({ stickyBoardOpen }),
  setPolaroidOpen: (polaroidOpen) => set({ polaroidOpen }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setWeeklyReportOpen: (weeklyReportOpen) => set({ weeklyReportOpen }),
}));

/** 换装视角下拖动旋转角色（高频，不走 React 渲染） */
export const wardrobeSpin = { value: 0 };
