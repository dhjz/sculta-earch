import { loadGlbAsset } from './loadGlbAsset.js';

export function createRimCommandPods(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_rim_command_pods',
    assetName: '外环大型对接与观测舱',
    category: 'wheelAssembly',
    sourceFile: 'src/assets/station/rimCommandPods.js',
    glbPath: './models/rim_command_pods.glb',
    texScale: 0.16,
  });
}
