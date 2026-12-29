'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Sparkles, Search, Link2, Shirt } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { sendReaction } from '@/lib/useRoomRuntime';
import { clamp } from '@/lib/utils';

/** 点击 3D 角色弹出的无打扰轻互动菜单（SPEC §4.1） */
export function OccupantMenu() {
  const menu = useRoomStore((s) => s.menu);
  const openMenu = useRoomStore((s) => s.openMenu);
  const setCamera = useRoomStore((s) => s.setCamera);
  const setWardrobeOpen = useRoomStore((s) => s.setWardrobeOpen);
  const selfId = useUserStore((s) => s.userId);
  const occupants = useSeatedOccupants();

  const target = menu ? occupants.find((o) => o.userId === menu.userId) : null;
  const isSelf = target?.userId === selfId;

  const left = menu && typeof window !== 'undefined' ? clamp(menu.x - 105, 12, window.innerWidth - 224) : 0;
  const top = menu && typeof window !== 'undefined' ? clamp(menu.y - 140, 64, window.innerHeight - 210) : 0;

  return (
    <AnimatePresence>
      {menu && target && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          style={{ left, top }}
          className="glass-panel pointer-events-auto fixed z-40 w-[210px] rounded-2xl p-2.5 text-cream-50"
        >
          <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5 text-xs">
            <span className="truncate font-bold text-amber-200">
              {target.region} {target.nickname}
            </span>
            <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-cream-200">
              {target.statusTag}
            </span>
          </div>

          <div className="space-y-1 text-xs">
            {!isSelf ? (
              <>
                <MenuBtn
                  icon={<Coffee className="h-3.5 w-3.5 text-amber-300" />}
                  label="☕ 送一杯冰美式"
                  onClick={() => {
                    sendReaction(target.userId, 'coffee');
                    openMenu(null);
                  }}
                />
                <MenuBtn
                  icon={<Sparkles className="h-3.5 w-3.5 text-amber-200" />}
                  label="✨ 拍一拍加油"
                  onClick={() => {
                    sendReaction(target.userId, 'cheer');
                    openMenu(null);
                  }}
                />
                {target.isBot && (
                  <MenuBtn
                    icon={<Link2 className="h-3.5 w-3.5 text-emerald-300" />}
                    label="🌈 同频连线 (1.5x豆)"
                    onClick={() => {
                      sendReaction(target.userId, 'team');
                      openMenu(null);
                    }}
                  />
                )}
              </>
            ) : (
              <MenuBtn
                icon={<Shirt className="h-3.5 w-3.5 text-amber-300" />}
                label="更换装扮与桌搭"
                onClick={() => {
                  openMenu(null);
                  setWardrobeOpen(true);
                }}
              />
            )}
            <MenuBtn
              icon={<Search className="h-3.5 w-3.5 text-sky-300" />}
              label="🔍 拉近看看"
              onClick={() => setCamera('focus_character', target.userId)}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MenuBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left font-medium text-cream-50 transition hover:bg-white/15"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
