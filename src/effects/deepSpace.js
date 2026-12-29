import * as THREE from 'three';
import { createAnamorphicFlareTexture, createGlowSpriteTexture } from '../core/textures.js';

function createStarLayer(count, minRadius, maxRadius, size, opacity, seedOffset = 0) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const rand = (n) => {
    const x = Math.sin(n * 12.9898 + seedOffset * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let i = 0; i < count; i++) {
    const u = rand(i * 3 + 1);
    const v = rand(i * 3 + 2);
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = minRadius + (maxRadius - minRadius) * rand(i * 3 + 3);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    // 真实恒星色温分布（冷蓝白 / 纯白 / 微暖黄）
    const temp = rand(i * 7 + 5);
    const bright = 0.55 + rand(i * 11 + 9) * 0.45;
    let cr = 1, cg = 1, cb = 1;
    if (temp < 0.28) {
      cr = 0.72; cg = 0.86; cb = 1.0;
    } else if (temp > 0.78) {
      cr = 1.0; cg = 0.89; cb = 0.74;
    } else {
      cr = 0.94; cg = 0.96; cb = 1.0;
    }
    colors[i * 3] = cr * bright;
    colors[i * 3 + 1] = cg * bright;
    colors[i * 3 + 2] = cb * bright;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const tex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(200,225,255,0.72)', 64);
  const mat = new THREE.PointsMaterial({
    size,
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  return new THREE.Points(geo, mat);
}

/**
 * 深空背景系统：多层星野 + 微弱宇宙星云穹顶 + 太阳与电影感拉丝眩光
 */
export function createDeepSpace(sunPosition) {
  const group = new THREE.Group();
  group.name = 'environment_deep_space';

  // 1. 远近多层星空
  const farStars = createStarLayer(4600, 950, 1800, 4.2, 0.82, 1);
  const midStars = createStarLayer(1800, 620, 1100, 5.4, 0.92, 2);
  const heroStars = createStarLayer(220, 500, 980, 10.5, 0.95, 3);
  group.add(farStars, midStars, heroStars);

  // 2. 极淡深空银河星云穹顶（GLSL FBM，克制不花哨，保持硬科幻冷寂质感）
  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.06;
          a *= 0.5;
        }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float band = exp(-pow(d.y * 2.5 + d.x * 0.65 - 0.1, 2.0) * 3.4);
        float n1 = fbm(d * 3.8 + vec3(1.2, -0.7, 2.4));
        float n2 = fbm(d * 7.2 - vec3(2.1, 1.3, -0.8));
        float cloud = smoothstep(0.38, 0.85, n1 * 0.72 + n2 * 0.35) * band;
        vec3 c1 = vec3(0.025, 0.055, 0.115);
        vec3 c2 = vec3(0.06, 0.11, 0.21);
        vec3 bg = vec3(0.004, 0.008, 0.02);
        vec3 col = bg + mix(c1, c2, n2) * cloud * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const nebulaDome = new THREE.Mesh(new THREE.SphereGeometry(2200, 48, 32), nebulaMat);
  group.add(nebulaDome);

  // 3. 太阳核心与多层科幻眩光
  const sunGroup = new THREE.Group();
  sunGroup.name = 'environment_sun';
  sunGroup.position.copy(sunPosition);

  const coreTex = createGlowSpriteTexture('rgba(255,253,245,1)', 'rgba(255,222,175,0.92)', 256);
  const haloTex = createGlowSpriteTexture('rgba(255,245,225,0.95)', 'rgba(130,192,255,0.42)', 256);
  const streakTex = createAnamorphicFlareTexture(512, 64);

  const coreSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: coreTex,
      color: 0xfff8ea,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  coreSprite.scale.set(66, 66, 1);

  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xc2e2ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.scale.set(220, 220, 1);

  const streakSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: streakTex,
      color: 0xd9eeff,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  streakSprite.scale.set(340, 22, 1);

  sunGroup.add(haloSprite, streakSprite, coreSprite);
  group.add(sunGroup);

  function update(dt, elapsed) {
    farStars.rotation.y += dt * 0.0012;
    midStars.rotation.y += dt * 0.0018;
    const pulse = 0.96 + 0.04 * Math.sin(elapsed * 0.9);
    streakSprite.material.opacity = 0.78 * pulse;
  }

  return { group, sunGroup, update };
}
