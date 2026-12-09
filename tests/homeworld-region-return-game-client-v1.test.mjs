import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

// Execute the actual React callbacks together with the production reducers,
// save validator, writer and recovery. Storage, clock and React setters are
// controlled boundaries; the result fixture does not claim a played victory.
const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const world = qa.load("app/game/systems/homeworld.ts");
const ledger = qa.load("app/game/systems/homeworldRegionHuntLedgerV1.ts");
const hunts = qa.load("app/game/systems/homeworldRegionHuntV1.ts");
const campaign = qa.load("app/game/systems/homeworldCampaignActsV1.ts");
const chronology = qa.load("app/game/systems/galacticChronologyV1.ts");
const source = fs.readFileSync("app/game/GameClient.tsx", "utf8");
const ast = ts.createSourceFile("GameClient.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function clientDeclaration(name) {
  let declaration;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && (node.name.getText(ast) === name ||
        ts.isArrayBindingPattern(node.name) && node.name.elements.some(element =>
          ts.isBindingElement(element) && element.name.getText(ast) === name))) declaration = node;
    else ts.forEachChild(node, visit);
  };
  visit(ast);
  assert.ok(declaration, `actual ${name} callback exists`);
  return declaration;
}
function actualValue(node, environment) {
  const compiled = ts.transpileModule(`return (${node.getText(ast)});`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } });
  return new Function(...Object.keys(environment), compiled.outputText)(...Object.values(environment));
}
function callback(name, environment) {
  return actualValue(clientDeclaration(name).initializer.arguments[0], environment);
}
const captureChangeFunction = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "reserveIntakeStateChangedV1");
assert.ok(captureChangeFunction, "the actual capture-ledger change detector exists");
const captureRefInitializer = clientDeclaration("reserveCapturePendingUpdateRefV1").initializer;
const captureStateInitializer = clientDeclaration("reserveCaptureWritePendingV1").initializer;
const OWNER = "2026-12-09T08:00:00.000Z";
const FIRST_AT = "2026-12-09T09:00:00.000Z";
const RETRY_AT = "2026-12-09T10:00:00.000Z";
const REGION = "cold-crown";
const clone = value => JSON.parse(JSON.stringify(value));
const resultFor = (regionId = REGION, outcome = "abandoned") =>
  hunts.homeworldRegionHuntOutcomeV1({ outcome, honorEvents: [] }, regionId);

function client(initial = saves.defaultSave(OWNER), regionId = REGION, campaignStepId = null) {
  const bytes = new Map(), writes = [], saveFailures = [], published = [], closed = [], toasts = [];
  const disk = {
    quota: false, writeThenThrow: false, loseReadback: false, failNextRead: false,
    get length() { return bytes.size; }, key: i => [...bytes.keys()][i] ?? null,
    getItem(key) {
      if (key === saves.SAVE_STORAGE_KEY && this.failNextRead) {
        this.failNextRead = false;
        throw Error("fixture unavailable readback");
      }
      return bytes.get(key) ?? null;
    },
    setItem(key, value) {
      if (key === saves.SAVE_STORAGE_KEY && this.quota) throw new DOMException("fixture full", "QuotaExceededError");
      bytes.set(key, value);
      if (key !== saves.SAVE_STORAGE_KEY) return;
      writes.push(JSON.parse(value));
      if (this.writeThenThrow) { this.writeThenThrow = false; throw Error("fixture wrote then threw"); }
      if (this.loseReadback) { this.loseReadback = false; this.failNextRead = true; }
    },
    removeItem: key => bytes.delete(key),
  };
  const initialWrite = saves.writeSaveWithStatus(initial, disk);
  assert.equal(initialWrite.persisted, true, initialWrite.failure);
  writes.length = 0;
  const clock = { now: FIRST_AT };
  class FixtureDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock.now])); }
  }
  const hunt = { owner: OWNER, regionId, seed: 104729, campaignStepId, reusedTerrainR5A: false, rider: null };
  const env = {
    ...ledger, ...campaign, ...chronology,
    HOMEWORLD_REGIONS: world.HOMEWORLD_REGIONS,
    HOMEWORLD_REGION_IDS_V1: world.HOMEWORLD_REGIONS.map(region => region.id),
    Date: FixtureDate,
    regionHuntV1: hunt,
    regionHuntSessionRefV1: { current: hunt }, regionHuntReturnRefV1: { current: null },
    saveRef: { current: initialWrite.save }, sessionAliveRef: { current: true },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null },
    pendingSocialWriteRef: { current: null }, activeHuntSessionRef: { current: null },
    // These callbacks must not be used by a homeworld-only report.
    isExplorationMission: () => assert.fail("no active exploration"),
    explorationWriteFailure: () => assert.fail("no exploration write"),
    reconcileHuntWrite: () => assert.fail("no campaign hunt sidecar"),
    writeSaveWithStatus: save => saves.writeSaveWithStatus(save, disk),
    reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, disk),
    setSave: save => published.push(save),
    setSaveFailure: failure => saveFailures.push(failure),
    setToast: message => toasts.push(message),
    setRegionHuntV1: value => { closed.push(value); env.regionHuntV1 = value; },
  };
  // Only React hook storage is supplied here; the capture lock and change
  // detector execute the actual GameClient declarations and callback.
  let renderedCapturePending;
  const captureHooks = {
    useRef: current => ({ current }),
    useState(initialValue) {
      renderedCapturePending = initialValue;
      return [initialValue, next => {
        renderedCapturePending = typeof next === "function" ? next(renderedCapturePending) : next;
      }];
    },
  };
  env.reserveCapturePendingUpdateRefV1 = actualValue(captureRefInitializer, captureHooks);
  [, env.setReserveCaptureWritePendingV1] = actualValue(captureStateInitializer, captureHooks);
  Object.defineProperty(env, "reserveCaptureWritePendingV1", { enumerable: true, get: () => renderedCapturePending });
  env.reserveIntakeStateChangedV1 = actualValue(captureChangeFunction, {});
  env.trackReserveCaptureWriteV1 = callback("trackReserveCaptureWriteV1", env);
  env.persistSocialProgress = callback("persistSocialProgress", env);
  return { env, clock, disk, bytes, writes, saveFailures, published, closed, toasts,
    complete: callback("completeRegionHuntV1", env),
    bindComplete: () => callback("completeRegionHuntV1", env),
    stored: () => JSON.parse(bytes.get(saves.SAVE_STORAGE_KEY)),
  };
}

test("a quota refusal retains the same report; retry writes once with its original timestamp then closes", () => {
  const c = client(), result = resultFor(), before = c.bytes.get(saves.SAVE_STORAGE_KEY);
  c.disk.quota = true;
  assert.equal(c.complete(result), false);
  const pending = c.env.regionHuntReturnRefV1.current;
  assert.ok(pending);
  assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
  assert.equal(c.env.regionHuntSessionRefV1.current, c.env.regionHuntV1);
  assert.equal(c.closed.length, 0);
  assert.equal(c.published.length, 0);
  assert.equal(c.saveFailures.at(-1), "write-failed");
  c.clock.now = RETRY_AT;
  c.disk.quota = false;
  assert.equal(c.complete(result), true);
  const entry = c.stored().homeworld.regionHuntsV1[REGION];
  assert.equal(entry.attempts, 1);
  assert.equal(entry.lastPlayedAt, FIRST_AT);
  assert.equal(entry.lastOutcome, "withdrawn");
  assert.equal(entry.seed, 104729);
  assert.equal(c.writes.length, 1);
  assert.deepEqual(c.closed, [null]);
  assert.equal(c.env.regionHuntReturnRefV1.current, null);
  assert.equal(c.env.regionHuntSessionRefV1.current, null);
  assert.equal(c.complete(result), false, "the already rendered callback cannot report a second time");
  assert.equal(c.writes.length, 1);
});

for (const failure of ["writeThenThrow", "loseReadback"]) {
  test(`an uncertain ${failure} is recovered without another write, timestamp or attempt`, () => {
    const c = client(), result = resultFor();
    c.disk[failure] = true;
    assert.equal(c.complete(result), false);
    assert.equal(c.writes.length, 1, "the primary already contains this report");
    const durable = c.bytes.get(saves.SAVE_STORAGE_KEY);
    assert.equal(c.stored().homeworld.regionHuntsV1[REGION].attempts, 1);
    assert.equal(c.env.saveRef.current.homeworld.regionHuntsV1, undefined, "memory has not acknowledged it");
    assert.equal(c.closed.length, 0);
    c.clock.now = RETRY_AT;
    assert.equal(c.complete(result), true);
    assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), durable);
    assert.equal(c.writes.length, 1);
    assert.equal(c.env.saveRef.current.homeworld.regionHuntsV1[REGION].lastPlayedAt, FIRST_AT);
    assert.equal(c.env.saveRef.current.homeworld.regionHuntsV1[REGION].attempts, 1);
    assert.equal(c.env.pendingSocialWriteRef.current, null);
    assert.deepEqual(c.closed, [null]);
  });
}

test("a retry cannot substitute a different result for the frozen report", () => {
  const c = client(), result = resultFor();
  c.disk.quota = true;
  assert.equal(c.complete(result), false);
  const pending = c.env.regionHuntReturnRefV1.current;
  c.disk.quota = false;
  assert.equal(c.complete(resultFor(REGION, "success")), false);
  assert.equal(c.env.regionHuntReturnRefV1.current, pending);
  assert.equal(c.writes.length, 0);
  assert.equal(c.closed.length, 0);
  assert.equal(c.complete(result), true);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].outcome, "withdrawn");
});

test("dead sessions, foreign owners, wrong regions and stale same-region callbacks cannot write or close", () => {
  const mutations = [
    env => { env.sessionAliveRef.current = false; },
    env => { env.saveRef.current = saves.defaultSave("2026-12-09T08:30:00.000Z"); },
    env => { env.regionHuntSessionRefV1.current = null; },
    env => { env.regionHuntSessionRefV1.current = { ...env.regionHuntV1 }; },
  ];
  for (const mutate of mutations) {
    const c = client(), before = c.bytes.get(saves.SAVE_STORAGE_KEY);
    mutate(c.env);
    assert.equal(c.complete(resultFor()), false);
    assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
    assert.equal(c.writes.length, 0);
    assert.equal(c.closed.length, 0);
    assert.equal(c.env.regionHuntReturnRefV1.current, null);
  }
  const c = client();
  assert.equal(c.complete(resultFor("ash-marches")), false);
  c.env.regionHuntV1 = null;
  assert.equal(c.bindComplete()(resultFor()), false);
  assert.equal(c.writes.length, 0);
});

test("recovery of an unrelated social write refreshes the report before retry, preserving that progress", () => {
  const c = client();
  const updatedHomeworld = { ...c.env.saveRef.current.homeworld, evidenceIds: ["suspect-trophy"] };
  c.disk.writeThenThrow = true;
  assert.equal(c.env.persistSocialProgress({ homeworld: updatedHomeworld }), false);
  assert.equal(c.writes.length, 1);
  assert.equal(c.complete(resultFor()), false, "recover prior action before accepting the report");
  assert.deepEqual(c.env.saveRef.current.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(c.env.regionHuntReturnRefV1.current.playedAt, FIRST_AT, "keep the original report time while waiting to rebase");
  assert.equal(c.env.pendingSocialWriteRef.current, null);
  assert.equal(c.closed.length, 0);
  assert.equal(c.writes.length, 1);
  c.clock.now = RETRY_AT;
  assert.equal(c.complete(resultFor()), true);
  assert.equal(c.writes.length, 2);
  assert.deepEqual(c.stored().homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].attempts, 1);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].lastPlayedAt, FIRST_AT);
});

test("the regional entry and eligible campaign step share one atomic write and one recovery", () => {
  const initial = saves.defaultSave(OWNER), stepId = "act1-flanc-marque", regionId = "ash-marches";
  initial.homeworld.evidenceIds = ["suspect-trophy"];
  // Declared prerequisite report, in the real persistent shape. The campaign
  // reducer's lightweight {reportedAt} examples are not valid save payloads.
  initial.homeworld.expeditions[regionId] = { expeditionId: regionId,
    trueTrailInspected: true, falseTrailRejected: true, obstacleMoved: true,
    convoyRecovered: true, shortcutOpened: true, secretFound: false, ticks: 1200 };
  assert.equal(campaign.homeworldCampaignHuntStepForRegionV1(initial.homeworld, regionId), stepId);
  const c = client(initial, regionId, stepId), result = resultFor(regionId, "success");
  assert.equal(campaign.homeworldCampaignHuntStepForRegionV1(c.env.saveRef.current.homeworld, regionId), stepId);
  c.disk.writeThenThrow = true;
  assert.equal(c.complete(result), false);
  const stored = c.stored();
  assert.equal(stored.homeworld.regionHuntsV1[regionId].attempts, 1);
  assert.equal(stored.homeworld.campaignActsV1.steps[stepId].at, FIRST_AT);
  assert.equal(stored.homeworld.campaignActsV1.steps[stepId].seed, 104729);
  assert.equal(c.env.saveRef.current.homeworld.campaignActsV1, undefined);
  c.clock.now = RETRY_AT;
  assert.equal(c.complete(result), true);
  assert.equal(c.writes.length, 1);
  assert.deepEqual(c.env.saveRef.current.homeworld.campaignActsV1, stored.homeworld.campaignActsV1);
  assert.equal(c.env.saveRef.current.homeworld.regionHuntsV1[regionId].lastPlayedAt, FIRST_AT);
  assert.deepEqual(c.closed, [null]);
});

test("another confirmed social action between retries is retained when the pending report is finally saved", () => {
  const c = client(), result = resultFor();
  c.disk.quota = true;
  assert.equal(c.complete(result), false);
  c.disk.quota = false;
  assert.equal(c.env.persistSocialProgress({ homeworld: {
    ...c.env.saveRef.current.homeworld, evidenceIds: ["suspect-trophy"],
  } }), true, "the quota-blocked earlier write did not reach disk");
  assert.deepEqual(c.env.saveRef.current.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(c.complete(result), true);
  assert.deepEqual(c.stored().homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].attempts, 1);
});

test("another social callback may confirm this report, but the eventual regional retry never counts it again", () => {
  const c = client(), result = resultFor();
  c.disk.writeThenThrow = true;
  assert.equal(c.complete(result), false);
  assert.equal(c.env.persistSocialProgress({ homeworld: {
    ...c.env.saveRef.current.homeworld, evidenceIds: ["suspect-trophy"],
  } }), false, "the different action first recovers the regional write and asks its caller to refresh");
  assert.equal(c.env.saveRef.current.homeworld.regionHuntsV1[REGION].attempts, 1);
  assert.equal(c.env.pendingSocialWriteRef.current, null);
  assert.equal(c.env.persistSocialProgress({ homeworld: {
    ...c.env.saveRef.current.homeworld, evidenceIds: ["suspect-trophy"],
  } }), true);
  const writesBeforeRetry = c.writes.length;
  c.clock.now = RETRY_AT;
  assert.equal(c.complete(result), true);
  assert.equal(c.writes.length, writesBeforeRetry, "the already confirmed report requires no extra write");
  assert.deepEqual(c.stored().homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].attempts, 1);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].lastPlayedAt, FIRST_AT);
  assert.deepEqual(c.closed, [null]);
});

test("an unrelated unconfirmed action does not prevent rebasing on earlier confirmed progress", () => {
  const c = client(), result = resultFor();
  c.disk.quota = true;
  assert.equal(c.complete(result), false);
  c.disk.quota = false;
  const evidence = { ...c.env.saveRef.current.homeworld, evidenceIds: ["suspect-trophy"] };
  assert.equal(c.env.persistSocialProgress({ homeworld: evidence }), true);
  c.disk.quota = true;
  assert.equal(c.env.persistSocialProgress({ profile: {
    ...c.env.saveRef.current.profile, clanMarks: c.env.saveRef.current.profile.clanMarks + 1,
  } }), false);
  c.disk.quota = false;
  c.clock.now = RETRY_AT;
  assert.equal(c.complete(result), true);
  assert.deepEqual(c.stored().homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].attempts, 1);
  assert.equal(c.stored().homeworld.regionHuntsV1[REGION].lastPlayedAt, FIRST_AT);
  assert.equal(c.writes.length, 2);
});

test("a withdrawal keeps an acquired trophy and adds exactly one attempt without paying mission rewards", () => {
  const initial = saves.defaultSave(OWNER);
  initial.homeworld.regionHuntsV1 = ledger.recordHomeworldRegionHuntV1(undefined,
    { ...resultFor(REGION, "success"), dishonour: 2 }, { seed: 9, at: OWNER }, world.HOMEWORLD_REGIONS.map(region => region.id));
  const c = client(initial), before = clone(c.env.saveRef.current);
  assert.equal(c.complete(resultFor()), true);
  const after = c.stored();
  assert.equal(after.homeworld.regionHuntsV1[REGION].attempts, 2);
  assert.equal(after.homeworld.regionHuntsV1[REGION].outcome, "trophy-taken");
  assert.equal(after.homeworld.regionHuntsV1[REGION].lastOutcome, "withdrawn");
  assert.equal(after.homeworld.regionHuntsV1[REGION].dishonour, 2);
  assert.equal(after.homeworld.regionHuntsV1[REGION].trophyId, before.homeworld.regionHuntsV1[REGION].trophyId);
  for (const field of ["profile", "inventory", "progress", "trophies"]) assert.deepEqual(after[field], before[field], field);
});
