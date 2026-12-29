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

export const SOUND_PRESETS: SoundPreset[] = [
  { id: 'rainy_cafe', name: '雨夜便利店', emoji: '🌧️', trackIndex: 0, ambient: { ...ZERO, rain: 0.55, cafe: 0.28, keyboard: 0.12 } },
  { id: 'night_study', name: '壁炉书房', emoji: '📚', trackIndex: 1, ambient: { ...ZERO, rain: 0.15, keyboard: 0.18, fire: 0.5 } },
  { id: 'coastal_train', name: '海岸慢车', emoji: '🚃', trackIndex: 3, ambient: { ...ZERO, ocean: 0.48, train: 0.42 } },
  { id: 'forest_lib', name: '森林书馆', emoji: '🌲', trackIndex: 4, ambient: { ...ZERO, rain: 0.22, fire: 0.25, crickets: 0.3 } },
  { id: 'sakura_rooftop', name: '樱花天台', emoji: '🌸', trackIndex: 6, ambient: { ...ZERO, crickets: 0.35, chimes: 0.42 } },
  { id: 'space_pod', name: '星际观测舱', emoji: '🚀', trackIndex: 7, ambient: { ...ZERO, keyboard: 0.12, chimes: 0.2 } },
  { id: 'snow_chalet', name: '晨曦雪林', emoji: '🏔️', trackIndex: 8, ambient: { ...ZERO, fire: 0.45, snowwind: 0.36 } },
  { id: 'harbor_cafe', name: '港口灯塔', emoji: '⚓', trackIndex: 9, ambient: { ...ZERO, ocean: 0.38, harbor: 0.45, cafe: 0.18 } },
  { id: 'manhattan_park', name: '曼哈顿雨夜', emoji: '🌃', trackIndex: 1, ambient: { ...ZERO, rain: 0.52, cafe: 0.25 } },
  { id: 'nyc_winter', name: '纽约第五大道', emoji: '🎄', trackIndex: 2, ambient: { ...ZERO, snowwind: 0.28, cafe: 0.22, chimes: 0.24 } },
];

interface AudioState {
  enabled: boolean;
  musicOn: boolean;
  trackIndex: number;
  musicVolume: number;
  masterVolume: number;
  customUrl: string;
  chimeStyle: 'windchime' | 'singing_bowl';
  ambient: Record<AmbientTrack, number>;
  setEnabled: (e: boolean) => void;
  setMusicOn: (on: boolean) => void;
  setTrack: (i: number) => void;
  setMusicVolume: (v: number) => void;
  setMasterVolume: (v: number) => void;
  setCustomUrl: (u: string) => void;
  setChimeStyle: (c: 'windchime' | 'singing_bowl') => void;
  setAmbient: (t: AmbientTrack, v: number) => void;
  applyPreset: (p: SoundPreset) => void;
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set, get) => ({
      enabled: false,
      musicOn: false,
      trackIndex: 0,
      musicVolume: 0.55,
      masterVolume: 0.82,
      customUrl: '',
      chimeStyle: 'singing_bowl',
      ambient: { ...ZERO, rain: 0.45, cafe: 0.15 },
      setEnabled: (enabled) => set({ enabled }),
      setMusicOn: (musicOn) => set({ musicOn }),
      setTrack: (trackIndex) => set({ trackIndex }),
      setMusicVolume: (musicVolume) => set({ musicVolume }),
      setMasterVolume: (masterVolume) => set({ masterVolume }),
      setCustomUrl: (customUrl) => set({ customUrl }),
      setChimeStyle: (chimeStyle) => set({ chimeStyle }),
      setAmbient: (t, v) => set({ ambient: { ...get().ambient, [t]: v } }),
      applyPreset: (p) =>
        set({
          enabled: true,
          musicOn: true,
          trackIndex: p.trackIndex,
          ambient: { ...p.ambient },
        }),
    }),
    { name: 'focustown-audio-v4', partialize: (s) => ({ ...s, enabled: false, musicOn: false }) },
  ),
);
