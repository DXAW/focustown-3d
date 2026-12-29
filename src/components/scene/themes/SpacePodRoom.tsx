'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, canvasTexture } from '../materials';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 6：星际观测舱（space_pod）——升级版
 * - 室外远景/高景：巨大的旋转蓝色地球（海洋 + 绿色/沙色大陆板块 + 极地冰盖 + 独立旋转白云层 + 淡蓝大气辉光 + 绕轨月球 + 深空星海与遥远土星）
 * - 室内精细装饰：奶油白与暖琥珀舱室、生态绿植舱、双联星图仪表台、漂浮全息太阳系星环、地面发光导引环
 */
export function SpacePodRoom() {
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const moonPivotRef = useRef<THREE.Group>(null);
  const holoRef = useRef<THREE.Group>(null);
  const starsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const earthTex = useMemo(
    () =>
      canvasTexture(512, 256, (ctx) => {
        // 深邃海洋渐变
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, '#eef7ff');
        g.addColorStop(0.1, '#1e5aa8');
        g.addColorStop(0.5, '#194f96');
        g.addColorStop(0.9, '#1e5aa8');
        g.addColorStop(1, '#eef7ff');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 256);

        // 大陆板块（亚欧、非洲、美洲、大洋洲风格色块）
        const blobs: [number, number, number, number, string][] = [
          [95, 95, 42, 32, '#4ea362'],
          [125, 165, 24, 34, '#5eb36d'],
          [265, 85, 58, 30, '#4d9f60'],
          [325, 108, 44, 24, '#65b372'],
          [275, 145, 30, 38, '#c2b06b'],
          [385, 175, 28, 18, '#b8945e'],
          [215, 72, 22, 16, '#56a868'],
          [440, 115, 18, 22, '#4ea362'],
        ];
        blobs.forEach(([x, y, rx, ry, col]) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2);
          ctx.fill();
        });
        // 极地冰盖
        ctx.fillStyle = '#f2f8ff';
        ctx.fillRect(0, 0, 512, 18);
        ctx.fillRect(0, 238, 512, 18);
      }),
    [],
  );

  const cloudTex = useMemo(
    () =>
      canvasTexture(512, 256, (ctx) => {
        ctx.clearRect(0, 0, 512, 256);
        const rnd = seededRandom(5050);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.22 + rnd() * 0.42})`;
          ctx.beginPath();
          ctx.ellipse(rnd() * 512, 25 + rnd() * 206, 18 + rnd() * 48, 5 + rnd() * 10, (rnd() - 0.5) * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    [],
  );

  useEffect(
    () => () => {
      earthTex.dispose();
      cloudTex.dispose();
    },
    [earthTex, cloudTex],
  );

  const stars = useMemo(() => {
    const rnd = seededRandom(2099);
    return Array.from({ length: 260 }, () => ({
      x: (rnd() - 0.5) * 34,
      y: -1 + rnd() * 13,
      z: -8.5 - rnd() * 14,
      s: 0.025 + rnd() * 0.06,
      phase: rnd() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (earthRef.current) earthRef.current.rotation.y += delta * 0.055;
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.08;
    if (moonPivotRef.current) moonPivotRef.current.rotation.y += delta * 0.12;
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

      {/* ========== 室外远景/高景：巨大的旋转蔚蓝地球 + 白云层 + 大气辉光 + 绕轨月球 + 深空星海 ========== */}
      <group position={[0.5, 2.4, -15.5]} rotation={[0.22, 0, -0.18]}>
        {/* 蔚蓝地球主体 */}
        <mesh ref={earthRef}>
          <sphereGeometry args={[4.2, 36, 28]} />
          <meshStandardMaterial map={earthTex} roughness={0.62} metalness={0.08} emissive="#0d2854" emissiveIntensity={0.35} />
        </mesh>
        {/* 独立缓慢自转的白云层 */}
        <mesh ref={cloudsRef}>
          <sphereGeometry args={[4.28, 32, 24]} />
          <meshStandardMaterial map={cloudTex} transparent opacity={0.85} depthWrite={false} roughness={0.9} />
        </mesh>
        {/* 淡蓝大气辉光圈 */}
        <mesh>
          <sphereGeometry args={[4.48, 32, 24]} />
          <meshBasicMaterial color="#68c5ff" transparent opacity={0.14} side={THREE.BackSide} toneMapped={false} />
        </mesh>
        {/* 绕地球公转的月球 */}
        <group ref={moonPivotRef} rotation={[0.15, 0.8, 0]}>
          <mesh position={[6.5, 0.6, 0]}>
            <sphereGeometry args={[0.72, 18, 14]} />
            <primitive object={mat('#d9dde6', { rough: 0.9, emissive: '#667085', emissiveIntensity: 0.25 })} attach="material" />
          </mesh>
        </group>
      </group>

      {/* 远景遥远土星 */}
      <group position={[-8.8, 5.2, -21]} rotation={[0.35, 0, 0.3]}>
        <mesh>
          <sphereGeometry args={[1.1, 18, 14]} />
          <primitive object={mat('#e8b882')} attach="material" />
        </mesh>
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <ringGeometry args={[1.5, 2.2, 32]} />
          <meshBasicMaterial color="#ffe4b8" transparent opacity={0.5} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>

      {/* 深空星海（InstancedMesh） */}
      <instancedMesh ref={starsRef} args={[undefined, undefined, stars.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#e6f2ff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
