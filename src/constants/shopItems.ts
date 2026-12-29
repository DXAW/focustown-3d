import type { AvatarConfig, ThemeId } from '@/types';

export type ShopCategory = 'hairStyle' | 'headwear' | 'eyewear' | 'outfit' | 'deskProp' | 'theme';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  value: string;
  name: string;
  emoji: string;
  price: number;
  comingSoon?: boolean;
  desc?: string;
}

export interface OutfitPreset {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  config: Partial<AvatarConfig>;
}

export const CATEGORY_LABELS: Record<ShopCategory, string> = {
  hairStyle: '发型',
  headwear: '头饰',
  eyewear: '眼镜',
  outfit: '服饰',
  deskProp: '宠物与桌搭',
  theme: '房间主题',
};

export const SHOP_ITEMS: ShopItem[] = [
  // 发型
  { id: 'hairStyle:short', category: 'hairStyle', value: 'short', name: '清爽短发', emoji: '💇', price: 0 },
  { id: 'hairStyle:bun', category: 'hairStyle', value: 'bun', name: '丸子头', emoji: '🍡', price: 60 },
  { id: 'hairStyle:bob', category: 'hairStyle', value: 'bob', name: '波波头', emoji: '🎀', price: 80 },
  { id: 'hairStyle:curly', category: 'hairStyle', value: 'curly', name: '羊毛卷', emoji: '🐑', price: 120 },
  // 头饰
  { id: 'headwear:none', category: 'headwear', value: 'none', name: '不戴', emoji: '⭕', price: 0 },
  { id: 'headwear:beret', category: 'headwear', value: 'beret', name: '贝雷帽', emoji: '🎨', price: 90 },
  { id: 'headwear:beanie', category: 'headwear', value: 'beanie', name: '冬日毛线帽', emoji: '🧶', price: 85 },
  { id: 'headwear:headphones', category: 'headwear', value: 'headphones', name: '头戴耳机', emoji: '🎧', price: 150 },
  { id: 'headwear:bear_ears', category: 'headwear', value: 'bear_ears', name: '小熊耳发箍', emoji: '🐻', price: 110 },
  { id: 'headwear:cat_ears', category: 'headwear', value: 'cat_ears', name: '小猫耳发箍', emoji: '🐱', price: 120 },
  { id: 'headwear:bucket_hat', category: 'headwear', value: 'bucket_hat', name: '渔夫帽', emoji: '👒', price: 100 },
  { id: 'headwear:astronaut', category: 'headwear', value: 'astronaut', name: '宇航员头盔', emoji: '👩‍🚀', price: 180 },
  // 眼镜
  { id: 'eyewear:none', category: 'eyewear', value: 'none', name: '不戴', emoji: '⭕', price: 0 },
  { id: 'eyewear:round_glasses', category: 'eyewear', value: 'round_glasses', name: '圆框眼镜', emoji: '👓', price: 70 },
  { id: 'eyewear:sunglasses', category: 'eyewear', value: 'sunglasses', name: '酷酷墨镜', emoji: '🕶️', price: 90 },
  // 服饰
  { id: 'outfit:hoodie', category: 'outfit', value: 'hoodie', name: '软糯卫衣', emoji: '🧥', price: 0 },
  { id: 'outfit:sweater', category: 'outfit', value: 'sweater', name: '围巾毛衣', emoji: '🧣', price: 130 },
  { id: 'outfit:cardigan', category: 'outfit', value: 'cardigan', name: '针织开衫', emoji: '🧶', price: 120 },
  { id: 'outfit:shirt', category: 'outfit', value: 'shirt', name: '学院衬衫', emoji: '👔', price: 100 },
  // 桌宠 & 桌面摆件（小橘猫默认赠送，可点击互动对话！）
  { id: 'deskProp:orange_cat', category: 'deskProp', value: 'orange_cat', name: '睡觉小橘猫(可对话)', emoji: '🐈', price: 0 },
  { id: 'deskProp:shiba', category: 'deskProp', value: 'shiba', name: '柴犬小柴(可对话)', emoji: '🐕', price: 120 },
  { id: 'deskProp:bunny', category: 'deskProp', value: 'bunny', name: '垂耳小兔(可对话)', emoji: '🐰', price: 110 },
  { id: 'deskProp:cat_figurine', category: 'deskProp', value: 'cat_figurine', name: '招财猫(可对话)', emoji: '🐱', price: 88 },
  { id: 'deskProp:coffee', category: 'deskProp', value: 'coffee', name: '热美式', emoji: '☕', price: 0 },
  { id: 'deskProp:matcha', category: 'deskProp', value: 'matcha', name: '日式抹茶', emoji: '🍵', price: 65 },
  { id: 'deskProp:succulent', category: 'deskProp', value: 'succulent', name: '多肉绿植', emoji: '🪴', price: 50 },
  { id: 'deskProp:lamp', category: 'deskProp', value: 'lamp', name: '复古台灯', emoji: '💡', price: 130 },
  { id: 'deskProp:vinyl', category: 'deskProp', value: 'vinyl', name: '黑胶唱片机(点切歌)', emoji: '💿', price: 160 },
  // 房间主题（8 套全部开放体验）
  { id: 'theme:rainy_cafe', category: 'theme', value: 'rainy_cafe', name: '雨夜 24H 便利店', emoji: '🌧️', price: 0 },
  { id: 'theme:night_study', category: 'theme', value: 'night_study', name: '深夜亮灯书房', emoji: '📚', price: 0 },
  { id: 'theme:coastal_train', category: 'theme', value: 'coastal_train', name: '海边慢车', emoji: '🚃', price: 0 },
  { id: 'theme:forest_lib', category: 'theme', value: 'forest_lib', name: '森林图书馆', emoji: '🌲', price: 0 },
  { id: 'theme:sakura_rooftop', category: 'theme', value: 'sakura_rooftop', name: '樱花天台', emoji: '🌸', price: 0 },
  { id: 'theme:space_pod', category: 'theme', value: 'space_pod', name: '星际观测舱', emoji: '🚀', price: 0 },
  { id: 'theme:snow_chalet', category: 'theme', value: 'snow_chalet', name: '金色晨曦雪林木屋', emoji: '🏔️', price: 0 },
  { id: 'theme:harbor_cafe', category: 'theme', value: 'harbor_cafe', name: '港口灯塔咖啡馆', emoji: '⚓', price: 0 },
  { id: 'theme:manhattan_park', category: 'theme', value: 'manhattan_park', name: '曼哈顿中央公园雨夜', emoji: '🌃', price: 0 },
  { id: 'theme:nyc_winter', category: 'theme', value: 'nyc_winter', name: '纽约第五大道雪夜', emoji: '🎄', price: 0 },
  { id: 'theme:jiangnan_teahouse', category: 'theme', value: 'jiangnan_teahouse', name: '江南烟雨茶舍', emoji: '🏮', price: 0 },
  { id: 'theme:shanghai_bund', category: 'theme', value: 'shanghai_bund', name: '上海外滩陆家嘴', emoji: '🌆', price: 0 },
  { id: 'theme:beijing_siheyuan', category: 'theme', value: 'beijing_siheyuan', name: '故宫秋韵红墙书院', emoji: '🍂', price: 0 },
];

export const OUTFIT_PRESETS: OutfitPreset[] = [
  {
    id: 'winter',
    name: '雪山暖冬套',
    emoji: '🏔️',
    desc: '毛线帽 + 围巾毛衣 + 小橘猫',
    config: { headwear: 'beanie', outfit: 'sweater', outfitColor: '#d9825b', eyewear: 'round_glasses', deskProp: 'orange_cat' },
  },
  {
    id: 'space',
    name: '星际漫游套',
    emoji: '🚀',
    desc: '宇航员头盔 + 浅蓝卫衣 + 小柴',
    config: { headwear: 'astronaut', outfit: 'hoodie', outfitColor: '#f2efe6', eyewear: 'none', deskProp: 'shiba' },
  },
  {
    id: 'painter',
    name: '港口画家套',
    emoji: '🎨',
    desc: '贝雷帽 + 针织开衫 + 黑胶机',
    config: { headwear: 'beret', outfit: 'cardigan', outfitColor: '#8fb8de', eyewear: 'round_glasses', deskProp: 'vinyl' },
  },
  {
    id: 'forest',
    name: '森系萌宠套',
    emoji: '🐰',
    desc: '小猫耳发箍 + 抹茶绿毛衣 + 小兔',
    config: { headwear: 'cat_ears', outfit: 'sweater', outfitColor: '#9cc5a1', eyewear: 'none', deskProp: 'bunny' },
  },
];

export const DEFAULT_UNLOCKED = [
  'hairStyle:short',
  'headwear:none',
  'eyewear:none',
  'outfit:hoodie',
  'deskProp:coffee',
  'deskProp:orange_cat',
  'theme:rainy_cafe',
  'theme:night_study',
  'theme:coastal_train',
  'theme:forest_lib',
  'theme:sakura_rooftop',
  'theme:space_pod',
  'theme:snow_chalet',
  'theme:harbor_cafe',
  'theme:manhattan_park',
  'theme:nyc_winter',
  'theme:jiangnan_teahouse',
  'theme:shanghai_bund',
  'theme:beijing_siheyuan',
];

export const itemId = (category: ShopCategory, value: string) => `${category}:${value}`;

export const findItem = (category: ShopCategory, value: string) =>
  SHOP_ITEMS.find((i) => i.category === category && i.value === value);

export const SKIN_COLORS = ['#ffe0c7', '#f9cfae', '#eab48e', '#c98d66', '#8f5f43'];
export const HAIR_COLORS = ['#2b2020', '#5a3a28', '#a0663d', '#e3b26b', '#d97a8b', '#6d7fb3', '#eeeae2'];
export const OUTFIT_COLORS = ['#f3a6a0', '#f5c26b', '#9cc5a1', '#8fb8de', '#b9a3d6', '#f2efe6', '#4a5568', '#d9825b'];

export const DEFAULT_AVATAR: AvatarConfig = {
  skinColor: '#ffe0c7',
  hairStyle: 'short',
  hairColor: '#5a3a28',
  headwear: 'none',
  eyewear: 'none',
  outfit: 'hoodie',
  outfitColor: '#f3a6a0',
  deskProp: 'orange_cat',
};

export const AVATAR_SLOTS: Exclude<ShopCategory, 'theme'>[] = ['hairStyle', 'headwear', 'eyewear', 'outfit', 'deskProp'];

export const THEME_NAMES: Record<ThemeId, string> = {
  rainy_cafe: '雨夜 24H 便利店',
  night_study: '深夜亮灯书房',
  coastal_train: '海边慢车',
  forest_lib: '森林图书馆',
  sakura_rooftop: '樱花天台',
  space_pod: '星际观测舱',
  snow_chalet: '金色晨曦雪林木屋',
  harbor_cafe: '港口灯塔咖啡馆',
  manhattan_park: '曼哈顿中央公园雨夜',
  nyc_winter: '纽约第五大道雪夜',
  jiangnan_teahouse: '江南烟雨茶舍',
  shanghai_bund: '上海外滩陆家嘴',
  beijing_siheyuan: '故宫秋韵红墙书院',
};

export const STATUS_TAGS = ['写代码', '考研', '看书', '写论文', '备考', '画画', '背单词', '工作中', '摸鱼恢复中'];
