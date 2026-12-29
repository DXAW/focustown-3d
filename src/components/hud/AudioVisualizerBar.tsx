'use client';
import { useEffect, useRef } from 'react';
import { useAudioStore } from '@/stores/useAudioStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { getAudioEngine } from '@/lib/audioEngine';

const BAR_COUNT = 44;

/** 极简治愈系底部悬浮白色声波频谱条（呼应氛围窗景播放器美学，实时接入 Web Audio AnalyserNode） */
export function AudioVisualizerBar() {
  const enabled = useAudioStore((s) => s.enabled);
  const musicOn = useAudioStore((s) => s.musicOn);
  const pureMode = useRoomStore((s) => s.pureMode);
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const visible = (enabled && musicOn) || cameraMode === 'vista';

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = new Uint8Array(64);
    let raf = 0;

    const draw = (ts: number) => {
      const t = ts * 0.0022;
      const eng = getAudioEngine();
      const hasLive = !!(enabled && musicOn && eng?.analyser);
      if (hasLive && eng?.analyser) {
        eng.analyser.getByteFrequencyData(data);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const gap = w / BAR_COUNT;
      const barW = Math.max(2.5, gap * 0.48);

      for (let i = 0; i < BAR_COUNT; i++) {
        // 中间饱满、两侧自然衰减的优雅钟形包络
        const norm = i / (BAR_COUNT - 1);
        const bell = Math.sin(norm * Math.PI);
        let amp = 0.08;
        if (hasLive) {
          const bin = Math.min(data.length - 1, Math.floor(norm * 36) + 1);
          amp = Math.max(0.08, (data[bin] / 255) * (0.45 + bell * 0.7));
        } else {
          // 窗景静谧模式下呈极其轻柔的呼吸微律动
          amp = (0.1 + 0.14 * Math.abs(Math.sin(t + i * 0.35))) * (0.3 + bell * 0.85);
        }
        const barH = Math.max(3, amp * (h - 4));
        const x = i * gap + (gap - barW) / 2;
        const y = h - barH;

        ctx.fillStyle = hasLive ? `rgba(255,250,242,${0.48 + bell * 0.44})` : `rgba(255,250,242,${0.22 + bell * 0.25})`;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, barW / 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [visible, enabled, musicOn]);

  if (!visible || pureMode) return null;

  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-20 hidden -translate-x-1/2 xl:block">
      <canvas ref={canvasRef} width={300} height={36} className="opacity-85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]" />
    </div>
  );
}
