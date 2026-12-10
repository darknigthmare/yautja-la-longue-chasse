import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { nativeMimicryWriterModuleV276, nativeMimicryProgramActionV276 } from "./helpers/mimicry-native-writer-v276.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const [canvasSource, clientSource] = await Promise.all([
  readFile(root + "app/game/HuntCanvas.tsx", "utf8"), readFile(root + "app/game/GameClient.tsx", "utf8"),
]);
const writer = nativeMimicryWriterModuleV276(clientSource);
const built = await build({ stdin: { contents: canvasSource.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState,activateGearSlot,updateHuntTraps,captureCheckpoint,restoreCheckpoint,snapshot,
    serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint,manageNativeHuntDeviceV276};
  export {defaultSave,writeSaveWithStatus,loadSave,parseSaveImport,exportSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {tickArsenalRuntime} from './systems/arsenal';
  export {createMimicryProfileV276,resolveMimicryProgramV276} from './systems/mimicryProfileV276';
  export {createNativeMimicryWriterV276} from 'qa-native-mimicry-writer-v276';
  export function decodeNativeMimicryCheckpointV276(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
  ${nativeMimicryProgramActionV276(canvasSource)}
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
  plugins: [{ name: "native-campaign-writer", setup(builder) {
    builder.onResolve({ filter: /^qa-native-mimicry-writer-v276$/ }, () => ({ path: "writer", namespace: "qa" }));
    builder.onLoad({ filter: /.*/, namespace: "qa" }, () => ({ contents: writer, loader: "ts", resolveDir: root + "app/game" }));
  } }],
});
const loaded = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const owner = "2026-12-09T15:00:00.000Z";
function fixture(gearIds = ["audio-decoy", "snare"]) {
  const save = m.defaultSave(owner), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = gearIds;
  save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, ...gearIds])];
  const game = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  game.phase = "tracking"; game.paused = false; game.elapsed = 10; game.huntRites.elapsed = 10;
  game.world = { ...game.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  game.enemies = []; game.boss.active = false;
  game.insertion.patrolIds = []; game.insertion.alertedIds = []; game.insertion.companions = [];
  Object.assign(game.player, { x: 1000, y: game.world.floorY - game.player.height, previousY: game.world.floorY - game.player.height,
    grounded: true, climbing: false, facing: 1, aiming: true, velocityX: 0, velocityY: 0, weaponCooldown: 0, invulnerability: 0 });
  game.player.aimPoint = { x: 1030, y: game.world.floorY - 18 };
  game.mimicryProgramV275["audio-decoy"] = { clipId: "yautja-click", trigger: "proximity", placement: "ground" };
  game.mimicryProgramV275.snare = { clipId: "yautja-click", trigger: "proximity", placement: "ground" };
  return { save, mission, game };
}
function tick(f, delta) {
  f.game.elapsed += delta; f.game.huntRites.elapsed = f.game.elapsed;
  f.game.arsenal = m.tickArsenalRuntime(f.game.arsenal, delta);
  m.updateHuntTraps(f.game, delta);
}
function persistence(save) {
  const key = "mimicry-v276", disk = new Map(); let fail = false, loseRead = false;
  const storage = { get length() { return disk.size; }, key: index => [...disk.keys()][index] ?? null,
    getItem: name => { if (loseRead && name === key) { loseRead = false; throw Error("QA confirmation read"); } return disk.get(name) ?? null; },
    setItem: (name, value) => { if (fail && name === key) throw Error("QA quota refusal"); disk.set(name, value); },
    removeItem: name => disk.delete(name), clear: () => disk.clear() };
  const seeded = m.writeSaveWithStatus(save, storage, key); assert.equal(seeded.persisted, true, seeded.failure);
  const ref = { current: seeded.save }, writeAttemptRef = { current: null }, failures = [];
  const commit = m.createNativeMimicryWriterV276({ owner: save.createdAt, storage, key, saveRef: ref, writeAttemptRef,
    setSave: next => { ref.current = next; }, setSaveFailure: failure => failures.push(failure) });
  return { storage, key, ref, commit, writeAttemptRef, failures, set refuse(value) { fail = value; },
    confirmReadFailure() {
      const original = storage.setItem;
      storage.setItem = (name, value) => { original(name, value); if (name === key) { loseRead = true; storage.setItem = original; } };
    } };
}
function program(f, writer) {
  const pendingRef = { current: null }, errors = [], ui = [];
  f.game.paused = true;
  return { pendingRef, errors, ui, apply: m.createNativeMimicryProgramActionV276({ game: f.game, mission: f.mission,
    writer, pendingRef, setError: error => errors.push(error), setUi: value => ui.push(value) }) };
}

test("native campaign writer and pause action retain the active program after a refused write, then retry it", () => {
  const f = fixture(), durable = persistence(f.save), action = program(f, durable.commit);
  const previous = plain(f.game.mimicryProgramV275);
  const requested = { ...previous, "audio-decoy": { clipId: "yautja-roar", trigger: "repeat", placement: "ground" } };
  durable.refuse = true; action.apply(requested);
  assert.deepEqual(plain(f.game.mimicryProgramV275), previous);
  assert.equal(action.pendingRef.current["audio-decoy"].clipId, "yautja-roar");
  assert.match(action.errors.at(-1), /non confirmé/);
  assert.equal(durable.ref.current.mimicryProfileV276, undefined);
  durable.refuse = false; action.apply(action.pendingRef.current);
  assert.equal(action.pendingRef.current, null);
  assert.equal(action.errors.at(-1), null);
  assert.equal(f.game.mimicryProgramV275["audio-decoy"].clipId, "yautja-roar");
  assert.equal(m.loadSave(durable.storage, durable.key).mimicryProfileV276.program["audio-decoy"].clipId, "yautja-roar");
});

test("an accepted primary with lost read confirmation is reconciled by the production callback", () => {
  const f = fixture(), durable = persistence(f.save), action = program(f, durable.commit);
  const requested = { ...plain(f.game.mimicryProgramV275), snare: { clipId: "yautja-roar", trigger: "armed", placement: "ground" } };
  durable.confirmReadFailure(); action.apply(requested);
  assert.equal(f.game.mimicryProgramV275.snare.clipId, "yautja-click");
  assert.ok(durable.writeAttemptRef.current);
  action.apply(action.pendingRef.current);
  assert.equal(durable.writeAttemptRef.current, null);
  assert.equal(f.game.mimicryProgramV275.snare.clipId, "yautja-roar");
  assert.equal(durable.ref.current.mimicryProfileV276.program.snare.clipId, "yautja-roar");
});

test("profile export/import and a fresh hunt retain confirmed choices without reprogramming the checkpoint device", () => {
  const f = fixture(); m.activateGearSlot(f.game, 0); tick(f, .7);
  const savedWorld = m.captureCheckpoint(f.game);
  const durable = persistence(f.save), action = program(f, durable.commit);
  action.apply({ ...plain(f.game.mimicryProgramV275), "audio-decoy": { clipId: "yautja-roar", trigger: "repeat", placement: "corpse" } });
  const imported = m.parseSaveImport(m.exportSave(durable.ref.current));
  assert.equal(imported.failure, null);
  const profile = imported.save.mimicryProfileV276;
  const fresh = fixture().game;
  fresh.mimicryProgramV275 = m.resolveMimicryProgramV276({ mode: "new", profile, availableClipIds: fresh.mimicryAvailableClipIdsV275 });
  assert.equal(fresh.mimicryProgramV275["audio-decoy"].placement, "corpse");
  const retried = m.restoreCheckpoint(f.game, savedWorld, "retry");
  retried.mimicryProgramV275 = m.resolveMimicryProgramV276({ mode: "retry", profile,
    currentProgram: f.game.mimicryProgramV275, checkpointProgram: savedWorld.mimicryProgramV275, availableClipIds: retried.mimicryAvailableClipIdsV275 });
  assert.equal(retried.mimicryProgramV275["audio-decoy"].clipId, "yautja-roar");
  assert.equal(retried.traps[0].mimicryV275.configuration.clipId, "yautja-click");
  const resumed = m.restoreCheckpoint(f.game, savedWorld, "resume");
  resumed.mimicryProgramV275 = m.resolveMimicryProgramV276({ mode: "resume", profile,
    checkpointProgram: savedWorld.mimicryProgramV275, availableClipIds: resumed.mimicryAvailableClipIdsV275 });
  assert.equal(resumed.mimicryProgramV275["audio-decoy"].clipId, "yautja-roar", "latest confirmed choice survives an older world checkpoint");
  assert.equal(resumed.traps[0].mimicryV275.configuration.clipId, "yautja-click");
  assert.equal(resumed.mimicryAudioEventsV275.length, 0);
});

test("campaign codec rejects a foreign owner or future profile and accepts an older campaign without one", () => {
  const f = fixture(), context = { owner, availableClipIds: ["yautja-click", "yautja-roar"] };
  const profile = m.createMimicryProfileV276(f.game.mimicryProgramV275, context);
  assert.equal(m.parseSaveImport(JSON.stringify({ ...f.save, mimicryProfileV276: { ...profile, owner: "2026-12-10T00:00:00.000Z" } })).failure, "invalid-save");
  assert.equal(m.parseSaveImport(JSON.stringify({ ...f.save, mimicryProfileV276: { ...profile, version: 2 } })).failure, "future-version");
  assert.equal(m.parseSaveImport(m.exportSave(f.save)).failure, null);
});

test("real slot deployment and paused collection refund once with the exact native cooldown and no replay after restore", () => {
  const f = fixture(), initial = f.game.arsenal.slots[0].charges;
  m.activateGearSlot(f.game, 0); tick(f, .7); f.game.paused = true;
  const id = f.game.traps[0].id, cooldown = f.game.arsenal.slots[0].cooldownRemainingSeconds;
  const before = JSON.stringify({ traps: f.game.traps, arsenal: f.game.arsenal, elapsed: f.game.elapsed });
  const ui = m.snapshot(f.game, f.mission);
  assert.equal(ui.mimicryDevicesV276[0].canRecover, true);
  assert.equal(JSON.stringify({ traps: f.game.traps, arsenal: f.game.arsenal, elapsed: f.game.elapsed }), before, "UI readout does not step a device");
  assert.equal(m.manageNativeHuntDeviceV276(f.game, id, "recover"), true);
  assert.equal(f.game.arsenal.slots[0].charges, initial);
  assert.equal(f.game.arsenal.slots[0].cooldownRemainingSeconds, cooldown);
  assert.equal(m.manageNativeHuntDeviceV276(f.game, id, "recover"), false);
  const encoded = m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.game), 0);
  assert.ok(encoded);
  const restored = m.decodeNativeMimicryCheckpointV276(JSON.stringify(encoded)); assert.ok(restored);
  const resumed = m.restoreCheckpoint(f.game, restored.checkpoint, "resume");
  assert.equal(resumed.traps.length, 0);
  assert.equal(resumed.mimicryAudioEventsV275.length, 0);
  assert.equal(resumed.arsenal.slots[0].charges, initial);
});

test("native actor distance and actual solid geometry block collection without spending or refunding", () => {
  const f = fixture(); m.activateGearSlot(f.game, 0); tick(f, .7); f.game.paused = true;
  const device = f.game.traps[0], charges = f.game.arsenal.slots[0].charges;
  const originalX = f.game.player.x;
  f.game.player.x -= 200;
  assert.equal(m.manageNativeHuntDeviceV276(f.game, device.id, "recover"), false);
  f.game.player.x = originalX;
  f.game.world.platforms.push({ id: "collection-wall", x: (f.game.player.x + f.game.player.width / 2 + device.x) / 2,
    y: 0, width: 5, height: f.game.world.floorY, collision: "solid" });
  assert.equal(m.manageNativeHuntDeviceV276(f.game, device.id, "recover"), false);
  assert.equal(m.snapshot(f.game, f.mission).mimicryDevicesV276[0].recoverBlocker, "blocked");
  assert.equal(f.game.arsenal.slots[0].charges, charges);
  assert.equal(f.game.traps.length, 1);
});

test("native neutralization removes a triggered lure and its queued audio without a refund", () => {
  const f = fixture(); f.game.mimicryProgramV275["audio-decoy"].trigger = "repeat";
  m.activateGearSlot(f.game, 0); tick(f, .7); f.game.paused = true;
  assert.equal(f.game.traps[0].mimicryV275.pulseSerial, 1);
  assert.ok(f.game.mimicryAudioEventsV275.length);
  const id = f.game.traps[0].id, charges = f.game.arsenal.slots[0].charges;
  assert.equal(m.manageNativeHuntDeviceV276(f.game, id, "recover"), false);
  assert.equal(m.manageNativeHuntDeviceV276(f.game, id, "neutralize"), true);
  assert.equal(f.game.arsenal.slots[0].charges, charges);
  assert.equal(f.game.mimicryAudioEventsV275.length, 0);
});

test("a sensor-only loadout exposes its native management readout and cannot renew a used battery", () => {
  const f = fixture(["motion-sensor", "netgun"]);
  m.activateGearSlot(f.game, 0); tick(f, 1); tick(f, 1); f.game.paused = true;
  const device = f.game.motionSensorsV275[0]; assert.ok(device);
  const ui = m.snapshot(f.game, f.mission);
  assert.equal(ui.mimicryDevicesV276[0].kind, "motion-sensor");
  assert.equal(ui.mimicryDevicesV276[0].recoverBlocker, "used");
  const charges = f.game.arsenal.slots[0].charges;
  assert.equal(m.manageNativeHuntDeviceV276(f.game, device.id, "recover"), false);
  assert.equal(m.manageNativeHuntDeviceV276(f.game, device.id, "neutralize"), true);
  assert.equal(f.game.motionSensorsV275.length, 0);
  assert.equal(f.game.arsenal.slots[0].charges, charges);
});
