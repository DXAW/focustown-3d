'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, Plus, Trash2, Target, X, Check, Sparkles, Loader2, ListChecks, CalendarRange } from 'lucide-react';
import { useTodoStore, type SavedStudyPlan } from '@/stores/useTodoStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useUserStore } from '@/stores/useUserStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { playChime } from '@/lib/audioEngine';

const QUICK_GOALS = ['考研数学与英语冲刺', '写完毕业论文初稿', '雅思 7.5 备考', '刷完高频算法与前端项目', 'CPA 专业阶段通关'];

/** 升级版任务清单 + AI 智能学习计划生成器（支持 Gemini / OpenAI / 内置规划引擎一键拆解番茄任务） */
export function TodoPopover() {
  const { open, items, activePlan, setOpen, add, importPlanTasks, toggle, remove, clearDone } = useTodoStore();
  const [tab, setTab] = useState<'tasks' | 'ai'>('tasks');
  const [input, setInput] = useState('');
  const [poms, setPoms] = useState(1);

  // AI 学习计划表单状态
  const [goal, setGoal] = useState('');
  const [days, setDays] = useState(14);
  const [dailyHours, setDailyHours] = useState(2);
  const [loading, setLoading] = useState(false);
  const [draftPlan, setDraftPlan] = useState<Omit<SavedStudyPlan, 'createdAt'> | null>(null);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    add(input, poms);
    setInput('');
  };

  const onToggle = (id: string) => {
    const res = toggle(id);
    if (res.needsReward) {
      useUserStore.getState().addBeans(5);
      playChime('pop');
      useRoomStore.getState().toast('完成待办任务！奖励 +5 咖啡豆 ☕', '✅');
    }
  };

  const pinToTimer = (text: string, minutes?: number) => {
    const t = useTimerStore.getState();
    t.setTaskNote(text);
    if (t.phase === 'idle' && minutes && minutes >= 25 && minutes <= 60) {
      t.setDemo(false);
      t.setDurations(minutes >= 45 ? 45 : 25, minutes >= 45 ? 10 : 5);
    }
    useRoomStore.getState().toast(`已设为本轮专注目标：${text}`, '🎯');
  };

  const generateAIPlan = async (overrideGoal?: string) => {
    const g = (overrideGoal ?? goal).trim();
    if (!g) {
      useRoomStore.getState().toast('请先输入你的学习或项目目标 ✨', '📝');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: g, days, dailyHours }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || '生成失败');
      setDraftPlan(data);
      playChime('pop');
    } catch {
      useRoomStore.getState().toast('生成计划时遇到一点小波动，请重试一下～', '⚠️');
    } finally {
      setLoading(false);
    }
  };

  const remaining = items.filter((i) => !i.done).length;
  const doneCount = items.length - remaining;
  const totalPomsLeft = items.filter((i) => !i.done).reduce((sum, i) => sum + (i.pomodoros ?? 1), 0);
  const progressPct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
  const shownPlan = draftPlan ?? activePlan;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="todo-ai-popover"
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 max-h-[76vh] overflow-y-auto rounded-2xl p-4 text-cream-50 md:bottom-auto md:left-auto md:right-5 md:top-16 md:w-[388px]"
        >
          {/* 顶部栏 + 切换 Tab */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-black/30 p-1 text-xs">
              <button
                id="btn-tab-todo-tasks"
                onClick={() => setTab('tasks')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition ${
                  tab === 'tasks' ? 'bg-cream-100 text-night-900' : 'text-cream-200/75 hover:text-cream-50'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>今日任务</span>
                <span className="rounded-full bg-amber-400/25 px-1.5 font-mono text-[10px] text-amber-700">
                  {remaining}
                </span>
              </button>
              <button
                id="btn-tab-todo-ai"
                onClick={() => setTab('ai')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition ${
                  tab === 'ai' ? 'bg-amber-400 text-night-900' : 'text-amber-200/90 hover:bg-white/10'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI 学习规划</span>
              </button>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-cream-200/70 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          {tab === 'tasks' ? (
            <>
              {/* 今日完成进度条 */}
              <div className="mt-3 rounded-xl bg-black/25 px-3 py-2 text-[11px]">
                <div className="flex items-center justify-between text-cream-200/80">
                  <span>
                    进度：{doneCount}/{items.length} 项（待完成约 {totalPomsLeft} 🍅）
                  </span>
                  <span className="font-mono font-bold text-amber-300">{progressPct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-amber-300 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* 添加任务 + 预计番茄数 */}
              <form onSubmit={onSubmit} className="mt-2.5 flex gap-1.5">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="添加任务（如：背 50 个核心词汇）..."
                  maxLength={60}
                  className="flex-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300"
                />
                <select
                  value={poms}
                  onChange={(e) => setPoms(Number(e.target.value))}
                  title="预计需要几个番茄钟"
                  className="rounded-xl bg-white/10 px-2 py-1.5 text-[11px] text-amber-200 outline-none"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n} className="bg-night-800">
                      {n}🍅
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-400 px-2.5 py-1.5 text-night-900 hover:bg-amber-300"
                  title="添加任务"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>

              {/* 任务列表 */}
              <div className="mt-3 max-h-[280px] space-y-1.5 overflow-y-auto pr-0.5 text-xs">
                {items.length === 0 ? (
                  <div className="py-6 text-center text-cream-200/60">
                    <p>清单空空的～</p>
                    <button
                      onClick={() => setTab('ai')}
                      className="mt-2 inline-flex items-center gap-1 rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/30"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      让 AI 帮我生成今日学习计划
                    </button>
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className={`group flex items-start gap-2 rounded-xl px-2.5 py-2 transition ${
                        item.done ? 'bg-white/5 opacity-60' : 'bg-black/25 hover:bg-black/35'
                      }`}
                    >
                      <button
                        onClick={() => onToggle(item.id)}
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                          item.done ? 'border-emerald-400 bg-emerald-400 text-night-900' : 'border-cream-200/40 hover:border-amber-300'
                        }`}
                      >
                        {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={`break-words leading-snug ${item.done ? 'line-through text-cream-200/60' : 'text-cream-50'}`}>
                          {item.text}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-cream-200/55">
                          <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-amber-200/90">
                            🍅 ×{item.pomodoros ?? 1} ({item.minutes ?? 25}m)
                          </span>
                          {item.tip && <span className="truncate">{item.tip}</span>}
                        </div>
                      </div>
                      {!item.done && (
                        <button
                          onClick={() => pinToTimer(item.text, item.minutes)}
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

              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
                <button
                  onClick={() => setTab('ai')}
                  className="inline-flex items-center gap-1 font-medium text-amber-200/90 hover:text-amber-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI 自动拆解学习计划 →
                </button>
                {doneCount > 0 && (
                  <button onClick={clearDone} className="text-cream-200/65 hover:text-cream-50">
                    清除已完成 ({doneCount})
                  </button>
                )}
              </div>
            </>
          ) : (
            /* AI 学习计划自动生成 Tab */
            <div className="mt-3 space-y-3 text-xs">
              <div className="rounded-xl bg-black/25 p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-amber-100">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>输入目标，AI 自动拆解阶段路线与今日番茄任务</span>
                </div>
                <input
                  id="input-ai-goal"
                  type="text"
                  maxLength={80}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void generateAIPlan()}
                  placeholder="例如：30 天备考雅思 7.5 / 写完毕业论文 / 考研数学复习..."
                  className="w-full rounded-xl bg-white/10 px-3 py-2 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300"
                />
                {/* 一键快捷场景模板 */}
                <div className="flex flex-wrap gap-1">
                  {QUICK_GOALS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setGoal(q);
                        void generateAIPlan(q);
                      }}
                      className="rounded-full bg-white/7 px-2 py-0.5 text-[10px] text-cream-200/80 transition hover:bg-amber-400/20 hover:text-amber-100"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1.5">
                    <span className="text-cream-200/75">计划周期</span>
                    <select
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      className="bg-transparent font-mono font-bold text-amber-200 outline-none"
                    >
                      {[7, 14, 21, 30, 60, 90].map((d) => (
                        <option key={d} value={d} className="bg-night-800">
                          {d} 天
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1.5">
                    <span className="text-cream-200/75">每日专注</span>
                    <select
                      value={dailyHours}
                      onChange={(e) => setDailyHours(Number(e.target.value))}
                      className="bg-transparent font-mono font-bold text-amber-200 outline-none"
                    >
                      {[1, 1.5, 2, 3, 4, 6].map((h) => (
                        <option key={h} value={h} className="bg-night-800">
                          {h} 小时
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  id="btn-generate-ai-plan"
                  disabled={loading}
                  onClick={() => void generateAIPlan()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 font-bold text-night-900 shadow-md transition hover:bg-amber-300 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {loading ? 'AI 正在为你定制学习计划…' : '✨ 生成专属 AI 学习计划'}
                </button>
              </div>

              {/* 计划展示区 */}
              {shownPlan && (
                <div className="space-y-2.5 rounded-xl border border-amber-300/25 bg-black/30 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-amber-100">{shownPlan.planTitle}</div>
                      <div className="mt-0.5 text-[11px] text-cream-200/70">{shownPlan.summary}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      {shownPlan.engine === 'gemini'
                        ? 'Gemini AI'
                        : shownPlan.engine === 'openai'
                          ? 'OpenAI'
                          : 'AI 智能引擎'}
                    </span>
                  </div>

                  {/* 三阶段路线图 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-cream-200/80">
                      <CalendarRange className="h-3.5 w-3.5 text-amber-300" />
                      阶段路线图
                    </div>
                    {shownPlan.phases.map((p, idx) => (
                      <div key={idx} className="rounded-lg bg-white/6 px-2.5 py-1.5 text-[11px]">
                        <div className="flex items-center justify-between font-semibold text-cream-50">
                          <span>{p.phase}</span>
                          <span className="font-mono text-[10px] text-amber-200/90">{p.dayRange}</span>
                        </div>
                        <div className="mt-0.5 text-cream-200/70">{p.focus}</div>
                      </div>
                    ))}
                  </div>

                  {/* 今日拆解番茄任务 */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-cream-200/80">
                      <CheckSquare className="h-3.5 w-3.5 text-emerald-300" />
                      今日建议任务（共 {shownPlan.todayTasks.reduce((s, t) => s + t.pomodoros, 0)} 个番茄钟）
                    </div>
                    {shownPlan.todayTasks.map((t, i) => (
                      <div key={i} className="flex items-start justify-between gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px]">
                        <div className="min-w-0">
                          <div className="font-medium text-cream-50">{t.title}</div>
                          <div className="text-[10px] text-cream-200/60">💡 {t.tip}</div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-amber-300">🍅×{t.pomodoros}</span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg bg-amber-400/10 px-2.5 py-1.5 text-[11px] text-amber-100/90">
                    🌿 {shownPlan.coachTip}
                  </div>

                  <button
                    id="btn-import-ai-tasks"
                    onClick={() => {
                      importPlanTasks(shownPlan);
                      setTab('tasks');
                      playChime('complete', 'singing_bowl');
                      useRoomStore.getState().toast(`已将 ${shownPlan.todayTasks.length} 项 AI 计划任务导入今日待办清单 🎯`, '🎯');
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-400 py-2 font-bold text-night-900 transition hover:bg-emerald-300"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    一键导入今日任务清单
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
