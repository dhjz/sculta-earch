import * as THREE from 'three';
import { createGlowSpriteTexture } from '../core/textures.js';

/**
 * 空间站航空/深空航行警示闪烁灯组
 * 挂载在旋转巨环外缘与固定主轴尾翼尖端，提供真实的比例感与生命呼吸节奏。
 */
export function createNavLights(wheelParent, spineParent) {
  const redTex = createGlowSpriteTexture('rgba(255,210,200,1)', 'rgba(255,48,36,0.9)', 64);
  const whiteTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(190,230,255,0.85)', 64);
  const cyanTex = createGlowSpriteTexture('rgba(215,252,255,1)', 'rgba(56,195,255,0.9)', 64);

  const strobes = [];

  function addBeacon(parent, pos, type, scale, phase, speed) {
    const tex = type === 'red' ? redTex : type === 'cyan' ? cyanTex : whiteTex;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.set(scale, scale, 1);
    parent.add(sprite);
    strobes.push({ sprite, mat, baseScale: scale, phase, speed, type });
  }

  // 巨环外缘 12 处航行灯（Three.js 局部坐标：巨环在 XZ 平面）
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const r = 26.25;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const type = i % 3 === 0 ? 'white' : i % 2 === 0 ? 'red' : 'cyan';
    addBeacon(wheelParent, new THREE.Vector3(x, 1.55, z), type, type === 'white' ? 1.5 : 1.15, i * 0.65, 2.2);
    addBeacon(wheelParent, new THREE.Vector3(x, -1.55, z), type, type === 'white' ? 1.5 : 1.15, i * 0.65 + 1.1, 2.2);
  }

  // 中环 6 处青色状态锚灯
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.25;
    const r = 12.8;
    addBeacon(
      wheelParent,
      new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r),
      'cyan',
      0.95,
      i * 0.9,
      1.6
    );
  }

  // 尾部 6 片主稳定翼尖端红色警示灯（Three.js 局部坐标：主轴沿 Y 轴）
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const r = 9.95;
    addBeacon(
      spineParent,
      new THREE.Vector3(Math.cos(ang) * r, -27.4, Math.sin(ang) * r),
      'red',
      1.35,
      i * 0.35,
      2.6
    );
  }

  // 舰首顶部白色对接引导灯
  addBeacon(spineParent, new THREE.Vector3(0, 12.6, 0), 'white', 1.8, 0, 1.8);
  addBeacon(spineParent, new THREE.Vector3(0, 10.2, 0), 'cyan', 1.15, 0.8, 1.4);

  function update(elapsed) {
    for (let i = 0; i < strobes.length; i++) {
      const s = strobes[i];
      const wave = Math.sin(elapsed * s.speed + s.phase);
      let k;
      if (s.type === 'white') {
        k = wave > 0.72 ? 1.25 : 0.22;
      } else if (s.type === 'red') {
        k = wave > 0.15 ? 0.95 : 0.25;
      } else {
        k = 0.55 + 0.4 * (0.5 + 0.5 * wave);
      }
      s.mat.opacity = Math.min(1, k);
      const sc = s.baseScale * (0.75 + 0.35 * k);
      s.sprite.scale.set(sc, sc, 1);
    }
  }

  return { update };
}
