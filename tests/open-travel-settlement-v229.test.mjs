import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { attachGameClientPlanetaryWriteV1 } from "./helpers/game-client-planetary-write-v1.mjs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const W = qa.load("app/game/systems/homeworldOpenWorldV225.ts");
const H = qa.load("app/game/systems/huntingHoundsV147.ts");
const M = qa.load("app/game/systems/mobility/ledger.ts");
const mounts = qa.load("app/game/systems/mobility/mountsV153.ts");
const T = qa.load("app/game/systems/openTravelSettlementV229.ts");
const OWNER = "2026-01-01T00:00:00.000Z";
const COMPLETED = "2026-01-01T01:00:00.000Z";
const source = readFileSync("app/game/GameClient.tsx", "utf8");
const ast = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

/** Execute the actual callbacks and shared durable writer, without reproducing
 * their settlement or retry logic in the test. DOM setters only record outcomes. */
function callback(name, environment) {
  let declaration;
  const visit = node => {
    if ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)) && node.name?.getText(ast) === name) declaration = node;
    else ts.forEachChild(node, visit);
  };
  visit(ast);
  assert.ok(declaration, name);
  const implementation = ts.isFunctionDeclaration(declaration) ? declaration : declaration.initializer.arguments[0];
  const compiled = ts.transpileModule(`const handler = ${implementation.getText(ast)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  return new Function("environment", `with (environment) { ${compiled}; return handler; }`)(environment);
}

function seed(modelId = "foot") {
  let save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, honor: 300, rankId: "blooded", acquiredRankIdV166: "blooded", clanMarks: 10000 };
  const recruited = H.recruitHoundV147(H.emptyHuntingHoundsV147(), { id: "breche", name: "Brèche", catalogueId: "original-companion-01" });
  assert.ok(recruited.ok);
  const selected = H.selectHoundForHuntV147(recruited.state, "breche");
  assert.ok(selected.ok);
  save.houndsV147 = { ...selected.state, hounds: selected.state.hounds.map(hound => ({ ...hound, bond: 80 })) };
  if (modelId === "clan_hoverbike") {
    save.mobilityV1 = { ...M.createMobilityLedger(OWNER), circulationPermit: true };
    const purchased = M.actMobility(save, { type: "buy", modelId, expectedCost: 420, ownerCreatedAt: OWNER, expectedRevision: 0 });
    assert.ok(purchased.accepted, purchased.message);
    save = { ...save, mobilityV1: purchased.state, profile: { ...save.profile, clanMarks: purchased.clanMarks } };
  } else if (modelId === "kha_rha") {
    const act = command => {
      const result = mounts.actMountsV153(save, { ...command, ownerCreatedAt: OWNER, expectedRevision: save.mountsV153?.revision ?? 0 });
      assert.ok(result.accepted, result.message);
      save = { ...save, mountsV153: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
    };
    act({ type: "begin-trial", mountId: modelId });
    for (const [exerciseId, optionId] of Object.entries({ "approach-without-fire": "no-fire", "shared-scent": "scent-first", "short-circuit": "stop-return" }))
      act({ type: "trust-exercise", trialId: "trial-kha-rha", exerciseId, optionId, eventId: "travel-" + exerciseId });
    act({ type: "recruit", mountId: modelId, trialId: "trial-kha-rha" });
    Object.assign(save.mountsV153.mounts[0], { bond: 62, fatigue: 17, injury: 9 });
  }
  const rooms = qa.load("app/game/systems/homeworldInteriorsV64.ts");
  const forge = rooms.HOMEWORLD_INTERIORS_V64.find(room => room.buildingId === "deep-forge");
  const counter = forge.points.find(point => point.pointId === "forge-service");
  save.homeworld.locationV77 = { version: 1, layoutRevision: 1, ownerCreatedAt: OWNER, levelId: "-1A",
    exterior: { x: 1500, y: 1500 }, interiorId: "deep-forge", local: { x: counter.x, y: counter.y } };
  return save;
}

function journey(save, modelId = "foot", segments = [[1, 0, 0, 240]], rulesVersion = 2) {
  const isMount = modelId === "kha_rha";
  const owned = save.mobilityV1?.owned.find(vehicle => vehicle.id === modelId);
  const mount = save.mountsV153?.mounts.find(animal => animal.id === modelId);
  const setup = { companions: [{ kind: "hound", id: "breche", name: "Brèche", bond: 80 }], convoy: null, expeditions: [],
    ...(isMount ? { mountBond: mount.bond } : {}), ...(rulesVersion ? { rulesVersion, houndOrders: [{ tick: segments.reduce((n, item) => n + item[3], 0), order: "recall" }] } : {}) };
  const start = isMount ? { isMount: true, energy: 100 - mount.fatigue, condition: 100 - mount.injury }
    : { energy: owned?.energy ?? 100, condition: owned?.condition ?? 100 };
  const end = W.replayOpenTravelV227(modelId, start, setup, segments, owned?.upgrades);
  return {
    travel: { runId: "atomic-trip-" + modelId, ownerCreatedAt: save.createdAt, modelId, isMount,
      expectedRevision: modelId === "foot" ? null : isMount ? save.mountsV153.revision : save.mobilityV1.revision },
    exit: { completedAt: COMPLETED, setup, segments, visited: end.visited, delivered: null, condition: end.condition,
      energy: end.energy, distance: end.distance, houndKills: end.hound?.down.length ?? 0, kills: end.kills, discovered: end.discovered },
    end,
  };
}

function storage() {
  const values = new Map();
  return {
    values, quota: false, uncertain: false, readback: false,
    get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem(key) { if (key === saves.SAVE_STORAGE_KEY && this.readback) { this.readback = false; throw Error("readback"); } return values.get(key) ?? null; },
    setItem(key, value) {
      if (key === saves.SAVE_STORAGE_KEY && this.quota) throw new DOMException("quota", "QuotaExceededError");
      values.set(key, value);
      if (key === saves.SAVE_STORAGE_KEY && this.uncertain) { this.uncertain = false; this.readback = true; }
    },
    removeItem: key => values.delete(key),
  };
}

function fixture(initial = seed()) {
  const disk = storage();
  const saved = saves.writeSaveWithStatus(initial, disk);
  assert.ok(saved.persisted, saved.failure);
  const observations = { writes: 0, updates: [] };
  const environment = {
    ...T,
    ...qa.load("app/game/systems/mimicrySaveReferencesV276.ts"),
    mimicryWriteAttemptRefV276: { current: null },
    ...qa.load("app/game/systems/homeworldRegionsV68.ts"),
    ...qa.load("app/game/systems/homeworldContractsV68.ts"),
    ...qa.load("app/game/systems/minorArcsV160.ts"),
    ...qa.load("app/game/systems/homeworldSkiffProofW3S09.ts"),
    ...qa.load("app/game/systems/honorTribunalV147.ts"),
    ...qa.load("app/game/systems/clanChronicle.ts"),
    ...qa.load("app/game/systems/galacticChronologyV1.ts"),
    ...qa.load("app/game/systems/mobility/access.ts"),
    saveRef: { current: saved.save }, sessionAliveRef: { current: true }, entry: { ownerCreatedAt: OWNER },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null }, pendingSocialWriteRef: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null }, reserveCaptureWritePendingV1: false,
    setReserveCaptureWritePendingV1(value) { environment.reserveCaptureWritePendingV1 = value; },
    activeHuntSessionRef: { current: null }, screen: "mobility", stationReturnScreen: "homeworld", gameFocusedV89: true,
    settingsOpen: false, archiveTransferBusy: false, archiveRecoveryIssue: null, campaignSaveBusy: false, resumableHunt: null,
    setSave(value) { observations.save = value; }, setSaveFailure(value) { observations.failure = value; },
    setToast(value) { observations.toast = value; }, setHubLocation(value) { observations.hub = value; },
    setScreen(value) { observations.screen = value; environment.screen = value; },
    writeSaveWithStatus(value) { observations.writes++; observations.updates.push(structuredClone(value)); return saves.writeSaveWithStatus(value, disk); },
    reconcileSaveWrite(attempt, owner) { return saves.reconcileSaveWrite(attempt, owner, disk); },
  };
  attachGameClientPlanetaryWriteV1(environment);
  for (const name of ["reconcileMimicryAttemptV276", "writeCampaignAfterMimicryV276", "reserveIntakeStateChangedV1", "trackReserveCaptureWriteV1", "persistSocialProgress", "canCommitOpenTravelV229", "commitHomeworldRegionV68", "openHomeworldRegionV68", "onWildsReportV229"])
    environment[name] = callback(name, environment);
  return { disk, observations, environment, current: () => environment.saveRef.current };
}

test("preparation leaves old saves and replay versions intact; only a terminal receipt changes the registers", () => {
  for (const rules of [undefined, 2]) {
    const before = seed("clan_hoverbike"), trip = journey(before, "clan_hoverbike", [[1, 0, 0, 240]], rules);
    if (rules === undefined) { delete trip.exit.setup.rulesVersion; delete trip.exit.setup.houndOrders; }
    const bytes = JSON.stringify(before), record = JSON.stringify(trip);
    const prepared = T.prepareOpenTravelSettlementV229(before, trip.exit, trip.travel);
    assert.equal(prepared.status, "ready");
    assert.equal(JSON.stringify(before), bytes);
    assert.equal(JSON.stringify(trip), record);
    assert.equal(prepared.update.mobilityV1.revision, before.mobilityV1.revision + 1);
    assert.deepEqual(prepared.update.homeworldWildsV229.settledRuns, [trip.travel.runId]);
    assert.equal(T.prepareOpenTravelSettlementV229({ ...before, ...prepared.update }, trip.exit, trip.travel).status, "already-settled");
  }
});

test("an immediate empty return grants no receipt, bond or transport update", () => {
  const rig = fixture(seed("clan_hoverbike"));
  const trip = journey(rig.current(), "clan_hoverbike", []);
  const before = JSON.stringify(rig.current());
  assert.equal(rig.environment.onWildsReportV229(trip.exit, trip.travel).status, "accepted");
  assert.equal(rig.observations.writes, 0);
  assert.equal(JSON.stringify(rig.current()), before);
});

test("repeated refused gates leave the growing journey unpaid until its actual return", () => {
  const rig = fixture(seed("clan_hoverbike"));
  const short = journey(rig.current(), "clan_hoverbike", [[1, 0, 0, 100]]);
  const before = JSON.stringify(rig.current());
  for (let i = 0; i < 2; i++) {
    const refusal = rig.environment.commitHomeworldRegionV68("thermal-caves", undefined, short);
    assert.equal(refusal.status, "gate-refused");
    assert.match(refusal.message, /passeur/);
  }
  assert.equal(rig.observations.writes, 0);
  assert.equal(JSON.stringify(rig.current()), before);
  const full = journey(rig.current(), "clan_hoverbike", [[1, 0, 0, 240]]);
  assert.ok(full.end.distance > short.end.distance);
  assert.equal(rig.environment.onWildsReportV229(full.exit, full.travel).status, "accepted");
  assert.equal(rig.observations.writes, 1);
  assert.equal(rig.current().mobilityV1.owned[0].distance, full.end.distance);
  assert.equal(rig.current().houndsV147.hounds[0].bond, 81);
  assert.equal(rig.environment.onWildsReportV229(full.exit, full.travel).status, "already-settled");
  assert.equal(rig.observations.writes, 1);
});

for (const destination of ["return", "gate"]) for (const failure of ["quota", "readback"]) {
  test(`${destination}: ${failure} retries the native atomic write, including a write already durable on disk`, () => {
    const rig = fixture(seed("clan_hoverbike"));
    const trip = journey(rig.current(), "clan_hoverbike");
    const original = JSON.stringify(rig.current()), record = JSON.stringify(trip);
    const submit = () => destination === "return"
      ? rig.environment.onWildsReportV229(trip.exit, trip.travel)
      : rig.environment.commitHomeworldRegionV68("ash-marches", undefined, trip);
    if (failure === "quota") rig.disk.quota = true; else rig.disk.uncertain = true;
    assert.equal(submit().status, "write-refused");
    assert.equal(JSON.stringify(rig.current()), original, "unconfirmed memory stays before the whole transaction");
    assert.equal(rig.environment.screen, "mobility");
    assert.equal(rig.environment.campaignSaveBusy, false, "retry is not a campaign export operation");
    assert.equal(rig.environment.canCommitOpenTravelV229(OWNER), true);
    const diskAfterFailure = JSON.parse(rig.disk.values.get(saves.SAVE_STORAGE_KEY));
    assert.equal(diskAfterFailure.homeworldWildsV229?.settledRuns.includes(trip.travel.runId) ?? false, failure === "readback");
    assert.equal(!!diskAfterFailure.homeworldRegionV68, destination === "gate" && failure === "readback");
    rig.disk.quota = false;
    assert.equal(submit().status, "accepted");
    assert.equal(JSON.stringify(trip), record);
    const loaded = saves.loadSaveWithStatus(rig.disk);
    assert.equal(loaded.failure, null);
    assert.equal(loaded.save.houndsV147.hounds[0].bond, 81);
    assert.equal(loaded.save.mobilityV1.revision, trip.travel.expectedRevision + 1);
    assert.equal(loaded.save.mobilityV1.owned[0].distance, trip.end.distance);
    assert.equal(loaded.save.mobilityV1.owned[0].energy, trip.end.energy);
    assert.deepEqual(loaded.save.homeworldWildsV229.settledRuns, [trip.travel.runId]);
    assert.equal(!!loaded.save.homeworldRegionV68, destination === "gate");
    if (destination === "gate") assert.equal(loaded.save.homeworldRegionV68.runId, trip.travel.runId);
    assert.equal(rig.observations.writes, failure === "readback" ? 1 : 2);
    rig.environment.screen = "mobility";
    assert.equal(submit().status, "already-settled");
    assert.equal(rig.observations.writes, failure === "readback" ? 1 : 2);
  });
}

test("a worn mount returns from the same initial fatigue and injury as its live traversal, once", () => {
  const rig = fixture(seed("kha_rha"));
  const before = structuredClone(rig.current()), trip = journey(before, "kha_rha", [[1, 0, 0, 900]]);
  const expected = mounts.actMountsV153(before, { type: "open-ride", mountId: "kha_rha", ownerCreatedAt: OWNER,
    expectedRevision: trip.travel.expectedRevision, setup: trip.exit.setup, segments: trip.exit.segments });
  assert.ok(expected.accepted, expected.message);
  assert.equal(rig.environment.onWildsReportV229(trip.exit, trip.travel).status, "accepted");
  assert.deepEqual(rig.current().mountsV153, expected.state);
  assert.deepEqual(rig.current().mobilityV1, before.mobilityV1);
  assert.equal(rig.current().houndsV147.hounds[0].bond, 81);
  assert.equal(rig.environment.onWildsReportV229(trip.exit, trip.travel).status, "already-settled");
  assert.deepEqual(rig.current().mountsV153, expected.state);
  assert.equal(rig.observations.writes, 1);
});

test("a foreign departure, changed transport revision or future wilds register cannot partially settle", () => {
  for (const kind of ["owner", "revision", "future"]) {
    const rig = fixture(seed("clan_hoverbike"));
    const trip = journey(rig.current(), "clan_hoverbike");
    if (kind === "owner") trip.travel.ownerCreatedAt = "2025-01-01T00:00:00.000Z";
    if (kind === "revision") trip.travel.expectedRevision--;
    if (kind === "future") rig.current().homeworldWildsV229 = { version: 2, owner: OWNER, opaque: ["preserve"] };
    const before = JSON.stringify(rig.current());
    assert.equal(rig.environment.onWildsReportV229(trip.exit, trip.travel).status, "write-refused");
    assert.equal(rig.observations.writes, 0);
    assert.equal(JSON.stringify(rig.current()), before);
  }
});
