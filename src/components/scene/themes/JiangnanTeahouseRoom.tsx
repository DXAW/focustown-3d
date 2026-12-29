'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { marbleMat, mat, woodPlankMat, wovenRugMat } from '../materials';
import { WindowGlass } from '../WindowGlass';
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
 * 场景 11：江南烟雨茶舍（jiangnan_teahouse）
 * - 扩建 16.8 × 13.8 新中式江南大茶室：中式花格落地观景窗 + 动态滑落雨滴 GLSL 玻璃、垂坠青瓷窗帘、实时走时黄铜挂钟、
 *   左墙青砖围炉壁炉、壁炉上方《千里江山青绿山水》与《江南水墨翠竹》高清国画壁画、博古藏书架、青瓷绿新中式沙发休闲角、红木功夫茶吧台
 * - 室外电影级高清实景江南水乡环幕 + 240 条前景 3D 细密烟雨丝，转动视角自带真实 3D 视差景深
 */
export function JiangnanTeahouseRoom() {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const floorWood = useMemo(() => woodPlankMat('#5e3d2b', '#2e1b11', [7, 6], 0.72), []);
  const tableWood = useMemo(() => woodPlankMat('#4d3020', '#24140b', [3, 1], 0.56), []);
  const rugMat = useMemo(() => wovenRugMat('#2e4d48', '#e6d8be', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#7a372e', '#ebd9b8', [4, 3]), []);
  const barStone = useMemo(() => marbleMat('#ded7c8', '#9e9586', [2, 1]), []);

  // 细密江南春雨（穿梭于落地窗与实景环幕之间）
  const drops = useMemo(() => {
    const rnd = seededRandom(7701);
    return Array.from({ length: 240 }, () => ({
      x: (rnd() - 0.5) * 26,
      y: rnd() * 14,
      z: -6.4 - rnd() * 12,
      speed: 7.5 + rnd() * 4.5,
    }));
  }, []);

  useFrame((_, delta) => {
    if (rainRef.current) {
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.y -= d.speed * delta;
        if (d.y < -2) d.y = 13;
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, 0, -0.05);
        dummy.scale.set(0.014, 0.38, 0.014);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <color attach="background" args={['#3b5c63']} />
      <fog attach="fog" args={['#6e8c8a', 24, 82]} />
      <ambientLight intensity={0.56} color="#cde0dc" />
      <hemisphereLight args={['#a9ccc6', '#3d2a1f', 0.58]} />
      <directionalLight
        position={[10, 14, 8]}
        intensity={1.05}
        color="#ffe6bd"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, -0.5]} color="#ffcb7a" intensity={3.4} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe73" intensity={2.4} distance={10} decay={1.6} />

      {/* 扩建 16.8 × 13.8 江南大茶室地板底座 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#2e1f17')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.4]} receiveShadow>
        <boxGeometry args={[16.8, 0.02, 13.8]} />
        <primitive object={floorWood} attach="material" />
      </mesh>
      <mesh position={[0, 0.02, -0.5]} receiveShadow>
        <boxGeometry args={[9.4, 0.03, 5.0]} />
        <primitive object={rugMat} attach="material" />
      </mesh>
      <mesh position={[-3.2, 0.02, 4.9]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 4.4]} />
        <primitive object={loungeRugMat} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：超宽新中式木格落地观景窗 + 烟雨玻璃 + 檐下暖红宫灯 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={16.2} height={3.95} position={[0, 2.58, 0.02]} mode="rain" />
        <mesh position={[0, 0.34, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.68, 0.28]} />
          <primitive object={mat('#472c1e')} attach="material" />
        </mesh>
        <mesh position={[0, 4.65, 0]}>
          <boxGeometry args={[16.8, 0.38, 0.32]} />
          <primitive object={mat('#3a2318')} attach="material" />
        </mesh>
        {[-8.26, -4.4, 4.4, 8.26].map((x) => (
          <mesh key={x} position={[x, 2.5, 0]}>
            <boxGeometry args={[0.18, 4.0, 0.24]} />
            <primitive object={mat('#472c1e')} attach="material" />
          </mesh>
        ))}
        {/* 檐下两盏温暖中式丝绸宫灯 */}
        {[-5.6, 5.6].map((x) => (
          <group key={x} position={[x, 3.85, 0.36]}>
            <mesh position={[0, 0.34, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.42, 6]} />
              <primitive object={mat('#c9a45c', { metal: 0.8 })} attach="material" />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.18, 0.16, 0.42, 8]} />
              <primitive object={mat('#ffb870', { emissive: '#e65a2e', emissiveIntensity: 1.9, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>
      <WindowCurtains width={16.2} z={-5.22} color="#3b665c" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* 左墙（x = -8.4）：宣纸米白粉墙 + 围炉煮茶石砌壁炉 + 千里江山/水墨翠竹国画廊 + 博古书架 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.8, 13.8]} />
          <primitive object={mat('#ebe3d3')} attach="material" />
        </mesh>
        <mesh position={[0.14, 0.62, 0]}>
          <boxGeometry args={[0.06, 1.24, 13.6]} />
          <primitive object={mat('#523422')} attach="material" />
        </mesh>
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="stone" />
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.15}
          height={1.42}
          theme="ink_mountains"
          frameColor="#4a2e1d"
        />
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#472c1d" />
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.48}
          theme="bamboo_ink"
          frameColor="#4a2e1d"
        />
        <FramedArtwork
          position={[0.18, 2.75, 4.9]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.55}
          height={1.48}
          theme="botanical_gold"
          frameColor="#8c6838"
        />
      </group>

      {/* 前侧新中式罗汉榻沙发阅读角（可坐 2 人）+ 翠竹绿植 + 枝形暖灯 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#2d574d" pillowA="#b83b32" pillowB="#ebd9b4" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#2c4f4a" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#d9cebc" />
      <WarmChandelier position={[0, 4.42, -0.5]} />

      {/* 右侧红木功夫茶吧台 + 紫砂茶壶 */}
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.0, 4.2]} />
          <primitive object={mat('#4a2d1d')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.34, 0.08, 4.35]} />
          <primitive object={barStone} attach="material" />
        </mesh>
        {/* 紫砂茶壶与青瓷茶杯 */}
        <mesh position={[0, 1.2, -0.8]} castShadow>
          <sphereGeometry args={[0.18, 12, 10]} />
          <primitive object={mat('#6e3628', { rough: 0.45 })} attach="material" />
        </mesh>
        <mesh position={[0.12, 1.13, -0.35]}>
          <cylinderGeometry args={[0.06, 0.045, 0.1, 10]} />
          <primitive object={mat('#7fa89a', { rough: 0.2 })} attach="material" />
        </mesh>
      </group>

      {/* 中央宋式榆木 8 人长桌 */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.18, 0.72, 0.85]} />
            <primitive object={mat('#3d2316')} attach="material" />
          </mesh>
        ))}
        {[-1.8, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.26, 12]} />
              <primitive object={mat('#ffe7ba', { emissive: '#ffae4f', emissiveIntensity: 2.1, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ========== 室外电影级江南烟雨古镇实景环幕 + 立体细雨丝 ========== */}
      <VistaPanorama src="/vistas/jiangnan_teahouse.jpg" />

      {/* 江南细雨丝 */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, drops.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#cce4e8" transparent opacity={0.38} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
