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
import { dayKey, formatMinutes, genRoomCode } from '@/lib/utils';
import { playChime } from '@/lib/audioEngine';
import type { ThemeId } from '@/types';

const PIE_COLORS = ['#ffb35c', '#9cc5a1', '#8fb8de', '#f3a6a0', '#b9a3d6', '#ffd166'];
const BOOK_COLORS = ['#e0a458', '#d97757', '#7aa885', '#6e9bc5', '#b5838d', '#8d7b68'];
const REGIONS = ['', '🇨🇳', '🇯🇵', '🇰🇷', '🇸🇬', '🇺🇸', '🇬🇧', '🇨🇦', '🇦🇺', '🇩🇪'];

/** 统一弹窗：数据统计（Recharts）/ 虚拟书架 / 签到成就 / 好友密码房 / 设置 */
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
            className="glass-panel max-h-[85vh] w-full max-w-[640px] overflow-y-auto rounded-2xl p-5 text-cream-50"
          >
            {/* 顶部导航切换 */}
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['quests', '签到与成就', Trophy],
                    ['stats', '专注统计', BarChart3],
                    ['bookshelf', '虚拟书架', BookOpen],
                    ['room', '好友密码房', Users],
                    ['settings', '设置', Settings],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    onClick={() => setPanel(id)}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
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
  const connection = useRoomStore((s) => s.connection);
  const remoteCount = useRoomStore((s) => Object.keys(s.remote).length);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}${roomId === 'public' ? '/' : `/room/${roomId}`}` : '';

  const copy = () => {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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
      <div className="rounded-xl bg-black/25 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-cream-200/75">当前房间</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono font-bold text-amber-200">
            {roomId === 'public' ? '公共自习室' : `私密房 #${roomId}`}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-cream-200/70">
          <span>实时同步引擎</span>
          <span>
            {connection === 'supabase'
              ? '🟢 Supabase Realtime 全局跨设备联机'
              : connection === 'server'
                ? `🟢 服务器实时联网（当前 ${remoteCount + 1} 位真人在线）`
                : '🟡 本地多标签页联机 + 虚拟搭子'}
          </span>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={copy}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 font-semibold text-cream-50 hover:bg-white/15"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制分享链接' : '复制当前房间链接'}
          </button>
          {roomId !== 'public' && (
            <button
              onClick={() => {
                close();
                router.push('/');
              }}
              className="rounded-xl bg-white/10 px-3 py-2 text-cream-200 hover:bg-white/15"
            >
              返回公共房
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-amber-400/15 p-3.5 ring-1 ring-amber-300/30">
        <div className="flex items-center gap-1.5 font-semibold text-amber-100">
          <Link2 className="h-4 w-4" />
          创建好友密码房（同频 3D 彩色连线 + 1.5x 咖啡豆）
        </div>
        <p className="mt-1 text-cream-200/80">生成 6 位专属房间码，好友打开分享链接即可落座同频，角色之间会自动点亮彩色弧形连线。</p>
        <button
          onClick={createPrivate}
          className="mt-3 w-full rounded-xl bg-amber-400 py-2 text-sm font-bold text-night-900 hover:bg-amber-300"
        >
          创建 6 位好友密码房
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

      <div className="space-y-2 rounded-xl bg-black/25 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <div className="font-semibold text-cream-50">3D 画面质感档位</div>
            <div className="text-[11px] text-cream-200/65">电影高画质开启霓虹/壁炉辉光与柔影；手机端会自动平衡防发烫</div>
          </div>
          <div className="flex gap-1">
            {(
              [
                ['low', '省电'],
                ['medium', '标准'],
                ['cinema', '电影高画质'],
              ] as const
            ).map(([q, label]) => (
              <button
                key={q}
                onClick={() => updateSettings({ quality: q })}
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
