import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import ts from "typescript";
import { reserveIntakeCampaignV1 } from "./helpers/reserve-intake-campaign-v1.mjs";

const intakeModuleFiles = [
  "app/game/systems/clanLeaderV212.ts", "app/game/systems/queenDescent.ts",
  "app/game/systems/reserveHuntV1.ts", "app/game/systems/endgameV213.ts",
  "app/game/systems/endgameCampaignV213.ts", "app/game/systems/earthFieldHunts.ts",
  "app/game/systems/reserveHuntSimulationV1.ts", "app/game/systems/reserveHuntWorldsV2.ts",
  "app/game/systems/shipAcquisitionV89.ts", "app/game/systems/shipReceiptV161.ts",
];

const bundled = await build({
  stdin: { contents: [
    'export * from "./app/game/save"; export { confirmedMainlineYearV1 } from "./app/game/systems/galacticChronologyV1";',
    'export * from "./app/game/systems/mimicrySaveReferencesV276";',
    'export { actLifePathV1, inspectLifePathsV1 } from "./app/game/systems/lifePathsV1";',
    'export { sealHeritageTestamentV152 } from "./app/game/systems/heritageV152";',
    ...intakeModuleFiles.map((file, index) => `export * as intakeModule${index} from "./${file}";`),
  ].join("\n"),
    resolveDir: fileURLToPath(new URL("../", import.meta.url)), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const api = { ...(await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`)), attachGameClientPlanetaryWriteV1 };
const { defaultSave, writeSaveWithStatus, replaceSaveWithStatus, reconcileSaveWrite, loadSaveWithStatus } = api;
// Reuse the played campaign helper with the same bundled writer instance, so
// its private observation and reconciliation receipts stay authoritative.
const intakeSource = { load(file) {
  if (file === "app/game/save.ts") return api;
  const index = intakeModuleFiles.indexOf(file);
  assert.notEqual(index, -1, "the played fixture imports a declared production module: " + file);
  return api[`intakeModule${index}`];
} };
const key = "social-reconciliation";
const owner = "2026-09-08T12:00:00.000Z";

function memoryStorage() {
  const values = new Map();
  const faults = { readback: false, quota: false, drop: false, reads: 0 };
  let primaryWrites = 0;
  const storage = {
    values, faults,
    get primaryWrites() { return primaryWrites; },
    getItem(name) {
      if (name === key && faults.reads > 0) { faults.reads -= 1; throw new Error("temporary read denial"); }
      return values.get(name) ?? null;
    },
    setItem(name, value) {
      if (name === key) {
        if (faults.quota) throw new DOMException("Full", "QuotaExceededError");
        if (faults.drop) return;
        primaryWrites += 1;
      }
      values.set(name, value);
      if (name === key && faults.readback) { faults.readback = false; faults.reads = 1; }
    },
    removeItem(name) { values.delete(name); },
  };
  return storage;
}
function setup() {
  const storage = memoryStorage();
  const initial = writeSaveWithStatus(defaultSave(owner), storage, key).save;
  const next = { ...initial, homeworld: { ...initial.homeworld, evidenceIds: ["suspect-trophy"] } };
  return { storage, initial, next };
}
function uncertain({ storage, next }) {
  storage.faults.readback = true;
  const attempt = writeSaveWithStatus(next, storage, key);
  assert.equal(attempt.persisted, false);
  assert.equal(attempt.failure, "write-failed");
  return attempt;
}

test("an unconfirmed exact primary is acknowledged without another write and its observation advances", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const before = [...scenario.storage.values];
  const writes = scenario.storage.primaryWrites;
  const recovered = reconcileSaveWrite(attempt, owner, scenario.storage, key);
  assert.equal(recovered.status, "confirmed");
  assert.deepEqual(recovered.save, attempt.save);
  assert.deepEqual([...scenario.storage.values], before);
  assert.equal(scenario.storage.primaryWrites, writes);
  const next = { ...recovered.save, homeworld: { ...recovered.save.homeworld, visitedDistrictIds: ["port"] } };
  assert.equal(writeSaveWithStatus(next, scenario.storage, key).persisted, true);
  assert.deepEqual(loadSaveWithStatus(scenario.storage, key).save.homeworld.evidenceIds, ["suspect-trophy"]);
});

test("quota failure and a silently dropped write permit retry only while the original bytes remain", () => {
  for (const fault of ["quota", "drop"]) {
    const scenario = setup();
    const before = [...scenario.storage.values];
    scenario.storage.faults[fault] = true;
    const attempt = writeSaveWithStatus(scenario.next, scenario.storage, key);
    assert.equal(attempt.failure, "write-failed");
    scenario.storage.faults[fault] = false;
    assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).status, "retry");
    assert.deepEqual([...scenario.storage.values], before);
    assert.equal(writeSaveWithStatus(scenario.next, scenario.storage, key).persisted, true);
  }
});

test("a temporary reconciliation read denial retains the receipt for a later retry", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  scenario.storage.faults.reads = 1;
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).failure, "read-failed");
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).status, "confirmed");
});

test("a different primary from the same owner remains a conflict and does not refresh observation", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const external = JSON.stringify({ ...attempt.save, profile: { ...attempt.save.profile, clanMarks: 900 } });
  scenario.storage.values.set(key, external);
  const before = [...scenario.storage.values];
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).failure, "save-conflict");
  assert.equal(writeSaveWithStatus(scenario.next, scenario.storage, key).failure, "save-conflict");
  assert.deepEqual([...scenario.storage.values], before);
});

test("equivalent parsed data with different bytes cannot be mistaken for the attempted write", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const differentBytes = JSON.stringify(JSON.parse(scenario.storage.values.get(key)), null, 2);
  scenario.storage.values.set(key, differentBytes);
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).failure, "save-conflict");
  assert.equal(scenario.storage.values.get(key), differentBytes);
});

test("a foreign owner, storage key or storage instance cannot use an old receipt", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const before = [...scenario.storage.values];
  assert.equal(reconcileSaveWrite(attempt, "2026-09-09T12:00:00.000Z", scenario.storage, key).failure, "save-conflict");
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, "other").failure, "save-conflict");
  const otherStorage = memoryStorage();
  otherStorage.values.set(key, scenario.storage.values.get(key));
  assert.equal(reconcileSaveWrite(attempt, owner, otherStorage, key).failure, "save-conflict");
  assert.deepEqual([...scenario.storage.values], before);
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).status, "confirmed");
});

test("a replaced campaign cannot be adopted or overwritten by the previous owner's receipt", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const replacement = replaceSaveWithStatus(defaultSave("2026-09-09T12:00:00.000Z"), scenario.storage, key);
  assert.equal(replacement.persisted, true);
  const before = [...scenario.storage.values];
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).failure, "save-conflict");
  assert.equal(reconcileSaveWrite(attempt, replacement.save.createdAt, scenario.storage, key).failure, "save-conflict");
  assert.equal(writeSaveWithStatus(scenario.next, scenario.storage, key).failure, "save-conflict");
  assert.deepEqual([...scenario.storage.values], before);
});

test("a newer local observation cannot be rewound even if the old attempted bytes reappear", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const attemptedBytes = scenario.storage.values.get(key);
  const newer = JSON.stringify({ ...attempt.save, profile: { ...attempt.save.profile, clanMarks: 901 } });
  scenario.storage.values.set(key, newer);
  loadSaveWithStatus(scenario.storage, key);
  scenario.storage.values.set(key, attemptedBytes);
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).failure, "save-conflict");
  assert.equal(writeSaveWithStatus(scenario.next, scenario.storage, key).failure, "save-conflict");
});

test("caller mutation or a fabricated result cannot change the private attempted bytes", () => {
  const scenario = setup();
  const attempt = uncertain(scenario);
  const forged = { ...attempt };
  assert.equal(reconcileSaveWrite(forged, owner, scenario.storage, key).failure, "save-conflict");
  attempt.save.homeworld.evidenceIds.push("memory-register");
  const recovered = reconcileSaveWrite(attempt, owner, scenario.storage, key);
  assert.equal(recovered.status, "confirmed");
  assert.deepEqual(recovered.save.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(reconcileSaveWrite(attempt, owner, scenario.storage, key).failure, "save-conflict");
});

// Execute the real GameClient callback in a small hook/ref harness. The storage
// model above is not a copy of the component's retry or acknowledgement logic.
const client = await readFile(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
const clientTree = ts.createSourceFile("GameClient.tsx", client, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function clientDeclaration(name) {
  let declaration;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && (node.name.getText(clientTree) === name ||
        ts.isArrayBindingPattern(node.name) && node.name.elements.some(element =>
          ts.isBindingElement(element) && element.name.getText(clientTree) === name))) declaration = node;
    ts.forEachChild(node, visit);
  }
  visit(clientTree);
  assert.ok(declaration?.initializer, "GameClient declaration remains available for integration testing: " + name);
  return declaration;
}
const declarationInitializer = name => clientDeclaration(name).initializer;
const pendingInitializer = declarationInitializer("pendingSocialWriteRef");
const capturePendingInitializer = declarationInitializer("reserveCapturePendingUpdateRefV1");
const captureStateDeclaration = clientDeclaration("reserveCaptureWritePendingV1");
const captureTrackerInitializer = declarationInitializer("trackReserveCaptureWriteV1");
const captureChangeFunction = clientTree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "reserveIntakeStateChangedV1");
assert.ok(captureChangeFunction, "Execute the real capture-ledger change detector");
const callbackInitializer = declarationInitializer("persistSocialProgress");
assert.ok(ts.isCallExpression(callbackInitializer) && callbackInitializer.arguments.length > 0, "Execute the actual useCallback implementation");
const socialCallback = callbackInitializer.arguments[0];
assert.ok(ts.isArrowFunction(socialCallback) || ts.isFunctionExpression(socialCallback), "Social persistence callback is executable");
const harnessSource = `
${captureChangeFunction.getText(clientTree)}
export function mount(initial, api, storage, key) {
  const saveRef = { current: initial };
  const { planetaryWriteStateRefV1, planetaryWriterOwnsRefV1, planetaryClockRefV1, readPlanetaryClockV1 } = api.attachGameClientPlanetaryWriteV1({ saveRef });
  const entry = { ownerCreatedAt: initial.createdAt };
  const { confirmedMainlineYearV1, retainUnchangedSaveReferencesV276 } = api;
  const sessionAliveRef = { current: true };
  let rendered = initial, failure = null, toast = "";
  let renderedCapturePending;
  const useRef = current => ({ current });
  const useCallback = callback => callback;
  const useState = initialValue => {
    renderedCapturePending = initialValue;
    return [initialValue, next => {
      renderedCapturePending = typeof next === "function" ? next(renderedCapturePending) : next;
    }];
  };
  const pendingTrophyCommitRef = { current: null };
  const pendingTerminalRunRef = { current: null };
  const activeHuntSessionRef = { current: null };
  const isExplorationMission = () => false;
  const explorationWriteFailure = () => null;
  const reconcileHuntWrite = () => null;
  const setSave = next => { rendered = next; };
  const setSaveFailure = next => { failure = next; };
  const setToast = next => { toast = next; };
  const writeSaveWithStatus = next => api.writeSaveWithStatus(next, storage, key);
  const reconcileSaveWrite = (attempt, owner) => api.reconcileSaveWrite(attempt, owner, storage, key);
  const mimicryWriteAttemptRefV276 = ${declarationInitializer("mimicryWriteAttemptRefV276").getText(clientTree)};
  const reconcileMimicryAttemptV276 = ${declarationInitializer("reconcileMimicryAttemptV276").getText(clientTree)};
  const writeCampaignAfterMimicryV276 = ${declarationInitializer("writeCampaignAfterMimicryV276").getText(clientTree)};
  const pendingSocialWriteRef = ${pendingInitializer.getText(clientTree)};
  const reserveCapturePendingUpdateRefV1 = ${capturePendingInitializer.getText(clientTree)};
  const ${captureStateDeclaration.name.getText(clientTree)} = ${captureStateDeclaration.initializer.getText(clientTree)};
  const trackReserveCaptureWriteV1 = ${captureTrackerInitializer.getText(clientTree)};
  const persistSocialProgress = ${socialCallback.getText(clientTree)};
  return {
    act: persistSocialProgress,
    endSession() { sessionAliveRef.current = false; },
    setPendingTrophy(receipt) { pendingTrophyCommitRef.current = receipt; },
    get pendingTrophy() { return pendingTrophyCommitRef.current; },
    get save() { return saveRef.current; }, get rendered() { return rendered; },
    get failure() { return failure; }, get toast() { return toast; },
    get captureWritePending() { return renderedCapturePending; },
    get capturePendingUpdate() { return reserveCapturePendingUpdateRefV1.current; },
    get pendingSocialWrite() { return pendingSocialWriteRef.current; },
    replaceLocal(next) { saveRef.current = next; rendered = next; },
  };
}`;
const harnessJs = await transform(harnessSource, { loader: "ts", format: "esm", target: "es2022" });
const { mount } = await import(`data:text/javascript;base64,${Buffer.from(harnessJs.code).toString("base64")}`);

test("GameClient retries the identical city choice without duplicating it or changing inventory", () => {
  const scenario = setup();
  const component = mount(scenario.initial, api, scenario.storage, key);
  const inventory = structuredClone(scenario.initial.inventory);
  const update = { homeworld: scenario.next.homeworld };
  scenario.storage.faults.readback = true;
  assert.equal(component.act(update), false);
  assert.deepEqual(component.save.homeworld.evidenceIds, []);
  assert.equal(component.failure, "write-failed");
  const writes = scenario.storage.primaryWrites;
  assert.equal(component.act(structuredClone(update)), true);
  assert.equal(component.failure, null);
  assert.equal(scenario.storage.primaryWrites, writes);
  assert.deepEqual(component.save.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.deepEqual(component.rendered.homeworld, component.save.homeworld);
  assert.deepEqual(component.save.inventory, inventory);
});

test("GameClient refreshes then rejects a different stale action before it can erase the confirmed one", () => {
  const scenario = setup();
  const component = mount(scenario.initial, api, scenario.storage, key);
  scenario.storage.faults.readback = true;
  assert.equal(component.act({ homeworld: scenario.next.homeworld }), false);
  const staleVisit = { ...scenario.initial.homeworld, visitedDistrictIds: ["port"] };
  const before = scenario.storage.values.get(key);
  assert.equal(component.act({ homeworld: staleVisit }), false);
  assert.equal(scenario.storage.values.get(key), before);
  assert.deepEqual(component.save.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.deepEqual(component.save.homeworld.visitedDistrictIds, []);
  assert.match(component.toast, /Réessaie.*actualisé/);
  const recomputed = { ...component.save.homeworld, visitedDistrictIds: ["port"] };
  assert.equal(component.act({ homeworld: recomputed }), true);
  assert.deepEqual(component.save.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.deepEqual(component.save.homeworld.visitedDistrictIds, ["port"]);
});

test("GameClient also requires a fresh action when a different social subsystem triggered recovery", () => {
  const scenario = setup();
  const component = mount(scenario.initial, api, scenario.storage, key);
  scenario.storage.faults.readback = true;
  assert.equal(component.act({ homeworld: scenario.next.homeworld }), false);
  const justice = { ...scenario.initial.justice, originChoice: "rupture", declaration: "exiled" };
  assert.equal(component.act({ justice }), false);
  assert.equal(component.save.justice.originChoice, null);
  assert.deepEqual(component.save.homeworld.evidenceIds, ["suspect-trophy"]);
  assert.equal(component.act({ justice }), true);
  assert.equal(component.save.justice.originChoice, "rupture");
  assert.deepEqual(component.save.homeworld.evidenceIds, ["suspect-trophy"]);
});

test("GameClient retries quota failures and continues to refuse a genuinely concurrent writer", () => {
  for (const concurrent of [false, true]) {
    const scenario = setup();
    const component = mount(scenario.initial, api, scenario.storage, key);
    scenario.storage.faults.quota = true;
    assert.equal(component.act({ homeworld: scenario.next.homeworld }), false);
    scenario.storage.faults.quota = false;
    if (concurrent) scenario.storage.values.set(key, JSON.stringify({ ...scenario.initial, updatedAt: "2099-01-01T00:00:00.000Z" }));
    const before = scenario.storage.values.get(key);
    assert.equal(component.act({ homeworld: scenario.next.homeworld }), !concurrent);
    if (concurrent) {
      assert.equal(component.failure, "save-conflict");
      assert.equal(scenario.storage.values.get(key), before);
      assert.deepEqual(component.save.homeworld.evidenceIds, []);
    }
  }
});

test("GameClient drops an old owner's pending receipt without rolling a replacement back", () => {
  const scenario = setup();
  const component = mount(scenario.initial, api, scenario.storage, key);
  scenario.storage.faults.readback = true;
  assert.equal(component.act({ homeworld: scenario.next.homeworld }), false);
  const replacement = replaceSaveWithStatus(defaultSave("2026-09-09T12:00:00.000Z"), scenario.storage, key).save;
  component.replaceLocal(replacement);
  const before = [...scenario.storage.values];
  const visit = { ...replacement.homeworld, visitedDistrictIds: ["port"] };
  assert.equal(component.act({ homeworld: visit }), false);
  assert.equal(component.save.createdAt, replacement.createdAt);
  assert.deepEqual([...scenario.storage.values], before);
  assert.equal(component.act({ homeworld: visit }), true);
  assert.equal(component.save.createdAt, replacement.createdAt);
  assert.deepEqual(component.save.homeworld.evidenceIds, []);
});


test("a detached campaign cannot commit a queued social decision", () => {
  const scenario = setup();
  const component = mount(scenario.initial, api, scenario.storage, key);
  const before = scenario.storage.getItem(key);
  component.endSession();
  assert.equal(component.act({homeworld:scenario.next.homeworld}), false);
  assert.equal(scenario.storage.getItem(key), before);
  assert.deepEqual(component.save.homeworld.evidenceIds, []);
});


test("GameClient refuses social writes while preserving a pending trophy receipt, then resumes", () => {
  const scenario = setup(), component = mount(scenario.initial, api, scenario.storage, key), receipt = {};
  const writes = scenario.storage.primaryWrites, bytes = scenario.storage.values.get(key);
  component.setPendingTrophy(receipt);
  assert.equal(component.act({ homeworld: scenario.next.homeworld }), false);
  assert.equal(scenario.storage.primaryWrites, writes);
  assert.equal(scenario.storage.values.get(key), bytes);
  assert.equal(component.save, scenario.initial);
  assert.equal(component.pendingTrophy, receipt);
  assert.match(component.toast, /sauvegarde du rite/);
  component.setPendingTrophy(null);
  assert.equal(component.act({ homeworld: scenario.next.homeworld }), true);
  assert.deepEqual(component.save.homeworld.evidenceIds, ["suspect-trophy"]);
});

function adultCareerScenario() {
  const storage = memoryStorage(), original = defaultSave(owner);
  original.profile = { ...original.profile, rankId: "elder", acquiredRankIdV166: "elder", honor: 12500 };
  original.statistics = { ...original.statistics, missionsCompleted: 3 };
  const result = writeSaveWithStatus(original, storage, key);
  assert.equal(result.persisted, true, result.failure);
  return { storage, initial: result.save };
}
function careerUpdate(save, command, now = "2026-12-03T10:00:00.000Z") {
  const result = api.actLifePathV1(save, { ...command, expectedRevision: save.lifePathsV1?.revision ?? 0 }, now);
  assert.equal(result.ok, true, result.message);
  return { lifePathsV1: result.state };
}

test("pre-career campaigns keep the field absent across normalize, import and unrelated durable social changes", () => {
  const { storage, initial } = adultCareerScenario();
  const portable = api.parseSaveImport(api.exportSave(initial));
  assert.ok(portable.save, portable.failure);
  for (const save of [initial, api.normalizeSave(initial), portable.save]) {
    assert.equal(Object.hasOwn(save, "lifePathsV1"), false);
    assert.equal(api.inspectLifePathsV1(save.lifePathsV1, owner).status, "absent");
  }
  const component = mount(initial, api, storage, key);
  assert.equal(component.act({ homeworld: { ...initial.homeworld, visitedDistrictIds: ["port"] } }), true);
  assert.equal(Object.hasOwn(component.save, "lifePathsV1"), false);
  assert.equal(Object.hasOwn(JSON.parse(storage.getItem(key)), "lifePathsV1"), false);
  assert.equal(component.save.createdAt, owner);
});

test("GameClient durably starts, resumes and settles a real career outing while distinguishing uncertain field gestures", () => {
  const { storage, initial } = adultCareerScenario();
  let component = mount(initial, api, storage, key);
  const start = careerUpdate(component.save, { type: "start", missionId: "EN-01" });
  storage.faults.readback = true;
  assert.equal(component.act(start), false);
  assert.equal(component.save.lifePathsV1, undefined);
  const writes = storage.primaryWrites;
  assert.equal(component.act(structuredClone(start)), true);
  assert.equal(storage.primaryWrites, writes, "confirmation does not duplicate the start");
  assert.equal(component.save.lifePathsV1.revision, 1);

  const wait = careerUpdate(component.save, { type: "field", action: "wait" });
  const staleMove = careerUpdate(component.save, { type: "field", action: "right" });
  storage.faults.readback = true;
  assert.equal(component.act(wait), false);
  const storedWait = storage.getItem(key), fieldWrites = storage.primaryWrites;
  assert.equal(component.act(staleMove), false, "a different gesture is recomputed after reconciliation");
  assert.equal(storage.getItem(key), storedWait); assert.equal(storage.primaryWrites, fieldWrites);
  assert.deepEqual(component.save.lifePathsV1.active.history, ["wait"]);

  // Reload the actual persisted journal, then walk EN-01 through all three
  // objectives and back to the entrance using public inputs.
  component = mount(loadSaveWithStatus(storage, key).save, api, storage, key);
  const route = ["right", "right", "right", "interact", "right", "right", "up", "up", "interact",
    "left", "left", "left", "up", "interact", "left", "left", "down", "down", "down", "extract"];
  for (const action of route)
    assert.equal(component.act(careerUpdate(component.save, { type: "field", action })), true);
  assert.deepEqual(component.save.lifePathsV1.completed, []);
  assert.equal(component.act(careerUpdate(component.save, { type: "settle" })), true);
  assert.equal(component.save.lifePathsV1.active, null);
  assert.deepEqual(component.save.lifePathsV1.completed.map(r => r.missionId), ["EN-01"]);
  const restored = loadSaveWithStatus(storage, key).save;
  assert.deepEqual(restored.lifePathsV1, component.save.lifePathsV1);
  assert.deepEqual(restored.profile, initial.profile);
  assert.equal(api.actLifePathV1(restored, { type: "settle", expectedRevision: restored.lifePathsV1.revision }).ok, false);
});

test("GameClient confirms an uncertain retirement once and reload cannot reopen its sealed chronicle", () => {
  const scenario = adultCareerScenario();
  const seal = api.sealHeritageTestamentV152(scenario.initial, { trigger: "elder-retirement", weaponId: "combistick" }, "2026-12-02T10:00:00.000Z");
  assert.equal(seal.ok, true, seal.reason);
  const sealed = writeSaveWithStatus({ ...scenario.initial, heritageV152: seal.state }, scenario.storage, key);
  assert.equal(sealed.persisted, true, sealed.failure);
  const component = mount(sealed.save, api, scenario.storage, key);
  const retirement = careerUpdate(component.save, { type: "retire", acknowledge: true });
  scenario.storage.faults.readback = true;
  assert.equal(component.act(retirement), false);
  assert.equal(component.save.lifePathsV1, undefined);
  const writes = scenario.storage.primaryWrites;
  assert.equal(component.act(structuredClone(retirement)), true);
  assert.equal(scenario.storage.primaryWrites, writes);
  const loaded = loadSaveWithStatus(scenario.storage, key).save;
  assert.deepEqual(loaded.lifePathsV1, component.save.lifePathsV1);
  assert.equal(loaded.lifePathsV1.retirement.testamentId, seal.state.testament.id);
  assert.equal(api.actLifePathV1(loaded, { type: "start", missionId: "EN-01", expectedRevision: loaded.lifePathsV1.revision }).ok, false);
  const immutable = scenario.storage.getItem(key);
  assert.equal(component.act({ profile: { ...component.save.profile, honor: 13000 } }), false);
  assert.equal(scenario.storage.getItem(key), immutable);
  assert.deepEqual(loaded.heritageV152, sealed.save.heritageV152);
});

for (const fault of ["quota", "readback"]) {
  test(`GameClient preserves the played capture and admission lock through ${fault} failure and exact retry`, () => {
    const c = reserveIntakeCampaignV1(intakeSource, { key: "social-capture-" + fault });
    c.startCapture(); c.captureToDecision();
    const captureId = c.game.save.endgameV213.captureIntakeV1.active.captureId;
    const component = mount(c.game.save, api, c.game.storage, c.game.key);
    const primaryWrites = () => c.game.storage.writes.filter(write => write.key === c.game.key).length;
    assert.equal(component.captureWritePending, false);

    for (const stage of ["capture", "admission"]) {
      c.game.save = component.save;
      const proposal = stage === "capture" ? c.sourceProposal({ type: "capture", action: "spare" }) : c.admissionProposal();
      const update = stage === "capture" ? { endgameV213: proposal.candidate.endgameV213 }
        : c.domain.runReserveHuntCommand(c.game.save, proposal.command).update;
      assert(update, "the played reducer supplies the exact update");
      const before = JSON.stringify(component.save), writes = primaryWrites();
      c.game.storage.failPrimary = fault === "quota";
      c.game.storage.failNextReadback = fault === "readback";
      assert.equal(component.act(update), false);
      assert.equal(component.failure, "write-failed");
      assert.equal(component.captureWritePending, true, "the real parent state locks navigation");
      assert.equal(JSON.stringify(component.save), before, "unconfirmed progression is not rendered as completed");
      const pendingUpdate = component.capturePendingUpdate, receipt = component.pendingSocialWrite;
      assert(pendingUpdate); assert(receipt);
      assert.equal(pendingUpdate, receipt.updateSerialized, "navigation and writer retain the same exact proposal");
      const primary = c.game.storage.getItem(c.game.key), writesBeforeOtherAction = primaryWrites();
      assert.equal(component.act({ homeworld: { ...component.save.homeworld, visitedDistrictIds: ["port"] } }), false);
      assert.equal(c.game.storage.getItem(c.game.key), primary);
      assert.equal(primaryWrites(), writesBeforeOtherAction);
      assert.equal(component.pendingSocialWrite, receipt, "another action cannot consume the uncertain receipt");
      assert.equal(component.captureWritePending, true);

      if (fault === "quota") {
        assert.equal(component.act(structuredClone(update)), false, "the same storage error may occur twice");
        assert.equal(component.failure, "write-failed");
        assert.equal(component.captureWritePending, true, "an identical error code cannot release the parent lock");
        assert.equal(component.capturePendingUpdate, pendingUpdate);
        c.game.storage.failPrimary = false;
      }
      assert.equal(component.act(structuredClone(update)), true);
      assert.equal(primaryWrites(), writes + 1, "one primary write is sufficient for the played action");
      assert.equal(component.failure, null);
      assert.equal(component.captureWritePending, false);
      assert.equal(component.capturePendingUpdate, null);
      assert.equal(component.pendingSocialWrite, null);
      assert.deepEqual(component.save.endgameV213, proposal.candidate.endgameV213);
      assert.deepEqual(component.rendered, component.save);
      if (stage === "capture") {
        assert.equal(component.save.endgameV213.captureIntakeV1.pending.captureId, captureId);
        assert.equal(component.save.reserveHuntV1?.captives.length ?? 0, 0);
      } else {
        assert.equal(component.save.endgameV213.captureIntakeV1.pending, null);
        assert.equal(component.save.reserveHuntV1.captives.length, 1);
        assert.equal(component.save.reserveHuntV1.captives[0].id, captureId);
      }
    }
    assert.equal(component.act({ homeworld: { ...component.save.homeworld, visitedDistrictIds: ["port"] } }), true,
      "confirmed admission releases the ordinary social actions");
    assert.deepEqual(c.restored(), component.save);
  });
}
