'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, sunbeamMat, woodPlankMat, wovenRugMat } from '../materials';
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
 * 场景 7：金色晨曦雪林大木屋（snow_chalet）
 * - 扩建 16.8 × 13.8 阿尔卑斯挑高木屋大厅：冬日霜花超宽全景落地窗、酒棕厚窗帘、实时挂钟、左墙可点击添柴的豪华石砌壁炉、
 *   壁炉上方阿尔卑斯金色雪峰油画壁画、顶天立地实木书架、墙挂复古滑雪板、焦糖皮革炉边沙发阅读角、黄铜枝形吊灯与热可可吧台
 * - 室外电影级高清实景晨曦雪林木屋环幕 + 双层 3D 银白飘雪与金色晨光散景粒子 + 丁达尔体积光柱
 */
export function SnowChaletRoom() {
  const snowRef = useRef<THREE.InstancedMesh>(null);
  const goldBokehRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const floorWood = useMemo(() => woodPlankMat('#b8875a', '#6e4526', [7, 6], 0.78), []);
  const tableWood = useMemo(() => woodPlankMat('#a77346', '#5c361a', [3, 1], 0.6), []);
  const rugMat = useMemo(() => wovenRugMat('#a34740', '#f5ead6', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#8c4338', '#f2e4cc', [4, 3]), []);
  const beamMat = useMemo(() => sunbeamMat('#ffe09e', 0.32), []);

  // 双层飘雪：银白雪花 + 晨曦暖金光斑（穿梭于霜花玻璃与实景雪林环幕之间）
  const flakes = useMemo(() => {
    const rnd = seededRandom(2027);
    return Array.from({ length: 300 }, () => ({
      x: (rnd() - 0.5) * 26,
      y: rnd() * 13,
      z: -6.0 - rnd() * 12,
      speed: 0.65 + rnd() * 0.9,
      phase: rnd() * Math.PI * 2,
      s: 0.032 + rnd() * 0.045,
    }));
  }, []);

  const goldFlakes = useMemo(() => {
    const rnd = seededRandom(9081);
    return Array.from({ length: 110 }, () => ({
      x: -6 + rnd() * 18,
      y: 0.5 + rnd() * 11,
      z: -6.2 - rnd() * 11,
      speed: 0.35 + rnd() * 0.55,
      phase: rnd() * Math.PI * 2,
      s: 0.048 + rnd() * 0.065,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (snowRef.current) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y -= f.speed * delta;
        if (f.y < -0.6) f.y = 12.2;
        dummy.position.set(f.x + Math.sin(t * 0.7 + f.phase) * 0.45, f.y, f.z);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        snowRef.current.setMatrixAt(i, dummy.matrix);
      }
      snowRef.current.instanceMatrix.needsUpdate = true;
    }
    if (goldBokehRef.current) {
      for (let i = 0; i < goldFlakes.length; i++) {
        const f = goldFlakes[i];
        f.y -= f.speed * delta;
        if (f.y < -0.4) f.y = 11.2;
        dummy.position.set(f.x + Math.cos(t * 0.55 + f.phase) * 0.5, f.y, f.z);
        dummy.scale.setScalar(f.s * (0.75 + 0.25 * Math.sin(t * 2.5 + f.phase)));
        dummy.updateMatrix();
        goldBokehRef.current.setMatrixAt(i, dummy.matrix);
      }
      goldBokehRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <color attach="background" args={['#6e8399']} />
      <fog attach="fog" args={['#c9bcab', 18, 66]} />
      <ambientLight intensity={0.62} color="#e8eef7" />
      <hemisphereLight args={['#ffe8bd', '#52443c', 0.65]} />
      <directionalLight
        position={[14, 15, -6]}
        intensity={1.55}
        color="#ffdfa6"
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

      {/* 扩建 16.8 × 13.8 阿尔卑斯木屋大厅底座与松木地板 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#3e2a1e')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.4]} receiveShadow>
        <boxGeometry args={[16.8, 0.02, 13.8]} />
        <primitive object={floorWood} attach="material" />
      </mesh>
      {/* 北欧红白几何编织毛绒地毯 + 炉边休闲地毯 */}
      <mesh position={[0, 0.02, -0.5]} receiveShadow>
        <boxGeometry args={[9.4, 0.03, 5.0]} />
        <primitive object={rugMat} attach="material" />
      </mesh>
      <mesh position={[0, 0.024, -0.5]}>
        <boxGeometry args={[8.4, 0.03, 4.1]} />
        <primitive object={mat('#f3e8d7', { rough: 0.96 })} attach="material" />
      </mesh>
      <mesh position={[-3.2, 0.02, 4.9]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 4.4]} />
        <primitive object={loungeRugMat} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：超宽 16.8m 雪林观景落地窗 + 冬日霜花玻璃 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={16.2} height={3.75} position={[0, 2.68, 0.02]} mode="frost" />
        <mesh position={[0, 0.4, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.8, 0.28]} />
          <primitive object={mat('#7d5034')} attach="material" />
        </mesh>
        <mesh position={[0, 4.62, 0]}>
          <boxGeometry args={[16.8, 0.42, 0.32]} />
          <primitive object={mat('#5c3924')} attach="material" />
        </mesh>
        {[-8.25, -3.6, 3.6, 8.25].map((x) => (
          <mesh key={x} position={[x, 2.6, 0]} castShadow>
            <boxGeometry args={[0.24, 3.7, 0.3]} />
            <primitive object={mat('#6e452b')} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 0.84, 0.14]}>
          <boxGeometry args={[16.4, 0.08, 0.32]} />
          <primitive object={mat('#9a6642')} attach="material" />
        </mesh>
      </group>

      {/* 左墙（x = -8.4）：原木挑高墙 + 豪华可点击添柴石砌壁炉 + 阿尔卑斯雪峰巨幅壁画 + 书架 + 滑雪板 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 4.8, 13.8]} />
          <primitive object={mat('#8c5a3b')} attach="material" />
        </mesh>
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="stone" />
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.42}
          theme="alpine_sunrise"
          frameColor="#5c3822"
        />
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#6b4429" />
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.15}
          height={1.48}
          theme="impression_park"
          frameColor="#5c3822"
        />
        {/* 复古交叉滑雪板挂饰 */}
        <group position={[0.2, 2.55, 5.1]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[0, 0, 0.45]}>
            <boxGeometry args={[0.15, 1.85, 0.04]} />
            <primitive object={mat('#c84b31')} attach="material" />
          </mesh>
          <mesh rotation={[0, 0, -0.45]}>
            <boxGeometry args={[0.15, 1.85, 0.04]} />
            <primitive object={mat('#2d6a4f')} attach="material" />
          </mesh>
        </group>
      </group>

      {/* 前侧炉边焦糖皮沙发休闲角 + 室内绿植 + 挑高枝形吊灯 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#8a4d2c" pillowA="#e6d3b3" pillowB="#a34038" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#b57f50" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#d8cab4" />
      <WarmChandelier position={[0, 4.42, -0.5]} />

      {/* 右侧加长热可可与手工甜点木质吧台 */}
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.0, 4.2]} />
          <primitive object={mat('#7a4e32')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.34, 0.08, 4.35]} />
          <primitive object={mat('#d9b58e')} attach="material" />
        </mesh>
        <mesh position={[0, 1.24, -0.9]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 0.36, 12]} />
          <primitive object={mat('#c9824f', { metal: 0.65, rough: 0.3 })} attach="material" />
        </mesh>
      </group>

      {/* 中央木屋大长桌（z = -0.5，8 座） */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.18, 0.72, 0.85]} />
            <primitive object={mat('#6e462b')} attach="material" />
          </mesh>
        ))}
        {[-1.8, 0, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.16, 10]} />
              <primitive object={mat('#fff4e0')} attach="material" />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <primitive object={mat('#ffe28a', { emissive: '#ffae42', emissiveIntensity: 3.2, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      <WindowCurtains width={16.2} z={-5.22} color="#6b3828" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* ========== 室外电影级金色晨曦童话雪林实景环幕 + 体积光柱与双层飘雪 ========== */}
      <VistaPanorama src="/vistas/snow_chalet.jpg" />

      {/* 体积晨曦金色光柱（斜穿窗外雪林的丁达尔效应） */}
      {[
        { pos: [4.2, 6.2, -13], rot: [0, 0, -0.42], size: [4.6, 16] },
        { pos: [-1.5, 5.8, -14.5], rot: [0, 0, -0.38], size: [4.0, 15] },
      ].map((b, i) => (
        <mesh key={i} position={b.pos as [number, number, number]} rotation={b.rot as [number, number, number]} material={beamMat}>
          <planeGeometry args={b.size as [number, number]} />
        </mesh>
      ))}

      {/* 双层飘雪：银白雪花 + 暖金晨曦散景粒子 */}
      <instancedMesh ref={snowRef} args={[undefined, undefined, flakes.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={goldBokehRef} args={[undefined, undefined, goldFlakes.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#ffe096" transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
