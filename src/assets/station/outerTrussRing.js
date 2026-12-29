import { loadGlbAsset } from './loadGlbAsset.js';

export function createOuterTrussRing(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_outer_truss_ring',
    assetName: '外层双层空间桁架巨环',
    category: 'wheelAssembly',
    sourceFile: 'src/assets/station/outerTrussRing.js',
    glbPath: './models/outer_truss_ring.glb',
    texScale: 0.14,
  });
}
