import * as THREE from 'three';

const cache = new Map<string, THREE.Material>();

interface MatOpts {
  flat?: boolean;
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  toneMapped?: boolean;
}

/** 共享材质缓存：同色同参数材质只创建一次，减少 shader 程序与内存 */
export function mat(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${o.flat ? 1 : 0}|${o.rough ?? 0.82}|${o.metal ?? 0}|${o.emissive ?? ''}|${o.emissiveIntensity ?? 0}|${o.transparent ? o.opacity : ''}|${o.side ?? 0}|${o.toneMapped ?? 1}`;
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      flatShading: !!o.flat,
      roughness: o.rough ?? 0.82,
      metalness: o.metal ?? 0,
      emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color('#000000'),
      emissiveIntensity: o.emissiveIntensity ?? 0,
      transparent: !!o.transparent,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
      toneMapped: o.toneMapped ?? true,
    });
    cache.set(key, m);
  }
  return m;
}

export function basic(color: string, opts: { transparent?: boolean; opacity?: number; toneMapped?: boolean } = {}) {
  const key = `basic|${color}|${opts.opacity ?? 1}|${opts.toneMapped ?? true}`;
  let m = cache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
      toneMapped: opts.toneMapped ?? false,
      depthWrite: !opts.transparent,
    });
    cache.set(key, m);
  }
  return m;
}

/** 生成 Canvas 纹理（棋盘地砖、木地板、霓虹灯牌等） */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

/** 轻量程序化 PBR 木地板/桌面材质（含纹理与微凹凸 bumpMap，自动缓存复用） */
export function woodPlankMat(
  baseHex: string,
  grainHex = '#5e3d24',
  repeat: [number, number] = [4, 4],
  rough = 0.74,
): THREE.MeshStandardMaterial {
  const key = `wood|${baseHex}|${grainHex}|${repeat[0]}x${repeat[1]}|${rough}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat(baseHex, { rough });

  const makeMap = (isBump: boolean) => {
    const tex = canvasTexture(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = isBump ? '#808080' : baseHex;
        ctx.fillRect(0, 0, 256, 256);
        // 4 条横拼木板 + 轻微色差
        const plankH = 64;
        for (let row = 0; row < 4; row++) {
          const y0 = row * plankH;
          if (!isBump) {
            ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
            ctx.fillRect(0, y0, 256, plankH);
          }
          // 细腻木纹纤维
          ctx.strokeStyle = isBump ? 'rgba(255,255,255,0.14)' : grainHex;
          ctx.globalAlpha = isBump ? 0.35 : 0.16;
          for (let g = 0; g < 14; g++) {
            const gy = y0 + 4 + (g * (plankH - 8)) / 14;
            ctx.lineWidth = g % 3 === 0 ? 1.8 : 1;
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.bezierCurveTo(85, gy + Math.sin(row + g) * 3, 170, gy - Math.cos(row + g) * 3, 256, gy);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          // 拼缝凹槽
          ctx.fillStyle = isBump ? '#222222' : 'rgba(30,16,8,0.34)';
          ctx.fillRect(0, y0, 256, 2.2);
          const seamX = ((row * 97 + 40) % 210) + 20;
          ctx.fillRect(seamX, y0, 2, plankH);
        }
      },
      repeat,
    );
    if (isBump) tex.colorSpace = THREE.NoColorSpace;
    return tex;
  };

  const m = new THREE.MeshStandardMaterial({
    map: makeMap(false),
    bumpMap: makeMap(true),
    bumpScale: 0.016,
    roughness: rough,
    metalness: 0.02,
  });
  cache.set(key, m);
  return m;
}

/** 轻量程序化编织地毯 PBR 材质（人字斜纹 + 织物微颗粒凹凸） */
export function wovenRugMat(
  primaryHex: string,
  accentHex = '#f5ead6',
  repeat: [number, number] = [6, 4],
): THREE.MeshStandardMaterial {
  const key = `rug|${primaryHex}|${accentHex}|${repeat[0]}x${repeat[1]}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat(primaryHex, { rough: 0.96 });

  const makeMap = (isBump: boolean) => {
    const tex = canvasTexture(
      128,
      128,
      (ctx) => {
        ctx.fillStyle = isBump ? '#787878' : primaryHex;
        ctx.fillRect(0, 0, 128, 128);
        // 细腻编织经纬线
        for (let y = 0; y < 128; y += 8) {
          for (let x = 0; x < 128; x += 8) {
            const alt = ((x + y) / 8) % 2 === 0;
            ctx.fillStyle = isBump
              ? alt
                ? '#b0b0b0'
                : '#505050'
              : alt
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(0,0,0,0.08)';
            ctx.fillRect(x, y, 6, 3);
          }
        }
        // 北欧几何菱形织纹
        if (!isBump) {
          ctx.strokeStyle = accentHex;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = 2;
          for (let y = 0; y <= 128; y += 32) {
            for (let x = 0; x <= 128; x += 32) {
              ctx.beginPath();
              ctx.moveTo(x, y - 10);
              ctx.lineTo(x + 10, y);
              ctx.lineTo(x, y + 10);
              ctx.lineTo(x - 10, y);
              ctx.closePath();
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        }
      },
      repeat,
    );
    if (isBump) tex.colorSpace = THREE.NoColorSpace;
    return tex;
  };

  const m = new THREE.MeshStandardMaterial({
    map: makeMap(false),
    bumpMap: makeMap(true),
    bumpScale: 0.022,
    roughness: 0.95,
    metalness: 0,
  });
  cache.set(key, m);
  return m;
}

/** 轻量程序化复古石砌砖墙 PBR 材质（壁炉/暖墙立体质感） */
export function stoneBrickMat(
  baseHex = '#7c7876',
  mortarHex = '#4d4947',
  repeat: [number, number] = [2, 3],
): THREE.MeshStandardMaterial {
  const key = `stone|${baseHex}|${mortarHex}|${repeat[0]}x${repeat[1]}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat(baseHex, { rough: 0.9 });

  const makeMap = (isBump: boolean) => {
    const tex = canvasTexture(
      128,
      128,
      (ctx) => {
        ctx.fillStyle = isBump ? '#303030' : mortarHex;
        ctx.fillRect(0, 0, 128, 128);
        const rows = 4;
        const h = 128 / rows;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * 32;
          for (let c = -1; c < 3; c++) {
            const x = c * 64 + offset + 3;
            const y = r * h + 3;
            if (isBump) {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#c8c8c8' : '#b2b2b2';
            } else {
              ctx.fillStyle = baseHex;
            }
            ctx.fillRect(x, y, 58, h - 6);
            if (!isBump) {
              ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
              ctx.fillRect(x, y, 58, h - 6);
            }
          }
        }
      },
      repeat,
    );
    if (isBump) tex.colorSpace = THREE.NoColorSpace;
    return tex;
  };

  const m = new THREE.MeshStandardMaterial({
    map: makeMap(false),
    bumpMap: makeMap(true),
    bumpScale: 0.032,
    roughness: 0.9,
    metalness: 0.02,
  });
  cache.set(key, m);
  return m;
}

/** 高精细摩天大楼建筑外立面 PBR 材质（带暖白/琥珀发光窗格 emissiveMap + 石材/幕墙纹理） */
export function skyscraperFacadeMat(
  wallHex = '#2a3954',
  litRatio = 0.42,
  seed = 1,
  repeat: [number, number] = [1, 2],
  warmMode = true,
): THREE.MeshStandardMaterial {
  const key = `sky|${wallHex}|${litRatio}|${seed}|${repeat[0]}x${repeat[1]}|${warmMode ? 1 : 0}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat(wallHex, { rough: 0.7 });

  // 确定性伪随机
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  const cols = 8;
  const rows = 18;
  const litGrid: { lit: boolean; color: string; alpha: number }[] = [];
  for (let i = 0; i < cols * rows; i++) {
    const lit = rnd() < litRatio;
    const pick = rnd();
    const color = warmMode
      ? pick < 0.58
        ? '#ffd991'
        : pick < 0.86
          ? '#fff0cc'
          : '#a8d1ff'
      : pick < 0.65
        ? '#ffe5a8'
        : '#d6e9ff';
    litGrid.push({ lit, color, alpha: 0.65 + rnd() * 0.35 });
  }

  const colorTex = canvasTexture(
    256,
    512,
    (ctx) => {
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, 0, 256, 512);
      // 垂直石柱/幕墙分格
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * (256 / cols), 0, 3, 512);
      }
      // 水平楼层挑檐线条
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let r = 0; r < rows; r++) {
        ctx.fillRect(0, r * (512 / rows), 256, 4);
      }
      const cw = 256 / cols;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = litGrid[r * cols + c];
          const x = c * cw + 6;
          const y = r * rh + 6;
          const w = cw - 12;
          const h = rh - 11;
          ctx.fillStyle = cell.lit ? cell.color : 'rgba(8,14,26,0.72)';
          ctx.fillRect(x, y, w, h);
        }
      }
    },
    repeat,
  );

  const emissiveTex = canvasTexture(
    256,
    512,
    (ctx) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 256, 512);
      const cw = 256 / cols;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = litGrid[r * cols + c];
          if (!cell.lit) continue;
          ctx.globalAlpha = cell.alpha;
          ctx.fillStyle = cell.color;
          ctx.fillRect(c * cw + 6, r * rh + 6, cw - 12, rh - 11);
        }
      }
      ctx.globalAlpha = 1;
    },
    repeat,
  );

  const m = new THREE.MeshStandardMaterial({
    map: colorTex,
    emissiveMap: emissiveTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 1.35,
    roughness: 0.68,
    metalness: 0.14,
  });
  cache.set(key, m);
  return m;
}

/** 雨夜湿润柏油大道材质（高光泽倒影感 + 斑马线 + 车道标线 + 暖黄街灯倒影光晕） */
export function wetAsphaltMat(repeat: [number, number] = [1, 8]): THREE.MeshStandardMaterial {
  const key = `wetasphalt|${repeat[0]}x${repeat[1]}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat('#1c2433', { rough: 0.18, metal: 0.3 });

  const colorTex = canvasTexture(
    256,
    512,
    (ctx) => {
      // 湿润深蓝灰沥青底色
      const bg = ctx.createLinearGradient(0, 0, 256, 0);
      bg.addColorStop(0, '#182236');
      bg.addColorStop(0.18, '#283854');
      bg.addColorStop(0.5, '#3b5378'); // 中间微湿反光带（映照蓝调天空）
      bg.addColorStop(0.82, '#283854');
      bg.addColorStop(1, '#182236');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 512);

      // 两侧暖黄街灯在湿润路面的长条倒影
      const leftGlow = ctx.createLinearGradient(0, 0, 72, 0);
      leftGlow.addColorStop(0, 'rgba(255,190,100,0.45)');
      leftGlow.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, 72, 512);

      const rightGlow = ctx.createLinearGradient(184, 0, 256, 0);
      rightGlow.addColorStop(0, 'rgba(255,190,100,0)');
      rightGlow.addColorStop(1, 'rgba(255,190,100,0.52)');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(184, 0, 72, 512);

      // 车道虚线 & 双黄线
      ctx.fillStyle = 'rgba(255,208,110,0.65)';
      ctx.fillRect(123, 0, 3, 512);
      ctx.fillRect(130, 0, 3, 512);

      ctx.fillStyle = 'rgba(235,242,255,0.48)';
      for (let y = 16; y < 512; y += 64) {
        ctx.fillRect(66, y, 4, 30);
        ctx.fillRect(186, y, 4, 30);
      }

      // 斑马线（每段起始处）
      ctx.fillStyle = 'rgba(240,246,255,0.72)';
      for (let x = 22; x < 236; x += 26) {
        ctx.fillRect(x, 452, 14, 48);
      }
    },
    repeat,
  );

  const m = new THREE.MeshStandardMaterial({
    map: colorTex,
    roughness: 0.16,
    metalness: 0.34,
    emissive: new THREE.Color('#203352'),
    emissiveIntensity: 0.35,
  });
  cache.set(key, m);
  return m;
}

/** 柔和体积光束材质（金色晨曦光柱 / 丁达尔效应，AdditiveBlending） */
export function sunbeamMat(color = '#ffe2a6', opacity = 0.24): THREE.MeshBasicMaterial {
  const key = `sunbeam|${color}|${opacity}`;
  const existing = cache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return basic(color, { transparent: true, opacity });

  const tex = canvasTexture(128, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(255,244,205,0.95)');
    g.addColorStop(0.55, 'rgba(255,220,150,0.38)');
    g.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    // 左右边缘柔化羽化
    ctx.globalCompositeOperation = 'destination-in';
    const h = ctx.createLinearGradient(0, 0, 128, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.3, 'rgba(0,0,0,1)');
    h.addColorStop(0.7, 'rgba(0,0,0,1)');
    h.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = h;
    ctx.fillRect(0, 0, 128, 256);
  });

  const m = new THREE.MeshBasicMaterial({
    map: tex,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  cache.set(key, m);
  return m;
}

/** 油画风立体树冠 PBR 材质（数百片手绘点彩叶片 + 微凹凸 bumpMap，彻底告别低模多边形块感） */
export function foliageClusterMat(
  baseHex = '#2a5638',
  highlightHex = '#8ea646',
  seed = 1,
  emissiveHex?: string,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  const key = `foliage|${baseHex}|${highlightHex}|${seed}|${emissiveHex ?? ''}|${emissiveIntensity}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat(baseHex, { rough: 0.9 });

  let s = seed * 48271 + 17;
  const rnd = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };

  const shadowCol = new THREE.Color(baseHex).multiplyScalar(0.76);
  const shadowCss = `rgba(${Math.round(shadowCol.r * 255)},${Math.round(shadowCol.g * 255)},${Math.round(shadowCol.b * 255)},0.52)`;

  const makeMap = (isBump: boolean) => {
    const tex = canvasTexture(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = isBump ? '#686868' : baseHex;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 680; i++) {
          const x = rnd() * 256;
          const y = rnd() * 256;
          const rx = 2.6 + rnd() * 5.2;
          const ry = 1.6 + rnd() * 3.4;
          const ang = rnd() * Math.PI;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          if (isBump) {
            const v = Math.floor(115 + rnd() * 125);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
          } else {
            const p = rnd();
            ctx.fillStyle = p > 0.58 ? highlightHex : p > 0.24 ? baseHex : shadowCss;
            ctx.globalAlpha = 0.28 + rnd() * 0.34;
          }
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      },
      [2, 2],
    );
    if (isBump) tex.colorSpace = THREE.NoColorSpace;
    return tex;
  };

  const m = new THREE.MeshStandardMaterial({
    map: makeMap(false),
    bumpMap: makeMap(true),
    bumpScale: 0.032,
    roughness: 0.9,
    metalness: 0,
    emissive: emissiveHex ? new THREE.Color(emissiveHex) : new THREE.Color('#000000'),
    emissiveIntensity,
  });
  cache.set(key, m);
  return m;
}

/** 纽约第五大道复古百货圣诞橱窗 PBR 材质（深铜窗框分格 + 暖灯吊饰 + 室内陈列层次，取代纯色亮块） */
export function shopfrontWindowMat(): THREE.MeshStandardMaterial {
  const key = 'shopfront-fifth-ave';
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat('#ffcf86', { emissive: '#ff9d3b', emissiveIntensity: 1.2 });

  const drawShop = (isEmissive: boolean) =>
    canvasTexture(256, 256, (ctx) => {
      // 温暖深室内渐变背景
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, isEmissive ? '#ffb554' : '#7a4b25');
      g.addColorStop(0.45, isEmissive ? '#ffe2a6' : '#f2c77c');
      g.addColorStop(1, isEmissive ? '#8a4f1f' : '#3a2415');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);

      // 橱窗内顶部射灯与吊饰光斑
      for (let i = 0; i < 4; i++) {
        const cx = 36 + i * 62;
        const rg = ctx.createRadialGradient(cx, 38, 4, cx, 70, 56);
        rg.addColorStop(0, 'rgba(255,248,220,0.95)');
        rg.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(cx - 56, 0, 112, 130);
      }

      // 圣诞松枝拱饰与陈列剪影
      ctx.fillStyle = isEmissive ? '#181008' : '#263827';
      ctx.fillRect(0, 18, 256, 16);
      ctx.fillStyle = isEmissive ? '#24150c' : '#2d1c12';
      ctx.fillRect(38, 178, 52, 78);
      ctx.fillRect(156, 166, 62, 90);

      // 深铜色经典法式石膏/铁艺多格窗框
      ctx.fillStyle = isEmissive ? '#000000' : '#26201c';
      ctx.fillRect(0, 0, 256, 14);
      ctx.fillRect(0, 240, 256, 16);
      ctx.fillRect(0, 0, 12, 256);
      ctx.fillRect(244, 0, 12, 256);
      ctx.fillRect(123, 0, 10, 256);
      ctx.fillRect(0, 86, 256, 8);
    });

  const m = new THREE.MeshStandardMaterial({
    map: drawShop(false),
    emissiveMap: drawShop(true),
    emissive: new THREE.Color('#ffda99'),
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.15,
  });
  cache.set(key, m);
  return m;
}

/** 意大利天然云纹大理石 PBR 材质（用于轻奢壁炉、茶几与吧台台面） */
export function marbleMat(baseHex = '#ede7dc', veinHex = '#b5ab9e', repeat: [number, number] = [2, 2]): THREE.MeshStandardMaterial {
  const key = `marble|${baseHex}|${veinHex}|${repeat[0]}x${repeat[1]}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat(baseHex, { rough: 0.24, metal: 0.08 });

  const tex = canvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);
      // 柔和云雾色块
      for (let i = 0; i < 16; i++) {
        const cx = ((i * 73) % 256);
        const cy = ((i * 119) % 256);
        const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48 + (i % 4) * 18);
        rg.addColorStop(0, 'rgba(150,140,128,0.12)');
        rg.addColorStop(1, 'rgba(150,140,128,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, 256, 256);
      }
      // 细密自然石脉裂纹
      ctx.strokeStyle = veinHex;
      for (let v = 0; v < 9; v++) {
        ctx.globalAlpha = 0.2 + (v % 3) * 0.1;
        ctx.lineWidth = 0.8 + (v % 3) * 0.7;
        ctx.beginPath();
        let x = (v * 37) % 256;
        let y = 0;
        ctx.moveTo(x, y);
        for (let step = 0; step < 12; step++) {
          x += Math.sin(step * 0.9 + v * 1.7) * 22 + 9;
          y += 23;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    repeat,
  );

  const m = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.24,
    metalness: 0.06,
  });
  cache.set(key, m);
  return m;
}

export type ArtworkTheme =
  | 'starry_skyline'
  | 'impression_park'
  | 'alpine_sunrise'
  | 'winter_fifth'
  | 'botanical_gold'
  | 'sunset_harbor'
  | 'ink_mountains'
  | 'bamboo_ink'
  | 'ginkgo_palace';

/** 程序化高清油画 / 艺术壁画 PBR 材质（含画布亚麻肌理与印象派笔触，零外链 CDN） */
export function artworkPaintingMat(theme: ArtworkTheme): THREE.MeshStandardMaterial {
  const key = `artwork|${theme}`;
  const existing = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (existing) return existing;
  if (typeof document === 'undefined') return mat('#3a4a68', { rough: 0.55 });

  let s = theme.split('').reduce((acc, c) => acc + c.charCodeAt(0) * 31, 137);
  const rnd = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };

  const tex = canvasTexture(512, 384, (ctx) => {
    if (theme === 'starry_skyline') {
      const sky = ctx.createLinearGradient(0, 0, 0, 384);
      sky.addColorStop(0, '#0c1c42');
      sky.addColorStop(0.55, '#1f4578');
      sky.addColorStop(1, '#3d5a7a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 512, 384);
      // 梵高式星云漩涡笔触
      for (const [cx, cy, r] of [
        [140, 105, 64],
        [305, 86, 76],
        [435, 118, 48],
      ]) {
        for (let ring = 1; ring <= 5; ring++) {
          ctx.strokeStyle = ring % 2 === 0 ? 'rgba(255,222,125,0.58)' : 'rgba(130,185,245,0.45)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, (r * ring) / 5, 0.2 * ring, Math.PI * 1.55 + 0.2 * ring);
          ctx.stroke();
        }
      }
      // 满月金轮
      const moon = ctx.createRadialGradient(418, 78, 6, 418, 78, 44);
      moon.addColorStop(0, '#fff7cc');
      moon.addColorStop(0.45, '#ffd470');
      moon.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(418, 78, 44, 0, Math.PI * 2);
      ctx.fill();
      // 曼哈顿剪影 + 金色灯窗倒影
      ctx.fillStyle = '#0e172a';
      for (let i = 0; i < 16; i++) {
        const bw = 24 + rnd() * 24;
        const bh = 65 + rnd() * 115;
        const bx = i * 32 - 6;
        ctx.fillRect(bx, 292 - bh, bw, bh);
        ctx.fillStyle = '#ffd57a';
        for (let y = 298 - bh; y < 285; y += 10) {
          for (let x = bx + 4; x < bx + bw - 5; x += 8) {
            if (rnd() > 0.45) ctx.fillRect(x, y, 4, 5);
          }
        }
        ctx.fillStyle = '#0e172a';
      }
      // 河面倒影
      const water = ctx.createLinearGradient(0, 290, 0, 384);
      water.addColorStop(0, '#162d52');
      water.addColorStop(1, '#091429');
      ctx.fillStyle = water;
      ctx.fillRect(0, 292, 512, 92);
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,214,112,0.55)' : 'rgba(130,180,240,0.28)';
        ctx.fillRect(rnd() * 480, 296 + rnd() * 82, 16 + rnd() * 28, 3);
      }
    } else if (theme === 'impression_park') {
      const bg = ctx.createLinearGradient(0, 0, 0, 384);
      bg.addColorStop(0, '#c8dceb');
      bg.addColorStop(0.45, '#f2d9b4');
      bg.addColorStop(0.62, '#5a7852');
      bg.addColorStop(1, '#2b4744');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 384);
      // 莫奈印象派秋林点彩
      const palette = ['#c95b36', '#e08b3e', '#ebb952', '#4c7542', '#2d5738', '#f5d487'];
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(rnd() * 512, 85 + rnd() * 175, 10 + rnd() * 18, 6 + rnd() * 10, rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 石拱小桥与湖面睡莲反光
      ctx.strokeStyle = '#6e5c4d';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(256, 305, 92, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,222,155,0.65)' : 'rgba(145,195,180,0.4)';
        ctx.fillRect(rnd() * 480, 268 + rnd() * 110, 18 + rnd() * 34, 4);
      }
    } else if (theme === 'alpine_sunrise') {
      const sky = ctx.createLinearGradient(0, 0, 0, 384);
      sky.addColorStop(0, '#3e5e85');
      sky.addColorStop(0.42, '#c89b88');
      sky.addColorStop(0.66, '#ffe0a8');
      sky.addColorStop(1, '#dce7f2');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 512, 384);
      // 金色朝阳
      const sun = ctx.createRadialGradient(365, 155, 8, 365, 155, 115);
      sun.addColorStop(0, '#fff8db');
      sun.addColorStop(0.4, 'rgba(255,212,128,0.72)');
      sun.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, 512, 384);
      // 远近两层雪峰
      const drawPeak = (pts: [number, number][], fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(0, 384);
        pts.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.lineTo(512, 384);
        ctx.closePath();
        ctx.fill();
      };
      drawPeak(
        [
          [0, 235],
          [110, 118],
          [215, 205],
          [320, 96],
          [420, 188],
          [512, 145],
        ],
        '#6a7f99',
      );
      // 朝阳面金色积雪
      ctx.fillStyle = '#fff1d4';
      ctx.beginPath();
      ctx.moveTo(110, 118);
      ctx.lineTo(155, 175);
      ctx.lineTo(122, 165);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(320, 96);
      ctx.lineTo(382, 168);
      ctx.lineTo(335, 158);
      ctx.closePath();
      ctx.fill();
      // 前景松林与雪谷
      drawPeak(
        [
          [0, 285],
          [180, 260],
          [340, 278],
          [512, 255],
        ],
        '#e8eff7',
      );
      ctx.fillStyle = '#243d3b';
      for (let i = 0; i < 24; i++) {
        const tx = i * 24 + (i % 3) * 5;
        const th = 42 + rnd() * 52;
        ctx.beginPath();
        ctx.moveTo(tx, 345 - th);
        ctx.lineTo(tx - 16, 355);
        ctx.lineTo(tx + 16, 355);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'winter_fifth') {
      const bg = ctx.createLinearGradient(0, 0, 0, 384);
      bg.addColorStop(0, '#1e304a');
      bg.addColorStop(0.55, '#465d78');
      bg.addColorStop(1, '#253142');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 384);
      // 两侧透视建筑与暖灯橱窗
      ctx.fillStyle = '#333b4a';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(185, 115);
      ctx.lineTo(185, 290);
      ctx.lineTo(0, 360);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(512, 0);
      ctx.lineTo(327, 115);
      ctx.lineTo(327, 290);
      ctx.lineTo(512, 360);
      ctx.fill();
      // 远景尖塔
      ctx.fillStyle = '#6f7e94';
      ctx.fillRect(236, 95, 40, 175);
      ctx.fillStyle = '#ffdf8c';
      ctx.fillRect(247, 72, 18, 25);
      ctx.fillRect(254, 42, 4, 30);
      // 暖黄街灯与圣诞树红绿点彩
      ctx.fillStyle = '#245235';
      ctx.beginPath();
      ctx.moveTo(222, 165);
      ctx.lineTo(182, 295);
      ctx.lineTo(262, 295);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#e04848' : '#ffe08a';
        ctx.beginPath();
        ctx.arc(195 + rnd() * 54, 185 + rnd() * 105, 3 + rnd() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // 漫天飞雪笔触
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      for (let i = 0; i < 120; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * 512, rnd() * 384, 1.5 + rnd() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'botanical_gold') {
      // 古典深祖母绿底金色植物标本画
      ctx.fillStyle = '#18332c';
      ctx.fillRect(0, 0, 512, 384);
      ctx.strokeStyle = 'rgba(222,190,122,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(22, 22, 468, 340);
      ctx.strokeRect(30, 30, 452, 324);
      // 中央金色橄榄/银杏枝条
      ctx.strokeStyle = '#e0be78';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(256, 336);
      ctx.quadraticCurveTo(240, 210, 266, 66);
      ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const y = 305 - t * 215;
        const side = i % 2 === 0 ? -1 : 1;
        ctx.save();
        ctx.translate(254 + Math.sin(t * 3) * 8, y);
        ctx.rotate(side * (0.55 + t * 0.25));
        ctx.fillStyle = i % 3 === 0 ? '#ebd094' : '#c9a35b';
        ctx.beginPath();
        ctx.ellipse(side * 36, 0, 34, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (theme === 'ink_mountains') {
      // 千里江山青绿山水画（绢本米黄 + 烟岚青绿叠嶂 + 朱红印章）
      const bg = ctx.createLinearGradient(0, 0, 0, 384);
      bg.addColorStop(0, '#e8dec5');
      bg.addColorStop(0.55, '#dfd2b3');
      bg.addColorStop(1, '#cfc09e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 384);
      const drawRange = (baseY: number, amp: number, freq: number, phase: number, col: string) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, 384);
        for (let x = 0; x <= 512; x += 8) {
          const y = baseY - Math.abs(Math.sin(x * freq + phase)) * amp - Math.sin(x * freq * 2.1) * (amp * 0.25);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(512, 384);
        ctx.closePath();
        ctx.fill();
      };
      drawRange(215, 115, 0.011, 0.4, 'rgba(65,112,118,0.52)');
      drawRange(258, 105, 0.014, 1.8, '#2d6864');
      drawRange(312, 85, 0.017, 3.1, '#1d4c49');
      // 烟云留白带
      const mist = ctx.createLinearGradient(0, 175, 0, 260);
      mist.addColorStop(0, 'rgba(235,225,200,0)');
      mist.addColorStop(0.5, 'rgba(238,229,204,0.68)');
      mist.addColorStop(1, 'rgba(235,225,200,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 175, 512, 85);
      // 落款朱红印章
      ctx.fillStyle = '#a82c26';
      ctx.fillRect(452, 42, 20, 20);
      ctx.fillRect(454, 70, 16, 16);
    } else if (theme === 'bamboo_ink') {
      // 江南水墨翠竹图（宣纸底 + 墨竹节 + 飞白竹叶 + 朱印）
      ctx.fillStyle = '#efe7d6';
      ctx.fillRect(0, 0, 512, 384);
      for (const [bx, lean, col, w] of [
        [165, 18, '#24302c', 8],
        [245, -14, '#182420', 10],
        [325, 22, '#3d4f48', 6],
      ] as [number, number, string, number][]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(bx, 384);
        ctx.quadraticCurveTo(bx + lean, 190, bx + lean * 1.4, 32);
        ctx.stroke();
        // 竹节与水墨竹叶
        for (let j = 0; j < 6; j++) {
          const ty = 340 - j * 52;
          const tx = bx + lean * (j / 6);
          ctx.fillStyle = col;
          for (let l = 0; l < 4; l++) {
            ctx.save();
            ctx.translate(tx + (l - 1.5) * 14, ty - l * 6);
            ctx.rotate((l % 2 === 0 ? -0.55 : 0.65) + rnd() * 0.25);
            ctx.beginPath();
            ctx.ellipse(0, 0, 26, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      ctx.fillStyle = '#b02e28';
      ctx.fillRect(52, 48, 22, 22);
    } else if (theme === 'ginkgo_palace') {
      // 故宫红墙金秋银杏画（宫墙朱红 + 金色琉璃瓦 + 满树金黄银杏）
      const bg = ctx.createLinearGradient(0, 0, 0, 384);
      bg.addColorStop(0, '#5a82b0');
      bg.addColorStop(0.55, '#d9b584');
      bg.addColorStop(1, '#8c2824');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 384);
      // 宫墙与琉璃瓦檐
      ctx.fillStyle = '#992a24';
      ctx.fillRect(0, 210, 512, 174);
      ctx.fillStyle = '#e6b23e';
      ctx.beginPath();
      ctx.moveTo(0, 212);
      ctx.lineTo(512, 212);
      ctx.lineTo(488, 176);
      ctx.lineTo(24, 176);
      ctx.closePath();
      ctx.fill();
      // 满树灿烂金黄银杏叶点彩
      const ginkgoCols = ['#f7c948', '#f2a922', '#ffdf6b', '#d98a1c'];
      for (let i = 0; i < 340; i++) {
        ctx.fillStyle = ginkgoCols[Math.floor(rnd() * ginkgoCols.length)];
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.ellipse(60 + rnd() * 390, 36 + rnd() * 195, 8 + rnd() * 12, 5 + rnd() * 8, rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#b02e28';
      ctx.fillRect(454, 326, 20, 20);
    } else {
      // sunset_harbor
      const sky = ctx.createLinearGradient(0, 0, 0, 384);
      sky.addColorStop(0, '#1c3259');
      sky.addColorStop(0.45, '#c46b5c');
      sky.addColorStop(0.68, '#f5b873');
      sky.addColorStop(1, '#224468');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 512, 384);
      ctx.fillStyle = '#fff0c2';
      ctx.beginPath();
      ctx.arc(170, 205, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#243547';
      ctx.fillRect(345, 195, 167, 65);
      ctx.fillStyle = '#f2eadc';
      ctx.fillRect(396, 118, 22, 84);
      ctx.fillStyle = '#c84b31';
      ctx.fillRect(396, 136, 22, 18);
      ctx.fillRect(396, 168, 22, 18);
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,212,135,0.55)' : 'rgba(255,140,105,0.35)';
        ctx.fillRect(rnd() * 480, 260 + rnd() * 116, 22 + rnd() * 34, 4);
      }
    }

    // 亚麻画布细微十字笔触肌理
    ctx.fillStyle = 'rgba(255,250,240,0.04)';
    for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 1);
    for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 1, 384);
  });

  const m = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.52,
    metalness: 0.04,
  });
  cache.set(key, m);
  return m;
}

/** 心形与星形几何（互动粒子） */
let heartGeo: THREE.ExtrudeGeometry | null = null;
export function getHeartGeometry() {
  if (heartGeo) return heartGeo;
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.1, -0.35, -0.6, -0.15, -0.6, 0.2);
  s.bezierCurveTo(-0.6, 0.5, -0.25, 0.65, 0, 0.35);
  s.bezierCurveTo(0.25, 0.65, 0.6, 0.5, 0.6, 0.2);
  s.bezierCurveTo(0.6, -0.15, 0.1, -0.35, 0, -0.5);
  heartGeo = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  heartGeo.center();
  return heartGeo;
}

let starGeo: THREE.ExtrudeGeometry | null = null;
export function getStarGeometry() {
  if (starGeo) return starGeo;
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.6 : 0.26;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  starGeo = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 });
  starGeo.center();
  return starGeo;
}
