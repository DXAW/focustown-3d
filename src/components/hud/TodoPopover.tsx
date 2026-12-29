'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, Plus, Trash2, Target, X, Check } from 'lucide-react';
import { useTodoStore } from '@/stores/useTodoStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useUserStore } from '@/stores/useUserStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { playChime } from '@/lib/audioEngine';

/** 轻量悬浮待办清单：勾选完成奖励 +5 咖啡豆，点击靶心图标一键设为本轮专注目标 */
export function TodoPopover() {
  const { open, items, setOpen, add, toggle, remove, clearDone } = useTodoStore();
  const [input, setInput] = useState('');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    add(input);
    setInput('');
  };

  const onToggle = (id: string) => {
    const res = toggle(id);
    if (res.needsReward) {
      useUserStore.getState().addBeans(5);
      playChime('pop');
      useRoomStore.getState().toast('完成待办！奖励 +5 咖啡豆 ☕', '✅');
    }
  };

  const pinToTimer = (text: string) => {
    useTimerStore.getState().setTaskNote(text);
    useRoomStore.getState().toast(`已设为本轮目标：${text}`, '🎯');
  };

  const remaining = items.filter((i) => !i.done).length;
  const doneCount = items.length - remaining;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 rounded-2xl p-4 text-cream-50 md:bottom-auto md:left-auto md:right-4 md:top-16 md:w-[320px]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <CheckSquare className="h-4 w-4 text-amber-300" />
              今日专注待办
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] text-amber-200">{remaining}</span>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-cream-200/70 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={onSubmit} className="mt-3 flex gap-1.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="添加一条小任务..."
              maxLength={50}
              className="flex-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300"
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-2.5 py-1.5 text-night-900 hover:bg-amber-300"
              title="添加"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-3 max-h-[260px] space-y-1.5 overflow-y-auto pr-0.5 text-xs">
            {items.length === 0 ? (
              <p className="py-6 text-center text-cream-200/55">清单空空的，写下今晚想完成的小事吧～</p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 transition ${
                    item.done ? 'bg-white/5 opacity-65' : 'bg-black/25 hover:bg-black/35'
                  }`}
                >
                  <button
                    onClick={() => onToggle(item.id)}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                      item.done ? 'border-emerald-400 bg-emerald-400 text-night-900' : 'border-cream-200/40 hover:border-amber-300'
                    }`}
                  >
                    {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <span className={`min-w-0 flex-1 break-words ${item.done ? 'line-through text-cream-200/60' : 'text-cream-50'}`}>
                    {item.text}
                  </span>
                  {!item.done && (
                    <button
                      onClick={() => pinToTimer(item.text)}
                      title="设为本轮专注目标"
                      className="rounded-lg p-1 text-amber-200/75 hover:bg-white/10 hover:text-amber-200"
                    >
                      <Target className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => remove(item.id)}
                    title="删除"
                    className="rounded-lg p-1 text-cream-200/40 hover:bg-white/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {doneCount > 0 && (
            <div className="mt-2.5 flex justify-end border-t border-white/10 pt-2">
              <button onClick={clearDone} className="text-[11px] text-cream-200/65 hover:text-cream-50">
                清除已完成 ({doneCount})
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
