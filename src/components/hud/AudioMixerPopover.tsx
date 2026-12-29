'use client';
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
} from 'lucide-react';
import { useAudioStore, SOUND_PRESETS, type AmbientTrack } from '@/stores/useAudioStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { MUSIC_TRACKS, getAudioEngine } from '@/lib/audioEngine';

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

  const unlockAnd = (fn: () => void) => {
    getAudioEngine()?.ensure();
    if (!audio.enabled) audio.setEnabled(true);
    fn();
  };

  const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 max-h-[72vh] overflow-y-auto rounded-2xl p-4 text-cream-50 md:bottom-auto md:left-auto md:right-4 md:top-16 md:max-h-[82vh] md:w-[340px]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Music className="h-4 w-4 text-amber-300" />
              治愈音乐与白噪音混音台
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => unlockAnd(() => audio.setEnabled(!audio.enabled))}
                className={`rounded-lg px-2 py-1 text-xs font-medium ${
                  audio.enabled ? 'bg-emerald-400/25 text-emerald-200' : 'bg-white/10 text-cream-200/70'
                }`}
              >
                {audio.enabled ? <Volume2 className="inline h-3.5 w-3.5" /> : <VolumeX className="inline h-3.5 w-3.5" />}
                <span className="ml-1">{audio.enabled ? '已开启' : '静音'}</span>
              </button>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-cream-200/70 hover:bg-white/10">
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

          {/* 10 首背景音乐 */}
          <div className="mt-3 rounded-xl bg-black/25 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-amber-100">{track.name}</span>
                  {audio.enabled && audio.musicOn && (
                    <span className="inline-flex items-end gap-[2px] h-3">
                      <span className="w-[2.5px] rounded-full bg-amber-300 animate-pulse" style={{ height: '60%' }} />
                      <span className="w-[2.5px] rounded-full bg-amber-300 animate-pulse" style={{ height: '100%', animationDelay: '150ms' }} />
                      <span className="w-[2.5px] rounded-full bg-amber-300 animate-pulse" style={{ height: '75%', animationDelay: '300ms' }} />
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-cream-200/65">{track.subtitle}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={() => unlockAnd(() => audio.setMusicOn(!audio.musicOn))}
                  className="rounded-lg bg-amber-400 p-1.5 text-night-900 hover:bg-amber-300"
                  title={audio.musicOn ? '暂停音乐' : '播放音乐'}
                >
                  {audio.musicOn && audio.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                </button>
                <button
                  onClick={() => unlockAnd(() => audio.setTrack((audio.trackIndex + 1) % MUSIC_TRACKS.length))}
                  className="rounded-lg bg-white/10 p-1.5 text-cream-100 hover:bg-white/20"
                  title="下一首"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {/* 曲目快捷点选 */}
            <div className="mt-2 grid grid-cols-3 gap-1">
              {MUSIC_TRACKS.map((t, i) => (
                <button
                  key={t.name}
                  onClick={() =>
                    unlockAnd(() => {
                      audio.setTrack(i);
                      audio.setMusicOn(true);
                    })
                  }
                  className={`truncate rounded-md px-1.5 py-1 text-[10px] transition ${
                    audio.trackIndex === i && audio.musicOn
                      ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40'
                      : 'bg-white/5 text-cream-200/70 hover:bg-white/10'
                  }`}
                >
                  {t.name.split(' · ')[0]}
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

          {/* 专注完成提示音风格（颂钵 / 清脆风铃，点选试听） */}
          <div className="mt-3 flex items-center justify-between rounded-xl bg-black/25 px-3 py-2 text-[11px]">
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

          {/* 导入本地 MP3 / 自定义音频流 */}
          <div className="mt-2.5 rounded-xl bg-black/25 p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-cream-200/85">本地音乐混音（支持 MP3 / WAV）</span>
              {audio.customUrl ? (
                <button
                  onClick={() => audio.setCustomUrl('')}
                  className="text-amber-300 hover:text-amber-200"
                >
                  切回内置音乐
                </button>
              ) : (
                <label className="cursor-pointer rounded-lg bg-white/10 px-2 py-0.5 text-amber-200 hover:bg-white/20">
                  选择音频文件
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = URL.createObjectURL(file);
                      unlockAnd(() => {
                        audio.setCustomUrl(url);
                        audio.setMusicOn(true);
                      });
                      useRoomStore.getState().toast(`已加载本地音乐：${file.name}`, '🎧');
                    }}
                  />
                </label>
              )}
            </div>
            {audio.customUrl && <div className="mt-1 truncate text-emerald-300">正在播放自定义音频，可自由叠加白噪音～</div>}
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
