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
  export {makeGameState, activateGearSlot, updateFieldGadgetsV1, stepGame, damageEnemy, hurtPlayer,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {createTrackMark} from './systems/huntSystems';
  export {enemyTrophyGameplayForEnemyId} from './enemyTrophyGameplayV18';
  export {buildHuntFieldGadgetContextV1} from './huntFieldGadgetBridgeV1';
  export function decodeFieldCheckpointJson(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const SYRINGE = "wolf-trace-syringe", CLEANER = "wolf-cleaner";

/** Native factory, contact commands, damage/death, game loop and checkpoint
 * pipeline. The quiet test encounter removes unrelated hazards and movement;
 * it does not invent a corpse ledger or a different consumable reserve. */
function nativeFixture() {
  const save = m.defaultSave("2026-12-08T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = [SYRINGE, CLEANER];
  save.inventory.unlockedGearIds.push(SYRINGE, CLEANER);
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false; state.elapsed = 10;
  state.huntRites.elapsed = state.elapsed;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.player.x = 200; state.player.y = state.world.floorY - state.player.height;
  state.player.previousY = state.player.y; state.player.grounded = true; state.player.climbing = false;
  state.player.velocityX = 0; state.player.velocityY = 0; state.player.weaponCooldown = 0;
  state.player.attackFlash = 0; state.player.invulnerability = 0; state.player.maskOn = true;
  const enemy = state.enemies.find(candidate => m.enemyTrophyGameplayForEnemyId(candidate.archetype)) ?? state.enemies[0];
  assert.ok(enemy, "native mission supplies a real enemy");
  Object.assign(enemy, { active: true, alive: true, health: 100, maxHealth: 100, scanned: false,
    x: state.player.x + 450, y: state.world.floorY - enemy.height,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  const f = { save, mission, state, enemy, input };
  addTrack(f, "real-prey-footprint");
  return f;
}
function addTrack(f, id, sourceId = f.enemy.id, x = f.state.player.x + f.state.player.width / 2 + 30) {
  const state = f.state;
  const track = { ...m.createTrackMark({ id, sourceId, position: { x, y: state.world.floorY }, facing: 1,
    velocityX: 120, elapsedSeconds: state.elapsed - 1,
    surface: { id: "field-native-mud", x: 0, y: state.world.floorY, width: state.world.width,
      height: 24, material: "mud", footprintPersistenceSeconds: 100,
      scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0,
      footprintMultiplier: 1, scentMultiplier: 1 } }), ownerId: sourceId,
    ownerLabel: "Piste constatée", ownerSpecies: "beast", strideIndex: 1 };
  state.tracks.push(track);
  return track;
}
function begin(f, slot = 0) {
  m.activateGearSlot(f.state, slot);
  assert.ok(f.state.fieldGadgetsV1?.operation, f.state.announcement ?? f.state.message ?? "native contact starts");
  assert.equal(f.state.fieldGadgetsV1.operation.slotIndex, slot);
}
function tickTo(f, at) {
  f.state.elapsed = at;
  m.updateFieldGadgetsV1(f.state);
}
function finishContact(f) {
  const completesAt = f.state.fieldGadgetsV1.operation.completesAt;
  tickTo(f, completesAt);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
}
function frames(f, seconds) {
  for (let frame = 0; frame < Math.ceil(seconds * 60); frame++) {
    m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
  }
}
function killRealPrey(f, collected = true) {
  f.state.tracks = [];
  f.enemy.x = f.state.player.x + f.state.player.width / 2 + 30 - f.enemy.width / 2;
  m.damageEnemy(f.state, f.mission, f.enemy, f.enemy.health, "melee");
  const corpse = f.state.huntRites.corpses.find(candidate => candidate.id === f.enemy.id);
  assert.ok(corpse, "native damageEnemy registered the death proof and its real corpse");
  const drop = f.state.regularTrophyDrops.find(candidate => candidate.enemyRuntimeId === f.enemy.id);
  assert.ok(drop, `native prey ${f.enemy.archetype} carries a real trophy drop`);
  drop.collected = collected;
  return { corpse, drop };
}
function decode(checkpoint) {
  const serialized = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(serialized, "native serialization builds a bounded archive and checksum");
  return m.decodeFieldCheckpointJson(JSON.stringify(serialized));
}

test("native syringe commits one charge only after the full contact channel, without a projectile or phantom snare", () => {
  const f = nativeFixture(), charge = f.state.arsenal.slots[0].charges;
  const energy = f.state.player.energy, health = f.enemy.health;
  begin(f);
  const end = f.state.fieldGadgetsV1.operation.completesAt;
  assert.equal(f.state.arsenal.slots[0].charges, charge);
  assert.equal(f.state.fieldGadgetsV1.sample, null);
  tickTo(f, end - 0.001);
  assert.equal(f.state.arsenal.slots[0].charges, charge);
  assert.equal(f.state.noiseEvents.length, 0);
  tickTo(f, end);
  assert.equal(f.state.arsenal.slots[0].charges, charge - 1);
  assert.equal(f.state.fieldGadgetsV1.sample.signature, `owner:${f.enemy.id}`);
  assert.equal(f.state.fieldGadgetsV1.observations[0].traceId, "track:real-prey-footprint");
  assert.equal(f.state.noiseEvents.length, 1);
  for (let repeat = 0; repeat < 4; repeat++) m.updateFieldGadgetsV1(f.state);
  assert.equal(f.state.arsenal.slots[0].charges, charge - 1);
  assert.equal(f.state.noiseEvents.length, 1);
  assert.equal(f.state.traps.length, 0); assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.arsenal.activeEffects.length, 0);
  assert.equal(f.state.player.energy, energy); assert.equal(f.enemy.health, health);
  assert.equal(f.enemy.scanned, false); assert.equal(f.state.kills, 0);
});

test("real gear input and stepGame complete contact at the simulation clock rather than only through a direct unit adapter", () => {
  const f = nativeFixture(), charge = f.state.arsenal.slots[0].charges;
  f.input.pressed.add("gearOne"); frames(f, 1 / 60);
  assert.ok(f.state.fieldGadgetsV1?.operation);
  frames(f, 1.4);
  assert.ok(f.state.fieldGadgetsV1.operation);
  assert.equal(f.state.arsenal.slots[0].charges, charge);
  frames(f, 0.3);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
  assert.equal(f.state.arsenal.slots[0].charges, charge - 1);
  assert.ok(f.state.fieldGadgetsV1.sample); assert.equal(f.state.traps.length, 0);
});

test("native movement, damage, jumping and removing the equipped gadget interrupt without spending", () => {
  const scenarios = [
    ["movement", f => { f.input.keyboardHeld.add("right"); frames(f, 0.25); }],
    ["damage", f => { m.hurtPlayer(f.state, 7, f.mission); tickTo(f, f.state.elapsed + 0.1); }],
    ["jump", f => { f.input.pressed.add("jump"); frames(f, 1 / 60); }],
    ["unequip", f => { f.state.arsenal.slots[0].gearId = "motion-sensor"; tickTo(f, f.state.elapsed + 0.1); }],
  ];
  for (const [label, interrupt] of scenarios) {
    const f = nativeFixture(), charge = f.state.arsenal.slots[0].charges;
    begin(f); interrupt(f);
    assert.equal(f.state.fieldGadgetsV1.operation, null, label);
    assert.equal(f.state.fieldGadgetsV1.sample, null, label);
    assert.equal(f.state.arsenal.slots[0].charges, charge, label);
    assert.equal(f.state.traps.length, 0, label);
  }
});

test("switching native weapon slots interrupts the hand manipulation even without movement or damage", () => {
  const f = nativeFixture(), charge = f.state.arsenal.slots[0].charges, slot = f.state.player.activeWeaponSlot;
  begin(f); f.input.pressed.add("weaponNext"); frames(f, 1 / 60);
  assert.notEqual(f.state.player.activeWeaponSlot, slot);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
  assert.equal(f.state.arsenal.slots[0].charges, charge);
});

test("contact cancellation and switching to the other field gadget preserve both reserves and never enter generic trap deployment", () => {
  const f = nativeFixture(), before = f.state.arsenal.slots.map(slot => slot.charges);
  begin(f); m.activateGearSlot(f.state, 1);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
  begin(f, 1); m.activateGearSlot(f.state, 1);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
  assert.deepEqual(f.state.arsenal.slots.map(slot => slot.charges), before);
  assert.equal(f.state.traps.length, 0); assert.equal(f.state.arsenal.activeEffects.length, 0);
});

test("native pause freezes an incomplete contact through commands, direct update and the game loop", () => {
  const f = nativeFixture(); begin(f); tickTo(f, f.state.elapsed + 0.5);
  const before = plain(f.state.fieldGadgetsV1), arsenal = plain(f.state.arsenal), elapsed = f.state.elapsed;
  f.state.paused = true;
  m.activateGearSlot(f.state, 1); m.updateFieldGadgetsV1(f.state);
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 30, () => {});
  assert.equal(f.state.elapsed, elapsed);
  assert.deepEqual(plain(f.state.fieldGadgetsV1), before);
  assert.deepEqual(plain(f.state.arsenal), arsenal);
  f.state.paused = false; finishContact(f);
  assert.equal(f.state.arsenal.slots[0].charges, arsenal.slots[0].charges - 1);
});

test("native dissolvant erases an actual defeated body after its trophy, preserving death, loot, honor and rite ledger", () => {
  const f = nativeFixture(), { corpse } = killRealPrey(f), charge = f.state.arsenal.slots[1].charges;
  const enemy = plain(f.enemy), drops = plain(f.state.regularTrophyDrops);
  const scores = [f.state.honor, f.state.kills, f.state.huntRites.honorDelta, f.state.huntRites.awareness];
  begin(f, 1);
  assert.equal(f.state.fieldGadgetsV1.operation.targetId, `corpse:${corpse.id}`);
  finishContact(f);
  assert.equal(f.state.huntRites.corpses.find(body => body.id === corpse.id).erased, true);
  assert.equal(f.state.huntRites.completedEventIds.filter(id => id === `erase:${corpse.id}`).length, 1);
  assert.deepEqual(plain(f.enemy), enemy); assert.deepEqual(plain(f.state.regularTrophyDrops), drops);
  assert.deepEqual([f.state.honor, f.state.kills, f.state.huntRites.honorDelta, f.state.huntRites.awareness], scores);
  assert.equal(f.state.arsenal.slots[1].charges, charge - 1); assert.equal(f.state.traps.length, 0);
  assert.ok(decode(m.captureCheckpoint(f.state, "resume")), "cleaned native body still satisfies archive and rite validation");
});

test("uncollected trophies, protected prey, living targets and bosses refuse native cleanup before charging", () => {
  for (const protection of ["uncollected", "quest", "living", "boss"]) {
    const f = nativeFixture(), charge = f.state.arsenal.slots[1].charges;
    if (protection === "living") f.state.tracks = [];
    else if (protection === "boss") {
      f.state.tracks = []; f.state.enemies = [];
      f.state.boss.active = true; f.state.boss.x = f.state.player.x;
      m.damageEnemy(f.state, f.mission, f.state.boss, f.state.boss.health * 100, "melee");
      assert.equal(f.state.boss.alive, false);
    } else {
      const { corpse } = killRealPrey(f, protection !== "uncollected");
      if (protection === "quest") corpse.protectedPrey = true;
    }
    const before = plain({ enemies: f.state.enemies, boss: f.state.boss, drops: f.state.regularTrophyDrops, rites: f.state.huntRites });
    m.activateGearSlot(f.state, 1);
    assert.equal(f.state.fieldGadgetsV1?.operation ?? null, null, protection);
    assert.equal(f.state.arsenal.slots[1].charges, charge, protection);
    assert.deepEqual(plain({ enemies: f.state.enemies, boss: f.state.boss, drops: f.state.regularTrophyDrops, rites: f.state.huntRites }), before, protection);
    assert.equal(f.state.traps.length, 0, protection);
  }
  const f = nativeFixture(), { drop } = killRealPrey(f), charge = f.state.arsenal.slots[1].charges;
  begin(f, 1); drop.collected = false; finishContact(f);
  assert.equal(f.state.arsenal.slots[1].charges, charge, "trophy status is rechecked at completion");
  assert.equal(f.state.huntRites.corpses[0].erased, false);
});

test("native checkpoint deeply detaches observations and preserves exact spent charges through serialization and resume", () => {
  const f = nativeFixture(); begin(f); finishContact(f);
  const expected = plain(f.state.fieldGadgetsV1), charge = f.state.arsenal.slots[0].charges;
  const checkpoint = m.captureCheckpoint(f.state, "resume"), decoded = decode(checkpoint);
  assert.ok(decoded, "real archive validation accepts observed physical traces");
  assert.deepEqual(plain(decoded.checkpoint.fieldGadgetsV1), expected);
  f.state.fieldGadgetsV1.observations[0].x += 90;
  f.state.fieldGadgetsV1.sample.signature = "owner:changed";
  f.state.arsenal.slots[0].charges = 0;
  assert.deepEqual(plain(checkpoint.fieldGadgetsV1), expected);
  assert.equal(checkpoint.arsenal.slots[0].charges, charge);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.fieldGadgetsV1), expected);
  assert.equal(restored.arsenal.slots[0].charges, charge); assert.equal(restored.paused, true);
  restored.fieldGadgetsV1.observations[0].x += 100;
  assert.deepEqual(plain(decoded.checkpoint.fieldGadgetsV1), expected);
});

test("mid-channel native save resumes the remaining contact and cannot replay a successful debit or refill after depletion", () => {
  const f = nativeFixture(); f.state.arsenal.slots[0].charges = 1;
  begin(f); tickTo(f, f.state.elapsed + 0.6);
  const checkpoint = m.captureCheckpoint(f.state, "resume"), operation = plain(checkpoint.fieldGadgetsV1.operation);
  const decoded = decode(checkpoint); assert.ok(decoded);
  f.state = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(f.state.fieldGadgetsV1.operation), operation);
  assert.equal(f.state.arsenal.slots[0].charges, 1);
  f.state.world = { ...f.state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  f.state.paused = false; finishContact(f);
  assert.equal(f.state.arsenal.slots[0].charges, 0);
  const spent = decode(m.captureCheckpoint(f.state, "resume")); assert.ok(spent);
  f.state = m.restoreCheckpoint(f.state, spent.checkpoint, "resume"); f.state.paused = false;
  const noises = f.state.noiseEvents.length;
  m.updateFieldGadgetsV1(f.state); m.activateGearSlot(f.state, 0);
  assert.equal(f.state.arsenal.slots[0].charges, 0);
  assert.equal(f.state.noiseEvents.length, noises);
  f.state.fieldGadgetsV1 = undefined;
  m.activateGearSlot(f.state, 0);
  assert.equal(f.state.arsenal.slots[0].charges, 0, "creating a fresh observation state grants no consumable reserve");
  assert.equal(f.state.fieldGadgetsV1?.operation ?? null, null);
});

test("native archives reject an alien gadget run or a fabricated consumable stock even with a recomputed checksum", () => {
  const f = nativeFixture(); begin(f); finishContact(f);
  const checkpoint = m.captureCheckpoint(f.state, "resume"), before = plain(f.state.arsenal);
  const foreign = { ...checkpoint, fieldGadgetsV1: { ...plain(checkpoint.fieldGadgetsV1), runId: "another-hunt" } };
  assert.equal(decode(foreign), null);
  const refused = m.restoreCheckpoint(f.state, foreign, "resume");
  assert.equal(refused.paused, true); assert.match(refused.message, /reprise refusée/);
  assert.deepEqual(plain(refused.arsenal), before);
  const forgedArsenal = plain(checkpoint.arsenal); forgedArsenal.slots[0].charges = 999;
  assert.ok(decode({ ...checkpoint, arsenal: forgedArsenal }) === null, "fabricated stock must be rejected, never clamped/refilled");
});

test("native stock validation rejects fabricated capacity, fractional doses and duplicate slot identities", () => {
  const f = nativeFixture(); begin(f); finishContact(f);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  for (const [label, change] of [
    ["forged capacity", arsenal => { arsenal.slots[0].charges = 999; arsenal.slots[0].maxCharges = 999; }],
    ["fractional dose", arsenal => { arsenal.slots[0].charges = 0.5; }],
    ["negative dose", arsenal => { arsenal.slots[0].charges = -1; }],
    ["duplicate slot", arsenal => { arsenal.slots[1] = { ...arsenal.slots[0], slotIndex: 1 }; }],
  ]) {
    const arsenal = plain(checkpoint.arsenal); change(arsenal);
    assert.ok(decode({ ...checkpoint, arsenal }) === null, label);
  }
});
