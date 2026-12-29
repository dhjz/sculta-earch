import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const CAMERA_PRESETS = [
  {
    id: 'hero_wide',
    name: '电影全景',
    position: new THREE.Vector3(21, 13, 76),
    target: new THREE.Vector3(0, -1, -12),
    fov: 44,
  },
  {
    id: 'outer_truss',
    name: '巨环桁架特写',
    position: new THREE.Vector3(44, 14, 34),
    target: new THREE.Vector3(16, 4, 2),
    fov: 40,
  },
  {
    id: 'thruster_fins',
    name: '推进器与六翼尾舵',
    position: new THREE.Vector3(-36, -16, 36),
    target: new THREE.Vector3(-12, -8, -10),
    fov: 44,
  },
  {
    id: 'hub_spokes',
    name: '中央枢纽与辐条网',
    position: new THREE.Vector3(12, 16, 32),
    target: new THREE.Vector3(12, 4, 0),
    fov: 42,
  },
  {
    id: 'earth_vista',
    name: '地球弧面远眺',
    position: new THREE.Vector3(62, 24, 52),
    target: new THREE.Vector3(-75, -42, -230),
    fov: 46,
  },
];

export function createCameraSystem(domElement, aspect) {
  const defaultPreset = CAMERA_PRESETS[0];
  const camera = new THREE.PerspectiveCamera(defaultPreset.fov, aspect, 0.3, 3500);
  camera.position.copy(defaultPreset.position);

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.rotateSpeed = 0.65;
  controls.panSpeed = 0.7;
  controls.zoomSpeed = 0.9;
  controls.minDistance = 9;
  controls.maxDistance = 320;
  controls.minPolarAngle = 0.05;
  controls.maxPolarAngle = Math.PI - 0.05;
  controls.target.copy(defaultPreset.target);
  controls.update();

  let transition = null;

  function applyPreset(index, instant = false, duration = 1.45) {
    const preset = CAMERA_PRESETS[index];
    if (!preset) return null;

    if (instant) {
      transition = null;
      camera.position.copy(preset.position);
      controls.target.copy(preset.target);
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
      controls.update();
      return preset;
    }

    transition = {
      startPos: camera.position.clone(),
      endPos: preset.position.clone(),
      startTarget: controls.target.clone(),
      endTarget: preset.target.clone(),
      startFov: camera.fov,
      endFov: preset.fov,
      elapsed: 0,
      duration,
    };
    return preset;
  }

  // 用户主动拖拽时立即取消预设镜头补间，避免抢鼠标
  controls.addEventListener('start', () => {
    transition = null;
  });

  function update(dt) {
    if (transition) {
      transition.elapsed += dt;
      const raw = Math.min(transition.elapsed / transition.duration, 1);
      // 平滑三次缓动
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;

      camera.position.lerpVectors(transition.startPos, transition.endPos, t);
      controls.target.lerpVectors(transition.startTarget, transition.endTarget, t);
      camera.fov = THREE.MathUtils.lerp(transition.startFov, transition.endFov, t);
      camera.updateProjectionMatrix();

      if (raw >= 1) {
        transition = null;
      }
    }
    controls.update();
  }

  function resize(w, h) {
    camera.aspect = Math.max(1, w) / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function getFocusDistance() {
    return camera.position.distanceTo(controls.target);
  }

  return {
    camera,
    controls,
    presets: CAMERA_PRESETS,
    applyPreset,
    update,
    resize,
    getFocusDistance,
  };
}
