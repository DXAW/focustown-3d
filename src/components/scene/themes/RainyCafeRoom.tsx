'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, canvasTexture } from '../materials';
import { WindowGlass } from '../WindowGlass';
import { FramedArtwork, IndoorPlant, LoungeSofaArea, WarmChandelier } from '../RoomDecor';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 1：雨夜 24H 治愈便利店（rainy_cafe）
 * - 扩建宽敞店面（15.6 × 13.2）：带动态雨滴玻璃的落地窗、暖木中央吧台（4座）+ 靠窗双卡座（4座）、
 *   前侧温馨丝绒沙发休闲角、复古壁画画廊、发光 "24H" 霓虹灯牌、零食货架、冷饮柜与暖金枝形吊灯
 */
export function RainyCafeRoom() {
  const floorTex = useMemo(
    () =>
      canvasTexture(
        256,
        256,
        (ctx) => {
          ctx.fillStyle = '#e7d5bc';
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = '#d9c1a1';
          ctx.fillRect(0, 0, 128, 128);
          ctx.fillRect(128, 128, 128, 128);
          ctx.strokeStyle = 'rgba(130, 95, 65, 0.12)';
          ctx.lineWidth = 4;
          ctx.strokeRect(0, 0, 128, 128);
          ctx.strokeRect(128, 128, 128, 128);
        },
        [8, 7],
      ),
    [],
  );

  const neonTex = useMemo(
    () =>
      canvasTexture(256, 128, (ctx) => {
        ctx.fillStyle = '#18142b';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#ff926b';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 236, 108);
        ctx.font = 'bold 68px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#ff7b54';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#ffe3b3';
        ctx.fillText('24H', 128, 66);
      }),
    [],
  );

  useEffect(
    () => () => {
      floorTex.dispose();
      neonTex.dispose();
    },
    [floorTex, neonTex],
  );

  return (
    <group>
      {/* 灯光与氛围 */}
      <color attach="background" args={['#0d1529']} />
      <fog attach="fog" args={['#0d1529', 18, 40]} />
      <ambientLight intensity={0.48} color="#9eb4e0" />
      <hemisphereLight args={['#7088c4', '#4a3022', 0.45]} />
      <directionalLight
        position={[8, 12, 9]}
        intensity={1.05}
        color="#ffe0b8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      {/* 室内暖黄吊灯光源 */}
      <pointLight position={[-1.6, 3.4, 0]} color="#ffbe76" intensity={3.2} distance={12} decay={1.6} />
      <pointLight position={[-1.4, 3.0, -4.0]} color="#ffcb88" intensity={2.6} distance={9} decay={1.6} />
      <pointLight position={[3.2, 2.8, -1.5]} color="#b8e2ff" intensity={1.4} distance={7} decay={1.8} />
      <pointLight position={[-3.0, 3.0, 4.8]} color="#ffbe76" intensity={2.2} distance={9} decay={1.6} />

      {/* 扩建宽敞便利店底座台基（15.6 × 13.2） */}
      <mesh position={[0, -0.3, 1.1]} receiveShadow>
        <boxGeometry args={[16.0, 0.6, 13.6]} />
        <primitive object={mat('#3a2c26')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[15.6, 13.2]} />
        <meshStandardMaterial map={floorTex} roughness={0.85} />
      </mesh>

      {/* 后墙（z = -5.5）：大落地窗 + 动态雨滴玻璃 + 木质护墙板 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={15.0} height={2.9} position={[0, 2.55, 0.02]} mode="rain" />
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[15.6, 1.1, 0.24]} />
          <primitive object={mat('#8c5d3f')} attach="material" />
        </mesh>
        <mesh position={[0, 4.25, 0]} castShadow>
          <boxGeometry args={[15.6, 0.55, 0.28]} />
          <primitive object={mat('#5c3c29')} attach="material" />
        </mesh>
        {[-7.68, -1.5, 2.8, 7.68].map((x) => (
          <mesh key={x} position={[x, 2.55, 0]} castShadow>
            <boxGeometry args={[0.26, 2.95, 0.28]} />
            <primitive object={mat('#6e4832')} attach="material" />
          </mesh>
        ))}
        {/* 24H 霓虹灯牌 */}
        <mesh position={[5.2, 2.95, 0.16]}>
          <boxGeometry args={[1.6, 0.8, 0.08]} />
          <meshStandardMaterial map={neonTex} emissiveMap={neonTex} emissive="#ffffff" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>

      {/* 左墙（x = -7.8）：木墙 + 零食货架 + 高清复古油画壁画廊 */}
      <group position={[-7.8, 0, 1.1]}>
        <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 4.5, 13.2]} />
          <primitive object={mat('#f0e1cb')} attach="material" />
        </mesh>
        <mesh position={[0.04, 0.55, 0]}>
          <boxGeometry args={[0.22, 1.1, 13.2]} />
          <primitive object={mat('#8c5d3f')} attach="material" />
        </mesh>
        {/* 零食货架 */}
        <SnackShelf position={[0.48, 0, 1.8]} />
        {/* 复古咖啡馆双联艺术壁画 */}
        <FramedArtwork position={[0.16, 2.65, -2.5]} rotation={[0, Math.PI / 2, 0]} width={2.1} height={1.45} theme="sunset_harbor" frameColor="#6e4832" />
        <FramedArtwork position={[0.16, 2.65, 4.4]} rotation={[0, Math.PI / 2, 0]} width={1.9} height={1.4} theme="impression_park" frameColor="#6e4832" />
      </group>

      {/* 前侧温馨阅读沙发角 + 盆栽绿植 + 吊灯 */}
      <LoungeSofaArea position={[-2.6, 0, 5.2]} rotation={[0, Math.PI * 0.88, 0]} sofaColor="#8c5438" pillowA="#f2d399" pillowB="#3d6659" />
      <IndoorPlant position={[-6.4, 0, 6.2]} scale={1.1} potColor="#d9c6ad" />
      <IndoorPlant position={[6.3, 0, -4.1]} scale={1.1} potColor="#c78356" />
      <WarmChandelier position={[-1.0, 4.25, 0]} />

      {/* 右侧发光冷饮柜与咖啡机吧台（远离座位区，x = 6.0） */}
      <DrinkCooler position={[6.1, 0, -2.2]} rotationY={-Math.PI / 2} />
      <ServiceCounter position={[5.9, 0, 2.4]} />

      {/* 靠窗两组卡座桌子：座位 0/1 间中心 (-3.4, -4.4)，座位 2/3 间中心 (0.6, -4.4) */}
      {[-3.4, 0.6].map((x) => (
        <BoothTable key={x} position={[x, 0, -4.4]} />
      ))}

      {/* 中央长吧台：座位 4/5 在 z=-0.75 面朝 +Z，座位 6/7 在 z=0.75 面朝 -Z */}
      <group position={[-1.6, 0, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 0.08, 0.96]} />
          <primitive object={mat('#c9925e', { rough: 0.65 })} attach="material" />
        </mesh>
        {[-1.55, 1.55].map((x) => (
          <mesh key={x} position={[x, 0.36, 0]} castShadow>
            <boxGeometry args={[0.12, 0.72, 0.76]} />
            <primitive object={mat('#7a4f34')} attach="material" />
          </mesh>
        ))}
        {/* 吧台上方两盏暖黄吊灯 */}
        {[-0.95, 0.95].map((x) => (
          <PendantLamp key={x} position={[x, 3.0, 0]} />
        ))}
      </group>

      {/* 室内盆栽 */}
      <PottedPlant position={[-5.2, 0, -4.6]} />
      <PottedPlant position={[3.2, 0, -4.7]} />

      {/* 窗外雨夜街景：湿润柏油路面、斑马线、暖黄路灯、远景雨夜都市霓虹高楼 */}
      <group position={[0, 0, -8.0]}>
        <mesh position={[0, -0.58, 0]} receiveShadow>
          <boxGeometry args={[24, 0.12, 7.2]} />
          <primitive object={mat('#1b2236', { rough: 0.28, metal: 0.35 })} attach="material" />
        </mesh>
        {[-2.4, -1.2, 0, 1.2, 2.4].map((x) => (
          <mesh key={x} position={[x, -0.51, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.55, 1.8]} />
            <primitive object={mat('#cfd6e3', { rough: 0.5 })} attach="material" />
          </mesh>
        ))}
        <StreetLamp position={[-3.2, -0.52, -0.2]} />
        <StreetLamp position={[3.6, -0.52, -0.5]} />
        {/* 远景雨夜城市高楼群 */}
        {[
          { x: -9.5, h: 7.2, w: 2.6, c: '#182038', win: '#ffd180' },
          { x: -5.8, h: 9.5, w: 2.8, c: '#151c32', win: '#8ecae6' },
          { x: -1.6, h: 6.8, w: 3.1, c: '#1a233d', win: '#ffe0a8' },
          { x: 2.8, h: 10.2, w: 2.9, c: '#141b30', win: '#ff9e80' },
          { x: 7.2, h: 8.0, w: 2.8, c: '#19223a', win: '#ffd180' },
        ].map((b, i) => (
          <group key={i} position={[b.x, b.h / 2 - 0.6, -8.5 - (i % 2) * 2]}>
            <mesh>
              <boxGeometry args={[b.w, b.h, 2.2]} />
              <primitive object={mat(b.c)} attach="material" />
            </mesh>
            {[0.25, 0.0, -0.25].map((ry) => (
              <mesh key={ry} position={[0, b.h * ry, 1.12]}>
                <planeGeometry args={[b.w * 0.65, 0.28]} />
                <meshBasicMaterial color={b.win} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* 室内左墙复古圆挂钟 */}
      <group position={[-6.05, 2.75, 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.34, 0.34, 0.06, 20]} />
          <primitive object={mat('#5c3c29')} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <circleGeometry args={[0.28, 20]} />
          <primitive object={mat('#fff6e5')} attach="material" />
        </mesh>
        <mesh position={[0, 0.06, 0.04]}>
          <boxGeometry args={[0.02, 0.14, 0.01]} />
          <primitive object={mat('#2c1f18')} attach="material" />
        </mesh>
        <mesh position={[0.06, 0, 0.04]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.02, 0.12, 0.01]} />
          <primitive object={mat('#2c1f18')} attach="material" />
        </mesh>
      </group>
      <RainParticles />
    </group>
  );
}

function BoothTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.94, 0.07, 0.88]} />
        <primitive object={mat('#c9925e', { rough: 0.65 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.37, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.72, 10]} />
        <primitive object={mat('#5c3d28')} attach="material" />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.3, 0.32, 0.06, 12]} />
        <primitive object={mat('#4a3120')} attach="material" />
      </mesh>
    </group>
  );
}

function PendantLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.2, 6]} />
        <primitive object={mat('#3a2a20')} attach="material" />
      </mesh>
      <mesh castShadow>
        <coneGeometry args={[0.28, 0.22, 14]} />
        <primitive object={mat('#f3d5a5')} attach="material" />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <primitive object={mat('#fff4cc', { emissive: '#ffcf70', emissiveIntensity: 3, toneMapped: false })} attach="material" />
      </mesh>
    </group>
  );
}

function SnackShelf({ position }: { position: [number, number, number] }) {
  const colors = ['#f28482', '#f6bd60', '#84a59d', '#90caf9', '#f5cac3', '#ffd166'];
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 2.2, 2.6]} />
        <primitive object={mat('#e8dfd1')} attach="material" />
      </mesh>
      {[0.45, 0.95, 1.45, 1.9].map((y, row) => (
        <group key={y} position={[0.18, y, 0]}>
          <mesh>
            <boxGeometry args={[0.42, 0.05, 2.48]} />
            <primitive object={mat('#c9925e')} attach="material" />
          </mesh>
          {[-0.95, -0.48, 0, 0.48, 0.95].map((z, col) => (
            <mesh key={z} position={[0.04, 0.16, z]} castShadow>
              <boxGeometry args={[0.2, 0.26, 0.34]} />
              <primitive object={mat(colors[(row * 5 + col) % colors.length])} attach="material" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function DrinkCooler({ position, rotationY }: { position: [number, number, number]; rotationY: number }) {
  const bottleColors = ['#8ecae6', '#ffb703', '#fb8500', '#90be6d', '#f28482', '#ffffff'];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 2.5, 0.72]} />
        <primitive object={mat('#f4f6f9')} attach="material" />
      </mesh>
      {/* 内部发光背板 */}
      <mesh position={[0, 1.35, 0.31]}>
        <planeGeometry args={[1.85, 1.95]} />
        <primitive object={mat('#dff2ff', { emissive: '#a8dcff', emissiveIntensity: 0.95 })} attach="material" />
      </mesh>
      {[0.65, 1.15, 1.65, 2.1].map((y, r) => (
        <group key={y} position={[0, y, 0.22]}>
          <mesh>
            <boxGeometry args={[1.84, 0.04, 0.36]} />
            <primitive object={mat('#cbd5e1')} attach="material" />
          </mesh>
          {[-0.68, -0.34, 0, 0.34, 0.68].map((x, c) => (
            <mesh key={x} position={[x, 0.14, 0.06]}>
              <cylinderGeometry args={[0.065, 0.065, 0.24, 10]} />
              <primitive object={mat(bottleColors[(r * 3 + c) % bottleColors.length])} attach="material" />
            </mesh>
          ))}
        </group>
      ))}
      {/* 玻璃门 */}
      <mesh position={[0, 1.35, 0.38]}>
        <planeGeometry args={[1.92, 2.02]} />
        <meshStandardMaterial color="#cfeaff" transparent opacity={0.16} roughness={0.1} />
      </mesh>
    </group>
  );
}

function ServiceCounter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 1.0, 2.8]} />
        <primitive object={mat('#9a6845')} attach="material" />
      </mesh>
      <mesh position={[0, 1.02, 0]} castShadow>
        <boxGeometry args={[1.3, 0.07, 2.9]} />
        <primitive object={mat('#e6d2b5')} attach="material" />
      </mesh>
      {/* 意式咖啡机 */}
      <mesh position={[0, 1.32, -0.65]} castShadow>
        <boxGeometry args={[0.52, 0.54, 0.62]} />
        <primitive object={mat('#d94e4e', { rough: 0.35, metal: 0.3 })} attach="material" />
      </mesh>
      {/* 关东煮/点心暖灯柜 */}
      <mesh position={[0, 1.24, 0.65]} castShadow>
        <boxGeometry args={[0.56, 0.38, 0.72]} />
        <primitive object={mat('#ffe7ba', { emissive: '#ffbe6b', emissiveIntensity: 0.7, transparent: true, opacity: 0.8 })} attach="material" />
      </mesh>
    </group>
  );
}

function PottedPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.44, 10]} />
        <primitive object={mat('#d4845a', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow>
        <dodecahedronGeometry args={[0.36, 0]} />
        <primitive object={mat('#6ea877', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0.16, 0.96, 0.08]} castShadow>
        <dodecahedronGeometry args={[0.24, 0]} />
        <primitive object={mat('#88c18f', { flat: true })} attach="material" />
      </mesh>
    </group>
  );
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 2.1, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 4.2, 8]} />
        <primitive object={mat('#353f54')} attach="material" />
      </mesh>
      <mesh position={[0, 4.25, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.85, 6]} />
        <primitive object={mat('#353f54')} attach="material" />
      </mesh>
      <mesh position={[0, 4.15, 0.76]}>
        <sphereGeometry args={[0.18, 10, 10]} />
        <primitive object={mat('#fff2c2', { emissive: '#ffca6b', emissiveIntensity: 3.5, toneMapped: false })} attach="material" />
      </mesh>
      <pointLight position={[0, 3.9, 0.8]} color="#ffbe63" intensity={4.5} distance={9} decay={2} />
    </group>
  );
}

const RAIN_COUNT = 260;

/** 窗外 3D 飘落雨丝：严格使用 InstancedMesh（SPEC §7） */
function RainParticles() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(() => {
    const rnd = seededRandom(2026);
    return Array.from({ length: RAIN_COUNT }, () => ({
      x: (rnd() - 0.5) * 16,
      y: rnd() * 7,
      z: -6.2 - rnd() * 4.2,
      speed: 7 + rnd() * 4,
    }));
  }, []);

  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const d = drops[i];
      d.y -= d.speed * delta;
      if (d.y < -0.5) d.y = 6.5;
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, 0.12);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, RAIN_COUNT]}>
      <boxGeometry args={[0.018, 0.42, 0.018]} />
      <meshBasicMaterial color="#b4d4ff" transparent opacity={0.45} toneMapped={false} />
    </instancedMesh>
  );
}
