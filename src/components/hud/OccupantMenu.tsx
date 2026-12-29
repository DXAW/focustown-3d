'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, Sparkles, Search, Link2, Shirt, Send } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { sendReaction } from '@/lib/useRoomRuntime';
import { clamp } from '@/lib/utils';

const QUICK_NOTES = ['一起冲完这轮！', '辛苦啦喝口水', '加油必上岸！'];

/** 点击 3D 角色弹出的无打扰轻互动菜单（含静音传纸条） */
export function OccupantMenu() {
  const menu = useRoomStore((s) => s.menu);
  const openMenu = useRoomStore((s) => s.openMenu);
  const setCamera = useRoomStore((s) => s.setCamera);
  const setWardrobeOpen = useRoomStore((s) => s.setWardrobeOpen);
  const selfId = useUserStore((s) => s.userId);
  const occupants = useSeatedOccupants();
  const [noteText, setNoteText] = useState('');

  const target = menu ? occupants.find((o) => o.userId === menu.userId) : null;
  const isSelf = target?.userId === selfId;

  const left = menu && typeof window !== 'undefined' ? clamp(menu.x - 115, 12, window.innerWidth - 256) : 0;
  const top = menu && typeof window !== 'undefined' ? clamp(menu.y - 160, 64, window.innerHeight - 310) : 0;

  const sendNote = (msg: string) => {
    if (!target) return;
    const clean = msg.trim().slice(0, 20);
    if (!clean) return;
    sendReaction(target.userId, 'note', clean);
    setNoteText('');
    openMenu(null);
  };

  return (
    <AnimatePresence>
      {menu && target && (
        <motion.div
          id="occupant-menu-popover"
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          style={{ left, top }}
          className="glass-panel pointer-events-auto fixed z-40 w-[238px] rounded-2xl p-2.5 text-cream-50"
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

                {/* 静音传纸条（限 20 字，无打扰微社交） */}
                <div className="mt-1.5 rounded-xl bg-white/[0.06] p-2">
                  <div className="mb-1 text-[10px] font-semibold text-amber-200/85">💌 递静音小纸条（限 20 字）</div>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {QUICK_NOTES.map((preset) => (
                      <button
                        key={preset}
                        onClick={() => sendNote(preset)}
                        className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-cream-100 transition hover:bg-amber-400/25 hover:text-amber-100"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendNote(noteText);
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      id="input-silent-note"
                      type="text"
                      maxLength={20}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="写句轻声鼓励…"
                      className="min-w-0 flex-1 rounded-lg bg-black/30 px-2 py-1 text-[11px] text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300/60"
                    />
                    <button
                      type="submit"
                      aria-label="递出纸条"
                      className="rounded-lg bg-amber-400 p-1.5 text-night-900 transition hover:bg-amber-300"
                    >
                      <Send className="h-3 w-3" />
                    </button>
                  </form>
                </div>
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
