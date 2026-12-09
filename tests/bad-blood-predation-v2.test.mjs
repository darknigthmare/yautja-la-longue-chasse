import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/first-interstellar-fixture-v173.mjs";

const api = qa.load("app/game/systems/badBloodPredationV2.ts");
const justice = qa.load("app/game/systems/justice.ts");
const social = qa.load("app/game/systems/hunterSocialStandingV1.ts");
const OWNER = "2026-12-01T10:00:00.000Z";
function adult() {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: "blooded", acquiredRankIdV166: "blooded", honor: 5000 };
  return save;
}
const revision = save => save.badBloodPredationV2?.revision ?? 0;
const rawOrder = (save, command) => api.actBadBloodPredationV2(save, { ...command, expectedRevision: revision(save) });
function order(save, command) {
  const before = JSON.stringify(save), result = rawOrder(save, command);
  assert.equal(result.ok, true, `${JSON.stringify(command)}: ${result.message}`);
  assert.equal(JSON.stringify(save), before, "reducers do not mutate the caller");
  assert.equal(api.inspectBadBloodPredationV2(result.save.badBloodPredationV2, OWNER).status, "valid");
  assert.equal(api.badBloodPredationSuccessorV2(save, result.save), true, "the one-command boundary acknowledges every causal effect");
  assert.equal(api.predationJusticeConsistentV2(result.save), true);
  return result.save;
}
const field = (save, action) => order(save, { type: "field", action });
const active = save => api.getBadBloodPredationViewV2(save).active;
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Test navigator knows only geometry. It never writes position, combat flags,
// receipts, justice declarations or ledger balances into the production state.
function stepToward(view, predicate) {
  const queue = [{ x: view.run.x, y: view.run.y, first: null }], seen = new Set([`${view.run.x},${view.run.y}`]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const here = queue[cursor]; if (predicate(here)) return here.first;
    for (const [action, dx, dy] of [["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]]) {
      const p = { x: here.x + dx, y: here.y + dy }, key = `${p.x},${p.y}`;
      if (p.x < 0 || p.y < 0 || p.x >= 8 || p.y >= 6 || seen.has(key) || view.target.walls.some(w => distance(w, p) === 0) || !view.run.killed && distance(view.run.target, p) === 0) continue;
      seen.add(key); queue.push({ ...p, first: here.first ?? action });
    }
  }
  throw Error("No physical route");
}
function approach(save, id) {
  save = order(save, { type: "start", targetId: id, acknowledge: true });
  for (let n = 0; n < 60 && !active(save).run.attacked; n++) {
    const view = active(save), run = view.run;
    if (!run.observed && distance(run, run.target) <= 4) save = field(save, "observe");
    else if (run.observed && distance(run, run.target) === 1) save = field(save, "attack");
    else save = field(save, stepToward(view, p => distance(p, run.target) === 1));
  }
  assert.equal(active(save).run.attacked, true);
  return save;
}
function defeat(save) {
  for (let n = 0; n < 50 && !active(save).run.killed; n++) {
    const view = active(save), run = view.run;
    assert.equal(run.phase, "field", run.log);
    if (distance(run, run.target) > 1) save = field(save, stepToward(view, p => distance(p, run.target) === 1));
    else save = field(save, (run.turn + 1) % 3 === 0 ? "guard" : "strike");
  }
  assert.equal(active(save).run.killed, true);
  return save;
}
function leave(save) {
  for (let n = 0; n < 50 && (active(save).run.x !== 0 || active(save).run.y !== 5); n++) {
    const view = active(save); assert.equal(view.run.phase, "field", view.run.log);
    save = field(save, stepToward(view, p => p.x === 0 && p.y === 5));
  }
  save = field(save, "extract");
  return order(save, { type: "settle" });
}

test("disabled predation panel exposes suspended controls without altering its dossier, field or debrief", () => {
  const initial = adult(), entered = order(initial, { type: "start", targetId: "BP-01", acknowledge: true });
  let returned = defeat(approach(initial, "BP-01"));
  for (let n = 0; n < 50 && (active(returned).run.x !== 0 || active(returned).run.y !== 5); n++)
    returned = field(returned, stepToward(active(returned), p => p.x === 0 && p.y === 5));
  returned = field(returned, "extract");
  for (const save of [initial, entered, returned]) {
    const before = JSON.stringify(save);
    const onCommand = () => { throw Error("A read-only render cannot send a command"); };
    const disabled = qa.render("app/game/BadBloodPredationPanelV2.tsx", { save, onCommand, disabled: true });
    const buttons = [...disabled.matchAll(/<button\b[^>]*>/g)].map(match => match[0]);
    assert.ok(buttons.length > 0);
    assert.ok(buttons.every(button => /\sdisabled=/.test(button)), "every rendered command is natively disabled");
    assert.match(disabled, /Commandes temporairement suspendues/);
    if (save.badBloodPredationV2?.active) {
      assert.match(disabled, /<svg\b[^>]*aria-disabled="true"/);
      assert.match(disabled, /<svg\b[^>]*tabindex="-1"/i);
    }
    const available = qa.render("app/game/BadBloodPredationPanelV2.tsx", { save, onCommand });
    assert.ok([...available.matchAll(/<button\b[^>]*>/g)].some(match => !/\sdisabled=/.test(match[0])), "omitting disabled preserves ordinary available commands");
    assert.equal(JSON.stringify(save), before);
  }
});

test("four adult Yautja encounters require a spatial approach and an identified deliberate first blow", () => {
  assert.equal(api.PREDATION_TARGETS_V2.length, 4);
  for (const target of api.PREDATION_TARGETS_V2) {
    const initial = adult();
    let save = order(initial, { type: "start", targetId: target.id, acknowledge: true });
    assert.deepEqual(save.justice, initial.justice, "choosing to enter is not the attack");
    for (const action of ["attack", "strike", "observe", "jam", "left", "down"])
      assert.equal(rawOrder(save, { type: "field", action }).ok, false, action);
    assert.equal(rawOrder(save, { type: "start", targetId: target.id, acknowledge: true }).ok, false);
    save = order(save, { type: "withdraw" });
    assert.equal(save.badBloodPredationV2.peacefulWithdrawals, 1);
    assert.equal(save.badBloodPredationV2.encounters.length, 0);
    assert.deepEqual(save.justice, initial.justice);
    assert.equal(api.getBadBloodPredationViewV2(save).targets.find(t => t.id === target.id).available, true);
  }
});

test("a lawful duel, defense, mandate or declared war is never converted into the new murder offence", () => {
  for (const context of ["recognized-duel", "self-defense", "enforcer-mandate", "declared-clan-war"]) {
    const before = justice.defaultJusticeProgress();
    assert.deepEqual(justice.recordYautjaPredationV2(before, { caseId: "predation-bp01", context, result: "killed" }), before);
  }
  const base = adult(); base.profile.honor = 0; base.appearance.body = "feral";
  base.justice = justice.applyJusticeAction(base.justice, { type: "choose-origin", choice: "rupture" }).progress;
  assert.equal(social.getHunterSocialStandingV1(base).badBlood, false);
});

test("first attack immediately writes one transmitted incident, warrant, loss and suspension, even before a death", () => {
  const start = adult(), save = approach(start, "BP-01"), view = api.getBadBloodPredationViewV2(save);
  assert.equal(view.attacks, 1); assert.equal(view.kills, 0);
  assert.equal(save.profile.honor, start.profile.honor - 120);
  assert.equal(save.profile.acquiredRankIdV166, "blooded");
  assert.equal(save.justice.declaration, "bad-blood");
  assert.equal(save.justice.incidents[0].kind, "yautja-premeditated-assault");
  assert.deepEqual(save.justice.evidence[0].transmittedTo, ["homeworld", "clan-core"]);
  assert.deepEqual(save.justice.warrants[0].jurisdictionIds, ["homeworld", "clan-core"]);
  assert.equal(save.justice.warrants[0].policy, "capture-alive");
  const status = social.getHunterSocialStandingV1(save);
  assert.equal(status.clanOfficeAllowed, false); assert.equal(status.clanTrainingAllowed, false);
  assert.equal(status.personalHuntsAllowed, true);
  const withDeclinedLetter = structuredClone(save); withDeclinedLetter.justice.declaration = "recognized";
  assert.equal(social.getHunterSocialStandingV1(withDeclinedLetter).badBlood, true, "an authentic transmitted assault does not turn lawful when its label is edited");
});

test("a death persists before extraction; abandoning gives no loot and cannot replay the same victim", () => {
  const base = adult(); let save = defeat(approach(base, "BP-01"));
  assert.equal(save.profile.honor, base.profile.honor - 500);
  assert.equal(save.justice.incidents.length, 1);
  assert.equal(save.justice.incidents[0].kind, "yautja-murder");
  assert.equal(save.justice.clandestineNotoriety, 5);
  assert.equal(api.getBadBloodPredationViewV2(save).cells, 0);
  assert.equal(rawOrder(save, { type: "settle" }).ok, false);
  save = order(save, { type: "withdraw" });
  assert.equal(api.getBadBloodPredationViewV2(save).kills, 1);
  assert.equal(api.getBadBloodPredationViewV2(save).cells, 0);
  assert.equal(rawOrder(save, { type: "start", targetId: "BP-01", acknowledge: true }).ok, false);
  assert.equal(rawOrder(save, { type: "settle" }).ok, false);
  const reload = JSON.parse(JSON.stringify(save));
  assert.equal(api.getBadBloodPredationViewV2(reload).kills, 1);
  assert.equal(api.predationJusticeConsistentV2(reload), true);
});

test("four physical fights and returns escalate the series without honour rewards or duplicate prey", () => {
  let save = adult(); const originalProfile = { ...save.profile };
  for (let i = 0; i < api.PREDATION_TARGETS_V2.length; i++) {
    const target = api.PREDATION_TARGETS_V2[i];
    save = approach(save, target.id);
    assert.equal(active(save).encounter.heatAtStart, Math.min(4, i + Math.floor(i / 2)));
    save = defeat(save); save = leave(save);
    assert.equal(api.getBadBloodPredationViewV2(save).kills, i + 1);
    assert.equal(api.getBadBloodPredationViewV2(save).cells, (i + 1) * 2);
    assert.equal(save.justice.incidents.length, i + 1);
    if (i >= 1) assert.ok(save.justice.warrants.every(w => w.jurisdictionIds.includes("frontier")));
  }
  const view = api.getBadBloodPredationViewV2(save);
  assert.equal(view.label, "Prédation répétée contre les Yautja");
  assert.equal(view.targets.every(t => t.outcome === "killed" && !t.available), true);
  assert.equal(save.justice.clandestineNotoriety, 20);
  assert.equal(save.justice.pressure.homeworld, 5);
  assert.equal(save.justice.warrants.every(w => !w.jurisdictionIds.includes("neutral-station") && !w.jurisdictionIds.includes("renegade-port")), true);
  assert.equal(save.profile.honor, originalProfile.honor - 2000);
  assert.equal(save.profile.clanMarks, originalProfile.clanMarks);
  assert.equal(save.profile.rankId, originalProfile.rankId);
  assert.equal(save.profile.acquiredRankIdV166, originalProfile.acquiredRankIdV166);
});

test("extracted circuits pay for real interference and cannot be spent twice through reload or stale commands", () => {
  let save = leave(defeat(approach(adult(), "BP-01")));
  save = approach(save, "BP-02");
  const pressure = active(save).run.pressure, before = save;
  save = field(save, "jam");
  assert.equal(active(save).run.cells, 1);
  assert.ok(active(save).run.pressure <= pressure);
  assert.equal(api.actBadBloodPredationV2(save, { type: "field", action: "jam", expectedRevision: revision(before) }).ok, false);
  assert.equal(active(JSON.parse(JSON.stringify(save))).run.cells, 1);
  save = order(save, { type: "withdraw" });
  assert.equal(api.getBadBloodPredationViewV2(save).cells, 1);
  assert.equal(api.getBadBloodPredationViewV2(save).targets.find(t => t.id === "BP-02").outcome, "escaped");
});

test("badly timed blows can fail the fight, while parrying the advertised riposte opens the next blow", () => {
  let save = approach(adult(), "BP-03"), parried = false;
  for (let n = 0; n < 12 && !parried; n++) {
    const run = active(save).run;
    if ((run.turn + 1) % 3 === 0) { const hp = run.health; save = field(save, "guard"); assert.equal(active(save).run.health, hp); parried = active(save).run.opening; }
    else save = field(save, "wait");
  }
  assert.equal(parried, true);
  const targetHp = active(save).run.targetHealth;
  save = field(save, "strike");
  assert.equal(active(save).run.targetHealth, targetHp - 3);
  while (active(save).run.phase === "field") save = field(save, "wait");
  assert.equal(active(save).run.phase, "failed");
  assert.equal(rawOrder(save, { type: "field", action: "strike" }).ok, false);
  save = order(save, { type: "withdraw" });
  assert.equal(save.badBloodPredationV2.active, null);
  assert.equal(api.getBadBloodPredationViewV2(save).cells, 0);
  assert.equal(save.hardcoreV155?.death, undefined);
});

test("honour reaching zero never traps the living Blooded in the field", () => {
  let save = adult(); save.profile.honor = 30;
  save = approach(save, "BP-01");
  assert.equal(save.profile.honor, 0);
  save = defeat(save); save = leave(save);
  assert.equal(save.profile.honor, 0); assert.equal(save.profile.acquiredRankIdV166, "blooded");
  assert.equal(rawOrder(save, { type: "start", targetId: "BP-02", acknowledge: true }).ok, true);
});

test("custody, concurrent activities and life closure gate departure, but withdrawal remains possible after a changed context", () => {
  const base = adult();
  for (const patch of [{ lifePathsV1: { active: { missionId: "EN-01" } } }, { apprenticeMentorshipV2: { active: {} } }, { reserveHuntV1: { active: {} } }, { spaceRoutesV159: { trip: {} } }, { hardcoreV155: { death: {} } }, { lifePathsV1: { retirement: {} } }])
    assert.equal(rawOrder({ ...base, ...patch }, { type: "start", targetId: "BP-01", acknowledge: true }).ok, false);
  let save = approach(base, "BP-01");
  for (const action of [{ type: "request-control", jurisdictionId: "homeworld" }, { type: "answer-control", response: "surrender" }]) save.justice = justice.applyJusticeAction(save.justice, action).progress;
  assert.ok(save.justice.detention);
  assert.equal(rawOrder(save, { type: "field", action: "wait" }).ok, false);
  save = order(save, { type: "withdraw" });
  assert.equal(save.badBloodPredationV2.active, null);
});

test("conditional release never clears a murder, and a later exile choice cannot lower its notoriety", () => {
  let save = leave(defeat(approach(adult(), "BP-01")));
  const before = save.justice.clandestineNotoriety;
  save.justice = justice.applyJusticeAction(save.justice, { type: "choose-origin", choice: "rupture" }).progress;
  assert.equal(save.justice.declaration, "bad-blood");
  assert.equal(save.justice.clandestineNotoriety, before);
  for (const action of [{ type: "request-control", jurisdictionId: "homeworld" }, { type: "answer-control", response: "surrender" }, { type: "resolve-case", incidentId: "predation-bp01", method: "conditional-release" }]) {
    const result = justice.applyJusticeAction(save.justice, action); assert.equal(result.ok, true, result.message); save.justice = result.progress;
  }
  assert.equal(save.justice.detention, null);
  assert.equal(save.justice.declaration, "bad-blood");
  assert.equal(save.justice.incidents[0].kind, "yautja-murder");
  assert.equal(api.predationJusticeConsistentV2(save), true);
  assert.equal(social.getHunterSocialStandingV1(save).clanTrainingAllowed, false);
});

test("future, malformed, foreign and forged state is protected; changing one field cannot drop crime or refund honour", () => {
  const start = adult(), save = approach(start, "BP-01");
  assert.equal(api.inspectBadBloodPredationV2({ version: 3 }, OWNER).status, "future-version");
  for (const mutate of [s => s.ownerCreatedAt = "foreign", s => s.active.cellsAtStart = 8, s => s.active.heatAtStart = 3, s => s.active.history.push("teleport"), s => s.lastCommand.expectedRevision = 0, s => s.revision = NaN]) {
    const invalid = structuredClone(save.badBloodPredationV2); mutate(invalid);
    assert.equal(api.inspectBadBloodPredationV2(invalid, OWNER).status, "invalid-save");
    assert.equal(rawOrder({ ...save, badBloodPredationV2: invalid }, { type: "withdraw" }).ok, false);
  }
  for (const mutate of [s => delete s.badBloodPredationV2, s => s.justice = justice.defaultJusticeProgress()]) {
    const forged = structuredClone(save); mutate(forged); assert.equal(api.badBloodPredationSuccessorV2(save, forged), false);
  }
  const next = rawOrder(save, { type: "field", action: "guard" }); assert.equal(next.ok, true);
  const refund = structuredClone(next.save); refund.profile.honor += 120;
  assert.equal(api.badBloodPredationSuccessorV2(save, refund), false);
  for (const mutate of [s => s.profile.clanMarks += 100, s => s.profile.hunterName = "Forged", s => s.inventory.unlockedWeaponIds.push("fictional"), s => s.statistics.missionsCompleted += 1]) {
    const attached = structuredClone(next.save); mutate(attached);
    assert.equal(api.badBloodPredationSuccessorV2(save, attached), false, "a legal command cannot carry an unrelated reward");
    const unchangedTape = structuredClone(save); mutate(unchangedTape);
    assert.equal(api.badBloodPredationSuccessorV2(save, unchangedTape), false, "a parked active tape cannot bypass its reward boundary");
  }
  assert.equal(api.badBloodPredationSuccessorV2(save, { ...save, profile: { ...save.profile, playTimeSeconds: save.profile.playTimeSeconds + 1 } }), true, "the passive session clock may advance");
  const stale = JSON.parse(JSON.stringify(save));
  assert.equal(api.badBloodPredationSuccessorV2(next.save, stale), false);
});

test("the actual save writer commits assault, honour and warrant together, refusing storage failure and attached rewards", () => {
  const values = new Map(); let failWrites = false;
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => { if (failWrites) throw Error("storage full"); values.set(key, value); }, removeItem: key => values.delete(key) };
  const initialized = saves.replaceSaveWithStatus(adult(), storage);
  assert.equal(initialized.persisted, true, initialized.failure);
  let save = initialized.save;
  const writeOrder = command => {
    const result = rawOrder(save, command); assert.equal(result.ok, true, result.message);
    const written = saves.writeSaveWithStatus(result.save, storage);
    assert.equal(written.persisted, true, written.failure); save = written.save;
  };
  writeOrder({ type: "start", targetId: "BP-01", acknowledge: true });
  const recipe = approach(adult(), "BP-01").badBloodPredationV2.active.history;
  assert.equal(recipe.at(-1), "attack");
  for (const action of recipe.slice(0, -1)) writeOrder({ type: "field", action });
  const priorHonor = save.profile.honor, priorRevision = revision(save);
  const attacking = rawOrder(save, { type: "field", action: "attack" }); assert.equal(attacking.ok, true);
  const forged = structuredClone(attacking.save); forged.profile.clanMarks += 99;
  assert.equal(saves.writeSaveWithStatus(forged, storage).persisted, false);
  failWrites = true;
  assert.equal(saves.writeSaveWithStatus(attacking.save, storage).persisted, false);
  failWrites = false;
  const untouched = saves.loadSaveWithStatus(storage).save;
  assert.equal(revision(untouched), priorRevision);
  assert.equal(untouched.profile.honor, priorHonor);
  assert.equal(untouched.justice.incidents.length, 0);
  const durable = saves.writeSaveWithStatus(attacking.save, storage);
  assert.equal(durable.persisted, true, durable.failure); save = durable.save;
  assert.equal(save.profile.honor, priorHonor - 120);
  assert.equal(saves.loadSaveWithStatus(storage).save.justice.declaration, "bad-blood");
  assert.equal(saves.writeSaveWithStatus(untouched, storage).persisted, false, "an older checkpoint cannot silently erase the assault through normal writes");
  for (const action of [{ type: "request-control", jurisdictionId: "homeworld" }, { type: "answer-control", response: "surrender" }, { type: "resolve-case", incidentId: "predation-bp01", method: "conditional-release" }]) {
    const result = justice.applyJusticeAction(save.justice, action); assert.equal(result.ok, true, result.message);
    const written = saves.writeSaveWithStatus({ ...save, justice: result.progress }, storage);
    assert.equal(written.persisted, true, written.failure); save = written.save;
  }
  assert.equal(save.justice.detention, null);
  assert.equal(save.justice.declaration, "bad-blood");
  writeOrder({ type: "withdraw" });
  assert.equal(saves.loadSaveWithStatus(storage).save.badBloodPredationV2.encounters.length, 1);
});
