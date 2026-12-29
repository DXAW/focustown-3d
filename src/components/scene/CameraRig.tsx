'use client';
import { useEffect, useRef } from 'react';
import { CameraControls } from '@react-three/drei';
import type CameraControlsImpl from 'camera-controls';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { SEATS, facingOf, ROOM_BOUNDS } from '@/constants/seats';
import { clamp } from '@/lib/utils';

const OVERVIEW_POS: [number, number, number] = [12.4, 9.8, 12.8];
const OVERVIEW_TARGET: [number, number, number] = [-0.4, 1.0, 0.8];

/** 窗景沉浸视角（靠近落地窗，以人眼平视高度直面窗外 3D 远景、天际线与雪林） */
const VISTA_VIEWS: Partial<Record<string, { pos: [number, number, number]; target: [number, number, number] }>> = {
  manhattan_park: { pos: [-2.15, 1.88, -3.15], target: [0.25, 0.85, -36] },
  nyc_winter: { pos: [0.0, 2.35, -3.15], target: [0.0, 3.05, -21.7] },
  snow_chalet: { pos: [0.35, 2.35, -3.1], target: [-0.9, 2.15, -20] },
  space_pod: { pos: [0.0, 2.1, -2.5], target: [0.5, 2.6, -24] },
  sakura_rooftop: { pos: [0.0, 2.3, -2.6], target: [0.0, 2.6, -22] },
  harbor_cafe: { pos: [-0.8, 2.15, -2.8], target: [1.5, 1.6, -18] },
  forest_lib: { pos: [0.0, 2.2, -2.8], target: [0.0, 2.0, -18] },
  coastal_train: { pos: [0.0, 2.15, -0.5], target: [0.0, 1.5, -18] },
  jiangnan_teahouse: { pos: [0.0, 2.3, -3.15], target: [0.0, 1.35, -22] },
  shanghai_bund: { pos: [0.0, 2.35, -3.15], target: [0.8, 5.6, -44] },
  beijing_siheyuan: { pos: [0.0, 2.35, -3.15], target: [0.0, 3.2, -26] },
};

/**
 * 四态智能镜头控制器（SPEC §3.1 + 窗景沉浸视角）
 * - overview: 俯视 45° 等距全景，自由滚轮拉近 minDistance=2.2, maxDistance=22
 * - vista: 窗边沉浸观景视角，直面窗外 3D 远景与天际线，支持自由微调环视
 * - focus_character: 角色斜前方 35° 特写，可围绕 360° 旋转并拉近至 1.8
 * - wardrobe: 换装间正前方近景，隐藏其他角色并为右侧抽屉留出空间
 */
export function CameraRig() {
  const ctrl = useRef<CameraControlsImpl>(null);
  const mode = useRoomStore((s) => s.cameraMode);
  const targetId = useRoomStore((s) => s.focusTargetId);
  const nonce = useRoomStore((s) => s.cameraNonce);
  const theme = useRoomStore((s) => s.theme);
  const mySeat = useRoomStore((s) => s.mySeat);
  const selfId = useUserStore((s) => s.userId);
  const occupants = useSeatedOccupants();
  const initialized = useRef(false);

  useEffect(() => {
    const c = ctrl.current;
    if (!c) return;
    const smooth = initialized.current;
    initialized.current = true;

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const overviewPos: [number, number, number] = isMobile ? [13.2, 10.8, 13.8] : OVERVIEW_POS;

    const seats = SEATS[theme];
    if (mode === 'overview') {
      void c.setLookAt(...overviewPos, ...OVERVIEW_TARGET, smooth);
      return;
    }
    if (mode === 'vista') {
      const v = VISTA_VIEWS[theme] ?? { pos: [0, 2.2, -3.0] as [number, number, number], target: [0, 2.0, -22] as [number, number, number] };
      void c.setLookAt(...v.pos, ...v.target, smooth);
      return;
    }

    const wantedId = mode === 'wardrobe' ? selfId : targetId ?? selfId;
    const occ = occupants.find((o) => o.userId === wantedId);
    const seatIdx = occ?.seatIndex ?? (wantedId === selfId ? mySeat : null);
    if (seatIdx === null || seatIdx === undefined || !seats[seatIdx]) {
      void c.setLookAt(...overviewPos, ...OVERVIEW_TARGET, smooth);
      return;
    }

    const seat = seats[seatIdx];
    const [sx, sy, sz] = seat.position;
    const [fx, fz] = facingOf(seat.rotationY);
    const rx = -fz;
    const rz = fx;

    if (mode === 'desk_pov') {
      // 书桌第一人称视角（Desk POV）：贴近你的书桌前景（咖啡/笔记本/桌宠），正望大片落地窗实景风光
      const deskX = sx + fx * 0.52;
      const deskZ = sz + fz * 0.52;
      if (fz <= 0.2) {
        // 朝向窗景侧：置于右肩后上方斜看桌面并远眺窗外
        const px = clamp(sx - fx * 0.72 + rx * 0.42, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX);
        const pz = clamp(sz - fz * 0.72 + rz * 0.42, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ);
        const tx = deskX + fx * 2.6 - rx * 0.12;
        const tz = Math.min(deskZ - 4.2, deskZ + fz * 3.8);
        void c.setLookAt(px, sy + 1.56, pz, tx, sy + 1.12, tz, smooth);
      } else {
        // 背对窗景侧：低机位贴桌角斜望书桌道具与落地窗全景，既不挡脸又构图绝佳
        const px = clamp(deskX + rx * 0.95 + fx * 0.65, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX);
        const pz = clamp(deskZ + rz * 0.95 + fz * 0.88, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ);
        const tx = deskX - rx * 0.65;
        const tz = deskZ - 5.2;
        void c.setLookAt(px, sy + 1.48, pz, tx, sy + 1.18, tz, smooth);
      }
      return;
    }

    if (mode === 'focus_character') {
      const angle = 0.61;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dirX = fx * cos - fz * sin;
      const dirZ = fx * sin + fz * cos;
      const dist = isMobile ? 3.2 : 2.8;
      const px = clamp(sx + dirX * dist, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX);
      const pz = clamp(sz + dirZ * dist, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ);
      void c.setLookAt(px, sy + 1.8, pz, sx, sy + 0.9, sz, smooth);
    } else if (mode === 'wardrobe') {
      // 镜头在角色前方回望时，屏幕右侧方向为 (-rx, -rz)，将目标向屏幕右偏即可让角色与桌宠稳稳落在左侧开阔视野中
      const dist = isMobile ? 2.75 : 2.35;
      const sideOffset = isMobile ? 0 : -0.22;
      const targetSide = isMobile ? 0 : -0.42;
      const targetY = isMobile ? sy + 0.42 : sy + 0.96;
      const px = clamp(sx + fx * dist + rx * sideOffset, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX);
      const pz = clamp(sz + fz * dist + rz * sideOffset, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ);
      const tx = sx + rx * targetSide;
      const tz = sz + rz * targetSide;
      void c.setLookAt(px, sy + (isMobile ? 1.42 : 1.52), pz, tx, targetY, tz, smooth);
    }
  }, [mode, targetId, nonce, theme, mySeat, selfId, occupants]);

  return (
    <CameraControls
      ref={ctrl}
      makeDefault
      smoothTime={0.6}
      minDistance={mode === 'desk_pov' ? 1.2 : mode === 'focus_character' ? 1.8 : mode === 'wardrobe' ? 1.8 : 2.2}
      maxDistance={mode === 'wardrobe' ? 4.5 : 26}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2.15}
      dollySpeed={0.9}
      azimuthRotateSpeed={mode === 'wardrobe' ? 0 : 0.75}
      polarRotateSpeed={mode === 'wardrobe' ? 0 : 0.75}
      truckSpeed={mode === 'wardrobe' ? 0 : 0.7}
    />
  );
}
