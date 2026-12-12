import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build, stop } from "/workspace/scratch/5909d0da3cca/yautja-vocalisations-v282/node_modules/esbuild/lib/main.js";

const root = "/workspace/scratch/5909d0da3cca/yautja-vocalisations-v282/";
const source = execFileSync("git", ["show", "e719cf69027e59c325f28a698e73173767bb84b3:app/game/HuntCanvas.tsx"], { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, makeEnemy, damageEnemy, activateGearSlot, stepGame,
    riteContextV77, syncCarcassTransportV112, snapshot, manageNativeHuntDeviceV276,
    hitHuntDeviceV275,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {startHuntRiteV77} from './systems/ritesOfHuntV77';
  export function decodeCarriedMimicryV282(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(root + "package.json"),
  TextEncoder, TextDecoder, performance,
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));

/** A real native lethal contact admits the body. The fixture only removes
 * unrelated terrain/hostiles; carrying, paid deployment and clocks are native. */
function fixture(trigger = "repeat") {
  const save = m.defaultSave("2026-12-10T16:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = ["audio-decoy", "snare"];
  save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, ...save.loadout.gearIds])];
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 7, save.exploration);
  state.phase = "tracking"; state.paused = false; state.elapsed = 1; state.huntRites.elapsed = 1;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  Object.assign(state.player, { x: 1100, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, grounded: true, climbing: false,
    facing: 1, aiming: false, velocityX: 0, velocityY: 0, weaponCooldown: 0, invulnerability: 0 });
  const enemy = m.makeEnemy("carried-body-v282", "colonial-marine", mission.id,
    state.player.x + 30, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: state.player.x + state.player.width / 2 + 38 - enemy.width / 2,
    y: state.world.floorY - enemy.height, health: 80, maxHealth: 80, scanned: true, active: true });
  state.enemies.push(enemy); m.damageEnemy(state, mission, enemy, 80, "melee");
  const corpse = state.huntRites.corpses.find(row => row.id === enemy.id);
  assert.ok(corpse); assert.equal(corpse.protectedPrey, false);
  Object.assign(state.mimicryProgramV275["audio-decoy"], { clipId: "yautja-roar", trigger, placement: "corpse" });
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  return { save, mission, state, input, bodyId: corpse.id, initialCharges: state.arsenal.slots[0].charges };
}
function tick(f, count = 1) {
  for (let index = 0; index < count; index++) m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory,
    f.save.appearance, "hunter", f.input, 1 / 60, () => {});
}
const body = f => f.state.huntRites.corpses.find(row => row.id === f.bodyId);
const lure = f => f.state.traps.find(row => row.mimicryV275?.anchor?.corpseId === f.bodyId);
function attach(f) {
  m.activateGearSlot(f.state, 0); tick(f, 40);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
  assert.ok(lure(f)); assert.equal(lure(f).mimicryV275.placement, "corpse");
  return lure(f).id;
}
function rite(f, action) {
  const result = m.startHuntRiteV77(f.state.huntRites, f.bodyId, action, m.riteContextV77(f.state));
  assert.equal(result.accepted, true, result.message);
  f.state.huntRites = result.state;
  if (result.state.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
  m.syncCarcassTransportV112(f.state);
}
function anchored(f, deviceId) {
  const device = lure(f); assert.ok(device, "the already-paid attached lure remains on the carried corpse");
  assert.equal(device.id, deviceId);
  assert.equal(device.x, body(f).x + device.mimicryV275.anchor.offsetX);
  assert.equal(device.y, body(f).y + device.mimicryV275.anchor.offsetY);
  assert.deepEqual(plain(device.mimicryV275.destination), { x: device.x, y: device.y });
  for (const noise of f.state.noiseEvents.filter(row => row.decoyDeviceId === deviceId)) {
    assert.equal(noise.x, device.x); assert.equal(noise.y, device.y);
  }
  return device;
}
function roundTrip(f) {
  const encoded = m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0);
  assert.ok(encoded);
  const decoded = m.decodeCarriedMimicryV282(JSON.stringify(encoded)); assert.ok(decoded, "native checkpoint accepts the actual carried body and device");
  f.state = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  f.state.paused = false;
}

test("native carry, keyboard movement, turn and drop preserve the paid body lure and its current acoustic anchor", () => {
  const f = fixture(), id = attach(f), original = plain(lure(f).mimicryV275);
  assert.equal(original.pulseSerial, 1);
  rite(f, "carry"); assert.equal(f.state.huntRites.carryingCorpseId, f.bodyId);
  const oldX = body(f).x;
  f.input.keyboardHeld.add("right"); tick(f, 8);
  assert.ok(body(f).x > oldX, "the native corpse transport actually moved the body");
  let device = anchored(f, id); assert.equal(device.mimicryV275.pulseSerial, original.pulseSerial);
  assert.ok(device.mimicryV275.playbackRemainingSeconds < original.playbackRemainingSeconds);
  assert.ok(Math.abs(device.mimicryV275.playbackRemainingSeconds - original.playbackRemainingSeconds +
    f.state.elapsed - original.lastSteppedAtSeconds) < 1e-8, "transport does not advance playback a second time");
  f.input.keyboardHeld.delete("right"); f.input.keyboardHeld.add("left"); tick(f, 8);
  device = anchored(f, id); assert.equal(f.state.player.facing, -1);
  assert.equal(device.mimicryV275.pulseSerial, original.pulseSerial);
  f.state.paused = true;
  const frozen = plain({ device, body: body(f), elapsed: f.state.elapsed, noises: f.state.noiseEvents });
  m.syncCarcassTransportV112(f.state); m.syncCarcassTransportV112(f.state); tick(f, 4);
  assert.deepEqual(plain({ device: lure(f), body: body(f), elapsed: f.state.elapsed, noises: f.state.noiseEvents }), frozen);
  f.state.paused = false;
  f.input.keyboardHeld.clear(); rite(f, "drop"); tick(f);
  assert.equal(f.state.huntRites.carryingCorpseId, null); anchored(f, id);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
  assert.equal(f.state.arsenal.sequence, 1);
});

test("a cold native archive preserves carrying, the original pulse and paid identity without queued playback replay", () => {
  const f = fixture(), id = attach(f); rite(f, "carry");
  f.input.keyboardHeld.add("right"); tick(f, 6); f.input.keyboardHeld.clear();
  const device = anchored(f, id), before = plain(device), position = plain(body(f));
  roundTrip(f);
  assert.equal(f.state.huntRites.carryingCorpseId, f.bodyId);
  assert.deepEqual(plain(body(f)), position);
  assert.deepEqual(plain(lure(f)), before);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "resuming a partly consumed call never queues it again");
  f.input.keyboardHeld.add("left"); tick(f, 4); anchored(f, id);
  assert.equal(lure(f).mimicryV275.pulseSerial, before.mimicryV275.pulseSerial);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
});

test("occupied hands still block new placement and management; after dropping an unused lure refunds exactly once", () => {
  const f = fixture("proximity"), id = attach(f); rite(f, "carry"); tick(f, 160);
  anchored(f, id); assert.equal(lure(f).mimicryV275.pulseSerial, 0);
  assert.equal(f.state.arsenal.slots[0].cooldownRemainingSeconds, 0);
  m.activateGearSlot(f.state, 0);
  assert.equal(f.state.traps.length, 1); assert.equal(f.state.arsenal.sequence, 1);
  f.state.paused = true;
  const readout = m.snapshot(f.state, f.mission).mimicryDevicesV276.find(row => row.id === id);
  assert.equal(readout.recoverBlocker, "hands-busy"); assert.equal(readout.neutralizeBlocker, "hands-busy");
  assert.equal(m.manageNativeHuntDeviceV276(f.state, id, "recover"), false);
  assert.equal(m.manageNativeHuntDeviceV276(f.state, id, "neutralize"), false);
  f.state.paused = false; rite(f, "drop"); tick(f); f.state.paused = true;
  assert.equal(m.manageNativeHuntDeviceV276(f.state, id, "recover"), true);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges);
  roundTrip(f); f.state.paused = true;
  assert.equal(f.state.traps.length, 0); assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges);
  assert.equal(m.manageNativeHuntDeviceV276(f.state, id, "recover"), false);
});

test("physical contact destroys the same carried speaker without refund or resurrection on transport and resume", () => {
  const f = fixture(), id = attach(f); rite(f, "carry"); tick(f, 4);
  const device = anchored(f, id);
  assert.ok(f.state.noiseEvents.some(row => row.decoyDeviceId === id));
  const contact = m.hitHuntDeviceV275(f.state, { x: device.x - 20, y: device.y }, { x: device.x + 20, y: device.y }, 2);
  assert.ok(contact); assert.equal(contact.y, device.y);
  assert.equal(lure(f), undefined);
  assert.equal(f.state.noiseEvents.some(row => row.decoyDeviceId === id), false);
  assert.equal(f.state.mimicryAudioEventsV275.some(row => row.deviceId === id), false);
  f.input.keyboardHeld.add("right"); tick(f, 4);
  assert.equal(f.state.huntRites.carryingCorpseId, f.bodyId);
  assert.equal(lure(f), undefined);
  roundTrip(f); tick(f);
  assert.equal(lure(f), undefined);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
});

test("a completed native body erasure still retires its attached lure and acoustic source after transport", () => {
  const f = fixture(), id = attach(f); rite(f, "carry"); tick(f, 4); anchored(f, id);
  rite(f, "drop"); rite(f, "erase");
  for (let index = 0; index < 180 && f.state.huntRites.operation; index++) tick(f);
  assert.equal(f.state.huntRites.operation, null);
  assert.equal(body(f).erased, true, "the real rite completed; this is not a hand-edited corpse flag");
  tick(f);
  assert.equal(lure(f), undefined);
  assert.equal(f.state.noiseEvents.some(row => row.decoyDeviceId === id), false);
  assert.equal(f.state.arsenal.slots[0].charges, f.initialCharges - 1);
});
