'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  SkipForward,
  CloudRain,
  Coffee,
  Keyboard,
  Flame,
  Waves,
  TrainFront,
  Music,
  X,
  Wind,
  Bell,
  Snowflake,
  Anchor,
  Repeat,
  Repeat1,
  Shuffle,
} from 'lucide-react';
import { useAudioStore, SOUND_PRESETS, type AmbientTrack } from '@/stores/useAudioStore';
import { useRoomStore } from '@/stores/useRoomStore';
import {
  MUSIC_CATEGORIES,
  MUSIC_TRACKS,
  formatTrackDuration,
  getAudioEngine,
  type MusicCategory,
} from '@/lib/audioEngine';

const AMBIENT_ITEMS: { key: AmbientTrack; label: string; icon: typeof CloudRain }[] = [
  { key: 'rain', label: '窗外雨声', icon: CloudRain },
  { key: 'cafe', label: '咖啡馆人声', icon: Coffee },
  { key: 'keyboard', label: '机械键盘', icon: Keyboard },
  { key: 'fire', label: '壁炉柴火', icon: Flame },
  { key: 'ocean', label: '海浪拍岸', icon: Waves },
  { key: 'train', label: '列车铁轨', icon: TrainFront },
  { key: 'crickets', label: '夏夜虫鸣', icon: Wind },
  { key: 'chimes', label: '清脆风铃', icon: Bell },
  { key: 'snowwind', label: '雪山微风', icon: Snowflake },
  { key: 'harbor', label: '港湾海鸥', icon: Anchor },
];

export function AudioMixerPopover() {
  const open = useRoomStore((s) => s.audioOpen);
  const setOpen = useRoomStore((s) => s.setAudioOpen);
  const audio = useAudioStore();
  const [category, setCategory] = useState<'all' | MusicCategory>('all');

  const unlockAnd = (fn: () => void) => {
    getAudioEngine()?.ensure();
    if (!audio.enabled) audio.setEnabled(true);
    fn();
  };

  const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];
  const filteredTracks = MUSIC_TRACKS.map((t, idx) => ({ t, idx })).filter(
    ({ t }) => category === 'all' || t.category === category,
  );
  const totalMinutes = Math.round(MUSIC_TRACKS.reduce((sum, t) => sum + t.durationSec, 0) / 60);

  const playModeLabel =
    audio.playMode === 'shuffle' ? '随机漫游' : audio.playMode === 'single' ? '单曲循环' : '顺序连播';
  const PlayModeIcon = audio.playMode === 'shuffle' ? Shuffle : audio.playMode === 'single' ? Repeat1 : Repeat;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 max-h-[72vh] overflow-y-auto rounded-2xl p-4 text-cream-50 md:bottom-[264px] md:left-auto md:right-5 md:top-auto md:max-h-[calc(100vh-336px)] md:w-[376px]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs font-bold text-cream-50">
              <Music className="h-4 w-4 shrink-0 text-amber-300" />
              <span>声景与音乐混音台</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                id="btn-toggle-scene-audio"
                onClick={() => {
                  const next = !(audio.autoSceneAudio ?? true);
                  audio.setAutoSceneAudio(next);
                  useRoomStore
                    .getState()
                    .toast(
                      next
                        ? '已开启「场景音乐联动」：切换房间自动匹配专属配乐与白噪音 🎧'
                        : '已切换「锁歌漫游」：切换 13 个房间时保持当前曲目不断流 🔒',
                      next ? '🎧' : '🔒'
                    );
                }}
                title="开启时切换 3D 场景自动匹配对应配乐与白噪音；关闭时锁定当前曲目漫游各房间"
                className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  (audio.autoSceneAudio ?? true)
                    ? 'bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                    : 'bg-sky-400/20 text-sky-200 hover:bg-sky-400/30'
                }`}
              >
                {(audio.autoSceneAudio ?? true) ? '🎧 场景联动' : '🔒 锁歌漫游'}
              </button>
              <button
                onClick={() => unlockAnd(() => audio.setEnabled(!audio.enabled))}
                className={`flex shrink-0 items-center whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium ${
                  audio.enabled ? 'bg-emerald-400/25 text-emerald-200' : 'bg-white/10 text-cream-200/70'
                }`}
              >
                {audio.enabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span className="ml-1">{audio.enabled ? '已开启' : '静音'}</span>
              </button>
              <button onClick={() => setOpen(false)} className="shrink-0 rounded-lg p-1 text-cream-200/70 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 一键场景音效预设 */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {SOUND_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  getAudioEngine()?.ensure();
                  audio.applyPreset(p);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-white/8 px-2.5 py-1.5 text-xs font-medium text-cream-100 transition hover:bg-amber-400/20 hover:text-amber-100"
              >
                <span>{p.emoji}</span>
                <span>{p.name}</span>
              </button>
            ))}
          </div>

          {/* 25 首多乐章长曲目库（每首 3–4.5 分钟，总计 95+ 分钟不重样连播） */}
          <div className="mt-3 rounded-xl bg-black/25 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-amber-100">{track.name}</span>
                  <span className="shrink-0 rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-cream-200/75">
                    {formatTrackDuration(track.durationSec)}
                  </span>
                  {audio.enabled && audio.musicOn && (
                    <span className="inline-flex h-3 items-end gap-[2px]">
                      <span className="w-[2.5px] animate-pulse rounded-full bg-amber-300" style={{ height: '60%' }} />
                      <span className="w-[2.5px] animate-pulse rounded-full bg-amber-300" style={{ height: '100%', animationDelay: '150ms' }} />
                      <span className="w-[2.5px] animate-pulse rounded-full bg-amber-300" style={{ height: '75%', animationDelay: '300ms' }} />
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-cream-200/65">
                  {track.subtitle} · 7段多乐章 · 共 {MUSIC_TRACKS.length} 首（{totalMinutes}+ 分钟）
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={() => audio.cyclePlayMode()}
                  className="rounded-lg bg-white/10 p-1.5 text-amber-200 hover:bg-white/20"
                  title={`播放模式：${playModeLabel}（点击切换）`}
                >
                  <PlayModeIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => unlockAnd(() => audio.setMusicOn(!audio.musicOn))}
                  className="rounded-lg bg-amber-400 p-1.5 text-night-900 hover:bg-amber-300"
                  title={audio.musicOn ? '暂停音乐' : '播放音乐'}
                >
                  {audio.musicOn && audio.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                </button>
                <button
                  onClick={() =>
                    unlockAnd(() => {
                      audio.advanceTrack(MUSIC_TRACKS.length, 1);
                      audio.setMusicOn(true);
                    })
                  }
                  className="rounded-lg bg-white/10 p-1.5 text-cream-100 hover:bg-white/20"
                  title="下一首"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 曲风分类筛选 + 播放模式提示 */}
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {MUSIC_CATEGORIES.map((cat) => {
                const count =
                  cat.id === 'all' ? MUSIC_TRACKS.length : MUSIC_TRACKS.filter((t) => t.category === cat.id).length;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium transition ${
                      active
                        ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40'
                        : 'bg-white/5 text-cream-200/70 hover:bg-white/12'
                    }`}
                  >
                    {cat.emoji} {cat.label} ({count})
                  </button>
                );
              })}
              <span className="ml-auto text-[10px] text-emerald-200/80">{playModeLabel}</span>
            </div>

            {/* 25 首长曲目列表（带时长与空间声景标记） */}
            <div className="mt-2 grid max-h-[212px] grid-cols-2 gap-1 overflow-y-auto pr-0.5">
              {filteredTracks.map(({ t, idx }) => (
                <button
                  key={t.name}
                  onClick={() =>
                    unlockAnd(() => {
                      audio.setCustomUrl('');
                      audio.setTrack(idx);
                      audio.setMusicOn(true);
                    })
                  }
                  className={`flex items-center justify-between gap-1 rounded-md px-2 py-1 text-left text-[10px] transition ${
                    !audio.customUrl && audio.trackIndex === idx && audio.musicOn
                      ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40'
                      : t.calm
                        ? 'bg-emerald-400/10 text-emerald-100/90 hover:bg-emerald-400/20'
                        : 'bg-white/5 text-cream-200/75 hover:bg-white/10'
                  }`}
                >
                  <span className="truncate">
                    {t.calm ? '✦ ' : ''}
                    {t.name}
                  </span>
                  <span className="shrink-0 font-mono text-[9px] opacity-65">{formatTrackDuration(t.durationSec)}</span>
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-[11px] text-cream-200/75">
              <span className="w-12">音乐音量</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={audio.musicVolume}
                onChange={(e) => unlockAnd(() => audio.setMusicVolume(Number(e.target.value)))}
                className="mixer-slider flex-1"
              />
              <span className="w-7 text-right font-mono">{Math.round(audio.musicVolume * 100)}</span>
            </div>
          </div>

          {/* 10 轨环境白噪音 */}
          <div className="mt-3 space-y-2">
            {AMBIENT_ITEMS.map(({ key, label, icon: Icon }) => {
              const val = audio.ambient[key] ?? 0;
              return (
                <div key={key} className="flex items-center gap-2.5 text-xs">
                  <Icon className={`h-4 w-4 shrink-0 ${val > 0 && audio.enabled ? 'text-amber-300' : 'text-cream-200/50'}`} />
                  <span className="w-20 shrink-0 text-cream-100/90">{label}</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={val}
                    onChange={(e) => unlockAnd(() => audio.setAmbient(key, Number(e.target.value)))}
                    className="mixer-slider flex-1"
                  />
                  <span className="w-7 text-right font-mono text-[11px] text-cream-200/70">{Math.round(val * 100)}</span>
                </div>
              );
            })}
          </div>

          {/* 独立黑胶唱片模拟底噪（Vinyl Crackle） */}
          <div className="mt-3 rounded-xl bg-black/25 p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-amber-100">💿 黑胶唱片沙沙底噪（Vinyl Crackle）</span>
              <button
                onClick={() => unlockAnd(() => audio.setVinylCrackle(!audio.vinylCrackle))}
                className={`rounded-lg px-2 py-0.5 font-semibold transition ${
                  audio.vinylCrackle ? 'bg-amber-400/30 text-amber-200 ring-1 ring-amber-300/50' : 'bg-white/10 text-cream-200/70'
                }`}
              >
                {audio.vinylCrackle ? '已开启' : '已关闭'}
              </button>
            </div>
            {audio.vinylCrackle && (
              <div className="mt-2 flex items-center gap-2 text-cream-200/75">
                <span className="w-12">底噪强度</span>
                <input
                  type="range"
                  min={0.08}
                  max={1}
                  step={0.02}
                  value={audio.vinylLevel}
                  onChange={(e) => unlockAnd(() => audio.setVinylLevel(Number(e.target.value)))}
                  className="mixer-slider flex-1"
                />
                <span className="w-7 text-right font-mono">{Math.round(audio.vinylLevel * 100)}</span>
              </div>
            )}
          </div>

          {/* 专注完成提示音风格（颂钵 / 清脆风铃，点选试听） */}
          <div className="mt-2.5 flex items-center justify-between rounded-xl bg-black/25 px-3 py-2 text-[11px]">
            <span className="text-cream-200/85">专注完成提示音</span>
            <div className="flex gap-1">
              {(
                [
                  ['singing_bowl', '🥣 空灵颂钵'],
                  ['windchime', '🎐 清脆风铃'],
                ] as const
              ).map(([style, label]) => (
                <button
                  key={style}
                  onClick={() => {
                    const eng = getAudioEngine();
                    eng?.ensure();
                    audio.setChimeStyle(style);
                    eng?.chime('complete', style);
                  }}
                  className={`rounded-lg px-2 py-0.5 transition ${
                    (audio.chimeStyle ?? 'singing_bowl') === style
                      ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40'
                      : 'bg-white/5 text-cream-200/70 hover:bg-white/15'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 本地多文件 MP3 / FLAC / WAV 播放列表（支持顺序连播与白噪音混音） */}
          <div className="mt-2.5 rounded-xl bg-black/25 p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-cream-200/90">
                本地音乐播放列表（MP3 / FLAC / WAV）
              </span>
              <div className="flex items-center gap-1.5">
                <label className="cursor-pointer rounded-lg bg-white/10 px-2 py-0.5 text-amber-200 hover:bg-white/20">
                  + 批量导入
                  <input
                    type="file"
                    accept="audio/*,.flac,.mp3,.wav,.ogg,.m4a"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (!files.length) return;
                      getAudioEngine()?.ensure();
                      audio.addLocalFiles(files.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })));
                      useRoomStore.getState().toast(`已添加 ${files.length} 首本地音乐至连播列表 🎧`, '🎧');
                      e.target.value = '';
                    }}
                  />
                </label>
                {audio.customUrl && (
                  <button
                    onClick={() => audio.setCustomUrl('')}
                    className="text-cream-200/75 hover:text-amber-200"
                  >
                    切回内置
                  </button>
                )}
              </div>
            </div>
            {audio.localPlaylist.length > 0 ? (
              <div className="mt-2 max-h-28 space-y-1 overflow-y-auto pr-0.5">
                {audio.localPlaylist.map((item, idx) => {
                  const active = audio.customUrl === item.url;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 ${
                        active ? 'bg-amber-400/20 text-amber-100' : 'bg-white/5 text-cream-200/75 hover:bg-white/10'
                      }`}
                    >
                      <button
                        onClick={() => unlockAnd(() => audio.selectLocalTrack(idx))}
                        className="flex-1 truncate text-left"
                      >
                        {active ? '▶ ' : `${idx + 1}. `}
                        {item.name}
                      </button>
                      <button
                        onClick={() => audio.removeLocalTrack(item.id)}
                        className="text-cream-200/50 hover:text-rose-300"
                        title="移除曲目"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-1 text-cream-200/55">
                可一次多选导入本地 MP3 / FLAC 歌单，自动顺序连播并与 3D 雨声/炉火自由混音。
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5 text-xs text-cream-200/80">
            <span className="w-14">总音量</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={audio.masterVolume}
              onChange={(e) => unlockAnd(() => audio.setMasterVolume(Number(e.target.value)))}
              className="mixer-slider flex-1"
            />
            <span className="w-7 text-right font-mono text-[11px]">{Math.round(audio.masterVolume * 100)}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
