/**
 * 全局资产注册表
 * 统一记录每个已挂载独立资产的元数据、引用与初始变换。
 */
const registry = new Map();

export function registerAsset(object3d, meta = {}) {
  const assetId = meta.assetId || object3d.name;
  if (!assetId) {
    throw new Error('registerAsset requires a unique assetId');
  }

  object3d.name = assetId;
  object3d.userData = {
    ...(object3d.userData || {}),
    isAssetRoot: true,
    assetId,
    assetName: meta.assetName || assetId,
    category: meta.category || 'station',
    sourceFile: meta.sourceFile || '',
    glbPath: meta.glbPath || '',
  };

  const entry = {
    assetId,
    assetName: object3d.userData.assetName,
    category: object3d.userData.category,
    sourceFile: object3d.userData.sourceFile,
    glbPath: object3d.userData.glbPath,
    object: object3d,
    initialTransform: {
      position: object3d.position.clone(),
      rotation: object3d.rotation.clone(),
      scale: object3d.scale.clone(),
    },
  };

  registry.set(assetId, entry);
  return entry;
}

export function getAsset(assetId) {
  return registry.get(assetId) || null;
}

export function listAssets() {
  return Array.from(registry.values());
}

export function getAssetRegistrySummary() {
  return listAssets().map(({ assetId, assetName, category, sourceFile, glbPath }) => ({
    assetId,
    assetName,
    category,
    sourceFile,
    glbPath,
  }));
}
