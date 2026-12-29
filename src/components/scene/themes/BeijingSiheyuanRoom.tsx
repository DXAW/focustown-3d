'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { marbleMat, mat, sunbeamMat, woodPlankMat, wovenRugMat } from '../materials';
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
 * 场景 13：故宫秋韵红墙书院（beijing_siheyuan）
 * - 扩建 16.8 × 13.8 北京四合院宫廷大书房：朱红明柱与全景格栅观院落地窗、朱红垂坠窗帘、实时挂钟、左墙青砖红炉壁炉、
 *   《故宫红墙金秋银杏》与《千里江山》国画壁画、紫檀书架、朱红新中式丝绒沙发休闲角、黄铜枝形吊灯与茶点长案
 * - 室外电影级高清实景故宫红墙银杏环幕 + 260 片漫天飘落 3D 金色银杏叶 + 暖秋斜阳体积光束
 */
export function BeijingSiheyuanRoom() {
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const floorWood = useMemo(() => woodPlankMat('#875637', '#4a2c19', [7, 6], 0.72), []);
  const tableWood = useMemo(() => woodPlankMat('#6e3f24', '#381e10', [3, 1], 0.56), []);
  const rugMat = useMemo(() => wovenRugMat('#8c2d27', '#f2d394', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#b8893c', '#f5e7c6', [4, 3]), []);
  const barMarble = useMemo(() => marbleMat('#f0eae0', '#bdb3a4', [2, 1]), []);
  const beamMat = useMemo(() => sunbeamMat('#ffde8f', 0.28), []);

  // 260 片漫天飘落的金色银杏叶（穿梭于窗框与故宫秋韵实景环幕之间）
  const leaves = useMemo(() => {
    const rnd = seededRandom(1001);
    return Array.from({ length: 260 }, () => ({
      x: (rnd() - 0.5) * 26,
      y: 0.5 + rnd() * 14,
      z: -6.4 - rnd() * 12,
      speed: 0.65 + rnd() * 0.85,
      phase: rnd() * Math.PI * 2,
      s: 0.08 + rnd() * 0.09,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (leafRef.current) {
      for (let i = 0; i < leaves.length; i++) {
        const f = leaves[i];
        f.y -= f.speed * delta;
        if (f.y < -0.5) f.y = 13.5;
        dummy.position.set(f.x + Math.sin(t * 1.1 + f.phase) * 0.85, f.y, f.z);
        dummy.rotation.set(t * 1.5 + f.phase, t * 1.1 + i, Math.sin(t + i) * 0.8);
        dummy.scale.set(f.s, f.s * 0.75, f.s * 0.25);
        dummy.updateMatrix();
        leafRef.current.setMatrixAt(i, dummy.matrix);
      }
      leafRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <color attach="background" args={['#94a4b3']} />
      <fog attach="fog" args={['#dbc6a4', 24, 78]} />
      <ambientLight intensity={0.62} color="#fff0d9" />
      <hemisphereLight args={['#ffe3b0', '#5e3c2b', 0.62]} />
      <directionalLight
        position={[14, 16, -4]}
        intensity={1.45}
        color="#ffdfa0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, -0.5]} color="#ffcb7a" intensity={3.3} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe73" intensity={2.4} distance={10} decay={1.6} />

      {/* 扩建 16.8 × 13.8 故宫秋韵大书院地板底座 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#3d231a')} attach="material" />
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

      {/* 后墙（z = -5.5）：朱红宫廷圆柱 + 敞亮观院全景窗 + 雕花楣梁 */}
      <group position={[0, 0, -5.5]}>
        <mesh position={[0, 0.34, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.68, 0.28]} />
          <primitive object={mat('#8c2620')} attach="material" />
        </mesh>
        <mesh position={[0, 4.62, 0]}>
          <boxGeometry args={[16.8, 0.42, 0.34]} />
          <primitive object={mat('#7a1f1a')} attach="material" />
        </mesh>
        {/* 描金梁线 */}
        <mesh position={[0, 4.4, 0.18]}>
          <boxGeometry args={[16.4, 0.07, 0.06]} />
          <primitive object={mat('#e0b454', { metal: 0.65, rough: 0.3 })} attach="material" />
        </mesh>
        {[-8.22, -4.4, 4.4, 8.22].map((x) => (
          <mesh key={x} position={[x, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.15, 4.1, 12]} />
            <primitive object={mat('#942822', { rough: 0.45 })} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 左墙（x = -8.4）：暖米宫院墙 + 复古红砖壁炉 + 故宫金秋银杏/千里江山壁画廊 + 紫檀书架 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.8, 13.8]} />
          <primitive object={mat('#eadfc9')} attach="material" />
        </mesh>
        <mesh position={[0.14, 0.62, 0]}>
          <boxGeometry args={[0.06, 1.24, 13.6]} />
          <primitive object={mat('#872721')} attach="material" />
        </mesh>
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="brick" />
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.15}
          height={1.42}
          theme="ginkgo_palace"
          frameColor="#c99c4a"
        />
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#5c2820" />
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.48}
          theme="ink_mountains"
          frameColor="#c99c4a"
        />
        <FramedArtwork
          position={[0.18, 2.75, 4.9]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.55}
          height={1.48}
          theme="bamboo_ink"
          frameColor="#5c2820"
        />
      </group>

      {/* 前侧朱红新中式沙发休闲角（可坐 2 人）+ 盆栽 + 黄铜枝形吊灯 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#8c2b26" pillowA="#e8be64" pillowB="#2b5748" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#c99748" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#8c2b26" />
      <WarmChandelier position={[0, 4.42, -0.5]} />
      <WindowCurtains width={16.2} z={-5.22} color="#8a2d27" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* 右侧中式茶点案台 */}
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.0, 4.2]} />
          <primitive object={mat('#6e2c22')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.34, 0.08, 4.35]} />
          <primitive object={barMarble} attach="material" />
        </mesh>
        <mesh position={[0, 1.24, -0.8]}>
          <cylinderGeometry args={[0.16, 0.14, 0.34, 12]} />
          <primitive object={mat('#e6c26e', { metal: 0.65, rough: 0.28 })} attach="material" />
        </mesh>
      </group>

      {/* 中央紫檀色 8 人书院长桌 */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.18, 0.72, 0.85]} />
            <primitive object={mat('#4d2318')} attach="material" />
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

      {/* ========== 室外电影级故宫秋韵红墙银杏实景环幕 + 金秋光束与飘落银杏叶 ========== */}
      <VistaPanorama src="/vistas/beijing_siheyuan.jpg" />

      {/* 金秋午后暖阳体积光束 */}
      {[
        { pos: [4.5, 6.2, -13], rot: [0, 0, -0.44], size: [4.8, 16] },
        { pos: [-2.2, 6.0, -14.5], rot: [0, 0, -0.4], size: [4.2, 15] },
      ].map((b, i) => (
        <mesh key={i} position={b.pos as [number, number, number]} rotation={b.rot as [number, number, number]} material={beamMat}>
          <planeGeometry args={b.size as [number, number]} />
        </mesh>
      ))}

      {/* 260 片漫天飘落的 3D 金色银杏叶 */}
      <instancedMesh ref={leafRef} args={[undefined, undefined, leaves.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ffd54f" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
