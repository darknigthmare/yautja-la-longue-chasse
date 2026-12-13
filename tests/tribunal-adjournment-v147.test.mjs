import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = build({
  stdin: { contents: [
    'export * from "./app/game/systems/honorTribunalV147.ts";',
    'export { isTribunalSaveSuccessorV147 } from "./app/game/systems/tribunalReparationSaveV147.ts";',
    'export { applyTribunalActionToSaveV147, defaultSave, normalizeSave, parseSaveImport, writeSaveWithStatus, loadSave, SAVE_STORAGE_KEY, RANK_THRESHOLDS } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false,
  loader: { ".json": "json" }, logLevel: "silent",
}).then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")));

const OWNER = "2026-12-10T08:00:00.000Z";
const OPENED = "2026-12-10T09:00:00.000Z";
const ADJOURNED = "2026-12-10T09:01:00.000Z";
const RESUMED = "2026-12-10T09:02:00.000Z";

function play(m, save, action, at = OPENED) {
  const { update, result } = m.applyTribunalActionToSaveV147(save, action, at);
  assert.equal(result.ok, true, result.message);
  return m.normalizeSave({ ...save, ...update, updatedAt: at });
}

function fixture(m, step) {
  let save = m.defaultSave(OWNER);
  save.profile.honor = 6000;
  save.profile.acquiredRankIdV166 = "elite";
  const record = m.recordInfractionV147(null, {
    kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: OPENED,
    traces: [
      { id: "mask", kind: "mask-recording", label: "Relevé de la frappe", shows: "act" },
      { id: "terrain", kind: "trace", label: "Passage contraint", shows: "constraint" },
    ],
    witnesses: [{ id: "pack", name: "Témoin du pack", role: "pack", account: "confirms-player" }],
  });
  assert.ok(record);
  save = m.normalizeSave({ ...save, tribunalV147: record.tribunal });
  save = play(m, save, { type: "open-trial", infractionId: record.infractionId });
  if (step === "accusation") return save;
  save = play(m, save, { type: "hear-accusation" });
  save = play(m, save, { type: "present-evidence", traceId: "terrain" });
  if (step === "defense") return save;
  save = play(m, save, { type: "close-evidence" });
  save = play(m, save, { type: "call-witness", witnessId: "pack" });
  if (step === "witnesses") return save;
  return play(m, save, { type: "close-witnesses" });
}

function memoryStorage() {
  const items = new Map();
  return {
    fail: false,
    getItem(key) { return items.get(key) ?? null; },
    setItem(key, value) { if (this.fail) throw new Error("storage refused"); items.set(key, String(value)); },
    removeItem(key) { items.delete(key); },
    clear() { items.clear(); },
    key(index) { return [...items.keys()][index] ?? null; },
    get length() { return items.size; },
  };
}

for (const stage of ["accusation", "defense", "witnesses", "deliberation"]) {
  test("adjourn and resume the same " + stage + " hearing without losing testimony or imposing a sanction", async () => {
    const m = await bundle, before = fixture(m, stage), bytes = JSON.stringify(before);
    const paused = play(m, before, { type: "adjourn-trial" }, ADJOURNED);
    assert.equal(JSON.stringify(before), bytes, "the input remains intact");
    assert.equal(paused.tribunalV147.trial.adjournedAt, ADJOURNED);
    assert.deepEqual(paused.tribunalV147.trial, { ...before.tribunalV147.trial, adjournedAt: ADJOURNED, adjournmentRevision: 1 });
    assert.deepEqual(paused.tribunalV147.infractions, before.tribunalV147.infractions);
    assert.deepEqual(paused.tribunalV147.verdicts, before.tribunalV147.verdicts);
    assert.equal(paused.profile.honor, before.profile.honor);
    assert.deepEqual(paused.justice, before.justice);
    assert.equal(paused.tribunalV147.freeze, null);
    assert.equal(paused.tribunalV147.reparation, null);
    assert.equal(paused.tribunalV147.exile, null);
    assert.equal(paused.tribunalV147.secondChanceUsed, false);
    assert.equal(m.tribunalStatusV147(paused.tribunalV147).trialAdjourned, true);
    assert.equal(m.tribunalStatusV147(paused.tribunalV147).trialOpen, false);
    assert.equal(m.deliberateV147(paused.tribunalV147, paused.tribunalV147.trial), null);

    for (const action of [
      { type: "open-trial", infractionId: before.tribunalV147.trial.infractionId },
      { type: "hear-accusation" }, { type: "present-evidence", traceId: "terrain" },
      { type: "close-evidence" }, { type: "call-witness", witnessId: "pack" },
      { type: "close-witnesses" }, { type: "hear-verdict" },
    ]) {
      const result = m.applyTribunalActionToSaveV147(paused, action, RESUMED).result;
      assert.equal(result.ok, false, action.type);
      assert.equal(result.changed, false);
      assert.strictEqual(result.tribunal, paused.tribunalV147);
      assert.equal(result.honor, before.profile.honor);
    }
    const duplicate = m.applyTribunalActionToSaveV147(paused, { type: "adjourn-trial" }, RESUMED).result;
    assert.equal(duplicate.ok, true);
    assert.equal(duplicate.changed, false);
    const imported = m.parseSaveImport(JSON.stringify(paused));
    assert.equal(imported.failure, null);
    assert.deepEqual(imported.save.tribunalV147, paused.tribunalV147);
    const resumed = play(m, imported.save, { type: "resume-trial" }, RESUMED);
    assert.deepEqual(resumed.tribunalV147, { ...before.tribunalV147, trial: { ...before.tribunalV147.trial, adjournmentRevision: 2 } });
    assert.equal(m.applyTribunalActionToSaveV147(resumed, { type: "resume-trial" }, RESUMED).result.ok, false);
  });
}

test("a resumed deliberation produces the same verdict once", async () => {
  const m = await bundle, before = fixture(m, "deliberation");
  const direct = play(m, before, { type: "hear-verdict" }, RESUMED);
  const resumed = play(m, play(m, before, { type: "adjourn-trial" }, ADJOURNED), { type: "resume-trial" }, RESUMED);
  const after = play(m, resumed, { type: "hear-verdict" }, RESUMED);
  assert.deepEqual(after, direct);
  assert.equal(after.tribunalV147.verdicts.length, 1);
  assert.equal(after.tribunalV147.verdicts[0].outcome, "blame");
  assert.equal(after.profile.honor, before.profile.honor - 100);
  assert.equal(m.applyTribunalActionToSaveV147(after, { type: "hear-verdict" }, RESUMED).result.ok, false);
  assert.equal(m.applyTribunalActionToSaveV147(after, { type: "adjourn-trial" }, RESUMED).result.ok, false);
});

test("v1/v2 hearings migrate intact; damaged adjournments and future versions are refused", async () => {
  const m = await bundle, before = fixture(m, "witnesses");
  for (const version of [1, 2]) {
    const legacy = { ...before.tribunalV147, version }, bytes = JSON.stringify(legacy);
    const restored = m.normalizeHonorTribunalV147(legacy);
    assert.equal(restored.version, m.HONOR_TRIBUNAL_VERSION_V147);
    assert.deepEqual(restored.trial, before.tribunalV147.trial);
    assert.equal(m.tribunalStatusV147(restored).trialAdjourned, false);
    assert.equal(JSON.stringify(legacy), bytes);
  }
  const paused = play(m, before, { type: "adjourn-trial" }, ADJOURNED);
  for (const adjournedAt of ["invalid", "2026-12-10T08:59:59.000Z", null, 0]) {
    const damaged = structuredClone(paused);
    damaged.tribunalV147.trial.adjournedAt = adjournedAt;
    assert.equal(m.parseSaveImport(JSON.stringify(damaged)).failure, "invalid-save");
  }
  for (const adjournmentRevision of [undefined, 0, -1, 2, 1.5, Infinity, Number.MAX_SAFE_INTEGER]) {
    const damaged = structuredClone(paused);
    damaged.tribunalV147.trial.adjournmentRevision = adjournmentRevision;
    assert.equal(m.normalizeHonorTribunalV147(damaged.tribunalV147), null);
  }
  const saturated = structuredClone(before);
  saturated.tribunalV147.trial.adjournmentRevision = Number.MAX_SAFE_INTEGER - 1;
  assert.ok(m.normalizeHonorTribunalV147(saturated.tribunalV147));
  assert.equal(m.applyTribunalActionToSaveV147(saturated, { type: "adjourn-trial" }, ADJOURNED).result.ok, false);
  const damaged = structuredClone(paused);
  damaged.tribunalV147.trial.infractionId = "missing";
  assert.equal(m.normalizeHonorTribunalV147(damaged.tribunalV147), null);
  const future = structuredClone(paused);
  future.tribunalV147.version++;
  assert.equal(m.parseSaveImport(JSON.stringify(future)).failure, "future-version");
  for (const now of ["invalid", "2026-12-10T08:59:59.000Z"]) {
    assert.equal(m.applyTribunalActionToSaveV147(before, { type: "adjourn-trial" }, now).result.ok, false);
  }
  assert.equal(m.applyTribunalActionToSaveV147(paused, { type: "resume-trial" }, OPENED).result.ok, false);
});

test("durable adjournment rejects stale progress, verdicts and accidental hearing removal", async () => {
  const m = await bundle, before = fixture(m, "deliberation");
  const paused = play(m, before, { type: "adjourn-trial" }, ADJOURNED);
  const resumed = play(m, paused, { type: "resume-trial" }, RESUMED);
  const threshold = m.RANK_THRESHOLDS[before.profile.rankId];
  assert.equal(m.isTribunalSaveSuccessorV147(before, paused, threshold), true);
  assert.equal(m.isTribunalSaveSuccessorV147(paused, resumed, threshold), true);
  const staleVerdict = play(m, before, { type: "hear-verdict" }, RESUMED);
  const removed = structuredClone(paused); removed.tribunalV147.trial = null;
  const rewound = structuredClone(paused); rewound.tribunalV147.trial.step = "accusation";
  const changedEvidence = structuredClone(paused); changedEvidence.tribunalV147.trial.presentedTraceIds = [];
  const prePause = { ...before, updatedAt: RESUMED };
  for (const stale of [prePause, staleVerdict, removed, rewound, changedEvidence])
    assert.equal(m.isTribunalSaveSuccessorV147(paused, stale, threshold), false);
  assert.equal(m.isTribunalSaveSuccessorV147(resumed, prePause, threshold), false);
  const pausedAgain = play(m, resumed, { type: "adjourn-trial" }, RESUMED);
  assert.equal(pausedAgain.tribunalV147.trial.adjournmentRevision, 3);
  assert.equal(m.isTribunalSaveSuccessorV147(resumed, pausedAgain, threshold), true);
  assert.equal(m.isTribunalSaveSuccessorV147(pausedAgain, resumed, threshold), false);
  assert.equal(m.isTribunalSaveSuccessorV147(pausedAgain, paused, threshold), false);
});

test("failed storage preserves the durable step; retry, reload and resume use the same hearing", async () => {
  const m = await bundle, storage = memoryStorage(), before = fixture(m, "witnesses");
  assert.equal(m.writeSaveWithStatus(before, storage).persisted, true);
  const primary = storage.getItem(m.SAVE_STORAGE_KEY);
  const paused = play(m, before, { type: "adjourn-trial" }, ADJOURNED);
  storage.fail = true;
  assert.equal(m.writeSaveWithStatus(paused, storage).persisted, false);
  assert.equal(storage.getItem(m.SAVE_STORAGE_KEY), primary);
  assert.deepEqual(m.loadSave(storage).tribunalV147.trial, before.tribunalV147.trial);
  storage.fail = false;
  assert.equal(m.writeSaveWithStatus(paused, storage).persisted, true);
  const reloaded = m.loadSave(storage);
  assert.deepEqual(reloaded.tribunalV147, paused.tribunalV147);
  const prePause = { ...before, updatedAt: RESUMED };
  assert.equal(m.writeSaveWithStatus(prePause, storage).persisted, false);
  assert.deepEqual(m.loadSave(storage).tribunalV147, paused.tribunalV147);
  const resumed = play(m, reloaded, { type: "resume-trial" }, RESUMED);
  storage.fail = true;
  assert.equal(m.writeSaveWithStatus(resumed, storage).persisted, false);
  assert.equal(m.loadSave(storage).tribunalV147.trial.adjournedAt, ADJOURNED);
  storage.fail = false;
  assert.equal(m.writeSaveWithStatus(resumed, storage).persisted, true);
  assert.deepEqual(m.loadSave(storage).tribunalV147.trial, { ...before.tribunalV147.trial, adjournmentRevision: 2 });
  assert.equal(m.writeSaveWithStatus(prePause, storage).persisted, false);
  const stripped = structuredClone(resumed); delete stripped.tribunalV147.trial.adjournmentRevision;
  assert.equal(m.writeSaveWithStatus(stripped, storage).persisted, false);
  assert.deepEqual(m.loadSave(storage).tribunalV147.trial, resumed.tribunalV147.trial);
});

test("An active hearing accepts one native step, never a skipped stage, rewound testimony or erased hearing", async () => {
  const m = await bundle, base = fixture(m, "accusation");
  const allowed = (before,after) => m.isTribunalSaveSuccessorV147(before,after,m.RANK_THRESHOLDS[before.profile.rankId]);
  const defense = play(m,base,{type:"hear-accusation"});
  const evidence = play(m,defense,{type:"present-evidence",traceId:"terrain"});
  const witnesses = play(m,evidence,{type:"close-evidence"});
  const heard = play(m,witnesses,{type:"call-witness",witnessId:"pack"});
  const deliberation = play(m,heard,{type:"close-witnesses"});
  for(const [a,b] of [[base,defense],[defense,evidence],[evidence,witnesses],[witnesses,heard],[heard,deliberation]]) {
    assert.equal(allowed(a,b),true);
    assert.equal(allowed(b,a),false);
  }
  assert.equal(allowed(base,deliberation),false);
  assert.equal(allowed(defense,heard),false);
  const erased = structuredClone(heard);
  erased.tribunalV147.trial = null;
  assert.equal(allowed(heard,erased),false);
  assert.equal(allowed(erased,base),true);
  assert.equal(allowed(erased,heard),false);
});

function relayFixture(m) {
  const traces = [
    { id: "mask-jungle-vey-target", kind: "mask-recording", label: "Constat local", shows: "act" },
    { id: "duplicate", kind: "mask-recording", label: "Copie du constat", shows: "act", copyOf: "mask-jungle-vey-target" },
  ];
  const record = m.recordInfractionV147(null, {
    kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: OPENED,
    source: { owner: "hunt-v1", missionId: "jungle-vey", target: "target" }, witnesses: [], traces,
  });
  const base = m.normalizeSave({ ...m.defaultSave(OWNER), tribunalV147: record.tribunal, updatedAt: OPENED });
  const transmit = { type: "transmit-trace", infractionId: record.infractionId, traceId: traces[0].id, judge: "clan-elder", revision: 0 };
  const destroy = { type: "destroy-relay", infractionId: record.infractionId, revision: 1 };
  const appear = { type: "open-received-trial", infractionId: record.infractionId, receipt: 1 };
  return { base, transmit, destroy, appear };
}

test("SYS06-QA-003 · durable receipt survives destruction, refusal, reload and a resumed hearing", async () => {
  const m = await bundle, storage = memoryStorage(), { base, transmit, destroy, appear } = relayFixture(m);
  const write = save => m.writeSaveWithStatus(save, storage).persisted;
  const read = () => m.loadSave(storage);
  assert.equal(write(base), true);
  const sent = play(m, base, { ...transmit, traceId: "duplicate" }, ADJOURNED);
  storage.fail = true;
  assert.equal(write(sent), false);
  assert.equal(read().tribunalV147.relay, undefined);
  storage.fail = false;
  assert.equal(write(sent), true);
  const [receipt] = read().tribunalV147.relay.events;
  const [original] = base.tribunalV147.infractions;
  assert.deepEqual(receipt.trace, original.traces[0]);
  assert.deepEqual(receipt.source, original.source);
  assert.equal(receipt.recordedAt, OPENED);
  assert.equal(receipt.at, ADJOURNED);
  assert.equal(receipt.judge, "clan-elder");
  const stopped = play(m, read(), destroy, RESUMED);
  storage.fail = true;
  assert.equal(write(stopped), false);
  assert.deepEqual(read().tribunalV147.relay.events, [receipt]);
  storage.fail = false;
  assert.equal(write(stopped), true);
  assert.equal(write(sent), false);
  const reloaded = read();
  assert.deepEqual(reloaded.tribunalV147.relay.events, [receipt, {
    type: "destroyed", infractionId: transmit.infractionId, at: RESUMED,
  }]);
  assert.equal(reloaded.profile.honor, base.profile.honor);
  assert.deepEqual(reloaded.justice, base.justice);
  const retry = m.applyTribunalActionToSaveV147(reloaded, transmit, RESUMED).result;
  assert.equal(retry.ok, true);
  assert.equal(retry.changed, false);
  const other = m.applyTribunalActionToSaveV147(reloaded, { ...transmit, judge: "adjudicator", revision: 2 }, RESUMED).result;
  assert.equal(other.ok, false);
  assert.match(other.message, /détruit/);
  assert.equal(other.tribunal, reloaded.tribunalV147);
  for (const action of [appear, { type: "adjourn-trial" }, { type: "resume-trial" }, { type: "hear-accusation" }]) {
    assert.equal(write(play(m, read(), action, RESUMED)), true, action.type);
    assert.equal(read().tribunalV147.trial.summonsReceipt, 1);
    assert.deepEqual(read().tribunalV147.relay, reloaded.tribunalV147.relay);
  }
  for (const type of ["close-evidence", "close-witnesses", "hear-verdict"])
    assert.equal(write(play(m, read(), { type }, RESUMED)), true, type);
  assert.deepEqual(read().tribunalV147.relay, reloaded.tribunalV147.relay);
  assert.equal(read().tribunalV147.verdicts.length, 1);
});

test("SYS06 · destination, owner, chronology, scope and one append per commit are enforced", async () => {
  const m = await bundle, { base, transmit, destroy, appear } = relayFixture(m);
  const other = { ...transmit, judge: "adjudicator" };
  const first = play(m, base, other, ADJOURNED);
  const both = play(m, first, { ...transmit, revision: 1 }, RESUMED);
  const ended = play(m, first, destroy, RESUMED);
  const allowed = (a,b) => m.isTribunalSaveSuccessorV147(a,b,m.RANK_THRESHOLDS[a.profile.rankId]);
  assert.equal(allowed(base, first), true);
  assert.equal(allowed(first, both), true);
  assert.equal(allowed(base, both), false);
  assert.equal(allowed(both, ended), false);
  assert.equal(allowed(ended, both), false);
  const extra = structuredClone(first);
  extra.profile.honor++;
  assert.equal(allowed(base, extra), false);
  for (const action of [transmit, appear, { ...destroy, revision: 0 }, { ...transmit, judge: "unknown", revision: 1 },
                         { ...transmit, traceId: "missing", revision: 1 }])
    assert.equal(m.applyTribunalActionToSaveV147(first, action, RESUMED).result.ok, false);
  assert.equal(m.applyTribunalActionToSaveV147(first, destroy, OPENED).result.ok, false);
  const called = play(m, both, { ...appear, receipt: 2 }, RESUMED);
  assert.equal(allowed(both, called), true);
  const changedJudge = structuredClone(called);
  changedJudge.tribunalV147.trial.summonsReceipt = 1;
  assert.equal(m.normalizeHonorTribunalV147(changedJudge.tribunalV147), null);
  const legacy = { ...base.tribunalV147, version: 4 };
  assert.deepEqual(m.normalizeHonorTribunalV147(legacy), base.tribunalV147);
  const historical = structuredClone(base);
  delete historical.tribunalV147.infractions[0].source;
  assert.equal(m.applyTribunalActionToSaveV147(historical, transmit, RESUMED).result.ok, false);
  assert.ok(play(m, historical, { type: "open-trial", infractionId: transmit.infractionId }, RESUMED).tribunalV147.trial);
  for (const edit of [
    (ledger) => { ledger.ownerCreatedAt = "2026-12-10T08:01:00.000Z"; },
    (_, events) => { events[0].trace.shows = "contrary"; },
    (_, events) => { events[0].source.target = "another"; },
    (_, events) => { events[0].recordedAt = OWNER; },
    (_, events) => { events[0].at = OWNER; },
    (_, events) => { events[0].judge = "unknown"; },
    (_, events) => { events[1].at = OPENED; },
    (_, events) => { events.push(events[0]); },
    (_, events) => { events.splice(1, 0, events[0]); },
    (_, events) => { events.reverse(); events[1].at = RESUMED; },
  ]) {
    const bad = structuredClone(ended);
    edit(bad.tribunalV147.relay, bad.tribunalV147.relay.events);
    assert.equal(m.parseSaveImport(JSON.stringify(bad)).failure, "invalid-save", String(edit));
  }
});
