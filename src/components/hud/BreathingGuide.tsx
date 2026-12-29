'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind, X } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';

const STEPS = [
  { label: '缓缓吸气', sub: '用鼻子温柔吸满空气', sec: 4, scale: 1.38, color: 'from-emerald-300/40 to-amber-300/30' },
  { label: '轻柔屏息', sub: '感受片刻安静与放松', sec: 7, scale: 1.38, color: 'from-amber-300/40 to-sky-300/30' },
  { label: '慢慢呼气', sub: '放下肩颈紧绷，呼出疲惫', sec: 8, scale: 0.88, color: 'from-sky-300/35 to-emerald-300/25' },
];

/** 4-7-8 舒缓呼吸引导环（休息期或随时打开放松身心） */
export function BreathingGuide() {
  const open = useRoomStore((s) => s.breathingOpen);
  const setOpen = useRoomStore((s) => s.setBreathingOpen);
  const [stepIdx, setStepIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(STEPS[0].sec);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      setSecLeft(STEPS[0].sec);
      setCycles(0);
      return;
    }
    const id = setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setStepIdx((cur) => {
          const next = (cur + 1) % STEPS.length;
          if (next === 0) setCycles((c) => c + 1);
          setSecLeft(STEPS[next].sec);
          return next;
        });
        return 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [open]);

  const step = STEPS[stepIdx];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel relative flex w-full max-w-[340px] flex-col items-center rounded-3xl p-6 text-center text-cream-50"
          >
            <button onClick={() => setOpen(false)} className="absolute right-4 top-4 rounded-lg p-1.5 text-cream-200/75 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
              <Wind className="h-4 w-4" />
              4-7-8 舒缓呼吸引导
            </div>

            <div className="relative my-9 flex h-44 w-44 items-center justify-center">
              <motion.div
                animate={{ scale: step.scale }}
                transition={{ duration: step.sec, ease: 'easeInOut' }}
                className={`absolute inset-4 rounded-full bg-gradient-to-br ${step.color} blur-xl`}
              />
              <motion.div
                animate={{ scale: step.scale }}
                transition={{ duration: step.sec, ease: 'easeInOut' }}
                className="flex h-32 w-32 flex-col items-center justify-center rounded-full border border-white/25 bg-white/10 shadow-inner backdrop-blur-md"
              >
                <span className="font-mono text-3xl font-extrabold text-cream-50">{secLeft}</span>
                <span className="mt-0.5 text-xs font-semibold text-amber-200">{step.label}</span>
              </motion.div>
            </div>

            <p className="text-xs text-cream-200/85">{step.sub}</p>
            <div className="mt-4 text-[11px] text-cream-200/60">已完成 {cycles} 轮深呼吸 · 放松双肩与双眼</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
