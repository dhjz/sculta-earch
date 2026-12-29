import * as THREE from 'three';

/**
 * 写实 360° 无缝 NASA 地球（《流浪地球》轻微冷调 + 多层淡蓝科技感大气 + 中国区灯光增强）：
 * - 使用本地 2:1 等距柱状投影真实卫星贴图集（textures/earth/*），支持完整 360°×180° 无接缝环绕
 * - 真实大陆/海洋 + 山脉法线 + 海洋高光反射
 * - 独立旋转的真实 NASA 卫星云层
 * - 背阳暗面：真实 NASA 城市灯火 + 中国区主要城市群/行星发动机精细加亮（按精确经纬度投影）
 * - 三层淡蓝色瑞利散射科技感大气光晕（贴地清透层 + 淡蓝包围光层 + 柔和外散射辉光）
 */
export function createGiantEarth(sunDirection, options = {}) {
  const radius = options.radius ?? 148;
  const earthGroup = new THREE.Group();
  earthGroup.name = 'environment_giant_earth';

  const sunDir = sunDirection.clone().normalize();
  const texLoader = new THREE.TextureLoader();

  const configureSphericalTex = (tex, isSRGB) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const dayTex = configureSphericalTex(texLoader.load('./textures/earth/earth_day.jpg'), true);
  const normalTex = configureSphericalTex(texLoader.load('./textures/earth/earth_normal.jpg'), false);
  const waterTex = configureSphericalTex(texLoader.load('./textures/earth/earth_water.png'), false);
  const cloudTex = configureSphericalTex(texLoader.load('./textures/earth/earth_clouds.png'), true);
  const nightTex = configureSphericalTex(texLoader.load('./textures/earth/earth_night.jpg'), true);

  // 1. 地表主体（保留真实 NASA 纹理，轻微冷调处理）
  const surfaceGeo = new THREE.SphereGeometry(radius, 128, 80);
  const surfaceMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: new THREE.Color(0xcce3f8),
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
    metalness: 0.14,
    metalnessMap: waterTex,
    envMapIntensity: 0.44,
  });

  surfaceMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterMask = { value: waterTex };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform sampler2D uWaterMask;
        `
      )
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        #include <map_fragment>
        float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luma * 0.86, luma * 0.96, luma * 1.13), 0.26);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        float roughnessFactor = roughness;
        float waterVal = texture2D(uWaterMask, vMapUv).r;
        roughnessFactor = mix(0.88, 0.34, smoothstep(0.2, 0.8, waterVal));
        `
      );
  };

  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
  // 经精密计算：ry=2.62 让中国东部与华北/华南精准朝向镜头，并位于震撼的晨昏夜侧交界带
  surfaceMesh.rotation.y = 2.62;
  surfaceMesh.rotation.x = 0.08;
  surfaceMesh.rotation.z = 0.14;
  earthGroup.add(surfaceMesh);

  // 2. 全球真实 NASA 夜间灯光 + 全球《流浪地球》极细微蓝色行星发动机针尖亮点（精确经纬度 -> UV）
  const ll2uv = (lat, lon) => new THREE.Vector2((lon + 180) / 360, (lat + 90) / 180);

  // 全球 24 处极细微蓝色行星发动机彩蛋（中国、日韩、东南亚、印度、中东、欧洲、北美、南美、澳洲）
  const globalEngines = [
    // 中国及东亚
    ll2uv(39.90, 116.40), // 北京
    ll2uv(31.23, 121.47), // 上海
    ll2uv(30.27, 120.15), // 杭州
    ll2uv(29.56, 106.55), // 重庆
    ll2uv(23.13, 113.26), // 广州
    ll2uv(30.59, 114.31), // 武汉
    ll2uv(45.80, 126.53), // 哈尔滨
    ll2uv(34.34, 108.94), // 西安
    ll2uv(35.68, 139.69), // 东京
    ll2uv(37.57, 126.98), // 首尔
    // 东南亚 & 南亚
    ll2uv(1.35, 103.82),  // 新加坡
    ll2uv(13.76, 100.50), // 曼谷
    ll2uv(28.61, 77.21),  // 新德里
    ll2uv(19.08, 72.88),  // 孟买
    // 中东 & 欧洲
    ll2uv(25.20, 55.27),  // 迪拜
    ll2uv(55.76, 37.62),  // 莫斯科
    ll2uv(51.51, -0.13),  // 伦敦
    ll2uv(48.86, 2.35),   // 巴黎
    ll2uv(52.52, 13.40),  // 柏林
    ll2uv(41.90, 12.50),  // 罗马
    // 美洲 & 大洋洲
    ll2uv(40.71, -74.01), // 纽约
    ll2uv(34.05, -118.24),// 洛杉矶
    ll2uv(-23.55, -46.63),// 圣保罗
    ll2uv(-33.87, 151.21),// 悉尼
  ];

  const nightMat = new THREE.ShaderMaterial({
    uniforms: {
      uNightMap: { value: nightTex },
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
      uGlobalEngines: { value: globalEngines },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNightMap;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec2 uGlobalEngines[24];
      varying vec2 vUv;
      varying vec3 vWorldNormal;

      // 计算经纬度 UV 环绕距离（修正经线尺度 cos(lat) 避免高纬拉长）
      float geoDist(vec2 a, vec2 b) {
        float dx = abs(a.x - b.x);
        dx = min(dx, 1.0 - dx);
        float latRad = (b.y - 0.5) * 3.1415926;
        dx *= cos(latRad) * 2.0;
        float dy = a.y - b.y;
        return sqrt(dx * dx + dy * dy);
      }

      void main() {
        vec3 wn = normalize(vWorldNormal);
        float ndl = dot(wn, normalize(uSunDir));
        // 背阳暗面与晨昏线过渡带自然显现全球灯光
        float nightMask = smoothstep(0.16, -0.22, ndl);

        // 1. 纯净全球 NASA Black Marble 真实卫星城市群与路网灯火（无合成大光斑，绝不糊成一坨）
        vec3 rawNight = texture2D(uNightMap, vUv).rgb;
        float rawLuma = dot(rawNight, vec3(0.299, 0.587, 0.114));
        // 柔和提亮真实中低亮度路网，让中国、日韩、印度、欧洲、美洲都清晰锐利
        float crisp = pow(smoothstep(0.03, 0.92, rawLuma), 0.78);
        vec3 cityColor = mix(vec3(1.0, 0.68, 0.30), vec3(1.0, 0.90, 0.66), smoothstep(0.25, 0.85, crisp)) * crisp * 1.45;

        // 2. 全球极细微蓝色行星发动机针尖亮点（锐利不晕糊）
        vec3 engColor = vec3(0.0);
        for (int i = 0; i < 24; i++) {
          float d = geoDist(vUv, uGlobalEngines[i]);
          float core = exp(-pow(d / 0.0011, 2.0));
          float halo = exp(-pow(d / 0.0028, 2.0)) * 0.22;
          float pulse = 0.78 + 0.22 * sin(uTime * 2.0 + float(i) * 1.13);
          engColor += vec3(0.32, 0.86, 1.0) * (core + halo) * pulse * 0.95;
        }

        // 在晨昏线附近略微保留一点真实城市灯火可见度，呈现科幻轨道摄影质感
        float twilightBoost = smoothstep(0.22, -0.08, ndl) * 0.35;
        vec3 col = (cityColor + engColor) * max(nightMask, twilightBoost);
        float alpha = clamp(max(max(col.r, col.g), col.b), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nightMesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.0018, 96, 64), nightMat);
  nightMesh.rotation.copy(surfaceMesh.rotation);
  earthGroup.add(nightMesh);

  // 3. 真实 NASA 卫星云层
  const cloudGeo = new THREE.SphereGeometry(radius * 1.0075, 112, 72);
  const cloudMat = new THREE.MeshStandardMaterial({
    map: cloudTex,
    alphaMap: cloudTex,
    color: new THREE.Color(0xeef5fc),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  cloudMesh.rotation.copy(surfaceMesh.rotation);
  earthGroup.add(cloudMesh);

  // 4. 大气层 Layer 1：贴地清透瑞利散射亮边
  const innerAtmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir },
      uColorNight: { value: new THREE.Color(0x3a9cff) },
      uColorDay: { value: new THREE.Color(0xa6e5ff) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uColorNight;
      uniform vec3 uColorDay;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 v = normalize(vViewDir);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.2);
        float sunWrap = smoothstep(-0.48, 0.72, dot(n, normalize(uSunDir)));
        vec3 col = mix(uColorNight, uColorDay, sunWrap);
        float alpha = fresnel * (0.34 + 0.72 * sunWrap);
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const innerAtmo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.015, 96, 64), innerAtmoMat);
  earthGroup.add(innerAtmo);

  // 5. 大气层 Layer 2：淡蓝色科技感包围光环（全周柔和可见，向阳侧更明亮）
  const midAtmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir },
      uColorNight: { value: new THREE.Color(0x2f8cff) },
      uColorDay: { value: new THREE.Color(0x7fd8ff) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uColorNight;
      uniform vec3 uColorDay;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 v = normalize(vViewDir);
        float edge = clamp(0.66 - dot(n, v), 0.0, 1.0);
        float intensity = pow(edge, 3.6);
        float sunSide = smoothstep(-0.55, 0.72, dot(n, normalize(uSunDir)));
        vec3 col = mix(uColorNight, uColorDay, sunSide);
        float alpha = intensity * (0.34 + 0.68 * sunSide);
        gl_FragColor = vec4(col * alpha * 1.38, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
  });
  const midAtmo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.052, 96, 64), midAtmoMat);
  earthGroup.add(midAtmo);

  // 6. 大气层 Layer 3：外围极柔和冰蓝散射光晕（增强深空科技感氛围）
  const outerAtmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir },
      uGlowColor: { value: new THREE.Color(0x4ea8ff) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uGlowColor;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 v = normalize(vViewDir);
        float edge = clamp(0.62 - dot(n, v), 0.0, 1.0);
        float intensity = pow(edge, 4.4);
        float sunSide = smoothstep(-0.65, 0.65, dot(n, normalize(uSunDir)));
        float alpha = intensity * (0.22 + 0.44 * sunSide);
        gl_FragColor = vec4(uGlowColor * alpha * 1.15, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
  });
  const outerAtmo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.105, 80, 56), outerAtmoMat);
  earthGroup.add(outerAtmo);

  function update(dt, elapsed) {
    // 非常舒缓的地球自转，让中国区域长期停留在黄金展示角度
    surfaceMesh.rotation.y += dt * 0.0042;
    nightMesh.rotation.y = surfaceMesh.rotation.y;
    cloudMesh.rotation.y += dt * 0.0085;
    nightMat.uniforms.uTime.value = elapsed;
  }

  return { group: earthGroup, update };
}
