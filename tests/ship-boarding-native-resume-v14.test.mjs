import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Real Canvas construction, capture, decoder and restore share one realm with
// the campaign importer. No surrogate snapshot or test-only save schema.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(canvasUrl, "utf8");
const built = await build({stdin:{contents:source.replace("export default function HuntCanvas", "function HuntCanvas")+`
export {makeGameState,resultFor,captureCheckpoint,serializeActiveHuntCheckpoint,deserializeActiveHuntCheckpoint,
restoreCheckpoint,persistencePayloadFor,beginBoardingDecisionV13,boardingDecisionReportV13,beginBoardingReturnV13,
hurtPlayer,damageEnemy,playerHeal,stepPlayerMedicomp,activateGearSlot,updateHuntTraps,restoreProjectileAmmo,finishTrophyExtraction};
export * from "./systems/shipBoardingNativeResumeV14";
export * from "./systems/shipBoardingNativeResumeV13";
export * from "./systems/shipBoardingResumeV4";
export {projectBoardingNativeEscapeV13} from "./systems/shipBoardingNativeSessionV13";
export {prepareBoardingReturnV2} from "./systems/shipBoardingResolutionV2";
export {defaultSave,normalizeSave,importSaveWithStatus} from "./save";
export {createShipBoardingV1,shipBoardingOutcomeV1} from "./systems/shipBoardingV1";
export {aidHuntCompanion,hurtHuntCompanion} from "./systems/huntInsertion";
export {hurtBoardingCaptiveV12} from "./systems/shipBoardingCaptivesV10";
export const json=text=>JSON.parse(text);
`, resolveDir:fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile:fileURLToPath(canvasUrl), loader:"tsx"},
  bundle:true, write:false, format:"cjs", platform:"node", jsx:"automatic", loader:{".module.css":"empty"},
  external:["react", "react/jsx-runtime", "react-dom"], logLevel:"silent"});
const mod = {exports:{}};
runInNewContext(built.outputFiles[0].text, {module:mod, exports:mod.exports, require:createRequire(import.meta.url),
  TextEncoder, document:{hidden:false, hasFocus:()=>true}, navigator:{getGamepads:()=>[]}});
const r = mod.exports;
const owner = "2026-12-08T10:00:00.000Z";
const plain = value => r.json(JSON.stringify(value));
const contact = plain({tripId:"voyage-v159-4", contactId:"barge-test", routeId:"route-oseris-cinder", atLeg:2,
  shipClassId:"barge-ecorcheuse", seed:5, direction:"attack", stance:"passant", shipName:"Barge de test"});
const authored = r.createShipBoardingV1({direction:"attack", shipClassId:contact.shipClassId, seed:contact.seed, approach:"stealth"});
assert.equal(authored.errors.length, 0);
assert.equal(authored.captivesV10.length, 1);

function fixture({crew=true}={}) {
  const campaign = r.defaultSave(owner);
  const configuration = plain({loadout:campaign.loadout, inventory:campaign.inventory, appearance:campaign.appearance, difficulty:"hunter"});
  const state = r.makeGameState(authored.mission, configuration.loadout, configuration.inventory, configuration.difficulty,
    configuration.appearance, false, false, authored.encounterRun, undefined,
    crew ? plain({version:1, method:"ship", team:"triad", memberIds:["karhek", "saketh"]}) : undefined,
    `boarding-v6:${contact.tripId}:${contact.contactId}`, undefined, authored.level, undefined, authored.captivesV10);
  state.nativeBoardingV13 = true;
  return {campaign, configuration, state, base:null};
}
function payload(f) {
  const value = r.persistencePayloadFor(f.state);
  assert.ok(value, "the unresolved living boarding is persistable");
  assert.equal(value.retryCheckpoint, null);
  return value;
}
function capture(f) {
  const saved = r.captureShipBoardingNativeResumeV14(owner, contact, "stealth", f.configuration, f.base, payload(f));
  assert.ok(saved, "production inspector accepts the real current native checkpoint");
  return saved;
}
function changed(saved, mutate) {
  const out = plain(saved);
  mutate(out);
  const snapshot = out.nativeV14.snapshot;
  let hash = 2_166_136_261;
  const serialized = JSON.stringify(snapshot.checkpoint);
  for (let i=0; i<serialized.length; i++) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16_777_619);
  snapshot.checksum = (hash >>> 0).toString(36);
  return plain(out);
}
function memory() {
  const entries = new Map();
  return {get length(){return entries.size;}, getItem:key=>entries.get(key)??null,
    setItem:(key,value)=>entries.set(key,String(value)), removeItem:key=>entries.delete(key), key:index=>[...entries.keys()][index]??null};
}
function decision(f, outcome="abandoned") {
  assert.equal(r.beginBoardingDecisionV13(f.state, outcome), true);
  f.report = r.boardingDecisionReportV13(f.state, authored.mission, f.configuration.difficulty);
  f.base = r.shipBoardingOutcomeV1(f.report, "attack");
  return f;
}
function victory(f) {
  f.state.elapsed += 20;
  f.state.boss.active = true;
  r.damageEnemy(f.state, authored.mission, f.state.boss, f.state.boss.health+10, "melee");
  assert.equal(f.state.phase, "trophy");
  f.state.player.x = f.state.boss.x;
  f.state.player.y = f.state.world.floorY-f.state.player.height;
  f.state.player.grounded = true;
  f.state.trophyExtracting = true;
  f.state.trophyRitual = plain({status:"complete", sequence:[], progress:1});
  r.finishTrophyExtraction(f.state, authored.mission);
  assert.equal(f.state.phase, "extraction", "real trophy completion enters its predecision vignette");
  assert.equal(f.state.trophyCarried, true);
  return f;
}

test("V14 outbound attack saves the real living hunt without any result or campaign payment", () => {
  const f = fixture(), saved = capture(f);
  assert.equal(saved.version, 3);
  assert.equal(saved.nativeV14.phase, "hunt");
  assert.equal(saved.baseResult, null);
  assert.equal(saved.nativeV14.retryCheckpoint, null);
  assert.equal(saved.nativeV14.snapshot.checkpoint.phase, "tracking");
  assert.equal(saved.nativeV14.snapshot.checkpoint.boardingReturnV13, undefined);
  assert.equal(saved.nativeV14.snapshot.checkpoint.insertion.companions.length, 2);
  assert.equal(saved.nativeV14.snapshot.checkpoint.boardingCaptivesV10.length, 1);
  assert.equal(Object.hasOwn(saved, "shipName"), false, "live presentation fields are not transport identity");
  const campaign = plain({...f.campaign, spaceBoardingResumeV4:saved});
  const storage = memory();
  const imported = r.importSaveWithStatus(JSON.stringify(campaign), storage, "boarding-v14-import");
  assert.equal(imported.persisted, true, imported.failure);
  assert.deepEqual(plain(imported.save.spaceBoardingResumeV4), plain(saved));
  for (const field of ["missionProgress", "profile", "statistics", "inventory", "spaceBoardingJournalV2"])
    assert.deepEqual(plain(imported.save[field] ?? null), plain(campaign[field] ?? null), field);
  assert.deepEqual(plain(r.normalizeSave(campaign).spaceBoardingResumeV4), plain(saved));
});

test("V14 serialized outbound wounds, captive, crew, projectiles and AI survive the actual decoder and resume", () => {
  const f = fixture();
  f.state.elapsed = 18;
  r.hurtPlayer(f.state, 25, authored.mission);
  r.hurtHuntCompanion(f.state.insertion.companions[0], 24);
  r.hurtBoardingCaptiveV12(f.state.boardingCaptivesV10[0], 12);
  const enemy = f.state.enemies[0];
  f.state.aiBrains[enemy.id].mode = "search";
  f.state.aiBrains[enemy.id].suspicion = .8;
  f.state.aiBrains[enemy.id].lastKnownTarget = plain({x:320, y:550});
  f.state.boardingRaisedAlertIdsV13 = plain([enemy.id]);
  f.state.projectiles.push(plain({id:9001, x:800, y:560, velocityX:150, velocityY:0, radius:5, damage:12,
    hostile:true, color:"#fff", life:2, source:"enemy", weaponId:null, coverGraceSeconds:0}));
  f.state.nextProjectileId = 9002;
  const saved = plain(capture(f));
  const decoded = r.deserializeActiveHuntCheckpoint(saved.nativeV14.snapshot, authored.level);
  assert.ok(decoded);
  const fresh = fixture();
  const restored = r.restoreCheckpoint(fresh.state, decoded.checkpoint, "resume");
  assert.equal(restored.paused, true);
  for (const field of ["projectiles", "enemies", "aiBrains", "insertion", "boardingCaptivesV10", "boardingRaisedAlertIdsV13"])
    assert.deepEqual(plain(restored[field]), plain(f.state[field]), field);
  assert.equal(restored.player.health, 135);
  assert.equal(restored.player.medicomps, f.state.player.medicomps);
  assert.equal(restored.elapsed, 18);
  assert.equal(restored.boardingReturnV13, undefined);
  assert.equal(r.matchingShipBoardingResumeV4(saved, owner, contact).version, 3);
  assert.equal(r.matchingShipBoardingResumeV4(saved, owner, {...contact, contactId:"another-contact"}), null);
});

test("V14 keeps the real frozen equipment after the campaign loadout changes", () => {
  const f = fixture(), saved = capture(f);
  f.configuration.loadout.weaponIds[0] = "wristblades";
  assert.equal(saved.configuration.loadout.weaponIds[0], "combistick", "capture detaches configuration");
  const imported = r.importSaveWithStatus(JSON.stringify({...f.campaign,
    loadout:{...f.campaign.loadout, weaponIds:["wristblades", "plasma-caster"]}, spaceBoardingResumeV4:saved}), memory(), "frozen-kit");
  assert.equal(imported.persisted, true);
  assert.equal(imported.save.loadout.weaponIds[0], "wristblades");
  assert.equal(imported.save.spaceBoardingResumeV4.configuration.loadout.weaponIds[0], "combistick");
  const corrupt = changed(saved, out => {out.configuration.loadout.armorId="scout";});
  assert.equal(r.inspectShipBoardingNativeResumeV14(corrupt, owner).status, "invalid-save");
});

test("V14 rejects foreign, invalid, retry and future archives before replacing a stored campaign", () => {
  const f = fixture(), saved = capture(f);
  const variants = [
    out => {out.ownerCreatedAt="foreign";},
    out => {out.nativeV14.snapshot.checkpoint.customLevelV1.fingerprint="wrong-hull";},
    out => {out.nativeV14.snapshot.checkpoint.huntRites.runId="other:2";},
    out => {out.nativeV14.snapshot.checkpoint.insertion.companions[0].id="invented";},
    out => {out.nativeV14.snapshot.checkpoint.boardingCaptivesV10[0].id="invented";},
    out => {out.nativeV14.snapshot.checkpoint.aiBrains[f.state.enemies[0].id].lastKnownTarget={x:"bad",y:2};},
    out => {out.nativeV14.snapshot.checkpoint.player.health=0;},
    out => {out.nativeV14.snapshot.checkpoint.phase="finished";},
    out => {out.nativeV14.snapshot.checkpoint.elapsed=9;},
    out => {out.nativeV14.snapshot.checkpoint.exploration.abilityIds=["aerial-boost"];},
    out => {out.baseResult={outcome:"captured",dishonour:0};},
    out => {out.nativeV14.retryCheckpoint=plain(out.nativeV14.snapshot);},
  ];
  for (const mutate of variants)
    assert.equal(r.inspectShipBoardingResumeV4(changed(saved, mutate), owner).status, "invalid-save");
  assert.equal(r.captureShipBoardingNativeResumeV14(owner, contact, "stealth", f.configuration, null,
    {...payload(f), retryCheckpoint:payload(f).snapshot}), null);
  for (const mutate of [out => {out.version=4;}, out => {out.nativeV14.snapshot.version=2;},
    out => {out.nativeV14.snapshot.checkpoint.insertion.version=2;},
    out => {out.nativeV14.snapshot.checkpoint.arsenal.schemaVersion=2;}])
    assert.equal(r.inspectShipBoardingResumeV4(changed(saved, mutate), owner).status, "future-version");
  const storage = memory();
  assert.equal(r.importSaveWithStatus(JSON.stringify(f.campaign), storage, "preserve-me").persisted, true);
  const before = storage.getItem("preserve-me");
  const rejected = r.importSaveWithStatus(JSON.stringify({...f.campaign, spaceBoardingResumeV4:changed(saved,
    out => {out.ownerCreatedAt="foreign";})}), storage, "preserve-me");
  assert.equal(rejected.persisted, false);
  assert.equal(rejected.failure, "invalid-save");
  assert.equal(storage.getItem("preserve-me"), before);
});

test("V14 refuses relay rewinds and immutable actor, objective or honor history loss", () => {
  const f = fixture();
  f.state.elapsed = 10;
  const initial = capture(f);
  r.damageEnemy(f.state, authored.mission, f.state.enemies[0], f.state.enemies[0].health+5, "melee");
  f.state.elapsed = 14;
  f.state.completedObjectives.add(authored.mission.objectives[0].id);
  const saved = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, saved), true);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(saved, initial), false);
  const reset = fixture();
  reset.state.elapsed = 18;
  assert.equal(r.boardingNativeResumeCanAdvanceV14(saved, capture(reset)), false, "later wall time cannot disguise a fresh encounter");
  for (const mutate of [out => {out.nativeV14.snapshot.checkpoint.completedObjectives=[];},
    out => {out.nativeV14.snapshot.checkpoint.honorEvents=[];},
    out => {out.nativeV14.snapshot.checkpoint.kills=0;},
    out => {out.nativeV14.snapshot.checkpoint.enemies[0].alive=true;out.nativeV14.snapshot.checkpoint.enemies[0].health=90;}]) {
    const forged = changed(saved, mutate);
    assert.equal(r.boardingNativeResumeCanAdvanceV14(saved, forged), false);
  }
});

test("V14 genuine Medicomp treatment and already-debited interrupted treatment remain resumable", () => {
  const f = fixture({crew:false});
  f.state.elapsed = 10;
  r.hurtPlayer(f.state, 90, authored.mission);
  const wounded = capture(f);
  r.playerHeal(f.state, false);
  r.stepPlayerMedicomp(f.state, 2);
  assert.equal(f.state.player.medicompTreatment.phase, "application");
  const paid = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(wounded, paid), true);
  r.stepPlayerMedicomp(f.state, 2);
  const healed = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(wounded, healed), true);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(paid, healed), true);
  const free = changed(healed, out => {out.nativeV14.snapshot.checkpoint.player.medicomps+=1;});
  assert.equal(r.boardingNativeResumeCanAdvanceV14(wounded, free), false);
  const decoded = r.deserializeActiveHuntCheckpoint(paid.nativeV14.snapshot, authored.level);
  const restored = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(restored.player.medicompTreatment.interrupted, true);
  assert.equal(restored.player.medicomps, paid.nativeV14.snapshot.checkpoint.player.medicomps);
});

test("V14 real companion aid is paid once and captive wounds do not heal on reload", () => {
  const f = fixture();
  const member = f.state.insertion.companions[0];
  member.x = f.state.player.x+80;
  r.hurtHuntCompanion(member, 50);
  r.hurtBoardingCaptiveV12(f.state.boardingCaptivesV10[0], 10);
  const before = capture(f);
  assert.equal(r.aidHuntCompanion(member, f.state.player, f.state.world), true);
  const after = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(before, after), true);
  for (const mutate of [out => {out.nativeV14.snapshot.checkpoint.player.medicomps+=1;},
    out => {out.nativeV14.snapshot.checkpoint.boardingCaptivesV10[0].health+=1;}])
    assert.equal(r.boardingNativeResumeCanAdvanceV14(before, changed(after, mutate)), false);
});

test("V14 Second Wind consumes its actual charge and cannot be reset; final death is not a living archive", () => {
  const f = fixture();
  const before = capture(f);
  r.hurtPlayer(f.state, f.state.player.health+10, authored.mission);
  assert.equal(f.state.secondWindUsed, true);
  const after = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(before, after), true);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(after, changed(after, out => {
    out.nativeV14.snapshot.checkpoint.secondWindUsed=false;
  })), false);
  f.state.player.invulnerability = 0;
  r.hurtPlayer(f.state, f.state.player.health+10, authored.mission);
  assert.equal(f.state.phase, "dead");
  assert.equal(r.persistencePayloadFor(f.state), null);
});

test("V14 a real deployed decoy and remaining gear survive; used charges and expired traps cannot return", () => {
  const f = fixture({crew:false});
  const initial = capture(f);
  r.activateGearSlot(f.state, 1);
  assert.equal(f.state.traps.length, 1);
  const deployed = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, deployed), true);
  const decoded = r.deserializeActiveHuntCheckpoint(deployed.nativeV14.snapshot, authored.level);
  assert.ok(decoded);
  const restored = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.traps), plain(f.state.traps));
  assert.deepEqual(plain(restored.arsenal), plain(f.state.arsenal));
  f.state.elapsed += 30;
  r.updateHuntTraps(f.state, 30);
  const expired = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(deployed, expired), true);
  const resurrected = changed(expired, out => {
    out.nativeV14.snapshot.checkpoint.traps=plain(deployed.nativeV14.snapshot.checkpoint.traps);
    out.nativeV14.snapshot.checkpoint.arsenal.activeEffects=plain(deployed.nativeV14.snapshot.checkpoint.arsenal.activeEffects);
  });
  assert.equal(r.boardingNativeResumeCanAdvanceV14(expired, resurrected), false);
  const refill = changed(deployed, out => {
    out.nativeV14.snapshot.checkpoint.arsenal.slots[1].charges+=1;
  });
  assert.equal(r.inspectShipBoardingNativeResumeV14(refill, owner).status, "invalid-save");
});

test("V14 recovering a genuinely thrown weapon is allowed without accepting a free ammunition refill", () => {
  const f = fixture({crew:false});
  f.state.player.weaponAmmo[0] = 0;
  const projectile = plain({id:1, x:800, y:560, velocityX:150, velocityY:0, radius:5, damage:12,
    hostile:false, color:"#fff", life:2, source:"player", weaponId:"combistick", coverGraceSeconds:0,
    recovery:"pickup", weaponSlotIndex:0, maximumAmmo:1});
  f.state.projectiles.push(projectile);
  f.state.nextProjectileId = 2;
  const thrown = capture(f);
  r.restoreProjectileAmmo(f.state, projectile, "Arme récupérée");
  f.state.projectiles = [];
  const returned = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(thrown, returned), true);
  const empty = changed(thrown, out => {out.nativeV14.snapshot.checkpoint.projectiles=[];});
  assert.equal(r.inspectShipBoardingNativeResumeV14(empty, owner).status, "valid");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(empty, returned), false);
});

test("V14 the actual trophy vignette persists as hunt, then decision and return keep one snapshot history", () => {
  const f = fixture();
  const initial = capture(f);
  victory(f);
  const trophy = capture(f);
  assert.equal(trophy.nativeV14.phase, "hunt");
  assert.equal(trophy.baseResult, null);
  assert.equal(trophy.nativeV14.snapshot.checkpoint.phase, "extraction");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, trophy), true);
  assert.ok(r.deserializeActiveHuntCheckpoint(trophy.nativeV14.snapshot, authored.level));
  decision(f, "success");
  const decided = capture(f);
  assert.equal(decided.nativeV14.phase, "decision");
  assert.equal(decided.baseResult.outcome, "captured");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(trophy, decided), true);
  const details = ["stealth", f.base.hostileAlertsV2??0, f.base.exitVitalsV2, f.base.survivingHostilesV3??[],
    f.base.exitPositionV3, 100, f.report.boardingWorldHazardsV5, f.state.elapsed, f.base.boardingCrewWitnessV6,
    f.report.boardingWorldGeometryV7, f.base.boardingCaptivesWitnessV10];
  const initialReturn = r.prepareBoardingReturnV2(authored.briefing.decks, contact.seed, ...details);
  assert.equal(r.beginBoardingReturnV13(f.state, plain({id:1, decision:"leave", initial:initialReturn})), true);
  const returning = capture(f);
  assert.equal(returning.nativeV14.phase, "return");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(decided, returning), true);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, returning), false, "disposition is a durable boundary");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(returning, decided), false);
  const imported = r.importSaveWithStatus(JSON.stringify({...f.campaign, spaceBoardingResumeV4:returning}), memory(), "return-v14");
  assert.equal(imported.persisted, true);
  assert.deepEqual(plain(imported.save.spaceBoardingResumeV4.configuration), plain(returning.configuration));
});

test("V14 real withdrawal enters a native decision without inventing success or a rescued captive", () => {
  const f = fixture(), before = capture(f);
  f.state.elapsed = 2;
  decision(f);
  const after = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(before, after), true);
  assert.equal(after.baseResult.outcome, "withdrawn");
  assert.equal(after.nativeV14.snapshot.checkpoint.boss.alive, true);
  assert.equal(after.nativeV14.snapshot.checkpoint.trophyCarried, false);
  assert.equal(after.nativeV14.snapshot.checkpoint.boardingCaptivesV10[0].status, "restrained");
  assert.equal(after.baseResult.boardingCaptivesOutcomeV10, undefined);
});
