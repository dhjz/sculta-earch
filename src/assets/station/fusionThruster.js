import { loadGlbAsset } from './loadGlbAsset.js';

export function createFusionThruster(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_fusion_thruster',
    assetName: '磁约束聚变推进主喷口',
    category: 'spineAssembly',
    sourceFile: 'src/assets/station/fusionThruster.js',
    glbPath: './models/fusion_thruster.glb',
    texScale: 0.18,
  });
}
