'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 落地窗真实玻璃质感着色器（轻量化 GLSL，零外部贴图）
 * - rain: 玻璃表面缓缓滑落的细密雨滴与城市灯火微光，中心通透不遮挡窗景
 * - frost: 窗角柔美冰晶霜花边缘 + 室内暖光微反光，营造外冷内暖电影感
 * - clear: 极轻柔和玻璃反光
 */
export function WindowGlass({
  width = 12.1,
  height = 3.55,
  position = [0, 2.25, 0],
  mode = 'rain',
}: {
  width?: number;
  height?: number;
  position?: [number, number, number];
  mode?: 'rain' | 'frost' | 'clear';
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMode: { value: mode === 'rain' ? 1.0 : mode === 'frost' ? 2.0 : 0.0 },
        uAspect: { value: width / height },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uMode;
        uniform float uAspect;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        // 单层玻璃滑落雨滴 + 细水痕
        float rainLayer(vec2 uv, float t, float scale) {
          vec2 st = uv * vec2(scale * uAspect, scale * 0.52);
          float colId = floor(st.x);
          float speed = 0.22 + hash21(vec2(colId, 1.7)) * 0.38;
          st.y += t * speed;
          vec2 id = floor(st);
          vec2 gv = fract(st) - 0.5;
          float n = hash21(id);
          float xOff = (n - 0.5) * 0.55 + sin(st.y * 2.5 + n * 6.28) * 0.06;
          float yOff = fract(t * speed * 0.65 + n) * 0.7 - 0.35;
          vec2 dropPos = vec2(gv.x - xOff, (gv.y - yOff) * 0.75);
          float drop = smoothstep(0.075, 0.014, length(dropPos));
          // 细小拖尾水珠
          float trail = smoothstep(0.024, 0.0, abs(gv.x - xOff)) * smoothstep(yOff, yOff + 0.42, gv.y) * smoothstep(0.5, yOff, gv.y) * 0.36;
          return max(drop, trail) * step(0.42, n);
        }

        void main() {
          vec2 uv = vUv;
          // 极轻玻璃斜向高光与边缘微暗晕
          float edgeX = min(uv.x, 1.0 - uv.x);
          float edgeY = min(uv.y, 1.0 - uv.y);
          float border = 1.0 - smoothstep(0.0, 0.14, min(edgeX * uAspect, edgeY));
          float sheen = smoothstep(0.42, 0.58, uv.x * 0.6 + uv.y * 0.4) * 0.03;

          vec3 col = vec3(0.76, 0.88, 1.0);
          float alpha = sheen + border * 0.04;

          if (uMode > 0.5 && uMode < 1.5) {
            // 雨滴玻璃模式
            float r1 = rainLayer(uv, uTime, 16.0);
            float r2 = rainLayer(uv + vec2(0.37, 0.19), uTime * 0.78, 28.0) * 0.65;
            float drops = clamp(r1 + r2, 0.0, 1.0);
            // 底部略带暖色街灯折射感，上部偏冷蓝天光
            vec3 dropCol = mix(vec3(1.0, 0.88, 0.68), vec3(0.84, 0.94, 1.0), uv.y);
            col = mix(col, dropCol, drops);
            alpha = clamp(alpha + drops * 0.26, 0.0, 0.36);
          } else if (uMode > 1.5) {
            // 冬日窗角冰霜模式（中间 82% 保持极清澈，仅四角凝结柔美霜花）
            float n = noise(uv * vec2(22.0 * uAspect, 22.0)) * 0.65 + noise(uv * vec2(48.0 * uAspect, 48.0)) * 0.35;
            float corner = 1.0 - smoothstep(0.02, 0.24, min(edgeX * uAspect * 0.75, edgeY));
            float frost = smoothstep(0.35, 0.78, corner + (n - 0.45) * 0.42) * corner;
            col = mix(vec3(0.88, 0.94, 1.0), vec3(1.0, 0.96, 0.9), 0.25);
            alpha = clamp(alpha + frost * 0.48, 0.0, 0.55);
          }

          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, [mode, width, height]);

  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh position={position} renderOrder={4}>
      <planeGeometry args={[width, height]} />
      <primitive ref={matRef} object={material} attach="material" />
    </mesh>
  );
}
