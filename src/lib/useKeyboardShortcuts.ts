'use client';
import { useEffect } from 'react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useAudioStore, SOUND_PRESETS } from '@/stores/useAudioStore';
import { getAudioEngine, MUSIC_TRACKS } from './audioEngine';
import type { ThemeId } from '@/types';

const THEME_KEYS: ThemeId[] = [
  'rainy_cafe',
  'night_study',
  'coastal_train',
  'forest_lib',
  'sakura_rooftop',
  'space_pod',
  'snow_chalet',
  'harbor_cafe',
  'manhattan_park',
  'nyc_winter',
];

/** 全局键盘快捷键（在输入框内自动禁用） */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const room = useRoomStore.getState();
      const user = useUserStore.getState();

      // 全局 ⌘K / Ctrl+K 唤起或关闭快捷指令面板（在输入框内也可响应）
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        if (!user.registered) return;
        e.preventDefault();
        room.setCommandOpen(!room.commandOpen);
        return;
      }

      if (room.commandOpen) return;

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;

      const timer = useTimerStore.getState();
      if (!user.registered) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (timer.phase === 'idle') timer.start();
        else if (timer.paused) timer.resume();
        else timer.pause();
      } else if (e.key === 'p' || e.key === 'P') {
        room.setPureMode(!room.pureMode);
      } else if (e.key === 'w' || e.key === 'W') {
        room.setWardrobeOpen(false);
        room.setCamera(room.cameraMode === 'vista' ? 'overview' : 'vista');
      } else if (e.key === 'd' || e.key === 'D') {
        room.setWardrobeOpen(false);
        if (room.cameraMode === 'desk_pov') room.setCamera('overview');
        else {
          if (room.mySeat === null) room.sitAt(4);
          room.setCamera('desk_pov', user.userId);
        }
      } else if (e.key === 'v' || e.key === 'V') {
        room.setWardrobeOpen(false);
        if (room.cameraMode === 'focus_character') room.setCamera('overview');
        else {
          if (room.mySeat === null) room.sitAt(4);
          room.setCamera('focus_character', user.userId);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        const audio = useAudioStore.getState();
        getAudioEngine()?.ensure();
        const nextOn = !audio.enabled;
        audio.setEnabled(nextOn);
        if (nextOn && !audio.musicOn) audio.setMusicOn(true);
        room.toast(nextOn ? '声音已开启 🎵' : '已静音 🔇');
      } else if (e.key === '[' || e.key === ']') {
        const audio = useAudioStore.getState();
        getAudioEngine()?.ensure();
        const delta = e.key === ']' ? 1 : -1;
        const nextIdx = (audio.trackIndex + delta + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
        audio.setEnabled(true);
        audio.setMusicOn(true);
        audio.setTrack(nextIdx);
        room.toast(`切歌：${MUSIC_TRACKS[nextIdx].name}`, '💿');
      } else if ((e.key >= '1' && e.key <= '9') || e.key === '0') {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        const next = THEME_KEYS[idx];
        if (!next) return;
        room.setTheme(next);
        user.setPreferredTheme(next);
        const audio = useAudioStore.getState();
        if (audio.enabled && (audio.autoSceneAudio ?? true)) {
          const p = SOUND_PRESETS.find((x) => x.id === next);
          if (p) audio.applyPreset(p);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
