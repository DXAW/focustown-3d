'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Copy, Check, Sparkles, CalendarDays, Palette } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { THEME_NAMES } from '@/constants/shopItems';
import { dayKey, formatMinutes } from '@/lib/utils';
import { playChime } from '@/lib/audioEngine';

type ReportRange = '7d' | '30d';
type PosterStyle = 'warm' | 'midnight' | 'oriental';

const POSTER_THEMES: Record<
  PosterStyle,
  {
    name: string;
    emoji: string;
    bgTop: string;
    bgBot: string;
    glow: string;
    cardBg: string;
    cardBorder: string;
    ink: string;
    muted: string;
    accent: string;
    barGradTop: string;
    barGradBot: string;
    sealBg: string;
    sealInk: string;
  }
> = {
  warm: {
    name: '暖木胶片',
    emoji: '☕',
    bgTop: '#241914',
    bgBot: '#100c0a',
    glow: 'rgba(255, 179, 92, 0.22)',
    cardBg: 'rgba(255, 245, 232, 0.06)',
    cardBorder: 'rgba(255, 206, 140, 0.22)',
    ink: '#fff7eb',
    muted: 'rgba(255, 234, 210, 0.66)',
    accent: '#ffb35c',
    barGradTop: '#ffd08a',
    barGradBot: '#e3883d',
    sealBg: 'rgba(255, 179, 92, 0.18)',
    sealInk: '#ffd699',
  },
  midnight: {
    name: '星河蓝调',
    emoji: '🌌',
    bgTop: '#0f192d',
    bgBot: '#070a14',
    glow: 'rgba(116, 185, 255, 0.24)',
    cardBg: 'rgba(220, 238, 255, 0.06)',
    cardBorder: 'rgba(143, 198, 255, 0.24)',
    ink: '#f1f7ff',
    muted: 'rgba(205, 224, 248, 0.66)',
    accent: '#7cc4ff',
    barGradTop: '#9de0ff',
    barGradBot: '#5688f2',
    sealBg: 'rgba(124, 196, 255, 0.18)',
    sealInk: '#b7e2ff',
  },
  oriental: {
    name: '宋韵宣纸',
    emoji: '🏮',
    bgTop: '#f6efe0',
    bgBot: '#e8dcc3',
    glow: 'rgba(196, 77, 52, 0.12)',
    cardBg: 'rgba(42, 34, 26, 0.05)',
    cardBorder: 'rgba(92, 72, 52, 0.22)',
    ink: '#241d16',
    muted: 'rgba(56, 44, 33, 0.68)',
    accent: '#b84231',
    barGradTop: '#5b8a72',
    barGradBot: '#2f5d4b',
    sealBg: '#b84231',
    sealInk: '#fff7ed',
  },
};

const QUICK_QUOTES = [
  '把安静的时间，留给最重要的事。',
  '窗外雨落雪飘，心里自有风景与节奏。',
  '每一轮专注，都在悄悄雕刻更好的自己。',
  '慢一点没关系，只要每天都在向前走。',
];

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 专注周报 / 月报可视化 3:4 分享海报生成器（适配小红书 / 朋友圈） */
export function WeeklyReportModal() {
  const open = useRoomStore((s) => s.weeklyReportOpen);
  const setOpen = useRoomStore((s) => s.setWeeklyReportOpen);
  const currentTheme = useRoomStore((s) => s.theme);
  const user = useUserStore();

  const [range, setRange] = useState<ReportRange>('7d');
  const [style, setStyle] = useState<PosterStyle>('warm');
  const [quote, setQuote] = useState(QUICK_QUOTES[0]);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const report = useMemo(() => {
    const now = new Date();
    const spanDays = range === '7d' ? 7 : 30;
    const startDate = new Date(now);
    startDate.setDate(now.getDate() - (spanDays - 1));
    startDate.setHours(0, 0, 0, 0);

    const byDay = new Map<string, number>();
    const byTag = new Map<string, number>();
    let totalMin = 0;
    let sessionsCount = 0;
    let beansEarned = 0;

    user.sessions.forEach((s) => {
      const dt = new Date(s.completedAt);
      if (dt >= startDate) {
        const k = dayKey(dt);
        byDay.set(k, (byDay.get(k) ?? 0) + s.durationMinutes);
        byTag.set(s.statusTag, (byTag.get(s.statusTag) ?? 0) + s.durationMinutes);
        totalMin += s.durationMinutes;
        sessionsCount += 1;
        beansEarned += s.beansEarned ?? Math.max(10, Math.round(s.durationMinutes * 1.2));
      }
    });

    const checkInSet = new Set<string>(user.checkInDates ?? []);
    if (user.lastCheckInDate) checkInSet.add(user.lastCheckInDate);

    let activeDays = 0;
    const dailyBars: { label: string; minutes: number }[] = [];
    for (let i = spanDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = dayKey(d);
      const mins = byDay.get(k) ?? 0;
      if (mins > 0 || checkInSet.has(k)) activeDays += 1;
      dailyBars.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, minutes: mins });
    }

    // 30天聚合成 10 组 3 天柱状图，7天直接展示每天
    const chartBars =
      range === '7d'
        ? dailyBars
        : Array.from({ length: 10 }, (_, idx) => {
            const slice = dailyBars.slice(idx * 3, idx * 3 + 3);
            const sum = slice.reduce((acc, x) => acc + x.minutes, 0);
            return { label: slice[0]?.label ?? '', minutes: sum };
          });

    const topTag =
      Array.from(byTag.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || user.statusTag || '沉浸专注';

    const persona =
      totalMin >= 600
        ? { title: '心流建筑师', desc: '深度专注节奏稳如泰山' }
        : totalMin >= 240
          ? { title: '自律攀登者', desc: '保持每日稳定产出与进步' }
          : totalMin >= 60
            ? { title: '静谧耕耘者', desc: '正在把专注养成温柔习惯' }
            : { title: '小镇新旅人', desc: '点亮桌灯，开启全新篇章' };

    const dateSpan = `${startDate.getFullYear()}.${String(startDate.getMonth() + 1).padStart(2, '0')}.${String(startDate.getDate()).padStart(2, '0')} - ${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    return {
      totalMin,
      sessionsCount,
      beansEarned,
      activeDays,
      chartBars,
      topTag,
      persona,
      dateSpan,
      favScene: THEME_NAMES[user.preferredTheme || currentTheme] || '江南烟雨茶舍',
    };
  }, [user.sessions, user.checkInDates, user.lastCheckInDate, user.statusTag, user.preferredTheme, currentTheme, range]);

  // 实时绘制 1080×1440 高清 3:4 分享海报
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1440;
    canvas.width = W;
    canvas.height = H;
    const T = POSTER_THEMES[style];

    // 1. 渐变底色 + 氛围光晕
    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, T.bgTop);
    bg.addColorStop(1, T.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow1 = ctx.createRadialGradient(W * 0.82, H * 0.14, 30, W * 0.82, H * 0.14, 520);
    glow1.addColorStop(0, T.glow);
    glow1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W * 0.18, H * 0.82, 20, W * 0.18, H * 0.82, 460);
    glow2.addColorStop(0, T.glow);
    glow2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // 外框细描边
    drawRoundRect(ctx, 44, 44, W - 88, H - 88, 42);
    ctx.strokeStyle = T.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 2. 顶栏品牌 + 周期印章
    ctx.fillStyle = T.accent;
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('✦ FOCUSTOWN 3D', 92, 126);

    ctx.fillStyle = T.muted;
    ctx.font = '500 24px monospace';
    ctx.fillText(report.dateSpan, 92, 166);

    // 右上角印章标签
    drawRoundRect(ctx, W - 306, 92, 214, 58, 29);
    ctx.fillStyle = T.sealBg;
    ctx.fill();
    ctx.fillStyle = T.sealInk;
    ctx.font = 'bold 25px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(range === '7d' ? '专注周报 · 7D' : '专注月报 · 30D', W - 199, 130);
    ctx.textAlign = 'left';

    // 3. 个人称号主视觉
    ctx.fillStyle = T.muted;
    ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${user.region || '🇨🇳'} ${user.nickname || '小镇旅人'} 的沉浸自习档案`, 92, 250);

    ctx.fillStyle = T.ink;
    ctx.font = 'bold 74px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(report.persona.title, 92, 342);

    ctx.fillStyle = T.accent;
    ctx.font = '500 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`「${report.persona.desc}」`, 92, 396);

    // 4. 4 项核心数据卡 (2x2)
    const kpis = [
      { label: range === '7d' ? '本周累计专注' : '本月累计专注', val: formatMinutes(report.totalMin) },
      { label: '活跃打卡天数', val: `${report.activeDays} 天` },
      { label: '完成番茄轮次', val: `${report.sessionsCount} 轮` },
      { label: '收获咖啡豆', val: `+${report.beansEarned} 豆` },
    ];
    kpis.forEach((k, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 92 + col * 462;
      const y = 448 + row * 158;
      drawRoundRect(ctx, x, y, 434, 136, 26);
      ctx.fillStyle = T.cardBg;
      ctx.fill();
      ctx.strokeStyle = T.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = T.muted;
      ctx.font = '500 23px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(k.label, x + 32, y + 48);

      ctx.fillStyle = T.ink;
      ctx.font = 'bold 46px "PingFang SC", "Microsoft YaHei", monospace';
      ctx.fillText(k.val, x + 32, y + 106);
    });

    // 5. 柱状趋势图卡片
    const chartX = 92;
    const chartY = 788;
    const chartW = W - 184;
    const chartH = 316;
    drawRoundRect(ctx, chartX, chartY, chartW, chartH, 28);
    ctx.fillStyle = T.cardBg;
    ctx.fill();
    ctx.strokeStyle = T.cardBorder;
    ctx.stroke();

    ctx.fillStyle = T.ink;
    ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(range === '7d' ? '每日专注节奏（分钟）' : '近 30 天专注趋势（每 3 日合计）', chartX + 34, chartY + 48);

    ctx.fillStyle = T.muted;
    ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`常驻场景 · ${report.favScene}`, chartX + chartW - 34, chartY + 48);
    ctx.textAlign = 'left';

    const maxBar = Math.max(30, ...report.chartBars.map((b) => b.minutes));
    const plotLeft = chartX + 44;
    const plotBottom = chartY + chartH - 56;
    const plotMaxH = 164;
    const stepW = (chartW - 88) / Math.max(1, report.chartBars.length);

    report.chartBars.forEach((b, idx) => {
      const bx = plotLeft + idx * stepW + stepW * 0.18;
      const bw = Math.max(24, stepW * 0.64);
      const bh = b.minutes > 0 ? Math.max(16, (b.minutes / maxBar) * plotMaxH) : 10;
      const by = plotBottom - bh;

      drawRoundRect(ctx, bx, by, bw, bh, 12);
      if (b.minutes > 0) {
        const g = ctx.createLinearGradient(0, by, 0, plotBottom);
        g.addColorStop(0, T.barGradTop);
        g.addColorStop(1, T.barGradBot);
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = T.cardBorder;
      }
      ctx.fill();

      if (b.minutes > 0) {
        ctx.fillStyle = T.accent;
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${b.minutes}m`, bx + bw / 2, by - 10);
      }

      ctx.fillStyle = T.muted;
      ctx.font = '500 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + bw / 2, plotBottom + 32);
    });
    ctx.textAlign = 'left';

    // 6. 专注关键词 + 心情金句卡
    const quoteY = 1136;
    drawRoundRect(ctx, 92, quoteY, W - 184, 148, 26);
    ctx.fillStyle = T.cardBg;
    ctx.fill();
    ctx.strokeStyle = T.cardBorder;
    ctx.stroke();

    ctx.fillStyle = T.accent;
    ctx.font = 'bold 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`# ${report.topTag}   ·   每日目标 ${user.dailyGoalMinutes ?? 120} 分钟`, 128, quoteY + 52);

    ctx.fillStyle = T.ink;
    ctx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    const cleanQuote = quote.trim() || QUICK_QUOTES[0];
    ctx.fillText(`“${cleanQuote.slice(0, 26)}”`, 128, quoteY + 108);

    // 7. 底部落款
    ctx.fillStyle = T.muted;
    ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('FocusTown 3D · 你的云端 3D 治愈自习室', 92, 1348);

    ctx.textAlign = 'right';
    ctx.fillStyle = T.accent;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('13 大实景 · 25 首长篇疗愈曲库', W - 92, 1348);
    ctx.textAlign = 'left';
  }, [open, style, range, quote, report, user.nickname, user.region, user.dailyGoalMinutes]);

  const downloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    playChime('complete');
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `focustown-report-${range}-${dayKey(new Date())}.png`;
    a.click();
    useRoomStore.getState().toast('已导出 1080×1440 高清 3:4 专注复盘海报 🖼️', '🖼️');
  };

  const copyCaption = () => {
    const text = `✨ 我的 FocusTown 3D ${range === '7d' ? '本周' : '本月'}专注复盘出炉！\n📊 累计专注：${formatMinutes(report.totalMin)}｜活跃打卡 ${report.activeDays} 天｜完成 ${report.sessionsCount} 轮番茄钟\n🏮 最爱自习室：${report.favScene}｜称号：「${report.persona.title}」\n💬 ${quote}\n#3D自习室 #FocusTown #学习打卡 #番茄钟 #沉浸式学习`;
    void navigator.clipboard.writeText(text);
    setCopied(true);
    playChime('pop');
    useRoomStore.getState().toast('小红书 / 朋友圈打卡文案已复制到剪贴板 📋', '📋');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="weekly-report-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="pointer-events-auto fixed inset-0 z-[55] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: 20, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl border border-amber-300/25 text-cream-50 md:flex-row"
          >
            {/* 左侧：高清 3:4 实时画布预览 */}
            <div className="flex flex-1 items-center justify-center bg-black/35 p-4">
              <canvas
                ref={canvasRef}
                className="max-h-[68vh] w-auto max-w-full rounded-xl shadow-2xl ring-1 ring-white/15"
                style={{ aspectRatio: '3 / 4' }}
              />
            </div>

            {/* 右侧：主题、周期、寄语与导出控制 */}
            <div className="flex w-full flex-col justify-between gap-4 overflow-y-auto p-5 text-xs md:w-[310px]">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-amber-200">
                    <Sparkles className="h-4 w-4" />
                    专注复盘海报工坊
                  </div>
                  <button
                    onClick={() => setOpen(false)}
                    className="rounded-lg p-1 text-cream-200/75 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* 统计周期 */}
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-cream-200/80">
                    <CalendarDays className="h-3.5 w-3.5 text-amber-300" />
                    复盘周期
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['7d', '过去 7 天周报'],
                        ['30d', '过去 30 天月报'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        id={`btn-report-range-${id}`}
                        onClick={() => setRange(id)}
                        className={`rounded-xl py-2 font-semibold transition ${
                          range === id
                            ? 'bg-amber-400 text-night-900'
                            : 'bg-white/10 text-cream-200 hover:bg-white/15'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 海报视觉风格 */}
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-cream-200/80">
                    <Palette className="h-3.5 w-3.5 text-amber-300" />
                    海报画风（3:4 高清小红书比例）
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.entries(POSTER_THEMES) as [PosterStyle, (typeof POSTER_THEMES)['warm']][]).map(
                      ([id, t]) => (
                        <button
                          key={id}
                          id={`btn-report-style-${id}`}
                          onClick={() => setStyle(id)}
                          className={`rounded-xl px-2 py-2 text-center font-semibold transition ${
                            style === id
                              ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/60'
                              : 'bg-white/8 text-cream-200/80 hover:bg-white/15'
                          }`}
                        >
                          <div className="text-base">{t.emoji}</div>
                          <div className="mt-0.5 text-[11px]">{t.name}</div>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* 自定义寄语 */}
                <div>
                  <div className="mb-1.5 font-semibold text-cream-200/80">海报寄语</div>
                  <input
                    type="text"
                    maxLength={26}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="写一句给自己的复盘寄语…"
                    className="w-full rounded-xl bg-white/10 px-3 py-2 text-xs text-cream-50 outline-none focus:ring-1 focus:ring-amber-300"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {QUICK_QUOTES.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => setQuote(q)}
                        className="rounded-lg bg-white/8 px-2 py-1 text-[10px] text-cream-200/75 hover:bg-white/15 hover:text-amber-100"
                      >
                        金句 {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 导出与复制文案 */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <button
                  id="btn-download-weekly-report"
                  onClick={downloadPoster}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-night-900 transition hover:bg-amber-300 active:scale-[0.98]"
                >
                  <Download className="h-4 w-4" />
                  导出 1080×1440 高清海报
                </button>
                <button
                  id="btn-copy-weekly-caption"
                  onClick={copyCaption}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 font-semibold text-cream-100 transition hover:bg-white/18"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? '已复制小红书 / 朋友圈文案 ✓' : '一键复制打卡分享文案'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
