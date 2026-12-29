'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Flame,
  Clock,
  Coffee,
  Plus,
  Trash2,
  BookOpen,
  Copy,
  Check,
  Users,
  Settings,
  BarChart3,
  Link2,
  Trophy,
  Gift,
  CalendarCheck2,
  LogOut,
  Database,
  Sparkles,
  Download,
  Upload,
  RefreshCw,
  Crown,
  Target,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { THEME_NAMES } from '@/constants/shopItems';
import {
  fetchStorageStatus,
  isCloudAuthEnabled,
  signOutAccount,
  syncAccountSnapshot,
  type StorageStatusInfo,
} from '@/lib/auth';
import { sendReaction } from '@/lib/useRoomRuntime';
import { dayKey, formatMinutes, genRoomCode } from '@/lib/utils';
import { playChime } from '@/lib/audioEngine';
import type { ThemeId } from '@/types';

const PIE_COLORS = ['#ffb35c', '#9cc5a1', '#8fb8de', '#f3a6a0', '#b9a3d6', '#ffd166'];
const BOOK_COLORS = ['#e0a458', '#d97757', '#7aa885', '#6e9bc5', '#b5838d', '#8d7b68'];
const REGIONS = ['', '🇨🇳', '🇯🇵', '🇰🇷', '🇸🇬', '🇺🇸', '🇬🇧', '🇨🇦', '🇦🇺', '🇩🇪'];

/** 统一弹窗：数据统计（Recharts）/ 小镇榜单 / 虚拟书架 / 签到成就 / 好友密码房 / 设置 */
export function StatsModal() {
  const panel = useRoomStore((s) => s.panel);
  const setPanel = useRoomStore((s) => s.setPanel);

  return (
    <AnimatePresence>
      {panel && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setPanel(null)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: 20, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[85vh] w-full max-w-[660px] overflow-y-auto rounded-2xl p-5 text-cream-50"
          >
            {/* 顶部导航切换 */}
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['quests', '签到成就', Trophy],
                    ['leaderboard', '小镇榜单', Crown],
                    ['stats', '专注统计', BarChart3],
                    ['bookshelf', '虚拟书架', BookOpen],
                    ['room', '好友密码房', Users],
                    ['settings', '设置', Settings],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    id={`tab-modal-${id}`}
                    onClick={() => setPanel(id)}
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                      panel === id ? 'bg-cream-100 text-night-900' : 'bg-white/8 text-cream-200 hover:bg-white/15'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <button onClick={() => setPanel(null)} className="rounded-lg p-1.5 text-cream-200/80 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>

            {panel === 'quests' && <QuestsTab />}
            {panel === 'leaderboard' && <LeaderboardTab />}
            {panel === 'stats' && <StatsTab />}
            {panel === 'bookshelf' && <BookshelfTab />}
            {panel === 'room' && <RoomTab close={() => setPanel(null)} />}
            {panel === 'settings' && <SettingsTab />}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StatsTab() {
  const sessions = useUserStore((s) => s.sessions);
  const totalBeans = useUserStore((s) => s.totalBeansEarned);
  const checkInDates = useUserStore((s) => s.checkInDates ?? []);
  const lastCheckInDate = useUserStore((s) => s.lastCheckInDate);
  const journalEntries = useUserStore((s) => s.journalEntries ?? {});
  const saveJournalEntry = useUserStore((s) => s.saveJournalEntry);

  const [range, setRange] = useState<'week' | 'month'>('week');
  const [heatSpan, setHeatSpan] = useState<'quarter' | 'year'>('year');
  const todayStr = dayKey(new Date());
  const [selectedDay, setSelectedDay] = useState(todayStr);
  const [journalMood, setJournalMood] = useState(journalEntries[todayStr]?.mood || '☕');
  const [journalText, setJournalText] = useState(journalEntries[todayStr]?.note || '');
  const heatmapScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = heatmapScrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [heatSpan, sessions.length, checkInDates.length, lastCheckInDate]);

  const selectHeatDay = (date: string) => {
    setSelectedDay(date);
    setJournalMood(journalEntries[date]?.mood || '☕');
    setJournalText(journalEntries[date]?.note || '');
  };

  const {
    todayMin,
    totalAllMin,
    totalCheckIns,
    streak,
    barData,
    pieData,
    heatmap,
    yearTotalMin,
    activeDaysCount,
  } = useMemo(() => {
    const now = new Date();
    const today = dayKey(now);
    const byDay = new Map<string, number>();
    const byTag = new Map<string, number>();
    const checkInSet = new Set<string>(checkInDates);
    if (lastCheckInDate) checkInSet.add(lastCheckInDate);

    let allMin = 0;
    sessions.forEach((s) => {
      const k = dayKey(new Date(s.completedAt));
      byDay.set(k, (byDay.get(k) ?? 0) + s.durationMinutes);
      byTag.set(s.statusTag, (byTag.get(s.statusTag) ?? 0) + s.durationMinutes);
      allMin += s.durationMinutes;
    });

    // 连续打卡天数（完成专注或每日签到均计入连续打卡！）
    const isDayActive = (k: string) => (byDay.get(k) ?? 0) > 0 || checkInSet.has(k);
    let st = 0;
    const cursor = new Date(now);
    if (!isDayActive(today)) cursor.setDate(cursor.getDate() - 1);
    while (isDayActive(dayKey(cursor))) {
      st++;
      cursor.setDate(cursor.getDate() - 1);
    }

    const days = range === 'week' ? 7 : 30;
    const bars: { label: string; minutes: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      bars.push({
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        minutes: byDay.get(dayKey(d)) ?? 0,
      });
    }

    const pie = Array.from(byTag.entries()).map(([name, value]) => ({ name, value }));

    // 91 天 / 全年 364 天（52周）GitHub 风格专注热力图
    const spanDays = heatSpan === 'year' ? 363 : 90;
    const heatmap: { date: string; minutes: number; checkedIn: boolean; hasJournal: boolean }[] = [];
    let yTotal = 0;
    let yActive = 0;
    for (let i = spanDays; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = dayKey(d);
      const mins = byDay.get(k) ?? 0;
      const checked = checkInSet.has(k);
      if (mins > 0 || checked) {
        yTotal += mins;
        yActive++;
      }
      heatmap.push({ date: k, minutes: mins, checkedIn: checked, hasJournal: !!journalEntries[k]?.note });
    }
    return {
      todayMin: byDay.get(today) ?? 0,
      totalAllMin: allMin,
      totalCheckIns: checkInSet.size,
      streak: st,
      barData: bars,
      pieData: pie,
      heatmap,
      yearTotalMin: yTotal,
      activeDaysCount: yActive,
    };
  }, [sessions, range, heatSpan, journalEntries, checkInDates, lastCheckInDate]);

  const selectedDayInfo = heatmap.find((c) => c.date === selectedDay);
  const selectedDayMin = selectedDayInfo?.minutes ?? 0;
  const recentJournals = Object.entries(journalEntries)
    .filter(([, v]) => v.note)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 4);

  return (
    <div className="space-y-4">
      {/* 一键生成 3:4 专注周报/月报海报入口 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/25 bg-gradient-to-r from-amber-400/15 via-orange-400/10 to-white/5 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <Sparkles className="h-4 w-4 text-amber-300" />
          <div>
            <div className="font-bold text-amber-100">专注周报 / 月报可视化复盘海报</div>
            <div className="text-[11px] text-cream-200/75">暖木胶片 · 星河蓝调 · 宋韵宣纸 3 款 3:4 高清画风</div>
          </div>
        </div>
        <button
          id="btn-open-weekly-report"
          onClick={() => {
            useRoomStore.getState().setPanel(null);
            useRoomStore.getState().setWeeklyReportOpen(true);
          }}
          className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-night-900 shadow-sm transition hover:bg-amber-300 active:scale-95"
        >
          🖼️ 生成复盘海报
        </button>
      </div>

      {/* 6 项累计总览数据卡（含今日/累计时长、连续打卡、累计签到、完成轮次、累计咖啡豆） */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <StatCard icon={<Clock className="h-4 w-4 text-amber-300" />} label="今日专注" value={formatMinutes(todayMin)} />
        <StatCard icon={<BarChart3 className="h-4 w-4 text-sky-300" />} label="累计总专注" value={formatMinutes(totalAllMin)} />
        <StatCard icon={<Flame className="h-4 w-4 text-orange-300" />} label="连续打卡" value={`${streak} 天`} />
        <StatCard icon={<CalendarCheck2 className="h-4 w-4 text-emerald-300" />} label="累计签到" value={`${totalCheckIns} 天`} />
        <StatCard icon={<Trophy className="h-4 w-4 text-violet-300" />} label="专注轮次" value={`${sessions.length} 轮`} />
        <StatCard icon={<Coffee className="h-4 w-4 text-amber-200" />} label="累计咖啡豆" value={`${totalBeans}`} />
      </div>

      {/* 年度 365 天 / 近 90 天 GitHub 风格专注热力图（签到与专注均会点亮热力格，点击任意日期可写手账） */}
      <div className="rounded-xl bg-black/25 p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-cream-100">
              {heatSpan === 'year' ? '年度 365 天专注热力图' : '近 90 天专注热力图'}
            </span>
            <span className="text-[10px] text-amber-200/80">
              活跃 {activeDaysCount} 天 · 累计 {formatMinutes(yearTotalMin)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {(
                [
                  ['quarter', '90天'],
                  ['year', '全年'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setHeatSpan(id)}
                  className={`rounded-md px-2 py-0.5 text-[10px] transition ${
                    heatSpan === id ? 'bg-amber-400/25 text-amber-200' : 'text-cream-200/65 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-1 text-[10px] text-cream-200/60 sm:flex">
              <span>少</span>
              <span className="h-2.5 w-2.5 rounded-sm bg-white/10" />
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/55" title="已签到" />
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-300/45" />
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
              <span>多</span>
            </div>
          </div>
        </div>
        <div ref={heatmapScrollRef} className="grid grid-flow-col grid-rows-7 gap-[3px] overflow-x-auto pb-1.5">
          {heatmap.map((cell) => {
            const cls =
              cell.minutes >= 90
                ? 'bg-amber-400'
                : cell.minutes >= 45
                  ? 'bg-amber-400/70'
                  : cell.minutes > 0
                    ? 'bg-amber-300/45'
                    : cell.checkedIn
                      ? 'bg-emerald-400/55'
                      : 'bg-white/10';
            const isSel = cell.date === selectedDay;
            return (
              <button
                key={cell.date}
                onClick={() => selectHeatDay(cell.date)}
                title={`${cell.date}：专注 ${cell.minutes} 分钟${cell.checkedIn ? ' · 已签到' : ''}${cell.hasJournal ? ' · 已写手账' : ''}`}
                className={`relative h-[10px] w-[10px] rounded-[2px] hover:brightness-125 ${cls} ${
                  isSel ? 'ring-1 ring-white' : ''
                }`}
              >
                {cell.hasJournal && <span className="absolute right-0 top-0 h-1 w-1 rounded-full bg-emerald-300" />}
              </button>
            );
          })}
        </div>

        {/* 每日专注手账（Focus Journal） */}
        <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-amber-100">
              📔 专注手账 · {selectedDay}（当日专注 {selectedDayMin} 分钟）
            </span>
            <div className="flex items-center gap-1">
              {['☕', '✨', '🔥', '🌿', '🌧️', '🎯'].map((m) => (
                <button
                  key={m}
                  onClick={() => setJournalMood(m)}
                  className={`rounded-md px-1.5 py-0.5 text-xs transition ${
                    journalMood === m ? 'bg-amber-400/30 ring-1 ring-amber-300/60' : 'hover:bg-white/10'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              maxLength={140}
              value={journalText}
              onChange={(e) => setJournalText(e.target.value)}
              placeholder="记录今天学到了什么、完成了哪件事，或给明天留一句温柔的话..."
              className="flex-1 rounded-xl bg-black/30 px-3 py-1.5 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none ring-1 ring-white/10 focus:ring-amber-300/60"
            />
            <button
              onClick={() => {
                saveJournalEntry(selectedDay, journalMood, journalText);
                playChime('pop');
                useRoomStore.getState().toast(`已保存 ${selectedDay} 的专注手账 📔`, '📔');
              }}
              className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-night-900 hover:bg-amber-300"
            >
              保存手账
            </button>
          </div>
          {recentJournals.length > 0 && (
            <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
              {recentJournals.map(([dt, entry]) => (
                <button
                  key={dt}
                  onClick={() => selectHeatDay(dt)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[11px] text-cream-200/80 hover:bg-white/8"
                >
                  <span className="shrink-0 font-mono text-[10px] text-amber-200/80">{dt}</span>
                  <span>{entry.mood}</span>
                  <span className="truncate">{entry.note}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 周/月柱状图 */}
      <div className="rounded-xl bg-black/25 p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-cream-100">专注时长趋势（分钟）</span>
          <div className="flex gap-1">
            {(['week', 'month'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded-lg px-2 py-0.5 ${range === r ? 'bg-amber-400/25 text-amber-200' : 'text-cream-200/70 hover:bg-white/10'}`}
              >
                {r === 'week' ? '近 7 天' : '近 30 天'}
              </button>
            ))}
          </div>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <XAxis dataKey="label" stroke="#b8a898" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#b8a898" fontSize={11} tickLine={false} axisLine={false} width={30} />
              <Tooltip
                contentStyle={{ backgroundColor: '#161d33', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, fontSize: 12 }}
              />
              <Bar dataKey="minutes" name="分钟" fill="#ffb35c" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 按状态标签分布饼图 */}
      <div className="rounded-xl bg-black/25 p-3.5">
        <div className="mb-2 text-xs font-semibold text-cream-100">按专注标签分布</div>
        {pieData.length === 0 ? (
          <p className="py-6 text-center text-xs text-cream-200/60">完成第一轮专注后，这里会展示你的专注标签分布～</p>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-40 w-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={36} outerRadius={64} paddingAngle={3}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#161d33', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-1 flex-wrap gap-2 text-xs">
              {pieData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span>{d.name}</span>
                  <span className="font-mono text-cream-200/80">{d.value}m</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 近期专注记录明细 */}
      <div className="rounded-xl bg-black/25 p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-cream-100">近期专注记录明细</span>
          <span className="text-[11px] text-cream-200/60">共 {sessions.length} 条记录</span>
        </div>
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 py-4 text-center text-xs text-cream-200/65">
            <span>还没有已结算的专注记录（点击「开始」完成 1 轮番茄钟或签到即可实时累计数据）</span>
            <button
              onClick={() => {
                const room = useRoomStore.getState();
                room.setPanel(null);
                if (room.mySeat === null) room.sitAt(4);
                const t = useTimerStore.getState();
                t.setDemo(true);
                t.start();
                room.toast('已开启 5 秒演示专注，倒计时结束即可看到小票与累计数据更新 ✨', '⏱️');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-night-900 hover:bg-amber-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              立即 5 秒试跑一轮，生成首条专注数据
            </button>
          </div>
        ) : (
          <div className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5 text-xs">
            {[...sessions]
              .reverse()
              .slice(0, 12)
              .map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                        {s.statusTag}
                      </span>
                      <span className="truncate font-medium text-cream-50">
                        {s.taskNote || THEME_NAMES[s.roomTheme as ThemeId] || s.roomTheme}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-cream-200/55">
                      {new Date(s.completedAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {' · '}
                      {THEME_NAMES[s.roomTheme as ThemeId] ?? s.roomTheme}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <div className="font-bold text-cream-50">{s.durationMinutes} 分钟</div>
                    <div className="text-[10px] text-amber-300">+{s.beansEarned} 豆</div>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/25 p-3">
      <div className="flex items-center gap-1.5 text-[11px] text-cream-200/75">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 font-mono text-lg font-bold text-cream-50">{value}</div>
    </div>
  );
}

function BookshelfTab() {
  const books = useUserStore((s) => s.books);
  const addBook = useUserStore((s) => s.addBook);
  const updateBook = useUserStore((s) => s.updateBook);
  const removeBook = useUserStore((s) => s.removeBook);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState(200);
  const [coverColor, setCoverColor] = useState(BOOK_COLORS[0]);

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addBook({ title: title.trim(), author: author.trim() || undefined, totalPages: Math.max(1, totalPages), coverColor });
    setTitle('');
    setAuthor('');
  };

  const reading = books.filter((b) => b.status === 'reading');
  const finished = books.filter((b) => b.status === 'finished');

  return (
    <div className="space-y-4">
      <form onSubmit={onAdd} className="space-y-2.5 rounded-xl bg-black/25 p-3.5 text-xs">
        <div className="font-semibold text-cream-100">添加新书到虚拟书架</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="书名（必填）"
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
          />
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="作者（可选）"
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
          />
          <input
            type="number"
            min={1}
            max={5000}
            value={totalPages}
            onChange={(e) => setTotalPages(Number(e.target.value) || 200)}
            placeholder="总页数"
            className="rounded-lg bg-white/10 px-2.5 py-1.5 font-mono text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-cream-200/70">封面色：</span>
            {BOOK_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setCoverColor(c)}
                style={{ backgroundColor: c }}
                className={`h-5 w-5 rounded-full border ${coverColor === c ? 'scale-110 border-white ring-2 ring-amber-300' : 'border-white/30'}`}
              />
            ))}
          </div>
          <button
            type="submit"
            className="flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-night-900 hover:bg-amber-300"
          >
            <Plus className="h-3.5 w-3.5" />
            添加
          </button>
        </div>
      </form>

      <BookSection
        title={`在读 (${reading.length})`}
        books={reading}
        onProgress={(id, p, total) => updateBook(id, { currentPage: p, status: p >= total ? 'finished' : 'reading' })}
        onRemove={removeBook}
      />
      {finished.length > 0 && (
        <BookSection
          title={`已读完 (${finished.length})`}
          books={finished}
          onProgress={(id, p, total) => updateBook(id, { currentPage: p, status: p >= total ? 'finished' : 'reading' })}
          onRemove={removeBook}
        />
      )}
    </div>
  );
}

function BookSection({
  title,
  books,
  onProgress,
  onRemove,
}: {
  title: string;
  books: ReturnType<typeof useUserStore.getState>['books'];
  onProgress: (id: string, page: number, total: number) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-cream-200/80">{title}</div>
      {books.length === 0 ? (
        <p className="rounded-xl bg-white/5 py-4 text-center text-xs text-cream-200/50">暂无书籍</p>
      ) : (
        books.map((b) => {
          const pct = Math.min(100, Math.round((b.currentPage / Math.max(1, b.totalPages)) * 100));
          return (
            <div key={b.id} className="flex items-center gap-3 rounded-xl bg-black/25 p-3">
              <div className="h-12 w-9 shrink-0 rounded-md shadow-inner" style={{ backgroundColor: b.coverColor }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-sm font-bold text-cream-50">
                    {b.title}
                    {b.author ? <span className="ml-1.5 text-xs font-normal text-cream-200/60">{b.author}</span> : null}
                  </div>
                  <button onClick={() => onRemove(b.id)} className="text-cream-200/40 hover:text-rose-300">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-cream-200/75">
                  <span>
                    已投入 {formatMinutes(b.totalFocusMinutes)} · {pct}%
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={b.totalPages}
                      value={b.currentPage}
                      onChange={(e) => onProgress(b.id, Math.max(0, Math.min(b.totalPages, Number(e.target.value) || 0)), b.totalPages)}
                      className="w-14 rounded bg-white/10 px-1.5 py-0.5 text-right font-mono text-cream-50 outline-none"
                    />
                    <span>/ {b.totalPages} 页</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

function RoomTab({ close }: { close: () => void }) {
  const router = useRouter();
  const roomId = useRoomStore((s) => s.roomId);
  const theme = useRoomStore((s) => s.theme);
  const connection = useRoomStore((s) => s.connection);
  const remote = useRoomStore((s) => s.remote);
  const bots = useRoomStore((s) => s.bots);
  const remoteCount = Object.keys(remote).length;
  const nickname = useUserStore((s) => s.nickname);
  const statusTag = useUserStore((s) => s.statusTag);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}${roomId === 'public' ? '/' : `/room/${roomId}`}` : '';
  const sceneName = THEME_NAMES[theme] || '江南烟雨茶舍';

  const copy = () => {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    playChime('pop');
    setTimeout(() => setCopied(false), 1800);
  };

  const copyRichInvite = () => {
    if (!shareUrl) return;
    const roomLabel = roomId === 'public' ? '公共自习大厅' : `私密自习房 #${roomId}`;
    const msg = `🏮 ${nickname || '你的好友'} 邀请你一起在 FocusTown 3D 沉浸自习！\n📍 房间：${roomLabel}（当前窗景：${sceneName}）\n🎯 我正在「${statusTag || '专注中'}」，来坐我旁边点亮同频彩色连线吧（享 1.5x 咖啡豆加成）✨\n👉 点击直接落座：${shareUrl}`;
    void navigator.clipboard.writeText(msg);
    setCopiedCard(true);
    playChime('pop');
    useRoomStore.getState().toast('精美微信/QQ 同频邀请函已复制，快发给学习搭子吧 💌', '💌');
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const launchCoFocus = () => {
    const room = useRoomStore.getState();
    const timer = useTimerStore.getState();
    if (room.mySeat === null) room.sitAt(4);
    if (timer.phase === 'idle') {
      timer.setMode('pomodoro');
      timer.setDurations(25, 5);
      timer.start();
    } else if (timer.paused) {
      timer.resume();
    }
    const target = Object.values(remote)[0] ?? bots[0];
    if (target) sendReaction(target.userId, 'team');
    playChime('start');
    room.toast('已发起全房 25 分钟同频番茄钟！彩虹连线已点亮 🌈', '🚀');
    close();
  };

  const createPrivate = () => {
    const c = genRoomCode();
    close();
    router.push(`/room/${c}`);
  };

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    close();
    router.push(`/room/${cleaned}`);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 可视化房间同频邀请卡 */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-400/15 via-slate-900/50 to-emerald-400/10 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-200/80">
              FOCUSTOWN 3D · CO-FOCUS PASS
            </div>
            <div className="mt-1 text-base font-extrabold text-cream-50">
              {roomId === 'public' ? '公共治愈自习大厅' : `私密密码房 #${roomId}`}
            </div>
            <div className="mt-0.5 text-[11px] text-cream-200/80">
              窗景：{sceneName} · 发起人：{nickname || '小镇旅人'}（{statusTag || '专注中'}）
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-emerald-400/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-300/35">
            {remoteCount + 1} 真人在线
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl bg-black/30 px-3 py-2 text-[11px] text-cream-200/80">
          <span>实时联机状态</span>
          <span>
            {connection === 'supabase'
              ? '🟢 Supabase Realtime 全局跨设备联机'
              : connection === 'server'
                ? `🟢 服务器实时联网（${remoteCount + 1} 位真人同房）`
                : '🟡 本地多标签页联机 + 虚拟搭子'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            id="btn-copy-rich-invite"
            onClick={copyRichInvite}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 font-bold text-night-900 transition hover:bg-amber-300 active:scale-[0.98]"
          >
            {copiedCard ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            {copiedCard ? '已复制微信邀请函 ✓' : '💌 复制精美微信邀请函'}
          </button>
          <button
            id="btn-room-cofocus-start"
            onClick={launchCoFocus}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400/25 py-2 font-bold text-emerald-100 ring-1 ring-emerald-300/40 transition hover:bg-emerald-400/35"
          >
            🚀 发起 25 分钟全房同频
          </button>
        </div>

        <div className="mt-2 flex gap-2">
          <button
            onClick={copy}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-1.5 font-semibold text-cream-100 hover:bg-white/15"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制直达链接' : '仅复制房间链接'}
          </button>
          {roomId !== 'public' && (
            <button
              onClick={() => {
                close();
                router.push('/');
              }}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-cream-200 hover:bg-white/15"
            >
              返回公共房
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-black/25 p-3.5 ring-1 ring-white/10">
        <div className="flex items-center gap-1.5 font-semibold text-amber-100">
          <Link2 className="h-4 w-4" />
          创建好友密码房（同频 3D 彩色连线 + 1.5x 咖啡豆）
        </div>
        <p className="mt-1 text-cream-200/80">生成 6 位专属房间码，好友打开邀请函链接即可落座同频，角色之间会自动点亮彩色弧形连线。</p>
        <button
          onClick={createPrivate}
          className="mt-3 w-full rounded-xl bg-white/12 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
        >
          ✨ 创建全新 6 位好友密码房
        </button>
      </div>

      <form onSubmit={join} className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 8))}
          placeholder="输入 6 位房间码加入，如 A3K9M2"
          className="flex-1 rounded-xl bg-white/10 px-3 py-2 font-mono text-sm uppercase text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
        />
        <button type="submit" className="rounded-xl bg-cream-100 px-4 py-2 font-bold text-night-900 hover:bg-white">
          加入
        </button>
      </form>
    </div>
  );
}

function SettingsTab() {
  const nickname = useUserStore((s) => s.nickname);
  const setNickname = useUserStore((s) => s.setNickname);
  const region = useUserStore((s) => s.region);
  const setRegion = useUserStore((s) => s.setRegion);
  const settings = useUserStore((s) => s.settings);
  const updateSettings = useUserStore((s) => s.updateSettings);
  const accountEmail = useUserStore((s) => s.accountEmail);
  const authMode = useUserStore((s) => s.authMode);
  const lastSyncedAt = useUserStore((s) => s.lastSyncedAt);
  const storageBackend = useUserStore((s) => s.storageBackend);

  const [storageInfo, setStorageInfo] = useState<StorageStatusInfo | null>(null);
  const [syncing, setSyncing] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void fetchStorageStatus().then((info) => {
      setStorageInfo(info);
      useUserStore.getState().setSyncMeta({ storageBackend: info.backend });
    });
  }, []);

  const effectiveBackend = storageInfo?.backend ?? storageBackend ?? (isCloudAuthEnabled() ? 'supabase_postgres' : 'server_file');
  const isGcpFirestore = effectiveBackend === 'gcp_firestore';
  const isSupabaseCloud = effectiveBackend === 'supabase_postgres';
  const isCloudPermanent = isGcpFirestore || isSupabaseCloud;
  const lastSyncLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  const onManualSync = async () => {
    const u = useUserStore.getState();
    if (!u.accountEmail) {
      useRoomStore.getState().setPanel(null);
      useRoomStore.getState().setAuthOpen(true);
      useRoomStore.getState().toast('请先使用微信或邮箱登录，即可同步到云端档案 💚', '💚');
      return;
    }
    setSyncing(true);
    const td = useTodoStore.getState();
    const res = await syncAccountSnapshot(u.accountEmail, u.userId, {
      nickname: u.nickname,
      region: u.region,
      statusTag: u.statusTag,
      avatar: u.avatar,
      beans: u.beans,
      totalBeansEarned: u.totalBeansEarned,
      unlocked: u.unlocked,
      sessions: u.sessions,
      books: u.books,
      preferredTheme: u.preferredTheme,
      petBond: u.petBond,
      petName: u.petName,
      checkInDates: u.checkInDates,
      lastCheckInDate: u.lastCheckInDate,
      claimedQuests: u.claimedQuests,
      visitedThemes: u.visitedThemes,
      journalEntries: u.journalEntries,
      todos: td.items,
      activePlan: td.activePlan,
    });
    setSyncing(false);
    if (res.ok) {
      u.setSyncMeta({
        lastSyncedAt: res.updatedAt ?? new Date().toISOString(),
        storageBackend: res.persistedTo ?? effectiveBackend,
      });
      useRoomStore
        .getState()
        .toast(
          res.persistedTo === 'gcp_firestore'
            ? '已同步至 GCP Cloud Firestore 永久云数据库 ✓'
            : res.persistedTo === 'supabase_postgres'
              ? '已同步至 Supabase 云端 PostgreSQL 数据库 ✓'
              : '已同步至服务端持久化存储 ✓',
          '☁️',
        );
    }
  };

  const onExportBackup = () => {
    const u = useUserStore.getState();
    const td = useTodoStore.getState();
    const payload = {
      app: 'FocusTown 3D',
      version: 18,
      exportedAt: new Date().toISOString(),
      accountKey: u.accountEmail,
      authMode: u.authMode,
      snapshot: {
        nickname: u.nickname,
        region: u.region,
        statusTag: u.statusTag,
        avatar: u.avatar,
        beans: u.beans,
        totalBeansEarned: u.totalBeansEarned,
        unlocked: u.unlocked,
        sessions: u.sessions,
        books: u.books,
        preferredTheme: u.preferredTheme,
        petBond: u.petBond,
        petName: u.petName,
        checkInDates: u.checkInDates,
        lastCheckInDate: u.lastCheckInDate,
        claimedQuests: u.claimedQuests,
        visitedThemes: u.visitedThemes,
        journalEntries: u.journalEntries,
        todos: td.items,
        activePlan: td.activePlan,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focustown-backup-${dayKey(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    useRoomStore.getState().toast('已导出完整个人数据备份（JSON）💾', '💾');
  };

  const onImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { snapshot?: Record<string, unknown> };
      const snap = parsed.snapshot;
      if (!snap || typeof snap !== 'object') {
        useRoomStore.getState().toast('备份文件格式不正确，请选择 FocusTown 导出的 JSON 文件', '⚠️');
        return;
      }
      const u = useUserStore.getState();
      u.hydrateAccount({
        userId: u.userId,
        accountEmail: u.accountEmail || 'backup@focustown.local',
        authMode: u.authMode === 'guest' ? 'local' : u.authMode,
        authCreatedAt: u.authCreatedAt || new Date().toISOString(),
        snapshot: snap as Parameters<typeof u.hydrateAccount>[0]['snapshot'],
      });
      if (Array.isArray(snap.todos) || snap.activePlan !== undefined) {
        useTodoStore
          .getState()
          .hydrateTodos(
            snap.todos as Parameters<ReturnType<typeof useTodoStore.getState>['hydrateTodos']>[0],
            snap.activePlan as Parameters<ReturnType<typeof useTodoStore.getState>['hydrateTodos']>[1],
          );
      }
      playChime('complete');
      useRoomStore.getState().toast('已从备份完整恢复专注记录、签到热力图、AI 计划与咖啡豆 ✨', '✨');
    } catch {
      useRoomStore.getState().toast('读取备份文件失败，请确认是有效的 JSON 文件', '⚠️');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 gap-3 rounded-xl bg-black/25 p-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-cream-200/75">我的昵称</label>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            className="w-full rounded-lg bg-white/10 px-3 py-1.5 text-sm text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
          />
        </div>
        <div>
          <label className="mb-1 block text-cream-200/75">地区标识（可选）</label>
          <div className="flex flex-wrap gap-1">
            {REGIONS.map((r) => (
              <button
                key={r || 'none'}
                onClick={() => setRegion(r)}
                className={`rounded-lg px-2 py-1 text-sm ${
                  region === r ? 'bg-amber-400/30 ring-1 ring-amber-300' : 'bg-white/8 hover:bg-white/15'
                }`}
              >
                {r || '无'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl bg-black/25 p-3.5">
        {/* 4 套 HUD 毛玻璃主题皮肤 */}
        <div className="border-b border-white/10 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-cream-50">界面毛玻璃皮肤（HUD Theme）</div>
              <div className="text-[11px] text-cream-200/65">4 款高定毛玻璃配色，随心搭配国风、雪景或樱花场景</div>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {(
              [
                ['warm_gold', '暗夜黑金', '#d99b43', '#161b2e'],
                ['celadon', '宋瓷青绿', '#6ecfb0', '#102826'],
                ['frost_blue', '雪夜冰蓝', '#7cc4ff', '#11203a'],
                ['rose_dusk', '暮光绯樱', '#f5a8c4', '#2a1626'],
              ] as const
            ).map(([id, label, dot, bg]) => {
              const active = (settings.hudSkin ?? 'warm_gold') === id;
              return (
                <button
                  key={id}
                  id={`btn-hud-skin-${id}`}
                  onClick={() => {
                    updateSettings({ hudSkin: id });
                    useRoomStore.getState().toast(`界面皮肤已切换为「${label}」🎨`, '🎨');
                  }}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/60'
                      : 'bg-white/8 text-cream-200/80 hover:bg-white/15'
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                    style={{ background: `linear-gradient(135deg, ${dot}, ${bg})` }}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <div className="font-semibold text-cream-50">3D 画质性能档位</div>
            <div className="text-[11px] text-cream-200/65">电影极致开启壁炉/霓虹辉光与高精柔影；轻薄本可选「省电流畅」</div>
          </div>
          <div className="flex gap-1">
            {(
              [
                ['low', '省电流畅'],
                ['medium', '均衡高清'],
                ['cinema', '电影极致'],
              ] as const
            ).map(([q, label]) => (
              <button
                key={q}
                id={`btn-quality-${q}`}
                onClick={() => {
                  updateSettings({ quality: q });
                  useRoomStore.getState().toast(`3D 画质已切换为「${label}」⚡`, '⚡');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  (settings.quality ?? 'cinema') === q ? 'bg-amber-400 text-night-900' : 'bg-white/10 text-cream-200 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <ToggleRow
          label="显示角色头顶铭牌"
          desc="关闭后可获得更纯粹的 3D 微缩箱庭画面"
          value={settings.showNameTags}
          onChange={(v) => updateSettings({ showNameTags: v })}
        />
        <ToggleRow
          label="铭牌显示剩余倒计时"
          desc="专注时在头顶展示实时倒计时"
          value={settings.showTimerOnTag}
          onChange={(v) => updateSettings({ showTimerOnTag: v })}
        />
        <ToggleRow
          label="静音纸条勿扰模式"
          desc="开启后屏蔽同桌递来的静音小纸条浮窗，保持绝对零打扰"
          value={!!settings.dndNotes}
          onChange={(v) => updateSettings({ dndNotes: v })}
        />
        <ToggleRow
          label="冷启动虚拟陪伴搭子（Ambient Bots）"
          desc="在线真人不足 5 人时自动补充带番茄钟周期的温暖搭子"
          value={settings.ambientBots}
          onChange={(v) => updateSettings({ ambientBots: v })}
        />
        <ToggleRow
          label="温和严格专注模式"
          desc="专注期间切出标签页超过 15 秒时给予温和提醒并记录分心次数（不清零时长）"
          value={settings.strictMode}
          onChange={(v) => updateSettings({ strictMode: v })}
        />
      </div>

      {/* 微信登录、GCP Cloud Firestore 持久化状态与数据备份管理 */}
      <div className="space-y-2.5 rounded-xl bg-black/25 p-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-cream-100">
            <Database className="h-4 w-4 text-amber-300" />
            <span>微信登录与 GCP 数据持久化</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#07C160]/20 px-2 py-0.5 text-[10px] font-semibold text-[#5ef09b]">
              {storageInfo?.wechatWebConfigured ? '💚 微信官方 OAuth 已接通' : '💚 微信三端持久化已就绪'}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                isCloudPermanent ? 'bg-emerald-400/20 text-emerald-200' : 'bg-amber-400/20 text-amber-200'
              }`}
            >
              {isGcpFirestore
                ? '🔥 GCP Cloud Firestore 永久库'
                : isSupabaseCloud
                  ? '☁️ Supabase PostgreSQL 永久库'
                  : '🖥️ 服务端实时持久化库'}
            </span>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-cream-200/75">
          {isGcpFirestore
            ? `已自动免密直连 GCP Cloud Firestore（项目 ${storageInfo?.gcpProjectId ?? '当前 GCP 项目'} · 集合 focustown_accounts）：微信扫码、小程序与邮箱账号的全部咖啡豆、专注记录、签到热力图、每日手账与 AI 学习计划均已实时永久落库。`
            : storageInfo?.gcpFirestoreHint
              ? storageInfo.gcpFirestoreHint
              : isSupabaseCloud
                ? '已连接 Supabase PostgreSQL 云端数据库：微信扫码、小程序与邮箱账号的全量数据均已实时永久落库。'
                : '已内置 GCP Cloud Firestore 零配置免密直连引擎：部署至 GCP Cloud Run 并在控制台创建 Firestore（Native 模式）数据库后即自动切入同机房永久存储；当前本地环境自动使用服务端持久化库。'}
        </p>

        {accountEmail && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[11px]">
            <span className="text-cream-100">
              当前账号：
              <strong className="ml-1 text-amber-200">
                {authMode === 'wechat' ? `💚 微信用户（${nickname}）` : accountEmail}
              </strong>
            </span>
            <span className="font-mono text-[10px] text-emerald-300">
              {lastSyncLabel ? `已同步 ${lastSyncLabel} ✓` : '自动同步已开启 ✓'}
            </span>
          </div>
        )}

        {/* 手动立即同步 + JSON 备份导出/导入 */}
        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
          <button
            id="btn-manual-sync"
            disabled={syncing}
            onClick={() => void onManualSync()}
            className="flex items-center justify-center gap-1 rounded-xl bg-emerald-400/15 py-2 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-400/25 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? '同步中...' : '立即同步'}
          </button>
          <button
            id="btn-export-backup"
            onClick={onExportBackup}
            className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-2 text-[11px] font-semibold text-cream-100 transition hover:bg-white/18"
          >
            <Download className="h-3.5 w-3.5 text-amber-300" />
            导出备份
          </button>
          <button
            id="btn-import-backup"
            onClick={() => importInputRef.current?.click()}
            className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-2 text-[11px] font-semibold text-cream-100 transition hover:bg-white/18"
          >
            <Upload className="h-3.5 w-3.5 text-sky-300" />
            导入恢复
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void onImportBackup(file);
              e.target.value = '';
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            onClick={() => {
              useRoomStore.getState().setPanel(null);
              useRoomStore.getState().setAuthOpen(true);
            }}
            className="flex-1 rounded-xl bg-[#07C160]/20 py-2 text-xs font-semibold text-[#75f5aa] transition hover:bg-[#07C160]/30"
          >
            微信登录 / 账号中心
          </button>
          <button
            id="btn-settings-logout"
            onClick={async () => {
              await signOutAccount();
              useRoomStore.getState().setPanel(null);
              useRoomStore.getState().sitAt(null);
              useUserStore.getState().logoutToGuest();
              useTodoStore.getState().resetTodos();
              useRoomStore.getState().setAuthOpen(true);
              useRoomStore.getState().toast('已安全退出当前账号，可切换其他账号或微信重新登录 👋', '👋');
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-500/20 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/35"
          >
            <LogOut className="h-3.5 w-3.5" />
            退出登录 / 切换账号
          </button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div>
        <div className="font-semibold text-cream-50">{label}</div>
        <div className="text-[11px] text-cream-200/65">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${value ? 'bg-amber-400' : 'bg-white/15'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${value ? 'left-[22px]' : 'left-0.5'}`}
        />
      </button>
    </div>
  );
}

function QuestsTab() {
  const user = useUserStore();
  const today = dayKey(new Date());
  const checkedIn = user.lastCheckInDate === today;
  const totalMinutes = user.sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const visitedCount = (user.visitedThemes ?? ['rainy_cafe']).length;
  const claimed = user.claimedQuests ?? [];

  const quests = [
    {
      id: 'first_focus',
      title: '初入小镇',
      desc: '完成任意 1 次专注并生成小票',
      done: user.sessions.length >= 1,
      reward: 40,
      emoji: '🌱',
    },
    {
      id: 'explore_8_themes',
      title: '环球箱庭旅人',
      desc: `打卡体验全部 8 套 3D 治愈场景（${visitedCount}/8）`,
      done: visitedCount >= 8,
      reward: 150,
      emoji: '🗺️',
    },
    {
      id: 'focus_60m',
      title: '心流一小时',
      desc: `累计专注达到 60 分钟（${totalMinutes}/60）`,
      done: totalMinutes >= 60,
      reward: 100,
      emoji: '🔥',
    },
    {
      id: 'wardrobe_collector',
      title: '穿搭小达人',
      desc: `衣橱已解锁物品达到 10 件（${user.unlocked.length}/10）`,
      done: user.unlocked.length >= 10,
      reward: 90,
      emoji: '🎩',
    },
    {
      id: 'book_lover',
      title: '书香相伴',
      desc: `书架上拥有至少 2 本书（${user.books.length}/2）`,
      done: user.books.length >= 2,
      reward: 60,
      emoji: '📖',
    },
  ];

  const onCheckIn = () => {
    if (user.claimDailyCheckIn(today)) {
      playChime('complete');
      useRoomStore.getState().toast('每日签到成功！获得 +50 咖啡豆 ☕', '🎁');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 每日签到 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-amber-400/15 p-4 ring-1 ring-amber-300/35">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/25 text-amber-200">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-amber-100">每日自习签到</div>
            <div className="text-[11px] text-cream-200/80">每天来小镇坐坐，领取 50 咖啡豆换新装扮</div>
          </div>
        </div>
        <button
          disabled={checkedIn}
          onClick={onCheckIn}
          className={`shrink-0 rounded-xl px-4 py-2 font-bold transition ${
            checkedIn
              ? 'bg-white/10 text-emerald-300'
              : 'bg-amber-400 text-night-900 hover:bg-amber-300 active:scale-95'
          }`}
        >
          {checkedIn ? '今日已签 ✓' : '签到 +50 豆'}
        </button>
      </div>

      {/* 成就列表 */}
      <div className="space-y-2">
        <div className="font-semibold text-cream-200/80">专注里程碑</div>
        {quests.map((q) => {
          const isClaimed = claimed.includes(q.id);
          return (
            <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-black/25 p-3">
              <div className="flex items-center gap-3">
                <span className="text-xl">{q.emoji}</span>
                <div>
                  <div className="font-bold text-cream-50">{q.title}</div>
                  <div className="text-[11px] text-cream-200/70">{q.desc}</div>
                </div>
              </div>
              {isClaimed ? (
                <span className="shrink-0 rounded-lg bg-emerald-400/15 px-2.5 py-1 font-semibold text-emerald-300">已领取</span>
              ) : q.done ? (
                <button
                  onClick={() => {
                    if (user.claimQuest(q.id, q.reward)) {
                      playChime('complete');
                      useRoomStore.getState().toast(`达成「${q.title}」获得 +${q.reward} 咖啡豆！`, '🏆');
                    }
                  }}
                  className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-night-900 hover:bg-amber-300"
                >
                  领取 +{q.reward} 豆
                </button>
              ) : (
                <span className="shrink-0 rounded-lg bg-white/8 px-2.5 py-1 font-mono text-cream-200/60">+{q.reward} 豆</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface LeaderEntry {
  id: string;
  nickname: string;
  region: string;
  statusTag: string;
  minutes: number;
  isSelf?: boolean;
  isRealPeer?: boolean;
  inRoom?: boolean;
}

const DAILY_REGULARS: Omit<LeaderEntry, 'minutes'>[] = [
  { id: 'reg-1', nickname: '林知夏', region: '🇨🇳', statusTag: '考研冲刺' },
  { id: 'reg-2', nickname: 'Haruki', region: '🇯🇵', statusTag: '写论文' },
  { id: 'reg-3', nickname: '云端架构师', region: '🇸🇬', statusTag: '写代码' },
  { id: 'reg-4', nickname: '清茶听雪', region: '🇨🇳', statusTag: '深读好书' },
  { id: 'reg-5', nickname: 'Mina·NYC', region: '🇺🇸', statusTag: '雅思托福' },
  { id: 'reg-6', nickname: '星河漫步', region: '🇬🇧', statusTag: 'CPA备考' },
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** 今日小镇专注榜单（整合真人同房自习伙伴 + 你的今日目标进度 + 1键请喝咖啡鼓励） */
function LeaderboardTab() {
  const user = useUserStore();
  const timer = useTimerStore();
  const remote = useRoomStore((s) => s.remote);
  const bots = useRoomStore((s) => s.bots);
  const dailyGoalMinutes = user.dailyGoalMinutes ?? 120;
  const [cheeredIds, setCheeredIds] = useState<Record<string, boolean>>({});

  const todayStr = dayKey(new Date());
  const todaySelfMin = useMemo(() => {
    const done = user.sessions.reduce(
      (sum, s) => (dayKey(new Date(s.completedAt)) === todayStr ? sum + s.durationMinutes : sum),
      0
    );
    const live = timer.phase === 'focus' ? Math.floor(timer.getFocusElapsed() / 60000) : 0;
    return done + live;
  }, [user.sessions, todayStr, timer]);

  const entries = useMemo(() => {
    const map = new Map<string, LeaderEntry>();

    // 1. 当前用户自己
    map.set(user.userId, {
      id: user.userId,
      nickname: user.nickname || '小镇旅人',
      region: user.region || '🇨🇳',
      statusTag: user.statusTag || '专注中',
      minutes: todaySelfMin,
      isSelf: true,
      inRoom: true,
    });

    // 2. 当前房间的真实联机伙伴
    Object.values(remote).forEach((p) => {
      if (p.userId === user.userId) return;
      const seed = hashSeed(`${todayStr}:${p.userId}`);
      const base = 35 + (seed % 145);
      map.set(p.userId, {
        id: p.userId,
        nickname: p.nickname,
        region: p.region || '🌍',
        statusTag: p.statusTag || '联机自习',
        minutes: base,
        isRealPeer: true,
        inRoom: true,
      });
    });

    // 3. 同房自习伙伴（NPC）
    bots.forEach((b) => {
      if (map.has(b.userId)) return;
      const seed = hashSeed(`${todayStr}:${b.userId}`);
      const base = 25 + (seed % 165);
      map.set(b.userId, {
        id: b.userId,
        nickname: b.nickname,
        region: b.region || '🇨🇳',
        statusTag: b.statusTag || '专注自习',
        minutes: base,
        inRoom: true,
      });
    });

    // 4. 补足小镇每日常驻学霸至至少 10 人
    DAILY_REGULARS.forEach((r, idx) => {
      if (map.size >= 10) return;
      const seed = hashSeed(`${todayStr}:${r.id}`);
      const mins = 60 + ((seed + idx * 37) % 190);
      map.set(r.id, { ...r, minutes: mins });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.minutes !== a.minutes) return b.minutes - a.minutes;
      return a.isSelf ? -1 : b.isSelf ? 1 : 0;
    });
  }, [user.userId, user.nickname, user.region, user.statusTag, todaySelfMin, remote, bots, todayStr]);

  const myIndex = entries.findIndex((e) => e.isSelf);
  const myRank = myIndex >= 0 ? myIndex + 1 : entries.length;
  const above = myIndex > 0 ? entries[myIndex - 1] : null;
  const topMin = Math.max(60, entries[0]?.minutes ?? 120);
  const goalPct = Math.min(100, Math.round((todaySelfMin / Math.max(15, dailyGoalMinutes)) * 100));

  const handleEncourage = (entry: LeaderEntry, kind: 'coffee' | 'cheer') => {
    setCheeredIds((prev) => ({ ...prev, [entry.id]: true }));
    if (entry.inRoom) {
      sendReaction(entry.id, kind);
    } else {
      playChime(kind === 'coffee' ? 'pop' : 'soft');
      useRoomStore
        .getState()
        .toast(
          kind === 'coffee'
            ? `已给 ${entry.nickname} 送出一杯热拿铁 ☕，一起保持专注节奏！`
            : `给 ${entry.nickname} 拍了拍加油 ✨`,
          kind === 'coffee' ? '☕' : '✨'
        );
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 顶部个人排名 + 今日专注目标快选卡片 */}
      <div className="rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/15 via-orange-400/10 to-white/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/25 text-lg font-extrabold text-amber-200 ring-1 ring-amber-300/40">
              #{myRank}
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-cream-50">
                <span>今日小镇第 {myRank} 名</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                  {formatMinutes(todaySelfMin)}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-cream-200/80">
                {above
                  ? `再专注 ${Math.max(1, above.minutes - todaySelfMin + 1)} 分钟，就能超越「${above.nickname}」升至第 ${myRank - 1} 名！`
                  : '🎉 你已登顶今日小镇榜首，太稳了！'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-[11px] text-cream-200/75">每日目标：</span>
            {[60, 90, 120, 180, 240].map((m) => (
              <button
                key={m}
                onClick={() => {
                  user.setDailyGoalMinutes(m);
                  useRoomStore.getState().toast(`每日专注目标已更新为 ${m} 分钟 🎯`, '🎯');
                }}
                className={`rounded-lg px-2 py-1 font-mono text-[10px] font-semibold transition ${
                  dailyGoalMinutes === m
                    ? 'bg-amber-400 text-night-900'
                    : 'bg-white/10 text-cream-200/80 hover:bg-white/18'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        {/* 目标进度条 */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-cream-200/80">
            <span>今日目标完成度</span>
            <span className="font-mono font-bold text-amber-200">
              {todaySelfMin} / {dailyGoalMinutes} 分钟 ({goalPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                goalPct >= 100
                  ? 'bg-gradient-to-r from-emerald-300 to-amber-300'
                  : 'bg-gradient-to-r from-amber-300 to-orange-400'
              }`}
              style={{ width: `${Math.max(goalPct > 0 ? 3 : 0, goalPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 今日自习室 Top 10 榜单 */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1 text-[11px] text-cream-200/70">
          <span className="font-semibold text-cream-100">🏆 今日小镇专注榜 Top 10</span>
          <span>同房真人 + 在线同桌实时排行 · 点 ☕ 送温暖</span>
        </div>

        {entries.slice(0, 10).map((entry, idx) => {
          const rank = idx + 1;
          const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
          const barW = Math.max(6, Math.round((entry.minutes / topMin) * 100));
          const cheered = !!cheeredIds[entry.id];

          return (
            <div
              key={entry.id}
              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
                entry.isSelf
                  ? 'border border-amber-300/40 bg-amber-400/15'
                  : 'bg-black/25 hover:bg-black/35'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span
                  className={`w-7 shrink-0 text-center font-mono ${
                    rank <= 3 ? 'text-base' : 'text-xs font-bold text-cream-200/60'
                  }`}
                >
                  {medal}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-bold text-cream-50">
                      {entry.region} {entry.nickname}
                    </span>
                    {entry.isSelf && (
                      <span className="shrink-0 rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                        你
                      </span>
                    )}
                    {entry.isRealPeer && (
                      <span className="shrink-0 rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                        真人在线
                      </span>
                    )}
                    {!entry.isSelf && !entry.isRealPeer && entry.inRoom && (
                      <span className="shrink-0 rounded-full bg-sky-400/15 px-1.5 py-0.5 text-[10px] text-sky-200">
                        同房自习
                      </span>
                    )}
                    <span className="hidden truncate rounded-full bg-white/8 px-1.5 py-0.5 text-[10px] text-cream-200/70 sm:inline">
                      {entry.statusTag}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${
                          entry.isSelf
                            ? 'bg-gradient-to-r from-amber-300 to-emerald-300'
                            : rank === 1
                              ? 'bg-gradient-to-r from-amber-300 to-yellow-200'
                              : 'bg-white/35'
                        }`}
                        style={{ width: `${barW}%` }}
                      />
                    </div>
                    <span className="min-w-[74px] shrink-0 whitespace-nowrap text-right font-mono text-[11px] font-semibold text-amber-200">
                      {formatMinutes(entry.minutes)}
                    </span>
                  </div>
                </div>
              </div>

              {!entry.isSelf ? (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => handleEncourage(entry, 'coffee')}
                    title="送一杯热咖啡加油"
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                      cheered
                        ? 'bg-emerald-400/20 text-emerald-200'
                        : 'bg-amber-400/20 text-amber-100 hover:bg-amber-400/35'
                    }`}
                  >
                    ☕ {cheered ? '已鼓励' : '请咖啡'}
                  </button>
                  <button
                    onClick={() => handleEncourage(entry, 'cheer')}
                    title="拍一拍加油"
                    className="rounded-lg bg-white/10 px-1.5 py-1 text-[11px] text-cream-100 transition hover:bg-white/20"
                  >
                    ✨
                  </button>
                </div>
              ) : (
                <span className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] text-cream-200/80">
                  保持节奏
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
