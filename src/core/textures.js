import * as THREE from 'three';

function hash3(x, y, z) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function noise3(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = fade(x - xi);
  const yf = fade(y - yi);
  const zf = fade(z - zi);

  const n000 = hash3(xi, yi, zi);
  const n100 = hash3(xi + 1, yi, zi);
  const n010 = hash3(xi, yi + 1, zi);
  const n110 = hash3(xi + 1, yi + 1, zi);
  const n001 = hash3(xi, yi, zi + 1);
  const n101 = hash3(xi + 1, yi, zi + 1);
  const n011 = hash3(xi, yi + 1, zi + 1);
  const n111 = hash3(xi + 1, yi + 1, zi + 1);

  const x00 = lerp(n000, n100, xf);
  const x10 = lerp(n010, n110, xf);
  const x01 = lerp(n001, n101, xf);
  const x11 = lerp(n011, n111, xf);
  return lerp(lerp(x00, x10, yf), lerp(x01, x11, yf), zf);
}

function fbm3(x, y, z, octaves = 5) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * freq, y * freq, z * freq);
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum / norm;
}

function ridged3(x, y, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise3(x * freq, y * freq, z * freq) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    freq *= 2.12;
    amp *= 0.5;
  }
  return sum / norm;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * 创建高分辨率无缝球面程序化《流浪地球》冰封地球贴图集：
 * - 平滑海岸线抗锯齿混合（消除硬阈值阶梯）
 * - 精细冰川大陆、冻海裂隙、气旋云带
 * - 克制的针尖级夜侧城市暖光与蓝色行星发动机微光
 */
export function createEarthTextures(width = 2048, height = 1024) {
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const cloudCanvas = document.createElement('canvas');
  const nightCanvas = document.createElement('canvas');

  for (const c of [colorCanvas, bumpCanvas, roughCanvas, cloudCanvas, nightCanvas]) {
    c.width = width;
    c.height = height;
  }

  const colorCtx = colorCanvas.getContext('2d');
  const bumpCtx = bumpCanvas.getContext('2d');
  const roughCtx = roughCanvas.getContext('2d');
  const cloudCtx = cloudCanvas.getContext('2d');
  const nightCtx = nightCanvas.getContext('2d');

  const colorImg = colorCtx.createImageData(width, height);
  const bumpImg = bumpCtx.createImageData(width, height);
  const roughImg = roughCtx.createImageData(width, height);
  const cloudImg = cloudCtx.createImageData(width, height);
  const nightImg = nightCtx.createImageData(width, height);

  const cd = colorImg.data;
  const bd = bumpImg.data;
  const rd = roughImg.data;
  const cld = cloudImg.data;
  const nd = nightImg.data;

  // 精细针尖级行星发动机光点（不再是巨大模糊光斑）
  const engineSpots = [];
  for (let i = 0; i < 64; i++) {
    const lon = hash3(i, 17, 3) * Math.PI * 2;
    const lat = (hash3(i, 53, 9) - 0.30) * 1.1;
    engineSpots.push({
      x: Math.cos(lat) * Math.cos(lon),
      y: Math.sin(lat),
      z: Math.cos(lat) * Math.sin(lon),
      size: 0.0045 + hash3(i, 91, 13) * 0.0055,
      intensity: 0.85 + hash3(i, 29, 7) * 0.5,
    });
  }

  for (let py = 0; py < height; py++) {
    const v = (py + 0.5) / height;
    const lat = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const absLat = Math.abs(sinLat);

    for (let px = 0; px < width; px++) {
      const u = (px + 0.5) / width;
      const lon = u * Math.PI * 2;

      const sx = cosLat * Math.cos(lon);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lon);

      const warp = fbm3(sx * 2.1 + 5.1, sy * 2.1 - 3.4, sz * 2.1 + 1.7, 3);
      const cont = fbm3(
        sx * 2.6 + warp * 0.9,
        sy * 2.6 - warp * 0.7,
        sz * 2.6 + warp * 0.8,
        5
      );
      const detail = fbm3(sx * 14.0 - 2.3, sy * 14.0 + 4.1, sz * 14.0, 3);
      const ridge = ridged3(sx * 9.0 + 1.2, sy * 9.0 - 2.4, sz * 9.0 + 3.1, 4);

      const elevation = cont + (detail - 0.5) * 0.14 + (ridge - 0.45) * 0.075;
      // 平滑海岸线过渡，彻底消除二值像素阶梯锯齿
      const landBlend = smoothstep(0.492, 0.548, elevation);
      const iceMask = smoothstep(0.44, 0.80, absLat + (detail - 0.5) * 0.16 + (cont - 0.5) * 0.10);
      const seaIce = smoothstep(0.52, 0.78, noise3(sx * 10.0, sy * 10.0, sz * 10.0) * 0.52 + absLat * 0.55);

      // 海洋色
      const depth = smoothstep(0.28, 0.53, elevation);
      let seaR = lerp(8, 22, depth);
      let seaG = lerp(28, 76, depth);
      let seaB = lerp(64, 138, depth);
      const crack = smoothstep(0.72, 0.92, ridged3(sx * 16, sy * 16, sz * 16, 3));
      const freeze = clamp01(seaIce * 0.72 + iceMask * 0.84);
      seaR = lerp(seaR, 178 + crack * 38, freeze * 0.78);
      seaG = lerp(seaG, 212 + crack * 30, freeze * 0.78);
      seaB = lerp(seaB, 236 + crack * 18, freeze * 0.78);
      const seaBump = 0.18 + freeze * 0.12 + crack * 0.06;
      const seaRough = lerp(0.26, 0.56, freeze);

      // 大陆色（灰蓝山脊 + 霜雪冰原）
      const h = clamp01((elevation - 0.49) / 0.36);
      const snow = clamp01(smoothstep(0.20, 0.62, h + iceMask * 0.52 + (detail - 0.5) * 0.24));
      const rockR = lerp(46, 82, ridge);
      const rockG = lerp(58, 96, ridge);
      const rockB = lerp(74, 114, ridge);
      const frostR = lerp(192, 228, h);
      const frostG = lerp(216, 242, h);
      const frostB = lerp(234, 250, h);
      const landR = lerp(rockR, frostR, snow * 0.85);
      const landG = lerp(rockG, frostG, snow * 0.85);
      const landB = lerp(rockB, frostB, snow * 0.85);
      const landBump = 0.42 + h * 0.36 + ridge * 0.14;
      const landRough = lerp(0.84, 0.64, snow);

      let r = lerp(seaR, landR, landBlend);
      let g = lerp(seaG, landG, landBlend);
      let b = lerp(seaB, landB, landBlend);
      const bump = lerp(seaBump, landBump, landBlend);
      const rough = lerp(seaRough, landRough, landBlend);

      // 极地冰盖叠加
      r = lerp(r, 228, iceMask * 0.44);
      g = lerp(g, 242, iceMask * 0.44);
      b = lerp(b, 252, iceMask * 0.44);

      const idx = (py * width + px) * 4;
      cd[idx] = Math.round(clamp01(r / 255) * 255);
      cd[idx + 1] = Math.round(clamp01(g / 255) * 255);
      cd[idx + 2] = Math.round(clamp01(b / 255) * 255);
      cd[idx + 3] = 255;

      const bv = Math.round(clamp01(bump) * 255);
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;

      const rv = Math.round(clamp01(rough) * 255);
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;

      // 细腻拉丝气旋冰风云层
      const sw = fbm3(sx * 3.0 + 8.3, sy * 3.0 + 1.2, sz * 3.0 - 4.5, 3);
      const cl = fbm3(
        sx * 4.6 + sw * 1.65,
        sy * 6.8 - sw * 0.55,
        sz * 4.6 + sw * 1.35,
        5
      );
      const clAlpha = smoothstep(0.47, 0.77, cl);
      const clTone = Math.round(lerp(208, 250, smoothstep(0.46, 0.84, cl)));
      cld[idx] = clTone;
      cld[idx + 1] = Math.min(255, clTone + 4);
      cld[idx + 2] = 255;
      cld[idx + 3] = Math.round(clAlpha * 228);

      // 夜侧精细城市光点与针尖行星发动机
      let nr = 0, ng = 0, nb = 0;
      if (landBlend > 0.35 && absLat < 0.84) {
        const cityMask = smoothstep(0.60, 0.82, fbm3(sx * 10.5 + 3.0, sy * 10.5, sz * 10.5 - 2.0, 3));
        const specks = smoothstep(0.79, 0.96, noise3(sx * 72, sy * 72, sz * 72));
        const glow = cityMask * specks * landBlend * 0.82;
        nr += glow * 255;
        ng += glow * 202;
        nb += glow * 124;
      }

      for (let i = 0; i < engineSpots.length; i++) {
        const e = engineSpots[i];
        const dx = sx - e.x;
        const dy = sy - e.y;
        const dz = sz - e.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const rSq = e.size * e.size;
        if (distSq < rSq) {
          const k = Math.pow(1 - distSq / rSq, 3.0) * e.intensity;
          nr += k * 140;
          ng += k * 220;
          nb += k * 255;
        }
      }

      nd[idx] = Math.min(255, Math.round(nr));
      nd[idx + 1] = Math.min(255, Math.round(ng));
      nd[idx + 2] = Math.min(255, Math.round(nb));
      nd[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  cloudCtx.putImageData(cloudImg, 0, 0);
  nightCtx.putImageData(nightImg, 0, 0);

  const setup = (canvas, isSRGB) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    albedo: setup(colorCanvas, true),
    bump: setup(bumpCanvas, false),
    roughness: setup(roughCanvas, false),
    clouds: setup(cloudCanvas, true),
    nightLights: setup(nightCanvas, true),
  };
}

/**
 * 航天器钛合金装甲板与接缝、铆钉、微氧化磨损纹理
 */
export function createHullPanelTextures(size = 512) {
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  aCtx.fillStyle = '#aeb6c2';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#7c7c7c';
  rCtx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const seed = hash3(x, y, 7);
      const tone = 152 + Math.floor(seed * 36);
      const rough = 94 + Math.floor(hash3(x, y, 19) * 80);

      aCtx.fillStyle = `rgb(${tone}, ${tone + 5}, ${tone + 12})`;
      aCtx.fillRect(x * cw + 2, y * rh + 2, cw - 4, rh - 4);

      for (let s = 0; s < 10; s++) {
        const sy = y * rh + 4 + hash3(x * 13 + s, y, 31) * (rh - 8);
        aCtx.fillStyle = seed > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
        aCtx.fillRect(x * cw + 3, sy, cw - 6, 1);
      }

      aCtx.strokeStyle = 'rgba(22, 28, 38, 0.72)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(x * cw + 1, y * rh + 1, cw - 2, rh - 2);

      bCtx.strokeStyle = '#242424';
      bCtx.lineWidth = 2.5;
      bCtx.strokeRect(x * cw + 1, y * rh + 1, cw - 2, rh - 2);

      rCtx.fillStyle = `rgb(${rough}, ${rough}, ${rough})`;
      rCtx.fillRect(x * cw + 2, y * rh + 2, cw - 4, rh - 4);

      aCtx.fillStyle = 'rgba(38, 46, 58, 0.52)';
      bCtx.fillStyle = '#c8c8c8';
      const pads = [
        [x * cw + 6, y * rh + 6],
        [(x + 1) * cw - 6, y * rh + 6],
        [x * cw + 6, (y + 1) * rh - 6],
        [(x + 1) * cw - 6, (y + 1) * rh - 6],
      ];
      for (const [rx, ry] of pads) {
        aCtx.fillRect(rx - 1, ry - 1, 2, 2);
        bCtx.fillRect(rx - 1, ry - 1, 2, 2);
      }

      if (hash3(x, y, 47) > 0.58) {
        const gx = x * cw + cw * (0.2 + hash3(x, y, 61) * 0.6);
        const gy = y * rh + rh * (0.2 + hash3(x, y, 73) * 0.6);
        const grad = aCtx.createRadialGradient(gx, gy, 2, gx, gy, cw * 0.45);
        grad.addColorStop(0, 'rgba(38, 42, 48, 0.20)');
        grad.addColorStop(1, 'rgba(38, 42, 48, 0)');
        aCtx.fillStyle = grad;
        aCtx.fillRect(x * cw, y * rh, cw, rh);

        rCtx.fillStyle = 'rgba(205,205,205,0.32)';
        rCtx.beginPath();
        rCtx.arc(gx, gy, cw * 0.28, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  const makeTex = (canvas, isSRGB) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.anisotropy = 8;
    t.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };

  return {
    map: makeTex(albedoCanvas, true),
    bumpMap: makeTex(bumpCanvas, false),
    roughnessMap: makeTex(roughCanvas, false),
  };
}

/**
 * 居住舱与指挥舱自发光舷窗纹理
 */
export function createViewportEmissiveTexture(width = 512, height = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const cols = 32;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (hash3(c, r, 101) > 0.34) {
        const isWarm = hash3(c, r, 211) > 0.26;
        ctx.fillStyle = isWarm ? '#ffdba0' : '#a8e8ff';
        const px = c * (width / cols) + 3;
        const py = r * (height / rows) + 8;
        ctx.fillRect(px, py, (width / cols) - 7, 10);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture(innerColor = '#ffffff', midColor = '#b8e0ff', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.18, midColor);
  grad.addColorStop(0.45, 'rgba(110, 175, 255, 0.22)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAnamorphicFlareTexture(width = 512, height = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const gX = ctx.createLinearGradient(0, 0, width, 0);
  gX.addColorStop(0.0, 'rgba(0,0,0,0)');
  gX.addColorStop(0.32, 'rgba(110,175,255,0.22)');
  gX.addColorStop(0.47, 'rgba(225,242,255,0.75)');
  gX.addColorStop(0.5, 'rgba(255,252,240,1.0)');
  gX.addColorStop(0.53, 'rgba(225,242,255,0.75)');
  gX.addColorStop(0.68, 'rgba(110,175,255,0.22)');
  gX.addColorStop(1.0, 'rgba(0,0,0,0)');

  ctx.fillStyle = gX;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'destination-in';
  const gY = ctx.createLinearGradient(0, 0, 0, height);
  gY.addColorStop(0.0, 'rgba(0,0,0,0)');
  gY.addColorStop(0.42, 'rgba(255,255,255,0.45)');
  gY.addColorStop(0.5, 'rgba(255,255,255,1.0)');
  gY.addColorStop(0.58, 'rgba(255,255,255,0.45)');
  gY.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = gY;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
