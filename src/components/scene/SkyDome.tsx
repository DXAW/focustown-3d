'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { ThemeId } from '@/types';

const SKY_PALETTES: Record<ThemeId, { top: string; mid: string; bottom: string; sun?: string; sunDir?: [number, number, number] }> = {
  rainy_cafe: { top: '#070d1f', mid: '#122142', bottom: '#233052' },
  night_study: { top: '#060a1c', mid: '#101c3d', bottom: '#1e2c54' },
  coastal_train: { top: '#1e1b3a', mid: '#6e3d5c', bottom: '#f29f6d', sun: '#ffb87a', sunDir: [0.2, 0.14, -1] },
  forest_lib: { top: '#071412', mid: '#123028', bottom: '#234a3c' },
  sakura_rooftop: { top: '#181430', mid: '#4e2f5e', bottom: '#d4829c' },
  space_pod: { top: '#02040d', mid: '#070e24', bottom: '#0f1d3d' },
  // 匹配参考图 1：金色晨曦雪林（右上暖金阳光穿林 + 冰蓝冬日雾岚）
  snow_chalet: { top: '#3c536e', mid: '#8fa4b8', bottom: '#f7d399', sun: '#fff0be', sunDir: [0.46, 0.28, -0.84] },
  harbor_cafe: { top: '#10203d', mid: '#2a4a75', bottom: '#d99a74' },
  // 匹配参考图 2：曼哈顿蓝调雨夜云层天际线
  manhattan_park: { top: '#081b3d', mid: '#163c78', bottom: '#2b5ca3', sun: '#5a8fd6', sunDir: [0.05, 0.22, -0.97] },
  // 匹配参考图 3：纽约第五大道冬日飘雪灰蓝暮空（留出帝国大厦发光塔尖的高对比度）
  nyc_winter: { top: '#1c2d45', mid: '#38506e', bottom: '#687f9b' },
  // 场景 11：江南烟雨茶舍（青绿烟岚细雨暮色）
  jiangnan_teahouse: { top: '#1c333b', mid: '#3f636b', bottom: '#9cb3ad' },
  // 场景 12：上海外滩陆家嘴江景（魔都深蓝霓虹夜空）
  shanghai_bund: { top: '#060e24', mid: '#12264d', bottom: '#2b3e6b' },
  // 场景 13：故宫秋韵红墙书院（北京金秋晴空暖阳）
  beijing_siheyuan: { top: '#2b4f7a', mid: '#7896b0', bottom: '#f5cfa0', sun: '#ffe8ad', sunDir: [0.42, 0.3, -0.85] },
};

/**
 * 轻量化 GLSL 渐变天空穹顶（含柔和云层噪声 + 晨曦/暮光太阳散射光晕）
 */
export function SkyDome({ theme }: { theme: ThemeId }) {
  const pal = SKY_PALETTES[theme] ?? SKY_PALETTES.rainy_cafe;

  const material = useMemo(() => {
    const sunDir = new THREE.Vector3(...(pal.sunDir ?? [0, 0.2, -1])).normalize();
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(pal.top) },
        uMid: { value: new THREE.Color(pal.mid) },
        uBottom: { value: new THREE.Color(pal.bottom) },
        uSun: { value: new THREE.Color(pal.sun ?? pal.mid) },
        uSunDir: { value: sunDir },
        uHasSun: { value: pal.sun ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBottom;
        uniform vec3 uSun;
        uniform vec3 uSunDir;
        uniform float uHasSun;
        varying vec3 vPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 dir = normalize(vPos);
          float h = dir.y;
          vec3 col = mix(uBottom, uMid, smoothstep(-0.08, 0.22, h));
          col = mix(col, uTop, smoothstep(0.20, 0.72, h));

          // 轻柔高空暮云纹理
          if (h > -0.02) {
            vec2 uv = dir.xz / (h + 0.35) * 1.45;
            float n = noise(uv * 2.2) * 0.6 + noise(uv * 5.0 + 3.1) * 0.4;
            float cloudMask = smoothstep(0.42, 0.85, n) * smoothstep(-0.02, 0.22, h) * (1.0 - smoothstep(0.55, 0.9, h));
            col = mix(col, mix(uMid, uBottom, 0.65) * 1.18, cloudMask * 0.38);
          }

          // 晨曦 / 暮光散射晕轮
          if (uHasSun > 0.5) {
            float d = max(dot(dir, uSunDir), 0.0);
            col += uSun * pow(d, 5.0) * 0.55;
            col += uSun * pow(d, 28.0) * 0.75;
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [pal.top, pal.mid, pal.bottom, pal.sun, pal.sunDir]);

  return (
    <mesh material={material} position={[0, 0, 0]}>
      <sphereGeometry args={[120, 28, 18]} />
    </mesh>
  );
}
