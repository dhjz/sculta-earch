import { loadGlbAsset } from './loadGlbAsset.js';

export function createInnerHubRing(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_inner_hub_ring',
    assetName: '内环旋转轴承与轮毂',
    category: 'wheelAssembly',
    sourceFile: 'src/assets/station/innerHubRing.js',
    glbPath: './models/inner_hub_ring.glb',
    texScale: 0.18,
  });
}
