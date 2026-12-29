'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { foliageClusterMat, mat, stoneBrickMat, sunbeamMat, woodPlankMat, wovenRugMat } from '../materials';
import { WindowGlass } from '../WindowGlass';
import { FramedArtwork, GrandFireplace, IndoorPlant, LoungeSofaArea, TallBookcase, WarmChandelier } from '../RoomDecor';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 7：金色晨曦雪林大木屋（snow_chalet）
 * - 扩建 16.8 × 13.8 阿尔卑斯挑高木屋大厅：冬日霜花超宽全景落地窗、左墙可点击添柴的豪华石砌壁炉、
 *   壁炉上方阿尔卑斯金色雪峰油画壁画、顶天立地实木书架、墙挂复古滑雪板、焦糖皮革炉边沙发阅读角、黄铜枝形吊灯与热可可吧台
 * - 室外 3D 远景/高景：暖金晨曦体积光柱、冒烟童话原木雪屋、程序化 3D 雕刻阿尔卑斯雪山山脊与油画点彩覆雪松林
 */
export function SnowChaletRoom() {
  const snowRef = useRef<THREE.InstancedMesh>(null);
  const goldBokehRef = useRef<THREE.InstancedMesh>(null);
  const smokeRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const floorWood = useMemo(() => woodPlankMat('#b8875a', '#6e4526', [7, 6], 0.78), []);
  const tableWood = useMemo(() => woodPlankMat('#a77346', '#5c361a', [3, 1], 0.6), []);
  const cabinWood = useMemo(() => woodPlankMat('#5c3d28', '#2e1b0f', [3, 2], 0.88), []);
  const rugMat = useMemo(() => wovenRugMat('#a34740', '#f5ead6', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#8c4338', '#f2e4cc', [4, 3]), []);
  const hearthStone = useMemo(() => stoneBrickMat('#807a76', '#4a4543', [2, 3]), []);
  const beamMat = useMemo(() => sunbeamMat('#ffe09e', 0.42), []);
  const pineDarkMat = useMemo(() => foliageClusterMat('#2b484f', '#57736e', 61), []);
  const snowFrostMat = useMemo(() => foliageClusterMat('#d8e4f0', '#ffffff', 73), []);
  const snowGoldMat = useMemo(() => foliageClusterMat('#f2d7a7', '#fff2d1', 89, '#e8b25e', 0.24), []);

  // 双层飘雪：银白雪花 + 晨曦暖金光斑
  const flakes = useMemo(() => {
    const rnd = seededRandom(2027);
    return Array.from({ length: 300 }, () => ({
      x: (rnd() - 0.5) * 30,
      y: rnd() * 13,
      z: -5.8 - rnd() * 22,
      speed: 0.65 + rnd() * 0.9,
      phase: rnd() * Math.PI * 2,
      s: 0.042 + rnd() * 0.06,
    }));
  }, []);

  const goldFlakes = useMemo(() => {
    const rnd = seededRandom(9081);
    return Array.from({ length: 110 }, () => ({
      x: -6 + rnd() * 24,
      y: 0.5 + rnd() * 11,
      z: -6.2 - rnd() * 18,
      speed: 0.35 + rnd() * 0.55,
      phase: rnd() * Math.PI * 2,
      s: 0.065 + rnd() * 0.085,
    }));
  }, []);

  // 多层立体覆雪森林（中景留出通透视野，让童话雪屋与金色晨光光柱完整入画）
  const frostedTrees = useMemo(() => {
    const rnd = seededRandom(6123);
    const arr: { x: number; z: number; h: number; sunlit: boolean; pine: boolean }[] = [];
    for (let i = 0; i < 26; i++) {
      const x = -19 + i * 1.55 + (rnd() - 0.5) * 0.8;
      if (x > -8.5 && x < 4.5 && i % 2 === 0) continue;
      const z = x > -4 && x < 5 ? -17.5 - rnd() * 6.5 : -11.5 - rnd() * 12.5;
      const h = 4.2 + rnd() * 5.0;
      const sunlit = x > 0.5 || z < -18;
      arr.push({ x, z, h, sunlit, pine: rnd() > 0.36 });
    }
    return arr;
  }, []);

  // 近景雪堆与覆雪灌木丛
  const snowBushes = useMemo(() => {
    const rnd = seededRandom(4419);
    return Array.from({ length: 18 }, (_, i) => ({
      x: -13 + i * 1.55 + (rnd() - 0.5) * 0.7,
      z: -7.5 - rnd() * 10,
      r: 0.55 + rnd() * 0.65,
      warm: i > 6 && i < 13,
    }));
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (snowRef.current) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y -= f.speed * delta;
        if (f.y < -0.6) f.y = 12.2;
        dummy.position.set(f.x + Math.sin(t * 0.7 + f.phase) * 0.45, f.y, f.z);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        snowRef.current.setMatrixAt(i, dummy.matrix);
      }
      snowRef.current.instanceMatrix.needsUpdate = true;
    }
    if (goldBokehRef.current) {
      for (let i = 0; i < goldFlakes.length; i++) {
        const f = goldFlakes[i];
        f.y -= f.speed * delta;
        if (f.y < -0.4) f.y = 11.2;
        dummy.position.set(f.x + Math.cos(t * 0.55 + f.phase) * 0.5, f.y, f.z);
        dummy.scale.setScalar(f.s * (0.75 + 0.25 * Math.sin(t * 2.5 + f.phase)));
        dummy.updateMatrix();
        goldBokehRef.current.setMatrixAt(i, dummy.matrix);
      }
      goldBokehRef.current.instanceMatrix.needsUpdate = true;
    }
    if (smokeRef.current) {
      smokeRef.current.children.forEach((c, i) => {
        const p = (t * 0.22 + i / 5) % 1;
        c.position.set(Math.sin(t * 0.7 + i) * 0.25 + p * 0.8, p * 3.4, -p * 0.4);
        c.scale.setScalar(0.32 + p * 0.85);
      });
    }
  });

  return (
    <group>
      <color attach="background" args={['#6e8399']} />
      <fog attach="fog" args={['#c9bcab', 18, 66]} />
      <ambientLight intensity={0.62} color="#e8eef7" />
      <hemisphereLight args={['#ffe8bd', '#52443c', 0.65]} />
      <directionalLight
        position={[14, 15, -6]}
        intensity={1.55}
        color="#ffdfa6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, -0.5]} color="#ffcb7a" intensity={3.4} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe73" intensity={2.4} distance={10} decay={1.6} />

      {/* 扩建 16.8 × 13.8 阿尔卑斯木屋大厅底座与松木地板 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#3e2a1e')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.4]} receiveShadow>
        <boxGeometry args={[16.8, 0.02, 13.8]} />
        <primitive object={floorWood} attach="material" />
      </mesh>
      {/* 北欧红白几何编织毛绒地毯 + 炉边休闲地毯 */}
      <mesh position={[0, 0.02, -0.5]} receiveShadow>
        <boxGeometry args={[9.4, 0.03, 5.0]} />
        <primitive object={rugMat} attach="material" />
      </mesh>
      <mesh position={[0, 0.024, -0.5]}>
        <boxGeometry args={[8.4, 0.03, 4.1]} />
        <primitive object={mat('#f3e8d7', { rough: 0.96 })} attach="material" />
      </mesh>
      <mesh position={[-3.2, 0.02, 4.9]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 4.4]} />
        <primitive object={loungeRugMat} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：超宽 16.8m 雪林观景落地窗 + 冬日霜花玻璃 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={16.2} height={3.75} position={[0, 2.68, 0.02]} mode="frost" />
        <mesh position={[0, 0.4, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.8, 0.28]} />
          <primitive object={mat('#7d5034')} attach="material" />
        </mesh>
        <mesh position={[0, 4.62, 0]}>
          <boxGeometry args={[16.8, 0.42, 0.32]} />
          <primitive object={mat('#5c3924')} attach="material" />
        </mesh>
        {[-8.25, -3.6, 3.6, 8.25].map((x) => (
          <mesh key={x} position={[x, 2.6, 0]} castShadow>
            <boxGeometry args={[0.24, 3.7, 0.3]} />
            <primitive object={mat('#6e452b')} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, 0.84, 0.14]}>
          <boxGeometry args={[16.4, 0.08, 0.32]} />
          <primitive object={mat('#9a6642')} attach="material" />
        </mesh>
      </group>

      {/* 左墙（x = -8.4）：原木挑高墙 + 豪华可点击添柴石砌壁炉 + 阿尔卑斯雪峰巨幅壁画 + 书架 + 滑雪板 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 4.8, 13.8]} />
          <primitive object={mat('#8c5a3b')} attach="material" />
        </mesh>
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="stone" />
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.42}
          theme="alpine_sunrise"
          frameColor="#5c3822"
        />
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#6b4429" />
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.15}
          height={1.48}
          theme="impression_park"
          frameColor="#5c3822"
        />
        {/* 复古交叉滑雪板挂饰 */}
        <group position={[0.2, 2.55, 5.1]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[0, 0, 0.45]}>
            <boxGeometry args={[0.15, 1.85, 0.04]} />
            <primitive object={mat('#c84b31')} attach="material" />
          </mesh>
          <mesh rotation={[0, 0, -0.45]}>
            <boxGeometry args={[0.15, 1.85, 0.04]} />
            <primitive object={mat('#2d6a4f')} attach="material" />
          </mesh>
        </group>
      </group>

      {/* 前侧炉边焦糖皮沙发休闲角 + 室内绿植 + 挑高枝形吊灯 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#8a4d2c" pillowA="#e6d3b3" pillowB="#a34038" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#b57f50" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#d8cab4" />
      <WarmChandelier position={[0, 4.42, -0.5]} />

      {/* 右侧加长热可可与手工甜点木质吧台 */}
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.0, 4.2]} />
          <primitive object={mat('#7a4e32')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.34, 0.08, 4.35]} />
          <primitive object={mat('#d9b58e')} attach="material" />
        </mesh>
        <mesh position={[0, 1.24, -0.9]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 0.36, 12]} />
          <primitive object={mat('#c9824f', { metal: 0.65, rough: 0.3 })} attach="material" />
        </mesh>
      </group>

      {/* 中央木屋大长桌（z = -0.5，8 座） */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.18, 0.72, 0.85]} />
            <primitive object={mat('#6e462b')} attach="material" />
          </mesh>
        ))}
        {[-1.8, 0, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.045, 0.05, 0.16, 10]} />
              <primitive object={mat('#fff4e0')} attach="material" />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <primitive object={mat('#ffe28a', { emissive: '#ffae42', emissiveIntensity: 3.2, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ========== 室外 3D 金色晨曦童话雪林远景（匹配参考图 1） ========== */}
      {/* 起伏雪原大地 */}
      <mesh position={[0, -0.62, -22]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[95, 58]} />
        <primitive object={mat('#dfe8f2', { rough: 0.92 })} attach="material" />
      </mesh>
      {/* 蜿蜒通向童话木屋的雪地小径 */}
      {[0, 1, 2, 3, 4, 5, 6].map((k) => (
        <mesh key={k} position={[-0.6 - k * 0.55 + Math.sin(k * 0.8) * 0.6, -0.58, -7.2 - k * 1.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.15 - k * 0.05, 14]} />
          <primitive object={mat('#c2d0e0', { rough: 0.95 })} attach="material" />
        </mesh>
      ))}

      {/* 窗外远景标志物：童话原木雪屋（带厚雪屋顶、暖金发光拱窗、门环灯、冒烟烟囱与温暖溢出光） */}
      <group position={[-4.6, -0.58, -16.5]} rotation={[0, 0.42, 0]}>
        {/* 原木主体 */}
        <mesh position={[0, 1.35, 0]} castShadow>
          <boxGeometry args={[4.4, 2.7, 3.6]} />
          <primitive object={cabinWood} attach="material" />
        </mesh>
        {/* 人字形双坡厚雪屋顶 */}
        <mesh position={[-1.4, 3.5, 0]} rotation={[0, 0, 0.68]}>
          <boxGeometry args={[3.4, 0.28, 4.4]} />
          <primitive object={mat('#eff4fa', { rough: 0.88 })} attach="material" />
        </mesh>
        <mesh position={[1.4, 3.5, 0]} rotation={[0, 0, -0.68]}>
          <boxGeometry args={[3.4, 0.28, 4.4]} />
          <primitive object={mat('#f7faff', { rough: 0.88 })} attach="material" />
        </mesh>
        {/* 屋顶木山墙三角 */}
        <mesh position={[0, 3.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 2.2, 3.55, 3]} />
          <primitive object={cabinWood} attach="material" />
        </mesh>
        {/* 阁楼发光暖金拱窗 */}
        <mesh position={[0, 3.15, 1.82]}>
          <circleGeometry args={[0.42, 12, 0, Math.PI]} />
          <primitive object={mat('#ffe28a', { emissive: '#ffaa38', emissiveIntensity: 3.2, toneMapped: false })} attach="material" />
        </mesh>
        <mesh position={[0, 2.95, 1.82]}>
          <planeGeometry args={[0.84, 0.4]} />
          <primitive object={mat('#ffe28a', { emissive: '#ffaa38', emissiveIntensity: 3.2, toneMapped: false })} attach="material" />
        </mesh>
        {/* 温暖正门与门上发光圣诞环 */}
        <mesh position={[0, 0.95, 1.82]}>
          <planeGeometry args={[0.92, 1.7]} />
          <primitive object={mat('#7a3e22', { emissive: '#a84a18', emissiveIntensity: 0.8 })} attach="material" />
        </mesh>
        <mesh position={[0, 1.25, 1.85]}>
          <torusGeometry args={[0.2, 0.045, 8, 16]} />
          <primitive object={mat('#ffd166', { emissive: '#ffae38', emissiveIntensity: 2.6, toneMapped: false })} attach="material" />
        </mesh>
        {/* 侧面两扇温暖拱窗 */}
        {[-0.85, 0.85].map((z) => (
          <mesh key={z} position={[2.22, 1.45, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.65, 0.92]} />
            <primitive object={mat('#ffd27a', { emissive: '#ff962e', emissiveIntensity: 2.8, toneMapped: false })} attach="material" />
          </mesh>
        ))}
        {/* 石砌烟囱 + 缓缓升起的柔和炊烟 */}
        <mesh position={[-1.0, 4.35, -0.6]}>
          <boxGeometry args={[0.62, 1.8, 0.62]} />
          <primitive object={hearthStone} attach="material" />
        </mesh>
        <group ref={smokeRef} position={[-1.0, 5.3, -0.6]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i}>
              <dodecahedronGeometry args={[0.32, 1]} />
              <meshBasicMaterial color="#e8dfd2" transparent opacity={0.28} depthWrite={false} />
            </mesh>
          ))}
        </group>
        {/* 门口溢出的金黄雪地暖光 */}
        <pointLight position={[0.4, 1.5, 3.0]} color="#ffb75e" intensity={6.5} distance={11} decay={1.6} />
      </group>

      {/* 雪林中散落的浪漫复古小钢琴（致敬参考图 1 雪径旁的钢琴细节） */}
      <group position={[1.4, -0.58, -14.2]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.65, 0]}>
          <boxGeometry args={[1.05, 0.28, 0.72]} />
          <primitive object={mat('#3a271c')} attach="material" />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[1.08, 0.08, 0.75]} />
          <primitive object={mat('#f0f5fa')} attach="material" />
        </mesh>
        {[-0.42, 0.42].map((x) => (
          <mesh key={x} position={[x, 0.3, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 6]} />
            <primitive object={mat('#2b1c14')} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 体积晨曦金色光柱（右上斜穿雪林的丁达尔效应） */}
      {[
        { pos: [4.5, 7.2, -16], rot: [0, 0, -0.42], size: [4.8, 18] },
        { pos: [8.8, 7.8, -19], rot: [0, 0, -0.46], size: [6.2, 20] },
        { pos: [0.5, 6.6, -21], rot: [0, 0, -0.38], size: [4.2, 17] },
        { pos: [12.5, 8.2, -23], rot: [0, 0, -0.5], size: [7.0, 22] },
      ].map((b, i) => (
        <mesh key={i} position={b.pos as [number, number, number]} rotation={b.rot as [number, number, number]} material={beamMat}>
          <planeGeometry args={b.size as [number, number]} />
        </mesh>
      ))}

      {/* 远景：程序化 3D 雕刻起伏阿尔卑斯雪山山脊（柔和顶点雪线渐变，告别纯圆锥几何） */}
      <AlpineMountainRidge />

      {/* 多层立体雾凇松树 + 油画感逆光镀金树冠 */}
      {frostedTrees.map((tr, i) => (
        <group key={i} position={[tr.x, -0.62, tr.z]}>
          <mesh position={[0, tr.h * 0.3, 0]}>
            <cylinderGeometry args={[0.14, 0.24, tr.h * 0.68, 8]} />
            <primitive object={mat('#4c392d')} attach="material" />
          </mesh>
          {tr.pine ? (
            <>
              {[0.38, 0.62, 0.84].map((lvl, k) => (
                <group key={k} position={[0, tr.h * lvl, 0]}>
                  <mesh material={pineDarkMat}>
                    <coneGeometry args={[(1.35 - k * 0.32) * (tr.h / 5.5), tr.h * 0.34, 12]} />
                  </mesh>
                  <mesh position={[0, tr.h * 0.06, 0]} material={tr.sunlit ? snowGoldMat : snowFrostMat}>
                    <coneGeometry args={[(1.16 - k * 0.28) * (tr.h / 5.5), tr.h * 0.2, 12]} />
                  </mesh>
                </group>
              ))}
            </>
          ) : (
            <group position={[0, tr.h * 0.7, 0]}>
              {[
                [0, 0.4, 0, 1.35],
                [-0.85, -0.1, 0.3, 1.05],
                [0.9, 0.05, -0.25, 1.15],
                [0.2, -0.2, 0.75, 0.95],
              ].map(([ox, oy, oz, rad], k) => (
                <mesh key={k} position={[ox, oy, oz]} material={tr.sunlit ? snowGoldMat : snowFrostMat}>
                  <sphereGeometry args={[rad * (tr.h / 6), 14, 10]} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      ))}

      {/* 近景覆雪灌木与暖光雪堆（柔和有机雪丛贴图） */}
      {snowBushes.map((b, i) => (
        <mesh key={i} position={[b.x, -0.44, b.z]} scale={[1.3, 0.72, 1.1]} material={b.warm ? snowGoldMat : snowFrostMat}>
          <sphereGeometry args={[b.r, 14, 10]} />
        </mesh>
      ))}

      {/* 双层飘雪：银白雪花 + 暖金晨曦散景粒子 */}
      <instancedMesh ref={snowRef} args={[undefined, undefined, flakes.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={goldBokehRef} args={[undefined, undefined, goldFlakes.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#ffe096" transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/** 程序化 3D 雕刻起伏阿尔卑斯雪山山脊地形（多频山脊噪声 + 海拔雪线顶点着色） */
function AlpineMountainRidge() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(126, 36, 64, 22);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const valleySnow = new THREE.Color('#dfe8f2');
    const rockCol = new THREE.Color('#6a7e96');
    const snowPeak = new THREE.Color('#f6f9fd');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const zEnv = Math.exp(-Math.pow(z / 11.0, 2));
      const ridge =
        Math.abs(Math.sin(x * 0.08 + 0.6)) * 12.2 +
        Math.abs(Math.cos(x * 0.165 - 0.9)) * 6.8 +
        Math.sin(x * 0.33 + z * 0.22) * 2.2;
      const h = Math.max(0, ridge * zEnv - 0.9);
      pos.setY(i, h);

      if (h < 1.8) tmp.copy(valleySnow).lerp(rockCol, h / 1.8);
      else if (h < 7.2) tmp.copy(rockCol).lerp(snowPeak, (h - 1.8) / 5.4);
      else tmp.copy(snowPeak);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <mesh geometry={geo} position={[0, -0.7, -49]}>
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0.02} />
    </mesh>
  );
}
