import * as THREE from 'three';

/**
 * 聚变/离子推进器动态等离子尾焰（沿 Three.js 局部 -Y 方向喷射）
 * 包含外层蓝紫散射羽流 + 内层高能亮白马赫环核心 + 喷口脉冲光斑
 */
export function createEnginePlume(length = 28, nozzleRadius = 1.95) {
  const group = new THREE.Group();
  group.name = 'effect_fusion_plume';

  const makePlumeShader = (colorInner, colorOuter, speed, intensity) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorInner: { value: new THREE.Color(colorInner) },
        uColorOuter: { value: new THREE.Color(colorOuter) },
        uSpeed: { value: speed },
        uIntensity: { value: intensity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        uniform float uSpeed;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;

        void main() {
          // vUv.y = 1.0 在喷口端，0.0 在尾焰末端
          float along = vUv.y;
          float fadeTail = pow(along, 1.55);
          float fadeRoot = smoothstep(1.0, 0.92, along);
          float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.15);

          // 马赫环与流动等离子湍流
          float mach = 0.72 + 0.28 * sin(along * 26.0 - uTime * uSpeed * 9.0);
          float streak = 0.8 + 0.2 * sin(vUv.x * 37.699 + along * 14.0 - uTime * uSpeed * 5.0);
          float flicker = 0.92 + 0.08 * sin(uTime * 19.0 + along * 8.0);

          vec3 col = mix(uColorOuter, uColorInner, smoothstep(0.18, 0.88, along * fresnel));
          float alpha = fadeTail * fadeRoot * fresnel * mach * streak * flicker * uIntensity;
          gl_FragColor = vec4(col * alpha * 1.9, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

  // 外层蓝紫宽羽流
  const outerGeo = new THREE.CylinderGeometry(nozzleRadius * 0.92, 0.12, length, 32, 24, true);
  outerGeo.translate(0, -length * 0.5, 0);
  const outerMat = makePlumeShader(0x96e8ff, 0x3b6dff, 1.6, 0.72);
  const outerCone = new THREE.Mesh(outerGeo, outerMat);

  // 中层电青加速芯
  const midGeo = new THREE.CylinderGeometry(nozzleRadius * 0.62, 0.05, length * 0.74, 28, 16, true);
  midGeo.translate(0, -length * 0.37, 0);
  const midMat = makePlumeShader(0xd8f8ff, 0x4bc5ff, 2.3, 0.95);
  const midCone = new THREE.Mesh(midGeo, midMat);

  // 内层白热核心
  const coreGeo = new THREE.CylinderGeometry(nozzleRadius * 0.36, 0.02, length * 0.4, 20, 8, true);
  coreGeo.translate(0, -length * 0.2, 0);
  const coreMat = makePlumeShader(0xffffff, 0x9ce8ff, 3.0, 1.25);
  const coreCone = new THREE.Mesh(coreGeo, coreMat);

  // 喷口发光圆盘
  const throatGeo = new THREE.CircleGeometry(nozzleRadius * 0.78, 32);
  throatGeo.rotateX(Math.PI / 2);
  const throatMat = new THREE.MeshBasicMaterial({
    color: 0xbff2ff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const throatDisc = new THREE.Mesh(throatGeo, throatMat);

  group.add(outerCone, midCone, coreCone, throatDisc);

  function update(elapsed, thrusterLight) {
    outerMat.uniforms.uTime.value = elapsed;
    midMat.uniforms.uTime.value = elapsed;
    coreMat.uniforms.uTime.value = elapsed;
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 14.0) + 0.04 * Math.sin(elapsed * 29.0);
    outerCone.scale.set(pulse, 0.95 + 0.07 * pulse, pulse);
    midCone.scale.set(1, 0.96 + 0.06 * Math.sin(elapsed * 18.0), 1);
    if (thrusterLight) {
      thrusterLight.intensity = 66 * pulse;
    }
  }

  return { group, update };
}
