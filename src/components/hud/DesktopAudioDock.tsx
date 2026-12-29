'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CloudRain,
  Flame,
  Coffee,
  Keyboard,
  Waves,
  TrainFront,
  Wind,
  Bell,
  Snowflake,
  Anchor,
  Disc3,
  Tv,
  Repeat,
  Repeat1,
  Shuffle,
} from 'lucide-react';
import { useAudioStore, SOUND_PRESETS, type AmbientTrack } from '@/stores/useAudioStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { MUSIC_TRACKS, formatTrackDuration, getAudioEngine, playChime, type PlaybackProgress } from '@/lib/audioEngine';
import type { ThemeId } from '@/types';

const LABEL_COLORS = [
  'from-amber-400 to-orange-500',
  'from-rose-400 to-pink-600',
  'from-emerald-400 to-teal-600',
  'from-sky-400 to-indigo-600',
  'from-violet-400 to-purple-600',
  'from-yellow-300 to-amber-500',
  'from-pink-300 to-rose-500',
  'from-cyan-400 to-blue-600',
  'from-amber-300 to-red-500',
  'from-teal-300 to-cyan-600',
];

const AMBIENT_META: Record<AmbientTrack, { label: string; icon: typeof CloudRain; defaultVol: number }> = {
  rain: { label: '雨声', icon: CloudRain, defaultVol: 0.5 },
  fire: { label: '炉火', icon: Flame, defaultVol: 0.45 },
  cafe: { label: '咖啡', icon: Coffee, defaultVol: 0.32 },
  keyboard: { label: '键盘', icon: Keyboard, defaultVol: 0.25 },
  ocean: { label: '海浪', icon: Waves, defaultVol: 0.48 },
  train: { label: '铁轨', icon: TrainFront, defaultVol: 0.42 },
  crickets: { label: '虫鸣', icon: Wind, defaultVol: 0.35 },
  chimes: { label: '风铃', icon: Bell, defaultVol: 0.38 },
  snowwind: { label: '雪风', icon: Snowflake, defaultVol: 0.36 },
  harbor: { label: '海鸥', icon: Anchor, defaultVol: 0.42 },
};

const SCENE_QUICK_AMBIENTS: Partial<Record<ThemeId, AmbientTrack[]>> = {
  jiangnan_teahouse: ['rain', 'fire', 'chimes', 'keyboard'],
  shanghai_bund: ['harbor', 'cafe', 'rain', 'keyboard'],
  beijing_siheyuan: ['chimes', 'fire', 'crickets', 'keyboard'],
  nyc_winter: ['snowwind', 'fire', 'cafe', 'keyboard'],
  manhattan_park: ['rain', 'cafe', 'fire', 'keyboard'],
  snow_chalet: ['snowwind', 'fire', 'chimes', 'keyboard'],
  harbor_cafe: ['ocean', 'harbor', 'cafe', 'keyboard'],
  coastal_train: ['train', 'ocean', 'rain', 'keyboard'],
  sakura_rooftop: ['chimes', 'crickets', 'rain', 'keyboard'],
  forest_lib: ['crickets', 'rain', 'fire', 'keyboard'],
  space_pod: ['chimes', 'keyboard', 'rain', 'fire'],
};

/** 桌面端常驻黑胶 Lo-Fi 音乐与环境声直控面板（右下角，支持黑胶底噪开关、本地多曲歌单连播与 B站/YouTube 电台） */
export function DesktopAudioDock() {
  const pureMode = useRoomStore((s) => s.pureMode);
  const theme = useRoomStore((s) => s.theme);
  const audioOpen = useRoomStore((s) => s.audioOpen);
  const setAudioOpen = useRoomStore((s) => s.setAudioOpen);
  const streamOpen = useRoomStore((s) => s.streamPlayerOpen);
  const setStreamOpen = useRoomStore((s) => s.setStreamPlayerOpen);
  const audio = useAudioStore();

  const [collapsed, setCollapsed] = useState(false);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const [prog, setProg] = useState<PlaybackProgress>({
    elapsedSec: 0,
    durationSec: MUSIC_TRACKS[0].durationSec,
    progress: 0,
    sectionLabel: '前奏 Intro',
    isCustom: false,
  });

  const isPlaying = audio.enabled && audio.musicOn;
  const usingLocal = !!audio.customUrl && audio.localPlaylist.length > 0;
  const localItem = usingLocal ? audio.localPlaylist[audio.localIndex] ?? audio.localPlaylist[0] : null;
  const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];
  const labelGrad = LABEL_COLORS[audio.trackIndex % LABEL_COLORS.length];
  const quickAmbients = SCENE_QUICK_AMBIENTS[theme] ?? ['rain', 'fire', 'cafe', 'keyboard'];

  // 同步当前长曲目实时播放进度与所在乐章（每 400ms 刷新）
  useEffect(() => {
    const sync = () => {
      const eng = getAudioEngine();
      if (eng && (audio.enabled || audio.musicOn)) {
        setProg(eng.getPlaybackProgress());
      } else {
        setProg({
          elapsedSec: 0,
          durationSec: track.durationSec,
          progress: 0,
          sectionLabel: '前奏 Intro',
          isCustom: usingLocal,
        });
      }
    };
    sync();
    const id = window.setInterval(sync, 400);
    return () => window.clearInterval(id);
  }, [audio.enabled, audio.musicOn, audio.trackIndex, audio.customUrl, track.durationSec, usingLocal]);

  // 实时迷你频谱动画（接入真实 Web Audio AnalyserNode）
  useEffect(() => {
    if (pureMode || collapsed) return;
    const canvas = waveRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = new Uint8Array(32);
    let raf = 0;
    const bars = 14;

    const draw = (ts: number) => {
      const t = ts * 0.004;
      const eng = getAudioEngine();
      const live = !!(isPlaying && eng?.analyser);
      if (live && eng?.analyser) eng.analyser.getByteFrequencyData(data);

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const gap = w / bars;
      const bw = Math.max(2, gap * 0.56);
      for (let i = 0; i < bars; i++) {
        let amp = 0.14;
        if (live) {
          const bin = Math.min(data.length - 1, Math.floor((i / bars) * 24) + 1);
          amp = Math.max(0.16, (data[bin] / 255) * 0.95);
        } else if (isPlaying) {
          amp = 0.25 + 0.65 * Math.abs(Math.sin(t + i * 0.65));
        }
        const bh = Math.max(3, amp * (h - 2));
        const x = i * gap + (gap - bw) / 2;
        ctx.fillStyle = isPlaying ? 'rgba(255, 206, 120, 0.92)' : 'rgba(255, 244, 224, 0.24)';
        ctx.beginPath();
        ctx.roundRect(x, h - bh, bw, bh, bw / 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [pureMode, collapsed, isPlaying]);

  if (pureMode) return null;

  const unlockAnd = (fn: () => void) => {
    getAudioEngine()?.ensure();
    if (!audio.enabled) audio.setEnabled(true);
    fn();
  };

  const togglePlay = () => {
    getAudioEngine()?.ensure();
    if (!audio.enabled) {
      audio.setEnabled(true);
      audio.setMusicOn(true);
    } else if (!audio.musicOn) {
      audio.setMusicOn(true);
    } else {
      audio.setMusicOn(false);
    }
  };

  const stepTrack = (delta: number) => {
    if (usingLocal) {
      unlockAnd(() => audio.stepLocalTrack(delta));
      playChime('pop');
      return;
    }
    unlockAnd(() => {
      audio.advanceTrack(MUSIC_TRACKS.length, delta >= 0 ? 1 : -1);
      audio.setMusicOn(true);
    });
    playChime('pop');
  };

  const playModeLabel =
    audio.playMode === 'shuffle' ? '随机漫游' : audio.playMode === 'single' ? '单曲循环' : '顺序连播';
  const PlayModeIcon = audio.playMode === 'shuffle' ? Shuffle : audio.playMode === 'single' ? Repeat1 : Repeat;

  const applySceneSound = () => {
    const preset = SOUND_PRESETS.find((p) => p.id === theme) ?? SOUND_PRESETS[0];
    getAudioEngine()?.ensure();
    audio.applyPreset(preset);
    useRoomStore.getState().toast(`已一键配好「${preset.name}」沉浸音景 ${preset.emoji}`, '🎧');
  };

  const toggleAmbientChip = (key: AmbientTrack) => {
    const cur = audio.ambient[key] ?? 0;
    const def = AMBIENT_META[key].defaultVol;
    unlockAnd(() => {
      audio.setAmbient(key, cur > 0.04 ? 0 : def);
    });
  };

  return (
    <motion.aside
      id="desktop-audio-dock"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="pointer-events-auto fixed bottom-5 right-5 z-30 hidden w-[364px] md:block"
    >
      <div className="glass-panel rounded-2xl p-3.5 text-cream-50">
        {/* 顶行：黑胶唱片 + 当前曲目 + 快捷播控 */}
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            title={isPlaying ? '点击暂停背景音乐' : '点击播放治愈 Lo-Fi 音乐'}
            className="group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neutral-900 via-neutral-800 to-black p-1 shadow-lg ring-1 ring-amber-200/25 transition hover:ring-amber-300/60"
          >
            <div
              className={`flex h-full w-full items-center justify-center rounded-full bg-[repeating-radial-gradient(circle,#1e1e24_0px,#1e1e24_2px,#0e0f14_3px,#0e0f14_4px)] ${
                isPlaying ? 'animate-spin-slow' : ''
              }`}
            >
              <div className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br ${labelGrad} shadow-inner`}>
                <span className="h-1.5 w-1.5 rounded-full bg-night-900" />
              </div>
            </div>
            {isPlaying && (
              <span className="pointer-events-none absolute -inset-0.5 rounded-full ring-2 ring-amber-300/35 animate-pulse" />
            )}
          </button>

          {/* 曲目名称与副标题 */}
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold tracking-wide text-amber-100">
              {localItem ? localItem.name : track.name}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-cream-200/70">
              {!localItem && track.calm && (
                <span className="shrink-0 rounded bg-emerald-400/20 px-1 py-0.5 text-[9px] font-bold text-emerald-200 ring-1 ring-emerald-300/35">
                  空间声景
                </span>
              )}
              <span className="shrink-0 rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-cream-200/80">
                {usingLocal ? `${audio.localIndex + 1}/${audio.localPlaylist.length}` : `${audio.trackIndex + 1}/${MUSIC_TRACKS.length}`}
              </span>
              <span className="truncate text-[10px] text-cream-200/60">
                {usingLocal
                  ? '本地歌单连播'
                  : isPlaying
                    ? track.subtitle
                    : '点击 ▶ 开启声景'}
              </span>
            </div>
          </div>

          {/* 上一首 / 播放暂停 / 下一首 / 折叠 */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              id="btn-audio-prev"
              onClick={() => stepTrack(-1)}
              title="上一首 (快捷键 [)"
              className="rounded-xl p-1.5 text-cream-100/80 transition hover:bg-white/12 hover:text-cream-50"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              id="btn-audio-play"
              onClick={togglePlay}
              title={isPlaying ? '暂停音乐' : '播放音乐'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-night-900 shadow-md shadow-amber-500/20 transition hover:bg-amber-300 active:scale-95"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>
            <button
              id="btn-audio-next"
              onClick={() => stepTrack(1)}
              title="下一首 (快捷键 ])"
              className="rounded-xl p-1.5 text-cream-100/80 transition hover:bg-white/12 hover:text-cream-50"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label="折叠音乐面板"
              title={collapsed ? '展开音乐控制' : '收起为极简唱片条'}
              className="rounded-lg p-1 text-cream-200/70 transition hover:bg-white/10"
            >
              {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* 展开区：实时频谱 + 音量条 + 4 个场景白噪音快选 + 黑胶底噪 / 外链电台 / 10轨混音 */}
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2">
                {/* 曲目进度条 + 当前乐章 + 自动连播/随机/单曲模式切换 */}
                <div className="flex items-center gap-2 text-[10px] text-cream-200/75">
                  <span className="shrink-0 font-mono text-[10px] text-amber-200/90">
                    {formatTrackDuration(prog.elapsedSec)}
                  </span>
                  <button
                    type="button"
                    aria-label="拖动或点击跳转曲目进度"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(0.99, (e.clientX - rect.left) / Math.max(1, rect.width)));
                      unlockAnd(() => {
                        if (!audio.musicOn) audio.setMusicOn(true);
                        getAudioEngine()?.seekProgress(ratio);
                        const p = getAudioEngine()?.getPlaybackProgress();
                        if (p) setProg(p);
                      });
                    }}
                    className="group relative h-2 flex-1 cursor-pointer rounded-full bg-white/12 transition hover:bg-white/20"
                  >
                    <span
                      className="pointer-events-none block h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-[width] duration-300"
                      style={{ width: `${Math.max(3, Math.round(prog.progress * 100))}%` }}
                    />
                  </button>
                  <span className="shrink-0 font-mono text-[10px] text-cream-200/65">
                    {formatTrackDuration(prog.durationSec)}
                  </span>
                  <span className="hidden shrink-0 rounded bg-white/8 px-1.5 py-0.5 text-[9px] text-cream-100/80 sm:inline">
                    {prog.sectionLabel}
                  </span>
                  <button
                    id="btn-audio-playmode"
                    type="button"
                    onClick={() => {
                      audio.cyclePlayMode();
                      const next =
                        audio.playMode === 'list' ? '随机漫游' : audio.playMode === 'shuffle' ? '单曲循环' : '顺序连播';
                      useRoomStore.getState().toast(`播放模式已切换为：${next}`, '🎵');
                    }}
                    title={`当前：${playModeLabel}（点击切换顺序连播 / 随机漫游 / 单曲循环）`}
                    className="flex shrink-0 items-center gap-1 rounded-md bg-white/8 px-1.5 py-0.5 text-[9px] text-amber-200 transition hover:bg-white/15"
                  >
                    <PlayModeIcon className="h-3 w-3" />
                    <span>{playModeLabel}</span>
                  </button>
                </div>

                {/* 音量直滑 + 迷你声波 */}
                <div className="flex items-center gap-2">
                  <button
                    id="btn-audio-mute"
                    onClick={() => {
                      getAudioEngine()?.ensure();
                      audio.setEnabled(!audio.enabled);
                    }}
                    title={audio.enabled ? '一键静音 (快捷键 M)' : '解除静音 (快捷键 M)'}
                    className={`rounded-lg p-1 transition ${
                      audio.enabled ? 'text-amber-300 hover:bg-white/10' : 'text-cream-200/50 hover:bg-white/10'
                    }`}
                  >
                    {audio.enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </button>
                  <input
                    type="range"
                    aria-label="音乐音量"
                    min={0}
                    max={1}
                    step={0.02}
                    value={audio.musicVolume}
                    onChange={(e) => unlockAnd(() => audio.setMusicVolume(Number(e.target.value)))}
                    className="mixer-slider flex-1"
                  />
                  <span className="w-7 text-right font-mono text-[11px] text-cream-200/75">
                    {Math.round(audio.musicVolume * 100)}
                  </span>
                  <canvas ref={waveRef} width={58} height={18} className="shrink-0 opacity-95" />
                </div>

                {/* 4 个当前场景智能推荐白噪音一键开关 */}
                <div className="grid grid-cols-4 gap-1.5">
                  {quickAmbients.map((key) => {
                    const meta = AMBIENT_META[key];
                    const Icon = meta.icon;
                    const active = audio.enabled && (audio.ambient[key] ?? 0) > 0.04;
                    return (
                      <button
                        key={key}
                        onClick={() => toggleAmbientChip(key)}
                        className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                          active
                            ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/50'
                            : 'bg-white/6 text-cream-200/75 hover:bg-white/12 hover:text-cream-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 底部快捷功能行：黑胶底噪 + 匹配场景音景 + B站/YT电台 + 10轨混音台 */}
                <div className="flex items-center gap-1.5">
                  <button
                    id="btn-vinyl-crackle"
                    onClick={() => unlockAnd(() => audio.setVinylCrackle(!audio.vinylCrackle))}
                    title="独立黑胶模拟底噪（Vinyl Crackle），营造复古留声机温暖沙沙声"
                    className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition ${
                      audio.enabled && audio.vinylCrackle
                        ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/50'
                        : 'bg-white/7 text-cream-200/75 hover:bg-white/14'
                    }`}
                  >
                    <Disc3 className="h-3.5 w-3.5" />
                    <span>黑胶</span>
                  </button>
                  <button
                    id="btn-scene-sound-preset"
                    onClick={applySceneSound}
                    title="一键匹配当前 3D 场景推荐曲目与窗外声景"
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-white/8 py-1.5 text-[11px] font-medium text-amber-200/95 transition hover:bg-amber-400/20 hover:text-amber-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>场景音景</span>
                  </button>
                  <button
                    id="btn-open-stream-player"
                    onClick={() => {
                      setAudioOpen(false);
                      setStreamOpen(!streamOpen);
                    }}
                    title="接入 B站 / YouTube 学习歌单电台"
                    className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition ${
                      streamOpen || audio.streamUrl
                        ? 'bg-sky-400/25 text-sky-100 ring-1 ring-sky-300/50'
                        : 'bg-white/8 text-cream-200/80 hover:bg-white/15'
                    }`}
                  >
                    <Tv className="h-3.5 w-3.5" />
                    <span>电台</span>
                  </button>
                  <button
                    id="btn-open-full-mixer"
                    onClick={() => {
                      setStreamOpen(false);
                      setAudioOpen(!audioOpen);
                    }}
                    className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      audioOpen
                        ? 'bg-amber-400 text-night-900'
                        : 'bg-white/10 text-cream-100 hover:bg-white/18'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>混音台</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}
