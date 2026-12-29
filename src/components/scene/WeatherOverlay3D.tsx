'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRoomStore, type WeatherFx } from '@/stores/useRoomStore';

const COUNT = 220;

const WEATHER_CFG: Record<
  Exclude<WeatherFx, 'auto'>,
  { color: string; size: number; opacity: number; speedY: number; sway: number; additive: boolean; indoor: boolean }
> = {
  rain: { color: '#b8dcff', size: 0.085, opacity: 0.72, speedY: 9.2, sway: 0.25, additive: false, indoor: false },
  snow: { color: '#f5f9ff', size: 0.13, opacity: 0.85, speedY: 1.45, sway: 0.65, additive: false, indoor: false },
  fireflies: { color: '#ffe07a', size: 0.16, opacity: 0.92, speedY: -0.22, sway: 0.9, additive: true, indoor: true },
  petals: { color: '#ffb8d4', size: 0.15, opacity: 0.86, speedY: 1.15, sway: 1.1, additive: false, indoor: false },
};

/**
 * 全局可叠加 3D 实时天气氛围粒子层（支持在任意 13 套场景上自由切换 细雨 / 飘雪 / 萤火虫 / 樱花瓣）
 */
export function WeatherOverlay3D() {
  const weatherFx = useRoomStore((s) => s.weatherFx);
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const sd = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = 0.5 + Math.random() * 7.5;
      pos[i * 3 + 2] = -7.5 + Math.random() * 14;
      sd[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, seeds: sd };
  }, []);

  useFrame(({ clock }, dt) => {
    if (weatherFx === 'auto') return;
    const pts = pointsRef.current;
    if (!pts) return;
    const cfg = WEATHER_CFG[weatherFx];
    const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = clock.getElapsedTime();
    const step = Math.min(dt, 0.05);

    for (let i = 0; i < COUNT; i++) {
      const ix = i * 3;
      const seed = seeds[i];

      if (cfg.indoor) {
        // 萤火虫在室内与窗边轻盈浮动
        arr[ix] += Math.sin(t * 0.7 + seed) * step * 0.45;
        arr[ix + 1] += Math.cos(t * 0.9 + seed * 1.3) * step * 0.35;
        arr[ix + 2] += Math.sin(t * 0.6 + seed * 0.8) * step * 0.38;
        if (arr[ix + 1] < 0.7) arr[ix + 1] = 0.7;
        if (arr[ix + 1] > 5.2) arr[ix + 1] = 5.2;
        if (arr[ix] < -7) arr[ix] = 7;
        if (arr[ix] > 7) arr[ix] = -7;
      } else {
        // 雨 / 雪 / 樱花瓣主要分布于全景窗外侧与半空，视觉层次分明且不挡角色视线
        arr[ix + 1] -= cfg.speedY * step;
        arr[ix] += Math.sin(t * 1.4 + seed) * cfg.sway * step;
        if (weatherFx === 'rain') arr[ix] -= 0.7 * step;
        if (arr[ix + 1] < 0.2) {
          arr[ix + 1] = 7.8 + Math.random() * 1.2;
          arr[ix] = (Math.random() - 0.5) * 18;
          arr[ix + 2] = -8.5 + Math.random() * 5.2;
        }
      }
    }
    attr.needsUpdate = true;
  });

  if (weatherFx === 'auto') return null;
  const cfg = WEATHER_CFG[weatherFx];

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={COUNT} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color={cfg.color}
        size={cfg.size}
        transparent
        opacity={cfg.opacity}
        depthWrite={false}
        sizeAttenuation
        blending={cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </points>
  );
}
