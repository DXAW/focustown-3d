'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { foliageClusterMat, marbleMat, mat, woodPlankMat, wovenRugMat } from '../materials';
import { WindowGlass } from '../WindowGlass';
import {
  FramedArtwork,
  GrandFireplace,
  IndoorPlant,
  LiveWallClock,
  LoungeSofaArea,
  TallBookcase,
  WarmChandelier,
  WindowCurtains,
} from '../RoomDecor';
import { seededRandom } from '@/lib/utils';
import { useRoomStore } from '@/stores/useRoomStore';
import { playChime } from '@/lib/audioEngine';

/**
 * 场景 10：纽约雪夜第五大道圣诞大客厅（nyc_winter）
 * - 扩建 16.8 × 13.8 纽约老钱风圣诞会客厅：窗角冰霜着色器超宽全景落地窗、左墙可点击添柴的纯白大理石圣诞壁炉（挂满松枝暖灯与圣诞袜）、
 *   壁炉上方纽约第五大道冬日油画与植物学艺术壁画、复古藏书架、酒红丝绒阅读沙发区（可坐 2 人）、暖金枝形吊灯与热红酒圣诞吧台
 * - 室外真实纽约第五大道雪夜全景（3D 曲面实景环幕 + 前景 3D 立体动态飘雪 + 窗角实时冰霜）：
 *   - 高清实拍级第五大道历史石材街景、发光圣诞橱窗、黄的士湿润雪街倒影、洛克菲勒巨型发光圣诞树与正中帝国大厦
 *   - 460 片 3D 动态飘落雪花穿梭于窗外实景与落地窗之间，转动视角自带真实 3D 视差景深
 */
export function NycWinterRoom() {
  const snowRef = useRef<THREE.InstancedMesh>(null);
  const [treeHover, setTreeHover] = useState(false);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (treeHover) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [treeHover]);

  const nycRawTex = useTexture('/vistas/nyc-fifth-ave-snow.jpg');
  const nycPhoto = useMemo(() => {
    const t = nycRawTex.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1.32, 1);
    t.offset.set(-0.16, 0);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [nycRawTex]);

  useEffect(() => () => nycPhoto.dispose(), [nycPhoto]);

  const floorWood = useMemo(() => woodPlankMat('#9e7049', '#54351c', [7, 6], 0.76), []);
  const tableWood = useMemo(() => woodPlankMat('#8c5d39', '#472a14', [3, 1], 0.6), []);
  const rugMat = useMemo(() => wovenRugMat('#7a2e32', '#f2d9a6', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#2a4538', '#f0dec0', [4, 3]), []);
  const barMarble = useMemo(() => marbleMat('#f2ece1', '#b8ab98', [2, 1]), []);
  const pineMat = useMemo(() => foliageClusterMat('#1b452d', '#3e6e4b', 31), []);
  const snowFoliageMat = useMemo(() => foliageClusterMat('#dce8f4', '#ffffff', 47), []);

  // 460 片立体分层 3D 飘落雪花（穿梭于落地窗与第五大道实景环幕之间，营造真实三维落雪深度）
  const flakes = useMemo(() => {
    const rnd = seededRandom(1225);
    return Array.from({ length: 460 }, () => ({
      x: (rnd() - 0.5) * 26,
      y: -1.5 + rnd() * 14,
      z: -6.4 - rnd() * 13.0,
      speed: 0.68 + rnd() * 0.95,
      phase: rnd() * Math.PI * 2,
      s: 0.02 + rnd() * 0.032,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (snowRef.current) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y -= f.speed * delta;
        if (f.y < -2.0) f.y = 12.5;
        dummy.position.set(f.x + Math.sin(t * 0.85 + f.phase) * 0.42, f.y, f.z);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        snowRef.current.setMatrixAt(i, dummy.matrix);
      }
      snowRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const onWishTree = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    playChime('complete', 'windchime');
    useRoomStore.getState().toast('对着第五大道的圣诞树许了个专注心愿 ✨ 愿一切努力皆有所成！', '🎄');
  };

  return (
    <group>
      <color attach="background" args={['#384e69']} />
      <fog attach="fog" args={['#4b617a', 34, 110]} />
      <ambientLight intensity={0.6} color="#dce8f8" />
      <hemisphereLight args={['#a9c2de', '#3d3026', 0.6]} />
      <directionalLight
        position={[11, 15, 9]}
        intensity={1.1}
        color="#ffe8c8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, -0.5]} color="#ffcb7a" intensity={3.4} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe73" intensity={2.3} distance={10} decay={1.6} />

      {/* 扩建 16.8 × 13.8 纽约圣诞会客厅底座与暖木地板 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#362820')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.4]} receiveShadow>
        <boxGeometry args={[16.8, 0.02, 13.8]} />
        <primitive object={floorWood} attach="material" />
      </mesh>
      <mesh position={[0, 0.02, -0.5]} receiveShadow>
        <boxGeometry args={[9.4, 0.03, 5.0]} />
        <primitive object={rugMat} attach="material" />
      </mesh>
      <mesh position={[-3.2, 0.02, 4.9]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 4.4]} />
        <primitive object={loungeRugMat} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：超宽 16.8m 第五大道街景落地窗 + 冬日窗角冰霜玻璃着色器 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={16.2} height={3.95} position={[0, 2.52, 0.02]} mode="frost" />
        <mesh position={[0, 0.36, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.72, 0.28]} />
          <primitive object={mat('#5c4636')} attach="material" />
        </mesh>
        <mesh position={[0, 4.65, 0]}>
          <boxGeometry args={[16.8, 0.38, 0.3]} />
          <primitive object={mat('#453326')} attach="material" />
        </mesh>
        {[-8.26, -4.1, 4.1, 8.26].map((x) => (
          <mesh key={x} position={[x, 2.5, 0]}>
            <boxGeometry args={[0.18, 3.95, 0.24]} />
            <primitive object={mat('#4d392b')} attach="material" />
          </mesh>
        ))}
        {Array.from({ length: 21 }, (_, i) => -7.6 + i * 0.76).map((x, i) => (
          <mesh key={i} position={[x, 4.35, 0.18]}>
            <sphereGeometry args={[0.045, 6, 6]} />
            <primitive object={mat('#ffe6a0', { emissive: '#ffbe4f', emissiveIntensity: 3.0, toneMapped: false })} attach="material" />
          </mesh>
        ))}
        {/* 右侧窗边前景覆雪圣诞树枝 + 红色彩球与暖光（框住窗角不遮挡第五大道实景） */}
        <group position={[5.3, 0.65, 0.55]}>
          {[0.4, 1.15, 1.85, 2.5].map((y, k) => (
            <group key={k} position={[0.2 - k * 0.06, y, 0]}>
              <mesh material={pineMat}>
                <coneGeometry args={[0.92 - k * 0.14, 0.85, 12]} />
              </mesh>
              <mesh position={[0, 0.14, 0]} material={snowFoliageMat}>
                <coneGeometry args={[0.78 - k * 0.12, 0.4, 12]} />
              </mesh>
              <mesh position={[-0.45 + k * 0.06, -0.1, 0.35]}>
                <sphereGeometry args={[0.11, 12, 12]} />
                <primitive object={mat('#c92a2a', { rough: 0.18, metal: 0.45 })} attach="material" />
              </mesh>
              <mesh position={[-0.25, 0.05, 0.45]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <primitive object={mat('#ffe59e', { emissive: '#ffb84d', emissiveIntensity: 3.4, toneMapped: false })} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      <WindowCurtains width={16.2} z={-5.22} color="#7d2930" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* 左墙（x = -8.4）：法式复古石膏护墙板 + 豪华圣诞大理石壁炉 + 巨幅冬日油画与藏书架 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.8, 13.8]} />
          <primitive object={mat('#ddd1be')} attach="material" />
        </mesh>
        <mesh position={[0.14, 0.65, 0]}>
          <boxGeometry args={[0.06, 1.3, 13.6]} />
          <primitive object={mat('#cfc0aa')} attach="material" />
        </mesh>
        <mesh position={[0.16, 1.32, 0]}>
          <boxGeometry args={[0.09, 0.06, 13.6]} />
          <primitive object={mat('#f2ebe0')} attach="material" />
        </mesh>

        {/* 中央可点击添柴的圣诞纯白大理石壁炉（含松枝灯串 + 圣诞袜） */}
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="holiday" />
        {/* 壁炉烟道正上方：第五大道冬日印象油画 + 节日花环 */}
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.42}
          theme="winter_fifth"
          frameColor="#c9a45c"
        />
        {/* 靠窗侧：顶天立地暖木书架 */}
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#5c3e28" />
        {/* 前侧画廊墙：莫奈印象派公园壁画 + 古典植物学画作 */}
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.15}
          height={1.48}
          theme="impression_park"
          frameColor="#c9a45c"
        />
        <FramedArtwork
          position={[0.18, 2.75, 4.9]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.55}
          height={1.48}
          theme="botanical_gold"
          frameColor="#7a4c2d"
        />
      </group>

      {/* 前侧扩建酒红丝绒阅读休闲沙发区 + 节日礼盒 + 室内盆栽 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#7c2b30" pillowA="#d9b26f" pillowB="#27543c" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#8c3232" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#e8dfd2" />
      {/* 圣诞礼盒角 */}
      <group position={[5.6, 0, 5.5]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.55, 0.44, 0.55]} />
          <primitive object={mat('#b82d32')} attach="material" />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.57, 0.45, 0.08]} />
          <primitive object={mat('#e6be6c', { metal: 0.6 })} attach="material" />
        </mesh>
        <mesh position={[0.52, 0.16, 0.25]} rotation={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.38, 0.32, 0.38]} />
          <primitive object={mat('#25593c')} attach="material" />
        </mesh>
      </group>

      {/* 挑高黄铜枝形吊灯 + 右侧圣诞热红酒咖啡吧台 */}
      <WarmChandelier position={[0, 4.42, -0.5]} />
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.0, 4.2]} />
          <primitive object={mat('#5c3e2b')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.34, 0.08, 4.35]} />
          <primitive object={barMarble} attach="material" />
        </mesh>
        <mesh position={[-0.1, 1.32, -1.1]} castShadow>
          <boxGeometry args={[0.5, 0.52, 0.6]} />
          <primitive object={mat('#b83434', { rough: 0.28, metal: 0.4 })} attach="material" />
        </mesh>
      </group>

      {/* 中央橡木长桌（z = -0.5，8 座） */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.18, 0.72, 0.85]} />
            <primitive object={mat('#523724')} attach="material" />
          </mesh>
        ))}
        {[-1.8, 0, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.18, 10]} />
              <primitive object={mat('#fff3df')} attach="material" />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <primitive object={mat('#ffe28a', { emissive: '#ffae42', emissiveIntensity: 3.2, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ========== 室外真实纽约第五大道雪夜全景环幕 + 3D 立体实时飘雪 ========== */}
      {/* 146° 曲面实景环幕（中心 108° 严格 16:9 零变形，两侧镜像无缝延展至窗角，支持全景/窗景自由旋转 3D 视差） */}
      <mesh position={[0, 3.05, -5.2]} scale={[-1, 1, 1]}>
        <cylinderGeometry args={[16.5, 16.5, 17.6, 56, 1, true, Math.PI - 1.26, 2.52]} />
        <meshBasicMaterial map={nycPhoto} side={THREE.BackSide} fog={false} />
      </mesh>
      {/* 窗外实景圣诞树可点击许愿透明热区 */}
      <mesh
        position={[0, 1.4, -20.8]}
        onClick={onWishTree}
        onPointerOver={(e) => {
          e.stopPropagation();
          setTreeHover(true);
        }}
        onPointerOut={() => setTreeHover(false)}
      >
        <planeGeometry args={[5.5, 7.5]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 460 片立体分层 3D 飘雪（真实飘落在窗玻璃与实景环幕之间） */}
      <instancedMesh ref={snowRef} args={[undefined, undefined, flakes.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
