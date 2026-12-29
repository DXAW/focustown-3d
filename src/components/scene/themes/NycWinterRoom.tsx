'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { foliageClusterMat, getStarGeometry, marbleMat, mat, shopfrontWindowMat, skyscraperFacadeMat, wetAsphaltMat, woodPlankMat, wovenRugMat } from '../materials';
import { WindowGlass } from '../WindowGlass';
import { FramedArtwork, GrandFireplace, IndoorPlant, LoungeSofaArea, TallBookcase, WarmChandelier } from '../RoomDecor';
import { seededRandom } from '@/lib/utils';
import { useRoomStore } from '@/stores/useRoomStore';
import { playChime } from '@/lib/audioEngine';

/**
 * 场景 10：纽约雪夜第五大道圣诞大客厅（nyc_winter）
 * - 扩建 16.8 × 13.8 纽约老钱风圣诞会客厅：窗角冰霜着色器超宽全景落地窗、左墙可点击添柴的纯白大理石圣诞壁炉（挂满松枝暖灯与圣诞袜）、
 *   壁炉上方纽约第五大道冬日油画与植物学艺术壁画、复古藏书架、酒红丝绒阅读沙发区、暖金枝形吊灯与热红酒圣诞吧台
 * - 室外 3D 曼哈顿雪夜峡谷：
 *   - 经典 Beaux-Arts 石材大厦 + 深铜多格圣诞百货橱窗 + 铸铁暖黄街灯 + 湿润反光雪街
 *   - 中景正中：点彩松针质感 3D 洛克菲勒巨型圣诞树（6 层覆雪松枝 + 金色灯带环 + 彩球与发光五角星顶）
 *   - 远景正中：Art Deco 帝国大厦 + 深邃冬夜蓝空与漫天飞雪
 */
export function NycWinterRoom() {
  const snowRef = useRef<THREE.InstancedMesh>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const [treeHover, setTreeHover] = useState(false);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (treeHover) document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [treeHover]);

  const floorWood = useMemo(() => woodPlankMat('#9e7049', '#54351c', [7, 6], 0.76), []);
  const tableWood = useMemo(() => woodPlankMat('#8c5d39', '#472a14', [3, 1], 0.6), []);
  const rugMat = useMemo(() => wovenRugMat('#7a2e32', '#f2d9a6', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#2a4538', '#f0dec0', [4, 3]), []);
  const barMarble = useMemo(() => marbleMat('#f2ece1', '#b8ab98', [2, 1]), []);
  const pineMat = useMemo(() => foliageClusterMat('#1b452d', '#3e6e4b', 31), []);
  const snowFoliageMat = useMemo(() => foliageClusterMat('#dce8f4', '#ffffff', 47), []);
  const shopMat = useMemo(() => shopfrontWindowMat(), []);
  const wetStreetMat = useMemo(() => wetAsphaltMat([1, 8]), []);

  const stoneFacadeL = useMemo(() => skyscraperFacadeMat('#7c736b', 0.42, 71, [2, 3], true), []);
  const stoneFacadeR = useMemo(() => skyscraperFacadeMat('#6b727d', 0.36, 83, [2, 3], true), []);
  const empireMat = useMemo(() => skyscraperFacadeMat('#7b828e', 0.48, 97, [2, 4], true), []);

  // 圣诞树螺旋暖金彩灯与红宝石挂球坐标
  const treeOrnaments = useMemo(() => {
    const arr: { pos: [number, number, number]; red: boolean }[] = [];
    for (let i = 0; i < 60; i++) {
      const t = i / 60;
      const y = 1.0 + t * 7.2;
      const radius = (1 - t * 0.86) * 2.55;
      const a = i * 1.15;
      arr.push({
        pos: [Math.cos(a) * radius, y, Math.sin(a) * radius],
        red: i % 3 === 0,
      });
    }
    return arr;
  }, []);

  // 满城漫天飞雪（420 片轻盈 3D 细雪花）
  const flakes = useMemo(() => {
    const rnd = seededRandom(1225);
    return Array.from({ length: 420 }, () => ({
      x: (rnd() - 0.5) * 32,
      y: -1 + rnd() * 18,
      z: -7.5 - rnd() * 26,
      speed: 0.72 + rnd() * 1.05,
      phase: rnd() * Math.PI * 2,
      s: 0.025 + rnd() * 0.036,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (starRef.current) {
      starRef.current.rotation.y = t * 0.8;
    }
    if (snowRef.current) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y -= f.speed * delta;
        if (f.y < -1.5) f.y = 17.5;
        dummy.position.set(f.x + Math.sin(t * 0.8 + f.phase) * 0.45, f.y, f.z);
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
      <color attach="background" args={['#5d738d']} />
      <fog attach="fog" args={['#6e839c', 28, 92]} />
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
        {/* 右侧窗边前景覆雪圣诞树枝 + 红色彩球与暖光 */}
        <group position={[3.35, 0.65, 0.55]}>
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

      {/* ========== 室外 3D 纽约雪夜第五大道 & 帝国大厦街景 ========== */}
      <mesh position={[0, -1.35, -36]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[76, 84]} />
        <primitive object={mat('#b8c6d4', { rough: 0.88 })} attach="material" />
      </mesh>
      {/* 湿润反光第五大道主街 */}
      <mesh position={[0.4, -1.31, -36]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10.5, 76]} />
        <primitive object={wetStreetMat} attach="material" />
      </mesh>

      {/* 街道两侧复古纽约黑色铸铁暖黄街灯柱 */}
      {[-11, -18, -26, -34, -42].map((z, i) => (
        <group key={i}>
          {[-5.6, 6.4].map((x) => (
            <group key={x} position={[x, -1.32, z]}>
              <mesh position={[0, 1.8, 0]}>
                <cylinderGeometry args={[0.06, 0.1, 3.6, 8]} />
                <primitive object={mat('#1e2228', { metal: 0.5, rough: 0.4 })} attach="material" />
              </mesh>
              <mesh position={[0, 3.7, 0]}>
                <sphereGeometry args={[0.2, 10, 10]} />
                <primitive object={mat('#ffe49e', { emissive: '#ffb84d', emissiveIntensity: 3.0, toneMapped: false })} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* 左侧第五大道历史石材大楼峡谷 + 精细法式铜框百货圣诞橱窗 */}
      {[
        { x: -10.5, z: -14, w: 7.5, h: 24, d: 11 },
        { x: -11.2, z: -26, w: 8.2, h: 29, d: 10 },
        { x: -12.0, z: -38, w: 8.5, h: 22, d: 10 },
      ].map((b, i) => (
        <group key={i} position={[b.x, -1.35, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <primitive object={stoneFacadeL} attach="material" />
          </mesh>
          {/* 二层石材挑檐装饰带 */}
          <mesh position={[b.w / 2 + 0.12, 3.65, 0]}>
            <boxGeometry args={[0.32, 0.34, b.d + 0.2]} />
            <primitive object={mat('#5c544d')} attach="material" />
          </mesh>
          {[-3.0, 0, 3.0].map((oz) => (
            <mesh key={oz} position={[b.w / 2 + 0.05, 1.85, oz]} rotation={[0, Math.PI / 2, 0]} material={shopMat}>
              <planeGeometry args={[2.45, 2.95]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 右侧第五大道大楼峡谷 */}
      {[
        { x: 11.5, z: -17, w: 7.5, h: 21, d: 10 },
        { x: 12.2, z: -29, w: 8.2, h: 26, d: 10 },
        { x: 12.6, z: -41, w: 8.8, h: 28, d: 10 },
      ].map((b, i) => (
        <group key={i} position={[b.x, -1.35, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <primitive object={stoneFacadeR} attach="material" />
          </mesh>
          <mesh position={[-b.w / 2 - 0.12, 3.55, 0]}>
            <boxGeometry args={[0.32, 0.34, b.d + 0.2]} />
            <primitive object={mat('#525861')} attach="material" />
          </mesh>
          {[-2.8, 0, 2.8].map((oz) => (
            <mesh key={oz} position={[-b.w / 2 - 0.05, 1.8, oz]} rotation={[0, -Math.PI / 2, 0]} material={shopMat}>
              <planeGeometry args={[2.35, 2.85]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 中景正中：可点击许愿的 3D 巨型洛克菲勒圣诞树（油画松针贴图 + 金色灯带环） */}
      <group
        position={[-1.6, -1.35, -18.5]}
        scale={0.85}
        onClick={onWishTree}
        onPointerOver={(e) => {
          e.stopPropagation();
          setTreeHover(true);
        }}
        onPointerOut={() => setTreeHover(false)}
      >
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.4, 0.55, 1.4, 10]} />
          <primitive object={mat('#4a2f1d')} attach="material" />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const r = 2.8 - k * 0.4;
          const y = 1.65 + k * 1.2;
          return (
            <group key={k} position={[0, y, 0]}>
              <mesh material={pineMat}>
                <coneGeometry args={[r, 1.95, 14]} />
              </mesh>
              <mesh position={[0, 0.34, 0]} material={snowFoliageMat}>
                <coneGeometry args={[r * 0.72, 0.65, 14]} />
              </mesh>
              {/* 环绕暖金细灯带 */}
              <mesh position={[0, -0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r * 0.86, 0.035, 6, 24]} />
                <primitive object={mat('#ffe399', { emissive: '#ffbe42', emissiveIntensity: 2.2, toneMapped: false })} attach="material" />
              </mesh>
            </group>
          );
        })}
        {treeOrnaments.map((o, i) => (
          <mesh key={i} position={o.pos}>
            <sphereGeometry args={[o.red ? 0.14 : 0.09, 10, 10]} />
            <primitive
              object={
                o.red
                  ? mat('#d62828', { rough: 0.16, metal: 0.5, emissive: '#8f1111', emissiveIntensity: 0.55 })
                  : mat('#fff0b3', { emissive: '#ffbe42', emissiveIntensity: 3.4, toneMapped: false })
              }
              attach="material"
            />
          </mesh>
        ))}
        <mesh ref={starRef} position={[0, 9.0, 0]} geometry={getStarGeometry()} scale={0.78}>
          <primitive object={mat('#fff6cc', { emissive: '#ffd25a', emissiveIntensity: 3.6, toneMapped: false })} attach="material" />
        </mesh>
        <pointLight position={[0, 4.5, 2.5]} color="#ffbe55" intensity={5.5} distance={14} decay={1.7} />
      </group>

      {/* 远景正中地标：带 Art Deco 竖向石肋与发光金顶的 3D 帝国大厦 */}
      <group position={[1.1, -1.35, -52]} scale={0.62}>
        <mesh position={[0, 12.5, 0]}>
          <boxGeometry args={[7.4, 25, 6.2]} />
          <primitive object={empireMat} attach="material" />
        </mesh>
        {/* Art Deco 竖向浅色石灰岩立柱肋条 */}
        {[-3.2, -1.6, 1.6, 3.2].map((rx) => (
          <mesh key={rx} position={[rx, 12.5, 3.16]}>
            <boxGeometry args={[0.38, 25, 0.22]} />
            <primitive object={mat('#9ba4b0')} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 26.8, 0]}>
          <boxGeometry args={[5.4, 4.2, 4.8]} />
          <primitive object={empireMat} attach="material" />
        </mesh>
        <mesh position={[0, 29.8, 0]}>
          <boxGeometry args={[3.9, 2.6, 3.6]} />
          <primitive object={mat('#ffe7a8', { emissive: '#ffbe55', emissiveIntensity: 3.0, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[0, 32.3, 0]}>
          <cylinderGeometry args={[1.05, 1.55, 2.6, 12]} />
          <primitive object={mat('#ffe5a0', { emissive: '#ffc45e', emissiveIntensity: 2.4, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[0, 36.8, 0]}>
          <cylinderGeometry args={[0.09, 0.45, 7.2, 8]} />
          <primitive object={mat('#eef4ff', { emissive: '#d8e8ff', emissiveIntensity: 1.8, toneMapped: false })} attach="material" />
        </mesh>
      </group>

      {/* 满城飞雪 */}
      <instancedMesh ref={snowRef} args={[undefined, undefined, flakes.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
