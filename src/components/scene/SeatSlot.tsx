'use client';
import { useEffect, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomOccupant, SeatDef } from '@/types';
import { Avatar3D } from './Avatar3D';
import { mat } from './materials';
import { useRoomStore } from '@/stores/useRoomStore';
import { playChime } from '@/lib/audioEngine';

interface SeatSlotProps {
  index: number;
  seat: SeatDef;
  occupant?: RoomOccupant;
  isSelf: boolean;
}

export function SeatSlot({ index, seat, occupant, isSelf }: SeatSlotProps) {
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (!occupant && hovered) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, occupant]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current && !occupant) {
      const pulse = 1 + Math.sin(t * 2.4 + index) * 0.08;
      ringRef.current.scale.setScalar(hovered ? 1.16 : pulse);
      const m = ringRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = hovered ? 0.85 : 0.32 + Math.sin(t * 2.4 + index) * 0.14;
    }
    if (innerRef.current && !occupant) {
      const m = innerRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = hovered ? 0.25 : 0.08 + Math.sin(t * 2.4 + index) * 0.04;
    }
  });

  const isSofa = seat.chair === 'sofa';

  const onSit = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (occupant) return;
    useRoomStore.getState().sitAt(index);
    useRoomStore.getState().openMenu(null);
    playChime('pop');
    if (isSofa) {
      useRoomStore.getState().toast('坐进柔软沙发啦，窝在壁炉旁悠闲专注 🛋️', '🛋️');
    }
  };

  return (
    <group position={seat.position} rotation={[0, seat.rotationY, 0]}>
      <Chair kind={seat.chair} />
      {occupant ? (
        <>
          <Avatar3D occupant={occupant} isSelf={isSelf} isSofa={isSofa} />
          {/* 专注时桌面上亮起暖光点光源 */}
          {occupant.focusState === 'focusing' && (
            <pointLight position={[0.25, 1.15, 0.45]} color="#ffcb7d" intensity={1.8} distance={3.2} decay={2} />
          )}
        </>
      ) : (
        <group
          position={[0, isSofa ? 0.535 : 0.025, 0]}
          onClick={onSit}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={isSofa ? [0.21, 0.28, 32] : [0.32, 0.4, 32]} />
            <meshBasicMaterial color={hovered ? '#ffe8a8' : '#ffcf7d'} transparent opacity={isSofa ? 0.58 : 0.4} toneMapped={false} />
          </mesh>
          <mesh ref={innerRef} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={isSofa ? [0.21, 24] : [0.32, 24]} />
            <meshBasicMaterial color="#ffe29a" transparent opacity={isSofa ? 0.16 : 0.1} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Chair({ kind }: { kind: SeatDef['chair'] }) {
  if (kind === 'sofa') return null;
  if (kind === 'stool') {
    return (
      <group>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.22, 0.07, 16]} />
          <primitive object={mat('#d9a066')} attach="material" />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08]} castShadow>
              <cylinderGeometry args={[0.022, 0.018, 0.44, 6]} />
              <primitive object={mat('#7a5236')} attach="material" />
            </mesh>
          );
        })}
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.14, 0.012, 6, 16]} />
          <primitive object={mat('#5c3d28')} attach="material" />
        </mesh>
      </group>
    );
  }
  if (kind === 'booth') {
    return (
      <group>
        {/* 软垫卡座 */}
        <mesh position={[0, 0.24, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.44, 0.56]} />
          <primitive object={mat('#7d4938')} attach="material" />
        </mesh>
        <mesh position={[0, 0.47, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.08, 0.54]} />
          <primitive object={mat('#c97b5d')} attach="material" />
        </mesh>
        <mesh position={[0, 0.72, -0.24]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.52, 0.12]} />
          <primitive object={mat('#b86a4e')} attach="material" />
        </mesh>
      </group>
    );
  }
  // 书房木椅
  return (
    <group>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.06, 0.48]} />
        <primitive object={mat('#b98352')} attach="material" />
      </mesh>
      <mesh position={[0, 0.49, 0.01]}>
        <boxGeometry args={[0.42, 0.035, 0.4]} />
        <primitive object={mat('#efe3cf')} attach="material" />
      </mesh>
      <mesh position={[0, 0.78, -0.22]} castShadow>
        <boxGeometry args={[0.48, 0.36, 0.05]} />
        <primitive object={mat('#a77242')} attach="material" />
      </mesh>
      {[
        [-0.2, -0.2],
        [0.2, -0.2],
        [-0.2, 0.2],
        [0.2, 0.2],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.22, z]} castShadow>
          <cylinderGeometry args={[0.024, 0.02, 0.44, 6]} />
          <primitive object={mat('#7e5230')} attach="material" />
        </mesh>
      ))}
    </group>
  );
}
