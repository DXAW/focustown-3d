'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uid } from '@/lib/utils';

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  rewarded?: boolean;
  pomodoros?: number;
  minutes?: number;
  tip?: string;
}

export interface SavedStudyPlan {
  planTitle: string;
  summary: string;
  engine: 'gemini' | 'openai' | 'builtin';
  dailyPomodoros: number;
  phases: { phase: string; dayRange: string; focus: string }[];
  todayTasks: { title: string; pomodoros: number; minutes: number; tip: string }[];
  coachTip: string;
  createdAt: string;
}

interface TodoState {
  open: boolean;
  items: TodoItem[];
  activePlan: SavedStudyPlan | null;
  setOpen: (o: boolean) => void;
  add: (text: string, pomodoros?: number) => void;
  importPlanTasks: (plan: Omit<SavedStudyPlan, 'createdAt'>) => void;
  setActivePlan: (plan: SavedStudyPlan | null) => void;
  toggle: (id: string) => { justCompleted: boolean; needsReward: boolean };
  remove: (id: string) => void;
  clearDone: () => void;
  hydrateTodos: (items?: TodoItem[], activePlan?: SavedStudyPlan | null) => void;
  resetTodos: () => void;
}

const DEFAULT_TODOS: TodoItem[] = [
  { id: 'todo-welcome', text: '选一个喜欢的座位，开启第一轮番茄钟', done: false, pomodoros: 1, minutes: 25 },
];

export const useTodoStore = create<TodoState>()(
  persist(
    (set, get) => ({
      open: false,
      items: DEFAULT_TODOS,
      activePlan: null,
      setOpen: (open) => set({ open }),
      add: (text, pomodoros = 1) => {
        const cleaned = text.trim().slice(0, 60);
        if (!cleaned) return;
        const p = Math.max(1, Math.min(8, pomodoros));
        set({
          items: [{ id: uid('td'), text: cleaned, done: false, pomodoros: p, minutes: p * 25 }, ...get().items].slice(0, 60),
        });
      },
      importPlanTasks: (plan) => {
        const createdAt = new Date().toISOString();
        const incoming: TodoItem[] = plan.todayTasks.map((t) => ({
          id: uid('td'),
          text: t.title.slice(0, 60),
          done: false,
          pomodoros: t.pomodoros,
          minutes: t.minutes,
          tip: t.tip,
        }));
        const existing = get().items.filter((i) => i.id !== 'todo-welcome');
        set({
          activePlan: { ...plan, createdAt },
          items: [...incoming, ...existing].slice(0, 60),
        });
      },
      setActivePlan: (activePlan) => set({ activePlan }),
      toggle: (id) => {
        let justCompleted = false;
        let needsReward = false;
        const next = get().items.map((it) => {
          if (it.id !== id) return it;
          const done = !it.done;
          if (done) {
            justCompleted = true;
            if (!it.rewarded) needsReward = true;
          }
          return { ...it, done, rewarded: it.rewarded || done };
        });
        set({ items: next });
        return { justCompleted, needsReward };
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      clearDone: () => set({ items: get().items.filter((i) => !i.done) }),
      hydrateTodos: (items, activePlan) =>
        set((prev) => ({
          items: Array.isArray(items) && items.length ? items : prev.items,
          activePlan: activePlan !== undefined ? activePlan : prev.activePlan,
        })),
      resetTodos: () => set({ items: DEFAULT_TODOS, activePlan: null }),
    }),
    { name: 'focustown-todos-v2', partialize: (s) => ({ items: s.items, activePlan: s.activePlan }) },
  ),
);
