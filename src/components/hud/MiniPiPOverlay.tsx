'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, X, PictureInPicture2 } from 'lucide-react';
import { useTimerStore } from '@/stores/useTimerStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { MUSIC_TRACKS, getAudioEngine } from '@/lib/audioEngine';
import { formatClock } from '@/lib/utils';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<(ready: boolean) => void>();

export function hasPWAInstallPrompt() {
  return !!deferredInstallPrompt;
}

export async function triggerPWAInstall(): Promise<'accepted' | 'dismissed' | 'manual'> {
  if (!deferredInstallPrompt) return 'manual';
  const promptEv = deferredInstallPrompt;
  deferredInstallPrompt = null;
  installListeners.forEach((fn) => fn(false));
  await promptEv.prompt();
  const choice = await promptEv.userChoice;
  return choice.outcome;
}

export function subscribePWAInstall(cb: (ready: boolean) => void) {
  installListeners.add(cb);
  cb(!!deferredInstallPrompt);
  return () => {
    installListeners.delete(cb);
  };
}

/**
 * 1. 自动注册 PWA Service Worker 并监听桌面端安装事件
 * 2. 在不支持原生 Document Picture-in-Picture 的浏览器上，提供可拖动页面内迷你悬浮专注窗兜底
 */
export function MiniPiPOverlay() {
  const miniOpen = useRoomStore((s) => s.miniPiPOpen);
  const setMiniOpen = useRoomStore((s) => s.setMiniPiPOpen);
  const timer = useTimerStore();
  const audio = useAudioStore();
  const [, tick] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferredInstallPrompt = e as BeforeInstallPromptEvent;
      installListeners.forEach((fn) => fn(true));
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  useEffect(() => {
    if (!miniOpen) return;
    const id = setInterval(() => tick((x) => x + 1), 300);
    return () => clearInterval(id);
  }, [miniOpen]);

  const displayMs = (() => {
    if (timer.phase === 'idle') return timer.mode === 'stopwatch' ? 0 : timer.demo ? 5000 : timer.focusMin * 60000;
    if (timer.mode === 'stopwatch' && timer.phase === 'focus') return timer.getFocusElapsed();
    if (timer.paused) return timer.remainingMs;
    return timer.endsAt ? Math.max(0, timer.endsAt - Date.now()) : 0;
  })();

  const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];
  const isPlaying = audio.enabled && audio.musicOn;

  return (
    <AnimatePresence>
      {miniOpen && (
        <motion.div
          drag
          dragMomentum={false}
          initial={{ opacity: 0, scale: 0.92, y: -12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92 }}
          className="glass-panel pointer-events-auto fixed right-5 top-20 z-50 w-[290px] cursor-move rounded-2xl p-3.5 text-cream-50 shadow-2xl ring-1 ring-amber-300/35"
        >
          <div className="flex items-center justify-between text-[11px] text-amber-200/90">
            <span className="flex items-center gap-1.5 font-semibold">
              <PictureInPicture2 className="h-3.5 w-3.5" />
              迷你悬浮窗（可拖动）
            </span>
            <button onClick={() => setMiniOpen(false)} className="rounded-md p-0.5 text-cream-200/70 hover:bg-white/10">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="font-mono text-3xl font-bold tabular-nums">{formatClock(displayMs)}</div>
            <button
              onClick={() => {
                if (timer.phase === 'idle') {
                  if (useRoomStore.getState().mySeat === null) useRoomStore.getState().sitAt(4);
                  timer.start();
                } else if (timer.paused) {
                  timer.resume();
                } else {
                  timer.pause();
                }
              }}
              className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-night-900 hover:bg-amber-300"
            >
              {timer.phase === 'idle' ? '开始' : timer.paused ? '继续' : '暂停'}
            </button>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px]">
            <span className="truncate text-amber-100/90">
              {audio.customUrl ? '本地播放列表' : track.name}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={() => {
                  getAudioEngine()?.ensure();
                  if (!audio.enabled) {
                    audio.setEnabled(true);
                    audio.setMusicOn(true);
                  } else {
                    audio.setMusicOn(!audio.musicOn);
                  }
                }}
                className="rounded-lg bg-white/10 p-1 hover:bg-white/20"
                title={isPlaying ? '暂停音乐' : '播放音乐'}
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
              </button>
              <button
                onClick={() => {
                  getAudioEngine()?.ensure();
                  audio.setEnabled(true);
                  audio.setMusicOn(true);
                  audio.setTrack((audio.trackIndex + 1) % MUSIC_TRACKS.length);
                }}
                className="rounded-lg bg-white/10 p-1 hover:bg-white/20"
                title="下一首"
              >
                <SkipForward className="h-3 w-3" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
