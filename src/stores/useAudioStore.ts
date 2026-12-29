'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AmbientTrack =
  | 'rain'
  | 'cafe'
  | 'keyboard'
  | 'fire'
  | 'ocean'
  | 'train'
  | 'crickets'
  | 'chimes'
  | 'snowwind'
  | 'harbor';

export interface LocalTrackItem {
  id: string;
  name: string;
  url: string;
}

export interface SoundPreset {
  id: string;
  name: string;
  emoji: string;
  trackIndex: number;
  ambient: Record<AmbientTrack, number>;
}

const ZERO: Record<AmbientTrack, number> = {
  rain: 0,
  cafe: 0,
  keyboard: 0,
  fire: 0,
  ocean: 0,
  train: 0,
  crickets: 0,
  chimes: 0,
  snowwind: 0,
  harbor: 0,
};

export type PlayMode = 'list' | 'shuffle' | 'single';

export const SOUND_PRESETS: SoundPreset[] = [
  { id: 'rainy_cafe', name: '雨夜便利店', emoji: '🌧️', trackIndex: 13, ambient: { ...ZERO, rain: 0.55, cafe: 0.28, keyboard: 0.12 } },
  { id: 'night_study', name: '壁炉书房', emoji: '📚', trackIndex: 16, ambient: { ...ZERO, rain: 0.15, keyboard: 0.15, fire: 0.5 } },
  { id: 'coastal_train', name: '海岸慢车', emoji: '🚃', trackIndex: 10, ambient: { ...ZERO, ocean: 0.48, train: 0.42 } },
  { id: 'forest_lib', name: '森林书馆', emoji: '🌲', trackIndex: 6, ambient: { ...ZERO, rain: 0.22, fire: 0.22, crickets: 0.28 } },
  { id: 'sakura_rooftop', name: '樱花天台', emoji: '🌸', trackIndex: 22, ambient: { ...ZERO, crickets: 0.32, chimes: 0.4 } },
  { id: 'space_pod', name: '星际观测舱', emoji: '🚀', trackIndex: 24, ambient: { ...ZERO, keyboard: 0.1, chimes: 0.18 } },
  { id: 'snow_chalet', name: '晨曦雪林', emoji: '🏔️', trackIndex: 12, ambient: { ...ZERO, fire: 0.45, snowwind: 0.34 } },
  { id: 'harbor_cafe', name: '港口灯塔', emoji: '⚓', trackIndex: 18, ambient: { ...ZERO, ocean: 0.38, harbor: 0.45, cafe: 0.18 } },
  { id: 'manhattan_park', name: '曼哈顿雨夜', emoji: '🌃', trackIndex: 17, ambient: { ...ZERO, rain: 0.52, cafe: 0.22 } },
  { id: 'nyc_winter', name: '纽约第五大道', emoji: '🎄', trackIndex: 0, ambient: { ...ZERO, snowwind: 0.28, cafe: 0.2, chimes: 0.22 } },
  { id: 'jiangnan_teahouse', name: '江南烟雨茶舍', emoji: '🏮', trackIndex: 20, ambient: { ...ZERO, rain: 0.45, fire: 0.3, chimes: 0.25 } },
  { id: 'shanghai_bund', name: '上海外滩江景', emoji: '🌆', trackIndex: 14, ambient: { ...ZERO, cafe: 0.24, harbor: 0.35 } },
  { id: 'beijing_siheyuan', name: '故宫金秋书院', emoji: '🍂', trackIndex: 21, ambient: { ...ZERO, fire: 0.32, chimes: 0.34, crickets: 0.18 } },
];

interface AudioState {
  enabled: boolean;
  musicOn: boolean;
  trackIndex: number;
  playMode: PlayMode;
  musicVolume: number;
  masterVolume: number;
  vinylCrackle: boolean;
  vinylLevel: number;
  customUrl: string;
  localPlaylist: LocalTrackItem[];
  localIndex: number;
  streamUrl: string;
  chimeStyle: 'windchime' | 'singing_bowl';
  autoSceneAudio: boolean;
  ambient: Record<AmbientTrack, number>;
  setEnabled: (e: boolean) => void;
  setMusicOn: (on: boolean) => void;
  setTrack: (i: number) => void;
  setPlayMode: (m: PlayMode) => void;
  cyclePlayMode: () => void;
  advanceTrack: (totalTracks: number, direction?: 1 | -1) => number;
  setMusicVolume: (v: number) => void;
  setMasterVolume: (v: number) => void;
  setVinylCrackle: (on: boolean) => void;
  setVinylLevel: (v: number) => void;
  setCustomUrl: (u: string) => void;
  addLocalFiles: (files: { name: string; url: string }[]) => void;
  selectLocalTrack: (idx: number) => void;
  removeLocalTrack: (id: string) => void;
  stepLocalTrack: (delta: number) => void;
  clearLocalPlaylist: () => void;
  setStreamUrl: (url: string) => void;
  setChimeStyle: (c: 'windchime' | 'singing_bowl') => void;
  setAutoSceneAudio: (v: boolean) => void;
  setAmbient: (t: AmbientTrack, v: number) => void;
  applyPreset: (p: SoundPreset) => void;
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set, get) => ({
      enabled: false,
      musicOn: false,
      trackIndex: 0,
      playMode: 'list',
      musicVolume: 0.55,
      masterVolume: 0.82,
      vinylCrackle: true,
      vinylLevel: 0.42,
      customUrl: '',
      localPlaylist: [],
      localIndex: 0,
      streamUrl: '',
      chimeStyle: 'singing_bowl',
      autoSceneAudio: true,
      ambient: { ...ZERO, rain: 0.45, cafe: 0.15 },
      setEnabled: (enabled) => set({ enabled }),
      setMusicOn: (musicOn) => set({ musicOn }),
      setTrack: (trackIndex) => set({ trackIndex }),
      setPlayMode: (playMode) => set({ playMode }),
      setAutoSceneAudio: (autoSceneAudio) => set({ autoSceneAudio }),
      cyclePlayMode: () => {
        const order: PlayMode[] = ['list', 'shuffle', 'single'];
        const next = order[(order.indexOf(get().playMode) + 1) % order.length];
        set({ playMode: next });
      },
      advanceTrack: (totalTracks, direction = 1) => {
        if (totalTracks <= 1) return 0;
        const { trackIndex, playMode } = get();
        let next = trackIndex;
        if (playMode === 'shuffle') {
          let tries = 0;
          do {
            next = Math.floor(Math.random() * totalTracks);
            tries++;
          } while (next === trackIndex && tries < 6);
        } else {
          next = (trackIndex + direction + totalTracks) % totalTracks;
        }
        set({ trackIndex: next, customUrl: '' });
        return next;
      },
      setMusicVolume: (musicVolume) => set({ musicVolume }),
      setMasterVolume: (masterVolume) => set({ masterVolume }),
      setVinylCrackle: (vinylCrackle) => set({ vinylCrackle }),
      setVinylLevel: (vinylLevel) => set({ vinylLevel }),
      setCustomUrl: (customUrl) => set({ customUrl }),
      addLocalFiles: (files) => {
        if (!files.length) return;
        const prev = get().localPlaylist;
        const added: LocalTrackItem[] = files.map((f, i) => ({
          id: `loc-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name.replace(/\.[^.]+$/, ''),
          url: f.url,
        }));
        const nextList = [...prev, ...added];
        const nextIdx = prev.length === 0 ? 0 : prev.length;
        set({
          localPlaylist: nextList,
          localIndex: nextIdx,
          customUrl: nextList[nextIdx].url,
          enabled: true,
          musicOn: true,
        });
      },
      selectLocalTrack: (idx) => {
        const list = get().localPlaylist;
        if (!list.length) return;
        const safe = ((idx % list.length) + list.length) % list.length;
        set({ localIndex: safe, customUrl: list[safe].url, enabled: true, musicOn: true });
      },
      removeLocalTrack: (id) => {
        const prev = get().localPlaylist;
        const target = prev.find((t) => t.id === id);
        if (target) {
          try {
            URL.revokeObjectURL(target.url);
          } catch {
            // ignore
          }
        }
        const next = prev.filter((t) => t.id !== id);
        if (!next.length) {
          set({ localPlaylist: [], localIndex: 0, customUrl: '' });
          return;
        }
        const nextIdx = Math.min(get().localIndex, next.length - 1);
        set({
          localPlaylist: next,
          localIndex: nextIdx,
          customUrl: get().customUrl ? next[nextIdx].url : '',
        });
      },
      stepLocalTrack: (delta) => {
        const list = get().localPlaylist;
        if (!list.length) return;
        const nextIdx = (get().localIndex + delta + list.length) % list.length;
        set({ localIndex: nextIdx, customUrl: list[nextIdx].url, enabled: true, musicOn: true });
      },
      clearLocalPlaylist: () => {
        get().localPlaylist.forEach((t) => {
          try {
            URL.revokeObjectURL(t.url);
          } catch {
            // ignore
          }
        });
        set({ localPlaylist: [], localIndex: 0, customUrl: '' });
      },
      setStreamUrl: (streamUrl) => set({ streamUrl }),
      setChimeStyle: (chimeStyle) => set({ chimeStyle }),
      setAmbient: (t, v) => set({ ambient: { ...get().ambient, [t]: v } }),
      applyPreset: (p) =>
        set({
          enabled: true,
          musicOn: true,
          trackIndex: p.trackIndex,
          customUrl: '',
          ambient: { ...p.ambient },
        }),
    }),
    {
      name: 'focustown-audio-v5',
      partialize: (s) => ({
        trackIndex: s.trackIndex,
        playMode: s.playMode,
        musicVolume: s.musicVolume,
        masterVolume: s.masterVolume,
        vinylCrackle: s.vinylCrackle,
        vinylLevel: s.vinylLevel,
        streamUrl: s.streamUrl,
        chimeStyle: s.chimeStyle,
        ambient: s.ambient,
        enabled: false,
        musicOn: false,
        customUrl: '',
        localPlaylist: [],
        localIndex: 0,
      }),
    },
  ),
);
