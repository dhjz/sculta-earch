import * as THREE from 'three';

/**
 * 深空电影感硬科幻打光：
 * - 太阳强烈冷白平行主光（自地球左上方逆光掠射空间站桁架）
 * - 巨型冰封地球反射的冰蓝广域补光（让空间站暗部依然通透、金属结构层次分明）
 * - 极微弱深空半球环境光
 * - 正向辅助轮廓光（凸显桁架交叉骨架质感）
 */
export function createLighting(scene, renderer, sunDirection = new THREE.Vector3(-0.62, 0.16, -0.77)) {
  const dir = sunDirection.clone().normalize();

  // 基于程序化环境反射球（避免外部 HDR 依赖，让钛合金/钢桁架拥有锐利太空高光反射）
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030812);

  // 地球方向大面积冰蓝反射面板
  const earthPanel = new THREE.Mesh(
    new THREE.SphereGeometry(18, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x3b86cc })
  );
  earthPanel.position.set(-16, -12, -22);
  envScene.add(earthPanel);

  // 太阳方向极亮高光点
  const sunPanel = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff8ea })
  );
  sunPanel.position.copy(dir).multiplyScalar(32);
  envScene.add(sunPanel);

  // 冷灰星河环境反射带
  const rimPanel = new THREE.Mesh(
    new THREE.BoxGeometry(40, 6, 4),
    new THREE.MeshBasicMaterial({ color: 0x1c2b44 })
  );
  rimPanel.position.set(16, 14, 18);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.92;
  pmrem.dispose();

  // 1. 太阳主光（强对比硬科幻日光，避免金属高光裁剪过曝）
  const sunLight = new THREE.DirectionalLight(0xfff5e4, 3.25);
  sunLight.position.copy(dir).multiplyScalar(180);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 60;
  sunLight.shadow.camera.far = 340;
  const d = 52;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  // 2. 巨型地球反光（柔和冰蓝填充，勾勒桁架背面）
  const earthBounce = new THREE.DirectionalLight(0x63afff, 1.48);
  earthBounce.position.set(-110, -70, -160);
  scene.add(earthBounce);

  // 3. 相机侧柔和星光勾边光（略微提亮空间站暗面反光与金属轮廓，突出主角层次）
  const keyFill = new THREE.DirectionalLight(0xc2d8ee, 1.58);
  keyFill.position.set(85, 45, 95);
  scene.add(keyFill);

  // 4. 克制宇宙环境半球光
  const hemi = new THREE.HemisphereLight(0x5b86ba, 0x10203a, 0.56);
  scene.add(hemi);

  // 5. 推进器等离子蓝色局部点光（在 main.js 中挂载到尾喷口位置）
  const thrusterLight = new THREE.PointLight(0x5bc2ff, 68, 42, 1.6);

  return {
    sunLight,
    earthBounce,
    keyFill,
    hemi,
    thrusterLight,
    sunDirection: dir,
  };
}
