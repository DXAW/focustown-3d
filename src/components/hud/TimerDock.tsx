'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Square, SkipForward, ChevronDown, ChevronUp, BookOpen, Timer, Clock, Sparkles } from 'lucide-react';
import { useTimerStore, PRESETS } from '@/stores/useTimerStore';
import { useUserStore } from '@/stores/useUserStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { STATUS_TAGS } from '@/constants/shopItems';
import { formatClock } from '@/lib/utils';
import type { TimerMode } from '@/types';

export function TimerDock() {
  const timer = useTimerStore();
  const books = useUserStore((s) => s.books);
  const statusTag = useUserStore((s) => s.statusTag);
  const setStatusTag = useUserStore((s) => s.setStatusTag);
  const pureMode = useRoomStore((s) => s.pureMode);
  const mySeat = useRoomStore((s) => s.mySeat);

  const [collapsed, setCollapsed] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    if (timer.phase === 'idle') return;
    const id = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(id);
  }, [timer.phase, timer.paused]);

  if (pureMode) return null;

  const displayMs = (() => {
    if (timer.phase === 'idle') {
      if (timer.mode === 'stopwatch') return 0;
      return timer.demo ? 5000 : timer.focusMin * 60000;
    }
    if (timer.mode === 'stopwatch' && timer.phase === 'focus') return timer.getFocusElapsed();
    if (timer.paused) return timer.remainingMs;
    return timer.endsAt ? Math.max(0, timer.endsAt - Date.now()) : 0;
  })();

  const isRunning = timer.phase !== 'idle';
  const activeBooks = books.filter((b) => b.status === 'reading');

  return (
    <motion.aside
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="pointer-events-auto fixed bottom-[76px] left-3 right-3 z-30 md:bottom-5 md:left-5 md:right-auto md:w-[320px]"
    >
      <div className="glass-panel rounded-2xl p-3.5 text-cream-50">
        {/* 顶部：模式状态 + 折叠 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-cream-200/90">
            <span
              className={`h-2 w-2 rounded-full ${
                timer.phase === 'focus'
                  ? 'animate-pulse bg-emerald-300'
                  : timer.phase === 'break'
                    ? 'animate-pulse bg-amber-300'
                    : 'bg-cream-300/50'
              }`}
            />
            <span>
              {timer.phase === 'focus'
                ? timer.paused
                  ? '已暂停'
                  : timer.mode === 'reading'
                    ? '沉浸阅读中'
                    : '专注进行中'
                : timer.phase === 'break'
                  ? '茶歇休息中'
                  : mySeat === null
                    ? '先点个空位落座吧'
                    : '准备开始专注'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {!isRunning && (
              <button
                onClick={() => timer.setDemo(!timer.demo)}
                title="5 秒快速演示结算与小票"
                className={`rounded-full px-2 py-0.5 text-[11px] transition ${
                  timer.demo ? 'bg-amber-400/30 text-amber-200 ring-1 ring-amber-300/50' : 'bg-white/10 text-cream-200/70 hover:bg-white/15'
                }`}
              >
                <Sparkles className="mr-0.5 inline h-3 w-3" />
                5s演示
              </button>
            )}
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label="折叠计时器"
              className="rounded-lg p-1 text-cream-200/80 hover:bg-white/10"
            >
              {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* 主计时读数 + 快捷控制 */}
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="font-mono text-4xl font-bold tracking-tight text-cream-50 tabular-nums">{formatClock(displayMs)}</div>
          <div className="flex items-center gap-1.5">
            {!isRunning ? (
              <button
                id="btn-start-focus"
                onClick={() => {
                  if (mySeat === null) useRoomStore.getState().sitAt(4);
                  timer.start();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-sm font-bold text-night-900 shadow-sm transition hover:bg-amber-300 active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                开始
              </button>
            ) : timer.phase === 'break' ? (
              <>
                <button
                  onClick={() => useRoomStore.getState().setBreathingOpen(true)}
                  className="rounded-xl bg-emerald-400/25 px-2.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/35"
                  title="4-7-8 深呼吸放松"
                >
                  深呼吸
                </button>
                <button
                  onClick={() => timer.skipBreak()}
                  className="flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-night-900 hover:bg-amber-300"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  跳过休息
                </button>
                <button
                  onClick={() => timer.endBreak()}
                  className="rounded-xl bg-white/10 p-2 text-cream-100 hover:bg-white/20"
                  title="结束休息"
                >
                  <Square className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => (timer.paused ? timer.resume() : timer.pause())}
                  className="rounded-xl bg-white/15 p-2 text-cream-50 hover:bg-white/25"
                  title={timer.paused ? '继续' : '暂停'}
                >
                  {timer.paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => timer.stop()}
                  className="rounded-xl bg-rose-400/25 p-2 text-rose-100 hover:bg-rose-400/40"
                  title="结束并结算"
                >
                  <Square className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* 可折叠详细配置 */}
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                {/* 模式切换 */}
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1 text-xs">
                  {(
                    [
                      ['pomodoro', '番茄钟', Timer],
                      ['stopwatch', '正计时', Clock],
                      ['reading', '阅读模式', BookOpen],
                    ] as [TimerMode, string, typeof Timer][]
                  ).map(([m, label, Icon]) => (
                    <button
                      key={m}
                      disabled={isRunning}
                      onClick={() => timer.setMode(m)}
                      className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium transition ${
                        timer.mode === m
                          ? 'bg-cream-100 text-night-900 shadow-sm'
                          : 'text-cream-200/75 hover:text-cream-50 disabled:opacity-50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                {/* 番茄钟时长预设 */}
                {timer.mode !== 'stopwatch' && !isRunning && (
                  <div className="flex items-center gap-1.5">
                    {PRESETS.map((p) => {
                      const active = timer.focusMin === p.focus && timer.breakMin === p.brk && !timer.demo;
                      return (
                        <button
                          key={p.label}
                          onClick={() => {
                            timer.setDemo(false);
                            timer.setDurations(p.focus, p.brk);
                          }}
                          className={`flex-1 rounded-lg py-1 text-xs font-medium transition ${
                            active ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40' : 'bg-white/5 text-cream-200/80 hover:bg-white/10'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={timer.focusMin}
                      onChange={(e) => {
                        timer.setDemo(false);
                        timer.setDurations(Math.max(1, Math.min(180, Number(e.target.value) || 25)), timer.breakMin);
                      }}
                      title="自定义专注分钟"
                      className="w-12 rounded-lg bg-white/10 px-1.5 py-1 text-center font-mono text-xs text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
                    />
                  </div>
                )}

                {/* 阅读模式选书 */}
                {timer.mode === 'reading' && (
                  <div className="flex items-center gap-2">
                    <select
                      value={timer.bookId ?? ''}
                      onChange={(e) => timer.setBookId(e.target.value || null)}
                      className="w-full rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
                    >
                      <option value="" className="bg-night-800">
                        关联书架书籍（可选）
                      </option>
                      {activeBooks.map((b) => (
                        <option key={b.id} value={b.id} className="bg-night-800">
                          📖 {b.title} ({b.currentPage}/{b.totalPages}页)
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => useRoomStore.getState().setPanel('bookshelf')}
                      className="shrink-0 rounded-lg bg-white/10 px-2 py-1.5 text-xs text-amber-200 hover:bg-white/20"
                    >
                      书架
                    </button>
                  </div>
                )}

                {/* 本轮一句话目标 */}
                <input
                  type="text"
                  value={timer.taskNote}
                  onChange={(e) => timer.setTaskNote(e.target.value)}
                  placeholder="写下本轮小目标（如：看完第3章）"
                  className="w-full rounded-xl bg-white/10 px-3 py-1.5 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300/60"
                />

                {/* 预设状态标签 */}
                <div className="flex flex-wrap gap-1">
                  {STATUS_TAGS.slice(0, 6).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setStatusTag(tag)}
                      className={`rounded-full px-2 py-0.5 text-[11px] transition ${
                        statusTag === tag ? 'bg-amber-300/25 text-amber-100 ring-1 ring-amber-300/40' : 'bg-white/5 text-cream-200/70 hover:bg-white/10'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}
