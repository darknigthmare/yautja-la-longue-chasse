import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = build({ stdin: { contents: `
  export * from './app/game/systems/playerProstheticsV1.ts';
  export * from './app/game/systems/playerProstheticsAccessV1.ts';
  export { defaultSave, normalizeSave, parseSaveImport, writeSaveWithStatus, loadSaveWithStatus, applyMissionResult } from './app/game/save.ts';
  export { HOMEWORLD_INTERIORS_V64 } from './app/game/systems/homeworldInteriorsV64.ts';
  export { HOMEWORLD_BUILDINGS_V77 } from './app/game/systems/homeworldWorldV77.ts';
  export { homeworldBuildingDoorwayV64 } from './app/game/systems/homeworldGeometryV64.ts';
  export { SHIP_INTERIOR_25D_ROOMS } from './app/game/systems/shipInterior25d.ts';
`, resolveDir: root, loader: "ts" }, bundle: true, format: "esm", platform: "node", target: "es2022", write: false,
  loader: { ".json": "json" }, logLevel: "silent",
}).then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64"))).catch(error => { throw new Error(error.message); });

const owner = "2026-12-08T10:00:00.000Z";
const at = "2026-12-08T12:00:00.000Z";
const saveKey = "test-player-medical-v1";
function storage() {
  const data = new Map();
  return { data, fail: false, getItem(key) { return data.get(key) ?? null; }, setItem(key, value) { if (this.fail) throw new Error("full"); data.set(key, value); }, removeItem(key) { data.delete(key); } };
}
function clinicSave(m) {
  const save = m.defaultSave(owner);
  save.profile.clanMarks = 80;
  const room = m.HOMEWORLD_INTERIORS_V64.find(row => row.buildingId === "clan-lodge");
  const point = room.points.find(row => row.pointId === "medbay-service");
  const building = m.HOMEWORLD_BUILDINGS_V77.find(row => row.id === "clan-lodge");
  save.homeworld.locationV77 = { version: 1, layoutRevision: 1, ownerCreatedAt: owner, levelId: building.levelId,
    interiorId: "clan-lodge", exterior: m.homeworldBuildingDoorwayV64(building).approach, local: { x: point.x, y: point.y + 38 } };
  return save;
}
function elective(m, save) {
  return m.transactPlayerProstheticsV1(save.prostheticsV1, { ownerCreatedAt: owner, now: at, clanMarks: save.profile.clanMarks,
    isBadBlood: false, presence: m.playerHomeworldWorkshopPresenceV1(save) },
  { id: "clinic-install-1", expectedRevision: 0, action: "install", slot: "left-arm", modelId: "clan-arm", acknowledgeElective: true,
    electiveConsentKey: m.quotePlayerProsthesisV1(save.prostheticsV1 ?? m.emptyPlayerProstheticsV1(owner), "left-arm", "clan-arm", false).consentKey });
}

test("city reconstruction requires the actual treatment point, its interior and the campaign owner", async () => {
  const m = await bundle, save = clinicSave(m);
  assert.equal(m.playerHomeworldWorkshopPresenceV1(save).kind, "homeworld-interior");
  assert.equal(m.playerHomeworldWorkshopPresenceV1({ ...save, homeworld: { ...save.homeworld, locationV77: { ...save.homeworld.locationV77, local: { x: 5, y: 5 } } } }).kind, "remote");
  assert.equal(m.playerHomeworldWorkshopPresenceV1({ ...save, homeworld: { ...save.homeworld, locationV77: { ...save.homeworld.locationV77, interiorId: null, local: null } } }).kind, "remote");
  assert.equal(m.playerHomeworldWorkshopPresenceV1({ ...save, createdAt: at }).kind, "remote");
  assert.equal(m.playerHomeworldWorkshopPresenceV1({ ...save, homeworld: { ...save.homeworld, locationV77: { ...save.homeworld.locationV77, exterior: { x: 0, y: 0 } } } }).kind, "remote");
});

test("ship medical access is derived from native geometry; a room name or remote shortcut is insufficient", async () => {
  const m = await bundle, room = m.SHIP_INTERIOR_25D_ROOMS["medical-bay"];
  assert.equal(m.playerShipWorkshopPresenceV1({ roomId: "medical-bay", ...room.station.approach }).kind, "ship");
  assert.equal(m.playerShipWorkshopPresenceV1({ roomId: "medical-bay", ...room.spawn }).kind, "remote");
  assert.equal(m.playerShipWorkshopPresenceV1({ roomId: "galaxy-map", ...room.station.approach }).kind, "remote");
  assert.equal(m.playerShipWorkshopPresenceV1(null).kind, "remote");
});

test("campaign write atomically persists the implant and its exact price, then survives reload", async () => {
  const m = await bundle, store = storage();
  const initial = m.writeSaveWithStatus(clinicSave(m), store, saveKey);
  assert.equal(initial.persisted, true);
  const intervention = elective(m, initial.save);
  assert.equal(intervention.ok, true);
  const patch = m.playerProstheticsSavePatchV1(intervention, initial.save.profile);
  const saved = m.writeSaveWithStatus({ ...initial.save, ...patch }, store, saveKey);
  assert.equal(saved.persisted, true);
  const loaded = m.loadSaveWithStatus(store, saveKey).save;
  assert.equal(loaded.profile.clanMarks, 40);
  assert.equal(loaded.profile.honor, initial.save.profile.honor);
  assert.equal(loaded.profile.rankId, initial.save.profile.rankId);
  assert.equal(loaded.prostheticsV1.traditionalistStanding, -4);
  assert.equal(loaded.prostheticsV1.limbs["left-arm"].prosthesis.reason, "elective");
});

test("campaign writer refuses an unpaired price, dropped history or older medical revision", async () => {
  const m = await bundle, store = storage();
  const initial = m.writeSaveWithStatus(clinicSave(m), store, saveKey).save;
  const intervention = elective(m, initial);
  assert.equal(m.writeSaveWithStatus({ ...initial, prostheticsV1: intervention.state }, store, saveKey).failure, "save-conflict");
  const saved = m.writeSaveWithStatus({ ...initial, ...m.playerProstheticsSavePatchV1(intervention, initial.profile) }, store, saveKey);
  assert.equal(saved.persisted, true);
  assert.equal(m.writeSaveWithStatus({ ...saved.save, prostheticsV1: undefined }, store, saveKey).failure, "save-conflict");
  assert.equal(m.writeSaveWithStatus({ ...saved.save, prostheticsV1: m.emptyPlayerProstheticsV1(owner) }, store, saveKey).failure, "save-conflict");
  assert.equal(JSON.parse(store.getItem(saveKey)).profile.clanMarks, 40);
});

test("a failed durable write leaves the previous balance and medical history available", async () => {
  const m = await bundle, store = storage();
  const initial = m.writeSaveWithStatus(clinicSave(m), store, saveKey).save;
  const before = store.getItem(saveKey), intervention = elective(m, initial);
  store.fail = true;
  const failed = m.writeSaveWithStatus({ ...initial, ...m.playerProstheticsSavePatchV1(intervention, initial.profile) }, store, saveKey);
  assert.equal(failed.persisted, false); assert.equal(failed.failure, "write-failed");
  assert.equal(store.getItem(saveKey), before);
  assert.equal(initial.profile.clanMarks, 80); assert.equal(initial.prostheticsV1, undefined);
});

test("future and invalid dossiers remain recoverable and are refused by import and ordinary writes", async () => {
  const m = await bundle, save = clinicSave(m);
  const future = { ...save, prostheticsV1: { ...m.emptyPlayerProstheticsV1(owner), version: 2, futureProof: "retain" } };
  assert.equal(m.normalizeSave(future).prostheticsV1.futureProof, "retain");
  assert.equal(m.parseSaveImport(JSON.stringify(future)).failure, "future-version");
  const store = storage(); store.data.set(saveKey, JSON.stringify(future));
  const bytes = store.getItem(saveKey);
  assert.equal(m.writeSaveWithStatus(save, store, saveKey).persisted, false);
  assert.equal(store.getItem(saveKey), bytes);
  assert.equal(m.parseSaveImport(JSON.stringify({ ...save, prostheticsV1: { version: 1 } })).failure, "invalid-save");
});

test("medical failure settlement uses the counted live hunt lease and the same campaign transaction", async () => {
  const m = await bundle, store = storage();
  const initial = m.writeSaveWithStatus(clinicSave(m), store, saveKey).save;
  const result = { missionId: "jungle-vey", difficultyId: "hunter", outcome: "failed", score: 0, elapsedSeconds: 100,
    completedObjectiveIds: [], honorEvents: [], trophyQuality: null, trophyClaims: [], kills: 0, scans: 0, secondWindUsed: true, completedAt: at };
  const settled = m.applyMissionResult(initial, result);
  assert.equal(settled.missionProgress["jungle-vey"].attempts, 1);
  const lease = { ownerSaveCreatedAt: owner, missionId: "jungle-vey", encounterRun: 0, runId: "real-run-1" };
  const progress = { beforeAttempts: 0, afterAttempts: 1, protectedEncounter: false };
  const medical = m.settlePlayerProstheticsHuntV1(initial.prostheticsV1, owner, result, lease, progress);
  assert.equal(medical.ok, true); assert.equal(medical.state.traumas[0].sessionId, "real-run-1");
  assert.equal(medical.state.traumas[0].slot, "torso");
  const written = m.writeSaveWithStatus({ ...settled, prostheticsV1: medical.state }, store, saveKey);
  assert.equal(written.persisted, true);
  assert.equal(m.loadSaveWithStatus(store, saveKey).save.prostheticsV1.traumas.length, 1);
  assert.equal(m.settlePlayerProstheticsHuntV1(null, owner, result, lease, { ...progress, protectedEncounter: true }).state, null);
  assert.equal(m.settlePlayerProstheticsHuntV1(null, owner, result, { ...lease, encounterRun: 1 }, progress).ok, false);
  assert.equal(m.settlePlayerProstheticsHuntV1(null, owner, result, { ...lease, ownerSaveCreatedAt: at }, progress).ok, false);
  assert.equal(m.settlePlayerProstheticsHuntV1(null, owner, result, lease, { ...progress, afterAttempts: 0 }).ok, false);
});

test("fresh movement targets stay bounded on every frame and invalid old values retain full mobility", async () => {
  const m = await bundle;
  for (let frame = 0; frame < 600; frame++) assert.equal(m.playerRecoveryVelocityV1(300, .94), 282);
  assert.equal(m.playerRecoveryVelocityV1(-300, .97), -291);
  assert.equal(m.playerRecoveryVelocityV1(300, 0), 282);
  assert.equal(m.playerRecoveryVelocityV1(300, undefined), 300);
  assert.equal(m.playerRecoveryVelocityV1(300, NaN), 300);
});
