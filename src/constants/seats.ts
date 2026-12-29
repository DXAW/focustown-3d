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

/**
 * 每个场景 8 个座位的精确 3D 坐标与朝向。
 * rotationY = 0 表示角色面朝 +Z；桌面道具放在角色本地坐标 (0, 0.76, 0.5) 处。
 */
export const SEATS: Record<ThemeId, SeatDef[]> = {
  // 1. 雨夜 24H 便利店
  rainy_cafe: [
    { position: [-4.35, 0, -4.4], rotationY: HALF_PI, chair: 'booth' },
    { position: [-2.45, 0, -4.4], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-0.35, 0, -4.4], rotationY: HALF_PI, chair: 'booth' },
    { position: [1.55, 0, -4.4], rotationY: -HALF_PI, chair: 'booth' },
    { position: [-2.6, 0, -0.75], rotationY: 0, chair: 'stool' },
    { position: [-0.6, 0, -0.75], rotationY: 0, chair: 'stool' },
    { position: [-2.6, 0, 0.75], rotationY: Math.PI, chair: 'stool' },
    { position: [-0.6, 0, 0.75], rotationY: Math.PI, chair: 'stool' },
  ],
  // 2. 深夜亮灯书房
  night_study: LONG_TABLE_Z0,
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
  // 7. 雪山木屋
  snow_chalet: LONG_TABLE_ZM05,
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
  // 9. 曼哈顿中央公园雨夜高空咖啡厅
  manhattan_park: LONG_TABLE_ZM05,
  // 10. 纽约雪夜第五大道
  nyc_winter: LONG_TABLE_ZM05,
};

export const SEAT_COUNT = 8;

export const ROOM_BOUNDS = { minX: -8.0, maxX: 12.0, minZ: -5.4, maxZ: 12.0 };

export function facingOf(rotationY: number): [number, number] {
  return [Math.sin(rotationY), Math.cos(rotationY)];
}
