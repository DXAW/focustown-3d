'use client';
import { useMemo } from 'react';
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

/**
 * 场景 12：上海外滩陆家嘴江景书廊（shanghai_bund）
 * - 扩建 16.8 × 13.8 海派 Art-Deco 外滩大书廊：黄铜拱窗全景江景落地窗、孔雀蓝垂坠窗帘、实时挂钟、深色云纹大理石壁炉、
 *   星夜江景与印象派名画廊、顶天立地胡桃木书架、焦糖海派皮沙发休闲角、黄铜枝形吊灯与老上海咖啡吧台
 * - 室外电影级高清实景陆家嘴外滩江景曲面环幕，零拉伸畸变，转动视角呈现逼真三维视差
 */
export function ShanghaiBundRoom() {
  const floorWood = useMemo(() => woodPlankMat('#6e4830', '#382214', [7, 6], 0.66), []);
  const tableWood = useMemo(() => woodPlankMat('#573723', '#29170d', [3, 1], 0.54), []);
  const rugMat = useMemo(() => wovenRugMat('#2a3b52', '#e0c794', [7, 4]), []);
  const loungeRugMat = useMemo(() => wovenRugMat('#5e2d2d', '#e8d5b0', [4, 3]), []);
  const barMarble = useMemo(() => marbleMat('#292d36', '#918775', [2, 1]), []);

  return (
    <group>
      <color attach="background" args={['#09142b']} />
      <fog attach="fog" args={['#112345', 30, 102]} />
      <ambientLight intensity={0.48} color="#9bb8eb" />
      <hemisphereLight args={['#6e96d6', '#33241b', 0.55]} />
      <directionalLight
        position={[10, 14, 9]}
        intensity={0.98}
        color="#ffe0b3"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <pointLight position={[0, 3.6, -0.5]} color="#ffc87a" intensity={3.4} distance={14} decay={1.5} />
      <pointLight position={[-3.2, 3.2, 4.8]} color="#ffbe73" intensity={2.4} distance={10} decay={1.6} />

      {/* 扩建 16.8 × 13.8 海派 Art-Deco 江景书廊地板 */}
      <mesh position={[0, -0.3, 1.4]} receiveShadow>
        <boxGeometry args={[17.2, 0.6, 14.2]} />
        <primitive object={mat('#221d1a')} attach="material" />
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

      {/* 后墙（z = -5.5）：超宽黄铜镶边 Art-Deco 外滩全景江景窗 */}
      <group position={[0, 0, -5.5]}>
        <WindowGlass width={16.2} height={4.05} position={[0, 2.52, 0.02]} mode="clear" />
        <mesh position={[0, 0.28, 0]} receiveShadow>
          <boxGeometry args={[16.8, 0.56, 0.28]} />
          <primitive object={mat('#2a2320')} attach="material" />
        </mesh>
        <mesh position={[0, 4.65, 0]}>
          <boxGeometry args={[16.8, 0.34, 0.3]} />
          <primitive object={mat('#2a2320')} attach="material" />
        </mesh>
        {[-8.26, -4.6, 4.6, 8.26].map((x) => (
          <mesh key={x} position={[x, 2.5, 0]}>
            <boxGeometry args={[0.14, 4.15, 0.18]} />
            <primitive object={mat('#b8924e', { metal: 0.78, rough: 0.26 })} attach="material" />
          </mesh>
        ))}
      </group>

      {/* 左墙（x = -8.4）：老上海孔雀蓝护墙 + 大理石壁炉 + 名画廊 + 书架 */}
      <group position={[-8.4, 0, 1.4]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 4.8, 13.8]} />
          <primitive object={mat('#1c303b')} attach="material" />
        </mesh>
        <mesh position={[0.15, 1.32, 0]}>
          <boxGeometry args={[0.07, 0.05, 13.6]} />
          <primitive object={mat('#d1aa5e', { metal: 0.82, rough: 0.22 })} attach="material" />
        </mesh>
        <GrandFireplace position={[0.45, 0, -1.6]} rotation={[0, Math.PI / 2, 0]} style="marble" />
        <FramedArtwork
          position={[0.62, 3.18, -1.6]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.15}
          height={1.42}
          theme="starry_skyline"
          frameColor="#d4af64"
        />
        <TallBookcase position={[0.42, 0, -4.9]} rotation={[0, Math.PI / 2, 0]} woodColor="#452c1e" />
        <FramedArtwork
          position={[0.18, 2.75, 2.2]}
          rotation={[0, Math.PI / 2, 0]}
          width={2.1}
          height={1.48}
          theme="sunset_harbor"
          frameColor="#d4af64"
        />
        <FramedArtwork
          position={[0.18, 2.75, 4.9]}
          rotation={[0, Math.PI / 2, 0]}
          width={1.55}
          height={1.48}
          theme="botanical_gold"
          frameColor="#c49c54"
        />
      </group>

      {/* 前侧海派焦糖皮沙发休闲角（可坐 2 人）+ 盆栽 + 黄铜吊灯 */}
      <LoungeSofaArea position={[-3.4, 0, 5.4]} rotation={[0, Math.PI * 0.85, 0]} sofaColor="#8c4f2b" pillowA="#254c54" pillowB="#e6c88a" />
      <IndoorPlant position={[-6.8, 0, 6.8]} scale={1.15} potColor="#c49f59" />
      <IndoorPlant position={[6.8, 0, -3.6]} scale={1.2} potColor="#22313b" />
      <WarmChandelier position={[0, 4.42, -0.5]} />
      <WindowCurtains width={16.2} z={-5.22} color="#234152" />
      <LiveWallClock position={[-8.22, 3.72, 1.55]} />

      {/* 右侧爵士外滩咖啡吧台 */}
      <group position={[6.4, 0, 1.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 1.0, 4.4]} />
          <primitive object={mat('#222a33')} attach="material" />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow>
          <boxGeometry args={[1.38, 0.08, 4.55]} />
          <primitive object={barMarble} attach="material" />
        </mesh>
        <mesh position={[0.05, 1.32, 0.9]}>
          <sphereGeometry args={[0.18, 12, 10]} />
          <primitive object={mat('#ffebc2', { emissive: '#ffbe66', emissiveIntensity: 2.3, toneMapped: false })} attach="material" />
        </mesh>
      </group>

      {/* 中央 8 人深胡桃木观江长桌 */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.09, 1.24]} />
          <primitive object={tableWood} attach="material" />
        </mesh>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]} castShadow>
            <boxGeometry args={[0.16, 0.72, 0.85]} />
            <primitive object={mat('#211c1a', { metal: 0.45 })} attach="material" />
          </mesh>
        ))}
        {[-1.8, 1.8].map((x) => (
          <group key={x} position={[x, 0.79, 0]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.02, 0.06, 0.28, 10]} />
              <primitive object={mat('#d1ab5e', { metal: 0.82 })} attach="material" />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.1, 0.16, 0.16, 14]} />
              <primitive object={mat('#ffe7ba', { emissive: '#ffbc66', emissiveIntensity: 2.3, toneMapped: false })} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ========== 室外电影级上海外滩陆家嘴夜景实景环幕 ========== */}
      <VistaPanorama src="/vistas/shanghai_bund.jpg" />
    </group>
  );
}
