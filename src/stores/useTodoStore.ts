'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uid } from '@/lib/utils';

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  rewarded?: boolean;
}

interface TodoState {
  open: boolean;
  items: TodoItem[];
  setOpen: (o: boolean) => void;
  add: (text: string) => void;
  toggle: (id: string) => { justCompleted: boolean; needsReward: boolean };
  remove: (id: string) => void;
  clearDone: () => void;
}

export const useTodoStore = create<TodoState>()(
  persist(
    (set, get) => ({
      open: false,
      items: [
        { id: 'todo-welcome', text: '选一个喜欢的座位，开启第一轮番茄钟', done: false },
      ],
      setOpen: (open) => set({ open }),
      add: (text) => {
        const cleaned = text.trim().slice(0, 50);
        if (!cleaned) return;
        set({ items: [{ id: uid('td'), text: cleaned, done: false }, ...get().items].slice(0, 50) });
      },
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
    }),
    { name: 'focustown-todos', partialize: (s) => ({ items: s.items }) },
  ),
);
