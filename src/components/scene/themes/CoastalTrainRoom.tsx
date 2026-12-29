'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat } from '../materials';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 3：海边慢车（coastal_train）
 * - 复古木质海滨列车车厢（类似江之电 / 千与千寻海上列车）
 * - 宽大观海车窗 + 金橘色黄昏海面 + 飞驰而过的海岸电线杆与海鸥剪影（InstancedMesh）
 * - 车厢顶部拉环、暖黄壁灯、木质小桌与微幅列车行进轻晃
 */
export function CoastalTrainRoom() {
  const cabinRef = useRef<THREE.Group>(null);
  const polesRef = useRef<THREE.InstancedMesh>(null);
  const wavesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const waveData = useMemo(() => {
    const rnd = seededRandom(7731);
    return Array.from({ length: 140 }, () => ({
      x: (rnd() - 0.5) * 28,
      z: -5.5 - rnd() * 11,
      w: 0.5 + rnd() * 1.3,
      speed: 2.2 + rnd() * 1.4,
      phase: rnd() * Math.PI * 2,
    }));
  }, []);

  const poleX = useMemo(() => Array.from({ length: 7 }, (_, i) => -18 + i * 6), []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    // 列车微幅轻晃（极其柔和，不晕眩）
    if (cabinRef.current) {
      cabinRef.current.position.y = Math.sin(t * 2.8) * 0.014;
      cabinRef.current.rotation.z = Math.sin(t * 1.4) * 0.004;
    }
    // 窗外海岸电线杆缓缓向后掠过
    if (polesRef.current) {
      for (let i = 0; i < poleX.length; i++) {
        poleX[i] -= delta * 3.8;
        if (poleX[i] < -20) poleX[i] += 42;
        dummy.position.set(poleX[i], 1.3, -5.2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        polesRef.current.setMatrixAt(i, dummy.matrix);
      }
      polesRef.current.instanceMatrix.needsUpdate = true;
    }
    // 夕阳海面波光粼粼（InstancedMesh）
    if (wavesRef.current) {
      for (let i = 0; i < waveData.length; i++) {
        const w = waveData[i];
        w.x -= delta * w.speed;
        if (w.x < -14) w.x = 14;
        const shimmer = 0.65 + Math.sin(t * 3 + w.phase) * 0.35;
        dummy.position.set(w.x, -0.52, w.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(w.w * shimmer, 0.09, 1);
        dummy.updateMatrix();
        wavesRef.current.setMatrixAt(i, dummy.matrix);
      }
      wavesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 黄昏海滨天空与暖色光照 */}
      <color attach="background" args={['#2b223d']} />
      <fog attach="fog" args={['#3b2a47', 16, 40]} />
      <ambientLight intensity={0.55} color="#ffd0a8" />
      <hemisphereLight args={['#ffae7a', '#3c2a3e', 0.55]} />
      <directionalLight
        position={[5, 9, -8]}
        intensity={1.35}
        color="#ffb570"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[-2.5, 3.0, -0.8]} color="#ffd08a" intensity={2.6} distance={9} decay={1.6} />
      <pointLight position={[2.8, 3.0, -0.8]} color="#ffd08a" intensity={2.6} distance={9} decay={1.6} />

      {/* 车厢主体 */}
      <group ref={cabinRef}>
        {/* 车厢底板与复古红褐地毯过道 */}
        <mesh position={[0, -0.28, 0]} receiveShadow>
          <boxGeometry args={[13.2, 0.56, 7.6]} />
          <primitive object={mat('#3e2c24')} attach="material" />
        </mesh>
        <mesh position={[0, 0.01, 0]} receiveShadow>
          <boxGeometry args={[12.8, 0.02, 7.2]} />
          <primitive object={mat('#c79a6b', { rough: 0.78 })} attach="material" />
        </mesh>
        {/* 中央过道暖红条纹地毯 */}
        <mesh position={[0, 0.025, 0.2]} receiveShadow>
          <boxGeometry args={[12.4, 0.015, 1.4]} />
          <primitive object={mat('#8c3d3b', { rough: 0.95 })} attach="material" />
        </mesh>

        {/* 观海侧车壁（z = -3.5）：全景大车窗 */}
        <group position={[0, 0, -3.5]}>
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
            <boxGeometry args={[12.8, 1.16, 0.24]} />
            <primitive object={mat('#4e6b66')} attach="material" />
          </mesh>
          <mesh position={[0, 3.35, 0]}>
            <boxGeometry args={[12.8, 0.55, 0.28]} />
            <primitive object={mat('#f2e4ce')} attach="material" />
          </mesh>
          {/* 窗柱 */}
          {[-6.2, -3.4, 0.3, 3.9, 6.2].map((x) => (
            <mesh key={x} position={[x, 2.15, 0]} castShadow>
              <boxGeometry args={[0.28, 2.0, 0.26]} />
              <primitive object={mat('#7e5438')} attach="material" />
            </mesh>
          ))}
          {/* 窗台木条 */}
          <mesh position={[0, 1.18, 0.08]}>
            <boxGeometry args={[12.6, 0.08, 0.32]} />
            <primitive object={mat('#a97349')} attach="material" />
          </mesh>
          {/* 行李架 */}
          <mesh position={[0, 3.0, 0.32]}>
            <boxGeometry args={[11.6, 0.05, 0.48]} />
            <primitive object={mat('#c9a86a', { metal: 0.5, rough: 0.4 })} attach="material" />
          </mesh>
        </group>

        {/* 车厢左侧端墙（x = -6.4）+ 车门 */}
        <group position={[-6.4, 0, 0]}>
          <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 3.7, 7.2]} />
            <primitive object={mat('#e8dac3')} attach="material" />
          </mesh>
          <mesh position={[0.13, 1.3, 0.2]}>
            <boxGeometry args={[0.06, 2.4, 1.25]} />
            <primitive object={mat('#7e5438')} attach="material" />
          </mesh>
          <mesh position={[0.16, 1.75, 0.2]}>
            <boxGeometry args={[0.04, 0.9, 0.72]} />
            <primitive object={mat('#ffcf8a', { emissive: '#ffaa5e', emissiveIntensity: 0.5 })} attach="material" />
          </mesh>
        </group>

        {/* 3 组靠窗对坐卡座桌：(-3.4, -2.0), (0.3, -2.0), (3.9, -2.0) */}
        {[-3.4, 0.3, 3.9].map((x) => (
          <group key={x} position={[x, 0, -2.0]}>
            <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.07, 0.95]} />
              <primitive object={mat('#b87c4b', { rough: 0.6 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.37, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 0.72, 10]} />
              <primitive object={mat('#5c3c28')} attach="material" />
            </mesh>
            {/* 小暖灯 */}
            <mesh position={[0, 0.85, -0.34]}>
              <cylinderGeometry args={[0.06, 0.08, 0.14, 10]} />
              <primitive object={mat('#fff2c4', { emissive: '#ffbe5c', emissiveIntensity: 1.8 })} attach="material" />
            </mesh>
          </group>
        ))}

        {/* 过道另一侧吧台长桌（座位 6、7 在 z=1.8 面朝 -Z） */}
        <group position={[0, 0, 1.05]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 0.08, 0.78]} />
            <primitive object={mat('#b87c4b', { rough: 0.6 })} attach="material" />
          </mesh>
          {[-2.2, 2.2].map((x) => (
            <mesh key={x} position={[x, 0.37, 0]} castShadow>
              <boxGeometry args={[0.1, 0.72, 0.6]} />
              <primitive object={mat('#6e4830')} attach="material" />
            </mesh>
          ))}
        </group>

        {/* 车顶拉环扶手杆 */}
        <mesh position={[0, 3.25, 0.2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 11.4, 8]} />
          <primitive object={mat('#d6c6b2', { metal: 0.6, rough: 0.3 })} attach="material" />
        </mesh>
        {[-4, -2, 0, 2, 4].map((x) => (
          <group key={x} position={[x, 2.95, 0.2]}>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[0.02, 0.24, 0.02]} />
              <primitive object={mat('#8c5a3c')} attach="material" />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <torusGeometry args={[0.09, 0.018, 6, 16]} />
              <primitive object={mat('#f2efe8')} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 窗外黄昏海面 + 落日 + 飞驰海岸电线杆 */}
      <mesh position={[0, -0.62, -11.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 16]} />
        <primitive object={mat('#354f7a', { rough: 0.25, metal: 0.35 })} attach="material" />
      </mesh>
      {/* 落日余晖球 */}
      <mesh position={[-2.5, 2.4, -18]}>
        <sphereGeometry args={[1.9, 20, 20]} />
        <primitive object={mat('#ffd28a', { emissive: '#ff8a4c', emissiveIntensity: 2.0, toneMapped: false })} attach="material" />
      </mesh>
      <instancedMesh ref={wavesRef} args={[undefined, undefined, waveData.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffd99a" transparent opacity={0.75} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={polesRef} args={[undefined, undefined, poleX.length]}>
        <cylinderGeometry args={[0.06, 0.08, 4.6, 6]} />
        <primitive object={mat('#2b2538')} attach="material" />
      </instancedMesh>
    </group>
  );
}
