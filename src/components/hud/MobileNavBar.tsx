'use client';
import { Shirt, Volume2, VolumeX, CheckSquare, Trophy, BarChart3, Cat, Settings } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { useUserStore } from '@/stores/useUserStore';
import { dayKey } from '@/lib/utils';
import type { PetKind } from '@/types';

/** 移动端专属底部浮岛导航栏（仅 < 768px 显示），避免顶部按钮拥挤换行遮挡 3D 场景 */
export function MobileNavBar() {
  const room = useRoomStore();
  const audioEnabled = useAudioStore((s) => s.enabled);
  const todoOpen = useTodoStore((s) => s.open);
  const setTodoOpen = useTodoStore((s) => s.setOpen);
  const todoRemaining = useTodoStore((s) => s.items.filter((i) => !i.done).length);
  const lastCheckInDate = useUserStore((s) => s.lastCheckInDate);

  if (room.pureMode) return null;
  const canCheckIn = lastCheckInDate !== dayKey(new Date());

  const closeOverlays = () => {
    room.setAudioOpen(false);
    setTodoOpen(false);
    room.setWardrobeOpen(false);
    room.setPanel(null);
    room.openPetChat(null);
  };

  return (
    <nav className="glass-panel pointer-events-auto fixed bottom-3 left-3 right-3 z-30 flex items-center justify-around rounded-2xl px-1 py-1.5 text-[10px] text-cream-100 md:hidden">
      <NavBtn
        label="宠物"
        active={!!room.petChat}
        onClick={() => {
          const openNow = !room.petChat;
          closeOverlays();
          if (openNow) {
            const prop = useUserStore.getState().avatar.deskProp;
            const kind: PetKind =
              prop === 'shiba' || prop === 'bunny' || prop === 'cat_figurine' || prop === 'orange_cat' ? prop : 'orange_cat';
            room.openPetChat(kind);
          }
        }}
      >
        <Cat className="h-4 w-4 text-amber-200" />
      </NavBtn>
      <NavBtn
        label="衣橱"
        active={room.wardrobeOpen}
        onClick={() => {
          const next = !room.wardrobeOpen;
          closeOverlays();
          room.setWardrobeOpen(next);
        }}
      >
        <Shirt className="h-4 w-4" />
      </NavBtn>
      <NavBtn
        label="声音"
        active={room.audioOpen}
        onClick={() => {
          const next = !room.audioOpen;
          closeOverlays();
          room.setAudioOpen(next);
        }}
      >
        {audioEnabled ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4" />}
      </NavBtn>
      <NavBtn
        label="待办"
        active={todoOpen}
        dot={todoRemaining > 0}
        onClick={() => {
          const next = !todoOpen;
          closeOverlays();
          setTodoOpen(next);
        }}
      >
        <CheckSquare className="h-4 w-4" />
      </NavBtn>
      <NavBtn
        label="签到"
        active={room.panel === 'quests'}
        dot={canCheckIn}
        onClick={() => {
          closeOverlays();
          room.setPanel('quests');
        }}
      >
        <Trophy className="h-4 w-4" />
      </NavBtn>
      <NavBtn
        label="统计"
        active={room.panel === 'stats' || room.panel === 'bookshelf'}
        onClick={() => {
          closeOverlays();
          room.setPanel('stats');
        }}
      >
        <BarChart3 className="h-4 w-4" />
      </NavBtn>
      <NavBtn
        label="设置"
        active={room.panel === 'settings'}
        onClick={() => {
          closeOverlays();
          room.setPanel('settings');
        }}
      >
        <Settings className="h-4 w-4" />
      </NavBtn>
    </nav>
  );
}

function NavBtn({
  children,
  label,
  active,
  dot,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
  dot?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition ${
        active ? 'bg-amber-400/25 text-amber-200' : 'text-cream-200/80 hover:bg-white/10'
      }`}
    >
      {children}
      <span>{label}</span>
      {dot && <span className="absolute right-1.5 top-1 h-1.5 w-1.5 rounded-full bg-amber-400" />}
    </button>
  );
}
