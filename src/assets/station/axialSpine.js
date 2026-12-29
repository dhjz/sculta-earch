import { loadGlbAsset } from './loadGlbAsset.js';

export function createAxialSpine(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_axial_spine',
    assetName: '中央主轴脊梁与舰首',
    category: 'spineAssembly',
    sourceFile: 'src/assets/station/axialSpine.js',
    glbPath: './models/axial_spine.glb',
    texScale: 0.14,
  });
}
