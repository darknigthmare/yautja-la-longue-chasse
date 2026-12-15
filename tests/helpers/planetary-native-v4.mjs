import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/** Compile the unmodified production module in memory. Private entry points are
 * exported only in this test bundle; native actors, inputs and writer stay real. */
export async function loadPlanetaryNativeV4() {
  const sourceUrl = new URL('../../app/game/HuntCanvas.tsx', import.meta.url);
  const source = await readFile(sourceUrl, 'utf8');
  const compiled = await build({ stdin: {
    contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame, captureCheckpoint, persistencePayloadFor, resultFor,
  activateGearSlot, deserializeActiveHuntCheckpoint, restoreCheckpoint, huntInsertionLineOfSight,
  serializeActiveHuntCheckpoint };
export { createTrackMark } from './systems/huntSystems';
export { defaultSave, normalizeSave, parseSaveImport, exportSave, writeSaveWithStatus,
  loadSaveWithStatus, reconcileSaveWrite } from './save';
export { MISSION_BY_ID } from './data';
export { campaignFieldSupplyStateV3 } from './fieldSupplyCampaignV3';
export * from './systems/planetaryExpeditionV1';
export * from './systems/planetaryExpeditionV2';
export * from './systems/planetaryExpeditionV3';
export * from './systems/planetaryExpeditionV4';
export { PLANETARY_DESTINATIONS_V1 } from './systems/planetaryDestinationsV1';
export * from './systems/planetaryRegionsV2';
export * from './systems/planetaryFaunaV3';
export * from './systems/planetaryFaunaV4';
export * from './systems/planetarySceneCheckpointV4';
export * from './systems/planetaryJournalV2';
export * from './systems/planetaryCampCargoV1';
export * from './systems/planetaryPersistenceV1';
export * from './systems/fieldSupplyV3';
export * from './huntPlanetaryFaunaSpriteV4';
export { decodePlanetaryNativeCheckpointV3, decodePlanetaryNativeCheckpointV4 } from './systems/huntCaptureCheckpointCodecV2';
export { activeHuntSnapshotChecksum } from './systems/activeHuntSave';
export { huntCustomLevelBindingV1, validateHuntCustomLevelV1 } from './systems/huntCustomLevelV1';
`, resolveDir: fileURLToPath(new URL('../../app/game/', import.meta.url)),
    sourcefile: fileURLToPath(sourceUrl), loader: 'tsx' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
  const mod = { exports: {} }, seededMath = Object.create(Math);
  let seed = 0x4121126;
  seededMath.random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  new Function('module', 'exports', 'require', 'document', 'navigator', 'Math', compiled.outputFiles[0].text)(
    mod, mod.exports, createRequire(import.meta.url),
    { hidden: false, hasFocus: () => true }, { getGamepads: () => [] }, seededMath);
  return mod.exports;
}
