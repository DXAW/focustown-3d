'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, woodPlankMat, wovenRugMat } from '../materials';
import { seededRandom } from '@/lib/utils';
import { useRoomStore } from '@/stores/useRoomStore';
import { playChime } from '@/lib/audioEngine';

const GLOBE_QUOTES = [
  '「世界是一本书，不旅行的人只读了其中一页。」🌍',
  '「把心静下来，纸页翻动间便已行过万里山海。」📖',
  '「萤火虫在森林里发光，你也在自己的轨道上熠熠生辉。」✨',
  '「慢慢来，每一次安静阅读都在拓宽你看见的世界。」🌿',
];

/**
 * 场景 4：森林图书馆（forest_lib）
 * - 树屋原木地板 + 拱形森系大窗 + 窗外低多边形松林
 * - InstancedMesh 飘浮金色萤火虫 + 垂吊常春藤 + 复古黄铜阅读台灯 + 可转动复古地球仪
 */
export function ForestLibraryRoom() {
  const firefliesRef = useRef<THREE.InstancedMesh>(null);
  const globeRef = useRef<THREE.Mesh>(null);
  const globeSpeed = useRef(0.25);
  const [globeHover, setGlobeHover] = useState(false);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (globeHover) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [globeHover]);

  const floorWood = useMemo(() => woodPlankMat('#a97c52', '#5c3c22', [5, 5], 0.8), []);
  const tableWood = useMemo(() => woodPlankMat('#9a6a42', '#4f2f16', [3, 1], 0.62), []);
  const mossRug = useMemo(() => wovenRugMat('#6e9472', '#d9d2be', [5, 5]), []);

  const fireflies = useMemo(() => {
    const rnd = seededRandom(5512);
    return Array.from({ length: 120 }, () => ({
      x: (rnd() - 0.5) * 18,
      y: 0.4 + rnd() * 4.5,
      z: -5.8 - rnd() * 6.5,
      phase: rnd() * Math.PI * 2,
      speed: 0.6 + rnd() * 0.9,
      r: 0.03 + rnd() * 0.04,
    }));
  }, []);

  const trees = useMemo(() => {
    const rnd = seededRandom(3301);
    return Array.from({ length: 14 }, (_, i) => ({
      x: -9 + i * 1.4 + (rnd() - 0.5) * 0.5,
      z: -7.2 - rnd() * 4.2,
      h: 2.8 + rnd() * 2.2,
      c: i % 2 ? '#2c5e43' : '#3a7252',
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const mesh = firefliesRef.current;
    const t = clock.elapsedTime;
    if (globeRef.current) {
      globeRef.current.rotation.y += globeSpeed.current * delta;
      globeSpeed.current = Math.max(0.22, globeSpeed.current - delta * 2.2);
    }
    if (!mesh) return;
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      const y = f.y + Math.sin(t * f.speed + f.phase) * 0.35;
      const x = f.x + Math.cos(t * f.speed * 0.7 + f.phase) * 0.25;
      const pulse = f.r * (0.6 + Math.sin(t * 3 + f.phase) * 0.45);
      dummy.position.set(x, y, f.z);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const onSpinGlobe = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    globeSpeed.current = 8.5;
    playChime('pop');
    useRoomStore.getState().toast(GLOBE_QUOTES[Math.floor(Math.random() * GLOBE_QUOTES.length)], '🌍');
  };

  return (
    <group>
      <color attach="background" args={['#0d1e1b']} />
      <fog attach="fog" args={['#0d1e1b', 16, 38]} />
      <ambientLight intensity={0.48} color="#a9d4be" />
      <hemisphereLight args={['#8ccca8', '#3c2e20', 0.5]} />
      <directionalLight
        position={[7, 11, 7]}
        intensity={1.0}
        color="#ffe6b8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.2, -0.5]} color="#ffd588" intensity={3.5} distance={11} decay={1.5} />
      <pointLight position={[0, 2.2, -6.5]} color="#88f0b8" intensity={1.8} distance={9} decay={2} />

      {/* 树屋底座与暖木地板 */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[12.8, 0.6, 11.4]} />
        <primitive object={mat('#2e3828')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.02, 11.0]} />
        <primitive object={floorWood} attach="material" />
      </mesh>
      {/* 苔藓绿编织圆地毯 */}
      <mesh position={[0, 0.02, -0.5]} receiveShadow>
        <cylinderGeometry args={[4.4, 4.4, 0.025, 32]} />
        <primitive object={mossRug} attach="material" />
      </mesh>
      <mesh position={[0, 0.024, -0.5]}>
        <cylinderGeometry args={[3.9, 3.9, 0.025, 32]} />
        <primitive object={mat('#d9d2be', { rough: 0.95 })} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：原木梁柱 + 森系大玻璃窗 */}
      <group position={[0, 0, -5.5]}>
        <mesh position={[0, 0.5, 0]} receiveShadow>
          <boxGeometry args={[12.4, 1.0, 0.28]} />
          <primitive object={mat('#6b4d34')} attach="material" />
        </mesh>
        <mesh position={[0, 3.85, 0]}>
          <boxGeometry args={[12.4, 0.5, 0.32]} />
          <primitive object={mat('#523a26')} attach="material" />
        </mesh>
        {[-6.0, -2.0, 2.0, 6.0].map((x) => (
          <mesh key={x} position={[x, 2.3, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.22, 2.9, 10]} />
            <primitive object={mat('#5c412b', { flat: true })} attach="material" />
          </mesh>
        ))}
        {/* 垂吊常春藤 */}
        {[-4.2, -0.8, 0.9, 4.1].map((x, idx) => (
          <group key={x} position={[x, 3.5, 0.2]}>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[Math.sin(k + idx) * 0.08, -k * 0.24, 0]}>
                <dodecahedronGeometry args={[0.13 - k * 0.015, 0]} />
                <primitive object={mat(k % 2 ? '#599b68' : '#74b880', { flat: true })} attach="material" />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 左墙（x = -6.2）：原木书墙 */}
      <group position={[-6.2, 0, 0]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.0, 11.0]} />
          <primitive object={mat('#d9ccb4')} attach="material" />
        </mesh>
        {[-2.2, 1.4].map((z) => (
          <group key={z} position={[0.4, 0, z]}>
            <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.56, 3.1, 2.8]} />
              <primitive object={mat('#6e4e34')} attach="material" />
            </mesh>
            {[0.45, 1.1, 1.75, 2.4].map((y, r) => (
              <group key={y} position={[0.12, y, 0]}>
                <mesh>
                  <boxGeometry args={[0.42, 0.05, 2.66]} />
                  <primitive object={mat('#523a26')} attach="material" />
                </mesh>
                {[-0.95, -0.45, 0.05, 0.55, 1.0].map((bz, c) => (
                  <mesh key={bz} position={[0.04, 0.2, bz]}>
                    <boxGeometry args={[0.28, 0.34, 0.36]} />
                    <primitive object={mat(['#6b9080', '#e0a458', '#c86d51', '#4f772d', '#8e7dbe'][(r + c) % 5])} attach="material" />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* 中央森系原木大阅读桌（z = -0.5，匹配 8 个座位） */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.28, 0.72, 10]} />
            <primitive object={mat('#6b492d', { flat: true })} attach="material" />
          </mesh>
        ))}
        {/* 复古绿罩银行家台灯 */}
        {[-1.8, 0, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.06, 12]} />
              <primitive object={mat('#c9a86a', { metal: 0.6, rough: 0.3 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.32, 8]} />
              <primitive object={mat('#c9a86a', { metal: 0.6, rough: 0.3 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <boxGeometry args={[0.28, 0.11, 0.16]} />
              <primitive object={mat('#2d6a4f', { emissive: '#52b788', emissiveIntensity: 0.85 })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 窗外多层远景森林山脉 + 近景低多边形松林 + 萤火虫 */}
      <mesh position={[0, -0.62, -13]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[48, 22]} />
        <primitive object={mat('#183024')} attach="material" />
      </mesh>
      {/* 远景层叠雾林青山 */}
      {[
        { x: -12, z: -18, r: 7.2, h: 9.5, c: '#193b2e' },
        { x: -3.5, z: -20, r: 8.5, h: 11.8, c: '#153428' },
        { x: 5.5, z: -19, r: 7.8, h: 10.6, c: '#18382c' },
        { x: 13, z: -17, r: 6.5, h: 8.4, c: '#1c4032' },
      ].map((m, i) => (
        <mesh key={i} position={[m.x, m.h / 2 - 0.7, m.z]}>
          <coneGeometry args={[m.r, m.h, 7]} />
          <primitive object={mat(m.c, { flat: true })} attach="material" />
        </mesh>
      ))}
      {/* 室内细节：书架木爬梯 + 右侧角落可转动复古地球仪架 */}
      <group position={[-5.45, 1.5, -0.35]} rotation={[0, 0, -0.18]}>
        {[-0.22, 0.22].map((z) => (
          <mesh key={z} position={[0, 0, z]}>
            <cylinderGeometry args={[0.025, 0.025, 3.0, 6]} />
            <primitive object={mat('#b88758')} attach="material" />
          </mesh>
        ))}
        {[-1.1, -0.65, -0.2, 0.25, 0.7, 1.15].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.44, 6]} />
            <primitive object={mat('#a37348')} attach="material" />
          </mesh>
        ))}
      </group>
      <group
        position={[4.6, 0, 2.2]}
        onClick={onSpinGlobe}
        onPointerOver={(e) => {
          e.stopPropagation();
          setGlobeHover(true);
        }}
        onPointerOut={() => setGlobeHover(false)}
      >
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.35, 0.84, 12]} />
          <primitive object={mat('#6e4e34')} attach="material" />
        </mesh>
        <mesh ref={globeRef} position={[0, 1.12, 0]} castShadow>
          <sphereGeometry args={[0.28, 16, 14]} />
          <primitive object={mat('#5f9ea0', { rough: 0.45, emissive: '#2c696d', emissiveIntensity: globeHover ? 0.4 : 0.08 })} attach="material" />
        </mesh>
        <mesh position={[0, 1.12, 0]} rotation={[0.4, 0, 0]}>
          <torusGeometry args={[0.33, 0.018, 6, 20]} />
          <primitive object={mat('#c9a86a', { metal: 0.6, rough: 0.3 })} attach="material" />
        </mesh>
      </group>
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, -0.6, tr.z]}>
          <mesh position={[0, 0.7, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 1.4, 7]} />
            <primitive object={mat('#4e3624', { flat: true })} attach="material" />
          </mesh>
          <mesh position={[0, 1.7, 0]}>
            <coneGeometry args={[0.95, tr.h * 0.6, 7]} />
            <primitive object={mat(tr.c, { flat: true })} attach="material" />
          </mesh>
          <mesh position={[0, 1.7 + tr.h * 0.35, 0]}>
            <coneGeometry args={[0.7, tr.h * 0.5, 7]} />
            <primitive object={mat(tr.c, { flat: true })} attach="material" />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={firefliesRef} args={[undefined, undefined, fireflies.length]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#e8ff99" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
