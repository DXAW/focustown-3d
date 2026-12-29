'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { DeskProp, PetKind, UserFocusState } from '@/types';
import { mat, getHeartGeometry } from './materials';
import { useRoomStore } from '@/stores/useRoomStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useUserStore } from '@/stores/useUserStore';
import { getAudioEngine, MUSIC_TRACKS, playChime } from '@/lib/audioEngine';

const PET_PROPS: DeskProp[] = ['orange_cat', 'cat_figurine', 'shiba', 'bunny'];

/** 桌面/沙发道具：笔记本 / 书本 + 专属摆件/可交互桌宠。桌坐置于桌面 y=0.79；沙发坐则置于膝上与身侧座垫 */
export function DeskItems({
  prop,
  state,
  reading,
  screenColor = '#bfe3ff',
  isSelf = false,
  isSofa = false,
}: {
  prop: DeskProp;
  state: UserFocusState;
  reading: boolean;
  screenColor?: string;
  isSelf?: boolean;
  isSofa?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef<THREE.Group>(null);
  const heartsRef = useRef<THREE.Group>(null);
  const localBounceAt = useRef(0);
  const petPulseAt = useRoomStore((s) => s.petPulseAt);
  const petBond = useUserStore((s) => s.petBond ?? 10);
  const isPet = PET_PROPS.includes(prop);
  const isVinyl = prop === 'vinyl';

  useEffect(() => {
    if (hovered && (isPet || isVinyl)) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, isPet, isVinyl]);

  useFrame(({ clock }) => {
    const activePulse = isSelf && isPet ? Math.max(localBounceAt.current, petPulseAt) : localBounceAt.current;
    const elapsed = (Date.now() - activePulse) / 1000;

    if (pulseRef.current) {
      if (elapsed < 0.75) {
        const bounce = Math.abs(Math.sin((elapsed / 0.375) * Math.PI)) * 0.14 * (1 - elapsed / 0.75);
        pulseRef.current.position.y = bounce;
        pulseRef.current.scale.setScalar(1 + Math.sin((elapsed / 0.75) * Math.PI) * 0.12);
      } else {
        pulseRef.current.position.y = hovered && (isPet || isVinyl) ? 0.02 + Math.sin(clock.elapsedTime * 5) * 0.008 : 0;
        pulseRef.current.scale.setScalar(hovered && (isPet || isVinyl) ? 1.06 : 1);
      }
    }

    if (heartsRef.current) {
      const alive = isPet && elapsed < 1.8;
      heartsRef.current.visible = alive;
      if (alive) {
        heartsRef.current.children.forEach((c, i) => {
          const p = Math.min(1, elapsed / 1.8);
          const a = (i / 4) * Math.PI * 2 + elapsed * 2;
          c.position.set(Math.cos(a) * (0.06 + p * 0.12), 0.22 + p * 0.35 + i * 0.03, Math.sin(a) * (0.06 + p * 0.12));
          c.rotation.y = elapsed * 3 + i;
          c.scale.setScalar(0.045 * (1 - p * 0.6));
        });
      }
    }
  });

  const onPropClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isPet && !isVinyl) return;
    e.stopPropagation();
    localBounceAt.current = Date.now();
    if (isPet) {
      useRoomStore.getState().openPetChat(prop as PetKind);
      getAudioEngine()?.petVoice(prop === 'shiba' ? 'bark' : prop === 'bunny' ? 'chirp' : 'meow');
    } else if (isVinyl) {
      const audio = useAudioStore.getState();
      getAudioEngine()?.ensure();
      const next = (audio.trackIndex + 1) % MUSIC_TRACKS.length;
      audio.setEnabled(true);
      audio.setMusicOn(true);
      audio.setTrack(next);
      playChime('pop');
      useRoomStore.getState().toast(`黑胶切歌：${MUSIC_TRACKS[next].name} 💿`, '🎵');
    }
  };

  return (
    <group>
      <group position={isSofa ? [0, -0.2, -0.14] : [0, 0, 0]} scale={isSofa ? 0.88 : 1}>
        {reading ? <OpenBook /> : <Laptop on={state === 'focusing'} screenColor={screenColor} />}
      </group>
      <group
        position={isSofa ? [0.36, 0.52, 0.03] : [0.35, 0.786, 0.47]}
        onClick={onPropClick}
        onPointerOver={(e) => {
          if (isPet || isVinyl) {
            e.stopPropagation();
            setHovered(true);
          }
        }}
        onPointerOut={() => setHovered(false)}
      >
        <group ref={pulseRef}>
          <DeskPropModel prop={prop} lit={state === 'focusing'} />
          {isSelf && isPet && <PetGrowthAccessory prop={prop} bond={petBond} />}
        </group>
        <group ref={heartsRef} visible={false}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} geometry={getHeartGeometry()}>
              <primitive
                object={mat(i % 2 ? '#ff8fab' : '#ffb3c6', { emissive: '#ff5d8f', emissiveIntensity: 0.9, toneMapped: false })}
                attach="material"
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** 宠物亲密度 3D 成长饰品：Lv.2 粉色蝴蝶结 / Lv.3 暖金铃铛 / Lv.4 闪耀小皇冠 */
function PetGrowthAccessory({ prop, bond }: { prop: DeskProp; bond: number }) {
  if (bond < 20) return null;
  const crownPos: [number, number, number] =
    prop === 'orange_cat'
      ? [0.068, 0.125, -0.045]
      : prop === 'shiba'
        ? [0, 0.215, 0.012]
        : prop === 'bunny'
          ? [0, 0.205, 0.01]
          : [0, 0.21, 0];
  const bowPos: [number, number, number] =
    prop === 'orange_cat'
      ? [0.09, 0.098, -0.025]
      : prop === 'shiba'
        ? [0.03, 0.195, 0.03]
        : prop === 'bunny'
          ? [0.035, 0.188, 0.022]
          : [0.03, 0.195, 0.018];

  return (
    <group>
      {/* Lv.2 (亲密度 >= 20)：粉色小蝴蝶结 */}
      <group position={bowPos} rotation={[0, 0.4, -0.25]}>
        <mesh position={[-0.014, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.012, 0.022, 4]} />
          <primitive object={mat('#ff7aa2')} attach="material" />
        </mesh>
        <mesh position={[0.014, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.012, 0.022, 4]} />
          <primitive object={mat('#ff7aa2')} attach="material" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.007, 6, 6]} />
          <primitive object={mat('#ff4d7d')} attach="material" />
        </mesh>
      </group>

      {/* Lv.3 (亲密度 >= 50)：微光小金铃 */}
      {bond >= 50 && (
        <mesh position={[crownPos[0] + 0.02, crownPos[1] - 0.095, crownPos[2] + 0.038]}>
          <sphereGeometry args={[0.013, 8, 8]} />
          <primitive object={mat('#ffd166', { metal: 0.7, rough: 0.25, emissive: '#ffbe3d', emissiveIntensity: 0.6 })} attach="material" />
        </mesh>
      )}

      {/* Lv.4 (亲密度 >= 90)：闪耀迷你黄金皇冠 */}
      {bond >= 90 && (
        <group position={crownPos}>
          <mesh>
            <cylinderGeometry args={[0.022, 0.018, 0.02, 6]} />
            <primitive object={mat('#ffe066', { metal: 0.6, rough: 0.2, emissive: '#ffbe3d', emissiveIntensity: 1.5, toneMapped: false })} attach="material" />
          </mesh>
          {[0, 1, 2, 3].map((k) => {
            const a = (k / 4) * Math.PI * 2;
            return (
              <mesh key={k} position={[Math.cos(a) * 0.017, 0.014, Math.sin(a) * 0.017]}>
                <coneGeometry args={[0.006, 0.014, 4]} />
                <primitive object={mat('#ffe066', { emissive: '#ffd166', emissiveIntensity: 1.8, toneMapped: false })} attach="material" />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

function Laptop({ on, screenColor }: { on: boolean; screenColor: string }) {
  return (
    <group position={[0, 0.796, 0.45]}>
      <mesh castShadow>
        <boxGeometry args={[0.4, 0.02, 0.28]} />
        <primitive object={mat('#d9dde4', { rough: 0.4, metal: 0.3 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.012, 0.02]}>
        <boxGeometry args={[0.34, 0.004, 0.14]} />
        <primitive object={mat('#9aa1ad')} attach="material" />
      </mesh>
      <group position={[0, 0.01, 0.14]} rotation={[-0.32, 0, 0]}>
        <mesh position={[0, 0.13, 0]} castShadow>
          <boxGeometry args={[0.4, 0.26, 0.016]} />
          <primitive object={mat('#d9dde4', { rough: 0.4, metal: 0.3 })} attach="material" />
        </mesh>
        <mesh position={[0, 0.13, -0.009]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.36, 0.22]} />
          <primitive
            object={mat(on ? screenColor : '#2a3142', { emissive: on ? screenColor : '#000000', emissiveIntensity: on ? 0.9 : 0, rough: 0.3 })}
            attach="material"
          />
        </mesh>
        <mesh position={[0, 0.14, 0.009]}>
          <circleGeometry args={[0.03, 12]} />
          <primitive object={mat('#ffa94d')} attach="material" />
        </mesh>
      </group>
    </group>
  );
}

function OpenBook() {
  return (
    <group position={[0, 0.798, 0.45]}>
      <mesh position={[-0.11, 0, 0]} rotation={[0, 0, 0.08]} castShadow>
        <boxGeometry args={[0.22, 0.02, 0.3]} />
        <primitive object={mat('#fff8e8')} attach="material" />
      </mesh>
      <mesh position={[0.11, 0, 0]} rotation={[0, 0, -0.08]} castShadow>
        <boxGeometry args={[0.22, 0.02, 0.3]} />
        <primitive object={mat('#fff8e8')} attach="material" />
      </mesh>
      <mesh position={[0, -0.012, 0]}>
        <boxGeometry args={[0.47, 0.01, 0.32]} />
        <primitive object={mat('#b5523b')} attach="material" />
      </mesh>
      {[-0.06, -0.02, 0.02, 0.06].map((z) => (
        <mesh key={z} position={[-0.11, 0.013, z]} rotation={[-Math.PI / 2, 0, 0.08]}>
          <planeGeometry args={[0.15, 0.008]} />
          <primitive object={mat('#c9bfae')} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

export function DeskPropModel({ prop, lit }: { prop: DeskProp; lit: boolean }) {
  switch (prop) {
    case 'coffee':
      return <CoffeeCup />;
    case 'succulent':
      return <Succulent />;
    case 'cat_figurine':
      return <LuckyCat />;
    case 'lamp':
      return <RetroLamp lit={lit} />;
    case 'orange_cat':
      return <SleepyCat />;
    case 'shiba':
      return <ShibaPet />;
    case 'bunny':
      return <BunnyPet />;
    case 'vinyl':
      return <VinylPlayer spinning={lit} />;
    case 'matcha':
      return <MatchaBowl />;
  }
}

function CoffeeCup() {
  const steam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!steam.current) return;
    const t = clock.elapsedTime;
    steam.current.children.forEach((c, i) => {
      const p = (t * 0.4 + i / 3) % 1;
      c.position.y = 0.14 + p * 0.18;
      c.position.x = Math.sin(t * 2 + i) * 0.015;
      c.scale.setScalar(0.6 + p * 0.8);
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.35 * (1 - p);
    });
  });
  const steamMats = useMemo(
    () => [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false })),
    [],
  );
  return (
    <group>
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.045, 0.12, 14]} />
        <primitive object={mat('#f6efe4', { rough: 0.5 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.057, 0.05, 0.05, 14]} />
        <primitive object={mat('#9c6b48')} attach="material" />
      </mesh>
      <mesh position={[0, 0.118, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.05, 14]} />
        <primitive object={mat('#4a2c1d')} attach="material" />
      </mesh>
      <mesh position={[0.06, 0.07, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.025, 0.009, 6, 12, Math.PI]} />
        <primitive object={mat('#f6efe4')} attach="material" />
      </mesh>
      <group ref={steam}>
        {steamMats.map((m, i) => (
          <mesh key={i} material={m}>
            <sphereGeometry args={[0.02, 6, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Succulent() {
  const leaves = useMemo(() => {
    const arr: { pos: [number, number, number]; rot: [number, number, number] }[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const ring = i % 2 ? 0.035 : 0.05;
      arr.push({ pos: [Math.cos(a) * ring, 0.13 + (i % 2) * 0.02, Math.sin(a) * ring], rot: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7] });
    }
    return arr;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.055, 0.1, 8]} />
        <primitive object={mat('#e7a27a', { flat: true })} attach="material" />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.01, 8]} />
        <primitive object={mat('#6b4a33')} attach="material" />
      </mesh>
      {leaves.map((l, i) => (
        <mesh key={i} position={l.pos} rotation={l.rot} scale={[0.6, 1.4, 0.6]}>
          <icosahedronGeometry args={[0.035, 0]} />
          <primitive object={mat(i % 2 ? '#8fc79a' : '#6fae7f', { flat: true })} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 0.16, 0]}>
        <icosahedronGeometry args={[0.03, 0]} />
        <primitive object={mat('#f4a6b8', { flat: true })} attach="material" />
      </mesh>
    </group>
  );
}

function LuckyCat() {
  const paw = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (paw.current) paw.current.rotation.x = -0.4 + Math.sin(clock.elapsedTime * 4) * 0.45;
  });
  return (
    <group rotation={[0, -0.4, 0]}>
      <mesh position={[0, 0.06, 0]} castShadow scale={[1, 1.05, 0.85]}>
        <sphereGeometry args={[0.065, 12, 10]} />
        <primitive object={mat('#fffaf0', { rough: 0.4 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <sphereGeometry args={[0.055, 12, 10]} />
        <primitive object={mat('#fffaf0', { rough: 0.4 })} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.032, 0.2, 0]} rotation={[0, 0, -s * 0.3]}>
          <coneGeometry args={[0.02, 0.04, 4]} />
          <primitive object={mat('#fffaf0', { flat: true })} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 0.095, 0.05]}>
        <sphereGeometry args={[0.016, 8, 8]} />
        <primitive object={mat('#f2c14e', { metal: 0.6, rough: 0.3 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.105, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.04, 0.007, 6, 14]} />
        <primitive object={mat('#d94a4a')} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.022, 0.155, 0.05]}>
          <sphereGeometry args={[0.007, 6, 6]} />
          <primitive object={mat('#222')} attach="material" />
        </mesh>
      ))}
      <group ref={paw} position={[0.05, 0.14, 0.01]}>
        <mesh position={[0, 0.04, 0]}>
          <capsuleGeometry args={[0.016, 0.04, 4, 8]} />
          <primitive object={mat('#fffaf0')} attach="material" />
        </mesh>
      </group>
    </group>
  );
}

function RetroLamp({ lit }: { lit: boolean }) {
  return (
    <group rotation={[0, -0.6, 0]}>
      <mesh position={[0, 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 0.024, 14]} />
        <primitive object={mat('#2f6b5b', { rough: 0.4, metal: 0.4 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.24, 6]} />
        <primitive object={mat('#c9a86a', { metal: 0.7, rough: 0.3 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.27, 0.03]} rotation={[0.5, 0, 0]} castShadow>
        <coneGeometry args={[0.085, 0.1, 14, 1, true]} />
        <primitive object={mat('#2f6b5b', { side: THREE.DoubleSide, rough: 0.4, metal: 0.4 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.245, 0.05]}>
        <sphereGeometry args={[0.028, 10, 10]} />
        <primitive
          object={mat('#fff3c4', { emissive: '#ffd27a', emissiveIntensity: lit ? 3.2 : 0.18, toneMapped: false })}
          attach="material"
        />
      </mesh>
    </group>
  );
}

function SleepyCat() {
  const body = useRef<THREE.Mesh>(null);
  const tail = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (body.current) body.current.scale.y = 0.62 + Math.sin(t * 1.6) * 0.04;
    if (tail.current) tail.current.rotation.y = 0.6 + Math.sin(t * 2.2) * 0.25;
  });
  return (
    <group rotation={[0, 0.8, 0]} scale={1.05}>
      <mesh ref={body} position={[0, 0.045, 0]} scale={[1.25, 0.62, 0.95]} castShadow>
        <sphereGeometry args={[0.08, 12, 10]} />
        <primitive object={mat('#f0a35e')} attach="material" />
      </mesh>
      <mesh position={[0.085, 0.058, 0.02]} castShadow>
        <sphereGeometry args={[0.052, 12, 10]} />
        <primitive object={mat('#f0a35e')} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.095, 0.102, 0.02 + s * 0.028]} rotation={[s * 0.3, 0, -0.2]}>
          <coneGeometry args={[0.017, 0.034, 4]} />
          <primitive object={mat('#e8914a', { flat: true })} attach="material" />
        </mesh>
      ))}
      <mesh ref={tail} position={[-0.04, 0.028, 0.07]} rotation={[0, 0.6, Math.PI / 2]}>
        <capsuleGeometry args={[0.016, 0.1, 4, 8]} />
        <primitive object={mat('#e8914a')} attach="material" />
      </mesh>
      {/* 腮红与眯眯眼 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.132, 0.06, 0.02 + s * 0.018]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.009, 0.0024, 4, 8, Math.PI]} />
          <primitive object={mat('#3b2a20')} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

/** 可爱柴犬小柴桌宠（摇尾巴 + 白色小肚皮与腮帮） */
function ShibaPet() {
  const tail = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (tail.current) tail.current.rotation.z = Math.sin(t * 7) * 0.35;
    if (head.current) head.current.rotation.z = Math.sin(t * 1.4) * 0.12;
  });
  return (
    <group rotation={[0, -0.5, 0]}>
      <mesh position={[0, 0.058, 0]} scale={[1, 1.05, 1.1]} castShadow>
        <sphereGeometry args={[0.062, 12, 10]} />
        <primitive object={mat('#d9934c')} attach="material" />
      </mesh>
      <mesh position={[0, 0.055, 0.045]} scale={[0.75, 0.8, 0.5]}>
        <sphereGeometry args={[0.05, 10, 8]} />
        <primitive object={mat('#fff6e8')} attach="material" />
      </mesh>
      <group ref={head} position={[0, 0.145, 0.015]}>
        <mesh castShadow>
          <sphereGeometry args={[0.06, 14, 12]} />
          <primitive object={mat('#d9934c')} attach="material" />
        </mesh>
        <mesh position={[0, -0.015, 0.04]} scale={[1.15, 0.72, 0.7]}>
          <sphereGeometry args={[0.036, 10, 8]} />
          <primitive object={mat('#fff6e8')} attach="material" />
        </mesh>
        <mesh position={[0, -0.008, 0.064]}>
          <sphereGeometry args={[0.009, 6, 6]} />
          <primitive object={mat('#2b2024')} attach="material" />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.036, 0.056, 0]} rotation={[0, 0, -s * 0.28]}>
              <coneGeometry args={[0.02, 0.042, 4]} />
              <primitive object={mat('#c97f3c', { flat: true })} attach="material" />
            </mesh>
            <mesh position={[s * 0.024, 0.01, 0.052]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <primitive object={mat('#221c20')} attach="material" />
            </mesh>
            <mesh position={[s * 0.015, 0.026, 0.052]}>
              <sphereGeometry args={[0.005, 6, 6]} />
              <primitive object={mat('#fff6e8')} attach="material" />
            </mesh>
          </group>
        ))}
      </group>
      {/* 红色小领巾 */}
      <mesh position={[0, 0.098, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.044, 0.01, 6, 14]} />
        <primitive object={mat('#d94e4e')} attach="material" />
      </mesh>
      {/* 摇摆小卷尾 */}
      <mesh ref={tail} position={[0, 0.085, -0.065]} rotation={[0.6, 0, 0]}>
        <torusGeometry args={[0.024, 0.01, 6, 12, Math.PI * 1.4]} />
        <primitive object={mat('#d9934c')} attach="material" />
      </mesh>
    </group>
  );
}

/** 软萌垂耳小兔桌宠（长耳朵微摆 + 粉色脸颊） */
function BunnyPet() {
  const earL = useRef<THREE.Mesh>(null);
  const earR = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (earL.current) earL.current.rotation.z = 0.35 + Math.sin(t * 2.4) * 0.1;
    if (earR.current) earR.current.rotation.z = -0.35 - Math.sin(t * 2.4 + 0.5) * 0.1;
  });
  return (
    <group rotation={[0, -0.45, 0]}>
      <mesh position={[0, 0.055, 0]} scale={[1.05, 0.95, 1.05]} castShadow>
        <sphereGeometry args={[0.064, 14, 10]} />
        <primitive object={mat('#fffaf2')} attach="material" />
      </mesh>
      <mesh position={[0, 0.14, 0.01]} castShadow>
        <sphereGeometry args={[0.056, 14, 12]} />
        <primitive object={mat('#fffaf2')} attach="material" />
      </mesh>
      <mesh ref={earL} position={[-0.048, 0.16, 0]} rotation={[0, 0, 0.35]} castShadow>
        <capsuleGeometry args={[0.016, 0.065, 4, 8]} />
        <primitive object={mat('#fffaf2')} attach="material" />
      </mesh>
      <mesh ref={earR} position={[0.048, 0.16, 0]} rotation={[0, 0, -0.35]} castShadow>
        <capsuleGeometry args={[0.016, 0.065, 4, 8]} />
        <primitive object={mat('#fffaf2')} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.022, 0.145, 0.05]}>
            <sphereGeometry args={[0.0075, 8, 8]} />
            <primitive object={mat('#2b2024')} attach="material" />
          </mesh>
          <mesh position={[s * 0.036, 0.132, 0.042]}>
            <sphereGeometry args={[0.01, 8, 8]} />
            <primitive object={mat('#ff9fb2', { transparent: true, opacity: 0.75 })} attach="material" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.05, -0.066]}>
        <sphereGeometry args={[0.02, 8, 8]} />
        <primitive object={mat('#ffffff')} attach="material" />
      </mesh>
    </group>
  );
}

function VinylPlayer({ spinning }: { spinning: boolean }) {
  const disc = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (disc.current && spinning) disc.current.rotation.y -= delta * 2.2;
  });
  return (
    <group rotation={[0, -0.3, 0]}>
      <mesh position={[0, 0.028, 0]} castShadow>
        <boxGeometry args={[0.18, 0.056, 0.15]} />
        <primitive object={mat('#8c5838', { rough: 0.65 })} attach="material" />
      </mesh>
      <group ref={disc} position={[-0.015, 0.06, 0]}>
        <mesh>
          <cylinderGeometry args={[0.062, 0.062, 0.008, 20]} />
          <primitive object={mat('#1c1c22', { rough: 0.3, metal: 0.2 })} attach="material" />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.004, 14]} />
          <primitive object={mat('#e87c65')} attach="material" />
        </mesh>
      </group>
      <mesh position={[0.062, 0.072, -0.02]} rotation={[0, 0.4, 0]}>
        <boxGeometry args={[0.008, 0.008, 0.095]} />
        <primitive object={mat('#d9c598', { metal: 0.7, rough: 0.3 })} attach="material" />
      </mesh>
    </group>
  );
}

function MatchaBowl() {
  return (
    <group>
      <mesh position={[0, 0.045, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.048, 0.09, 16]} />
        <primitive object={mat('#3e4a47', { rough: 0.7 })} attach="material" />
      </mesh>
      <mesh position={[0, 0.085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.06, 16]} />
        <primitive object={mat('#7db05d', { rough: 0.4 })} attach="material" />
      </mesh>
      <mesh position={[0.085, 0.045, 0.02]} rotation={[0, 0, 0.2]}>
        <cylinderGeometry args={[0.016, 0.012, 0.085, 8]} />
        <primitive object={mat('#d9b97e')} attach="material" />
      </mesh>
    </group>
  );
}
