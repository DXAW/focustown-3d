'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Download, X, RefreshCw, Sparkles, Users } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { THEME_NAMES } from '@/constants/shopItems';
import { playChime } from '@/lib/audioEngine';

type PolaroidFilter = 'warm' | 'fresh' | 'vintage';

const FILTERS: { id: PolaroidFilter; label: string; css: string; tint: string }[] = [
  { id: 'warm', label: '暖光胶片', css: 'contrast(1.04) saturate(1.12) sepia(0.14)', tint: 'rgba(255, 196, 120, 0.08)' },
  { id: 'fresh', label: '清透日系', css: 'brightness(1.05) contrast(1.02) saturate(1.06)', tint: 'rgba(180, 225, 255, 0.06)' },
  { id: 'vintage', label: '复古微醺', css: 'contrast(1.08) sepia(0.24) saturate(0.95)', tint: 'rgba(210, 155, 110, 0.12)' },
];

/**
 * 好友同屏合拍拍立得（Co-Focus Polaroid）
 * - 一键抓取当前 3D 实时画面（含自己、宠物、窗外全景与在座好友/搭子），套用胶片滤镜与手写体留白框
 * - 导出 960×1120 高清小红书/朋友圈纪念拍立得 PNG
 */
export function CoFocusPolaroidModal() {
  const open = useRoomStore((s) => s.polaroidOpen);
  const setOpen = useRoomStore((s) => s.setPolaroidOpen);
  const theme = useRoomStore((s) => s.theme);
  const nickname = useUserStore((s) => s.nickname);
  const petName = useUserStore((s) => s.petName || '小橘');
  const statusTag = useUserStore((s) => s.statusTag);
  const occupants = useSeatedOccupants();

  const [shot, setShot] = useState<string | null>(null);
  const [filter, setFilter] = useState<PolaroidFilter>('warm');
  const [caption, setCaption] = useState('');

  const captureLiveFrame = () => {
    try {
      const glCanvas = document.querySelector('#focustown-webgl-canvas canvas') as HTMLCanvasElement | null;
      if (glCanvas && glCanvas.width > 0) {
        setShot(glCanvas.toDataURL('image/png'));
        playChime('pop');
      }
    } catch {
      setShot(null);
    }
  };

  useEffect(() => {
    if (!open) {
      setShot(null);
      return;
    }
    const buddies = occupants
      .map((o) => o.nickname)
      .filter((n) => n !== nickname)
      .slice(0, 3);
    const defaultCap = buddies.length
      ? `和 ${buddies.join('、')} 一起在${THEME_NAMES[theme] ?? '自习室'}安静专注`
      : `和桌宠「${petName}」在${THEME_NAMES[theme] ?? '自习室'}沉浸${statusTag}`;
    setCaption(defaultCap);
    captureLiveFrame();
  }, [open]);

  const activeFilter = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const buddyNames = occupants
    .map((o) => o.nickname)
    .filter((n) => n !== nickname)
    .slice(0, 4);

  const downloadPolaroid = () => {
    if (!shot) return;
    const img = new Image();
    img.onload = () => {
      const W = 960;
      const H = 1140;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d')!;

      // 奶油手工相纸底色
      ctx.fillStyle = '#fcf7ec';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#e5d8c2';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, W - 28, H - 28);

      // 中央正方形/宽幅相框区域
      const px = 48;
      const py = 54;
      const pw = W - 96;
      const ph = 780;
      ctx.fillStyle = '#101729';
      ctx.fillRect(px, py, pw, ph);

      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.filter = activeFilter.css;
      const scale = Math.max(pw / img.width, ph / img.height);
      const sw = pw / scale;
      const sh = ph / scale;
      const sx = (img.width - sw) / 2;
      const sy = (img.height - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
      ctx.filter = 'none';
      ctx.fillStyle = activeFilter.tint;
      ctx.fillRect(px, py, pw, ph);
      ctx.restore();

      // 照片内角复古日期印戳
      const now = new Date();
      const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
      ctx.fillStyle = 'rgba(255, 210, 130, 0.9)';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(dateStr, px + pw - 22, py + ph - 22);

      // 底部拍立得留白文字区
      ctx.fillStyle = '#2d2119';
      ctx.textAlign = 'left';
      ctx.font = 'bold 30px "Noto Sans SC", sans-serif';
      ctx.fillText(caption.slice(0, 32) || THEME_NAMES[theme] || 'FocusTown 3D', 54, 910);

      ctx.fillStyle = '#7c5d45';
      ctx.font = '20px "Noto Sans SC", sans-serif';
      const coText =
        buddyNames.length > 0
          ? `同频合拍：${nickname} · ${buddyNames.join(' · ')}（共 ${occupants.length} 人在座）`
          : `旅人：${nickname} · 桌宠：${petName} · ${statusTag}`;
      ctx.fillText(coText.slice(0, 44), 54, 962);

      // 底部装饰胶片条与品牌印章
      ctx.strokeStyle = '#e5d4bc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(54, 1004);
      ctx.lineTo(W - 54, 1004);
      ctx.stroke();

      ctx.fillStyle = '#b47438';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText('FOCUSTOWN 3D · CO-FOCUS POLAROID', 54, 1054);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9b7b61';
      ctx.font = '18px "Noto Sans SC", sans-serif';
      ctx.fillText(`${THEME_NAMES[theme] ?? theme} · 治愈自习室`, W - 54, 1054);

      const url = c.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `focustown-polaroid-${now.toISOString().slice(0, 10)}.png`;
      a.click();
      useRoomStore.getState().toast('已保存高清合拍拍立得 PNG，发小红书超好看 📸', '📸');
    };
    img.src = shot;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            id="cofocus-polaroid-modal"
            initial={{ y: 24, scale: 0.95 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 18, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-[440px] overflow-y-auto rounded-2xl p-5 text-cream-50"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-100">
                <Camera className="h-4 w-4 text-amber-300" />
                <span>好友同屏合拍拍立得</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={captureLiveFrame}
                  title="重新抓取当前 3D 视角画面"
                  className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] text-cream-100 hover:bg-white/20"
                >
                  <RefreshCw className="h-3 w-3" />
                  重拍
                </button>
                <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-cream-200/70 hover:bg-white/10">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 拍立得相纸预览 */}
            <div className="mt-3.5 rounded-xl bg-[#fcf7ec] p-3.5 text-[#2d2119] shadow-2xl">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-night-900">
                {shot ? (
                  <img
                    src={shot}
                    alt="3D 合拍实时画面"
                    className="h-full w-full object-cover"
                    style={{ filter: activeFilter.css }}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-cream-200/60">正在冲洗 3D 画面…</div>
                )}
                <span className="absolute bottom-2 right-2.5 rounded bg-black/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                  {new Date().toLocaleDateString('zh-CN')}
                </span>
              </div>
              <div className="mt-3 space-y-1">
                <input
                  type="text"
                  maxLength={32}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-md bg-transparent px-1 py-0.5 text-sm font-bold text-[#2d2119] outline-none ring-1 ring-transparent focus:bg-black/5 focus:ring-amber-400/50"
                />
                <div className="flex items-center justify-between px-1 text-[11px] text-[#7c5d45]">
                  <span className="flex items-center gap-1 truncate">
                    <Users className="h-3 w-3 shrink-0" />
                    {occupants.length} 人同频 · {THEME_NAMES[theme] ?? theme}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-amber-700">FOCUSTOWN 3D</span>
                </div>
              </div>
            </div>

            {/* 胶片滤镜切换 */}
            <div className="mt-3 flex items-center gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`flex-1 rounded-xl py-1.5 text-xs font-medium transition ${
                    filter === f.id
                      ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/60'
                      : 'bg-white/8 text-cream-200/75 hover:bg-white/15'
                  }`}
                >
                  <Sparkles className="mr-1 inline h-3 w-3" />
                  {f.label}
                </button>
              ))}
            </div>

            <button
              id="btn-download-polaroid"
              onClick={downloadPolaroid}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-night-900 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 active:scale-[0.99]"
            >
              <Download className="h-4 w-4" />
              保存高清合拍拍立得 PNG（适合小红书/朋友圈）
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
