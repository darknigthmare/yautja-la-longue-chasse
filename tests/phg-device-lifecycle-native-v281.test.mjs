import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, activateGearSlot, updateHuntTraps, damageEnemy, hitHuntDeviceV275,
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
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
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

test("paused neutralization stops further AI hearing but preserves remembered contact and unrelated noise", () => {
  const f = fixture(), { device, noise } = emit(f), ordinary = unrelatedNoise(f);
  f.state.aiBrains[f.enemy.id].lastKnownTarget = { x: noise.x, y: noise.y };
  const memory = JSON.stringify(f.state.aiBrains);
  f.state.paused = true;
  assert.equal(m.manageNativeHuntDeviceV276(f.state, device.id, "neutralize"), true);
  assert.equal(f.state.noiseEvents.some(event => event.decoyDeviceId === device.id), false);
  assert.equal(m.heardBossAudioDecoys(f.state, noise).length, 0, "a new listener cannot hear a destroyed speaker");
  assert.equal(JSON.stringify(f.state.aiBrains), memory, "already heard information is not erased");
  assert.ok(f.state.noiseEvents.includes(ordinary));
  assert.equal(f.state.mimicryAudioEventsV275.length, 0);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
  const archive = decoded(f); assert.ok(archive);
  const resumed = m.restoreCheckpoint(f.state, archive.checkpoint, "resume");
  assert.equal(m.heardBossAudioDecoys(resumed, noise).length, 0);
});

test("a physical projectile contact removes the device noise before another actor perceives it", () => {
  const f = fixture(), { device, noise } = emit(f), ordinary = unrelatedNoise(f);
  assert.ok(m.hitHuntDeviceV275(f.state, { x: device.x - 40, y: device.y }, { x: device.x + 40, y: device.y }, 3));
  assert.equal(f.state.traps.length, 0);
  assert.equal(m.heardBossAudioDecoys(f.state, noise).length, 0);
  assert.ok(f.state.noiseEvents.includes(ordinary));
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
});

for (const removedBy of ["gap", "expired"]) test(`${removedBy} removes the ongoing call without refund or a phantom AI source`, () => {
  const f = fixture(), { device, noise } = emit(f);
  if (removedBy === "gap") f.state.world.pits = [{ id: "speaker-gap", x: device.x - 10, width: 20 }];
  else device.remainingSeconds = .01;
  tick(f, .02);
  assert.equal(f.state.traps.length, 0);
  assert.equal(m.heardBossAudioDecoys(f.state, noise).length, 0);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
});

test("a removed corpse anchor stops the lure while leaving the corpse and unrelated sound ledger intact", () => {
  const f = fixture();
  f.enemy.x = f.state.player.x + f.state.player.width / 2 + 55 - f.enemy.width / 2;
  m.damageEnemy(f.state, f.mission, f.enemy, f.enemy.health, "melee");
  const corpse = f.state.huntRites.corpses.find(item => item.id === f.enemy.id); assert.ok(corpse);
  f.state.mimicryProgramV275["audio-decoy"].placement = "corpse";
  const { noise } = emit(f), ordinary = unrelatedNoise(f);
  corpse.erased = true;
  tick(f, .02);
  assert.equal(f.state.traps.length, 0);
  assert.equal(m.heardBossAudioDecoys(f.state, noise).length, 0);
  assert.ok(f.state.noiseEvents.includes(ordinary));
  assert.ok(f.state.huntRites.corpses.includes(corpse));
});

test("a continuous recorded call follows its physical corpse speaker without resetting its pulse or creating another event", () => {
  const f = fixture();
  f.enemy.x = f.state.player.x + f.state.player.width / 2 + 55 - f.enemy.width / 2;
  m.damageEnemy(f.state, f.mission, f.enemy, f.enemy.health, "melee");
  const corpse = f.state.huntRites.corpses.find(item => item.id === f.enemy.id); assert.ok(corpse);
  f.state.mimicryProgramV275["audio-decoy"].placement = "corpse";
  const { noise } = emit(f);
  corpse.x += 32; corpse.y -= 9; tick(f, .05);
  const device = f.state.traps[0], current = f.state.noiseEvents.find(event => event.id === noise.id);
  assert.ok(current); assert.equal(current.x, device.x); assert.equal(current.y, device.y);
  assert.equal(current.createdAtSeconds, noise.createdAtSeconds);
  assert.equal(device.mimicryV275.pulseSerial, 1);
  assert.equal(f.state.noiseEvents.filter(event => event.id === noise.id).length, 1);
});

test("restoring an older archive drops its extinct programmable speaker but preserves legacy pulses and real footprints", () => {
  const f = fixture(), { device, noise } = emit(f), ordinary = unrelatedNoise(f);
  // This is the pre-fix state: the native speaker was removed, but its noise
  // remained serializable until its original recording window elapsed.
  f.state.traps = [];
  const legacy = { ...noise, id: "old-decoy-pulse-20", decoyDeviceId: "old-decoy", durationSeconds: .65 };
  f.state.noiseEvents.push(legacy);
  const archive = decoded(f); assert.ok(archive, "the former shape remains a valid imported archive");
  const resumed = m.restoreCheckpoint(f.state, archive.checkpoint, "resume");
  assert.equal(resumed.noiseEvents.some(event => event.decoyDeviceId === device.id), false);
  assert.ok(resumed.noiseEvents.some(event => event.id === ordinary.id));
  assert.ok(resumed.noiseEvents.some(event => event.id === legacy.id));
  assert.equal(resumed.mimicryAudioEventsV275.length, 0);
});

test("the just-armed detector can be recovered before its first pulse and its exact receipt survives the native archive codec", () => {
  const f = fixture("motion-sensor");
  m.activateGearSlot(f.state, 0);
  // Follow exactly the native arc to physical landing without spending the
  // following arming interval in the same frame.
  tick(f, f.state.motionSensorsV275[0].flightDurationSeconds);
  let device = f.state.motionSensorsV275[0]; assert.ok(device); assert.equal(device.phase, "arming");
  // Advance exactly the remaining arming duration through the real integrator.
  const time = device.armingRemainingSeconds;
  const step = m.stepMotionDetectorV275(device, { deltaSeconds: time,
    elapsedSeconds: device.lastSteppedAtSeconds + 1, targets: [] });
  device = step.device;
  assert.equal(device.phase, "active"); assert.equal(device.pulseSerial, 0);
  f.state.motionSensorsV275 = [device];
  f.state.elapsed = device.lastSteppedAtSeconds; f.state.huntRites.elapsed = f.state.elapsed;
  f.state.player.x = device.x - f.state.player.width / 2;
  f.state.paused = true;
  assert.equal(m.manageNativeHuntDeviceV276(f.state, device.id, "recover"), true);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges);
  assert.equal(m.isHuntDeviceRecoveryLedgerV276(f.state.arsenal.recoveredDevicesV276,
    f.state.arsenal.sequence, f.state.elapsed), true);
  const archive = decoded(f); assert.ok(archive);
  const resumed = m.restoreCheckpoint(f.state, archive.checkpoint, "resume");
  assert.equal(resumed.motionSensorsV275.length, 0);
  assert.equal(resumed.arsenal.slots[0].charges, f.initialCharges);
  assert.equal(m.manageNativeHuntDeviceV276(resumed, device.id, "recover"), false);
});
