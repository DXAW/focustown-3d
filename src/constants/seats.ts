import type { SeatDef, ThemeId } from '@/types';

const HALF_PI = Math.PI / 2;

const LONG_TABLE_Z0: SeatDef[] = [
  { position: [-2.7, 0, -0.85], rotationY: 0, chair: 'chair' },
  { position: [-0.9, 0, -0.85], rotationY: 0, chair: 'chair' },
  { position: [0.9, 0, -0.85], rotationY: 0, chair: 'chair' },
  { position: [2.7, 0, -0.85], rotationY: 0, chair: 'chair' },
  { position: [-2.7, 0, 0.85], rotationY: Math.PI, chair: 'chair' },
  { position: [-0.9, 0, 0.85], rotationY: Math.PI, chair: 'chair' },
  { position: [0.9, 0, 0.85], rotationY: Math.PI, chair: 'chair' },
  { position: [2.7, 0, 0.85], rotationY: Math.PI, chair: 'chair' },
];

const LONG_TABLE_ZM05: SeatDef[] = [
  { position: [-2.7, 0, -1.35], rotationY: 0, chair: 'chair' },
  { position: [-0.9, 0, -1.35], rotationY: 0, chair: 'chair' },
  { position: [0.9, 0, -1.35], rotationY: 0, chair: 'chair' },
  { position: [2.7, 0, -1.35], rotationY: 0, chair: 'chair' },
  { position: [-2.7, 0, 0.35], rotationY: Math.PI, chair: 'chair' },
  { position: [-0.9, 0, 0.35], rotationY: Math.PI, chair: 'chair' },
  { position: [0.9, 0, 0.35], rotationY: Math.PI, chair: 'chair' },
  { position: [2.7, 0, 0.35], rotationY: Math.PI, chair: 'chair' },
];

const GRAND_SOFA_SEATS: SeatDef[] = [
  { position: [-2.91, 0, 5.58], rotationY: Math.PI * 0.85, chair: 'sofa' },
  { position: [-3.84, 0, 5.11], rotationY: Math.PI * 0.85, chair: 'sofa' },
];

const RAINY_SOFA_SEATS: SeatDef[] = [
  { position: [-2.1, 0, 5.34], rotationY: Math.PI * 0.88, chair: 'sofa' },
  { position: [-3.06, 0, 4.95], rotationY: Math.PI * 0.88, chair: 'sofa' },
];

/**
 * 每个场景的精确 3D 座位坐标与朝向（扩建大空间含 8 书桌座 + 2 柔软沙发休闲座）。
 * rotationY = 0 表示角色面朝 +Z；桌面道具放在角色本地坐标 (0, 0.76, 0.5) 处；沙发座则置于膝上与身侧。
 */
export const SEATS: Record<ThemeId, SeatDef[]> = {
  // 1. 雨夜 24H 便利店（8 座 + 2 沙发座）
  rainy_cafe: [
    { position: [-4.35, 0, -4.4], rotationY: HALF_PI, chair: 'booth' },
    { position: [-2.45, 0, -4.4], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-0.35, 0, -4.4], rotationY: HALF_PI, chair: 'booth' },
    { position: [1.55, 0, -4.4], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-2.6, 0, -0.75], rotationY: 0, chair: 'stool' },
    { position: [-0.6, 0, -0.75], rotationY: 0, chair: 'stool' },
    { position: [-2.6, 0, 0.75], rotationY: Math.PI, chair: 'stool' },
    { position: [-0.6, 0, 0.75], rotationY: Math.PI, chair: 'stool' },
    ...RAINY_SOFA_SEATS,
  ],
  // 2. 深夜亮灯大书房（8 座 + 2 沙发座）
  night_study: [...LONG_TABLE_Z0, ...GRAND_SOFA_SEATS],
  // 3. 海边慢车
  coastal_train: [
    { position: [-4.35, 0, -2.0], rotationY: HALF_PI, chair: 'booth' },
    { position: [-2.45, 0, -2.0], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-0.65, 0, -2.0], rotationY: HALF_PI, chair: 'booth' },
    { position: [1.25, 0, -2.0], rotationY: -HALF_PI, chair: 'booth' },
    { position: [2.95, 0, -2.0], rotationY: HALF_PI, chair: 'booth' },
    { position: [4.85, 0, -2.0], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-1.5, 0, 1.8], rotationY: Math.PI, chair: 'stool' },
    { position: [1.5, 0, 1.8], rotationY: Math.PI, chair: 'stool' },
  ],
  // 4. 森林图书馆
  forest_lib: LONG_TABLE_ZM05,
  // 5. 樱花天台
  sakura_rooftop: LONG_TABLE_ZM05,
  // 6. 星际观测舱
  space_pod: LONG_TABLE_Z0.map((s) => ({ ...s, chair: 'stool' })),
  // 7. 金色晨曦雪林大木屋（8 座 + 2 沙发座）
  snow_chalet: [...LONG_TABLE_ZM05, ...GRAND_SOFA_SEATS],
  // 8. 港口灯塔咖啡馆
  harbor_cafe: [
    { position: [-4.35, 0, -4.2], rotationY: HALF_PI, chair: 'booth' },
    { position: [-2.45, 0, -4.2], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-0.35, 0, -4.2], rotationY: HALF_PI, chair: 'booth' },
    { position: [1.55, 0, -4.2], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-2.4, 0, -0.75], rotationY: 0, chair: 'chair' },
    { position: [-0.2, 0, -0.75], rotationY: 0, chair: 'chair' },
    { position: [-2.4, 0, 0.75], rotationY: Math.PI, chair: 'chair' },
    { position: [-0.2, 0, 0.75], rotationY: Math.PI, chair: 'chair' },
  ],
  // 9. 曼哈顿中央公园雨夜高空艺术酒廊（8 座 + 2 沙发座）
  manhattan_park: [...LONG_TABLE_ZM05, ...GRAND_SOFA_SEATS],
  // 10. 纽约雪夜第五大道圣诞大客厅（8 座 + 2 沙发座）
  nyc_winter: [...LONG_TABLE_ZM05, ...GRAND_SOFA_SEATS],
  // 11. 江南烟雨茶舍（8 座 + 2 新中式罗汉榻沙发座）
  jiangnan_teahouse: [...LONG_TABLE_ZM05, ...GRAND_SOFA_SEATS],
  // 12. 上海外滩陆家嘴江景书廊（8 座 + 2 海派沙发座）
  shanghai_bund: [...LONG_TABLE_ZM05, ...GRAND_SOFA_SEATS],
  // 13. 故宫秋韵红墙书院（8 座 + 2 新中式丝绒沙发座）
  beijing_siheyuan: [...LONG_TABLE_ZM05, ...GRAND_SOFA_SEATS],
};

export const SEAT_COUNT = 8;

export const ROOM_BOUNDS = { minX: -8.0, maxX: 12.0, minZ: -5.4, maxZ: 12.0 };

export function facingOf(rotationY: number): [number, number] {
  return [Math.sin(rotationY), Math.cos(rotationY)];
}
