'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, CheckCircle2, X, Coffee, BookOpen, Image as ImageIcon } from 'lucide-react';
import { useTimerStore } from '@/stores/useTimerStore';
import { useUserStore } from '@/stores/useUserStore';
import { THEME_NAMES } from '@/constants/shopItems';
import type { ThemeId } from '@/types';

/** 专注结束热敏小票结算弹窗 + Canvas PNG 导出 + 阅读模式页码打卡 */
export function ReceiptModal() {
  const receipt = useTimerStore((s) => s.receipt);
  const close = useTimerStore((s) => s.closeReceipt);
  const nickname = useUserStore((s) => s.nickname);
  const books = useUserStore((s) => s.books);
  const updateBook = useUserStore((s) => s.updateBook);

  const book = receipt?.record.bookId ? books.find((b) => b.id === receipt.record.bookId) : undefined;
  const [pageInput, setPageInput] = useState(0);
  const [savedPage, setSavedPage] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);

  useEffect(() => {
    if (book) {
      setPageInput(book.currentPage);
      setSavedPage(false);
    }
  }, [book?.id, receipt?.record.id]);

  useEffect(() => {
    if (!receipt) {
      setSnapshotUrl(null);
      return;
    }
    try {
      const glCanvas = document.querySelector('#focustown-webgl-canvas canvas') as HTMLCanvasElement | null;
      if (glCanvas) setSnapshotUrl(glCanvas.toDataURL('image/jpeg', 0.85));
    } catch {
      setSnapshotUrl(null);
    }
  }, [receipt?.record.id]);

  const exportPng = () => {
    if (!receipt) return;
    const { record, bookTitle } = receipt;
    const W = 540;
    const H = 740;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;

    // 背景与热敏纸
    ctx.fillStyle = '#151b2e';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(36, 36, W - 72, H - 72);

    // 锯齿底边
    ctx.fillStyle = '#151b2e';
    for (let x = 36; x < W - 36; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, H - 36);
      ctx.lineTo(x + 9, H - 48);
      ctx.lineTo(x + 18, H - 36);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#2c1f18';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "JetBrains Mono", monospace';
    ctx.fillText('FOCUSTOWN 24H', W / 2, 102);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#7d5a42';
    ctx.fillText('专注小票 · FOCUS RECEIPT', W / 2, 130);

    const dash = (y: number) => {
      ctx.strokeStyle = '#d4c3aa';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(68, y);
      ctx.lineTo(W - 68, y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    dash(154);

    const row = (label: string, val: string, y: number) => {
      ctx.textAlign = 'left';
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#7d5a42';
      ctx.fillText(label, 72, y);
      ctx.textAlign = 'right';
      ctx.font = 'bold 16px "JetBrains Mono", sans-serif';
      ctx.fillStyle = '#2c1f18';
      ctx.fillText(val, W - 72, y);
    };

    const dt = new Date(record.completedAt);
    row('旅人', nickname, 200);
    row('日期', `${dt.toLocaleDateString()} ${dt.toTimeString().slice(0, 5)}`, 240);
    row('场景', THEME_NAMES[record.roomTheme as ThemeId] ?? record.roomTheme, 280);
    row('状态标签', record.statusTag, 320);
    if (record.taskNote) row('本轮目标', record.taskNote.slice(0, 16), 360);
    if (bookTitle) row('阅读书目', bookTitle.slice(0, 16), 400);

    dash(438);
    row('专注时长', `${record.durationMinutes} 分钟`, 484);
    if (record.teamBoost) row('同频组队加成', '× 1.5', 522);
    if (record.distractions) row('温和分心记录', `${record.distractions} 次`, 556);

    // 咖啡豆总计
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillStyle = '#c86d2d';
    ctx.fillText(`+${record.beansEarned} 咖啡豆`, W / 2, 616);

    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#9a7c64';
    ctx.fillText('感谢今晚的安静陪伴 · THANK YOU FOR STAYING', W / 2, 662);

    const url = c.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `focustown-receipt-${dt.toISOString().slice(0, 10)}.png`;
    a.click();
  };

  /** 抓取当前 3D 实时画面生成拍立得风格「治愈纪念明信片 PNG」 */
  const exportPostcard = () => {
    if (!receipt) return;
    const { record } = receipt;
    const glCanvas = document.querySelector('#focustown-webgl-canvas canvas') as HTMLCanvasElement | null;
    const W = 900;
    const H = 640;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;

    // 奶油白拍立得相纸底框
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e5d4bc';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // 顶部 3D 实景画面区域
    const photoX = 36;
    const photoY = 36;
    const photoW = W - 72;
    const photoH = 440;
    ctx.fillStyle = '#121a30';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    if (glCanvas && glCanvas.width > 0 && glCanvas.height > 0) {
      const scale = Math.max(photoW / glCanvas.width, photoH / glCanvas.height);
      const sw = photoW / scale;
      const sh = photoH / scale;
      const sx = (glCanvas.width - sw) / 2;
      const sy = (glCanvas.height - sh) / 2;
      ctx.drawImage(glCanvas, sx, sy, sw, sh, photoX, photoY, photoW, photoH);
    }

    // 右上角邮戳徽章
    ctx.save();
    ctx.translate(W - 110, 96);
    ctx.rotate(0.14);
    ctx.strokeStyle = 'rgba(255, 226, 170, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 210, 0.92)';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FOCUSTOWN', 0, -4);
    ctx.font = '11px monospace';
    ctx.fillText(`${record.durationMinutes} MIN`, 0, 14);
    ctx.restore();

    // 底部明信片文字
    const dt = new Date(record.completedAt);
    ctx.fillStyle = '#2c1f18';
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(THEME_NAMES[record.roomTheme as ThemeId] ?? record.roomTheme, 42, 528);
    ctx.fillStyle = '#7d5a42';
    ctx.font = '15px sans-serif';
    const sub = `${nickname} · ${record.statusTag}${record.taskNote ? ` ·「${record.taskNote}」` : ''}`;
    ctx.fillText(sub.slice(0, 44), 42, 560);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#a07a5c';
    ctx.fillText(`${dt.toLocaleDateString()} ${dt.toTimeString().slice(0, 5)} · STAY COZY & KEEP GOING`, 42, 594);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#c86d2d';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(`+${record.beansEarned} 咖啡豆`, W - 42, 545);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#7d5a42';
    ctx.fillText(`本次专注 ${record.durationMinutes} 分钟`, W - 42, 578);

    const url = c.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `focustown-postcard-${dt.toISOString().slice(0, 10)}.png`;
    a.click();
  };

  return (
    <AnimatePresence>
      {receipt && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={close}
        >
          <motion.div
            initial={{ y: 28, scale: 0.94 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 20, scale: 0.94 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[360px] rounded-2xl bg-[#fff9ee] p-6 text-cocoa-800 shadow-2xl"
          >
            <button onClick={close} className="absolute right-3 top-3 rounded-lg p-1.5 text-cocoa-500 hover:bg-cocoa-400/15">
              <X className="h-4 w-4" />
            </button>

            <div className="text-center">
              <div className="font-mono text-lg font-extrabold tracking-widest text-cocoa-800">FOCUSTOWN 24H</div>
              <div className="text-xs tracking-wider text-cocoa-500">专注结算热敏小票 {receipt.demo ? '· 演示' : ''}</div>
            </div>

            {snapshotUrl && (
              <div className="mt-3 overflow-hidden rounded-xl border border-cocoa-400/25 bg-white p-1.5 shadow-sm">
                <img
                  src={snapshotUrl}
                  alt="本次专注 3D 实景快照"
                  className="h-28 w-full rounded-lg object-cover"
                />
              </div>
            )}

            <div className="my-3.5 border-t border-dashed border-cocoa-400/40" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-cocoa-500">旅人</span>
                <span className="font-semibold">{nickname}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cocoa-500">场景</span>
                <span className="font-semibold">{THEME_NAMES[receipt.record.roomTheme as ThemeId] ?? receipt.record.roomTheme}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cocoa-500">状态</span>
                <span className="font-semibold">{receipt.record.statusTag}</span>
              </div>
              {receipt.record.taskNote && (
                <div className="flex justify-between gap-4">
                  <span className="shrink-0 text-cocoa-500">目标</span>
                  <span className="truncate font-semibold">{receipt.record.taskNote}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-cocoa-500">专注时长</span>
                <span className="font-mono font-bold">{receipt.record.durationMinutes} 分钟</span>
              </div>
              {receipt.record.teamBoost && (
                <div className="flex justify-between text-amber-700">
                  <span>好友同频连线加成</span>
                  <span className="font-mono font-bold">× 1.5</span>
                </div>
              )}
              {!!receipt.record.distractions && (
                <div className="flex justify-between text-xs text-cocoa-500">
                  <span>温和分心记录</span>
                  <span>{receipt.record.distractions} 次</span>
                </div>
              )}
            </div>

            <div className="my-4 border-t border-dashed border-cocoa-400/40" />

            <div className="flex items-center justify-center gap-2 rounded-xl bg-amber-100/80 py-3 text-amber-800">
              <Coffee className="h-5 w-5" />
              <span className="font-mono text-2xl font-extrabold">+{receipt.record.beansEarned}</span>
              <span className="text-sm font-semibold">咖啡豆</span>
            </div>

            {/* 🐾 AI 桌宠专属暖心结算点评 */}
            <PetReceiptComment
              sceneName={THEME_NAMES[receipt.record.roomTheme as ThemeId] ?? receipt.record.roomTheme}
              durationMinutes={receipt.record.durationMinutes}
              statusTag={receipt.record.statusTag}
              taskNote={receipt.record.taskNote}
            />

            {/* 阅读模式页码更新 */}
            {book && (
              <div className="mt-4 rounded-xl bg-cocoa-400/10 p-3 text-xs">
                <div className="mb-2 flex items-center gap-1.5 font-semibold text-cocoa-700">
                  <BookOpen className="h-3.5 w-3.5" />
                  《{book.title}》本次读至第几页？
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={book.totalPages}
                    value={pageInput}
                    onChange={(e) => setPageInput(Math.max(0, Math.min(book.totalPages, Number(e.target.value) || 0)))}
                    className="w-20 rounded-lg bg-white px-2 py-1 font-mono text-sm outline-none ring-1 ring-cocoa-400/30"
                  />
                  <span className="text-cocoa-500">/ {book.totalPages} 页</span>
                  <button
                    onClick={() => {
                      updateBook(book.id, {
                        currentPage: pageInput,
                        status: pageInput >= book.totalPages ? 'finished' : 'reading',
                      });
                      setSavedPage(true);
                    }}
                    className="ml-auto rounded-lg bg-cocoa-700 px-2.5 py-1 text-cream-50 hover:bg-cocoa-600"
                  >
                    {savedPage ? '已更新 ✓' : '更新'}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                onClick={exportPng}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-cocoa-800 py-2.5 text-xs font-semibold text-cream-50 transition hover:bg-cocoa-700"
              >
                <Download className="h-3.5 w-3.5" />
                热敏小票 PNG
              </button>
              <button
                onClick={exportPostcard}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 py-2.5 text-xs font-semibold text-cream-50 transition hover:bg-amber-500"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                3D 实景明信片
              </button>
            </div>
            <button
              onClick={close}
              className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl bg-cocoa-400/15 py-2 text-xs font-semibold text-cocoa-700 hover:bg-cocoa-400/25"
            >
              <CheckCircle2 className="h-4 w-4" />
              收下奖励
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** AI 桌宠暖心结算点评（结合场景、时长、任务目标生成不重样的情绪价值反馈） */
function PetReceiptComment({
  sceneName,
  durationMinutes,
  statusTag,
  taskNote,
}: {
  sceneName: string;
  durationMinutes: number;
  statusTag: string;
  taskNote?: string;
}) {
  const petName = useUserStore((s) => s.petName || '小橘');
  const deskProp = useUserStore((s) => s.avatar.deskProp);
  const sessionsLen = useUserStore((s) => s.sessions.length);
  const [idx, setIdx] = useState(0);

  const petEmoji =
    deskProp === 'shiba' ? '🐕' : deskProp === 'bunny' ? '🐰' : deskProp === 'cat_figurine' ? '🐾' : '🐱';
  const focusLabel = taskNote?.trim() || statusTag || '沉浸专注';

  const lines = [
    `在「${sceneName}」一口气完成了 ${durationMinutes} 分钟「${focusLabel}」，${petName}的尾巴都替你摇成螺旋桨啦！先喝口温水，活动一下肩膀吧～`,
    `第 ${Math.max(1, sessionsLen)} 轮专注稳稳落袋！刚刚看你认真「${focusLabel}」的样子超级发光，休息 5 分钟后${petName}继续守在桌角陪你！`,
    `窗外的风景再美，也比不上刚刚专注了 ${durationMinutes} 分钟的你！记得远眺 20 秒保护眼睛哦，${petName}已经帮你把咖啡豆收好啦。`,
    `悄悄给你颁一枚「今日最稳节奏奖」🏅 在${sceneName}里和${petName}一起度过的这 ${durationMinutes} 分钟，离目标又近了一大步！`,
  ];

  return (
    <div
      id="receipt-pet-comment"
      className="mt-3 rounded-xl border border-amber-300/60 bg-amber-50/90 p-3 text-xs text-cocoa-800"
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="font-bold text-amber-800">
          {petEmoji} {petName}的暖心点评
        </span>
        <button
          type="button"
          onClick={() => setIdx((i) => (i + 1) % lines.length)}
          className="rounded-md bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 transition hover:bg-amber-300/80"
        >
          换一句 ✨
        </button>
      </div>
      <p className="leading-relaxed text-cocoa-700">{lines[idx % lines.length]}</p>
    </div>
  );
}
