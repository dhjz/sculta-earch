import { loadGlbAsset } from './loadGlbAsset.js';

export function createRadialSpokes(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_radial_spokes',
    assetName: '径向桁架与张力辐条网',
    category: 'wheelAssembly',
    sourceFile: 'src/assets/station/radialSpokes.js',
    glbPath: './models/radial_spokes.glb',
    texScale: 0.2,
  });
}
