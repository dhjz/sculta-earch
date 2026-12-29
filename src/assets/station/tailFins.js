import { loadGlbAsset } from './loadGlbAsset.js';

export function createTailFins(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_tail_fins',
    assetName: '尾部六翼稳定器与散热阵列',
    category: 'spineAssembly',
    sourceFile: 'src/assets/station/tailFins.js',
    glbPath: './models/tail_fins.glb',
    texScale: 0.16,
  });
}
