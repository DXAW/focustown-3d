'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Clock, Play, Pause, SkipForward, Monitor, Mountain } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useUserStore } from '@/stores/useUserStore';
import { THEME_NAMES } from '@/constants/shopItems';
import { getAudioEngine, MUSIC_TRACKS } from '@/lib/audioEngine';

function FlipCard({ value, label }: { value: string; label?: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-[92px] w-[108px] items-center justify-center overflow-hidden rounded-2xl border border-amber-200/20 bg-gradient-to-b from-[#1a1f32]/92 via-[#131726]/95 to-[#0d101c]/95 shadow-[0_18px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:h-[116px] sm:w-[132px]">
        <span className="font-mono text-6xl font-extrabold tracking-tight text-cream-50 tabular-nums sm:text-7xl">
          {value}
        </span>
        {/* 机械翻页钟中缝阴影线 */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-black/65 shadow-[0_1px_0_rgba(255,255,255,0.08)]" />
        {/* 左右转轴金属铆钉 */}
        <span className="pointer-events-none absolute left-1.5 top-1/2 h-3.5 w-1 -translate-y-1/2 rounded-full bg-white/15" />
        <span className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-1 -translate-y-1/2 rounded-full bg-white/15" />
      </div>
      {label && <span className="mt-1.5 text-[10px] font-semibold tracking-widest text-cream-200/65 uppercase">{label}</span>}
    </div>
  );
}

/** 纯净挂机模式专属：极简复古机械翻页大时钟（支持切换时钟 / 倒计时 + 副屏氛围挂机） */
export function ZenFlipClockOverlay() {
  const pureMode = useRoomStore((s) => s.pureMode);
  const setPureMode = useRoomStore((s) => s.setPureMode);
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const setCamera = useRoomStore((s) => s.setCamera);
  const theme = useRoomStore((s) => s.theme);
  const timer = useTimerStore();
  const audio = useAudioStore();
  const statusTag = useUserStore((s) => s.statusTag);

  const [showClock, setShowClock] = useState(true);
  const [clockMode, setClockMode] = useState<'auto' | 'wall' | 'timer'>('auto');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!pureMode) return;
    const id = setInterval(() => setNow(new Date()), 500);
    return () => clearInterval(id);
  }, [pureMode]);

  const isTimerRunning = timer.phase !== 'idle';
  const useTimerView = clockMode === 'timer' || (clockMode === 'auto' && isTimerRunning);

  const { leftVal, rightVal, subBadge } = (() => {
    if (useTimerView) {
      const ms = (() => {
        if (timer.phase === 'idle') return timer.mode === 'stopwatch' ? 0 : timer.focusMin * 60000;
        if (timer.mode === 'stopwatch' && timer.phase === 'focus') return timer.getFocusElapsed();
        if (timer.paused) return timer.remainingMs;
        return timer.endsAt ? Math.max(0, timer.endsAt - Date.now()) : 0;
      })();
      const totalSec = Math.max(0, Math.floor(ms / 1000));
      const mm = Math.floor(totalSec / 60);
      const ss = totalSec % 60;
      return {
        leftVal: String(mm).padStart(2, '0'),
        rightVal: String(ss).padStart(2, '0'),
        subBadge:
          timer.phase === 'break'
            ? '☕ 茶歇放松倒计时'
            : timer.phase === 'focus'
              ? timer.paused
                ? '⏸️ 专注已暂停'
                : '🔥 深度专注进行中'
              : '🍅 番茄钟待命',
      };
    }
    return {
      leftVal: String(now.getHours()).padStart(2, '0'),
      rightVal: String(now.getMinutes()).padStart(2, '0'),
      subBadge: `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} · ${THEME_NAMES[theme] ?? 'FocusTown 3D'}`,
    };
  })();

  const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];

  return (
    <AnimatePresence>
      {pureMode && (
        <motion.div
          id="zen-flip-clock-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 md:p-6"
        >
          {/* 顶部极简控制胶囊（退出纯净 / 切换视角 / 显示隐藏翻页钟） */}
          <div className="pointer-events-auto flex items-center justify-end gap-2">
            <button
              id="btn-zen-desk-pov"
              onClick={() => {
                const room = useRoomStore.getState();
                if (room.mySeat === null) room.sitAt(4);
                setCamera(cameraMode === 'desk_pov' ? 'vista' : 'desk_pov');
              }}
              className="glass-panel flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-cream-100/90 transition hover:bg-white/15"
              title="在桌前第一人称与窗景远眺间切换"
            >
              {cameraMode === 'desk_pov' ? <Mountain className="h-3.5 w-3.5 text-amber-300" /> : <Monitor className="h-3.5 w-3.5 text-amber-300" />}
              <span>{cameraMode === 'desk_pov' ? '切至窗景' : '桌前视角'}</span>
            </button>
            <button
              id="btn-zen-toggle-clock"
              onClick={() => setShowClock((v) => !v)}
              className="glass-panel flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-cream-100/90 transition hover:bg-white/15"
            >
              <Clock className="h-3.5 w-3.5 text-amber-300" />
              <span>{showClock ? '隐藏翻页钟' : '显示翻页钟'}</span>
            </button>
            <button
              id="btn-exit-pure-mode"
              onClick={() => setPureMode(false)}
              className="glass-panel flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-white/15"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>退出纯净 (P)</span>
            </button>
          </div>

          {/* 中央/下方极简机械翻页大时钟（适合副屏 / 桌面屏保挂机） */}
          {showClock && (
            <motion.div
              initial={{ y: 14, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              className="pointer-events-auto mx-auto mb-6 flex flex-col items-center gap-3"
            >
              <button
                onClick={() =>
                  setClockMode((m) => (m === 'auto' ? 'timer' : m === 'timer' ? 'wall' : 'auto'))
                }
                title="点击切换：实时时间 / 番茄钟倒计时"
                className="flex items-center gap-3 transition hover:scale-[1.015]"
              >
                <FlipCard value={leftVal} label={useTimerView ? 'MIN' : 'HOUR'} />
                <div className="flex flex-col gap-3 pb-4">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-300/90 shadow-[0_0_12px_rgba(255,196,98,0.8)]" />
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-300/90 shadow-[0_0_12px_rgba(255,196,98,0.8)]" />
                </div>
                <FlipCard value={rightVal} label={useTimerView ? 'SEC' : 'MIN'} />
              </button>

              {/* 状态 + 迷你播放条 */}
              <div className="glass-panel flex flex-wrap items-center justify-center gap-3 rounded-full px-4 py-1.5 text-xs text-cream-100/90">
                <span className="font-medium text-amber-200">{subBadge}</span>
                <span className="h-3 w-px bg-white/15" />
                <span className="max-w-[160px] truncate text-cream-200/80">
                  {timer.taskNote || statusTag || '沉浸专注'}
                </span>
                <span className="h-3 w-px bg-white/15" />
                <div className="flex items-center gap-1.5">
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
                    className="rounded-full bg-amber-400/20 p-1 text-amber-200 hover:bg-amber-400/35"
                    title={audio.enabled && audio.musicOn ? '暂停音乐' : '播放疗愈音乐'}
                  >
                    {audio.enabled && audio.musicOn ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </button>
                  <span className="max-w-[140px] truncate text-[11px] text-cream-200/85">{track.name}</span>
                  <button
                    onClick={() => {
                      getAudioEngine()?.ensure();
                      audio.setEnabled(true);
                      audio.setMusicOn(true);
                      audio.advanceTrack(MUSIC_TRACKS.length, 1);
                    }}
                    className="rounded-full p-1 text-cream-200/75 hover:bg-white/15 hover:text-amber-200"
                    title="下一首"
                  >
                    <SkipForward className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
