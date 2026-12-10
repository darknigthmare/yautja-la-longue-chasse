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
hurtPlayer,damageEnemy,playerHeal,stepPlayerMedicomp,activateGearSlot,updateHuntTraps,restoreProjectileAmmo,finishTrophyExtraction,
manageNativeHuntDeviceV276,huntDeviceStateV276,huntDeviceContextV276,huntDeviceReadoutsV276};
export * from "./systems/shipBoardingNativeResumeV14";
export * from "./systems/shipBoardingNativeResumeV13";
export * from "./systems/shipBoardingResumeV4";
export {projectBoardingNativeEscapeV13} from "./systems/shipBoardingNativeSessionV13";
export {prepareBoardingReturnV2} from "./systems/shipBoardingResolutionV2";
export {tickArsenalRuntime} from "./systems/arsenal";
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

test("V14 native recovery ledger preserves a paid device refund through checkpoint admission", () => {
  const f = fixture({crew:false});
  f.state.player.grounded = true;
  f.state.mimicryProgramV275["audio-decoy"]={clipId:"yautja-click",trigger:"proximity",placement:"ground"};
  const initial = capture(f), charges = f.state.arsenal.slots[1].charges;
  r.activateGearSlot(f.state, 1);
  const deployed = capture(f), id = f.state.traps[0].id;
  f.state.paused = true;
  assert.equal(r.manageNativeHuntDeviceV276(f.state, id, "recover"), true,
    JSON.stringify(r.huntDeviceReadoutsV276(r.huntDeviceStateV276(f.state), r.huntDeviceContextV276(f.state))));
  assert.equal(f.state.arsenal.slots[1].charges, charges);
  assert.equal(f.state.arsenal.sequence, 1);
  assert.equal(f.state.traps.length, 0);
  const recovered = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, deployed), true);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(deployed, recovered), true);
});

function recoverableDecoyFixture() {
  const f = fixture({crew:false});
  f.state.player.grounded = true;
  f.state.mimicryProgramV275["audio-decoy"]={clipId:"yautja-click",trigger:"proximity",placement:"ground"};
  return f;
}
function advanceGear(f, seconds=3) {
  f.state.paused=false;
  f.state.elapsed+=seconds;
  f.state.arsenal=r.tickArsenalRuntime(f.state.arsenal,seconds);
  r.updateHuntTraps(f.state,seconds);
}
function recoverDevice(f,id) {
  f.state.paused=true;
  assert.equal(r.manageNativeHuntDeviceV276(f.state,id,"recover"),true);
  return capture(f);
}

test("V14 several paid poses, refunds and a fresh pose preserve the other live devices through reload", () => {
  const f=recoverableDecoyFixture(), stock=f.state.arsenal.slots[1].charges;
  r.activateGearSlot(f.state,1);const firstId=f.state.traps[0].id;
  advanceGear(f);r.activateGearSlot(f.state,1);
  const secondId=f.state.traps[1].id, both=capture(f);
  const recovered=recoverDevice(f,firstId);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(both,recovered),true);
  assert.equal(f.state.arsenal.slots[1].charges,stock-1);
  assert.deepEqual([...f.state.traps].map(trap=>trap.id),[secondId]);
  const decoded=r.deserializeActiveHuntCheckpoint(recovered.nativeV14.snapshot,authored.level);
  assert.ok(decoded);
  const restored=r.restoreCheckpoint(fixture({crew:false}).state,decoded.checkpoint,"resume");
  assert.deepEqual(plain(restored.arsenal),plain(f.state.arsenal));
  assert.deepEqual(plain(restored.traps),plain(f.state.traps));
  assert.notEqual(restored.arsenal.recoveredDevicesV276[0].device,decoded.checkpoint.arsenal.recoveredDevicesV276[0].device);
  f.state=restored;advanceGear(f);r.activateGearSlot(f.state,1);
  assert.equal(f.state.arsenal.sequence,3);
  assert.deepEqual([...f.state.traps].map(trap=>trap.id),[secondId,"audio-decoy:2"]);
  const redeployed=capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(recovered,redeployed),true);
  const twice=recoverDevice(f,secondId);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(redeployed,twice),true);
  assert.equal(f.state.arsenal.recoveredDevicesV276.length,2);
  const charges=f.state.arsenal.slots[1].charges;
  assert.equal(r.manageNativeHuntDeviceV276(f.state,secondId,"recover"),false);
  assert.equal(f.state.arsenal.slots[1].charges,charges);
  assert.deepEqual(plain(recovered.nativeV14.snapshot.checkpoint.arsenal.recoveredDevicesV276),
    plain(twice.nativeV14.snapshot.checkpoint.arsenal.recoveredDevicesV276.slice(0,1)),"the earlier checkpoint stays detached");
});

test("V14 recovery receipts reject free charges, duplicate refunds, foreign devices and future clocks", () => {
  const f=recoverableDecoyFixture();r.activateGearSlot(f.state,1);
  const deployed=capture(f), id=f.state.traps[0].id;
  const recovered=recoverDevice(f,id);
  const receipt=recovered.nativeV14.snapshot.checkpoint.arsenal.recoveredDevicesV276[0];
  for(const [label,mutate] of [
    ["missing proof",cp=>{delete cp.arsenal.recoveredDevicesV276;}],
    ["double refund",cp=>{cp.arsenal.recoveredDevicesV276.push(plain(receipt));}],
    ["wrong slot",cp=>{cp.arsenal.recoveredDevicesV276[0].slotIndex=0;}],
    ["unpaid serial",cp=>{cp.arsenal.recoveredDevicesV276[0].device.id="audio-decoy:1";}],
    ["future clock",cp=>{cp.arsenal.recoveredDevicesV276[0].recoveredAtSeconds=cp.elapsed+1;}],
    ["foreign owner",cp=>{cp.arsenal.recoveredDevicesV276[0].device.ownerId="other";}],
    ["out of reach",cp=>{cp.arsenal.recoveredDevicesV276[0].origin.x+=500;}],
    ["still deployed",cp=>{cp.traps.push(plain(receipt.device));}],
    ["new pose without debit",cp=>{const trap=plain(receipt.device);trap.id="audio-decoy:1";cp.traps.push(trap);cp.arsenal.sequence=2;}],
  ]) {
    const forged=changed(recovered,out=>mutate(out.nativeV14.snapshot.checkpoint));
    assert.equal(r.inspectShipBoardingNativeResumeV14(forged,owner).status,"invalid-save",label);
  }
  const future=changed(recovered,out=>{out.nativeV14.snapshot.checkpoint.arsenal.recoveredDevicesV276[0].version=2;});
  assert.equal(r.inspectShipBoardingNativeResumeV14(future,owner).status,"future-version");
  const altered=changed(recovered,out=>{out.nativeV14.snapshot.checkpoint.arsenal.recoveredDevicesV276[0].origin.x+=1;});
  assert.equal(r.inspectShipBoardingNativeResumeV14(altered,owner).status,"valid");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(recovered,altered),false,"an already admitted receipt is immutable");
  const unsupported=changed(deployed,out=>{out.nativeV14.snapshot.checkpoint.arsenal.slots[1].charges+=1;});
  assert.equal(r.inspectShipBoardingNativeResumeV14(unsupported,owner).status,"invalid-save");
  f.state.paused=false;r.activateGearSlot(f.state,0);
  const sensorPlaced=capture(f);
  assert.equal(sensorPlaced.nativeV14.snapshot.checkpoint.motionSensorsV275[0].id,"motion-sensor:1");
  const serialCollision=changed(sensorPlaced,out=>{out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].id="motion-sensor:0";});
  assert.equal(r.inspectShipBoardingNativeResumeV14(serialCollision,owner).status,"invalid-save",
    "a global placement serial cannot be reused under another equipment family after refund");
});

test("V14 an unused native sensor refunds its own slot and survives reload without observations", () => {
  const f=fixture({crew:false}), stock=f.state.arsenal.slots[0].charges;
  f.state.player.grounded=true;
  r.activateGearSlot(f.state,0);
  const id=f.state.motionSensorsV275[0].id;
  advanceGear(f,f.state.motionSensorsV275[0].flightDurationSeconds+.001);
  const sensor=f.state.motionSensorsV275[0];
  assert.equal(sensor.phase,"arming");assert.equal(sensor.pulseSerial,0);
  f.state.player.x=sensor.x-f.state.player.width/2;
  f.state.player.y=f.state.world.floorY-f.state.player.height;
  const before=capture(f), recovered=recoverDevice(f,id);
  assert.equal(f.state.arsenal.slots[0].charges,stock);
  assert.equal(f.state.arsenal.recoveredDevicesV276[0].slotIndex,0);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(before,recovered),true);
  const decoded=r.deserializeActiveHuntCheckpoint(recovered.nativeV14.snapshot,authored.level);
  assert.ok(decoded);
  const restored=r.restoreCheckpoint(fixture({crew:false}).state,decoded.checkpoint,"resume");
  assert.equal(restored.motionSensorsV275.length,0);
  assert.equal(Object.keys(restored.motionRevealsV275).length,0);
  assert.deepEqual(plain(restored.arsenal.recoveredDevicesV276),plain(f.state.arsenal.recoveredDevicesV276));
});

test("V14 history refuses refunding a played or expired device using an earlier unused physical state", () => {
  const f=recoverableDecoyFixture();
  f.state.mimicryProgramV275["audio-decoy"].trigger="repeat";
  r.activateGearSlot(f.state,1);
  const unused=plain(f.state.traps[0]);
  advanceGear(f,1);
  assert.equal(f.state.traps[0].mimicryV275.pulseSerial,1);
  const played=capture(f);
  f.state.paused=true;
  assert.equal(r.manageNativeHuntDeviceV276(f.state,unused.id,"recover"),false);
  const forge=saved=>changed(saved,out=>{
    const cp=out.nativeV14.snapshot.checkpoint;
    cp.traps=[];cp.arsenal.slots[1].charges+=1;
    cp.arsenal.recoveredDevicesV276=[{version:1,slotIndex:1,spentSequence:cp.arsenal.sequence,
      recoveredAtSeconds:cp.elapsed,origin:plain(r.huntDeviceContextV276(f.state).origin),brokenCoverIds:[],device:plain(unused)}];
  });
  const rewindRefund=forge(played);
  assert.equal(r.inspectShipBoardingNativeResumeV14(rewindRefund,owner).status,"valid","shape alone is not history");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(played,rewindRefund),false);
  advanceGear(f,f.state.traps[0].remainingSeconds+1);const expired=capture(f);
  assert.equal(f.state.traps.length,0);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(expired,forge(expired)),false);
});

test("V14 programmable traps use paid gear IDs without inventing legacy effects", () => {
  const f = fixture({crew:false});
  const initialCharges = f.state.arsenal.slots[1].charges;
  r.activateGearSlot(f.state, 1);
  const deployed = capture(f);
  const cp = deployed.nativeV14.snapshot.checkpoint;
  assert.equal(cp.traps.length, 1);
  assert.equal(cp.arsenal.activeEffects.length, 0, "the physical device owns its lifetime");
  assert.equal(cp.arsenal.slots[1].charges, initialCharges-1);
  for (const [label, mutate] of [
    ["foreign owner", out => {out.nativeV14.snapshot.checkpoint.traps[0].ownerId="other-hunter";}],
    ["unpaid sequence", out => {out.nativeV14.snapshot.checkpoint.traps[0].id="audio-decoy:1";}],
    ["extended lifetime", out => {out.nativeV14.snapshot.checkpoint.traps[0].remainingSeconds=121;}],
    ["future clock", out => {out.nativeV14.snapshot.checkpoint.traps[0].mimicryV275.lastSteppedAtSeconds=out.nativeV14.elapsed+1;}],
    ["duplicate device", out => {out.nativeV14.snapshot.checkpoint.traps.push(plain(out.nativeV14.snapshot.checkpoint.traps[0]));}],
    ["unowned clip", out => {out.nativeV14.snapshot.checkpoint.traps[0].mimicryV275.configuration.clipId="invented-clip";}],
  ]) assert.equal(r.inspectShipBoardingNativeResumeV14(changed(deployed, mutate), owner).status, "invalid-save", label);
  const future = changed(deployed, out => {out.nativeV14.snapshot.checkpoint.traps[0].mimicryV275.version=2;});
  assert.equal(r.inspectShipBoardingNativeResumeV14(future, owner).status, "future-version");
});

test("V14 a played repeat call survives native resume without replay or changing its deployed program", () => {
  const f = fixture({crew:false});
  f.state.mimicryProgramV275["audio-decoy"]={clipId:"yautja-click",trigger:"repeat",placement:"ground"};
  r.activateGearSlot(f.state, 1);
  f.state.elapsed += 1;
  r.updateHuntTraps(f.state, 1);
  assert.equal(f.state.traps.length, 1);
  assert.equal(f.state.traps[0].mimicryV275.pulseSerial, 1);
  const played = capture(f);
  const decoded = r.deserializeActiveHuntCheckpoint(played.nativeV14.snapshot, authored.level);
  assert.ok(decoded);
  const restored = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(restored.mimicryAudioEventsV275.length, 0, "loading does not enqueue a historical voice");
  r.updateHuntTraps(restored, .1);
  assert.equal(restored.mimicryAudioEventsV275.length, 0, "re-reading the same clock emits nothing");
  f.state.elapsed += .2;
  r.updateHuntTraps(f.state, .2);
  const later = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(played, later), true);
  const rewound = changed(later, out => {
    const trap = out.nativeV14.snapshot.checkpoint.traps[0];
    trap.armed=true; trap.triggered=false; trap.targetId=null;
    Object.assign(trap.mimicryV275,{phase:"armed",pulseSerial:0,playbackRemainingSeconds:0,nextPulseInSeconds:0});
  });
  assert.equal(r.inspectShipBoardingNativeResumeV14(rewound, owner).status, "valid", "well-formed state still needs historical admission");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(played, rewound), false);
  const reprogrammed = changed(later, out => {out.nativeV14.snapshot.checkpoint.traps[0].mimicryV275.configuration.clipId="yautja-roar";});
  assert.equal(r.boardingNativeResumeCanAdvanceV14(played, reprogrammed), false);
});

test("V14 native motion detectors retain paid charges, pulses and expiration through boarding resume", () => {
  const f = fixture({crew:false});
  const initial = capture(f);
  r.activateGearSlot(f.state, 0);
  assert.equal(f.state.motionSensorsV275.length, 1);
  const deployed = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, deployed), true);
  for (let frame=0; frame<120 && !f.state.motionSensorsV275[0]?.pulseSerial; frame++) {
    f.state.elapsed += 1/60;
    r.updateHuntTraps(f.state, 1/60);
  }
  assert.equal(f.state.motionSensorsV275[0].pulseSerial, 1);
  const active = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(deployed, active), true);
  const decoded = r.deserializeActiveHuntCheckpoint(active.nativeV14.snapshot, authored.level);
  assert.ok(decoded);
  const restored = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.motionSensorsV275), plain(f.state.motionSensorsV275));
  assert.equal(Object.keys(restored.motionRevealsV275).length, 0, "observations are sampled again, never permanent wall vision");
  for (const [label, mutate] of [
    ["refill", out => {out.nativeV14.snapshot.checkpoint.arsenal.slots[0].charges+=1;}],
    ["forged radius", out => {out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].radiusPx=1499;}],
    ["foreign owner", out => {out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].ownerId="other-hunter";}],
    ["wrong gear debit", out => {out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].id="audio-decoy:0";}],
  ]) assert.equal(r.inspectShipBoardingNativeResumeV14(changed(active, mutate), owner).status, "invalid-save", label);
  const rewound = changed(active, out => {
    out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].pulseSerial=0;
    out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].pulseInSeconds=0;
  });
  assert.equal(r.boardingNativeResumeCanAdvanceV14(active, rewound), false);
  f.state.elapsed += 20;
  r.updateHuntTraps(f.state, 20);
  assert.equal(f.state.motionSensorsV275.length, 0);
  const expired = capture(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(active, expired), true);
  const resurrected = changed(expired, out => {out.nativeV14.snapshot.checkpoint.motionSensorsV275=plain(active.nativeV14.snapshot.checkpoint.motionSensorsV275);});
  assert.equal(r.boardingNativeResumeCanAdvanceV14(expired, resurrected), false);
  const future = changed(active, out => {out.nativeV14.snapshot.checkpoint.motionSensorsV275[0].version=2;});
  assert.equal(r.inspectShipBoardingNativeResumeV14(future, owner).status, "future-version");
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
