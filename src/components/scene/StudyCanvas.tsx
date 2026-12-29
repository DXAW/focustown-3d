'use client';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useRoomStore, wardrobeSpin } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { SEATS } from '@/constants/seats';
import { CameraRig } from './CameraRig';
import { SeatSlot } from './SeatSlot';
import { FriendTether } from './FriendTether';
import { SkyDome } from './SkyDome';
import { CelebrationBurst } from './CelebrationBurst';
import { AmbientDustMotes, StickyNoteBoard3D } from './RoomDecor';
import { WeatherOverlay3D } from './WeatherOverlay3D';
import type { LightingMood, ThemeId } from '@/types';

function resolveBoardPos(theme: ThemeId): [number, number, number] {
  if (theme === 'rainy_cafe') return [-7.62, 2.25, 1.2];
  if (theme === 'coastal_train') return [-6.22, 1.95, 1.55];
  if (theme === 'harbor_cafe' || theme === 'forest_lib' || theme === 'space_pod') return [-6.02, 2.15, 1.35];
  if (theme === 'sakura_rooftop') return [-5.92, 2.05, 1.2];
  return [-8.22, 2.22, 1.72];
}

// 13 套 3D 场景全部按需懒加载分包，显著减小首屏 JS 体积，提升商用首访与移动端打开速度
const RainyCafeRoom = lazy(() => import('./themes/RainyCafeRoom').then((m) => ({ default: m.RainyCafeRoom })));
const NightStudyRoom = lazy(() => import('./themes/NightStudyRoom').then((m) => ({ default: m.NightStudyRoom })));
const CoastalTrainRoom = lazy(() => import('./themes/CoastalTrainRoom').then((m) => ({ default: m.CoastalTrainRoom })));
const ForestLibraryRoom = lazy(() => import('./themes/ForestLibraryRoom').then((m) => ({ default: m.ForestLibraryRoom })));
const SakuraRooftopRoom = lazy(() => import('./themes/SakuraRooftopRoom').then((m) => ({ default: m.SakuraRooftopRoom })));
const SpacePodRoom = lazy(() => import('./themes/SpacePodRoom').then((m) => ({ default: m.SpacePodRoom })));
const SnowChaletRoom = lazy(() => import('./themes/SnowChaletRoom').then((m) => ({ default: m.SnowChaletRoom })));
const HarborCafeRoom = lazy(() => import('./themes/HarborCafeRoom').then((m) => ({ default: m.HarborCafeRoom })));
const ManhattanParkRoom = lazy(() => import('./themes/ManhattanParkRoom').then((m) => ({ default: m.ManhattanParkRoom })));
const NycWinterRoom = lazy(() => import('./themes/NycWinterRoom').then((m) => ({ default: m.NycWinterRoom })));
const JiangnanTeahouseRoom = lazy(() => import('./themes/JiangnanTeahouseRoom').then((m) => ({ default: m.JiangnanTeahouseRoom })));
const ShanghaiBundRoom = lazy(() => import('./themes/ShanghaiBundRoom').then((m) => ({ default: m.ShanghaiBundRoom })));
const BeijingSiheyuanRoom = lazy(() => import('./themes/BeijingSiheyuanRoom').then((m) => ({ default: m.BeijingSiheyuanRoom })));

function resolveMoodLight(mood: LightingMood) {
  if (mood === 'dusk') return { color: '#ff9671', ground: '#2e1d36', intensity: 0.65 };
  if (mood === 'moonlight') return { color: '#8ab4ff', ground: '#141d38', intensity: 0.65 };
  if (mood === 'auto') {
    const h = new Date().getHours();
    if (h >= 6 && h < 11) return { color: '#ffe8c8', ground: '#3a3442', intensity: 0.72 };
    if (h >= 11 && h < 17) return { color: '#fff3db', ground: '#3e352e', intensity: 0.78 };
    if (h >= 17 && h < 20) return { color: '#ff9870', ground: '#2d1e36', intensity: 0.68 };
    return { color: '#ffd088', ground: '#1a182b', intensity: 0.48 };
  }
  return { color: '#ffd088', ground: '#221c2c', intensity: 0.45 };
}

export function StudyCanvas() {
  const theme = useRoomStore((s) => s.theme);
  const mySeat = useRoomStore((s) => s.mySeat);
  const lightingMood = useRoomStore((s) => s.lightingMood);
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const quality = useUserStore((s) => s.settings.quality ?? 'cinema');
  const selfId = useUserStore((s) => s.userId);
  const stickyNotes = useUserStore((s) => s.stickyNotes ?? []);
  const occupants = useSeatedOccupants();
  const seats = SEATS[theme].length ? SEATS[theme] : SEATS.rainy_cafe;

  const drag = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const [fading, setFading] = useState(false);
  const prevTheme = useRef(theme);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  // 若在沙发位（8/9）切换至不含沙发座的场景，自动落回空书桌座
  useEffect(() => {
    if (mySeat !== null && mySeat >= seats.length) {
      const taken = new Set(occupants.filter((o) => o.userId !== selfId).map((o) => o.seatIndex));
      const free = seats.findIndex((_, i) => !taken.has(i));
      useRoomStore.getState().sitAt(free >= 0 ? free : 0);
    }
  }, [theme, mySeat, seats, occupants, selfId]);

  useEffect(() => {
    if (prevTheme.current !== theme) {
      prevTheme.current = theme;
      setFading(true);
      const id = setTimeout(() => setFading(false), 320);
      return () => clearTimeout(id);
    }
  }, [theme]);

  const effectiveQuality = isMobile && quality === 'cinema' ? 'medium' : quality;
  const mood = useMemo(() => resolveMoodLight(lightingMood), [lightingMood]);

  return (
    <div
      className="fixed inset-0 h-screen w-screen touch-none select-none"
      onPointerDown={(e) => {
        if (cameraMode === 'wardrobe') {
          drag.current = { active: true, lastX: e.clientX };
        }
      }}
      onPointerMove={(e) => {
        if (cameraMode === 'wardrobe' && drag.current.active) {
          const dx = e.clientX - drag.current.lastX;
          drag.current.lastX = e.clientX;
          wardrobeSpin.value += dx * 0.014;
        }
      }}
      onPointerUp={() => {
        drag.current.active = false;
      }}
      onPointerLeave={() => {
        drag.current.active = false;
      }}
    >
      <Canvas
        id="focustown-webgl-canvas"
        dpr={effectiveQuality === 'low' ? 1 : effectiveQuality === 'medium' ? [1, 1.5] : [1, 2]}
        shadows={effectiveQuality === 'low' ? false : 'percentage'}
        gl={{
          antialias: effectiveQuality !== 'low',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          preserveDrawingBuffer: true,
        }}
        camera={{ fov: 42, near: 0.1, far: 260, position: [12.4, 9.8, 12.8] }}
        onPointerMissed={() => useRoomStore.getState().openMenu(null)}
      >
        <SkyDome theme={theme} />

        {/* 纯本地零外部网络依赖 IBL 环境反射贴图（赋予湿润路面、黄铜台灯、黑瓷杯、金属饰件真实细腻高光反射） */}
        {effectiveQuality !== 'low' && (
          <Environment resolution={64} frames={1}>
            <Lightformer form="rect" intensity={1.6} color="#ffdfb0" position={[0, 8, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 10, 1]} />
            <Lightformer form="rect" intensity={1.3} color="#7ea9e8" position={[0, 3, -12]} scale={[18, 6, 1]} />
            <Lightformer form="ring" intensity={1.1} color="#ffbe6b" position={[-8, 4, 4]} rotation={[0, Math.PI / 2, 0]} scale={5} />
          </Environment>
        )}

        <Suspense fallback={null}>
          {theme === 'night_study' ? (
            <NightStudyRoom />
          ) : theme === 'coastal_train' ? (
            <CoastalTrainRoom />
          ) : theme === 'forest_lib' ? (
            <ForestLibraryRoom />
          ) : theme === 'sakura_rooftop' ? (
            <SakuraRooftopRoom />
          ) : theme === 'space_pod' ? (
            <SpacePodRoom />
          ) : theme === 'snow_chalet' ? (
            <SnowChaletRoom />
          ) : theme === 'harbor_cafe' ? (
            <HarborCafeRoom />
          ) : theme === 'manhattan_park' ? (
            <ManhattanParkRoom />
          ) : theme === 'nyc_winter' ? (
            <NycWinterRoom />
          ) : theme === 'jiangnan_teahouse' ? (
            <JiangnanTeahouseRoom />
          ) : theme === 'shanghai_bund' ? (
            <ShanghaiBundRoom />
          ) : theme === 'beijing_siheyuan' ? (
            <BeijingSiheyuanRoom />
          ) : (
            <RainyCafeRoom />
          )}
        </Suspense>

        <hemisphereLight args={[mood.color, mood.ground, mood.intensity]} />

        {effectiveQuality !== 'low' && (
          <ContactShadows position={[0, 0.025, 0]} opacity={0.34} scale={16} blur={2.4} far={4.5} frames={1} color="#120b08" />
        )}

        <CameraRig />
        {seats.map((seat, idx) => {
          const occ = occupants.find((o) => o.seatIndex === idx);
          const isSelf = occ?.userId === selfId;
          return (
            <SeatSlot
              key={`${theme}-${idx}`}
              index={idx}
              seat={seat}
              occupant={cameraMode === 'wardrobe' && !isSelf ? undefined : occ}
              isSelf={isSelf}
            />
          );
        })}
        <FriendTether occupants={occupants} seats={seats} />
        <StickyNoteBoard3D position={resolveBoardPos(theme)} notes={stickyNotes} />
        <CelebrationBurst />
        {effectiveQuality !== 'low' && <AmbientDustMotes />}
        <WeatherOverlay3D />

        {effectiveQuality === 'cinema' && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.12} intensity={0.54} radius={0.75} />
            <Vignette eskil={false} offset={0.26} darkness={0.32} />
          </EffectComposer>
        )}
      </Canvas>

      <div
        className={`pointer-events-none fixed inset-0 z-20 bg-[#0b0f1e] transition-opacity duration-300 ${
          fading ? 'opacity-55' : 'opacity-0'
        }`}
      />
    </div>
  );
}
