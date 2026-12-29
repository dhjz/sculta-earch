import { loadGlbAsset } from './loadGlbAsset.js';

export function createCommsAndDocking(loader, materialFactory) {
  return loadGlbAsset({
    loader,
    materialFactory,
    assetId: 'station_comms_and_docking',
    assetName: '通信天线阵对接塔与逃生舱',
    category: 'spineAssembly',
    sourceFile: 'src/assets/station/commsAndDocking.js',
    glbPath: './models/comms_and_docking.glb',
    texScale: 0.2,
  });
}
