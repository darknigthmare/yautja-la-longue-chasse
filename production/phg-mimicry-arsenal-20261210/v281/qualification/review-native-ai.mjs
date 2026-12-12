import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build, stop } from "/workspace/scratch/9a95cd89e836/yautja-la-longue-chasse/node_modules/esbuild/lib/main.js";

const root = '/workspace/scratch/5909d0da3cca/yautja-vocalisations-v281/';
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {updateRegularEnemy, makeGameState, activateGearSlot, updateHuntTraps, damageEnemy, hitHuntDeviceV275,
    manageNativeHuntDeviceV276, heardBossAudioDecoys, captureCheckpoint,
    serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {tickArsenalRuntime} from './systems/arsenal';
  export {stepMotionDetectorV275} from './systems/motionDetectorV275';
  export {isHuntDeviceRecoveryLedgerV276} from './systems/huntDeviceRecoveryV276';
  export function decodeDeviceLifecycleCheckpointV281(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(root+"package.json"),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;

/** Use the paid native slot and real device/AI/checkpoint functions. The quiet
 * encounter removes unrelated hazards, never the device or perception rules. */
function fixture(kind = "audio-decoy") {
  const save = m.defaultSave("2026-12-10T14:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = [kind, kind === "snare" ? "audio-decoy" : "snare"];
  save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, ...save.loadout.gearIds])];
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false; state.elapsed = 10; state.huntRites.elapsed = 10;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, grounded: true, climbing: false,
    facing: 1, aiming: true, velocityX: 0, velocityY: 0, weaponCooldown: 0, invulnerability: 0 });
  state.player.aimPoint = { x: state.player.x + state.player.width / 2 + 30, y: state.world.floorY - 5 };
  const enemy = state.enemies[0];
  Object.assign(enemy, { active: true, alive: true, health: 500, maxHealth: 500, scanned: false,
    x: 2600, y: state.world.floorY - enemy.height, velocityX: 0,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  if (kind !== "motion-sensor") Object.assign(state.mimicryProgramV275[kind], {
    clipId: "yautja-roar", trigger: "repeat", placement: "ground",
  });
  return { save, mission, state, enemy, initialCharges: state.arsenal.slots[0].charges };
}
function tick(f, delta) {
  f.state.elapsed += delta; f.state.huntRites.elapsed = f.state.elapsed;
  f.state.arsenal = m.tickArsenalRuntime(f.state.arsenal, delta);
  m.updateHuntTraps(f.state, delta);
}
function emit(f) {
  m.activateGearSlot(f.state, 0); tick(f, .7);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
  const device = f.state.traps[0];
  assert.ok(device); assert.equal(device.mimicryV275.pulseSerial, 1);
  const noise = f.state.noiseEvents.find(event => event.decoyDeviceId === device.id);
  assert.ok(noise); assert.ok(m.heardBossAudioDecoys(f.state, noise).some(heard => heard.deviceId === device.id));
  return { device, noise };
}
function decoded(f) {
  const archive = m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0);
  assert.ok(archive);
  return m.decodeDeviceLifecycleCheckpointV281(JSON.stringify(archive));
}
function unrelatedNoise(f) {
  const noise = { id: "real-hunter-step", sourceId: "hunter", kind: "footstep", x: 800, y: f.state.world.floorY - 4,
    loudness: .4, radius: 300, createdAtSeconds: f.state.elapsed, durationSeconds: .8, highFrequency: .5 };
  f.state.noiseEvents.push(noise); return noise;
}


const f=fixture(),{device,noise}=emit(f);
f.state.player.x=20;f.state.player.cloaked=true;
f.state.scentNodes=[];f.state.tracks=[];
f.enemy.x=device.x+80;f.enemy.facing=1;
m.updateRegularEnemy(f.state,f.enemy,f.mission,.016);
const observed=JSON.parse(JSON.stringify(f.state.aiBrains[f.enemy.id]));
assert.ok(observed.lastKnownTarget,"native perception must actually acquire the vocal source");
assert.ok(Math.hypot(observed.lastKnownTarget.x-noise.x,observed.lastKnownTarget.y-noise.y)<24,"actual hearing retains its native localization uncertainty near the speaker");
f.state.player.x=device.x-f.state.player.width/2;f.state.paused=true;
assert.equal(m.manageNativeHuntDeviceV276(f.state,device.id,"neutralize"),true);
assert.deepEqual(JSON.parse(JSON.stringify(f.state.aiBrains[f.enemy.id])),observed);
assert.equal(f.state.noiseEvents.some(item=>item.decoyDeviceId===device.id),false);
f.state.paused=false;f.state.player.x=20;f.state.elapsed+=.016;
m.updateRegularEnemy(f.state,f.enemy,f.mission,.016);
const after=JSON.parse(JSON.stringify(f.state.aiBrains[f.enemy.id]));
assert.deepEqual(after.lastKnownTarget,observed.lastKnownTarget);
console.log(JSON.stringify({passed:true,scope:"Actual updateRegularEnemy hearing → native paused neutralization → resumed perception",before:observed,after},null,2));
