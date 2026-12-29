import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createRendererPipeline(container, scene, camera) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false,
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x010308, 1);

  container.appendChild(renderer.domElement);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // 柔和电影感辉光（克制阈值，避免金属高光过曝泛白，突出太阳/尾焰/航行灯/大气）
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.34,
    0.46,
    0.92
  );
  composer.addPass(bloomPass);

  // 轻柔景深（默认开启但非常克制，保证空间站主体与真实地球轮廓锐利；可按 D 键切换）
  const bokehPass = new BokehPass(scene, camera, {
    focus: 78.0,
    aperture: 0.000004,
    maxblur: 0.0014,
  });
  bokehPass.enabled = true;
  composer.addPass(bokehPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  function setSize(w, h) {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    renderer.setSize(safeW, safeH);
    composer.setSize(safeW, safeH);
    bloomPass.resolution.set(safeW, safeH);
  }

  function updateDofFocus(distance) {
    if (bokehPass.uniforms?.focus) {
      bokehPass.uniforms.focus.value = Math.max(8, distance);
    }
  }

  function toggleDof() {
    bokehPass.enabled = !bokehPass.enabled;
    return bokehPass.enabled;
  }

  function isDofEnabled() {
    return bokehPass.enabled;
  }

  function render() {
    composer.render();
  }

  return {
    renderer,
    composer,
    bloomPass,
    bokehPass,
    setSize,
    updateDofFocus,
    toggleDof,
    isDofEnabled,
    render,
  };
}
