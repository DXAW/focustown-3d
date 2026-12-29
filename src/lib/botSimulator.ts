import type { AvatarConfig, DeskProp, Eyewear, HairStyle, Headwear, Outfit, RoomOccupant } from '@/types';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_COLORS, STATUS_TAGS } from '@/constants/shopItems';

/**
 * 冷启动虚拟陪伴角色（Ambient Bots）
 * 每个 Bot 拥有真实感的番茄钟周期（25/5、45/10、50/10），错峰运行。
 */
const BOT_NAMES = [
  '小鹿', '芝士年糕', '阿晴', '豆豆', 'Momo', '早睡失败', '柚子', '考研上岸版', '一颗栗子', 'Leo',
  '海盐', '饭团', '十一', 'Yuki', '橘猫饲养员', '晚星', '布丁', '雾岛',
];
const REGIONS = ['🇨🇳', '🇨🇳', '🇨🇳', '🇯🇵', '🇰🇷', '🇸🇬', '🇺🇸', '🇬🇧', '🇨🇦', ''];
const HAIRS: HairStyle[] = ['short', 'bun', 'bob', 'curly'];
const HEADWEARS: Headwear[] = ['none', 'none', 'beret', 'headphones', 'bear_ears', 'cat_ears', 'beanie', 'bucket_hat'];
const EYEWEARS: Eyewear[] = ['none', 'none', 'round_glasses', 'sunglasses'];
const OUTFITS: Outfit[] = ['hoodie', 'cardigan', 'shirt', 'sweater'];
const PROPS: DeskProp[] = ['coffee', 'cat_figurine', 'succulent', 'orange_cat', 'lamp', 'shiba', 'bunny', 'matcha', 'vinyl'];
const CYCLES = [
  [25, 5],
  [45, 10],
  [50, 10],
];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function randomAvatar(): AvatarConfig {
  return {
    skinColor: pick(SKIN_COLORS),
    hairStyle: pick(HAIRS),
    hairColor: pick(HAIR_COLORS),
    headwear: pick(HEADWEARS),
    eyewear: Math.random() < 0.15 ? 'sunglasses' : pick(EYEWEARS.filter((e) => e !== 'sunglasses')),
    outfit: pick(OUTFITS),
    outfitColor: pick(OUTFIT_COLORS),
    deskProp: pick(PROPS),
  };
}

export interface BotMeta {
  focusMin: number;
  breakMin: number;
}
const botMeta = new Map<string, BotMeta>();

export function createBot(seatIndex: number, usedNames: Set<string>): RoomOccupant {
  const name = pick(BOT_NAMES.filter((n) => !usedNames.has(n))) ?? pick(BOT_NAMES);
  usedNames.add(name);
  const [focusMin, breakMin] = pick(CYCLES);
  const id = `bot-${name}-${Math.random().toString(36).slice(2, 6)}`;
  botMeta.set(id, { focusMin, breakMin });
  // 随机相位：大部分处于专注中
  const focusing = Math.random() < 0.75;
  const remainMin = focusing ? 2 + Math.random() * (focusMin - 2) : 0.5 + Math.random() * breakMin;
  return {
    userId: id,
    nickname: name,
    seatIndex,
    statusTag: pick(STATUS_TAGS),
    focusState: focusing ? 'focusing' : 'break',
    timerEndsAt: Date.now() + remainMin * 60000,
    avatar: randomAvatar(),
    isBot: true,
    teamGroupId: null,
    region: pick(REGIONS),
  };
}

/** 推进所有 Bot 的番茄钟周期；返回 null 表示没有变化 */
export function stepBots(bots: RoomOccupant[], now = Date.now()): RoomOccupant[] | null {
  let changed = false;
  const next = bots.map((b) => {
    if (!b.timerEndsAt || now < b.timerEndsAt) return b;
    changed = true;
    const meta = botMeta.get(b.userId) ?? { focusMin: 25, breakMin: 5 };
    if (b.focusState === 'focusing') {
      return { ...b, focusState: 'break' as const, timerEndsAt: now + meta.breakMin * 60000 };
    }
    return {
      ...b,
      focusState: 'focusing' as const,
      timerEndsAt: now + meta.focusMin * 60000,
      statusTag: Math.random() < 0.2 ? pick(STATUS_TAGS) : b.statusTag,
    };
  });
  return changed ? next : null;
}

/** 系统默认一半的座位（4/8）已经有 NPC；真实在线人数增多时自动让出空位 */
export function targetBotCount(realSeatedCount: number, freeSeats: number, _selfSeated: boolean) {
  const halfSeats = 4; // 8 座默认 4 位 NPC
  const want = Math.max(0, halfSeats - Math.max(0, realSeatedCount - 1));
  return Math.max(0, Math.min(want, freeSeats));
}
