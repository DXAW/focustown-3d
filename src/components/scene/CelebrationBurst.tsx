'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRoomStore } from '@/stores/useRoomStore';
import { seededRandom } from '@/lib/utils';

const COUNT = 80;
const DURATION = 4.2;

/** 专注完成 3D 金色星火庆典粒子（InstancedMesh，零常驻开销，自动归隐） */
export function CelebrationBurst() {
  const celebrationAt = useRoomStore((s) => s.celebrationAt);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rnd = seededRandom(7788);
    return Array.from({ length: COUNT }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 0.6 + rnd() * 4.5;
      return {
        x0: Math.cos(a) * r * 0.4,
        z0: Math.sin(a) * r * 0.4,
        vx: Math.cos(a) * (0.8 + rnd() * 1.8),
        vy: 1.8 + rnd() * 2.4,
        vz: Math.sin(a) * (0.8 + rnd() * 1.8),
        spin: (rnd() - 0.5) * 6,
        size: 0.045 + rnd() * 0.055,
      };
    });
  }, []);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const elapsed = (Date.now() - celebrationAt) / 1000;
    const alive = celebrationAt > 0 && elapsed >= 0 && elapsed < DURATION;
    mesh.visible = alive;
    if (!alive) return;

    const p = elapsed / DURATION;
    for (let i = 0; i < COUNT; i++) {
      const pt = particles[i];
      const y = 0.9 + pt.vy * elapsed - 0.55 * elapsed * elapsed;
      const scale = pt.size * (1 - p * 0.85) * (0.7 + 0.3 * Math.sin(elapsed * 8 + i));
      dummy.position.set(pt.x0 + pt.vx * elapsed, Math.max(0.1, y), pt.z0 + pt.vz * elapsed);
      dummy.rotation.set(elapsed * pt.spin, elapsed * pt.spin * 0.7, i);
      dummy.scale.setScalar(Math.max(0.001, scale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]} visible={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#ffe28a" toneMapped={false} />
    </instancedMesh>
  );
}
