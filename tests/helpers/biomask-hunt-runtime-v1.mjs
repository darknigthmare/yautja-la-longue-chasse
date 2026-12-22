import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Test exports are appended in memory. All gameplay, collisions, lifecycle and
// checkpoint behavior comes from the production HuntCanvas closure.
export const huntCanvasSourceV1 = await readFile(new URL("../../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const bundle = await build({
  stdin: { contents: huntCanvasSourceV1.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, commandHunterBiomaskV1, updateHunterBiomaskV1, updatePlayer,
  updateProjectiles, hurtPlayer, captureCheckpoint, restoreCheckpoint, clonePlayerState,
  deserializeActiveHuntCheckpoint, serializeActiveHuntCheckpoint, playerScan,
  makeEnemy, damageEnemy, resultFor, activeHuntSnapshotChecksum,
  companionPlayerState, hunterBiomaskWornV1, huntBiomaskVisionV1,
  hunterInitialMaskState, toggleHunterMask, updateAimState, drawHuntBiomaskObjectV1,
  solvePlayerRigFrame, hunterBiomaskAttachmentV1, createEmptyHunterAssetBank, hunterMaskFitV1,
  biomaskGroundMatrixV1, interact, configureEnforcerPursuitV5, enforcerPursuitRuntimeV5,
  huntGroundBiomaskColliderV4, hunterMaskRigPath, stepGame, createMotionDetectorV275,
  playerWeapon, playerMelee, playerMeleeTechnique, updatePlayerMeleeCombat, updateRegularEnemy,
  boardingNativeHuntPersistenceKeyV14, executeBossAttack, updateBoss, currentHuntMeleeAttack, resolveHuntMeleeHitbox, resolveHunterSplashDamage };
export { defaultSave } from "./save";
export { MISSION_BY_ID, DIFFICULTY_BY_ID } from "./data";
export { createEnforcerPursuitHuntV5 } from "./systems/enforcerPursuitV5";
export { createDropShipArrival, stepDropShip, DROP_SHIP_TIMING } from "./systems/trophyRitual";
export { setSessionVisionMode, getSessionVisionMode } from "./visionMaterials";
export { setBiomaskFitV1 } from "./biomaskFitProfilesV1";
export const decodeCaptureCheckpoint = text => decodeHuntCaptureNativeCheckpointV2(JSON.parse(text));
export const decodeStoredCheckpoint = text => deserializeActiveHuntCheckpoint(JSON.parse(text));`,
    resolveDir: fileURLToPath(new URL("../../app/game/", import.meta.url)), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, {
  module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  structuredClone, TextEncoder, TextDecoder,
  Path2D: class { constructor(path) { this.path = path; } },
  document: { hidden: false, hasFocus: () => true,
    // V4 collision tests supply decoded RGBA from the exact authored asset.
    // Only the browser pixel-read boundary is adapted; the production bounds,
    // fitted geometry, sweep, damage and checkpoint code execute unchanged.
    createElement(tag) {
      if (tag !== 'canvas') throw Error('Unexpected element in native runtime fixture: ' + tag);
      let drawn;
      return { width: 0, height: 0, getContext: () => ({
        drawImage(image) { drawn = image; },
        getImageData() { if (!drawn?.rgba) throw Error('Missing real decoded alpha'); drawn.reads++; return { data: drawn.rgba }; },
      }) };
    },
  }, navigator: { getGamepads: () => [] },
});
export const biomaskHuntRuntimeV1 = compiled.exports;
const r = biomaskHuntRuntimeV1;

export const biomaskHuntInputV1 = () => ({ pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
  previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
  gamepadDialogActions: [], pointerScreen: null });

export function createBiomaskHuntFixtureV1(appearance = {}, missionId = "jungle-vey") {
  const save = r.defaultSave("2026-12-10T12:00:00.000Z");
  Object.assign(save.appearance, { biomaskId: "jungle", bodyMorphId: "classic", userVariant: undefined }, appearance);
  const mission = r.MISSION_BY_ID[missionId];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 0, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  state.paused = false;
  const controls = biomaskHuntInputV1();
  return { state, save, mission, input: controls,
    advance(seconds) { state.elapsed += seconds; r.updateHunterBiomaskV1(state, controls, seconds); },
    command(type) { return r.commandHunterBiomaskV1(state, { type }); },
    hit(amount, heightRatio) {
      state.player.invulnerability = 0;
      r.hurtPlayer(state, amount, mission, state.player.x - 100, undefined,
        { x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height * heightRatio });
    },
  };
}
