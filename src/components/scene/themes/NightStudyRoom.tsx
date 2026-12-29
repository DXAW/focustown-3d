'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, canvasTexture, woodPlankMat, wovenRugMat } from '../materials';
import { VistaPanorama } from '../VistaPanorama';
import {
  FramedArtwork,
  GrandFireplace,
  IndoorPlant,
  LiveWallClock,
  LoungeSofaArea,
  TallBookcase,
  WarmChandelier,
  WindowCurtains,
} from '../RoomDecor';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 2：深夜亮灯大书房（night_study）
 * - 扩建 16.8 × 13.8 复古学院派书房：观星落地窗 + 深蓝丝绒窗帘 + 实时黄铜挂钟 + 可点击添柴红砖壁炉、油画廊、顶天立地书架、
 *   森林绿丝绒阅读沙发角、黄铜枝形吊灯与地毯上安睡的 3D 小猫 + 窗外高清实景星夜全景环幕
 */
export function NightStudyRoom() {
  const woodTex = useMemo(
    () =>
      canvasTexture(
        256,
        256,
        (ctx) => {
          ctx.fillStyle = '#c4986d';
          ctx.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(92,58,33,0.1)' : 'rgba(255,235,205,0.08)';
            ctx.fillRect(0, i * 32, 256, 30);
            ctx.fillStyle = 'rgba(70,42,20,0.18)';
            ctx.fillRect(0, i * 32 + 30, 256, 2);
          }
        },
        [7, 6],
      ),
    [],
  );

  useEffect(() => () => woodTex.dispose(), [woodTex]);

  return (
    <group>
      <color attach="background" args={['#0c1224']} />
      <fog attach="fog" args={['#0c1224', 18, 42]} />
      <ambientLight intensity={0.46} color="#a8b8e6" />
      <hemisphereLight args={['#8092c8', '#523824', 0.48]} />
      <directionalLight
        position={[9, 13, 8]}
        intensity={1.0}
        color="#ffdfb4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      {/* 书桌与休闲区暖光主灯 */}
      <pointLight position={[0, 3.6, 0]} color="#ffc87c" intensity={3.8} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe6e" intensity={2.4} distance={10} decay={1.6} />

      {/* 扩建 16.8 × 13.8 大书房台基与木地板 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#3d2b22')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16.8, 13.8]} />
        <meshStandardMaterial map={woodTex} roughness={0.82} />
      </mesh>

      {/* 柔软编织织物地毯 */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.03, 5.0]} />
        <primitive object={wovenRugMat('#cbb89e', '#8c6b48', [7, 4])} attach="material" />
      </mesh>
      <mesh position={[0, 0.018, 0]}>
        <boxGeometry args={[8.4, 0.03, 4.1]} />
        <primitive object={mat('#e8dfd1', { rough: 0.95 })} attach="material" />
      </mesh>
      <mesh position={[-3.2, 0.015, 5.0]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 4.4]} />
        <primitive object={wovenRugMat('#395244', '#e8dcc6', [4, 3])} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：大观星窗 + 两侧壁画书墙 */}
      <group position={[0, 0, -5.5]}>
        <mesh position={[0, 0.65, 0]} receiveShadow>
          <boxGeometry args={[16.8, 1.3, 0.24]} />
          <primitive object={mat('#e8dac4')} attach="material" />
        </mesh>
        <mesh position={[0, 4.15, 0]}>
          <boxGeometry args={[16.8, 1.15, 0.26]} />
          <primitive object={mat('#e8dac4')} attach="material" />
        </mesh>
        <mesh position={[-5.6, 2.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 2.4, 0.24]} />
          <primitive object={mat('#e8dac4')} attach="material" />
        </mesh>
        <mesh position={[5.6, 2.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 2.4, 0.24]} />
          <primitive object={mat('#e8dac4')} attach="material" />
        </mesh>
        {/* 观星窗两侧装饰名画 */}
        <FramedArtwork position={[-5.6, 2.55, 0.16]} width={1.8} height={1.32} theme="botanical_gold" frameColor="#6e472b" />
        <FramedArtwork position={[5.6, 2.55, 0.16]} width={1.8} height={1.32} theme="sunset_harbor" frameColor="#6e472b" />
        {/* 十字木窗框 */}
        <mesh position={[0, 2.45, 0]}>
          <boxGeometry args={[0.14, 2.4, 0.26]} />
          <primitive object={mat('#7a5033')} attach="material" />
        </mesh>
        <mesh position={[0, 2.45, 0]}>
          <boxGeometry args={[5.6, 0.12, 0.26]} />
          <primitive object={mat('#7a5033')} attach="material" />
        </mesh>
        <mesh position={[0, 1.3, 0.12]}>
          <boxGeometry args={[5.9, 0.1, 0.36]} />
          <primitive object={mat('#9a6943')} attach="material" />
        </mesh>
        {/* 窗台小绿植 */}
        <mesh position={[-1.9, 1.48, 0.14]}>
          <cylinderGeometry args={[0.14, 0.11, 0.22, 8]} />
          <primitive object={mat('#d98a5f')} attach="material" />
        </mesh>
        <mesh position={[-1.9, 1.72, 0.14]}>
          <dodecahedronGeometry args={[0.2, 0]} />
          <primitive object={mat('#7db585', { flat: true })} attach="material" />
        </mesh>
      </group>

      {/* 左墙（x = -8.4）：可点击添柴复古红砖壁炉 + 星夜油画 + 落地大书架 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.8, 13.8]} />
          <primitive object={mat('#e8dac4')} attach="material" />
        </mesh>
        <GrandFireplace position={[0.45, 0, -1.4]} rotation={[0, Math.PI / 2, 0]} style="brick" />
        <FramedArtwork
          position={[0.62, 3.18, -1.4]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.42}
          theme="starry_skyline"
          frameColor="#c49d56"
        />
        <TallBookcase position={[0.42, 0, -4.8]} rotation={[0, Math.PI / 2, 0]} woodColor="#633e24" />
        <TallBookcase position={[0.42, 0, 2.4]} rotation={[0, Math.PI / 2, 0]} woodColor="#633e24" />
        <FramedArtwork
          position={[0.18, 2.75, 5.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.75}
          height={1.42}
          theme="impression_park"
          frameColor="#6e472b"
        />
      </group>

      {/* 前侧阅读沙发休闲角 + 绿植 + 挑高枝形吊灯 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#2d5446" pillowA="#d9a05b" pillowB="#f0e5d2" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#d6c5ad" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#b57d56" />
      <WarmChandelier position={[0, 4.42, 0]} />

      {/* 原木大长桌（长度 7.6，覆盖 8 个座位） */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.2]} />
          <primitive object={woodPlankMat('#b88354', '#633c1e', [3, 1], 0.6)} attach="material" />
        </mesh>
        {[
          [-3.3, -0.45],
          [-3.3, 0.45],
          [3.3, -0.45],
          [3.3, 0.45],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.36, z]} castShadow>
            <boxGeometry args={[0.12, 0.72, 0.12]} />
            <primitive object={mat('#7a5033')} attach="material" />
          </mesh>
        ))}
        {/* 桌心小台灯装饰 */}
        {[-1.8, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.1, 0.12, 0.08, 12]} />
              <primitive object={mat('#6e4832')} attach="material" />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.34, 8]} />
              <primitive object={mat('#c9a86a')} attach="material" />
            </mesh>
            <mesh position={[0, 0.44, 0]}>
              <cylinderGeometry args={[0.12, 0.22, 0.2, 14]} />
              <primitive object={mat('#fff1cc', { emissive: '#ffcf78', emissiveIntensity: 1.4 })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 地毯角落圆垫 + 微微起伏睡觉的 3D 橘猫 */}
      <SleepingRugCat position={[4.1, 0.02, 3.1]} />

      {/* 角落落地灯与大龟背竹绿植 */}
      <FloorLamp position={[-4.8, 0, -4.4]} />
      <TallPlant position={[4.8, 0, -4.4]} />

      <WindowCurtains width={6.4} z={-5.22} color="#283452" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* 窗外电影级深夜星空实景环幕 + 立体闪烁星辰 */}
      <VistaPanorama src="/vistas/night_study.jpg" />
      <StarField />
    </group>
  );
}

function Bookshelf({ position }: { position: [number, number, number] }) {
  const palette = ['#d66853', '#e9c46a', '#2a9d8f', '#457b9d', '#e76f51', '#a8dadc', '#9c6644', '#b5838d'];
  const books = useMemo(() => {
    const rnd = seededRandom(position[2] * 100 + 7);
    const out: { row: number; z: number; h: number; t: number; c: string }[] = [];
    for (let row = 0; row < 5; row++) {
      let z = -1.25;
      while (z < 1.18) {
        const t = 0.08 + rnd() * 0.09;
        const h = 0.28 + rnd() * 0.14;
        out.push({ row, z: z + t / 2, h, t: t - 0.015, c: palette[Math.floor(rnd() * palette.length)] });
        z += t + 0.01;
      }
    }
    return out;
  }, [position]);

  return (
    <group position={position}>
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 3.1, 2.9]} />
        <primitive object={mat('#8c5d3f')} attach="material" />
      </mesh>
      {[0.32, 0.92, 1.52, 2.12, 2.72].map((y) => (
        <mesh key={y} position={[0.1, y, 0]}>
          <boxGeometry args={[0.48, 0.06, 2.76]} />
          <primitive object={mat('#6e4832')} attach="material" />
        </mesh>
      ))}
      {books.map((b, i) => (
        <mesh key={i} position={[0.12, 0.35 + b.row * 0.6 + b.h / 2, b.z]} castShadow>
          <boxGeometry args={[0.32, b.h, b.t]} />
          <primitive object={mat(b.c)} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

function SleepingRugCat({ position }: { position: [number, number, number] }) {
  const body = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (body.current) body.current.scale.y = 0.6 + Math.sin(clock.elapsedTime * 1.4) * 0.05;
  });
  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        import('@/stores/useRoomStore').then(({ useRoomStore }) => useRoomStore.getState().openPetChat('rug_cat'));
        import('@/lib/audioEngine').then(({ getAudioEngine }) => getAudioEngine()?.petVoice('meow'));
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* 圆软垫 */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[0.68, 0.72, 0.1, 24]} />
        <primitive object={mat('#d68c74')} attach="material" />
      </mesh>
      {/* 蜷缩的橘猫 */}
      <group position={[0, 0.1, 0]} rotation={[0, -0.7, 0]}>
        <mesh ref={body} position={[0, 0.13, 0]} scale={[1.25, 0.6, 1.0]} castShadow>
          <sphereGeometry args={[0.26, 16, 12]} />
          <primitive object={mat('#f0a35e')} attach="material" />
        </mesh>
        <mesh position={[0.27, 0.16, 0.08]} castShadow>
          <sphereGeometry args={[0.15, 14, 12]} />
          <primitive object={mat('#f0a35e')} attach="material" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.3, 0.3, 0.08 + s * 0.08]} rotation={[s * 0.3, 0, -0.2]}>
            <coneGeometry args={[0.05, 0.1, 4]} />
            <primitive object={mat('#e88d42', { flat: true })} attach="material" />
          </mesh>
        ))}
        <mesh position={[-0.14, 0.08, 0.22]} rotation={[0, 0.7, Math.PI / 2]}>
          <capsuleGeometry args={[0.05, 0.3, 6, 10]} />
          <primitive object={mat('#e88d42')} attach="material" />
        </mesh>
      </group>
    </group>
  );
}

function FloorLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.26, 0.28, 0.08, 14]} />
        <primitive object={mat('#5c3d28')} attach="material" />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.03, 0.035, 2.2, 8]} />
        <primitive object={mat('#7a5236')} attach="material" />
      </mesh>
      <mesh position={[0, 2.28, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.38, 0.42, 16]} />
        <primitive object={mat('#fff2cf', { emissive: '#ffcb74', emissiveIntensity: 1.5 })} attach="material" />
      </mesh>
    </group>
  );
}

function TallPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.22, 0.6, 12]} />
        <primitive object={mat('#d99a70', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <dodecahedronGeometry args={[0.48, 0]} />
        <primitive object={mat('#5e9668', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[-0.22, 1.45, 0.12]} castShadow>
        <dodecahedronGeometry args={[0.34, 0]} />
        <primitive object={mat('#7ab682', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0.24, 1.32, -0.1]} castShadow>
        <dodecahedronGeometry args={[0.3, 0]} />
        <primitive object={mat('#8dc795', { flat: true })} attach="material" />
      </mesh>
    </group>
  );
}

const STAR_COUNT = 160;

/** 窗外微光星空：使用 InstancedMesh 渲染（SPEC §7） */
function StarField() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const stars = useMemo(() => {
    const rnd = seededRandom(8848);
    return Array.from({ length: STAR_COUNT }, () => ({
      x: (rnd() - 0.5) * 20,
      y: 0.6 + rnd() * 6.5,
      z: -8.5 - rnd() * 5,
      s: 0.03 + rnd() * 0.055,
      phase: rnd() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < STAR_COUNT; i++) {
      const st = stars[i];
      const twinkle = st.s * (0.7 + Math.sin(t * 2.2 + st.phase) * 0.35);
      dummy.position.set(st.x, st.y, st.z);
      dummy.scale.setScalar(twinkle);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, STAR_COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#fff7d6" toneMapped={false} />
    </instancedMesh>
  );
}
