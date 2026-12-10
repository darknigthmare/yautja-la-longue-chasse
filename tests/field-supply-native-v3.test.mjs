import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, activateGearSlot, updateFieldGadgetsV1, damageEnemy, stepGame, resultFor,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {createTrackMark} from './systems/huntSystems';
  export {enemyTrophyGameplayForEnemyId} from './enemyTrophyGameplayV18';
  export {activeHuntSnapshotChecksum} from './systems/activeHuntSave';
  export * from './systems/fieldSupplyV3';
  export * from './fieldSupplyCampaignV3';
  export function decodeFieldSupplyCheckpointJson(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const S = "wolf-trace-syringe", C = "wolf-cleaner";
const OWNER = "2026-12-08T14:00:00.000Z", RUN = "native-field-supply-v3:1";
const ok = result => { assert.equal(result.ok, true, result.message ?? result.reason); return result; };
const charges = state => plain(state.arsenal.slots.map(slot => slot.charges));

/** Real campaign departure, game factory, contact bridge, death/trophy registry,
 * archive and return. Synthetic quiet geometry isolates resource accounting. */
function nativeFixture(amounts = [1, 1], { legacy = false, gearIds = [S, C] } = {}) {
  const save = m.defaultSave(OWNER), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = gearIds;
  save.inventory.unlockedGearIds.push(S, C);
  save.inventory.gearUpgrades[S] = 0; save.inventory.gearUpgrades[C] = 0;
  let flight;
  if (!legacy) {
    save.fieldSupplyV3 = ok(m.campaignFieldSupplyStateV3(save)).state;
    save.fieldSupplyV3.supplies[S] = amounts[0]; save.fieldSupplyV3.supplies[C] = amounts[1];
    const departure = ok(m.prepareCampaignFieldSupplyV3(save, RUN, mission.id));
    save.fieldSupplyV3 = departure.state; flight = departure.flight;
  }
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 1, save.exploration, undefined, RUN, undefined, null, undefined, [], 1, undefined, flight);
  state.phase = "tracking"; state.paused = false; state.elapsed = 10;
  state.huntRites.elapsed = state.elapsed;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.player.x = 200; state.player.y = state.world.floorY - state.player.height;
  state.player.previousY = state.player.y; state.player.grounded = true; state.player.climbing = false;
  state.player.velocityX = 0; state.player.velocityY = 0; state.player.weaponCooldown = 0;
  state.player.attackFlash = 0; state.player.invulnerability = 0; state.player.maskOn = true;
  const enemy = state.enemies.find(candidate => m.enemyTrophyGameplayForEnemyId(candidate.archetype)) ?? state.enemies[0];
  assert.ok(enemy, "the native mission creates a real prey");
  Object.assign(enemy, { active: true, alive: true, health: 100, maxHealth: 100, scanned: false,
    x: state.player.x + 450, y: state.world.floorY - enemy.height,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  const f = { save, mission, state, enemy, input, flight, configuration: flight ? { fieldSupplyFlightV3: flight } : {} };
  addTrack(f); return f;
}
function addTrack(f) {
  f.state.tracks.push({ ...m.createTrackMark({ id: "supplies-real-prey-footprint", sourceId: f.enemy.id,
    position: { x: f.state.player.x + f.state.player.width / 2 + 30, y: f.state.world.floorY }, facing: 1,
    velocityX: 120, elapsedSeconds: f.state.elapsed - 1,
    surface: { id: "supplies-native-mud", x: 0, y: f.state.world.floorY, width: f.state.world.width, height: 24,
      material: "mud", footprintPersistenceSeconds: 100, scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } }),
  ownerId: f.enemy.id, ownerLabel: "Piste constatée", ownerSpecies: "beast", strideIndex: 1 });
}
function contact(f, slot) {
  m.activateGearSlot(f.state, slot);
  assert.ok(f.state.fieldGadgetsV1?.operation, f.state.message);
  const before = charges(f.state);
  f.state.elapsed = f.state.fieldGadgetsV1.operation.completesAt;
  m.updateFieldGadgetsV1(f.state);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
  assert.equal(f.state.arsenal.slots[slot].charges, before[slot] - 1);
}
function killRealPrey(f) {
  f.state.tracks = [];
  f.enemy.x = f.state.player.x + f.state.player.width / 2 + 30 - f.enemy.width / 2;
  m.damageEnemy(f.state, f.mission, f.enemy, f.enemy.health, "melee");
  const corpse = f.state.huntRites.corpses.find(candidate => candidate.id === f.enemy.id);
  assert.ok(corpse, "native damage registers the physical corpse");
  const drop = f.state.regularTrophyDrops.find(candidate => candidate.enemyRuntimeId === f.enemy.id);
  assert.ok(drop, "the prey's native trophy remains independently owned"); drop.collected = true;
  return corpse;
}
function archive(checkpoint) {
  const serialized = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(serialized, "serialize with a fresh checksum to reach semantic validation");
  return m.decodeFieldSupplyCheckpointJson(JSON.stringify(serialized));
}
function editedArchive(checkpoint, edit) {
  const serialized = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(serialized);
  const raw = plain(serialized);
  edit(raw.checkpoint);
  raw.checksum = m.activeHuntSnapshotChecksum(JSON.stringify(raw.checkpoint));
  return m.decodeFieldSupplyCheckpointJson(JSON.stringify(raw));
}
const result = (f, outcome = "success") => m.resultFor(f.state, f.mission, "hunter", outcome);

test("native departure uses the exact 1/0 depot doses and deep-copies the frozen flight", () => {
  const f = nativeFixture([1, 0]);
  assert.deepEqual(charges(f.state), [1, 0]);
  assert.deepEqual(plain(f.state.arsenal.slots.map(slot => slot.maxCharges)), [3, 2]);
  assert.deepEqual(plain(f.save.fieldSupplyV3.supplies), { [S]: 0, [C]: 0 });
  assert.deepEqual(plain(f.state.fieldSupplyFlightV3), plain(f.flight));
  const seed = plain(f.state.fieldSupplyFlightV3);
  f.flight.slots[0].charges = 0; f.flight.lease.runId = "caller-mutated";
  assert.deepEqual(plain(f.state.fieldSupplyFlightV3), seed, "caller edits cannot change the live departure contract");
  m.activateGearSlot(f.state, 1);
  assert.equal(f.state.fieldGadgetsV1?.operation ?? null, null);
  assert.deepEqual(charges(f.state), [1, 0]);
});

test("native sample and real-corpse cleanup debit only the actual carried doses once", () => {
  const f = nativeFixture();
  assert.deepEqual(charges(f.state), [1, 1]);
  contact(f, 0); assert.deepEqual(charges(f.state), [0, 1]);
  assert.equal(f.state.fieldGadgetsV1.sample.signature, `owner:${f.enemy.id}`);
  const corpse = killRealPrey(f), kills = f.state.kills;
  contact(f, 1); assert.deepEqual(charges(f.state), [0, 0]);
  assert.equal(f.state.huntRites.corpses.find(body => body.id === corpse.id).erased, true);
  for (let repeat = 0; repeat < 3; repeat++) m.updateFieldGadgetsV1(f.state);
  assert.deepEqual(charges(f.state), [0, 0]); assert.equal(f.state.kills, kills);
  assert.equal(f.state.huntRites.completedEventIds.filter(id => id === `erase:${corpse.id}`).length, 1);
  assert.deepEqual(plain(f.state.fieldSupplyFlightV3.slots.map(slot => slot.charges)), [1, 1], "the seed is not another spending counter");
});

test("native checkpoint, serialization and resume preserve the same lease and spent doses", () => {
  const f = nativeFixture([2, 1]); contact(f, 0);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  assert.deepEqual(plain(checkpoint.fieldSupplyFlightV3), plain(f.flight));
  const decoded = archive(checkpoint); assert.ok(decoded);
  const expectedFlight = plain(f.flight), expectedCharges = charges(f.state);
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(resumed.paused, true);
  assert.deepEqual(charges(resumed), expectedCharges);
  assert.deepEqual(plain(resumed.fieldSupplyFlightV3), expectedFlight);
  resumed.fieldSupplyFlightV3.slots[0].charges = 0;
  assert.deepEqual(plain(decoded.checkpoint.fieldSupplyFlightV3), expectedFlight);
  assert.deepEqual(plain(checkpoint.fieldSupplyFlightV3), expectedFlight);
});

test("native archive rejects replenished doses, invalid seed versions and uncarried field gear", () => {
  const f = nativeFixture([1, 0]), checkpoint = m.captureCheckpoint(f.state, "resume");
  for (const edit of [
    value => { value.arsenal.slots[0].charges = 2; },
    value => { value.arsenal.slots[1].charges = 1; },
    value => { value.fieldSupplyFlightV3.version = 4; },
    value => { value.fieldSupplyFlightV3.slots[0].maxCharges = 100; },
    value => { value.arsenal.slots[0].gearId = "motion-sensor"; },
  ]) {
    assert.equal(editedArchive(checkpoint, edit), null);
  }
  const noFields = nativeFixture([0, 0], { gearIds: ["motion-sensor", "audio-decoy"] });
  assert.equal(noFields.flight.slots.length, 0);
  assert.equal(editedArchive(m.captureCheckpoint(noFields.state, "resume"), value => {
    value.arsenal.slots[0] = { ...value.arsenal.slots[0], gearId: S, maxCharges: 3, charges: 1 };
  }), null, "new field gear cannot appear under an empty departure contract");
});

test("native restore refuses a plausible foreign or modified flight and deletion cannot downgrade a V3 hunt", () => {
  const f = nativeFixture([1, 0]), checkpoint = m.captureCheckpoint(f.state, "resume");
  const before = charges(f.state), beforeFlight = plain(f.state.fieldSupplyFlightV3);
  for (const edit of [
    value => { value.fieldSupplyFlightV3.lease.runId = "another-run"; },
    value => { value.fieldSupplyFlightV3.lease.ownerCreatedAt = "another-owner"; },
    value => { value.fieldSupplyFlightV3.slots[0].charges = 2; },
    value => { delete value.fieldSupplyFlightV3; },
  ]) {
    const foreign = plain(checkpoint); edit(foreign);
    const restored = m.restoreCheckpoint(f.state, foreign, "resume");
    assert.equal(restored.paused, true);
    assert.deepEqual(charges(restored), before);
    assert.deepEqual(plain(restored.fieldSupplyFlightV3), beforeFlight);
    assert.match(restored.message, /consommables|dotation|reprise refusée/i);
  }
});

test("historical native hunts and checkpoints retain their V1 charges and produce no invented supply report", () => {
  const f = nativeFixture([0, 0], { legacy: true });
  assert.equal(f.state.fieldSupplyFlightV3, undefined);
  assert.deepEqual(charges(f.state), [3, 2]);
  contact(f, 0);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  assert.equal(checkpoint.fieldSupplyFlightV3, undefined);
  const decoded = archive(checkpoint); assert.ok(decoded);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(charges(restored), [2, 2]);
  assert.equal(result({ ...f, state: restored }).fieldSupplyV3, undefined);
});

test("native retry rewinds only the frozen sortie allotment, never the default gadget capacity or depot", () => {
  const f = nativeFixture([1, 1]);
  const insertion = m.captureCheckpoint(f.state, "retry"), ledger = plain(f.save.fieldSupplyV3);
  contact(f, 0); assert.deepEqual(charges(f.state), [0, 1]);
  const retry = m.restoreCheckpoint(f.state, insertion, "retry");
  assert.deepEqual(charges(retry), [1, 1]);
  assert.deepEqual(plain(retry.fieldSupplyFlightV3), plain(f.flight));
  assert.deepEqual(plain(f.save.fieldSupplyV3), ledger);
  const repeated = ok(m.prepareCampaignFieldSupplyV3(f.save, RUN, f.mission.id));
  assert.deepEqual(plain(repeated.flight), plain(f.flight));
  assert.deepEqual(plain(repeated.state), ledger, "a repeated departure cannot debit or grant the same allotment twice");
});

test("native success, abandonment and failure report real unused doses and settle once", () => {
  for (const [outcome, supplyOutcome] of [["success", "extracted"], ["abandoned", "abandoned"], ["failed", "failed"]]) {
    const f = nativeFixture([2, 1]); contact(f, 0);
    const completed = result(f, outcome);
    assert.ok(completed.fieldSupplyV3);
    assert.equal(completed.fieldSupplyV3.outcome, supplyOutcome);
    assert.deepEqual(plain(completed.fieldSupplyV3.lease), plain(f.flight.lease));
    assert.deepEqual(plain(completed.fieldSupplyV3.slots.map(slot => slot.charges)), [1, 1]);
    const settled = ok(m.settleCampaignFieldSupplyV3(f.save, f.configuration, completed));
    assert.deepEqual(plain(settled.state.supplies), { [S]: 1, [C]: 1 });
    const replay = ok(m.settleCampaignFieldSupplyV3({ ...f.save, fieldSupplyV3: settled.state }, f.configuration, completed));
    assert.equal(replay.repeated, true); assert.deepEqual(plain(replay.state), plain(settled.state));
    completed.fieldSupplyV3.slots[0].charges = 0;
    assert.equal(f.state.arsenal.slots[0].charges, 1, "the returned report owns no mutable native slot");
  }
});

test("native return rejects omitted report, surplus doses and gear not carried at departure", () => {
  const f = nativeFixture([1, 0]), completed = result(f), before = plain(f.save.fieldSupplyV3);
  for (const edit of [
    value => { delete value.fieldSupplyV3; },
    value => { value.fieldSupplyV3.slots[0].charges = 2; },
    value => { value.fieldSupplyV3.slots[1].charges = 1; },
    value => { value.fieldSupplyV3.slots[0].gearId = C; },
    value => { value.fieldSupplyV3.lease.runId = "new-run"; },
    value => { value.fieldSupplyV3.outcome = "abandoned"; },
  ]) {
    const invalid = plain(completed); edit(invalid);
    assert.equal(m.settleCampaignFieldSupplyV3(f.save, f.configuration, invalid).ok, false);
    assert.deepEqual(plain(f.save.fieldSupplyV3), before);
  }
});

test("native constructor refuses incompatible departure stock instead of falling back to free equipment", () => {
  const f = nativeFixture([1, 0]);
  for (const edit of [
    value => { value.version = 99; },
    value => { value.lease.missionId = "another-mission"; },
    value => { value.slots[0].charges = 4; },
    value => { value.slots = []; },
  ]) {
    const invalid = plain(f.flight); edit(invalid);
    assert.throws(() => m.makeGameState(f.mission, f.save.loadout, f.save.inventory, "hunter", f.save.appearance,
      false, false, 1, f.save.exploration, undefined, RUN, undefined, null, undefined, [], 1, undefined, invalid));
  }
});

test("mixed or absent field gadgets retain ordinary equipment stock and still close the sortie ledger", () => {
  for (const gearIds of [[S, "motion-sensor"], ["motion-sensor", C], ["motion-sensor", "audio-decoy"]]) {
    const f = nativeFixture([1, 0], { gearIds });
    for (const slot of f.state.arsenal.slots) {
      assert.equal(slot.charges, slot.gearId === S ? 1 : slot.gearId === C ? 0 : slot.maxCharges);
    }
    const completed = result(f, "abandoned");
    assert.ok(completed.fieldSupplyV3);
    assert.equal(completed.fieldSupplyV3.slots.length, f.flight.slots.length);
    const settled = ok(m.settleCampaignFieldSupplyV3(f.save, f.configuration, completed));
    assert.equal(settled.state.activeSortie, null);
    assert.deepEqual(plain(settled.state.supplies), { [S]: 1, [C]: 0 });
  }
});
