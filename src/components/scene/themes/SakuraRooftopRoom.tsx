'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat } from '../materials';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 5：樱花天台（sakura_rooftop）
 * - 暮色粉紫天空 + 日式木质露台 + 铁艺护栏
 * - 低多边形盛开樱花树 + InstancedMesh 飘落樱花花瓣
 * - 头顶暖黄串灯 + 远方城市剪影与闪烁万家灯火
 */
export function SakuraRooftopRoom() {
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const petals = useMemo(() => {
    const rnd = seededRandom(9204);
    return Array.from({ length: 180 }, () => ({
      x: (rnd() - 0.5) * 15,
      y: rnd() * 6.5,
      z: (rnd() - 0.5) * 12,
      speedY: 0.45 + rnd() * 0.55,
      driftX: 0.4 + rnd() * 0.5,
      phase: rnd() * Math.PI * 2,
      s: 0.045 + rnd() * 0.04,
    }));
  }, []);

  const buildings = useMemo(() => {
    const rnd = seededRandom(4102);
    return Array.from({ length: 12 }, (_, i) => ({
      x: -11 + i * 2.0,
      z: -10.5 - rnd() * 3.5,
      w: 1.2 + rnd() * 0.8,
      h: 2.5 + rnd() * 4.5,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const mesh = petalsRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.y -= p.speedY * delta;
      p.x += p.driftX * delta;
      if (p.y < 0.05) {
        p.y = 6.2;
        p.x = -7.5 + ((i * 1.37) % 15);
      }
      if (p.x > 8) p.x = -8;
      dummy.position.set(p.x, p.y, p.z + Math.sin(t + p.phase) * 0.25);
      dummy.rotation.set(t * 1.2 + p.phase, t * 0.9 + p.phase, Math.sin(t + p.phase));
      dummy.scale.set(p.s, p.s * 0.6, p.s * 0.2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <color attach="background" args={['#241d38']} />
      <fog attach="fog" args={['#2c2242', 17, 42]} />
      <ambientLight intensity={0.55} color="#ffd1dc" />
      <hemisphereLight args={['#ffb7d5', '#3b2b4a', 0.58]} />
      <directionalLight
        position={[7, 11, 6]}
        intensity={1.1}
        color="#ffddb8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.3, -0.5]} color="#ffd58a" intensity={3.2} distance={12} decay={1.5} />

      {/* 露台木地板台基 */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[12.8, 0.6, 11.4]} />
        <primitive object={mat('#46353a')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.02, 11.0]} />
        <primitive object={mat('#c29572', { rough: 0.85 })} attach="material" />
      </mesh>

      {/* 后侧与左侧低矮天台铁艺护栏 */}
      <group position={[0, 0, -5.4]}>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[12.2, 0.07, 0.07]} />
          <primitive object={mat('#3e3848')} attach="material" />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[12.2, 0.04, 0.04]} />
          <primitive object={mat('#3e3848')} attach="material" />
        </mesh>
        {[-6, -4, -2, 0, 2, 4, 6].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 1.1, 6]} />
            <primitive object={mat('#3e3848')} attach="material" />
          </mesh>
        ))}
      </group>
      <group position={[-6.1, 0, 0]}>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[0.07, 0.07, 10.8]} />
          <primitive object={mat('#3e3848')} attach="material" />
        </mesh>
        {[-5, -2.5, 0, 2.5, 5].map((z) => (
          <mesh key={z} position={[0, 0.55, z]}>
            <cylinderGeometry args={[0.03, 0.03, 1.1, 6]} />
            <primitive object={mat('#3e3848')} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 露台木质长桌（z = -0.5，匹配 8 个座位） */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.08, 1.24]} />
          <primitive object={mat('#d1a37a', { rough: 0.65 })} attach="material" />
        </mesh>
        {[
          [-3.2, -0.45],
          [-3.2, 0.45],
          [3.2, -0.45],
          [3.2, 0.45],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.37, z]} castShadow>
            <boxGeometry args={[0.1, 0.72, 0.1]} />
            <primitive object={mat('#7e543c')} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 串灯木柱与暖色灯泡串 */}
      {[
        [-5.2, -4.6],
        [5.2, -4.6],
        [-5.2, 3.6],
        [5.2, 3.6],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.85, z]} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 3.7, 8]} />
          <primitive object={mat('#5c4134')} attach="material" />
        </mesh>
      ))}
      {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((x) => {
        const sag = Math.cos((x / 5.2) * (Math.PI / 2)) * -0.35;
        return (
          <mesh key={x} position={[x, 3.55 + sag, -4.6]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <primitive object={mat('#fff2c2', { emissive: '#ffcf70', emissiveIntensity: 2.8, toneMapped: false })} attach="material" />
          </mesh>
        );
      })}

      {/* 两棵低多边形盛开樱花树 */}
      <SakuraTree position={[-4.8, 0, -3.8]} scale={1.15} />
      <SakuraTree position={[4.9, 0, -3.6]} scale={1.0} />

      {/* 远方富士山雪峰剪影 + 红白观景塔 + 城市天际线 */}
      <group position={[-1.5, -1.0, -24]}>
        <mesh position={[0, 3.2, 0]}>
          <cylinderGeometry args={[3.95, 9.5, 6.4, 8]} />
          <primitive object={mat('#2d294a', { flat: true })} attach="material" />
        </mesh>
        <mesh position={[0, 8.75, 0]}>
          <coneGeometry args={[4.02, 4.7, 8]} />
          <primitive object={mat('#f3e8ff', { flat: true, emissive: '#ffd6eb', emissiveIntensity: 0.2 })} attach="material" />
        </mesh>
      </group>
      {/* 红白观景铁塔 */}
      <group position={[6.5, 1.5, -17.5]}>
        <mesh position={[0, 2.2, 0]}>
          <coneGeometry args={[0.9, 6.8, 4]} />
          <primitive object={mat('#e85d5d', { emissive: '#ff6b6b', emissiveIntensity: 0.45 })} attach="material" />
        </mesh>
        <mesh position={[0, 5.7, 0]}>
          <sphereGeometry args={[0.16, 8, 8]} />
          <meshBasicMaterial color="#ffe4a1" toneMapped={false} />
        </mesh>
      </group>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2 - 2.2, b.z]}>
          <mesh>
            <boxGeometry args={[b.w, b.h, 1.2]} />
            <primitive object={mat('#1c172e')} attach="material" />
          </mesh>
          <mesh position={[0, b.h * 0.2, 0.62]}>
            <planeGeometry args={[b.w * 0.55, 0.16]} />
            <meshBasicMaterial color="#ffe4a1" toneMapped={false} />
          </mesh>
          <mesh position={[0, -b.h * 0.08, 0.62]}>
            <planeGeometry args={[b.w * 0.4, 0.12]} />
            <meshBasicMaterial color="#ffb7ce" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* 飘落樱花花瓣（InstancedMesh） */}
      <instancedMesh ref={petalsRef} args={[undefined, undefined, petals.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffb7ce" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function SakuraTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 2.2, 8]} />
        <primitive object={mat('#5c3d32', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <dodecahedronGeometry args={[1.05, 0]} />
        <primitive object={mat('#ffa8c5', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[-0.7, 2.25, 0.35]} castShadow>
        <dodecahedronGeometry args={[0.72, 0]} />
        <primitive object={mat('#ffc2d6', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0.68, 2.3, -0.25]} castShadow>
        <dodecahedronGeometry args={[0.76, 0]} />
        <primitive object={mat('#ff94b8', { flat: true })} attach="material" />
      </mesh>
    </group>
  );
}
