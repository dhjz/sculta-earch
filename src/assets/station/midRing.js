import { loadGlbAsset } from './loadGlbAsset.js';

export function createMidRing(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_mid_ring',
    assetName: '中层储运与燃料结构环',
    category: 'wheelAssembly',
    sourceFile: 'src/assets/station/midRing.js',
    glbPath: './models/mid_ring.glb',
    texScale: 0.16,
  });
}
