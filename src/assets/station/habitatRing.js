import { loadGlbAsset } from './loadGlbAsset.js';

export function createHabitatRing(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_habitat_ring',
    assetName: '加压居住与科研舱环',
    category: 'wheelAssembly',
    sourceFile: 'src/assets/station/habitatRing.js',
    glbPath: './models/habitat_ring.glb',
    texScale: 0.16,
  });
}
