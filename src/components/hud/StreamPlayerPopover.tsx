'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tv, X, Play, ExternalLink, Minimize2, Maximize2 } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useAudioStore } from '@/stores/useAudioStore';

interface StreamPreset {
  id: string;
  label: string;
  platform: 'B站' | 'YouTube';
  rawUrl: string;
}

const STREAM_PRESETS: StreamPreset[] = [
  { id: 'yt-lofi', label: 'Lofi Girl 24/7 学习电台', platform: 'YouTube', rawUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk' },
  { id: 'yt-synth', label: 'Synthwave 深夜编程电台', platform: 'YouTube', rawUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY' },
  { id: 'bili-lofi', label: 'B站 考研沉浸轻音乐歌单', platform: 'B站', rawUrl: 'https://www.bilibili.com/video/BV1GJ411x7h7' },
  { id: 'bili-piano', label: 'B站 治愈系纯音乐学习室', platform: 'B站', rawUrl: 'https://www.bilibili.com/video/BV1xx411c7mD' },
];

function parseEmbedUrl(input: string): { embedUrl: string; platform: string } | null {
  const s = input.trim();
  if (!s) return null;

  // Bilibili BV 号解析（支持粘贴完整链接或纯 BV 号）
  const bv = s.match(/BV[0-9A-Za-z]{10}/);
  if (bv) {
    return {
      embedUrl: `https://player.bilibili.com/player.html?bvid=${bv[0]}&high_quality=1&danmaku=0&autoplay=0`,
      platform: `B站 · ${bv[0]}`,
    };
  }
  const av = s.match(/av(\d+)/i);
  if (av) {
    return {
      embedUrl: `https://player.bilibili.com/player.html?aid=${av[1]}&high_quality=1&danmaku=0&autoplay=0`,
      platform: `B站 · av${av[1]}`,
    };
  }

  // YouTube 链接或 ID 解析
  const yt =
    s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/live\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/) ??
    (/^[A-Za-z0-9_-]{11}$/.test(s) ? [s, s] : null);
  if (yt) {
    return {
      embedUrl: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`,
      platform: 'YouTube Study Stream',
    };
  }

  return null;
}

/** 轻量级 B站 / YouTube 学习歌单外链嵌入式悬浮小播放器（可叠加室内白噪音与黑胶底噪） */
export function StreamPlayerPopover() {
  const open = useRoomStore((s) => s.streamPlayerOpen);
  const setOpen = useRoomStore((s) => s.setStreamPlayerOpen);
  const streamUrl = useAudioStore((s) => s.streamUrl);
  const setStreamUrl = useAudioStore((s) => s.setStreamUrl);

  const [input, setInput] = useState(streamUrl || '');
  const [mini, setMini] = useState(false);

  const parsed = parseEmbedUrl(streamUrl);

  const applyUrl = (raw: string) => {
    const res = parseEmbedUrl(raw);
    if (!res) {
      useRoomStore.getState().toast('请粘贴有效的 B站链接（含 BV 号）或 YouTube 链接 🎬', '⚠️');
      return;
    }
    setInput(raw);
    setStreamUrl(raw);
    // 自动暂停内置合成音乐，保留白噪音与黑胶底噪叠加
    const audio = useAudioStore.getState();
    if (audio.musicOn) audio.setMusicOn(false);
    useRoomStore.getState().toast(`已接入 ${res.platform}，可自由叠加雨声/壁炉白噪音 🎧`, '📺');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="stream-player-popover"
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 rounded-2xl p-3.5 text-cream-50 md:bottom-[244px] md:left-auto md:right-5 md:w-[364px]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-100">
              <Tv className="h-4 w-4 text-amber-300" />
              <span>B站 / YouTube 学习歌单电台</span>
            </div>
            <div className="flex items-center gap-1">
              {parsed && (
                <button
                  onClick={() => setMini((m) => !m)}
                  title={mini ? '展开画面' : '折叠为后台听歌'}
                  className="rounded-lg p-1 text-cream-200/75 hover:bg-white/10"
                >
                  {mini ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                </button>
              )}
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-cream-200/75 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyUrl(input)}
              placeholder="粘贴 B站 BV 号/链接 或 YouTube 链接..."
              className="flex-1 rounded-xl bg-black/30 px-2.5 py-1.5 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none ring-1 ring-white/10 focus:ring-amber-300/60"
            />
            <button
              onClick={() => applyUrl(input)}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-night-900 hover:bg-amber-300"
            >
              <Play className="h-3 w-3 fill-current" />
              载入
            </button>
          </div>

          {/* 精选学习电台快选 */}
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {STREAM_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => applyUrl(p.rawUrl)}
                className={`flex flex-col rounded-xl px-2.5 py-1.5 text-left transition ${
                  streamUrl === p.rawUrl
                    ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/50'
                    : 'bg-white/6 text-cream-200/80 hover:bg-white/12'
                }`}
              >
                <span className="text-[10px] font-bold text-amber-300">{p.platform}</span>
                <span className="truncate text-[11px]">{p.label}</span>
              </button>
            ))}
          </div>

          {/* 嵌入播放器预览区 */}
          {parsed ? (
            <div className="mt-2.5">
              <div className={`overflow-hidden rounded-xl border border-white/12 bg-black ${mini ? 'h-0 border-0' : 'aspect-video'}`}>
                <iframe
                  src={parsed.embedUrl}
                  title={parsed.platform}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  referrerPolicy="no-referrer"
                  className="h-full w-full border-0"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-cream-200/70">
                <span className="truncate text-emerald-300">已连接：{parsed.platform}（可叠加雨声/炉火）</span>
                <div className="flex items-center gap-2">
                  <a
                    href={streamUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-amber-200 hover:underline"
                  >
                    原页
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    onClick={() => {
                      setStreamUrl('');
                      setInput('');
                    }}
                    className="text-rose-300 hover:text-rose-200"
                  >
                    断开
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-[11px] text-cream-200/55">
              支持把你常听的 B站学习歌单或 YouTube Lo-Fi 直播嵌入自习室，自动暂停内置合成音乐并保留 3D 雨声与黑胶底噪叠加。
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
