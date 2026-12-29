'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusSessionRecord, TimerMode } from '@/types';
import { useUserStore } from './useUserStore';
import { useRoomStore } from './useRoomStore';
import { useAudioStore } from './useAudioStore';
import { calcBeans, uid } from '@/lib/utils';
import { selectAllOccupants } from './selectors';
import { playChime } from '@/lib/audioEngine';

export type TimerPhase = 'idle' | 'focus' | 'break';

export interface ReceiptData {
  record: FocusSessionRecord;
  full: boolean;
  bookTitle?: string;
  demo: boolean;
}

export const PRESETS: { label: string; focus: number; brk: number }[] = [
  { label: '25/5', focus: 25, brk: 5 },
  { label: '45/10', focus: 45, brk: 10 },
  { label: '50/10', focus: 50, brk: 10 },
];

interface TimerState {
  mode: TimerMode;
  focusMin: number;
  breakMin: number;
  demo: boolean; // 5 秒演示模式
  phase: TimerPhase;
  paused: boolean;
  endsAt: number | null;
  remainingMs: number; // 暂停时剩余
  elapsedMs: number; // 已累计专注（不含当前段）
  segStart: number | null;
  taskNote: string;
  bookId: string | null;
  distractions: number;
  receipt: ReceiptData | null;
  distractNotice: number | null; // 分心提醒的时间戳

  setMode: (m: TimerMode) => void;
  setDurations: (focus: number, brk: number) => void;
  setDemo: (d: boolean) => void;
  setTaskNote: (t: string) => void;
  setBookId: (id: string | null) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  skipBreak: () => void;
  endBreak: () => void;
  tick: () => void;
  addDistraction: () => void;
  clearDistractNotice: () => void;
  closeReceipt: () => void;
  getFocusElapsed: () => number;
}

const focusDurationMs = (s: Pick<TimerState, 'demo' | 'focusMin'>) => (s.demo ? 5000 : s.focusMin * 60000);
const breakDurationMs = (s: Pick<TimerState, 'demo' | 'breakMin'>) => (s.demo ? 5000 : s.breakMin * 60000);

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => {
      const completeFocus = (full: boolean) => {
        const s = get();
        const elapsed = s.getFocusElapsed();
        // 演示模式按完整 25 分钟周期结算，便于体验奖励流程
        const minutes = s.demo ? (full ? 25 : 0) : Math.floor(elapsed / 60000);
        const user = useUserStore.getState();
        const room = useRoomStore.getState();
        const others = selectAllOccupants(room).filter((o) => o.userId !== user.userId);
        const teamBoost =
          !!room.teamId && others.some((o) => o.teamGroupId === room.teamId && o.focusState === 'focusing');

        const next: Partial<TimerState> = {
          paused: false,
          elapsedMs: 0,
          segStart: null,
        };
        if (s.mode !== 'stopwatch' && full) {
          next.phase = 'break';
          next.endsAt = Date.now() + breakDurationMs(s);
        } else {
          next.phase = 'idle';
          next.endsAt = null;
        }

        if (minutes >= 1) {
          const beans = calcBeans(minutes, teamBoost);
          const record: FocusSessionRecord = {
            id: uid('fs'),
            userId: user.userId,
            mode: s.mode,
            statusTag: user.statusTag,
            taskNote: s.taskNote || undefined,
            bookId: s.mode === 'reading' ? s.bookId ?? undefined : undefined,
            durationMinutes: minutes,
            beansEarned: beans,
            roomTheme: room.theme,
            completedAt: new Date().toISOString(),
            distractions: s.distractions,
            teamBoost,
          };
          user.addSession(record);
          user.addBeans(beans);
          user.addPetBond(5);
          room.triggerCelebration();
          room.pulsePet();
          const book = record.bookId ? user.books.find((b) => b.id === record.bookId) : undefined;
          if (book) user.updateBook(book.id, { totalFocusMinutes: book.totalFocusMinutes + minutes });
          next.receipt = { record, full, bookTitle: book?.title, demo: s.demo };
        } else {
          room.toast('本轮不足 1 分钟，未计入记录，没关系～', '🍃');
        }
        next.distractions = 0;
        set(next);
        const chimeStyle = useAudioStore.getState().chimeStyle ?? 'singing_bowl';
        playChime(full ? 'complete' : 'soft', chimeStyle);
      };

      return {
        mode: 'pomodoro',
        focusMin: 25,
        breakMin: 5,
        demo: false,
        phase: 'idle',
        paused: false,
        endsAt: null,
        remainingMs: 0,
        elapsedMs: 0,
        segStart: null,
        taskNote: '',
        bookId: null,
        distractions: 0,
        receipt: null,
        distractNotice: null,

        setMode: (mode) => get().phase === 'idle' && set({ mode }),
        setDurations: (focusMin, breakMin) => set({ focusMin, breakMin }),
        setDemo: (demo) => set({ demo }),
        setTaskNote: (taskNote) => set({ taskNote: taskNote.slice(0, 40) }),
        setBookId: (bookId) => set({ bookId }),
        getFocusElapsed: () => {
          const s = get();
          if (s.phase !== 'focus') return 0;
          return s.elapsedMs + (s.paused || !s.segStart ? 0 : Date.now() - s.segStart);
        },
        start: () => {
          const s = get();
          const now = Date.now();
          set({
            phase: 'focus',
            paused: false,
            segStart: now,
            elapsedMs: 0,
            distractions: 0,
            endsAt: s.mode === 'stopwatch' ? null : now + focusDurationMs(s),
          });
          playChime('start');
        },
        pause: () => {
          const s = get();
          if (s.paused || s.phase === 'idle') return;
          set({
            paused: true,
            remainingMs: s.endsAt ? s.endsAt - Date.now() : 0,
            elapsedMs: s.phase === 'focus' ? s.getFocusElapsed() : s.elapsedMs,
            segStart: null,
          });
        },
        resume: () => {
          const s = get();
          if (!s.paused) return;
          const now = Date.now();
          set({ paused: false, segStart: now, endsAt: s.mode === 'stopwatch' && s.phase === 'focus' ? null : now + s.remainingMs });
        },
        stop: () => {
          const s = get();
          if (s.phase === 'focus') completeFocus(s.mode === 'stopwatch');
          else set({ phase: 'idle', endsAt: null, paused: false });
        },
        skipBreak: () => get().start(),
        endBreak: () => set({ phase: 'idle', endsAt: null, paused: false }),
        tick: () => {
          const s = get();
          if (s.paused || !s.endsAt) return;
          if (Date.now() < s.endsAt) return;
          if (s.phase === 'focus') completeFocus(true);
          else if (s.phase === 'break') {
            set({ phase: 'idle', endsAt: null });
            playChime('soft');
            useRoomStore.getState().toast('休息结束啦，准备好下一轮了吗？', '🌱');
          }
        },
        addDistraction: () => set({ distractions: get().distractions + 1, distractNotice: Date.now() }),
        clearDistractNotice: () => set({ distractNotice: null }),
        closeReceipt: () => set({ receipt: null }),
      };
    },
    {
      name: 'focustown-timer',
      partialize: (s) => ({ mode: s.mode, focusMin: s.focusMin, breakMin: s.breakMin, taskNote: s.taskNote, bookId: s.bookId }),
    },
  ),
);
