'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StickyNote, X, Plus, Trash2, Sparkles } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { playChime } from '@/lib/audioEngine';

const PAPER_COLORS = [
  { hex: '#fef08a', name: '奶油黄' },
  { hex: '#fbcfe8', name: '樱花粉' },
  { hex: '#bbf7d0', name: '薄荷绿' },
  { hex: '#bae6fd', name: '晴空蓝' },
  { hex: '#fed7aa', name: '暖杏橙' },
];

const NOTE_EMOJIS = ['✨', '☕', '📖', '🔥', '🌿', '❄️', '💛', '🎯'];

/** 3D 墙壁软木便利贴墙（点击房间内 3D 软木板或顶部工具栏打开，实时同步贴到 3D 墙面） */
export function StickyBoardModal() {
  const open = useRoomStore((s) => s.stickyBoardOpen);
  const setOpen = useRoomStore((s) => s.setStickyBoardOpen);
  const nickname = useUserStore((s) => s.nickname);
  const notes = useUserStore((s) => s.stickyNotes ?? []);
  const addStickyNote = useUserStore((s) => s.addStickyNote);
  const removeStickyNote = useUserStore((s) => s.removeStickyNote);

  const [text, setText] = useState('');
  const [color, setColor] = useState(PAPER_COLORS[0].hex);
  const [emoji, setEmoji] = useState(NOTE_EMOJIS[0]);

  const submit = () => {
    if (!text.trim()) return;
    addStickyNote({ author: nickname, text, color, emoji });
    setText('');
    playChime('pop');
    useRoomStore.getState().toast('已把你的便利贴钉到 3D 墙面软木板上啦 📌', '📌');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            id="sticky-board-modal"
            initial={{ y: 20, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[84vh] w-full max-w-[620px] overflow-y-auto rounded-2xl p-5 text-cream-50"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <StickyNote className="h-4 w-4 text-amber-300" />
                <span className="text-sm font-bold">3D 自习室软木心愿便签墙</span>
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] text-amber-200">
                  实时同步到房间 3D 软木板
                </span>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-cream-200/70 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 写新便利贴 */}
            <div className="mt-3.5 rounded-xl bg-black/25 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-cream-200/70">纸色：</span>
                  {PAPER_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      onClick={() => setColor(c.hex)}
                      title={c.name}
                      className={`h-5 w-5 rounded-full transition ${color === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'}`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {NOTE_EMOJIS.map((em) => (
                    <button
                      key={em}
                      onClick={() => setEmoji(em)}
                      className={`rounded-md px-1.5 py-0.5 text-xs transition ${
                        emoji === em ? 'bg-amber-400/30 ring-1 ring-amber-300/60' : 'hover:bg-white/10'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  maxLength={60}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                  placeholder="贴一张今日目标、学习心得或给搭子的暖心鼓励..."
                  className="flex-1 rounded-xl bg-white/10 px-3 py-2 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300"
                />
                <button
                  onClick={submit}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-night-900 hover:bg-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  钉上墙
                </button>
              </div>
            </div>

            {/* 软木便签墙网格 */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {notes.map((n, i) => (
                <div
                  key={n.id}
                  className="group relative flex min-h-[118px] flex-col justify-between rounded-xl p-3 text-[#2c211a] shadow-md transition hover:-translate-y-0.5"
                  style={{
                    backgroundColor: n.color,
                    transform: `rotate(${((i % 5) - 2) * 1.1}deg)`,
                  }}
                >
                  {/* 顶部红色小图钉 */}
                  <span className="absolute left-1/2 top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-rose-500 shadow ring-1 ring-black/15" />
                  <button
                    onClick={() => removeStickyNote(n.id)}
                    title="揭下这张便签"
                    className="absolute right-1.5 top-1.5 rounded p-0.5 text-black/40 opacity-0 transition hover:bg-black/10 hover:text-black/80 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                  <div className="mt-2.5 text-xs font-medium leading-relaxed break-words">
                    <span className="mr-1">{n.emoji}</span>
                    {n.text}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-black/55">
                    <span>— {n.author}</span>
                    <span>{new Date(n.createdAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-cream-200/60">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>你也可以直接点击 3D 自习室墙上的木框软木板，随时翻看或钉上新的便签。</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
