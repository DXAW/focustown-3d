'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  artworkPaintingMat,
  foliageClusterMat,
  marbleMat,
  mat,
  stoneBrickMat,
  type ArtworkTheme,
} from './materials';
import { getAudioEngine } from '@/lib/audioEngine';
import { useRoomStore } from '@/stores/useRoomStore';

/**
 * 豪华可交互 3D 壁炉（支持 marble 轻奢大理石 / holiday 纽约圣诞 / stone 阿尔卑斯石砌 / brick 复古红砖）
 * - 点击可添柴：触发劈啪炉火声效 + 火焰瞬时旺起 + 火星上升粒子
 * - 细节含：多级壁炉底座、古典立柱、炭火炉膛、交叉原木、双层摇曳火焰、炉台烛台/花瓶/摆钟与圣诞袜松枝
 */
export function GrandFireplace({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  style = 'marble',
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  style?: 'marble' | 'holiday' | 'stone' | 'brick';
}) {
  const flameRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const stokeAt = useRef(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (hovered) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  const bodyMat = useMemo(() => {
    if (style === 'stone') return stoneBrickMat('#7c7672', '#474240', [2, 3]);
    if (style === 'brick') return stoneBrickMat('#8c4a38', '#4d2b22', [3, 3]);
    if (style === 'holiday') return marbleMat('#f2ece1', '#b8ab98', [2, 2]);
    return marbleMat('#2d333d', '#6e7685', [2, 2]);
  }, [style]);

  const mantelMat = useMemo(() => {
    if (style === 'stone') return mat('#5c3924', { rough: 0.72 });
    if (style === 'brick') return mat('#5a3723', { rough: 0.65 });
    if (style === 'holiday') return mat('#f7f2ea', { rough: 0.35 });
    return marbleMat('#ebe4d8', '#a89d8e', [2, 1]);
  }, [style]);

  const pineGarlandMat = useMemo(() => foliageClusterMat('#1d4b31', '#3b7349', 41), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const elapsed = (Date.now() - stokeAt.current) / 1000;
    const boost = elapsed < 4.0 ? (1 - elapsed / 4.0) * 0.72 : 0;

    if (flameRef.current) {
      flameRef.current.scale.y = 0.92 + boost + Math.sin(t * 11) * 0.14 + Math.cos(t * 17) * 0.08;
      flameRef.current.scale.x = 1 + boost * 0.4;
      flameRef.current.scale.z = 1 + boost * 0.4;
      flameRef.current.rotation.y = Math.sin(t * 4.5) * 0.22;
    }
    if (sparksRef.current) {
      sparksRef.current.children.forEach((child, i) => {
        const p = (t * (0.45 + i * 0.08) + i * 0.23) % 1;
        child.position.set(
          Math.sin(t * 3 + i * 2.1) * 0.28,
          0.35 + p * 0.85,
          Math.cos(t * 2.4 + i) * 0.12,
        );
        const s = (1 - p) * (0.8 + boost * 0.7);
        child.scale.setScalar(Math.max(0.01, s));
      });
    }
    if (lightRef.current) {
      lightRef.current.intensity = 3.8 + boost * 4.5 + Math.sin(t * 13) * 0.45;
    }
  });

  const onStoke = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    stokeAt.current = Date.now();
    getAudioEngine()?.fireStoke();
    useRoomStore.getState().toast('往壁炉添了一把干燥胡桃木，暖意漫开整个房间 🔥', '🔥');
  };

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={onStoke}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* 炉台石座 */}
      <mesh position={[0, 0.09, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[2.75, 0.18, 1.15]} />
        <primitive object={mantelMat} attach="material" />
      </mesh>
      {/* 壁炉主体与烟道 */}
      <mesh position={[0, 0.92, -0.06]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.56, 0.86]} />
        <primitive object={bodyMat} attach="material" />
      </mesh>
      <mesh position={[0, 3.2, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 3.1, 0.62]} />
        <primitive object={bodyMat} attach="material" />
      </mesh>
      {/* 古典两侧装饰壁柱 */}
      {[-1.02, 1.02].map((x) => (
        <mesh key={x} position={[x, 0.92, 0.37]} castShadow>
          <boxGeometry args={[0.26, 1.48, 0.12]} />
          <primitive object={mantelMat} attach="material" />
        </mesh>
      ))}
      {/* 加厚壁炉檐台（Mantelpiece） */}
      <mesh position={[0, 1.76, 0.06]} castShadow receiveShadow>
        <boxGeometry args={[2.72, 0.14, 1.06]} />
        <primitive object={mantelMat} attach="material" />
      </mesh>
      <mesh position={[0, 1.66, 0.04]}>
        <boxGeometry args={[2.56, 0.07, 0.96]} />
        <primitive object={mat('#c9a45c', { metal: 0.72, rough: 0.28 })} attach="material" />
      </mesh>

      {/* 深邃耐火炉膛内腔 */}
      <mesh position={[0, 0.72, 0.22]}>
        <boxGeometry args={[1.48, 1.08, 0.56]} />
        <primitive object={mat('#171314', { rough: 0.95 })} attach="material" />
      </mesh>
      {/* 黄铜防火星护栏 */}
      <mesh position={[0, 0.25, 0.52]}>
        <boxGeometry args={[1.52, 0.05, 0.04]} />
        <primitive object={mat('#c9a259', { metal: 0.82, rough: 0.24 })} attach="material" />
      </mesh>
      {/* 暗红炽热炭床 */}
      <mesh position={[0, 0.23, 0.24]}>
        <boxGeometry args={[1.15, 0.08, 0.38]} />
        <primitive object={mat('#ff591e', { emissive: '#ff3b0a', emissiveIntensity: 2.2, toneMapped: false })} attach="material" />
      </mesh>
      {/* 交叉原木 */}
      <mesh position={[-0.08, 0.34, 0.24]} rotation={[0.15, 0.25, Math.PI / 2 - 0.18]}>
        <cylinderGeometry args={[0.075, 0.085, 0.95, 7]} />
        <primitive object={mat('#452919')} attach="material" />
      </mesh>
      <mesh position={[0.1, 0.36, 0.26]} rotation={[-0.12, -0.35, Math.PI / 2 + 0.16]}>
        <cylinderGeometry args={[0.07, 0.08, 0.88, 7]} />
        <primitive object={mat('#3b2214')} attach="material" />
      </mesh>

      {/* 多层摇曳火焰 */}
      <group ref={flameRef} position={[0, 0.55, 0.26]}>
        <mesh>
          <coneGeometry args={[0.28, 0.66, 7]} />
          <primitive object={mat('#ff852e', { emissive: '#ff6214', emissiveIntensity: 2.8, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[-0.22, -0.05, 0.04]} scale={0.76}>
          <coneGeometry args={[0.22, 0.54, 6]} />
          <primitive object={mat('#ff9d3b', { emissive: '#ff7b1c', emissiveIntensity: 2.6, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[0.2, -0.04, -0.02]} scale={0.72}>
          <coneGeometry args={[0.2, 0.5, 6]} />
          <primitive object={mat('#ffd269', { emissive: '#ffb838', emissiveIntensity: 3.1, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[0, -0.04, 0.08]} scale={0.62}>
          <coneGeometry args={[0.18, 0.45, 6]} />
          <primitive object={mat('#fff0b3', { emissive: '#ffd566', emissiveIntensity: 3.4, toneMapped: false })} attach="material" />
        </mesh>
      </group>

      {/* 升腾金色火星 */}
      <group ref={sparksRef} position={[0, 0.35, 0.28]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.022, 5, 5]} />
            <primitive object={mat('#ffe28a', { emissive: '#ffae38', emissiveIntensity: 3.4, toneMapped: false })} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 炉台摆件：黄铜双烛台 + 复古座钟 + 陶瓷插花瓶 */}
      <group position={[-0.95, 1.83, 0.24]}>
        {[0, 0.22].map((ox, k) => (
          <group key={k} position={[ox, 0, k * 0.06]}>
            <mesh position={[0, 0.14 - k * 0.03, 0]}>
              <cylinderGeometry args={[0.025, 0.055, 0.28 - k * 0.06, 10]} />
              <primitive object={mat('#d1aa5e', { metal: 0.85, rough: 0.2 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.31 - k * 0.05, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
              <primitive object={mat('#fff5e0')} attach="material" />
            </mesh>
            <mesh position={[0, 0.38 - k * 0.05, 0]}>
              <sphereGeometry args={[0.022, 6, 6]} />
              <primitive object={mat('#ffe699', { emissive: '#ffae38', emissiveIntensity: 3.2, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>
      {/* 炉台右侧陶瓷花瓶 */}
      <group position={[0.92, 1.83, 0.22]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.11, 0.32, 12]} />
          <primitive object={mat(style === 'holiday' ? '#9e2a2b' : '#3a5a58', { rough: 0.25, metal: 0.15 })} attach="material" />
        </mesh>
        <mesh position={[0, 0.38, 0]} material={pineGarlandMat}>
          <dodecahedronGeometry args={[0.14, 1]} />
        </mesh>
      </group>

      {/* 圣诞风格专属：松枝暖灯挂饰 + 3 只节日圣诞袜 */}
      {style === 'holiday' && (
        <group position={[0, 1.72, 0.56]}>
          {[-0.9, -0.45, 0, 0.45, 0.9].map((x, k) => (
            <group key={k} position={[x, Math.cos(x) * -0.05, 0]}>
              <mesh material={pineGarlandMat} scale={[1.3, 0.7, 0.7]}>
                <sphereGeometry args={[0.18, 10, 8]} />
              </mesh>
              <mesh position={[0, -0.03, 0.12]}>
                <sphereGeometry args={[0.042, 6, 6]} />
                <primitive
                  object={mat(k % 2 ? '#ffe59e' : '#d63031', {
                    emissive: k % 2 ? '#ffbb42' : '#801010',
                    emissiveIntensity: k % 2 ? 3.2 : 0.4,
                    toneMapped: false,
                  })}
                  attach="material"
                />
              </mesh>
            </group>
          ))}
          {[-0.65, 0, 0.65].map((x, k) => (
            <group key={k} position={[x, -0.34, 0.04]} rotation={[0, 0, 0.08 * (k - 1)]}>
              <mesh position={[0, 0.14, 0]}>
                <boxGeometry args={[0.16, 0.08, 0.07]} />
                <primitive object={mat('#f7f2e8')} attach="material" />
              </mesh>
              <mesh position={[0, -0.02, 0]}>
                <boxGeometry args={[0.14, 0.26, 0.06]} />
                <primitive object={mat(k === 1 ? '#2b593c' : '#b8292f')} attach="material" />
              </mesh>
              <mesh position={[0.05, -0.14, 0]}>
                <boxGeometry args={[0.2, 0.1, 0.06]} />
                <primitive object={mat(k === 1 ? '#2b593c' : '#b8292f')} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* 温暖炉火溢光 */}
      <pointLight ref={lightRef} position={[0, 0.85, 0.95]} color="#ff9347" intensity={3.8} distance={9.5} decay={1.7} />
    </group>
  );
}

/**
 * 博物馆级装裱壁画 / 名画画框（带黄铜顶部画廊射灯 + 卡纸衬边 + 立体金/胡桃木画框）
 */
export function FramedArtwork({
  position = [0, 2.5, 0],
  rotation = [0, 0, 0],
  width = 1.9,
  height = 1.38,
  theme = 'starry_skyline',
  frameColor = '#c59d54',
  withGalleryLight = true,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  theme?: ArtworkTheme;
  frameColor?: string;
  withGalleryLight?: boolean;
}) {
  const artMat = useMemo(() => artworkPaintingMat(theme), [theme]);

  return (
    <group position={position} rotation={rotation}>
      {/* 外层厚重立体画框 */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.16, height + 0.16, 0.07]} />
        <primitive object={mat(frameColor, { metal: 0.55, rough: 0.34 })} attach="material" />
      </mesh>
      {/* 博物馆米白卡纸内衬 */}
      <mesh position={[0, 0, 0.036]}>
        <planeGeometry args={[width + 0.04, height + 0.04]} />
        <primitive object={mat('#f3ecdf', { rough: 0.9 })} attach="material" />
      </mesh>
      {/* 程序化高清油画画面 */}
      <mesh position={[0, 0, 0.042]} material={artMat}>
        <planeGeometry args={[width - 0.1, height - 0.1]} />
      </mesh>
      {/* 顶部黄铜画廊壁画灯 */}
      {withGalleryLight && (
        <group position={[0, height / 2 + 0.22, 0.14]}>
          <mesh position={[0, 0, -0.08]}>
            <boxGeometry args={[0.06, 0.06, 0.18]} />
            <primitive object={mat('#c9a45c', { metal: 0.85, rough: 0.22 })} attach="material" />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.032, Math.min(width * 0.56, 1.15), 10]} />
            <primitive object={mat('#d4af64', { metal: 0.85, rough: 0.2 })} attach="material" />
          </mesh>
          <mesh position={[0, -0.025, 0.01]}>
            <boxGeometry args={[Math.min(width * 0.48, 1.0), 0.016, 0.025]} />
            <primitive object={mat('#fff0c2', { emissive: '#ffca6b', emissiveIntensity: 2.6, toneMapped: false })} attach="material" />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * 舒适阅读休闲角（丝绒/皮革双人沙发 + 撞色抱枕 + 云纹大理石茶几 + 黄铜弧形落地灯）
 */
export function LoungeSofaArea({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  sofaColor = '#2e524e',
  pillowA = '#d9a05b',
  pillowB = '#e8dfd1',
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  sofaColor?: string;
  pillowA?: string;
  pillowB?: string;
}) {
  const tableTop = useMemo(() => marbleMat('#f0eae0', '#bdb3a4', [1, 1]), []);

  return (
    <group position={position} rotation={rotation}>
      {/* 双人丝绒沙发 */}
      <group position={[0, 0, 0]}>
        {/* 胡桃木底座与细锥脚 */}
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.12, 0.94]} />
          <primitive object={mat('#3b2618')} attach="material" />
        </mesh>
        {[
          [-1.02, -0.36],
          [1.02, -0.36],
          [-1.02, 0.36],
          [1.02, 0.36],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.08, z]}>
            <cylinderGeometry args={[0.04, 0.025, 0.16, 8]} />
            <primitive object={mat('#b89252', { metal: 0.72, rough: 0.28 })} attach="material" />
          </mesh>
        ))}
        {/* 双块厚实坐垫 */}
        {[-0.52, 0.52].map((x) => (
          <mesh key={x} position={[x, 0.38, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.26, 0.84]} />
            <primitive object={mat(sofaColor, { rough: 0.88 })} attach="material" />
          </mesh>
        ))}
        {/* 高靠背、顶部圆润卷边与两侧弧形扶手 */}
        <mesh position={[0, 0.78, -0.34]} castShadow receiveShadow>
          <boxGeometry args={[2.22, 0.68, 0.26]} />
          <primitive object={mat(sofaColor, { rough: 0.88 })} attach="material" />
        </mesh>
        <mesh position={[0, 1.12, -0.34]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 2.22, 14]} />
          <primitive object={mat(sofaColor, { rough: 0.88 })} attach="material" />
        </mesh>
        {[-1.12, 1.12].map((x) => (
          <group key={x} position={[x, 0.56, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.22, 0.56, 0.94]} />
              <primitive object={mat(sofaColor, { rough: 0.88 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.11, 0.11, 0.94, 12]} />
              <primitive object={mat(sofaColor, { rough: 0.88 })} attach="material" />
            </mesh>
          </group>
        ))}
        {/* 搭在扶手上的手工针织保暖盖毯 */}
        <mesh position={[1.13, 0.68, 0.14]} rotation={[0, 0, -0.06]} castShadow>
          <boxGeometry args={[0.27, 0.36, 0.48]} />
          <primitive object={mat(pillowB, { rough: 0.95 })} attach="material" />
        </mesh>
        <mesh position={[1.26, 0.45, 0.14]}>
          <boxGeometry args={[0.04, 0.38, 0.46]} />
          <primitive object={mat(pillowB, { rough: 0.95 })} attach="material" />
        </mesh>
        {/* 两只蓬松撞色抱枕 */}
        <mesh position={[-0.78, 0.64, -0.08]} rotation={[-0.22, 0.28, 0.12]} castShadow>
          <boxGeometry args={[0.38, 0.36, 0.14]} />
          <primitive object={mat(pillowA, { rough: 0.92 })} attach="material" />
        </mesh>
        <mesh position={[0.78, 0.64, -0.08]} rotation={[-0.2, -0.25, -0.1]} castShadow>
          <boxGeometry args={[0.36, 0.36, 0.14]} />
          <primitive object={mat(pillowB, { rough: 0.92 })} attach="material" />
        </mesh>
      </group>

      {/* 前方云纹大理石黄铜镶边圆茶几 + 精装画册 + 暖光香薰蜡烛 */}
      <group position={[0, 0, 1.18]}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.06, 26]} />
          <primitive object={tableTop} attach="material" />
        </mesh>
        <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.625, 0.016, 10, 32]} />
          <primitive object={mat('#d1aa5e', { metal: 0.85, rough: 0.22 })} attach="material" />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.07, 0.22, 0.44, 14]} />
          <primitive object={mat('#c49f59', { metal: 0.82, rough: 0.24 })} attach="material" />
        </mesh>
        {/* 画册与香薰杯 */}
        <mesh position={[-0.16, 0.49, 0.05]} rotation={[0, 0.3, 0]}>
          <boxGeometry args={[0.34, 0.045, 0.25]} />
          <primitive object={mat('#273b54')} attach="material" />
        </mesh>
        <mesh position={[-0.14, 0.53, 0.04]} rotation={[0, 0.12, 0]}>
          <boxGeometry args={[0.28, 0.035, 0.2]} />
          <primitive object={mat('#8c3d35')} attach="material" />
        </mesh>
        <mesh position={[0.2, 0.53, -0.06]}>
          <cylinderGeometry args={[0.055, 0.055, 0.11, 12]} />
          <primitive object={mat('#f4ebe0')} attach="material" />
        </mesh>
        <mesh position={[0.2, 0.61, -0.06]}>
          <sphereGeometry args={[0.024, 8, 8]} />
          <primitive object={mat('#ffe599', { emissive: '#ffae38', emissiveIntensity: 3.0, toneMapped: false })} attach="material" />
        </mesh>
      </group>

      {/* 沙发旁黄铜弧形阅读落地灯 */}
      <group position={[1.55, 0, -0.15]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.22, 0.24, 0.08, 16]} />
          <primitive object={mat('#2b2d34', { rough: 0.3 })} attach="material" />
        </mesh>
        <mesh position={[0, 1.08, 0]}>
          <cylinderGeometry args={[0.024, 0.03, 2.08, 10]} />
          <primitive object={mat('#d1ab5e', { metal: 0.86, rough: 0.2 })} attach="material" />
        </mesh>
        <mesh position={[-0.24, 2.05, 0.12]} rotation={[0, 0, 0.58]}>
          <cylinderGeometry args={[0.02, 0.022, 0.62, 8]} />
          <primitive object={mat('#d1ab5e', { metal: 0.86, rough: 0.2 })} attach="material" />
        </mesh>
        <mesh position={[-0.48, 1.88, 0.18]}>
          <cylinderGeometry args={[0.16, 0.26, 0.24, 18]} />
          <primitive object={mat('#ffe9be', { emissive: '#ffbe66', emissiveIntensity: 2.3, toneMapped: false })} attach="material" />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 顶天立地复古书架（含丰富彩色精装书排、黄铜地球仪与柔和层板灯带）
 */
export function TallBookcase({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  woodColor = '#4f3524',
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  woodColor?: string;
}) {
  const bookColors = ['#b54a3c', '#3c668c', '#c99748', '#466b52', '#7a4d66', '#d8c3a5', '#2f455c'];
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.65, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 3.3, 0.08]} />
        <primitive object={mat(woodColor)} attach="material" />
      </mesh>
      {[-1.02, 1.02].map((x) => (
        <mesh key={x} position={[x, 1.65, 0]} castShadow>
          <boxGeometry args={[0.1, 3.3, 0.48]} />
          <primitive object={mat(woodColor)} attach="material" />
        </mesh>
      ))}
      {/* 顶部雕花装饰檐线 */}
      <mesh position={[0, 3.34, 0.02]}>
        <boxGeometry args={[2.24, 0.08, 0.56]} />
        <primitive object={mat(woodColor, { rough: 0.55 })} attach="material" />
      </mesh>
      {[0.12, 0.86, 1.56, 2.26, 2.96, 3.28].map((y, row) => (
        <group key={row}>
          <mesh position={[0, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.14, 0.07, 0.5]} />
            <primitive object={mat(woodColor)} attach="material" />
          </mesh>
          {row < 4 && (
            <group position={[0, y + 0.04, 0.02]}>
              {Array.from({ length: 11 }, (_, i) => {
                const bx = -0.84 + i * 0.165;
                if (row === 2 && (i === 5 || i === 6)) return null;
                const bh = 0.34 + ((i * 7 + row * 11) % 5) * 0.055;
                return (
                  <mesh key={i} position={[bx, bh / 2, 0]} rotation={[0, 0, i === 10 ? 0.12 : 0]}>
                    <boxGeometry args={[0.11, bh, 0.32]} />
                    <primitive object={mat(bookColors[(i + row * 3) % bookColors.length], { rough: 0.78 })} attach="material" />
                  </mesh>
                );
              })}
              <mesh position={[0, 0.62, -0.14]}>
                <boxGeometry args={[1.82, 0.018, 0.02]} />
                <primitive object={mat('#ffe7b0', { emissive: '#ffbe5e', emissiveIntensity: 1.9, toneMapped: false })} attach="material" />
              </mesh>
            </group>
          )}
        </group>
      ))}
      {/* 第三层中央复古黄铜小地球仪 */}
      <group position={[0.04, 1.62, 0.05]}>
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.03, 0.09, 0.16, 10]} />
          <primitive object={mat('#c9a45c', { metal: 0.85, rough: 0.22 })} attach="material" />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.15, 14, 12]} />
          <primitive object={mat('#4b738a', { rough: 0.45 })} attach="material" />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 室内大型绿植盆栽（琴叶榕 / 龟背竹造型 + 陶瓷/黄铜花盆）
 */
export function IndoorPlant({
  position = [0, 0, 0],
  scale = 1,
  potColor = '#d4c8b8',
}: {
  position?: [number, number, number];
  scale?: number;
  potColor?: string;
}) {
  const leafMat = useMemo(() => foliageClusterMat('#265438', '#4d8252', 77), []);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.56, 16]} />
        <primitive object={mat(potColor, { rough: 0.5 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.026, 8, 20]} />
        <primitive object={mat(potColor, { rough: 0.45 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.04, 12]} />
        <primitive object={mat('#3a291f')} attach="material" />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.032, 0.05, 0.96, 8]} />
        <primitive object={mat('#5c402c')} attach="material" />
      </mesh>
      {[
        [0, 1.65, 0, 0.36],
        [-0.24, 1.38, 0.16, 0.28],
        [0.25, 1.44, -0.14, 0.3],
        [0.14, 1.24, 0.24, 0.25],
        [-0.2, 1.18, -0.2, 0.26],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={leafMat} castShadow>
          <icosahedronGeometry args={[r, 1]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 挑高空间黄铜牛奶玻璃枝形吊灯（带柔和微摆与黄铜吊盘）
 */
export function WarmChandelier({
  position = [0, 4.35, -0.5],
}: {
  position?: [number, number, number];
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.55) * 0.01;
    }
  });
  return (
    <group ref={ref} position={position}>
      <mesh position={[0, 0.84, 0]}>
        <cylinderGeometry args={[0.14, 0.12, 0.05, 14]} />
        <primitive object={mat('#c9a45c', { metal: 0.86, rough: 0.2 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.85, 8]} />
        <primitive object={mat('#c9a45c', { metal: 0.86, rough: 0.2 })} attach="material" />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.028, 0.028, 3.6, 10]} />
        <primitive object={mat('#c9a45c', { metal: 0.86, rough: 0.2 })} attach="material" />
      </mesh>
      {[-1.6, -0.8, 0, 0.8, 1.6].map((x, i) => (
        <group key={i} position={[x, -0.16, i % 2 === 0 ? 0.18 : -0.18]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
            <primitive object={mat('#c9a45c', { metal: 0.86, rough: 0.2 })} attach="material" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.135, 16, 12]} />
            <primitive object={mat('#fff2d1', { emissive: '#ffca75', emissiveIntensity: 2.35, toneMapped: false })} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * 精品酒店级百褶垂坠落地窗帘（黄铜罗马杆 + 双侧多褶丝绒窗帘 + 金色束腰环，优雅框住落地窗外实景）
 */
export function WindowCurtains({
  width = 16.4,
  z = -5.22,
  color = '#3b6157',
}: {
  width?: number;
  z?: number;
  color?: string;
}) {
  const half = width / 2;
  return (
    <group position={[0, 0, z]}>
      {/* 黄铜罗马窗帘杆与两端装饰圆球 */}
      <mesh position={[0, 4.52, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, width + 0.3, 10]} />
        <primitive object={mat('#d4af64', { metal: 0.85, rough: 0.22 })} attach="material" />
      </mesh>
      {[-half - 0.16, half + 0.16].map((x) => (
        <mesh key={x} position={[x, 4.52, 0]}>
          <sphereGeometry args={[0.075, 12, 10]} />
          <primitive object={mat('#d4af64', { metal: 0.85, rough: 0.2 })} attach="material" />
        </mesh>
      ))}
      {/* 左右两侧 4 褶垂坠窗帘布 + 黄铜束带 */}
      {[-1, 1].map((side) => {
        const edgeX = side * (half - 0.22);
        return (
          <group key={side}>
            {[0, 1, 2, 3].map((p) => (
              <mesh
                key={p}
                position={[edgeX - side * p * 0.22, 2.36, (p % 2) * 0.05]}
                castShadow
                receiveShadow
              >
                <cylinderGeometry args={[0.12, 0.16, 4.28, 12]} />
                <primitive object={mat(color, { rough: 0.9 })} attach="material" />
              </mesh>
            ))}
            <mesh position={[edgeX - side * 0.32, 1.72, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.34, 0.025, 8, 18]} />
              <primitive object={mat('#d4af64', { metal: 0.85, rough: 0.24 })} attach="material" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/**
 * 实时走时复古黄铜挂钟（同步用户电脑当前真实小时/分钟/秒针）
 */
export function LiveWallClock({
  position = [-8.22, 3.65, 0.3],
  rotation = [0, Math.PI / 2, 0],
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const hourRef = useRef<THREE.Group>(null);
  const minRef = useRef<THREE.Group>(null);
  const secRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    if (hourRef.current) hourRef.current.rotation.z = -(h / 12) * Math.PI * 2;
    if (minRef.current) minRef.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (secRef.current) secRef.current.rotation.z = -(s / 60) * Math.PI * 2;
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <torusGeometry args={[0.38, 0.042, 12, 32]} />
        <primitive object={mat('#d4af64', { metal: 0.86, rough: 0.22 })} attach="material" />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <circleGeometry args={[0.37, 32]} />
        <primitive object={mat('#faf3e6', { rough: 0.55 })} attach="material" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const major = i % 3 === 0;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.004]} rotation={[0, 0, -a]}>
            <boxGeometry args={[major ? 0.024 : 0.012, major ? 0.07 : 0.036, 0.008]} />
            <primitive object={mat('#2b211a')} attach="material" />
          </mesh>
        );
      })}
      <group ref={hourRef} position={[0, 0, 0.014]}>
        <mesh position={[0, 0.075, 0]}>
          <boxGeometry args={[0.024, 0.16, 0.01]} />
          <primitive object={mat('#261d17')} attach="material" />
        </mesh>
      </group>
      <group ref={minRef} position={[0, 0, 0.02]}>
        <mesh position={[0, 0.11, 0]}>
          <boxGeometry args={[0.016, 0.23, 0.01]} />
          <primitive object={mat('#261d17')} attach="material" />
        </mesh>
      </group>
      <group ref={secRef} position={[0, 0, 0.025]}>
        <mesh position={[0, 0.115, 0]}>
          <boxGeometry args={[0.007, 0.25, 0.006]} />
          <primitive object={mat('#c44536')} attach="material" />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.03]}>
        <sphereGeometry args={[0.024, 10, 8]} />
        <primitive object={mat('#d4af64', { metal: 0.86, rough: 0.2 })} attach="material" />
      </mesh>
    </group>
  );
}

/**
 * 电影级室内暖光漂浮光尘（单次 Draw Call Points，在所有 13 个场景中营造通透温暖的空气景深感）
 */
export function AmbientDustMotes({ count = 72 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // 确定性伪随机，避免 SSR/CSR 差异
      const r1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      const r2 = Math.sin(i * 78.233 + 4.56) * 43758.5453;
      const r3 = Math.sin(i * 39.425 + 7.89) * 43758.5453;
      const fx = r1 - Math.floor(r1);
      const fy = r2 - Math.floor(r2);
      const fz = r3 - Math.floor(r3);
      const x = (fx - 0.5) * 14.5;
      const y = 0.65 + fy * 3.6;
      const z = -4.2 + fz * 9.5;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      s[i * 3] = x;
      s[i * 3 + 1] = y;
      s[i * 3 + 2] = fx * Math.PI * 2;
    }
    return { positions: pos, seeds: s };
  }, [count]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const attr = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const bx = seeds[i * 3];
      const by = seeds[i * 3 + 1];
      const ph = seeds[i * 3 + 2];
      arr[i * 3] = bx + Math.sin(t * 0.28 + ph) * 0.35;
      arr[i * 3 + 1] = by + Math.cos(t * 0.22 + ph * 1.3) * 0.22;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffe6b0"
        size={0.055}
        transparent
        opacity={0.45}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

/**
 * 3D 可交互墙壁软木便利贴留言板（自动同步 useUserStore.stickyNotes，点击打开便利贴墙）
 */
export function StickyNoteBoard3D({
  position = [-8.22, 2.35, 3.55],
  rotation = [0, Math.PI / 2, 0],
  notes,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  notes: { id: string; color: string }[];
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (hovered) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  const visible = notes.slice(0, 9);

  return (
    <group
      position={position}
      rotation={rotation}
      scale={0.78}
      onClick={(e) => {
        e.stopPropagation();
        useRoomStore.getState().setStickyBoardOpen(true);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* 实木外框 */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.64, 1.14, 0.06]} />
        <primitive object={mat('#5e3d28', { rough: 0.65 })} attach="material" />
      </mesh>
      {/* 暖色软木板芯 */}
      <mesh position={[0, 0, 0.025]}>
        <boxGeometry args={[1.48, 0.98, 0.03]} />
        <primitive object={mat(hovered ? '#c99b66' : '#b88954', { rough: 0.92 })} attach="material" />
      </mesh>
      {/* 顶栏小黄铜标牌 */}
      <mesh position={[0, 0.54, 0.035]}>
        <boxGeometry args={[0.42, 0.06, 0.02]} />
        <primitive object={mat('#d6b162', { metal: 0.8, rough: 0.25 })} attach="material" />
      </mesh>
      {/* 3×3 彩色手写便签与红/金小图钉 */}
      {visible.map((n, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = (col - 1) * 0.44 + ((idx % 2) * 0.03 - 0.015);
        const y = (1 - row) * 0.29 - 0.02;
        const rot = ((idx % 5) - 2) * 0.06;
        return (
          <group key={n.id} position={[x, y, 0.048]} rotation={[0, 0, rot]}>
            <mesh>
              <boxGeometry args={[0.31, 0.23, 0.01]} />
              <primitive
                object={mat(n.color, {
                  rough: 0.78,
                  emissive: n.color,
                  emissiveIntensity: hovered ? 0.24 : 0.12,
                })}
                attach="material"
              />
            </mesh>
            {/* 手写线条纹理模拟 */}
            <mesh position={[0, 0.02, 0.008]}>
              <boxGeometry args={[0.2, 0.016, 0.004]} />
              <primitive object={mat('#524238')} attach="material" />
            </mesh>
            <mesh position={[-0.03, -0.03, 0.008]}>
              <boxGeometry args={[0.14, 0.014, 0.004]} />
              <primitive object={mat('#6e5a4d')} attach="material" />
            </mesh>
            {/* 小红图钉 */}
            <mesh position={[0, 0.088, 0.016]}>
              <sphereGeometry args={[0.022, 8, 6]} />
              <primitive object={mat(idx % 2 === 0 ? '#e04f5f' : '#e6b84c', { rough: 0.3, metal: 0.4 })} attach="material" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
