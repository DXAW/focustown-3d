'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Coffee, Check, Lock, RotateCw, Sparkles } from 'lucide-react';
import { useRoomStore, wardrobeSpin } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import {
  CATEGORY_LABELS,
  HAIR_COLORS,
  OUTFIT_COLORS,
  OUTFIT_PRESETS,
  SHOP_ITEMS,
  SKIN_COLORS,
  itemId,
  type ShopCategory,
  type ShopItem,
} from '@/constants/shopItems';
import type { AvatarConfig, ThemeId } from '@/types';
import { playChime } from '@/lib/audioEngine';

const CATEGORIES: ShopCategory[] = ['hairStyle', 'headwear', 'eyewear', 'outfit', 'deskProp', 'theme'];

/**
 * 右侧 3D 换装间与商店抽屉（SPEC §3.1 & §4.3）
 * 打开时相机平滑拉近至 wardrobe 近景视角；支持未解锁物品 3D 实时试穿、拖动旋转查看背面、消耗咖啡豆解锁。
 */
export function WardrobeDrawer() {
  const open = useRoomStore((s) => s.wardrobeOpen);
  const setWardrobeOpen = useRoomStore((s) => s.setWardrobeOpen);
  const setCamera = useRoomStore((s) => s.setCamera);
  const setPreviewAvatar = useRoomStore((s) => s.setPreviewAvatar);
  const theme = useRoomStore((s) => s.theme);
  const setTheme = useRoomStore((s) => s.setTheme);
  const mySeat = useRoomStore((s) => s.mySeat);

  const avatar = useUserStore((s) => s.avatar);
  const setAvatar = useUserStore((s) => s.setAvatar);
  const setPreferredTheme = useUserStore((s) => s.setPreferredTheme);
  const beans = useUserStore((s) => s.beans);
  const unlocked = useUserStore((s) => s.unlocked);
  const purchase = useUserStore((s) => s.purchase);

  const [cat, setCat] = useState<ShopCategory>('headwear');
  const [draft, setDraft] = useState<AvatarConfig>(avatar);
  const [tryingItem, setTryingItem] = useState<ShopItem | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(avatar);
      setTryingItem(null);
      wardrobeSpin.value = 0;
      if (mySeat === null) useRoomStore.getState().sitAt(4);
      setCamera('wardrobe');
    } else {
      setPreviewAvatar(null);
      wardrobeSpin.value = 0;
    }
  }, [open]);

  const close = () => {
    setWardrobeOpen(false);
    setPreviewAvatar(null);
    setCamera('overview');
  };

  const applyDraft = (next: AvatarConfig, lockedItem: ShopItem | null) => {
    setDraft(next);
    setPreviewAvatar(next);
    setTryingItem(lockedItem);
    // 如果所有槽位均已解锁，立即保存为正式装扮
    if (!lockedItem) {
      setAvatar(next);
    }
  };

  const onSelectItem = (item: ShopItem) => {
    if (item.comingSoon) {
      useRoomStore.getState().toast('该高级场景正在建设中，敬请期待 ✨', '🚧');
      return;
    }
    const isUnlocked = unlocked.includes(item.id) || item.price === 0;
    if (item.category === 'theme') {
      if (isUnlocked) {
        setTheme(item.value as ThemeId);
        setPreferredTheme(item.value as ThemeId);
        playChime('pop');
      } else {
        setTryingItem(item);
      }
      return;
    }
    const next = { ...draft, [item.category]: item.value } as AvatarConfig;
    applyDraft(next, isUnlocked ? null : item);
    playChime('pop');
  };

  const onBuy = () => {
    if (!tryingItem) return;
    if (beans < tryingItem.price) {
      useRoomStore.getState().toast(`咖啡豆不足（还差 ${tryingItem.price - beans} 豆），专注一会儿再来吧 ☕`, '☕');
      return;
    }
    const ok = purchase(tryingItem.id, tryingItem.price);
    if (!ok) return;
    if (tryingItem.category === 'theme') {
      setTheme(tryingItem.value as ThemeId);
      setPreferredTheme(tryingItem.value as ThemeId);
    } else {
      setAvatar(draft);
    }
    setTryingItem(null);
    playChime('complete');
    useRoomStore.getState().toast(`已解锁「${tryingItem.name}」并穿戴上啦！`, '🎉');
  };

  const onColor = (field: 'skinColor' | 'hairColor' | 'outfitColor', color: string) => {
    const next = { ...draft, [field]: color };
    setDraft(next);
    setPreviewAvatar(next);
    if (!tryingItem) setAvatar(next);
  };

  const items = SHOP_ITEMS.filter((i) => i.category === cat);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 flex h-[52vh] flex-col rounded-2xl p-4 text-cream-50 md:bottom-4 md:left-auto md:right-4 md:top-16 md:h-auto md:w-[340px]"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">衣橱与装扮商店</h2>
              <p className="flex items-center gap-1 text-[11px] text-cream-200/70">
                <RotateCw className="h-3 w-3" />
                拖动画面可旋转角色查看背面
              </p>
            </div>
            <button onClick={close} className="rounded-lg p-1.5 text-cream-200/80 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 咖啡豆余额 */}
          <div className="mt-3 flex items-center justify-between rounded-xl bg-amber-400/15 px-3 py-2 text-xs ring-1 ring-amber-300/30">
            <span className="flex items-center gap-1.5 font-semibold text-amber-200">
              <Coffee className="h-4 w-4" />
              咖啡豆余额
            </span>
            <span className="font-mono text-base font-extrabold text-amber-100">{beans}</span>
          </div>

          {/* 一键主题穿搭试穿 */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {OUTFIT_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  const next = { ...draft, ...p.config };
                  setDraft(next);
                  setPreviewAvatar(next);
                  setTryingItem(null);
                  // 保存已解锁部分，未解锁部分保持 3D 实时试穿预览
                  playChime('pop');
                  useRoomStore.getState().toast(`正在试穿套装「${p.name}」✨`, p.emoji);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-white/8 px-2 py-1.5 text-left text-[11px] hover:bg-amber-400/20"
                title={p.desc}
              >
                <span>{p.emoji}</span>
                <span className="truncate font-semibold text-cream-100">{p.name}</span>
              </button>
            ))}
          </div>

          {/* 分类 Tab */}
          <div className="mt-2.5 grid grid-cols-3 gap-1">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-lg px-2 py-1.5 text-center text-xs font-medium transition ${
                  cat === c ? 'bg-cream-100 text-night-900' : 'bg-white/8 text-cream-200/80 hover:bg-white/15'
                }`}
              >
                {CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>

          {/* 免费调色板（按分类展示） */}
          {(cat === 'hairStyle' || cat === 'outfit') && (
            <div className="mt-2.5 space-y-2 rounded-xl bg-black/20 p-2.5">
              {cat === 'hairStyle' && (
                <>
                  <ColorRow label="发色" colors={HAIR_COLORS} value={draft.hairColor} onChange={(c) => onColor('hairColor', c)} />
                  <ColorRow label="肤色" colors={SKIN_COLORS} value={draft.skinColor} onChange={(c) => onColor('skinColor', c)} />
                </>
              )}
              {cat === 'outfit' && (
                <ColorRow label="配色" colors={OUTFIT_COLORS} value={draft.outfitColor} onChange={(c) => onColor('outfitColor', c)} />
              )}
            </div>
          )}

          {/* 物品网格 */}
          <div className="mt-3 grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pr-0.5">
            {items.map((item) => {
              const owned = unlocked.includes(item.id) || item.price === 0;
              const selected =
                item.category === 'theme'
                  ? theme === item.value
                  : draft[item.category as keyof AvatarConfig] === item.value;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectItem(item)}
                  className={`relative flex flex-col items-center rounded-xl p-3 text-center transition ${
                    selected
                      ? 'bg-amber-400/25 ring-2 ring-amber-300'
                      : 'bg-white/8 hover:bg-white/14'
                  } ${item.comingSoon ? 'opacity-60' : ''}`}
                >
                  <span className="text-2xl">{item.emoji}</span>
                  <span className="mt-1 text-xs font-semibold text-cream-50">{item.name}</span>
                  <div className="mt-1 flex items-center gap-1 text-[11px]">
                    {item.comingSoon ? (
                      <span className="text-cream-200/60">敬请期待</span>
                    ) : owned ? (
                      <span className="flex items-center gap-0.5 text-emerald-300">
                        <Check className="h-3 w-3" />
                        已拥有
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5 font-mono text-amber-200">
                        <Lock className="h-3 w-3" />
                        {item.price} 豆
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 底部试穿结算栏 */}
          {tryingItem ? (
            <div className="mt-3 rounded-xl bg-amber-400/20 p-3 ring-1 ring-amber-300/40">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 font-semibold text-amber-100">
                  <Sparkles className="h-3.5 w-3.5" />
                  正在试穿：{tryingItem.name}
                </span>
                <span className="font-mono font-bold text-amber-200">{tryingItem.price} 豆</span>
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={onBuy}
                  className="flex-1 rounded-lg bg-amber-400 py-2 text-xs font-bold text-night-900 hover:bg-amber-300"
                >
                  消耗 {tryingItem.price} 咖啡豆解锁
                </button>
                <button
                  onClick={() => {
                    setDraft(avatar);
                    setPreviewAvatar(avatar);
                    setTryingItem(null);
                  }}
                  className="rounded-lg bg-white/10 px-3 py-2 text-xs text-cream-100 hover:bg-white/20"
                >
                  取消
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={close}
              className="mt-3 w-full rounded-xl bg-cream-100 py-2.5 text-sm font-bold text-night-900 hover:bg-white"
            >
              完成换装 · 返回自习室
            </button>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function ColorRow({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-8 shrink-0 text-[11px] text-cream-200/75">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            style={{ backgroundColor: c }}
            aria-label={c}
            className={`h-5 w-5 rounded-full border transition ${
              value === c ? 'scale-110 border-white ring-2 ring-amber-300' : 'border-white/30 hover:scale-105'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
