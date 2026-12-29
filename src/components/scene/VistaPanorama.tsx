'use client';
import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

export interface VistaPanoramaProps {
  /** 位于 public/vistas/*.jpg 的高清 1280×720 实景图路径 */
  src: string;
  radius?: number;
  height?: number;
  y?: number;
  z?: number;
  /** 水平包角（弧度），默认 2.52 rad ≈ 144°，与 NYC Winter 一致 */
  arc?: number;
  repeatX?: number;
  offsetX?: number;
}

/**
 * 电影级 3D 曲面实景窗景环幕（参考 NYC 第五大道雪夜实景方案）
 * - 中心 108° 严格 16:9 零拉伸畸变，两侧镜像无缝延展至窗角，支持全景/窗景/自由旋转 3D 视差
 * - 独立克隆纹理并自动释放，搭配前景 3D 飘雪/落雨/花瓣/萤火虫呈现真实纵深景深
 */
export function VistaPanorama({
  src,
  radius = 16.5,
  height = 17.6,
  y = 3.05,
  z = -5.2,
  arc = 2.52,
  repeatX = 1.32,
  offsetX = -0.16,
}: VistaPanoramaProps) {
  const rawTex = useTexture(src);

  const photo = useMemo(() => {
    const t = rawTex.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(repeatX, 1);
    t.offset.set(offsetX, 0);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [rawTex, repeatX, offsetX]);

  useEffect(() => () => photo.dispose(), [photo]);

  return (
    <mesh position={[0, y, z]} scale={[-1, 1, 1]}>
      <cylinderGeometry args={[radius, radius, height, 56, 1, true, Math.PI - arc / 2, arc]} />
      <meshBasicMaterial map={photo} side={THREE.BackSide} fog={false} />
    </mesh>
  );
}
