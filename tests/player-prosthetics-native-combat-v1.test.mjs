import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, executeBossAttack, hurtPlayer, resultFor, captureCheckpoint, restoreCheckpoint,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint };
export { defaultSave, writeSaveWithStatus, loadSaveWithStatus } from './save';
export { MISSION_BY_ID } from './data';
export { requestHuntMeleeParry } from './systems/huntMeleeCombat';
export { selectWeaponMechanism, resolveWeaponModelGameplay } from './systems/weaponModelGameplay';
export * from './systems/playerProstheticsV1';
export * from './systems/playerProstheticsCombatV1';
export function decodeMedicalCheckpoint(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", logLevel: "silent",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"],
});
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  structuredClone, TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const owner = "2026-12-08T10:00:00.000Z";
const at = "2026-12-08T12:00:00.000Z";
const clone = value => JSON.parse(JSON.stringify(value));
const presence = { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true };
const context = { ownerCreatedAt: owner, now: at, clanMarks: 80, isBadBlood: false, presence };

/** Declared encounter setup; collision, parry, shield, Second Wind, checkpoint,
 * mission report, medical settlement and durable save are production code. */
function fixture(mode = "severe", enabled = true) {
  const save = m.defaultSave(owner), mission = m.MISSION_BY_ID["ruins-ancient-guardian"];
  save.profile.clanMarks = 80;
  if (mode !== "standard") save.prostheticsV1 = m.transactPlayerProstheticsV1(null, context,
    { id: "choose-risk", expectedRevision: 0, action: "set-mode", mode }).state;
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 0, save.exploration, undefined, "medical-native-run", undefined, null, undefined, [], 1,
    undefined, undefined, mode, enabled);
  state.phase = "target"; state.elapsed = 12; state.huntRites.elapsed = 12;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.player.x = state.world.bossArena.x + 120;
  state.player.y = state.world.floorY - state.player.height;
  state.player.previousY = state.player.y; state.player.grounded = true;
  state.player.health = 8; state.player.medicomps = 1; state.player.invulnerability = 0;
  state.player.facing = 1; state.player.energy = state.player.maxEnergy;
  Object.assign(state.boss, { x: state.player.x + 60, y: state.world.floorY - state.boss.height, active: true });
  state.enemies = []; state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  return { save, mission, state, hit: () => m.executeBossAttack(state, mission, "hunter", "guardian-blade", 1) };
}
function settle(f, outcome = "success", overrides = {}) {
  const result = m.resultFor(f.state, f.mission, "hunter", outcome);
  return m.settlePlayerProstheticsHuntV1(f.save.prostheticsV1, owner, { ...result, ...overrides },
    { ownerSaveCreatedAt: owner, missionId: f.mission.id, runId: "medical-native-run", encounterRun: 0 },
    { beforeAttempts: 0, afterAttempts: 1, protectedEncounter: false });
}

test("the actual targeted boss impact records its exact arm only on a real Second Wind", () => {
  const f = fixture(); f.hit();
  assert.equal(f.state.secondWindUsed, true);
  assert.equal(f.state.player.health, f.state.player.maxHealth * .3);
  assert.equal(f.state.player.medicomps, 0);
  assert.equal(f.state.playerAnatomicalTraumaV1.slot, "right-arm");
  assert.equal(f.state.playerAnatomicalTraumaV1.severity, "severed");
  assert.equal(f.state.playerAnatomicalTraumaV1.healthBefore, 8);
  assert.ok(f.state.playerAnatomicalTraumaV1.appliedDamage > 8);
  assert.match(f.state.message, /Bras d’arme perdu/);
  const ordinary = fixture(); ordinary.state.player.health = ordinary.state.player.maxHealth; ordinary.hit();
  assert.equal(ordinary.state.secondWindUsed, false); assert.equal(ordinary.state.playerAnatomicalTraumaV1, undefined);
});

test("standard and assisted modes keep the limb, and protected encounter hosts never record the strike", () => {
  for (const mode of ["standard", "assisted"]) {
    const f = fixture(mode); f.hit(); const result = settle(f);
    assert.equal(result.ok, true, result.reason);
    assert.equal(result.state.limbs["right-arm"].condition, "disabled");
    assert.equal(result.state.traumas[0].severity, "serious");
    assert.equal(m.playerProstheticsEffectsV1(result.state).moveSpeedMultiplier, mode === "assisted" ? 1 : .94);
  }
  const protectedF = fixture("severe", false); protectedF.hit();
  assert.equal(protectedF.state.secondWindUsed, true);
  assert.equal(protectedF.state.playerAnatomicalTraumaV1, undefined);
});

test("parry, invulnerability, distance, a wall and even partial shield absorption exclude anatomical injury", () => {
  const parry = fixture(); parry.state.player.melee = m.requestHuntMeleeParry(parry.state.player.melee).state;
  parry.hit(); assert.equal(parry.state.player.health, 8); assert.equal(parry.state.playerAnatomicalTraumaV1, undefined);
  const invulnerable = fixture(); invulnerable.state.player.invulnerability = 1; invulnerable.hit();
  assert.equal(invulnerable.state.player.health, 8); assert.equal(invulnerable.state.playerAnatomicalTraumaV1, undefined);
  const distant = fixture(); distant.state.boss.x += 1000; distant.hit();
  assert.equal(distant.state.player.health, 8); assert.equal(distant.state.playerAnatomicalTraumaV1, undefined);
  const wall = fixture(); wall.state.world.platforms = [{ id: "medical-wall", collision: "solid",
    x: wall.state.player.x + wall.state.player.width + 2, y: 0, width: 10, height: 1000 }]; wall.hit();
  assert.equal(wall.state.player.health, 8); assert.equal(wall.state.playerAnatomicalTraumaV1, undefined);
  const shield = fixture();
  shield.state.player.weaponMechanics = m.selectWeaponMechanism(shield.state.player.weaponMechanics,
    m.resolveWeaponModelGameplay("wrist-shield", "feral-wrist-shield"), 0);
  shield.state.player.weaponMechanics.shieldModelId = "feral-wrist-shield";
  shield.state.player.weaponMechanics.shieldRemainingSeconds = 1.4;
  shield.state.player.energy = 1; shield.hit();
  assert.equal(shield.state.secondWindUsed, true, "the weak shield may still be overcome");
  assert.equal(shield.state.playerAnatomicalTraumaV1, undefined, "partial absorption must prevent the targeted limb consequence");
});

test("ordinary lethal hits and another boss move never fabricate a limb-loss event", () => {
  const f = fixture(); m.hurtPlayer(f.state, f.state.player.maxHealth, f.mission);
  assert.equal(f.state.secondWindUsed, true); assert.equal(f.state.playerAnatomicalTraumaV1, undefined);
  const missed = fixture(); m.hurtPlayer(missed.state, missed.state.player.maxHealth, missed.mission, undefined, "guardian-sweep");
  assert.equal(missed.state.playerAnatomicalTraumaV1, undefined);
  const spent = fixture(); spent.state.secondWindUsed = true; spent.hit();
  assert.equal(spent.state.phase, "dead"); assert.equal(spent.state.playerAnatomicalTraumaV1, undefined);
});

test("the exact wound settles on success, failed hunt and withdrawal, without a second torso entry", () => {
  for (const outcome of ["success", "failed", "abandoned"]) {
    const f = fixture(); f.hit(); const result = settle(f, outcome);
    assert.equal(result.ok, true, result.reason);
    assert.equal(result.state.limbs["right-arm"].condition, "missing");
    assert.equal(result.state.traumas.length, 1);
    assert.equal(result.state.traumas[0].source, "boss-finisher");
    assert.equal(result.state.traumas[0].sessionId, "medical-native-run");
    assert.equal(result.state.limbs.torso.condition, "sound");
    const storage = new Map(), store = { getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
    const written = m.writeSaveWithStatus({ ...f.save, prostheticsV1: result.state }, store, "medical-native-save");
    assert.equal(written.persisted, true);
    const loadedSave = m.loadSaveWithStatus(store, "medical-native-save").save;
    const repaired = m.transactPlayerProstheticsV1(loadedSave.prostheticsV1, { ...context, clanMarks: 0 },
      { id: `native-repair-${outcome}`, expectedRevision: result.state.revision, action: "restore", slot: "right-arm" });
    assert.equal(repaired.ok, true); assert.equal(repaired.clanMarks, 0);
    assert.equal(repaired.state.limbs["right-arm"].condition, "missing");
    assert.equal(repaired.state.limbs["right-arm"].prosthesis.reason, "medical");
    assert.equal(repaired.state.traditionalistStanding, 0);
    assert.equal(m.playerProstheticsEffectsV1(repaired.state).moveSpeedMultiplier, 1);
  }
});

test("native archive reload and retry preserve the injury and reject another encounter or recovery mode", () => {
  const f = fixture(), before = m.captureCheckpoint(f.state, "resume"); f.hit();
  const saved = m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0);
  const decoded = m.decodeMedicalCheckpoint(JSON.stringify(saved)); assert.ok(decoded);
  const fresh = fixture(); const resumed = m.restoreCheckpoint(fresh.state, decoded.checkpoint, "resume");
  assert.deepEqual(clone(resumed.playerAnatomicalTraumaV1), clone(f.state.playerAnatomicalTraumaV1));
  assert.equal(resumed.paused, true);
  const retried = m.restoreCheckpoint(f.state, before, "retry");
  assert.deepEqual(clone(retried.playerAnatomicalTraumaV1), clone(f.state.playerAnatomicalTraumaV1));
  assert.equal(retried.secondWindUsed, true);
  assert.ok(m.decodeMedicalCheckpoint(JSON.stringify(m.serializeActiveHuntCheckpoint(m.captureCheckpoint(retried, "resume"), 0))));
  for (const mutate of [event => { event.encounterRun++; }, event => { event.slot = "left-leg"; },
    event => { event.severity = "serious"; }, event => { event.healthBefore = event.appliedDamage + 1; }]) {
    const checkpoint = m.captureCheckpoint(f.state, "resume"); mutate(checkpoint.playerAnatomicalTraumaV1);
    assert.equal(m.decodeMedicalCheckpoint(JSON.stringify(m.serializeActiveHuntCheckpoint(checkpoint, 0))), null);
  }
  const standard = fixture("standard");
  assert.match(m.restoreCheckpoint(standard.state, decoded.checkpoint, "resume").message, /reprise refusée/);
  assert.equal(settle(f, "success", { playerAnatomicalTraumaV1: { ...f.state.playerAnatomicalTraumaV1, encounterRun: 1 } }).ok, false);
  assert.equal(settle(f, "success", { secondWindUsed: false }).ok, false);
});

test("a later nonsevering injury never grows back a lost natural member", () => {
  const f = fixture(); f.hit(); const lost = settle(f).state;
  const later = m.recordPlayerSevereInjuryV1(lost, owner, { id: "later-arm", sessionId: "later-run", missionId: f.mission.id,
    slot: "right-arm", source: "severe-hazard", severity: "serious", at }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(later.state.limbs["right-arm"].condition, "missing");
  const restored = m.transactPlayerProstheticsV1(later.state, context,
    { id: "restore-later", expectedRevision: later.state.revision, action: "restore", slot: "right-arm" });
  assert.equal(restored.state.limbs["right-arm"].condition, "missing");
  assert.equal(restored.state.limbs["right-arm"].prosthesis.reason, "medical");
});
