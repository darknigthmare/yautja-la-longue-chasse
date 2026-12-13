import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { transform } from "esbuild";
import ts from "typescript";
import { qa, saves } from "./helpers/first-interstellar-fixture-v173.mjs";
import { conquestAdmissionR2M037 } from "./helpers/war-conquest-r2-m037.mjs";
import { reserveIntakeCampaignV1 } from "./helpers/reserve-intake-campaign-v1.mjs";

const activities = qa.load("app/game/systems/lifeActivitiesV2.ts");
const life = qa.load("app/game/systems/lifePathsV1.ts");
const mentor = qa.load("app/game/systems/apprenticeMentorshipV2.ts");
const roster = qa.load("app/game/systems/apprenticeRosterV2.ts");
const predation = qa.load("app/game/systems/badBloodPredationV2.ts");
const nativePredation = qa.load("app/game/systems/badBloodNativeV3.ts");
const nativeChecksum = qa.load("app/game/systems/activeHuntSave.ts").activeHuntSnapshotChecksum;
const social = qa.load("app/game/systems/hunterSocialStandingV1.ts");
const data = qa.load("app/game/data.ts");
const leader = qa.load("app/game/systems/clanLeaderV212.ts");
const descent = qa.load("app/game/systems/queenDescent.ts");
const war = qa.load("app/game/systems/warConquestR2M037.ts");
const OWNER = "2026-12-01T10:00:00.000Z", NOW = "2026-12-09T12:00:00.000Z";
const clone = value => JSON.parse(JSON.stringify(value));
function adult() {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: "blooded", acquiredRankIdV166: "blooded", honor: 5000 };
  save.statistics = { ...save.statistics, missionsCompleted: 3 };
  return save;
}
function career(save, command) {
  const result = life.actLifePathV1(save, { ...command, expectedRevision: save.lifePathsV1?.revision ?? 0 });
  assert.equal(result.ok, true, result.message); return { ...save, lifePathsV1: result.state };
}
function teaching(save, command) {
  const result = mentor.actApprenticeMentorshipV2(save, { ...command, expectedRevision: save.apprenticeMentorshipV2?.revision ?? 0 });
  assert.equal(result.ok, true, result.message); return { ...save, apprenticeMentorshipV2: result.state };
}
function hunting(save, command) {
  const result = predation.actBadBloodPredationV2(save, { ...command, expectedRevision: save.badBloodPredationV2?.revision ?? 0 });
  assert.equal(result.ok, true, result.message); return result.save;
}
function nativeHunt(save, id = "jungle-vey") {
  const mission = data.MISSION_BY_ID[id];
  const result = { missionId: id, difficultyId: "hunter", outcome: "success", score: 80, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives.filter(o => o.required || o.kind === "extract").map(o => o.id),
    honorEvents: [], trophyQuality: "elite", trophyClaims: [{ id: `${id}-${save.missionProgress[id].attempts}`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: "pristine", quality: "elite" }],
    kills: 3, scans: 3, secondWindUsed: false, completedAt: NOW };
  const next = saves.applyMissionResult(save, result);
  assert.equal(next.missionProgress[id].attempts, save.missionProgress[id].attempts + 1);
  return next;
}
function mentorBeforeLesson(save = adult()) {
  const profile = roster.apprenticeProfileV2("apprentice-selka");
  save = teaching(save, { type: "enroll", id: profile.id, style: profile.preferredStyle });
  return nativeHunt(save, profile.missionId);
}
function memory() {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
function activeFixture(kind) {
  const base = kind === "mentorship" ? mentorBeforeLesson() : adult();
  const storage = memory(), initialized = saves.replaceSaveWithStatus(base, storage);
  assert.equal(initialized.persisted, true, initialized.failure);
  const active = kind === "career" ? career(initialized.save, { type: "start", missionId: "EN-01" })
    : kind === "mentorship" ? teaching(initialized.save, { type: "start-lesson" })
      : hunting(initialized.save, { type: "start", targetId: "BP-01", acknowledge: true });
  const written = saves.writeSaveWithStatus(active, storage); assert.equal(written.persisted, true, written.failure);
  return { storage, base: initialized.save, save: written.save };
}

test("each of the three active fields excludes the other two reducers and cannot swap its activity inside one write", () => {
  for (const kind of ["career", "mentorship", "predation"]) {
    const { save } = activeFixture(kind);
    assert.deepEqual(activities.activeLifeActivitiesV2(save), [kind]);
    assert.equal(activities.activeLifeActivityV2(save), kind);
    assert.equal(activities.lifeActivitiesCompatibleV2(save), true);
    if (kind !== "career") assert.equal(life.actLifePathV1(save, { type: "start", missionId: "EN-01", expectedRevision: save.lifePathsV1?.revision ?? 0 }).ok, false);
    if (kind !== "mentorship") assert.equal(mentor.actApprenticeMentorshipV2(save, { type: "enroll", id: "apprentice-selka", style: roster.apprenticeProfileV2("apprentice-selka").preferredStyle, expectedRevision: save.apprenticeMentorshipV2?.revision ?? 0 }).ok, false);
    if (kind !== "predation") assert.equal(predation.actBadBloodPredationV2(save, { type: "start", targetId: "BP-01", acknowledge: true, expectedRevision: save.badBloodPredationV2?.revision ?? 0 }).ok, false);
    const otherKind = kind === "predation" ? "career" : "predation", other = activeFixture(otherKind).save;
    assert.equal(activities.lifeActivityWriteAllowedV2(save, other), false);
  }
});

test("actual campaign writes refuse native hunt settlements, inventory rewards and parallel travel while a life field is active", () => {
  for (const kind of ["career", "mentorship", "predation"]) {
    const { storage, save } = activeFixture(kind), bytes = [...storage.values];
    const updates = [nativeHunt(save),
      { ...save, profile: { ...save.profile, clanMarks: save.profile.clanMarks + 1 } },
      { ...save, inventory: { ...save.inventory, weaponUpgrades: { ...save.inventory.weaponUpgrades, [Object.keys(save.inventory.weaponUpgrades)[0]]: 1 } } },
      { ...save, homeworld: { ...save.homeworld, evidenceIds: [...save.homeworld.evidenceIds, "suspect-trophy"] } },
      { ...save, statistics: { ...save.statistics, missionsStarted: save.statistics.missionsStarted + 1 } }];
    for (const [index, next] of updates.entries()) {
      const result = saves.writeSaveWithStatus(next, storage);
      assert.equal(result.persisted, false, `${kind} mutation ${index}: ${result.failure}`);
      assert.deepEqual([...storage.values], bytes, "a refused concurrent settlement does not change primary or backup");
    }
    assert.equal(activities.lifeActivityWriteAllowedV2(save, { ...save, spaceRoutesV159: { ...save.spaceRoutesV159, trip: {} } }), false);
  }
});

test("settings, passive play time, reload and a durable safe withdrawal remain available in all three fields", () => {
  for (const kind of ["career", "mentorship", "predation"]) {
    let { storage, save } = activeFixture(kind);
    const adjusted = saves.writeSaveWithStatus({ ...save, settings: { ...save.settings, masterVolume: 0.2 }, profile: { ...save.profile, playTimeSeconds: save.profile.playTimeSeconds + 1 } }, storage);
    assert.equal(adjusted.persisted, true, `${kind}: ${adjusted.failure}`);
    save = saves.loadSaveWithStatus(storage).save;
    assert.equal(activities.activeLifeActivityV2(save), kind);
    assert.equal(save.settings.masterVolume, 0.2);
    const next = kind === "career" ? career(save, { type: "abandon" }) : kind === "mentorship" ? teaching(save, { type: "abandon" }) : hunting(save, { type: "withdraw" });
    const returned = saves.writeSaveWithStatus(next, storage);
    assert.equal(returned.persisted, true, `${kind}: ${returned.failure}`);
    assert.equal(activities.activeLifeActivityV2(returned.save), null);
    assert.equal(saves.loadSaveWithStatus(storage).save.settings.masterVolume, 0.2);
  }
});

test("imports reject individually valid but simultaneously active journals, and preserve unknown future data", () => {
  const careerSave = activeFixture("career").save, mentorSave = activeFixture("mentorship").save, predatorSave = activeFixture("predation").save;
  for (const other of [{ apprenticeMentorshipV2: mentorSave.apprenticeMentorshipV2 }, { badBloodPredationV2: predatorSave.badBloodPredationV2 }]) {
    const conflicting = { ...careerSave, ...other };
    assert.equal(activities.lifeActivitiesCompatibleV2(conflicting), false);
    assert.equal(saves.parseSaveImport(JSON.stringify(conflicting)).failure, "invalid-save");
  }
  for (const name of ["apprenticeMentorshipV2", "badBloodPredationV2"]) {
    const future = { version: 3, ownerCreatedAt: OWNER, untouched: { memory: "keep this journal" } };
    const payload = { ...adult(), [name]: future };
    assert.deepEqual(saves.normalizeSave(payload)[name], future);
    assert.equal(saves.parseSaveImport(JSON.stringify(payload)).failure, "future-version");
  }
});

function shortest(width, height, obstacles, start, predicate) {
  const queue = [{ ...start, actions: [] }], seen = new Set([`${start.x},${start.y}`]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const here = queue[cursor]; if (predicate(here)) return here;
    for (const [action, dx, dy] of [["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]]) {
      const p = { x: here.x + dx, y: here.y + dy }, key = `${p.x},${p.y}`;
      if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height || seen.has(key) || obstacles.some(w => w.x === p.x && w.y === p.y)) continue;
      seen.add(key); queue.push({ ...p, actions: [...here.actions, action] });
    }
  }
  throw Error("No physical route");
}
function careerMission(save, id) {
  const mission = life.lifePathMissionV1(id); save = career(save, { type: "start", missionId: id });
  let position = mission.start;
  for (const goal of [...mission.objectives, mission.exit]) {
    const exit = goal === mission.exit;
    const path = shortest(mission.width, mission.height, [...mission.walls, ...mission.hazards], position,
      p => exit ? p.x === goal.x && p.y === goal.y : Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) <= 1);
    for (const action of [...path.actions, exit ? "extract" : "interact"]) save = career(save, { type: "field", action });
    position = path;
  }
  return career(save, { type: "settle" });
}
function federation() {
  let save = conquestAdmissionR2M037().traveled;
  const times = (count, value) => Array.from({ length: count }, () => value);
  for (const action of ["reserve-guard", "resolve-cession", "plan-convoy", "reserve-convoy", "deliver-convoy", "enter", "level", ...times(7, "right"), "sign", ...times(4, "left"), "level", ...times(13, "right"), "sign", ...times(16, "left"), "exit-canyon", "debrief"]) {
    const result = war.advanceConquestR2M037(save, { action, expectedRevision: save.warConquestR2M037?.revision ?? 0 });
    assert.equal(result.ok, true, result.message); save = { ...save, warConquestR2M037: result.state };
  }
  let state = leader.emptyClanLeaderV212(save.createdAt);
  const command = cmd => { const result = leader.actClanLeaderV212(state, cmd, { owner: save.createdAt, rank: "elder", honor: 12500 }); assert.equal(result.ok, true, result.message); state = result.state; };
  for (const hive of leader.WRITTEN_HIVES_V212) {
    const step = action => command({ type: "hive", hiveId: hive.id, action, revision: state.hives[hive.id]?.descent.revision ?? 0 });
    step("enter");
    for (let guard = 0; guard < 400 && !state.hives[hive.id]?.crest; guard++) {
      const run = state.hives[hive.id].descent.run;
      if (!run) step("enter");
      else if (run.enemyHealth === 0) step(run.floor >= 5 ? "extract" : "advance");
      else step(run.lane === descent.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard");
    }
    assert.equal(state.hives[hive.id]?.crest, true);
  }
  command({ type: "choose-path", path: "fondation" });
  for (const followerId of ["saar", "vek"]) command({ type: "recruit", followerId });
  command({ type: "declare", name: "Clan des Cendres" });
  save = { ...save, clanLeaderV212: state, profile: { ...save.profile, rankId: "elder", acquiredRankIdV166: "elder", honor: 12500 } };
  for (const id of ["FE-01", "FE-02", "FE-03"]) save = careerMission(save, id);
  return career(save, { type: "federate", name: "Les Trois Accords" });
}

test("one actually played predatory assault suspends the apprentice agreement and earned federation mandate without deleting their history", () => {
  let save = federation();
  assert.equal(life.getLifePathViewV1(save).federation.mandate, true);
  const profile = roster.apprenticeProfileV2("apprentice-selka");
  save = teaching(save, { type: "enroll", id: profile.id, style: profile.preferredStyle });
  const agreement = clone(save.apprenticeMentorshipV2), clan = clone(save.clanLeaderV212), accords = clone(save.lifePathsV1);
  save = hunting(save, { type: "start", targetId: "BP-01", acknowledge: true });
  for (let guard = 0; guard < 60 && !predation.getBadBloodPredationViewV2(save).active.run.attacked; guard++) {
    const { run, target } = predation.getBadBloodPredationViewV2(save).active;
    const d = Math.abs(run.x - run.target.x) + Math.abs(run.y - run.target.y);
    const action = !run.observed && d <= 4 ? "observe" : run.observed && d === 1 ? "attack"
      : shortest(8, 6, [...target.walls, run.target], run, p => Math.abs(p.x - run.target.x) + Math.abs(p.y - run.target.y) === 1).actions[0];
    save = hunting(save, { type: "field", action });
  }
  assert.equal(predation.getBadBloodPredationViewV2(save).attacks, 1);
  const standing = social.getHunterSocialStandingV1(save);
  assert.equal(standing.badBlood, true); assert.equal(standing.clanOfficeAllowed, false); assert.equal(standing.clanTrainingAllowed, false);
  assert.deepEqual(save.apprenticeMentorshipV2, agreement);
  assert.deepEqual(save.clanLeaderV212, clan);
  assert.deepEqual(save.lifePathsV1, accords);
  const lifeView = life.getLifePathViewV1(save);
  assert.equal(lifeView.federation.mandate, false); assert.equal(lifeView.federation.members.length, 3);
  assert.equal(mentor.getApprenticeMentorshipViewV2(save).activeProfile.id, profile.id);
  assert.ok(mentor.getApprenticeMentorshipViewV2(save).reasons.some(reason => reason.includes("Bad Blood")));
  save = hunting(save, { type: "withdraw" });
  assert.equal(mentor.actApprenticeMentorshipV2(save, { type: "start-lesson", expectedRevision: agreement.revision }).ok, false);
  assert.equal(life.getLifePathViewV1(save).federation.mandate, false);
});

// Extract the production entry, availability gate and common persistence
// callback. The harness supplies browser refs/storage, not a copied retry path.
const clientSource = await readFile(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
const clientTree = ts.createSourceFile("GameClient.tsx", clientSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function clientDeclaration(name) {
  let declaration;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && (node.name.getText(clientTree) === name ||
      ts.isArrayBindingPattern(node.name) && node.name.elements.some(element => ts.isBindingElement(element) && element.name.getText(clientTree) === name))) declaration = node;
    ts.forEachChild(node, visit);
  }
  visit(clientTree); assert.ok(declaration?.initializer, `Production declaration ${name} is present`);
  return declaration;
}
function clientInitializer(name, callback = false) {
  let initializer = clientDeclaration(name).initializer;
  if (callback) { assert.ok(ts.isCallExpression(initializer)); initializer = initializer.arguments[0]; }
  return initializer.getText(clientTree);
}
const captureState = clientDeclaration("reserveCaptureWritePendingV1");
const captureChange = clientTree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "reserveIntakeStateChangedV1");
assert.ok(captureChange, "The actual capture-ledger change detector is present");
const callbackHarness = await transform(`
${captureChange.getText(clientTree)}
export function mount(initial, api, storage, key) {
  const { activeLifeActivityV2, actBadBloodNativeV3, actBadBloodPredationV2, actLifePathV1, actApprenticeMentorshipV2, confirmedMainlineYearV1, retainUnchangedSaveReferencesV276 } = api;
  const saveRef = { current: initial }, sessionAliveRef = { current: true };
  const { planetaryWriteStateRefV1, planetaryWriterOwnsRefV1, planetaryClockRefV1, readPlanetaryClockV1 } = api.attachGameClientPlanetaryWriteV1({ saveRef });
  const pendingTrophyCommitRef = { current: null }, pendingTerminalRunRef = { current: null };
  const activeHuntSessionRef = { current: null }, pendingTemporalRouteRefV1 = { current: null }, pendingTemporalProgressionRefV1 = { current: null };
  const entry = { ownerCreatedAt: initial.createdAt }, screen = "clan-chronicle", gameFocusedV89 = true;
  const archiveTransferBusy = false, archiveRecoveryIssue = null, campaignSaveBusy = false, resumableHunt = null, lifePathsOpen = true;
  let settingsOpen = false, rendered = initial, failure = null, toast = "", renderedCapturePending;
  const useRef = current => ({ current });
  const useState = initialValue => {
    renderedCapturePending = initialValue;
    return [initialValue, next => { renderedCapturePending = typeof next === "function" ? next(renderedCapturePending) : next; }];
  };
  const setSave = next => { rendered = next; }, setSaveFailure = next => { failure = next; }, setToast = next => { toast = next; };
  const isExplorationMission = () => false, explorationWriteFailure = () => null, reconcileHuntWrite = () => null;
  const writeSaveWithStatus = next => api.writeSaveWithStatus(next, storage, key);
  const reconcileSaveWrite = (attempt, owner) => api.reconcileSaveWrite(attempt, owner, storage, key);
  const pendingSocialWriteRef = ${clientInitializer("pendingSocialWriteRef")};
  const mimicryWriteAttemptRefV276 = ${clientInitializer("mimicryWriteAttemptRefV276")};
  const reserveCapturePendingUpdateRefV1 = ${clientInitializer("reserveCapturePendingUpdateRefV1")};
  const ${captureState.name.getText(clientTree)} = ${captureState.initializer.getText(clientTree)};
  const trackReserveCaptureWriteV1 = ${clientInitializer("trackReserveCaptureWriteV1", true)};
  const reconcileMimicryAttemptV276 = ${clientInitializer("reconcileMimicryAttemptV276", true)};
  const writeCampaignAfterMimicryV276 = ${clientInitializer("writeCampaignAfterMimicryV276", true)};
  const persistSocialProgress = ${clientInitializer("persistSocialProgress", true)};
  const elderRiteAvailable = ${clientInitializer("elderRiteAvailable", true)};
  const onLifePathActionV1 = ${clientInitializer("onLifePathActionV1", true)};
  const onApprenticeActionV2 = ${clientInitializer("onApprenticeActionV2", true)};
  const onBadBloodPredationCommandV2 = ${clientInitializer("onBadBloodPredationCommandV2", true)};
  const onBadBloodNativeCommandV3 = ${clientInitializer("onBadBloodNativeCommandV3", true)};
  return { native: onBadBloodNativeCommandV3, act: onBadBloodPredationCommandV2, career: onLifePathActionV1, teaching: onApprenticeActionV2,
    social: persistSocialProgress, setSettings(value) { settingsOpen = value; },
    get captureWritePending() { return renderedCapturePending; }, get capturePendingUpdate() { return reserveCapturePendingUpdateRefV1.current; },
    get pendingSocialWrite() { return pendingSocialWriteRef.current; },
    get save() { return saveRef.current; }, get rendered() { return rendered; }, get failure() { return failure; }, get toast() { return toast; } };
}`, { loader: "ts", format: "esm", target: "es2022" });
const { mount: mountPredation } = await import(`data:text/javascript;base64,${Buffer.from(callbackHarness.code).toString("base64")}`);
const callbackApi = { attachGameClientPlanetaryWriteV1, ...saves, ...activities, ...predation, ...nativePredation, ...life, ...mentor,
  ...qa.load("app/game/systems/galacticChronologyV1.ts"), ...qa.load("app/game/systems/mimicrySaveReferencesV276.ts") };

test("the actual GameClient predation callback acknowledges an uncertain crime once and rejects a different stale field gesture", () => {
  const api = callbackApi;
  for (const recovery of ["same", "different"]) {
    const key = `predation-client-${recovery}`, values = new Map(), faults = { readback: false, nextRead: false, quota: false };
    let writes = 0;
    const storage = {
      getItem(name) { if (name === key && faults.nextRead) { faults.nextRead = false; throw Error("uncertain acknowledgement"); } return values.get(name) ?? null; },
      setItem(name, value) { if (name === key) { if (faults.quota) throw new DOMException("Full", "QuotaExceededError"); writes++; } values.set(name, value);
        if (name === key && faults.readback) { faults.readback = false; faults.nextRead = true; } },
      removeItem(name) { values.delete(name); },
    };
    const initial = saves.writeSaveWithStatus(adult(), storage, key); assert.equal(initial.persisted, true);
    let component = mountPredation(initial.save, api, storage, key);
    const start = { type: "start", targetId: "BP-01", acknowledge: true, expectedRevision: 0 };
    component.setSettings(true); assert.equal(component.act(start).ok, false); component.setSettings(false);
    faults.quota = true; assert.equal(component.act(start).ok, false);
    assert.equal(component.save.badBloodPredationV2, undefined); faults.quota = false;
    assert.equal(component.act(start).ok, true);
    for (let guard = 0; guard < 60; guard++) {
      const { run, target } = predation.getBadBloodPredationViewV2(component.save).active;
      const distance = Math.abs(run.x - run.target.x) + Math.abs(run.y - run.target.y);
      if (run.observed && distance === 1) break;
      const action = !run.observed && distance <= 4 ? "observe" : shortest(8, 6, [...target.walls, run.target], run, p => Math.abs(p.x - run.target.x) + Math.abs(p.y - run.target.y) === 1).actions[0];
      assert.equal(component.act({ type: "field", action, expectedRevision: component.save.badBloodPredationV2.revision }).ok, true);
    }
    const before = component.save, attack = { type: "field", action: "attack", expectedRevision: before.badBloodPredationV2.revision };
    faults.readback = true; assert.equal(component.act(attack).ok, false);
    assert.equal(component.save, before); assert.equal(component.rendered, before);
    assert.equal(component.failure, "write-failed");
    const crimeBytes = values.get(key), crimeWrites = writes;
    assert.equal(JSON.parse(crimeBytes).justice.declaration, "bad-blood");
    const retried = component.act(recovery === "same" ? attack : { ...attack, action: "guard" });
    assert.equal(retried.ok, recovery === "same");
    assert.equal(values.get(key), crimeBytes); assert.equal(writes, crimeWrites);
    assert.equal(component.save.profile.honor, before.profile.honor - predation.PREDATION_ASSAULT_HONOR_LOSS_V2);
    assert.equal(component.save.justice.incidents.filter(item => item.id === "predation-bp01").length, 1);
    assert.equal(component.save.badBloodPredationV2.active.history.at(-1), "attack");
    assert.equal(component.act(attack).ok, false, "the acknowledged old revision cannot attack again");
    component = mountPredation(saves.loadSaveWithStatus(storage, key).save, api, storage, key);
    assert.equal(component.act({ type: "withdraw", expectedRevision: component.save.badBloodPredationV2.revision }).ok, true);
    assert.equal(component.save.justice.declaration, "bad-blood"); assert.equal(component.save.badBloodPredationV2.active, null);
  }
});

test("an unconfirmed played capture refuses all three life activities without consuming its receipt, then releases them after exact acknowledgement", () => {
  for (const fault of ["quota", "readback"]) {
    const c = reserveIntakeCampaignV1(qa, { key: `life-capture-${fault}` });
    const persistFixture = next => {
      const written = saves.writeSaveWithStatus(next, c.game.storage, c.game.key);
      assert.equal(written.persisted, true, written.failure); c.game.save = written.save;
    };
    // Earn the ordinary Enforcer prerequisites and a fresh mentor report before
    // capture. Each rejected request below is otherwise valid in its reducer.
    for (let count = 0; count < 3; count++) persistFixture(nativeHunt(c.game.save));
    const profile = roster.apprenticeProfileV2("apprentice-selka");
    persistFixture(teaching(c.game.save, { type: "enroll", id: profile.id, style: profile.preferredStyle }));
    persistFixture(nativeHunt(c.game.save, profile.missionId));
    c.startCapture(); c.captureToDecision();
    const proposal = c.sourceProposal({ type: "capture", action: "spare" });
    const update = { endgameV213: proposal.candidate.endgameV213 };
    const component = mountPredation(c.game.save, callbackApi, c.game.storage, c.game.key);
    const before = component.save;
    const commands = {
      career: { type: "start", missionId: "EN-01", expectedRevision: before.lifePathsV1?.revision ?? 0 },
      teaching: { type: "start-lesson", expectedRevision: before.apprenticeMentorshipV2.revision },
      predation: { type: "start", targetId: "BP-01", acknowledge: true, expectedRevision: before.badBloodPredationV2?.revision ?? 0 },
    };
    assert.equal(life.actLifePathV1(before, commands.career).ok, true);
    assert.equal(mentor.actApprenticeMentorshipV2(before, commands.teaching).ok, true);
    assert.equal(predation.actBadBloodPredationV2(before, commands.predation).ok, true);
    c.game.storage.failPrimary = fault === "quota";
    c.game.storage.failNextReadback = fault === "readback";
    assert.equal(component.social(update), false);
    assert.equal(component.captureWritePending, true);
    const receipt = component.pendingSocialWrite, captureUpdate = component.capturePendingUpdate;
    assert.ok(receipt); assert.equal(captureUpdate, receipt.updateSerialized);
    const bytes = c.game.storage.getItem(c.game.key), writes = c.game.storage.writes.length;
    assert.equal(component.career(commands.career), false);
    assert.equal(component.teaching(commands.teaching), false);
    assert.equal(component.act(commands.predation).ok, false);
    assert.equal(component.save, before); assert.equal(component.rendered, before);
    assert.equal(c.game.storage.getItem(c.game.key), bytes); assert.equal(c.game.storage.writes.length, writes);
    assert.equal(component.pendingSocialWrite, receipt); assert.equal(component.capturePendingUpdate, captureUpdate);
    assert.equal(component.captureWritePending, true);
    assert.match(component.toast, /capture attend sa confirmation/);
    c.game.storage.failPrimary = false;
    assert.equal(component.social(structuredClone(update)), true);
    assert.equal(component.captureWritePending, false); assert.equal(component.pendingSocialWrite, null);
    assert.deepEqual(component.save.endgameV213, proposal.candidate.endgameV213);
    assert.equal(component.act(commands.predation).ok, true, "acknowledging the capture releases a fresh valid life action");
    assert.equal(component.act({ type: "withdraw", expectedRevision: component.save.badBloodPredationV2.revision }).ok, true);
    assert.deepEqual(c.restored(), component.save);
  }
});


test("the actual GameClient native callback reconciles the same uncertain first hit exactly once", () => {
  const key = "native-predation-client-v3", values = new Map(), faults = { readback: false, nextRead: false };
  let writes = 0;
  const storage = {
    getItem(name) { if (name === key && faults.nextRead) { faults.nextRead = false; throw Error("uncertain native acknowledgement"); } return values.get(name) ?? null; },
    setItem(name, value) { values.set(name, value); if (name === key) { writes++; if (faults.readback) { faults.readback = false; faults.nextRead = true; } } },
    removeItem(name) { values.delete(name); },
  };
  const initial = saves.writeSaveWithStatus(adult(), storage, key); assert.equal(initial.persisted, true);
  const client = mountPredation(initial.save, callbackApi, storage, key);
  const start = { type: "start", targetId: "NBP-01", expectedRevision: 0 };
  client.setSettings(true); assert.equal(client.native(start), false); client.setSettings(false);
  assert.equal(client.native(start), true);
  const before = client.save, run = before.badBloodNativeV3.active;
  // Callback-boundary persistence fixture. Full native body/terrain snapshots
  // are separately exercised by bad-blood-native-canvas-v3.test.mjs.
  const checkpoint = { customLevelV1: run.levelBinding, elapsed: 1, phase: "target",
    badBloodNativeV3: { runId: run.runId, targetId: run.targetId, consent: true, assault: true, killed: false },
    boss: { id: "mission-boss", health: run.maxHealth - 25, maxHealth: run.maxHealth, alive: true },
    player: { health: 100, maxHealth: 100, x: 160, y: 508, width: 72, height: 116 } };
  const attack = { type: "strike", expectedRevision: before.badBloodNativeV3.revision, runId: run.runId,
    strike: { targetId: run.targetId, enemyId: "mission-boss", attacker: "player", healthBefore: run.maxHealth,
      healthAfter: run.maxHealth - 25, maxHealth: run.maxHealth, elapsed: 1, consent: true },
    persistence: { snapshot: { version: 1, nextCheckpointIndex: 0, checksum: nativeChecksum(JSON.stringify(checkpoint)), checkpoint }, retryCheckpoint: null, elapsed: 1 } };
  faults.readback = true; assert.equal(client.native(attack), false);
  assert.equal(client.save, before); assert.equal(client.rendered, before);
  assert.equal(client.failure, "write-failed");
  const committedBytes = values.get(key), committedWrites = writes;
  assert.equal(JSON.parse(committedBytes).justice.declaration, "bad-blood");
  assert.equal(client.native(attack), true);
  assert.equal(values.get(key), committedBytes); assert.equal(writes, committedWrites);
  assert.equal(client.save.profile.honor, before.profile.honor - nativePredation.NATIVE_PREDATION_ASSAULT_LOSS_V3);
  assert.equal(client.save.justice.incidents.filter(item => item.id === "predation-native01").length, 1);
  assert.equal(client.native(attack), false, "a stale acknowledged strike cannot be charged twice");
});
