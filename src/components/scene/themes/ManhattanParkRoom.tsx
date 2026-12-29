'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { marbleMat, mat, woodPlankMat, wovenRugMat } from '../materials';
import { WindowGlass } from '../WindowGlass';
import { VistaPanorama } from '../VistaPanorama';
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

/**
 * 场景 9：曼哈顿中央公园雨夜高空艺术酒廊（manhattan_park）
 * - 扩建大平层挑高室内（16.8 × 13.8）：动态雨滴折射 GLSL 超宽落地窗、墨蓝丝绒窗帘、实时黄铜挂钟、
 *   左墙可点击添柴的意大利大理石壁炉、名画廊、顶天立地胡桃木书架、祖母绿丝绒沙发休闲角、黄铜枝形吊灯与加长酒廊吧台
 * - 室外电影级高清实景曼哈顿雨夜中央公园高空全景环幕 + 240 条立体飘落细雨丝
 */
export function ManhattanParkRoom() {
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const floorWood = useMemo(() => woodPlankMat('#5e4332', '#2d1e15', [7, 6], 0.72), []);
  const tableWood = useMemo(() => woodPlankMat('#4d3527', '#261810', [3, 1], 0.56), []);
  const rugMat = useMemo(() => wovenRugMat('#39485e', '#d6c7b2', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#2a3f3e', '#d8c5a8', [4, 3]), []);
  const barMarble = useMemo(() => marbleMat('#2d3138', '#78808f', [2, 1]), []);

  // 240 条前景立体细雨丝（穿梭于雨滴落地窗与曼哈顿全景环幕之间）
  const drops = useMemo(() => {
    const rnd = seededRandom(5102);
    return Array.from({ length: 240 }, () => ({
      x: (rnd() - 0.5) * 26,
      y: rnd() * 12,
      z: -6.2 - rnd() * 12,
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

      <WindowCurtains width={16.2} z={-5.22} color="#1e3645" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* ========== 室外电影级曼哈顿中央公园雨夜高空实景环幕 + 细雨丝 ========== */}
      <VistaPanorama src="/vistas/manhattan_park.jpg" />

      {/* 细雨丝 */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, drops.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#b8d4ff" transparent opacity={0.42} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
