'use client';
import { Suspense, useMemo, useRef, useState, useEffect } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { AvatarConfig, RoomOccupant, UserFocusState } from '@/types';
import { mat, getHeartGeometry, getStarGeometry } from './materials';
import { DeskItems } from './DeskItems';
import { useRoomStore, wardrobeSpin } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { formatClock } from '@/lib/utils';

const PANTS = '#4b5170';
const SHOES = '#f4efe6';
const READING_TAGS = ['看书', '阅读', '背单词', '考研', '备考'];

/** 在球面上放置贴合表面的小部件 */
function onSphere(r: number, x: number, y: number) {
  const z = Math.sqrt(Math.max(0, r * r - x * x - y * y));
  const dir = new THREE.Vector3(x, y, z).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  return { pos: dir.multiplyScalar(r).toArray() as [number, number, number], quat: q };
}

export interface Avatar3DProps {
  occupant: RoomOccupant;
  isSelf: boolean;
  isSofa?: boolean;
  /** 预留：传入 .glb/.gltf 模型地址则替换程序化角色 */
  modelUrl?: string;
}

/**
 * 模块化低多边形 Q 版角色。本地坐标：坐在原点椅子或沙发上，面朝 +Z。
 */
export function Avatar3D({ occupant, isSelf, isSofa = false, modelUrl }: Avatar3DProps) {
  const { avatar, focusState: state } = occupant;
  const root = useRef<THREE.Group>(null);
  const upper = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const particles = useRef<THREE.Group>(null);
  const mountAt = useRef(performance.now());
  const blink = useRef({ next: 2 + Math.random() * 3, until: 0 });
  const phase = useMemo(() => Math.random() * 10, []);
  const spin = useRef(0);
  const [hovered, setHovered] = useState(false);

  const reaction = useRoomStore((s) => s.lastReaction[occupant.userId]);
  const wardrobeMode = useRoomStore((s) => s.cameraMode === 'wardrobe');
  const showTags = useUserStore((s) => s.settings.showNameTags);
  const showTimer = useUserStore((s) => s.settings.showTimerOnTag);
  const reading = READING_TAGS.some((t) => occupant.statusTag.includes(t));

  useEffect(() => {
    if (hovered) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phase;
    const now = performance.now();
    if (!root.current || !upper.current || !armL.current || !armR.current || !head.current) return;

    // 落座弹性动画（沙发座垫略高 +0.02）
    const since = (now - mountAt.current) / 1000;
    let y = isSofa ? 0.02 : 0;
    if (since < 0.9) {
      const p = since / 0.9;
      y += 1.3 * Math.pow(1 - p, 2) * Math.abs(Math.cos(p * Math.PI * 2.5));
    }
    // 互动弹跳
    const rt = reaction ? (Date.now() - reaction.at) / 1000 : 99;
    if (rt < 0.9) y += Math.abs(Math.sin((rt / 0.45) * Math.PI)) * 0.28 * (1 - rt / 0.9);
    root.current.position.y = y;

    // 换装间拖动旋转
    const targetSpin = isSelf && wardrobeMode ? wardrobeSpin.value : 0;
    spin.current = THREE.MathUtils.damp(spin.current, targetSpin, 8, delta);
    root.current.rotation.y = spin.current;

    // 状态驱动姿态（精确标定肩/臂角，确保打字与翻书时双手稳稳落在桌面 y=0.785 或膝上电脑之上，绝不穿模）
    const breathe = Math.sin(t * 1.8) * 0.012;
    let lean = isSofa ? -0.12 : 0;
    let lArm = -0.15;
    let rArm = -0.15;
    let lSplay = -0.12;
    let rSplay = 0.12;
    let headTilt = Math.sin(t * 0.5) * 0.04;
    let headNod = 0;
    if (state === 'focusing') {
      lean = isSofa ? -0.05 : 0.08;
      if (reading) {
        lArm = (isSofa ? -1.06 : -1.44) - Math.abs(Math.sin(t * 0.6)) * 0.03;
        rArm = isSofa ? -1.06 : -1.44;
        lSplay = 0.22;
        rSplay = -0.22;
        const flip = (t % 6) / 6;
        if (flip > 0.85) rArm = (isSofa ? -1.2 : -1.55) - Math.sin(((flip - 0.85) / 0.15) * Math.PI) * 0.35;
        headNod = isSofa ? 0.26 : 0.2;
      } else {
        // 键盘打字：双手严格悬于键盘上方并向上轻弹，绝不下沉穿入桌面
        const basePitch = isSofa ? -1.1 : -1.48;
        lArm = basePitch - Math.abs(Math.sin(t * 11)) * 0.08;
        rArm = basePitch - Math.abs(Math.sin(t * 11 + 1.5)) * 0.08;
        lSplay = 0.24;
        rSplay = -0.24;
        headNod = (isSofa ? 0.2 : 0.12) + Math.sin(t * 0.9) * 0.03;
      }
    } else if (state === 'break') {
      lean = -0.2;
      const cyc = t % 9;
      if (cyc < 2.2) {
        const k = Math.sin((cyc / 2.2) * Math.PI);
        lArm = -0.4 - k * 2.5;
        rArm = -0.4 - k * 2.5;
        lSplay = -0.25 * k - 0.1;
        rSplay = 0.25 * k + 0.1;
        headNod = -0.25 * k;
      } else {
        lArm = -0.2;
        rArm = -1.55;
        rSplay = -0.32;
        headTilt = 0.12;
      }
    } else {
      // idle：沙发悠闲靠坐或托腮发呆
      lArm = -0.18;
      rArm = isSofa ? -0.35 : -1.58;
      rSplay = isSofa ? 0.14 : -0.42;
      headTilt = 0.1 + Math.sin(t * 0.6) * 0.04;
    }
    const audioSt = useAudioStore.getState();
    const musicGroove = audioSt.enabled && audioSt.musicOn;
    const grooveNod = musicGroove ? Math.sin(t * 4.2) * 0.042 : 0;
    const grooveTilt = musicGroove ? Math.sin(t * 2.1) * 0.032 : 0;
    const glanceYaw =
      state === 'focusing'
        ? Math.sin(t * 0.28) > 0.86
          ? (Math.sin(t * 0.28) - 0.86) * 2.4
          : 0
        : Math.sin(t * 0.45) * 0.14;

    const k = 1 - Math.exp(-delta * 6);
    upper.current.rotation.x += (lean - upper.current.rotation.x) * k;
    upper.current.scale.y = 1 + breathe;
    armL.current.rotation.x += (lArm - armL.current.rotation.x) * k * 1.4;
    armR.current.rotation.x += (rArm - armR.current.rotation.x) * k * 1.4;
    armL.current.rotation.z += (lSplay - armL.current.rotation.z) * k;
    armR.current.rotation.z += (rSplay - armR.current.rotation.z) * k;
    head.current.rotation.z += (headTilt + grooveTilt - head.current.rotation.z) * k;
    head.current.rotation.x += (headNod + grooveNod - head.current.rotation.x) * k;
    head.current.rotation.y += (glanceYaw - head.current.rotation.y) * k;

    // 眨眼
    if (eyes.current) {
      const b = blink.current;
      if (clock.elapsedTime > b.next) {
        b.until = clock.elapsedTime + 0.12;
        b.next = clock.elapsedTime + 2 + Math.random() * 4;
      }
      eyes.current.scale.y = clock.elapsedTime < b.until ? 0.1 : 1;
    }

    // 互动粒子
    if (particles.current) {
      const alive = rt < 2;
      particles.current.visible = alive;
      if (alive) {
        particles.current.children.forEach((c, i) => {
          const a = (i / particles.current!.children.length) * Math.PI * 2;
          const p = Math.min(1, rt / 2);
          c.position.set(Math.cos(a + rt) * (0.2 + p * 0.35), 1.45 + p * 0.9 + (i % 2) * 0.1, Math.sin(a + rt) * (0.2 + p * 0.35));
          c.rotation.y = rt * 3 + i;
          c.scale.setScalar(0.09 * Math.sin(Math.min(1, rt * 2.2) * Math.PI * 0.5) * (1 - p * 0.6));
        });
      }
    }
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useRoomStore.getState().openMenu({ userId: occupant.userId, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY });
  };
  const onDouble = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useRoomStore.getState().setCamera('focus_character', occupant.userId);
  };

  const particleKind = reaction?.type === 'cheer' ? 'star' : 'heart';

  return (
    <group>
      <group
        ref={root}
        onClick={onClick}
        onDoubleClick={onDouble}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {modelUrl ? (
          <Suspense fallback={null}>
            <GltfAvatar url={modelUrl} />
          </Suspense>
        ) : (
          <>
            {/* 双腿（坐姿） */}
            <Legs />
            <group ref={upper} position={[0, 0.51, 0]}>
              <Torso avatar={avatar} />
              <group ref={armL} position={[-0.24, 0.405, 0.03]}>
                <Arm avatar={avatar} />
              </group>
              <group ref={armR} position={[0.24, 0.405, 0.03]}>
                <Arm avatar={avatar} />
              </group>
              <group ref={head} position={[0, 0.66, 0]}>
                <Head avatar={avatar} eyesRef={eyes} state={state} reacting={!!reaction && Date.now() - reaction.at < 2000} />
              </group>
            </group>
          </>
        )}
        {/* 悬停描边提示 */}
        {hovered && (
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.5, 32]} />
            <meshBasicMaterial color="#fff2c9" transparent opacity={0.7} toneMapped={false} />
          </mesh>
        )}
      </group>

      <DeskItems prop={avatar.deskProp} state={state} reading={reading} isSelf={isSelf} isSofa={isSofa} />

      <group ref={particles} visible={false}>
        {Array.from({ length: 7 }).map((_, i) => (
          <mesh key={i} geometry={particleKind === 'star' ? getStarGeometry() : getHeartGeometry()}>
            <primitive
              object={mat(particleKind === 'star' ? '#ffd166' : i % 2 ? '#ff8fab' : '#ffb3c6', {
                emissive: particleKind === 'star' ? '#ffb703' : '#ff5d8f',
                emissiveIntensity: 0.6,
              })}
              attach="material"
            />
          </mesh>
        ))}
      </group>

      {showTags && !wardrobeMode && (
        <Html position={[0, 1.76, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <NameTag occupant={occupant} isSelf={isSelf} state={state} showTimer={showTimer} />
        </Html>
      )}
    </group>
  );
}

function NameTag({ occupant, isSelf, state, showTimer }: { occupant: RoomOccupant; isSelf: boolean; state: UserFocusState; showTimer: boolean }) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const remain = occupant.timerEndsAt ? occupant.timerEndsAt - Date.now() : null;
  return (
    <div className="nametag select-none">
      <div className="flex items-center gap-1 whitespace-nowrap">
        {occupant.region ? <span>{occupant.region}</span> : null}
        <span className={`font-bold ${isSelf ? 'text-amber-200' : 'text-white'}`}>{isSelf ? `${occupant.nickname}（我）` : occupant.nickname}</span>
      </div>
      <div className="mt-0.5 flex items-center justify-center gap-1 whitespace-nowrap text-[11px]">
        {state === 'focusing' && (
          <>
            <span className="tag-dot bg-emerald-300" />
            <span className="text-emerald-100">{occupant.statusTag}</span>
            {showTimer && remain !== null && remain > 0 && <span className="font-mono text-white/80">{formatClock(remain)}</span>}
          </>
        )}
        {state === 'break' && <span className="text-amber-100">☕ 休息中{showTimer && remain && remain > 0 ? ` ${formatClock(remain)}` : ''}</span>}
        {state === 'idle' && <span className="text-white/70">🌙 {occupant.statusTag}</span>}
      </div>
    </div>
  );
}

function Legs() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.1, 0, 0]}>
          <mesh position={[0, 0.5, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.2, 4, 10]} />
            <primitive object={mat(PANTS)} attach="material" />
          </mesh>
          <mesh position={[0, 0.3, 0.26]} castShadow>
            <capsuleGeometry args={[0.07, 0.24, 4, 10]} />
            <primitive object={mat(PANTS)} attach="material" />
          </mesh>
          <mesh position={[0, 0.07, 0.31]} scale={[1, 0.7, 1.4]} castShadow>
            <sphereGeometry args={[0.075, 10, 8]} />
            <primitive object={mat(SHOES)} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Torso({ avatar }: { avatar: AvatarConfig }) {
  const c = avatar.outfitColor;
  const darker = useMemo(() => '#' + new THREE.Color(c).multiplyScalar(0.82).getHexString(), [c]);
  return (
    <group>
      <mesh position={[0, 0.22, 0]} scale={[1.12, 1, 0.88]} castShadow>
        <capsuleGeometry args={[0.21, 0.18, 6, 16]} />
        <primitive object={mat(c)} attach="material" />
      </mesh>
      {avatar.outfit === 'hoodie' && (
        <>
          <mesh position={[0, 0.42, -0.1]} rotation={[1.25, 0, 0]} castShadow>
            <torusGeometry args={[0.15, 0.065, 8, 18]} />
            <primitive object={mat(darker)} attach="material" />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.05, 0.33, 0.19]} rotation={[0.15, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.12, 5]} />
              <primitive object={mat('#ffffff')} attach="material" />
            </mesh>
          ))}
          <mesh position={[0, 0.12, 0.185]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.22, 0.09, 0.03]} />
            <primitive object={mat(darker)} attach="material" />
          </mesh>
        </>
      )}
      {avatar.outfit === 'cardigan' && (
        <>
          <mesh position={[0, 0.26, 0.19]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.1, 0.34, 0.03]} />
            <primitive object={mat('#fbf7ef')} attach="material" />
          </mesh>
          {[0.32, 0.22, 0.12].map((yy) => (
            <mesh key={yy} position={[0.065, yy, 0.2]}>
              <sphereGeometry args={[0.014, 6, 6]} />
              <primitive object={mat('#8a5a3c')} attach="material" />
            </mesh>
          ))}
          {[0.08, 0.2].map((yy) => (
            <mesh key={yy} position={[0, yy, 0]} scale={[1.13, 1, 0.89]}>
              <torusGeometry args={[0.212, 0.008, 4, 20]} />
              <primitive object={mat(darker)} attach="material" />
            </mesh>
          ))}
        </>
      )}
      {avatar.outfit === 'shirt' && (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.06, 0.41, 0.15]} rotation={[0.5, 0, s * 0.6]}>
              <boxGeometry args={[0.1, 0.06, 0.015]} />
              <primitive object={mat('#ffffff')} attach="material" />
            </mesh>
          ))}
          <mesh position={[0, 0.3, 0.195]} rotation={[0.1, 0, 0]}>
            <boxGeometry args={[0.045, 0.16, 0.012]} />
            <primitive object={mat('#2f3e66')} attach="material" />
          </mesh>
          <mesh position={[0, 0.16, 0.19]}>
            <boxGeometry args={[0.2, 0.012, 0.01]} />
            <primitive object={mat(darker)} attach="material" />
          </mesh>
        </>
      )}
      {avatar.outfit === 'sweater' && (
        <>
          {/* 立体温暖针织围巾 + 垂坠巾尾 */}
          <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.17, 0.068, 10, 20]} />
            <primitive object={mat('#e65c5c')} attach="material" />
          </mesh>
          <mesh position={[0.11, 0.25, 0.19]} rotation={[0.08, 0, -0.1]} castShadow>
            <boxGeometry args={[0.095, 0.24, 0.04]} />
            <primitive object={mat('#e65c5c')} attach="material" />
          </mesh>
          <mesh position={[0.11, 0.15, 0.195]}>
            <boxGeometry args={[0.098, 0.03, 0.044]} />
            <primitive object={mat('#ffe3a3')} attach="material" />
          </mesh>
        </>
      )}
    </group>
  );
}

function Arm({ avatar }: { avatar: AvatarConfig }) {
  const cuffColor = useMemo(() => '#' + new THREE.Color(avatar.outfitColor).multiplyScalar(0.84).getHexString(), [avatar.outfitColor]);
  return (
    <group>
      {/* 圆润肩部接缝 */}
      <mesh position={[0, -0.02, 0]} castShadow>
        <sphereGeometry args={[0.064, 14, 10]} />
        <primitive object={mat(avatar.outfitColor, { rough: 0.72 })} attach="material" />
      </mesh>
      {/* 蓬松针织袖筒 */}
      <mesh position={[0, -0.13, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.15, 6, 14]} />
        <primitive object={mat(avatar.outfitColor, { rough: 0.72 })} attach="material" />
      </mesh>
      {/* 精致罗纹袖口 */}
      <mesh position={[0, -0.225, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.052, 0.015, 8, 16]} />
        <primitive object={mat(cuffColor, { rough: 0.8 })} attach="material" />
      </mesh>
      {/* 软萌圆润小手 */}
      <mesh position={[0, -0.275, 0]}>
        <sphereGeometry args={[0.052, 14, 10]} />
        <primitive object={mat(avatar.skinColor, { rough: 0.65 })} attach="material" />
      </mesh>
    </group>
  );
}

const HEAD_R = 0.3;

function Head({
  avatar,
  eyesRef,
  state,
  reacting,
}: {
  avatar: AvatarConfig;
  eyesRef: React.RefObject<THREE.Group>;
  state: UserFocusState;
  reacting: boolean;
}) {
  const blushL = useMemo(() => onSphere(HEAD_R - 0.004, -0.165, -0.078), []);
  const blushR = useMemo(() => onSphere(HEAD_R - 0.004, 0.165, -0.078), []);
  const happyEyes = state === 'break' || reacting;
  const browTilt = state === 'focusing' ? 0.14 : happyEyes ? -0.18 : 0.02;

  return (
    <group>
      {/* 32×24 丝滑细腻 Q 版头型 */}
      <mesh castShadow scale={[1.02, 0.97, 0.99]}>
        <sphereGeometry args={[HEAD_R, 32, 24]} />
        <primitive object={mat(avatar.skinColor, { rough: 0.64 })} attach="material" />
      </mesh>
      {/* 圆润小耳朵 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.292, -0.018, 0]} scale={[0.58, 0.96, 0.78]}>
          <sphereGeometry args={[0.058, 14, 10]} />
          <primitive object={mat(avatar.skinColor, { rough: 0.65 })} attach="material" />
        </mesh>
      ))}
      {/* 精致小眉毛（随专注/休息情绪微调） */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.098, 0.068, 0.278]} rotation={[0, 0, -s * browTilt]}>
          <capsuleGeometry args={[0.01, 0.044, 6, 10]} />
          <primitive object={mat(avatar.hairColor, { rough: 0.6 })} attach="material" />
        </mesh>
      ))}
      {/* 双高光星眸 + 纤细上睫毛弧线（休息/收到互动时变成软萌笑眯眼） */}
      <group ref={eyesRef} position={[0, -0.018, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.098, 0, 0.275]}>
            {happyEyes ? (
              <mesh position={[0, -0.005, 0.01]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.038, 0.01, 8, 16, Math.PI]} />
                <primitive object={mat('#2b2024')} attach="material" />
              </mesh>
            ) : (
              <>
                <mesh scale={[1, 1.24, 0.52]}>
                  <sphereGeometry args={[0.039, 16, 14]} />
                  <primitive object={mat('#22181c', { rough: 0.18, metal: 0.08 })} attach="material" />
                </mesh>
                {/* 主星光高光点 + 副星光微点 */}
                <mesh position={[0.013, 0.016, 0.019]}>
                  <sphereGeometry args={[0.0125, 10, 8]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[-0.011, -0.014, 0.019]}>
                  <sphereGeometry args={[0.006, 8, 6]} />
                  <meshBasicMaterial color="#fff3e0" />
                </mesh>
                {/* 柔美微翘上睫毛 */}
                <mesh position={[s * 0.006, 0.025, 0.014]} rotation={[0.1, 0, -s * 0.14]}>
                  <torusGeometry args={[0.036, 0.0065, 6, 14, Math.PI * 0.78]} />
                  <primitive object={mat('#22181c')} attach="material" />
                </mesh>
              </>
            )}
          </group>
        ))}
      </group>
      {/* 立体 Q 弹小鼻头 */}
      <mesh position={[0, -0.055, 0.296]} scale={[1.15, 0.82, 0.68]}>
        <sphereGeometry args={[0.017, 10, 8]} />
        <primitive object={mat(avatar.skinColor, { rough: 0.6 })} attach="material" />
      </mesh>
      {/* 柔雾蜜桃腮红 */}
      {[blushL, blushR].map((b, i) => (
        <mesh key={i} position={b.pos} quaternion={b.quat} scale={[1.1, 0.62, 0.18]}>
          <sphereGeometry args={[0.048, 12, 10]} />
          <primitive object={mat('#ff9eaa', { transparent: true, opacity: happyEyes ? 0.86 : 0.66 })} attach="material" />
        </mesh>
      ))}
      {/* 治愈微笑 */}
      <mesh position={[0, -0.1, 0.287]} rotation={[0.25, 0, Math.PI]}>
        <torusGeometry args={[happyEyes ? 0.038 : 0.029, 0.0075, 8, 16, Math.PI]} />
        <primitive object={mat('#7a3b3b')} attach="material" />
      </mesh>
      <Hair avatar={avatar} />
      <Headwear kind={avatar.headwear} hairColor={avatar.hairColor} />
      <Eyewear kind={avatar.eyewear} />
    </group>
  );
}

function Hair({ avatar }: { avatar: AvatarConfig }) {
  const m = mat(avatar.hairColor, { rough: 0.56 });
  const curls = useMemo(() => {
    if (avatar.hairStyle !== 'curly') return [];
    const out: [number, number, number][] = [];
    for (let i = 0; i < 26; i++) {
      const theta = 0.12 * Math.PI + (i % 3) * 0.17 * Math.PI + (i % 2) * 0.05;
      const phi = (i / 26) * Math.PI * 2 * 3;
      const dir = new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi));
      if (dir.z > 0.55 && dir.y < 0.55) continue;
      out.push(dir.multiplyScalar(0.31).toArray() as [number, number, number]);
    }
    return out;
  }, [avatar.hairStyle]);

  return (
    <group>
      {/* 柔顺饱满发冠（32×20 高精度平滑曲面） */}
      <mesh position={[0, 0.024, -0.022]} scale={[1.04, 0.98, 1.03]} castShadow material={m}>
        <sphereGeometry args={[0.315, 32, 20]} />
      </mesh>
      {/* 柔顺流线斜刘海（平滑贴合额头，告别颗粒块状感） */}
      <mesh position={[-0.088, 0.145, 0.212]} rotation={[0.18, 0.12, 0.24]} scale={[1.18, 0.48, 0.52]} castShadow material={m}>
        <sphereGeometry args={[0.155, 20, 14]} />
      </mesh>
      <mesh position={[0.098, 0.15, 0.208]} rotation={[0.18, -0.14, -0.28]} scale={[1.08, 0.44, 0.48]} castShadow material={m}>
        <sphereGeometry args={[0.145, 20, 14]} />
      </mesh>
      {/* 修饰脸颊的柔和鬓角侧发 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.258, -0.028, 0.068]} rotation={[0.08, 0, s * 0.08]} scale={[0.52, 1.48, 0.72]} material={m}>
          <sphereGeometry args={[0.085, 16, 12]} />
        </mesh>
      ))}
      {avatar.hairStyle === 'bun' && (
        <>
          <mesh position={[0, 0.34, -0.07]} castShadow material={m}>
            <sphereGeometry args={[0.125, 22, 16]} />
          </mesh>
          <mesh position={[0, 0.255, -0.06]} rotation={[Math.PI / 2 - 0.15, 0, 0]}>
            <torusGeometry args={[0.075, 0.018, 10, 20]} />
            <primitive object={mat('#f095a6', { rough: 0.45 })} attach="material" />
          </mesh>
        </>
      )}
      {avatar.hairStyle === 'bob' && (
        <mesh position={[0, -0.015, -0.045]} scale={[1.06, 0.88, 0.98]} material={m}>
          <sphereGeometry args={[0.318, 28, 18]} />
        </mesh>
      )}
      {avatar.hairStyle === 'curly' &&
        curls.map((p, i) => (
          <mesh key={i} position={p} material={m}>
            <sphereGeometry args={[0.082, 12, 10]} />
          </mesh>
        ))}
    </group>
  );
}

function Headwear({ kind }: { kind: AvatarConfig['headwear']; hairColor: string }) {
  switch (kind) {
    case 'beret':
      return (
        <group position={[0.03, 0.285, -0.02]} rotation={[-0.15, 0, -0.24]}>
          <mesh castShadow scale={[1.06, 0.36, 1.04]}>
            <sphereGeometry args={[0.3, 28, 18]} />
            <primitive object={mat('#c44d4d', { rough: 0.78 })} attach="material" />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.012, 0.02, 0.05, 10]} />
            <primitive object={mat('#a23b3b')} attach="material" />
          </mesh>
        </group>
      );
    case 'headphones':
      return (
        <group>
          <mesh position={[0, 0.02, -0.02]} rotation={[-0.15, 0, 0]}>
            <torusGeometry args={[0.335, 0.028, 8, 28, Math.PI]} />
            <primitive object={mat('#f5f0ea', { rough: 0.4 })} attach="material" />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.33, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.1, 0.1, 0.09, 16]} />
                <primitive object={mat('#8fb8de', { rough: 0.45 })} attach="material" />
              </mesh>
              <mesh position={[0, s * 0.047, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.01, 16]} />
                <primitive object={mat('#f5f0ea')} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'bear_ears':
      return (
        <group>
          <mesh position={[0, 0.01, 0.02]} rotation={[0.1, 0, 0]}>
            <torusGeometry args={[0.322, 0.016, 6, 28, Math.PI]} />
            <primitive object={mat('#6b4a3a')} attach="material" />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.2, 0.27, 0.02]}>
              <mesh scale={[1, 1, 0.55]} castShadow>
                <sphereGeometry args={[0.085, 12, 10]} />
                <primitive object={mat('#8a6048')} attach="material" />
              </mesh>
              <mesh position={[0, 0, 0.03]} scale={[1, 1, 0.4]}>
                <sphereGeometry args={[0.05, 10, 8]} />
                <primitive object={mat('#f4b6a8')} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'cat_ears':
      return (
        <group>
          <mesh position={[0, 0.01, 0.02]} rotation={[0.1, 0, 0]}>
            <torusGeometry args={[0.322, 0.015, 6, 28, Math.PI]} />
            <primitive object={mat('#2c2530')} attach="material" />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.19, 0.29, 0.02]} rotation={[0, 0, -s * 0.24]}>
              <mesh castShadow>
                <coneGeometry args={[0.08, 0.16, 4]} />
                <primitive object={mat('#362f3b', { flat: true })} attach="material" />
              </mesh>
              <mesh position={[0, -0.01, 0.032]} scale={[0.6, 0.65, 0.4]}>
                <coneGeometry args={[0.075, 0.14, 4]} />
                <primitive object={mat('#ff9fb2', { flat: true })} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'bucket_hat':
      return (
        <group position={[0, 0.17, -0.02]} rotation={[-0.12, 0, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.32, 0.2, 18]} />
            <primitive object={mat('#e9d8a6', { flat: true })} attach="material" />
          </mesh>
          <mesh position={[0, -0.03, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.44, 0.05, 20]} />
            <primitive object={mat('#e9d8a6', { flat: true })} attach="material" />
          </mesh>
          <mesh position={[0, 0.0, 0]}>
            <cylinderGeometry args={[0.322, 0.325, 0.035, 18]} />
            <primitive object={mat('#9cc5a1')} attach="material" />
          </mesh>
        </group>
      );
    case 'beanie':
      return (
        <group position={[0, 0.12, -0.02]} rotation={[-0.14, 0, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.325, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <primitive object={mat('#d95f59')} attach="material" />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.315, 0.048, 8, 22]} />
            <primitive object={mat('#f3e5d0')} attach="material" />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <sphereGeometry args={[0.085, 12, 10]} />
            <primitive object={mat('#fffaf0')} attach="material" />
          </mesh>
        </group>
      );
    case 'astronaut':
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.4, 24, 18]} />
            <meshStandardMaterial color="#d8f0ff" transparent opacity={0.28} roughness={0.08} metalness={0.15} />
          </mesh>
          <mesh position={[0, -0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.32, 0.042, 8, 24]} />
            <primitive object={mat('#f0f3f8', { rough: 0.35, metal: 0.2 })} attach="material" />
          </mesh>
          <mesh position={[0.36, 0.24, -0.06]} rotation={[0, 0, -0.22]}>
            <cylinderGeometry args={[0.01, 0.012, 0.24, 6]} />
            <primitive object={mat('#cfd6e3')} attach="material" />
          </mesh>
          <mesh position={[0.39, 0.36, -0.06]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#72efdd" toneMapped={false} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

function Eyewear({ kind }: { kind: AvatarConfig['eyewear'] }) {
  if (kind === 'none') return null;
  if (kind === 'round_glasses') {
    const frame = mat('#4a3426', { rough: 0.35, metal: 0.2 });
    return (
      <group position={[0, -0.02, 0.3]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.1, 0, 0]} material={frame}>
            <torusGeometry args={[0.07, 0.011, 6, 20]} />
          </mesh>
        ))}
        <mesh position={[0, 0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={frame}>
          <cylinderGeometry args={[0.007, 0.007, 0.06, 5]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, 0.01, -0.12]} rotation={[0, s * 0.35, 0]} material={frame}>
            <boxGeometry args={[0.012, 0.012, 0.24]} />
          </mesh>
        ))}
      </group>
    );
  }
  const lens = mat('#1c1c24', { rough: 0.15, metal: 0.5 });
  return (
    <group position={[0, -0.01, 0.3]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.1, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={lens}>
          <cylinderGeometry args={[0.078, 0.078, 0.02, 18]} />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 0]} material={lens}>
        <boxGeometry args={[0.07, 0.014, 0.014]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 0.02, -0.12]} rotation={[0, s * 0.35, 0]} material={lens}>
          <boxGeometry args={[0.012, 0.012, 0.24]} />
        </mesh>
      ))}
    </group>
  );
}

/** .glb 角色替换接口：模型原点应位于坐姿臀部下方的地面处，面朝 +Z */
function GltfAvatar({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const clone = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={clone} />;
}
