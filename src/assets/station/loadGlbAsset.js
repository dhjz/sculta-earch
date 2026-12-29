import * as THREE from 'three';
import { registerAsset } from '../../core/assetRegistry.js';

/**
 * 通用 GLB 资产装配辅助器：
 * 加载 Sculta 导出的独立 GLB，套用材质工厂增强 PBR 质感，并登记全局资产元数据。
 */
export async function loadGlbAsset({
  loader,
  materialFactory,
  assetId,
  assetName,
  category,
  sourceFile,
  glbPath,
  texScale = 0.09,
  castShadow = true,
  receiveShadow = true,
}) {
  const gltf = await loader.loadAsync(glbPath);
  const group = new THREE.Group();
  group.add(gltf.scene);

  materialFactory.enhanceStationObject(group, {
    castShadow,
    receiveShadow,
    texScale,
  });

  registerAsset(group, {
    assetId,
    assetName,
    category,
    sourceFile,
    glbPath,
  });

  return group;
}
