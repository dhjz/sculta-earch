import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { createRendererPipeline } from './core/renderer.js';
import { createCameraSystem } from './core/camera.js';
import { createLighting } from './core/lighting.js';
import { createMaterialFactory } from './materials/materialFactory.js';
import { getAssetRegistrySummary } from './core/assetRegistry.js';

import { createDeepSpace } from './effects/deepSpace.js';
import { createGiantEarth } from './effects/earth.js';
import { createEnginePlume } from './effects/enginePlume.js';
import { createNavLights } from './effects/navLights.js';
import { createSciFiHud } from './ui/hud.js';

import { createOuterTrussRing } from './assets/station/outerTrussRing.js';
import { createHabitatRing } from './assets/station/habitatRing.js';
import { createMidRing } from './assets/station/midRing.js';
import { createRadialSpokes } from './assets/station/radialSpokes.js';
import { createInnerHubRing } from './assets/station/innerHubRing.js';
import { createRimCommandPods } from './assets/station/rimCommandPods.js';
import { createAxialSpine } from './assets/station/axialSpine.js';
import { createTailFins } from './assets/station/tailFins.js';
import { createFusionThruster } from './assets/station/fusionThruster.js';
import { createCommsAndDocking } from './assets/station/commsAndDocking.js';

async function init() {
  const container = document.getElementById('app');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010308);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const cameraSystem = createCameraSystem(container, width / height);
  const pipeline = createRendererPipeline(container, scene, cameraSystem.camera);

  // 太阳位于巨型地球左上方边缘，逆光斜掠空间站与冰封地球晨昏线
  const sunPosition = new THREE.Vector3(-255, 62, -165);
  const sunDirection = sunPosition.clone().normalize();

  const lighting = createLighting(scene, pipeline.renderer, sunDirection);
  const deepSpace = createDeepSpace(sunPosition);
  scene.add(deepSpace.group);

  // 真实 NASA 地球（三层淡蓝科技感大气包围光 + 全球真实夜间路网灯火 + 24 处针尖行星发动机）
  const earth = createGiantEarth(sunDirection, { radius: 148 });
  earth.group.position.set(-178, -124, -405);
  scene.add(earth.group);

  // 空间站总成根节点
  const stationRoot = new THREE.Group();
  stationRoot.name = 'navigation_platform_station_root';
  const baseStationPos = new THREE.Vector3(14, 4, 0);
  stationRoot.position.copy(baseStationPos);
  const baseStationRot = new THREE.Euler(-0.30, -0.46, -1.04, 'YXZ');
  stationRoot.rotation.copy(baseStationRot);
  scene.add(stationRoot);

  // 旋转巨环总成（绕局部 Y 轴缓慢旋转产生人工重力）
  const wheelAssembly = new THREE.Group();
  wheelAssembly.name = 'station_wheel_assembly';
  stationRoot.add(wheelAssembly);

  // 固定主轴与推进总成
  const spineAssembly = new THREE.Group();
  spineAssembly.name = 'station_spine_assembly';
  stationRoot.add(spineAssembly);

  // 聚变推进尾焰与点光源挂载在尾喷口（Three.js 局部 Y = -35.8）
  const plume = createEnginePlume(28, 1.92);
  plume.group.position.set(0, -35.8, 0);
  spineAssembly.add(plume.group);

  lighting.thrusterLight.position.set(0, -38.5, 0);
  spineAssembly.add(lighting.thrusterLight);

  // 航行闪烁灯组
  const navLights = createNavLights(wheelAssembly, spineAssembly);

  // 动画与 1–5 自动无缝巡航状态
  let paused = false;
  let autoTour = true;
  let currentPresetIdx = 0;
  const TOUR_HOLD_SEC = 5.0;      // 每个视角停留展示时长（秒）
  const TOUR_GLIDE_SEC = 2.6;     // 视角间平滑运镜时长（秒）
  const TOUR_STEP_SEC = TOUR_HOLD_SEC + TOUR_GLIDE_SEC;
  // 初始位于视角 1，停留满 TOUR_HOLD_SEC 秒后平滑切往视角 2
  let tourTimer = TOUR_GLIDE_SEC;

  // 帧率上限控制（0 = 跟随显示器刷新率，可按 F 或点击按钮切换 60 / 30 / 24 电影帧率）
  const FPS_CAPS = [0, 60, 30, 24];
  let fpsCapIdx = 0;
  let minFrameMs = 0;
  let lastRenderTime = performance.now();
  let lastSimTime = performance.now();
  let elapsed = 0;
  let fpsFrames = 0;
  let fpsAccumStart = performance.now();

  const hud = createSciFiHud({
    presets: cameraSystem.presets,
    onSelectPreset: (idx) => {
      currentPresetIdx = idx;
      autoTour = false;
      paused = false;
      tourTimer = 0;
      cameraSystem.applyPreset(idx, false, 1.35);
      hud.setActivePreset(idx);
      hud.setPaused(false, 'manual_view');
    },
    onTogglePause: () => {
      if (paused) {
        paused = false;
        autoTour = true;
        tourTimer = 0;
        hud.setPaused(false);
      } else if (!autoTour) {
        autoTour = true;
        tourTimer = 0;
        hud.setPaused(false);
      } else {
        paused = true;
        hud.setPaused(true, 'btn');
      }
    },
    onCycleFps: () => {
      fpsCapIdx = (fpsCapIdx + 1) % FPS_CAPS.length;
      const cap = FPS_CAPS[fpsCapIdx];
      minFrameMs = cap > 0 ? 1000 / cap : 0;
      hud.setFpsCap(cap);
    },
    onToggleDof: () => {
      hud.setDofEnabled(pipeline.toggleDof());
    },
    onReset: () => {
      paused = false;
      autoTour = true;
      currentPresetIdx = 0;
      tourTimer = 0;
      hud.setPaused(false);
      hud.setActivePreset(0);
      cameraSystem.applyPreset(0, false, 1.45);
    },
  });
  hud.setPaused(false);
  hud.setFpsCap(0);

  // 手动拖动视角时自动暂停循环与运镜巡航，方便仔细端详任意角度
  cameraSystem.controls.addEventListener('start', () => {
    autoTour = false;
    if (!paused) {
      paused = true;
      hud.setPaused(true, 'drag');
    }
  });

  // 并行加载全部 10 个独立 Sculta GLB 部件
  const loader = new GLTFLoader();
  const materialFactory = createMaterialFactory();

  try {
    const [
      outerTrussRing,
      habitatRing,
      midRing,
      radialSpokes,
      innerHubRing,
      rimCommandPods,
      axialSpine,
      tailFins,
      fusionThruster,
      commsAndDocking,
    ] = await Promise.all([
      createOuterTrussRing(loader, materialFactory),
      createHabitatRing(loader, materialFactory),
      createMidRing(loader, materialFactory),
      createRadialSpokes(loader, materialFactory),
      createInnerHubRing(loader, materialFactory),
      createRimCommandPods(loader, materialFactory),
      createAxialSpine(loader, materialFactory),
      createTailFins(loader, materialFactory),
      createFusionThruster(loader, materialFactory),
      createCommsAndDocking(loader, materialFactory),
    ]);

    wheelAssembly.add(
      outerTrussRing,
      habitatRing,
      midRing,
      radialSpokes,
      innerHubRing,
      rimCommandPods
    );

    spineAssembly.add(
      axialSpine,
      tailFins,
      fusionThruster,
      commsAndDocking
    );

    window.__STATION_ASSETS__ = getAssetRegistrySummary();
    window.__STATION_READY__ = true;
  } catch (err) {
    console.error('[NavigationPlatform] 加载空间站 GLB 资产失败:', err);
  }

  // 键盘快捷键：1-5 切换视角，R 复位并恢复巡航，Space 暂停/恢复巡航，F 切换帧率上限，D 开关景深
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    if (e.key >= '1' && e.key <= '5') {
      const idx = Number(e.key) - 1;
      currentPresetIdx = idx;
      autoTour = false;
      paused = false;
      tourTimer = 0;
      cameraSystem.applyPreset(idx, false, 1.35);
      hud.setActivePreset(idx);
      hud.setPaused(false, 'manual_view');
    } else if (e.key === 'r' || e.key === 'R') {
      paused = false;
      autoTour = true;
      currentPresetIdx = 0;
      tourTimer = 0;
      hud.setPaused(false);
      hud.setActivePreset(0);
      cameraSystem.applyPreset(0, false, 1.45);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (paused || !autoTour) {
        paused = false;
        autoTour = true;
        tourTimer = 0;
        hud.setPaused(false);
      } else {
        paused = true;
        hud.setPaused(true, 'key');
      }
    } else if (e.key === 'f' || e.key === 'F') {
      fpsCapIdx = (fpsCapIdx + 1) % FPS_CAPS.length;
      const cap = FPS_CAPS[fpsCapIdx];
      minFrameMs = cap > 0 ? 1000 / cap : 0;
      hud.setFpsCap(cap);
    } else if (e.key === 'd' || e.key === 'D') {
      hud.setDofEnabled(pipeline.toggleDof());
    }
  });

  window.addEventListener('resize', () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    cameraSystem.resize(w, h);
    pipeline.setSize(w, h);
  });

  function animate(now) {
    requestAnimationFrame(animate);

    // 帧率限制（设置 60 / 30 / 24 时跳过多余帧）
    if (minFrameMs > 0 && now - lastRenderTime < minFrameMs - 0.5) {
      return;
    }
    lastRenderTime = now;

    const dt = Math.min((now - lastSimTime) / 1000, 0.05);
    lastSimTime = now;

    // 实时 FPS 统计（每 0.5 秒刷新一次）
    fpsFrames++;
    if (now - fpsAccumStart >= 500) {
      hud.setLiveFps((fpsFrames * 1000) / (now - fpsAccumStart));
      fpsFrames = 0;
      fpsAccumStart = now;
    }

    if (!paused) {
      elapsed += dt;

      // 默认 1 -> 2 -> 3 -> 4 -> 5 -> 1 无缝平滑自动巡航
      if (autoTour) {
        tourTimer += dt;
        if (tourTimer >= TOUR_STEP_SEC) {
          tourTimer = 0;
          currentPresetIdx = (currentPresetIdx + 1) % cameraSystem.presets.length;
          cameraSystem.applyPreset(currentPresetIdx, false, TOUR_GLIDE_SEC);
          hud.setActivePreset(currentPresetIdx);
        }
      }

      // 巨环优雅缓慢旋转（人工离心重力）
      wheelAssembly.rotation.y += dt * 0.095;

      // 空间站整体轻微失重飘浮呼吸与姿态微摆
      stationRoot.position.set(
        baseStationPos.x + Math.sin(elapsed * 0.22) * 0.45,
        baseStationPos.y + Math.sin(elapsed * 0.31 + 0.6) * 0.6,
        baseStationPos.z + Math.cos(elapsed * 0.19) * 0.35
      );
      stationRoot.rotation.set(
        baseStationRot.x + Math.sin(elapsed * 0.16) * 0.018,
        baseStationRot.y + Math.cos(elapsed * 0.14) * 0.015,
        baseStationRot.z + Math.sin(elapsed * 0.12 + 1.2) * 0.014
      );

      earth.update(dt, elapsed);
      deepSpace.update(dt, elapsed);
      plume.update(elapsed, lighting.thrusterLight);
      navLights.update(elapsed);
    }

    cameraSystem.update(dt);
    pipeline.updateDofFocus(cameraSystem.getFocusDistance());
    pipeline.render();
  }

  requestAnimationFrame(animate);
}

init();
