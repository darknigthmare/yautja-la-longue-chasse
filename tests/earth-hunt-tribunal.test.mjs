import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture, earth, earthArgosCampaign, field, norilskOrders, prepare } from "./helpers/earth-argos-fixture.mjs";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const { earthHuntInfractionV171 } = qa.load("app/game/systems/earthHuntInfractionV171.ts");
const { earthFieldContract } = qa.load("app/game/systems/earthFieldJournal.ts");
const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const admission = admittedEarthArgosFixture();
const act = action => field({ kind: "hunt-act", action });
const counter = { danger: "dodge", guard: "feint", charge: "parry", escape: "pursue" };

function decision(id = "T-CT-19A") {
  const campaign = earthArgosCampaign({ fixture: { ...admission, save: structuredClone(admission.save) }, admitted: true });
  const survey = contractId => {
    const contract = earthFieldContract(contractId);
    if (contract.prerequisite && !campaign.replay().view.field.archives[contract.prerequisite]) survey(contract.prerequisite);
    const route = solveEarthField(engine, contract);
    assert.ok(route, contractId);
    campaign.apply(prepare(contractId), ...route.orders.map(field));
  };
  const hunt = earthFieldContract(id, id === "T-CT-19A");
  if (id === "T-CT-19A") campaign.apply(prepare(id), ...norilskOrders());
  else {
    survey(hunt.prerequisite);
    const route = solveEarthField(engine, { ...hunt, hunt: undefined });
    assert.ok(route, id);
    const engagement = route.orders.findLastIndex(order => order.kind === "interact") + 1;
    campaign.apply(prepare(id), ...route.orders.slice(0, engagement).map(field));
  }
  for (let exchanges = 0; exchanges < 20; exchanges++) {
    const state = campaign.replay().view.field.active.view.hunt;
    if (state.phase !== "duel") break;
    const cue = hunt.hunt.cues[(hunt.hunt.vitality - state.targetHealth) % hunt.hunt.cues.length];
    campaign.apply(act(state.opening ? "strike" : counter[cue.kind]));
  }
  assert.equal(campaign.replay().view.field.active.view.hunt.phase, "decision");
  return campaign;
}

function disk() {
  const values = new Map();
  let blocked = false;
  return {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) { if (blocked && key === saves.SAVE_STORAGE_KEY) throw Error("quota"); values.set(key, value); },
    removeItem: key => values.delete(key),
    block: value => { blocked = value; },
  };
}

test("Only the played killings after Mira's and Strand's recorded disarmament supply a case", () => {
  for (const id of ["T-CT-19A", "T-CT-17A-chasse", "T-CT-17C-chasse"]) {
    const campaign = decision(id);
    const before = { ...campaign.save, earthV171: campaign.state };
    campaign.apply(act("finish"));
    const after = { ...before, earthV171: campaign.state };
    const record = earthHuntInfractionV171(before, after);
    if (id === "T-CT-17C-chasse") {
      assert.equal(record, null, "The pupil retains his weapon and his final exchange remains a fight.");
      continue;
    }
    assert.equal(record.kind, "kill-defenseless-or-unworthy");
    assert.equal(record.jurisdiction, "internal");
    assert.deepEqual(record.witnesses, [], "No witness is invented outside the scene.");
    assert.equal(record.traces.length, 1);
    assert.equal(record.traces[0].kind, "mask-recording");
    assert.match(record.traces[0].label, /arme lâchée avant le coup mortel/);
    assert.equal(earthHuntInfractionV171(after, after), null, "An unchanged journal supplies no new act.");
    assert.equal(earthHuntInfractionV171(null, after), null, "A first load is not a newly played act.");
    assert.equal(earthHuntInfractionV171({ ...before, createdAt: "2026-01-01T00:00:00.000Z" }, after), null);
  }
});

test("The campaign atomically stores the killing and its case, including quota failure and retry", () => {
  const campaign = decision();
  const storage = disk();
  const initial = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state }, storage);
  assert.ok(initial.persisted, initial.failure);
  assert.equal(initial.save.tribunalV147, undefined);
  const unchanged = storage.getItem(saves.SAVE_STORAGE_KEY);
  campaign.apply(act("finish"));
  const request = { ...initial.save, earthV171: campaign.state };
  storage.block(true);
  const failure = saves.writeSaveWithStatus(request, storage);
  assert.equal(failure.persisted, false);
  assert.equal(failure.failure, "write-failed");
  assert.equal(storage.getItem(saves.SAVE_STORAGE_KEY), unchanged);
  storage.block(false);
  const committed = saves.writeSaveWithStatus(failure.save, storage);
  assert.ok(committed.persisted, committed.failure);
  assert.equal(committed.save.tribunalV147.infractions.length, 1);
  assert.deepEqual(committed.save.tribunalV147.verdicts, []);
  assert.equal(committed.save.profile.honor, initial.save.profile.honor, "A record is not an automatic sentence.");
  assert.equal(committed.save.justice.declaration, initial.save.justice.declaration);
  assert.equal(committed.save.tribunalV147.infractions[0].verdictId, null);
  const stale = saves.writeSaveWithStatus(request, storage);
  assert.equal(stale.persisted, false, "Repeating the original request cannot erase the auto-recorded case.");
  assert.equal(stale.failure, "save-conflict");
  assert.equal(saves.loadSave(storage).tribunalV147.infractions.length, 1);
  const repeated = saves.writeSaveWithStatus(committed.save, storage);
  assert.ok(repeated.persisted, repeated.failure);
  assert.equal(repeated.save.tribunalV147.infractions.length, 1);
  const imported = saves.parseSaveImport(saves.exportSave(repeated.save));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.tribunalV147, repeated.save.tribunalV147);
  assert.deepEqual(saves.loadSave(storage).earthV171, repeated.save.earthV171);
});

test("Mercy and historical imports incur no retroactive or invented accusation", () => {
  const campaign = decision();
  const storage = disk();
  const initial = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state }, storage);
  assert.ok(initial.persisted, initial.failure);
  const oldDecision = campaign.state;
  campaign.apply(act("spare"));
  const spared = saves.writeSaveWithStatus({ ...initial.save, earthV171: campaign.state }, storage);
  assert.ok(spared.persisted, spared.failure);
  assert.equal(spared.save.tribunalV147, undefined);
  campaign.restore(oldDecision);
  campaign.apply(act("finish"));
  const historical = { ...campaign.save, earthV171: campaign.state };
  const imported = saves.parseSaveImport(saves.exportSave(historical));
  assert.equal(imported.failure, null);
  assert.equal(imported.save.tribunalV147, undefined);
  const restored = saves.writeSaveWithStatus(imported.save, disk());
  assert.ok(restored.persisted, restored.failure);
  assert.equal(restored.save.tribunalV147, undefined);
  assert.equal(earth.inspectEarthOkavangoV171(restored.save.earthV171, restored.save.createdAt).view.field.active.view.hunt.phase, "down");
});

test("An unmasked hunter supplies no invented recording or distant witness", () => {
  const campaign = decision();
  const storage = disk();
  const initial = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state,
    appearance: { ...campaign.save.appearance, biomaskId: null } }, storage);
  assert.ok(initial.persisted, initial.failure);
  campaign.apply(act("finish"));
  const after = saves.writeSaveWithStatus({ ...initial.save, earthV171: campaign.state }, storage);
  assert.ok(after.persisted, after.failure);
  assert.equal(after.save.appearance.biomaskId, null);
  assert.equal(after.save.tribunalV147, undefined);
  assert.equal(after.save.profile.honor, initial.save.profile.honor);
});

test("The recorded case receives its local sentence only through the played tribunal", () => {
  const campaign = decision();
  const storage = disk();
  const initial = saves.writeSaveWithStatus({ ...campaign.save, earthV171: campaign.state }, storage);
  assert.ok(initial.persisted, initial.failure);
  campaign.apply(act("finish"));
  let current = saves.writeSaveWithStatus({ ...initial.save, earthV171: campaign.state }, storage);
  assert.ok(current.persisted, current.failure);
  const infractionId = current.save.tribunalV147.infractions[0].id;
  for (const action of [
    { type: "open-trial", infractionId }, { type: "hear-accusation" }, { type: "close-evidence" },
    { type: "close-witnesses" }, { type: "hear-verdict" },
  ]) {
    const next = saves.applyTribunalActionToSaveV147(current.save, action);
    assert.ok(next.result.ok, next.result.message);
    current = saves.writeSaveWithStatus({ ...current.save, ...next.update }, storage);
    assert.ok(current.persisted, current.failure);
  }
  assert.equal(current.save.tribunalV147.verdicts.length, 1);
  assert.equal(current.save.tribunalV147.verdicts[0].outcome, "judgment");
  assert.equal(current.save.tribunalV147.verdicts[0].honorLost, 500);
  assert.equal(current.save.profile.honor, initial.save.profile.honor - 500);
  assert.equal(current.save.profile.rankId, initial.save.profile.rankId);
  assert.ok(current.save.tribunalV147.freeze);
  const reopened = qa.render("app/game/HonorTribunalPanelV147.tsx", { save: current.save, onCommit: () => false });
  assert.match(reopened, /Toutes les affaires enregistrées ont été jugées/);
  assert.doesNotMatch(reopened, /Les relevés conservés restent à présenter/);
});
