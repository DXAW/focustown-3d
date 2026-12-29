'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { foliageClusterMat, marbleMat, mat, skyscraperFacadeMat, wetAsphaltMat, woodPlankMat, wovenRugMat } from '../materials';
import { WindowGlass } from '../WindowGlass';
import { FramedArtwork, GrandFireplace, IndoorPlant, LoungeSofaArea, TallBookcase, WarmChandelier } from '../RoomDecor';
import { seededRandom } from '@/lib/utils';

/**
 * 场景 9：曼哈顿中央公园雨夜高空艺术酒廊（manhattan_park）
 * - 扩建大平层挑高室内（16.8 × 13.8）：动态雨滴折射 GLSL 超宽落地窗、左墙可点击添柴的意大利大理石壁炉、
 *   壁炉上方巨幅星夜曼哈顿油画与莫奈秋日中央公园挂画、顶天立地胡桃木书架、祖母绿丝绒沙发阅读休闲角、黄铜枝形吊灯与加长酒廊吧台
 * - 室外 3D 高空俯瞰远景：
 *   - 左侧与中景：190 簇油画点彩中央公园秋意树海 + 林间暖黄园灯
 *   - 右侧纵深：无限延伸的雨后湿润第五大道（高光倒影路面 + 双排暖金路灯 + 双向流动 3D 车流 + 上东区石材挑檐楼群与屋顶水塔）
 *   - 远景天际线：36 座错落有致的 3D 曼哈顿摩天大楼群映衬深邃蓝调云空
 */
export function ManhattanParkRoom() {
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const carsRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const floorWood = useMemo(() => woodPlankMat('#5e4332', '#2d1e15', [7, 6], 0.72), []);
  const tableWood = useMemo(() => woodPlankMat('#4d3527', '#261810', [3, 1], 0.56), []);
  const rugMat = useMemo(() => wovenRugMat('#39485e', '#d6c7b2', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#2a3f3e', '#d8c5a8', [4, 3]), []);
  const barMarble = useMemo(() => marbleMat('#2d3138', '#78808f', [2, 1]), []);
  const roadMat = useMemo(() => wetAsphaltMat([1, 10]), []);
  const canopyMat = useMemo(() => foliageClusterMat('#ffffff', '#d8e3c5', 19), []);

  // 多种曼哈顿摩天楼发光外立面材质（缓存复用）
  const facadeMats = useMemo(
    () => [
      skyscraperFacadeMat('#1e3152', 0.44, 11, [1, 2], true),
      skyscraperFacadeMat('#24385c', 0.38, 23, [1, 3], false),
      skyscraperFacadeMat('#1a2a47', 0.52, 37, [2, 3], true),
      skyscraperFacadeMat('#2b3b54', 0.34, 51, [1, 2], true),
    ],
    [],
  );

  // 中央公园 190 簇有机交错叶冠（大半径叠合 + 低面数优化，兼顾茂密秋意林海与移动端 60fps 丝滑帧率）
  const canopyData = useMemo(() => {
    const rnd = seededRandom(4209);
    const colors = ['#1e4a30', '#295e3a', '#356c3c', '#567832', '#8a8d36', '#b89a3d', '#c7823a', '#193b27'];
    return Array.from({ length: 190 }, () => {
      const x = -36 + rnd() * 38.8;
      const z = -8.0 - rnd() * 46;
      const r = 1.35 + rnd() * 1.45;
      const y = -5.1 + rnd() * 2.1;
      const color = new THREE.Color(colors[Math.floor(rnd() * colors.length)]);
      return { x, y, z, r, sx: 1.12 + rnd() * 0.48, sy: 0.68 + rnd() * 0.42, color };
    });
  }, []);

  useEffect(() => {
    const mesh = canopyRef.current;
    if (!mesh) return;
    for (let i = 0; i < canopyData.length; i++) {
      const c = canopyData[i];
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(rndAngle(i), i * 0.9, rndAngle(i + 7));
      dummy.scale.set(c.r * c.sx, c.r * c.sy, c.r);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, c.color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [canopyData, dummy]);

  // 远景 36 座曼哈顿标志天际线摩天楼（横跨中央公园尽头，高度克制以留出深邃蓝调暮云天际）
  const skyline = useMemo(() => {
    const rnd = seededRandom(8891);
    const arr: { x: number; z: number; w: number; h: number; d: number; spire: boolean; matIdx: number }[] = [];
    for (let i = 0; i < 36; i++) {
      const x = -46 + i * 2.3 + (rnd() - 0.5) * 0.8;
      if (x > 4.2 && x < 8.8) continue;
      const z = -60 - rnd() * 18;
      const isHero = i === 12 || i === 18 || i === 22 || i === 25;
      const h = isHero ? 18 + rnd() * 9 : 8.5 + rnd() * 10.5;
      const w = isHero ? 2.6 + rnd() * 1.1 : 1.8 + rnd() * 1.8;
      const d = 2.4 + rnd() * 2.0;
      arr.push({ x, z, w, h, d, spire: isHero || rnd() > 0.78, matIdx: i % 4 });
    }
    return arr;
  }, []);

  // 右侧沿第五大道排开的上东区经典高层建筑群（带石材女儿墙挑檐）
  const avenueBuildings = useMemo(() => {
    const rnd = seededRandom(3190);
    return Array.from({ length: 14 }, (_, i) => {
      const z = -9.5 - i * 4.8;
      const h = 11.5 + rnd() * 9.5 + (i > 9 ? 6 : 0);
      const w = 4.6 + rnd() * 2.2;
      const d = 4.2;
      return { x: 11.8 + w / 2, z, w, h, d, matIdx: (i + 1) % 4, waterTower: i % 3 === 1 };
    });
  }, []);

  // 动态双向车流（左侧北行红色尾灯，右侧南行暖白车头灯）
  const cars = useMemo(
    () => [
      { lane: 5.5, z: -12, speed: 6.5, dir: -1 },
      { lane: 5.5, z: -32, speed: 7.2, dir: -1 },
      { lane: 5.5, z: -56, speed: 6.8, dir: -1 },
      { lane: 7.5, z: -18, speed: 6.4, dir: 1 },
      { lane: 7.5, z: -40, speed: 7.0, dir: 1 },
      { lane: 7.5, z: -64, speed: 6.2, dir: 1 },
    ],
    [],
  );

  // 细雨丝
  const drops = useMemo(() => {
    const rnd = seededRandom(5102);
    return Array.from({ length: 180 }, () => ({
      x: (rnd() - 0.5) * 28,
      y: rnd() * 12,
      z: -6.2 - rnd() * 14,
      speed: 8 + rnd() * 5,
    }));
  }, []);

  useFrame((_, delta) => {
    if (rainRef.current) {
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.y -= d.speed * delta;
        if (d.y < -4) d.y = 11;
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, 0, -0.06);
        dummy.scale.set(0.015, 0.42, 0.015);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }
    if (carsRef.current) {
      carsRef.current.children.forEach((carMesh, i) => {
        const c = cars[i];
        c.z += c.dir * c.speed * delta;
        if (c.dir < 0 && c.z < -76) c.z = -8;
        if (c.dir > 0 && c.z > -8) c.z = -76;
        carMesh.position.set(c.lane, -5.25, c.z);
      });
    }
  });

  return (
    <group>
      <color attach="background" args={['#10264c']} />
      <fog attach="fog" args={['#173466', 32, 108]} />
      <ambientLight intensity={0.48} color="#8fb4eb" />
      <hemisphereLight args={['#5c8fd6', '#2a221c', 0.55]} />
      <directionalLight
        position={[9, 13, 9]}
        intensity={0.95}
        color="#ffdcb0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, -0.5]} color="#ffc87d" intensity={3.4} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe73" intensity={2.4} distance={10} decay={1.6} />

      {/* 扩建大平层高空艺术酒廊地板底座（16.8 × 13.8） */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#1c222e')} attach="material" />
      </mesh>
      <mesh position={[0, 0.005, 1.4]} receiveShadow>
        <boxGeometry args={[16.8, 0.02, 13.8]} />
        <primitive object={floorWood} attach="material" />
      </mesh>
      {/* 书桌区编织大地毯 + 沙发休闲区毛绒圆角地毯 */}
      <mesh position={[0, 0.02, -0.5]} receiveShadow>
        <boxGeometry args={[9.4, 0.03, 5.0]} />
        <primitive object={rugMat} attach="material" />
      </mesh>
      <mesh position={[-3.2, 0.02, 4.9]} receiveShadow>
        <boxGeometry args={[5.8, 0.03, 4.4]} />
        <primitive object={loungeRugMat} attach="material" />
      </mesh>

      {/* 后墙（z = -5.5）：超宽 16.8m 全景高空落地窗 + 动态滑落雨滴 GLSL 玻璃 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={16.2} height={4.05} position={[0, 2.52, 0.02]} mode="rain" />
        <mesh position={[0, 0.28, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.56, 0.26]} />
          <primitive object={mat('#1c222d', { rough: 0.4, metal: 0.3 })} attach="material" />
        </mesh>
        <mesh position={[0, 4.65, 0]}>
          <boxGeometry args={[16.8, 0.32, 0.28]} />
          <primitive object={mat('#1c222d', { rough: 0.4, metal: 0.3 })} attach="material" />
        </mesh>
        {[-8.26, -4.4, 4.4, 8.26].map((x) => (
          <mesh key={x} position={[x, 2.5, 0]}>
            <boxGeometry args={[0.12, 4.15, 0.16]} />
            <primitive object={mat('#141820', { metal: 0.5, rough: 0.3 })} attach="material" />
          </mesh>
        ))}
        {/* 窗边标志性大理石小圆桌 + 温暖黄铜台灯 + 黑瓷咖啡杯 */}
        <group position={[-3.35, 0, 0.68]}>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.06, 0.16, 0.96, 12]} />
            <primitive object={mat('#b89658', { metal: 0.78, rough: 0.22 })} attach="material" />
          </mesh>
          <mesh position={[0, 0.97, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.05, 22]} />
            <primitive object={mat('#22262e', { rough: 0.16, metal: 0.2 })} attach="material" />
          </mesh>
          <group position={[-0.18, 1.0, -0.04]}>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[0.05, 0.075, 0.48, 12]} />
              <primitive object={mat('#d4af68', { metal: 0.85, rough: 0.18 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[0.17, 0.27, 0.36, 18]} />
              <primitive object={mat('#ffe5b4', { emissive: '#ffbd69', emissiveIntensity: 2.2, toneMapped: false })} attach="material" />
            </mesh>
            <pointLight position={[0, 0.52, 0.2]} color="#ffbe6b" intensity={3.2} distance={6} decay={1.8} />
          </group>
          <group position={[0.2, 1.0, 0.1]}>
            <mesh position={[0, 0.01, 0]}>
              <cylinderGeometry args={[0.1, 0.08, 0.015, 14]} />
              <primitive object={mat('#1c1e24', { rough: 0.22, metal: 0.15 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.075, 0.058, 0.09, 14]} />
              <primitive object={mat('#1c1e24', { rough: 0.2, metal: 0.15 })} attach="material" />
            </mesh>
          </group>
        </group>
      </group>

      {/* 左墙（x = -8.4）：深邃护墙板艺术画廊 + 豪华大理石壁炉 + 巨幅星夜壁画 + 顶天立地书架 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.8, 13.8]} />
          <primitive object={mat('#272e3b')} attach="material" />
        </mesh>
        {/* 护墙木裙与金色线条 */}
        <mesh position={[0.14, 0.65, 0]}>
          <boxGeometry args={[0.06, 1.3, 13.6]} />
          <primitive object={mat('#1e242f')} attach="material" />
        </mesh>
        <mesh position={[0.16, 1.32, 0]}>
          <boxGeometry args={[0.08, 0.05, 13.6]} />
          <primitive object={mat('#c49d56', { metal: 0.78, rough: 0.25 })} attach="material" />
        </mesh>
        <mesh position={[0.16, 4.62, 0]}>
          <boxGeometry args={[0.14, 0.18, 13.6]} />
          <primitive object={mat('#1c222e')} attach="material" />
        </mesh>

        {/* 中央可点击添柴的意大利深灰云纹大理石壁炉 */}
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="marble" />
        {/* 壁炉上方：巨幅梵高风星夜曼哈顿油画（装裱于壁炉烟道正面 + 黄铜画廊射灯） */}
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.42}
          theme="starry_skyline"
          frameColor="#c9a45c"
        />
        {/* 靠窗侧：顶天立地胡桃木藏书架 */}
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#3d2a1e" />
        {/* 前侧画廊区：莫奈印象派中央公园大壁画 + 古典植物学挂画 */}
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.2}
          height={1.5}
          theme="impression_park"
          frameColor="#c9a45c"
        />
        <FramedArtwork
          position={[0.18, 2.75, 4.9]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.55}
          height={1.5}
          theme="botanical_gold"
          frameColor="#b8924d"
        />
      </group>

      {/* 前侧扩建舒适阅读休闲角（祖母绿丝绒沙发 + 大理石茶几 + 黄铜落地灯 + 室内绿植） */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#244a46" pillowA="#d69c54" pillowB="#e8dfd1" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#2b313b" />
      <IndoorPlant position={[6.8, 0, -3.8]} scale={1.2} potColor="#d4c7b4" />
      <IndoorPlant position={[6.9, 0, 5.6]} scale={1.05} potColor="#2b313b" />

      {/* 挑高空间黄铜牛奶玻璃枝形吊灯 */}
      <WarmChandelier position={[0, 4.42, -0.5]} />

      {/* 右侧加长高空酒廊吧台与藏酒/咖啡背柜 */}
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 1.0, 4.4]} />
          <primitive object={mat('#222834')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.38, 0.08, 4.55]} />
          <primitive object={barMarble} attach="material" />
        </mesh>
        {/* 意式咖啡机 + 暖光台灯 */}
        <mesh position={[-0.1, 1.32, -1.2]} castShadow>
          <boxGeometry args={[0.52, 0.52, 0.65]} />
          <primitive object={mat('#c4a05c', { metal: 0.78, rough: 0.22 })} attach="material" />
        </mesh>
        <group position={[0.1, 1.07, 1.3]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.04, 0.07, 0.4, 10]} />
            <primitive object={mat('#d4af68', { metal: 0.85, rough: 0.2 })} attach="material" />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <primitive object={mat('#ffebc2', { emissive: '#ffbe66', emissiveIntensity: 2.3, toneMapped: false })} attach="material" />
          </mesh>
        </group>
      </group>

      {/* 中央深胡桃木观景长桌（z = -0.5，8 座） */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.16, 0.72, 0.85]} />
            <primitive object={mat('#1d2028', { metal: 0.4 })} attach="material" />
          </mesh>
        ))}
        {[-1.8, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.02, 0.06, 0.28, 10]} />
              <primitive object={mat('#c9a45c', { metal: 0.78, rough: 0.22 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.1, 0.16, 0.16, 14]} />
              <primitive object={mat('#ffe7ba', { emissive: '#ffbc66', emissiveIntensity: 2.3, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ========== 室外高空 3D 曼哈顿中央公园 & 雨夜第五大道 ========== */}
      <mesh position={[-5, -5.55, -45]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[120, 95]} />
        <primitive object={mat('#14241e', { rough: 0.9 })} attach="material" />
      </mesh>

      {/* 左侧与中景：190 簇带点彩叶片质感贴图的立体中央公园树海 */}
      <instancedMesh ref={canopyRef} args={[undefined, undefined, canopyData.length]} material={canopyMat} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
      </instancedMesh>
      {/* 公园树海间点缀的暖金园灯 */}
      {[
        [-14, -18],
        [-7, -24],
        [-18, -32],
        [-4, -36],
        [-11, -44],
        [0.5, -16],
        [0.5, -28],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, -4.6, z]}>
          <sphereGeometry args={[0.22, 8, 8]} />
          <primitive object={mat('#ffd685', { emissive: '#ffae42', emissiveIntensity: 3.0, toneMapped: false })} attach="material" />
        </mesh>
      ))}

      {/* 右侧纵深：无限延伸的雨后湿润第五大道（x = 6.5, z = -6 → -86） */}
      <mesh position={[6.5, -5.48, -46]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 82]} />
        <primitive object={roadMat} attach="material" />
      </mesh>
      {/* 道路两侧双排暖黄高街灯柱（纵深透视引导线） */}
      {Array.from({ length: 16 }, (_, i) => -9 - i * 4.6).map((z, i) => (
        <group key={i}>
          {[3.5, 9.5].map((x) => (
            <group key={x} position={[x, -5.45, z]}>
              <mesh position={[0, 1.2, 0]}>
                <cylinderGeometry args={[0.045, 0.06, 2.4, 6]} />
                <primitive object={mat('#1c222e')} attach="material" />
              </mesh>
              <mesh position={[0, 2.45, 0]}>
                <sphereGeometry args={[0.16, 8, 8]} />
                <primitive object={mat('#ffe39e', { emissive: '#ffb347', emissiveIntensity: 3.4, toneMapped: false })} attach="material" />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* 流动双向 3D 车辆（暖白头灯 + 宝石红尾灯） */}
      <group ref={carsRef}>
        {cars.map((c, i) => (
          <group key={i} position={[c.lane, -5.25, c.z]}>
            <mesh>
              <boxGeometry args={[0.72, 0.36, 1.45]} />
              <primitive object={mat(i % 2 ? '#1e2736' : '#3a4252', { rough: 0.3, metal: 0.4 })} attach="material" />
            </mesh>
            {[-0.22, 0.22].map((ox) => (
              <mesh key={ox} position={[ox, 0, c.dir > 0 ? 0.75 : -0.75]}>
                <sphereGeometry args={[0.085, 6, 6]} />
                <primitive
                  object={mat(c.dir > 0 ? '#fff3cc' : '#ff4d4d', {
                    emissive: c.dir > 0 ? '#ffdf85' : '#ff2a2a',
                    emissiveIntensity: 3.6,
                    toneMapped: false,
                  })}
                  attach="material"
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 右侧沿第五大道排开的上东区高层发光楼群（含石材挑檐与纽约标志木质屋顶水塔） */}
      {avenueBuildings.map((b, i) => (
        <group key={i} position={[b.x, -5.5, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <primitive object={facadeMats[b.matIdx]} attach="material" />
          </mesh>
          <mesh position={[0, b.h + 0.14, 0]}>
            <boxGeometry args={[b.w + 0.28, 0.28, b.d + 0.28]} />
            <primitive object={mat('#2d3a52')} attach="material" />
          </mesh>
          {b.waterTower && (
            <group position={[-b.w * 0.22, b.h + 0.85, 0]}>
              <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.42, 0.44, 0.9, 10]} />
                <primitive object={mat('#4b3a2e')} attach="material" />
              </mesh>
              <mesh position={[0, 0.98, 0]}>
                <coneGeometry args={[0.48, 0.42, 10]} />
                <primitive object={mat('#3a2e26')} attach="material" />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* 远景完整 3D 曼哈顿摩天大楼天际线 */}
      {skyline.map((b, i) => (
        <group key={i} position={[b.x, -5.5, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <primitive object={facadeMats[b.matIdx]} attach="material" />
          </mesh>
          {/* 退台顶层 + 发光塔冠 */}
          {b.spire && (
            <>
              <mesh position={[0, b.h + 1.8, 0]}>
                <boxGeometry args={[b.w * 0.58, 3.6, b.d * 0.58]} />
                <primitive object={facadeMats[(b.matIdx + 1) % 4]} attach="material" />
              </mesh>
              <mesh position={[0, b.h + 4.8, 0]}>
                <cylinderGeometry args={[0.06, 0.25, 3.2, 6]} />
                <primitive object={mat('#dce8ff', { emissive: '#9cc4ff', emissiveIntensity: 1.8, toneMapped: false })} attach="material" />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* 细雨丝 */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, drops.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#b8d4ff" transparent opacity={0.42} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function rndAngle(i: number) {
  return ((i * 1.6180339) % 1) * Math.PI * 0.4 - 0.2;
}
