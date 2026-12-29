'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '@/stores/useRoomStore';

export function ToastLayer() {
  const toasts = useRoomStore((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed left-1/2 top-16 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.94 }}
            className="glass-panel flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-cream-50"
          >
            {t.emoji ? <span>{t.emoji}</span> : null}
            <span>{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
