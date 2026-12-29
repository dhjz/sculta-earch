import * as THREE from 'three';
import { createHullPanelTextures, createViewportEmissiveTexture } from '../core/textures.js';

/**
 * 空间站统一材质工厂：
 * 保留 Sculta 导出 GLB 中的语义材质名称，并叠加程序化 PBR 装甲板纹理、
 * 经年磨损粗糙度、凹凸细节与自发光舷窗/状态灯。
 */
export function createMaterialFactory() {
  const hullTex = createHullPanelTextures(512);
  const windowEmissive = createViewportEmissiveTexture(512, 128);

  const enhancedCache = new Map();

  function applyTriplanarLikeScale(mesh, texScale = 0.08) {
    const geo = mesh.geometry;
    if (!geo) return;
    // 如果 Sculta 未导出 UV，生成轻量盒式投影 UV 以便叠加金属装甲板细节纹理
    if (!geo.attributes.uv) {
      geo.computeVertexNormals();
      const pos = geo.attributes.position;
      const norm = geo.attributes.normal;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const nx = Math.abs(norm.getX(i));
        const ny = Math.abs(norm.getY(i));
        const nz = Math.abs(norm.getZ(i));
        let u = 0, v = 0;
        if (nx >= ny && nx >= nz) {
          u = z * texScale;
          v = y * texScale;
        } else if (ny >= nx && ny >= nz) {
          u = x * texScale;
          v = z * texScale;
        } else {
          u = x * texScale;
          v = y * texScale;
        }
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
  }

  function enhanceMaterial(srcMat) {
    const name = (srcMat?.name || 'default').toLowerCase();
    if (enhancedCache.has(name)) {
      return enhancedCache.get(name);
    }

    const baseColor = srcMat?.color ? srcMat.color.clone() : new THREE.Color(0x9ca5b4);
    let mat;

    if (name.includes('window') || name.includes('viewport')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: 0xe6f0fa,
        emissive: new THREE.Color(0xffdfa5),
        emissiveMap: windowEmissive,
        emissiveIntensity: 1.45,
        metalness: 0.35,
        roughness: 0.22,
      });
    } else if (name.includes('plasma') || name.includes('ion_core')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: 0x7be0ff,
        emissive: new THREE.Color(0x3cb8ff),
        emissiveIntensity: 2.35,
        metalness: 0.1,
        roughness: 0.18,
      });
    } else if (name.includes('beacon_red') || name.includes('warn_red')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: 0xff5a4a,
        emissive: new THREE.Color(0xff2d20),
        emissiveIntensity: 2.15,
        metalness: 0.2,
        roughness: 0.32,
      });
    } else if (name.includes('beacon_cyan') || name.includes('status')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: 0x86e8ff,
        emissive: new THREE.Color(0x28bfff),
        emissiveIntensity: 1.65,
        metalness: 0.2,
        roughness: 0.32,
      });
    } else if (name.includes('gold') || name.includes('foil')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: 0xd4a442,
        metalness: 0.92,
        roughness: 0.34,
        bumpMap: hullTex.bumpMap,
        bumpScale: 0.035,
        envMapIntensity: 1.35,
      });
    } else if (name.includes('radiator') || name.includes('graphite') || name.includes('dark')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: baseColor.clone().multiplyScalar(0.88),
        map: hullTex.map,
        bumpMap: hullTex.bumpMap,
        bumpScale: 0.025,
        roughnessMap: hullTex.roughnessMap,
        metalness: 0.68,
        roughness: 0.56,
        envMapIntensity: 0.95,
      });
    } else if (name.includes('hull') || name.includes('white') || name.includes('ceramic')) {
      mat = new THREE.MeshStandardMaterial({
        name,
        color: baseColor.clone().lerp(new THREE.Color(0xd5dde8), 0.28),
        map: hullTex.map,
        bumpMap: hullTex.bumpMap,
        bumpScale: 0.04,
        roughnessMap: hullTex.roughnessMap,
        metalness: 0.52,
        roughness: 0.42,
        envMapIntensity: 1.15,
      });
    } else if (name.includes('glass') || name.includes('cupola')) {
      mat = new THREE.MeshPhysicalMaterial({
        name,
        color: 0x99c8ee,
        metalness: 0.15,
        roughness: 0.08,
        transmission: 0.35,
        ior: 1.48,
        reflectivity: 0.9,
        emissive: new THREE.Color(0x1f4970),
        emissiveIntensity: 0.65,
      });
    } else {
      // 默认拉丝钛钢结构材质（桁架、辐条、加强环、轴承）
      mat = new THREE.MeshStandardMaterial({
        name,
        color: baseColor.clone().lerp(new THREE.Color(0x8fa0b6), 0.18),
        map: hullTex.map,
        bumpMap: hullTex.bumpMap,
        bumpScale: 0.03,
        roughnessMap: hullTex.roughnessMap,
        metalness: Math.max(srcMat?.metalness ?? 0.78, 0.72),
        roughness: Math.min(srcMat?.roughness ?? 0.42, 0.46),
        envMapIntensity: 1.28,
      });
    }

    enhancedCache.set(name, mat);
    return mat;
  }

  function enhanceStationObject(root, { castShadow = true, receiveShadow = true, texScale = 0.09 } = {}) {
    root.traverse((child) => {
      if (!child.isMesh) return;
      applyTriplanarLikeScale(child, texScale);
      if (Array.isArray(child.material)) {
        child.material = child.material.map(enhanceMaterial);
      } else {
        child.material = enhanceMaterial(child.material);
      }
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
    });
    return root;
  }

  return {
    hullTex,
    windowEmissive,
    enhanceMaterial,
    enhanceStationObject,
  };
}
