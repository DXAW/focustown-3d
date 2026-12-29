'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat } from '../materials';
import { VistaPanorama } from '../VistaPanorama';
import { LiveWallClock } from '../RoomDecor';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 6：星际观测舱（space_pod）——电影实景版
 * - 室外电影级高清深空蔚蓝地球轨道全景环幕 + 260 颗 3D 闪烁深空星尘
 * - 室内精细装饰：奶油白与暖琥珀舱室、生态绿植舱、双联星图仪表台、实时舱内挂钟、漂浮全息太阳系星环、地面发光导引环
 */
export function SpacePodRoom() {
  const holoRef = useRef<THREE.Group>(null);
  const starsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const stars = useMemo(() => {
    const rnd = seededRandom(2099);
    return Array.from({ length: 260 }, () => ({
      x: (rnd() - 0.5) * 30,
      y: -1 + rnd() * 13,
      z: -7.5 - rnd() * 12,
      s: 0.025 + rnd() * 0.055,
      phase: rnd() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (holoRef.current) {
      holoRef.current.rotation.y += delta * 0.55;
      holoRef.current.position.y = 1.18 + Math.sin(t * 2) * 0.04;
    }
    if (starsRef.current) {
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const tw = st.s * (0.65 + Math.sin(t * 2.4 + st.phase) * 0.35);
        dummy.position.set(st.x, st.y, st.z);
        dummy.scale.setScalar(tw);
        dummy.updateMatrix();
        starsRef.current.setMatrixAt(i, dummy.matrix);
      }
      starsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <color attach="background" args={['#060916']} />
      <fog attach="fog" args={['#060916', 22, 52]} />
      <ambientLight intensity={0.48} color="#a4cbff" />
      <hemisphereLight args={['#8fb8ff', '#2b2438', 0.48]} />
      <directionalLight
        position={[9, 11, 8]}
        intensity={1.15}
        color="#ffe5c8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.2, 0]} color="#ffd08a" intensity={3.2} distance={12} decay={1.5} />
      <pointLight position={[0, 2.0, -5.5]} color="#68b5ff" intensity={2.4} distance={10} decay={1.7} />

      {/* 舱室底座与暖灰科技地板 */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[12.8, 0.6, 11.4]} />
        <primitive object={mat('#1d2438')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.02, 11.0]} />
        <primitive object={mat('#d8dce6', { rough: 0.65, metal: 0.15 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.9, 4.02, 48]} />
        <meshBasicMaterial color="#ffb35c" transparent opacity={0.65} toneMapped={false} />
      </mesh>

      {/* 后墙（z = -5.5）：大弧度观景舷窗框架 */}
      <group position={[0, 0, -5.5]}>
        <mesh position={[0, 0.5, 0]} receiveShadow>
          <boxGeometry args={[12.4, 1.0, 0.3]} />
          <primitive object={mat('#e8ebf2')} attach="material" />
        </mesh>
        <mesh position={[0, 3.85, 0]}>
          <boxGeometry args={[12.4, 0.5, 0.34]} />
          <primitive object={mat('#e8ebf2')} attach="material" />
        </mesh>
        {[-6.05, -2.8, 2.8, 6.05].map((x) => (
          <mesh key={x} position={[x, 2.25, 0]} castShadow>
            <boxGeometry args={[0.28, 2.75, 0.34]} />
            <primitive object={mat('#cfd6e3')} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 1.02, 0.16]}>
          <boxGeometry args={[11.8, 0.05, 0.04]} />
          <meshBasicMaterial color="#72efdd" toneMapped={false} />
        </mesh>
      </group>

      {/* 左墙（x = -6.2）：生态绿植舱 + 双联星图控制台 */}
      <group position={[-6.2, 0, 0]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 4.0, 11.0]} />
          <primitive object={mat('#e4e8f0')} attach="material" />
        </mesh>
        <group position={[0.65, 0, -2.6]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.52, 0.56, 0.5, 16]} />
            <primitive object={mat('#3a4560')} attach="material" />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <dodecahedronGeometry args={[0.38, 0]} />
            <primitive object={mat('#74c69d', { flat: true })} attach="material" />
          </mesh>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.48, 0.48, 1.3, 16]} />
            <meshStandardMaterial color="#a8e6ff" transparent opacity={0.18} roughness={0.1} />
          </mesh>
        </group>
        {/* 星图与轨道监控屏 */}
        <mesh position={[0.18, 2.35, 1.4]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.5, 1.2]} />
          <primitive object={mat('#132440', { emissive: '#5ea8ff', emissiveIntensity: 0.65 })} attach="material" />
        </mesh>
        {/* 宇航控制台底座 */}
        <mesh position={[0.55, 0.55, 1.4]} castShadow>
          <boxGeometry args={[0.7, 1.1, 2.6]} />
          <primitive object={mat('#cfd6e3')} attach="material" />
        </mesh>
      </group>

      {/* 中央观测长桌 + 漂浮太阳系全息 */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={mat('#f0f3f8', { rough: 0.45, metal: 0.1 })} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.16, 0.72, 0.86]} />
            <primitive object={mat('#3b4663')} attach="material" />
          </mesh>
        ))}
        <group ref={holoRef} position={[0, 1.18, 0]}>
          <mesh>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color="#ffd166" toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[0.22, 0.012, 8, 28]} />
            <meshBasicMaterial color="#72efdd" toneMapped={false} />
          </mesh>
          <mesh position={[0.22, 0, 0]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshBasicMaterial color="#68b5ff" toneMapped={false} />
          </mesh>
        </group>
      </group>

      <LiveWallClock position={[-6.02, 3.35, 1.2]} />

      {/* ========== 室外电影级高清蔚蓝地球深空实景环幕 + 闪烁星海 ========== */}
      <VistaPanorama src="/vistas/space_pod.jpg" radius={22} height={19.5} y={2.8} z={-5.2} />

      {/* 深空星海（InstancedMesh） */}
      <instancedMesh ref={starsRef} args={[undefined, undefined, stars.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#e6f2ff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
