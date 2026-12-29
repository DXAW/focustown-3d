'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, woodPlankMat } from '../materials';
import { seededRandom } from '@/lib/utils';
import { useRoomStore } from '@/stores/useRoomStore';
import { getAudioEngine } from '@/lib/audioEngine';

/**
 * 场景 8：港口灯塔咖啡馆（harbor_cafe）
 * - 室外远景/高景：完整港湾远景——木质栈桥码头、缓缓旋转光束的红白条纹灯塔、海面轻晃帆船、远景跨海大桥剪影、海面粼粼波光（InstancedMesh）与盘旋海鸥
 * - 室内精细装饰：蓝白航海风木质吧台、可敲响的黄铜船钟、船舵与红白救生圈墙饰、暖黄复古铜吊灯、卡座与观海咖啡桌
 */
export function HarborCafeRoom() {
  const beamRef = useRef<THREE.Group>(null);
  const boat1Ref = useRef<THREE.Group>(null);
  const boat2Ref = useRef<THREE.Group>(null);
  const gullsRef = useRef<THREE.Group>(null);
  const bellRef = useRef<THREE.Group>(null);
  const bellRingAt = useRef(0);
  const [bellHover, setBellHover] = useState(false);
  const shimmerRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (bellHover) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [bellHover]);

  const deckWood = useMemo(() => woodPlankMat('#d9c2a3', '#8a6d4b', [5, 5], 0.78), []);
  const tableWood = useMemo(() => woodPlankMat('#c89a6b', '#7a5230', [2, 1], 0.6), []);
  const pierWood = useMemo(() => woodPlankMat('#7e573b', '#3f2818', [3, 1], 0.86), []);

  const shimmers = useMemo(() => {
    const rnd = seededRandom(8421);
    return Array.from({ length: 160 }, () => ({
      x: (rnd() - 0.5) * 32,
      z: -6.5 - rnd() * 14,
      w: 0.45 + rnd() * 1.1,
      phase: rnd() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (beamRef.current) beamRef.current.rotation.y += delta * 0.45;
    if (bellRef.current) {
      const elapsed = (Date.now() - bellRingAt.current) / 1000;
      bellRef.current.rotation.z = elapsed < 2.2 ? Math.sin(elapsed * 16) * 0.35 * (1 - elapsed / 2.2) : 0;
    }
    if (boat1Ref.current) {
      boat1Ref.current.position.y = -0.55 + Math.sin(t * 1.4) * 0.08;
      boat1Ref.current.rotation.z = Math.sin(t * 1.1) * 0.05;
    }
    if (boat2Ref.current) {
      boat2Ref.current.position.y = -0.55 + Math.sin(t * 1.3 + 2) * 0.07;
      boat2Ref.current.rotation.z = Math.sin(t * 1.0 + 1.5) * 0.045;
    }
    if (gullsRef.current) {
      gullsRef.current.rotation.y = t * 0.16;
    }
    if (shimmerRef.current) {
      for (let i = 0; i < shimmers.length; i++) {
        const s = shimmers[i];
        const k = 0.55 + Math.sin(t * 2.4 + s.phase) * 0.45;
        dummy.position.set(s.x, -0.58, s.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(s.w * k, 0.08, 1);
        dummy.updateMatrix();
        shimmerRef.current.setMatrixAt(i, dummy.matrix);
      }
      shimmerRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const onRingBell = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    bellRingAt.current = Date.now();
    getAudioEngine()?.shipBell();
    const lines = [
      '叮当叮当～港湾今晚微风拂面，愿你顺风顺水、心流不断 ⚓',
      '黄铜船钟敲响！灯塔为你点亮航向，专心驶向今天的目标吧 🔔',
      '港口播报：潮汐平稳，适合来一杯手冲咖啡静静读书 ☕',
    ];
    useRoomStore.getState().toast(lines[Math.floor(Math.random() * lines.length)], '🔔');
  };

  return (
    <group>
      <color attach="background" args={['#1a2b4a']} />
      <fog attach="fog" args={['#24385c', 20, 50]} />
      <ambientLight intensity={0.55} color="#ffd8b8" />
      <hemisphereLight args={['#a9d4ff', '#42352c', 0.55]} />
      <directionalLight
        position={[9, 12, 6]}
        intensity={1.15}
        color="#ffdfb4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[-1.3, 3.1, 0]} color="#ffcf82" intensity={3.2} distance={11} decay={1.5} />

      {/* 咖啡馆甲板木底座 */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[12.8, 0.6, 11.4]} />
        <primitive object={mat('#2d3e52')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.02, 11.0]} />
        <primitive object={deckWood} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：全景海港大落地窗 */}
      <group position={[0, 0, -5.5]}>
        <mesh position={[0, 0.5, 0]} receiveShadow>
          <boxGeometry args={[12.4, 1.0, 0.24]} />
          <primitive object={mat('#355c7d')} attach="material" />
        </mesh>
        <mesh position={[0, 3.75, 0]}>
          <boxGeometry args={[12.4, 0.5, 0.28]} />
          <primitive object={mat('#f2efe8')} attach="material" />
        </mesh>
        {[-6.08, -1.6, 2.8, 6.08].map((x) => (
          <mesh key={x} position={[x, 2.25, 0]} castShadow>
            <boxGeometry args={[0.24, 2.6, 0.26]} />
            <primitive object={mat('#f2efe8')} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 左墙（x = -6.2）：航海蓝白木墙 + 救生圈 + 可敲响黄铜船钟 + 复古船舵 */}
      <group position={[-6.2, 0, 0]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 4.0, 11.0]} />
          <primitive object={mat('#f0ebe1')} attach="material" />
        </mesh>
        <mesh position={[0.04, 0.55, 0]}>
          <boxGeometry args={[0.22, 1.1, 11.0]} />
          <primitive object={mat('#355c7d')} attach="material" />
        </mesh>
        {/* 红白救生圈 */}
        <group position={[0.18, 2.3, -1.6]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow>
            <torusGeometry args={[0.42, 0.11, 10, 24]} />
            <primitive object={mat('#f8f9fa')} attach="material" />
          </mesh>
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a) => (
            <mesh key={a} rotation={[0, 0, a]}>
              <torusGeometry args={[0.42, 0.116, 8, 8, 0.45]} />
              <primitive object={mat('#d94e4e')} attach="material" />
            </mesh>
          ))}
        </group>
        {/* 可点击敲响的港口黄铜船钟 */}
        <group
          position={[0.24, 2.15, 0.15]}
          onClick={onRingBell}
          onPointerOver={(e) => {
            e.stopPropagation();
            setBellHover(true);
          }}
          onPointerOut={() => setBellHover(false)}
        >
          <mesh position={[-0.08, 0.18, 0]}>
            <boxGeometry args={[0.26, 0.06, 0.08]} />
            <primitive object={mat('#6e482b')} attach="material" />
          </mesh>
          <group ref={bellRef} position={[0.02, 0.14, 0]}>
            <mesh position={[0, -0.14, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.16, 0.24, 14]} />
              <primitive object={mat('#e6c267', { metal: 0.78, rough: 0.25, emissive: '#a67b24', emissiveIntensity: bellHover ? 0.5 : 0.1 })} attach="material" />
            </mesh>
            <mesh position={[0, -0.27, 0]}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <primitive object={mat('#c29438', { metal: 0.8, rough: 0.25 })} attach="material" />
            </mesh>
          </group>
        </group>
        {/* 木质船舵 */}
        <group position={[0.18, 2.25, 1.8]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.42, 0.045, 8, 20]} />
            <primitive object={mat('#8c5a38')} attach="material" />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} rotation={[0, 0, (k * Math.PI) / 4]}>
              <cylinderGeometry args={[0.025, 0.025, 1.05, 6]} />
              <primitive object={mat('#7a4b2d')} attach="material" />
            </mesh>
          ))}
        </group>
      </group>

      {/* 右侧港口海风咖啡吧台 */}
      <group position={[4.5, 0, 1.2]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.0, 3.2]} />
          <primitive object={mat('#355c7d')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.3, 0.08, 3.3]} />
          <primitive object={mat('#e8d5b7')} attach="material" />
        </mesh>
        {/* 手冲咖啡壶与甜点柜 */}
        <mesh position={[0, 1.25, -0.7]} castShadow>
          <boxGeometry args={[0.55, 0.36, 0.85]} />
          <primitive object={mat('#fff0d1', { emissive: '#ffbe6b', emissiveIntensity: 0.55, transparent: true, opacity: 0.8 })} attach="material" />
        </mesh>
      </group>

      {/* 靠窗两组卡座桌：(-3.4, -4.2) 和 (0.6, -4.2) */}
      {[-3.4, 0.6].map((x) => (
        <group key={x} position={[x, 0, -4.2]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.94, 0.07, 0.88]} />
            <primitive object={tableWood} attach="material" />
          </mesh>
          <mesh position={[0, 0.37, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 0.72, 10]} />
            <primitive object={mat('#2b4560')} attach="material" />
          </mesh>
        </group>
      ))}

      {/* 中央观海长桌（匹配座位 4~7） */}
      <group position={[-1.3, 0, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 0.08, 0.96]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.12, 0.72, 0.74]} />
            <primitive object={mat('#2b4560')} attach="material" />
          </mesh>
        ))}
      </group>

      {/* ========== 室外远景/高景：广阔海港 + 栈桥 + 旋转光束灯塔 + 帆船 + 跨海大桥 ========== */}
      <mesh position={[0, -0.62, -16]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 28]} />
        <primitive object={mat('#1e446e', { rough: 0.25, metal: 0.3 })} attach="material" />
      </mesh>
      <instancedMesh ref={shimmerRef} args={[undefined, undefined, shimmers.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffe0a8" transparent opacity={0.6} toneMapped={false} />
      </instancedMesh>

      {/* 木质港口栈桥 */}
      <group position={[-3.8, -0.35, -7.8]}>
        <mesh receiveShadow>
          <boxGeometry args={[5.5, 0.16, 1.8]} />
          <primitive object={pierWood} attach="material" />
        </mesh>
        {[-2.4, 0, 2.4].map((x) => (
          <mesh key={x} position={[x, 0.28, -0.75]}>
            <cylinderGeometry args={[0.09, 0.1, 0.6, 8]} />
            <primitive object={mat('#5c3d28')} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 红白条纹海港灯塔 + 旋转探照光束 */}
      <group position={[6.8, -0.6, -12.5]}>
        {/* 礁石基座 */}
        <mesh position={[0, 0.35, 0]}>
          <dodecahedronGeometry args={[1.6, 0]} />
          <primitive object={mat('#465261', { flat: true })} attach="material" />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.68, 0.85, 1.6, 12]} />
          <primitive object={mat('#f4f4f0')} attach="material" />
        </mesh>
        <mesh position={[0, 3.0, 0]}>
          <cylinderGeometry args={[0.56, 0.68, 1.4, 12]} />
          <primitive object={mat('#d94e4e')} attach="material" />
        </mesh>
        <mesh position={[0, 4.3, 0]}>
          <cylinderGeometry args={[0.48, 0.56, 1.2, 12]} />
          <primitive object={mat('#f4f4f0')} attach="material" />
        </mesh>
        <mesh position={[0, 5.2, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.65, 12]} />
          <primitive object={mat('#fff5cc', { emissive: '#ffd26b', emissiveIntensity: 3.0, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[0, 5.75, 0]}>
          <coneGeometry args={[0.52, 0.55, 12]} />
          <primitive object={mat('#d94e4e')} attach="material" />
        </mesh>
        {/* 旋转柔和灯塔光束 */}
        <group ref={beamRef} position={[0, 5.2, 0]}>
          <mesh position={[3.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.9, 6.2, 12, 1, true]} />
            <meshBasicMaterial color="#ffe7a8" transparent opacity={0.14} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      </group>

      {/* 两艘海面轻晃帆船 */}
      <group ref={boat1Ref} position={[-1.2, -0.55, -10.8]} rotation={[0, 0.35, 0]}>
        <Sailboat sailColor="#fff5e4" hullColor="#c85a48" />
      </group>
      <group ref={boat2Ref} position={[-7.5, -0.55, -13.5]} rotation={[0, -0.4, 0]} scale={0.82}>
        <Sailboat sailColor="#ffe4a1" hullColor="#355c7d" />
      </group>

      {/* 远景跨海悬索桥剪影 */}
      <group position={[-4, 0.4, -22]}>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[28, 0.25, 0.4]} />
          <primitive object={mat('#2a3f63')} attach="material" />
        </mesh>
        {[-6, 6].map((x) => (
          <group key={x} position={[x, 2.4, 0]}>
            <mesh>
              <boxGeometry args={[0.45, 4.8, 0.45]} />
              <primitive object={mat('#2a3f63')} attach="material" />
            </mesh>
            <mesh position={[0, 2.5, 0]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshBasicMaterial color="#ff7b6b" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 盘旋海鸥 */}
      <group ref={gullsRef} position={[0, 4.2, -11]}>
        {[0, 2.1, 4.2].map((a, i) => (
          <group key={i} position={[Math.cos(a) * 5.2, i * 0.4, Math.sin(a) * 2.5]} rotation={[0, -a, 0]}>
            <mesh position={[-0.14, 0, 0]} rotation={[0, 0, 0.3]}>
              <boxGeometry args={[0.28, 0.03, 0.08]} />
              <meshBasicMaterial color="#f2f6ff" />
            </mesh>
            <mesh position={[0.14, 0, 0]} rotation={[0, 0, -0.3]}>
              <boxGeometry args={[0.28, 0.03, 0.08]} />
              <meshBasicMaterial color="#f2f6ff" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Sailboat({ sailColor, hullColor }: { sailColor: string; hullColor: string }) {
  return (
    <group>
      <mesh position={[0, 0.16, 0]} castShadow>
        <boxGeometry args={[1.6, 0.32, 0.62]} />
        <primitive object={mat(hullColor)} attach="material" />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.03, 0.035, 1.9, 6]} />
        <primitive object={mat('#7e5438')} attach="material" />
      </mesh>
      <mesh position={[0.32, 1.2, 0]} rotation={[0, 0, -0.15]}>
        <coneGeometry args={[0.58, 1.45, 3]} />
        <primitive object={mat(sailColor, { flat: true })} attach="material" />
      </mesh>
    </group>
  );
}
