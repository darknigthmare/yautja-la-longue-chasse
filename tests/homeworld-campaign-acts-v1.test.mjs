// Homeworld campaign in five acts (V1): state machine over the existing city
// scenes and regional hunts, optional save ledger `save.homeworld.campaignActsV1`,
// campaign overrides of regional hunts and the hub act panel.
// Rules: app/game/systems/homeworldCampaignActsV1.ts, data app/game/data/homeworldCampaignActsV1.json.
import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const acts = qa.load("app/game/systems/homeworldCampaignActsV1.ts");
const world = qa.load("app/game/systems/homeworld.ts");
const saves = qa.load("app/game/save.ts");
const hunts = qa.load("app/game/systems/homeworldRegionHuntV1.ts");

const OWNER = "2026-12-06T08:00:00.000Z";
const AT = "2026-12-06T09:30:00.000Z";
const DATA = acts.HOMEWORLD_CAMPAIGN_ACTS_DATA_V1;
const ALL_STEPS = DATA.acts.flatMap((act) => act.steps);
const stepById = (id) => ALL_STEPS.find((step) => step.id === id);

/** A homeworld progress where every city scene of the campaign is done (synthetic, normalised). */
function cityDone() {
  const progress = world.defaultHomeworldProgress();
  progress.evidenceIds = ["suspect-trophy", "memory-register", "undercity-testimony"];
  progress.expeditions = { "ash-marches": { reportedAt: AT }, "glass-desert": { reportedAt: AT } };
  progress.audienceOutcome = "protected-witness";
  progress.inquiry = { ...progress.inquiry, convoyReviewed: true, archiveReviewed: true, approach: "protect-source", followupVerified: true, audienceFiled: true };
  return progress;
}
const huntResult = (regionId, outcome = "trophy-taken", dishonour = 0) => ({
  regionId, outcome, trophyId: outcome === "trophy-taken" ? `${regionId}-trophy` : null, dishonour,
});
/** Play the current step of `progress` successfully; returns the new progress. */
function playCurrent(progress) {
  const current = acts.homeworldCampaignStatusV1(progress).current;
  assert.ok(current, "no current step");
  const step = stepById(current.stepId);
  if (step.kind === "choice") {
    const result = acts.chooseHomeworldCampaignStepV1(progress, step.id, step.options[0].id, AT);
    assert.equal(result.ok, true, result.message);
    return { ...progress, campaignActsV1: result.ledger };
  }
  if (step.kind === "hunt") {
    const result = acts.recordHomeworldCampaignHuntV1(progress, step.id, huntResult(step.regionId), { seed: 7, at: AT });
    assert.equal(result.ok, true, result.message);
    return { ...progress, campaignActsV1: result.ledger };
  }
  assert.fail(`city step ${step.id} cannot be played by the campaign layer`);
}

test("the campaign data names the five recovered acts, in order, and every step is well formed", () => {
  // Assert
  assert.deepEqual(acts.validateHomeworldCampaignActsDataV1(), []);
  assert.deepEqual(DATA.acts.map((act) => act.id), world.HOMEWORLD_CAMPAIGN_ACTS.map((act) => act.id));
  assert.deepEqual(DATA.acts.map((act) => act.title), world.HOMEWORLD_CAMPAIGN_ACTS.map((act) => act.title));
  assert.equal(new Set(ALL_STEPS.map((step) => step.id)).size, ALL_STEPS.length);
  for (const step of ALL_STEPS.filter((item) => item.kind === "hunt")) {
    assert.ok(hunts.homeworldRegionHuntAvailableV1(step.regionId), step.id);
    assert.ok(Number.isInteger(step.maxDishonour) && step.maxDishonour >= 0, step.id);
  }
  const finalChoice = ALL_STEPS.at(-1);
  assert.equal(finalChoice.kind, "choice");
  assert.deepEqual(finalChoice.options.map((option) => option.id).sort(), ["affrontement", "capture", "exposition"]);
  assert.ok(!JSON.stringify(DATA).toLowerCase().includes("couronné"), "no automatic coronation");
  // Broken copies are refused.
  const broken = structuredClone(DATA);
  broken.acts[0].steps[2].regionId = "nowhere";
  broken.acts[1].steps[0].requires = { kind: "evidence", id: "invented" };
  broken.acts[2].steps[0].options = [];
  broken.acts[3].steps.push({ ...broken.acts[3].steps[0] });
  const errors = acts.validateHomeworldCampaignActsDataV1(broken);
  for (const pattern of [/region nowhere/, /evidence invented/, /needs options/, /duplicate step/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern}: ${JSON.stringify(errors)}`);
  }
});

test("a new homeworld starts on the first city step of Act I with every later act locked", () => {
  // Act
  const status = acts.homeworldCampaignStatusV1(world.defaultHomeworldProgress());
  // Assert
  assert.equal(status.current.actId, "impossible-trophy");
  assert.equal(status.current.stepId, ALL_STEPS[0].id);
  assert.equal(status.current.kind, "city");
  assert.deepEqual(status.acts.map((act) => act.status), ["current", "locked", "locked", "locked", "locked"]);
  assert.equal(status.complete, false);
  assert.equal(status.verdict, null);
});

test("city steps complete from the existing scenes; hunts and choices only from the campaign ledger", () => {
  // Arrange: the evidence and the Marches report exist, nothing else.
  const progress = world.defaultHomeworldProgress();
  progress.evidenceIds = ["suspect-trophy"];
  progress.expeditions = { ...progress.expeditions, "ash-marches": { reportedAt: AT } };
  // Act
  const status = acts.homeworldCampaignStatusV1(progress);
  // Assert: the Act I hunt is next, and it names its region.
  assert.equal(status.current.stepId, "act1-flanc-marque");
  assert.equal(status.current.kind, "hunt");
  assert.equal(status.current.regionId, "ash-marches");
  assert.equal(acts.homeworldCampaignHuntStepForRegionV1(progress, "ash-marches"), "act1-flanc-marque");
  assert.equal(acts.homeworldCampaignHuntStepForRegionV1(progress, "cold-crown"), null);
});

test("a hunt step completes only on a taken trophy within its dishonour limit, in its own region, while current", () => {
  // Arrange
  const progress = world.defaultHomeworldProgress();
  progress.evidenceIds = ["suspect-trophy"];
  progress.expeditions = { ...progress.expeditions, "ash-marches": { reportedAt: AT } };
  const step = "act1-flanc-marque";
  // Act / Assert: refusals keep the ledger untouched.
  for (const [result, pattern] of [
    [huntResult("ash-marches", "withdrawn"), /trophée/],
    [huntResult("ash-marches", "fallen"), /trophée/],
    [huntResult("ash-marches", "trophy-taken", 1), /déshonneur/],
    [huntResult("glass-desert"), /région/],
  ]) {
    const refused = acts.recordHomeworldCampaignHuntV1(progress, step, result, { seed: 7, at: AT });
    assert.equal(refused.ok, false);
    assert.match(refused.message, pattern);
    assert.equal(refused.ledger, undefined);
  }
  assert.equal(acts.recordHomeworldCampaignHuntV1(progress, "act2-rides", huntResult("luminous-marshes"), { seed: 7, at: AT }).ok, false, "not the current step");
  assert.equal(acts.recordHomeworldCampaignHuntV1(progress, step, huntResult("ash-marches"), { seed: -1, at: AT }).ok, false, "bad seed");
  // Act: success
  const done = acts.recordHomeworldCampaignHuntV1(progress, step, huntResult("ash-marches"), { seed: 7, at: AT });
  // Assert
  assert.equal(done.ok, true);
  assert.deepEqual(done.ledger, { version: 1, steps: { [step]: { at: AT, seed: 7, dishonour: 0 } } });
  assert.equal(acts.homeworldCampaignStatusV1({ ...progress, campaignActsV1: done.ledger }).current.stepId, "act1-registre");
});

test("a choice step accepts one of its own options once, while current", () => {
  // Arrange: Act I and II city scenes are done; Act III opens on the accusation.
  let progress = world.defaultHomeworldProgress();
  progress.evidenceIds = ["suspect-trophy", "memory-register", "undercity-testimony"];
  progress.expeditions = { "ash-marches": { reportedAt: AT }, "glass-desert": { reportedAt: AT } };
  progress.audienceOutcome = "protected-witness";
  for (let index = 0; index < 3; index += 1) progress = playCurrent(progress);
  const status = acts.homeworldCampaignStatusV1(progress);
  assert.equal(status.current.stepId, "act3-accusation");
  // Act / Assert
  assert.equal(acts.chooseHomeworldCampaignStepV1(progress, "act3-accusation", "inconnue", AT).ok, false);
  assert.equal(acts.chooseHomeworldCampaignStepV1(progress, "act4-alliance", "forge-circle", AT).ok, false, "not current");
  const chosen = acts.chooseHomeworldCampaignStepV1(progress, "act3-accusation", "galeries", AT);
  assert.equal(chosen.ok, true);
  assert.match(chosen.message, /bannis/);
  const after = { ...progress, campaignActsV1: chosen.ledger };
  assert.equal(acts.chooseHomeworldCampaignStepV1(after, "act3-accusation", "cour", AT).ok, false, "a decision is not rewritten");
  assert.equal(acts.homeworldCampaignStatusV1(after).choices["act3-accusation"], "galeries");
});

test("the whole campaign can be played to its verdict, which crowns nobody", () => {
  // Arrange
  let progress = cityDone();
  // Act
  for (let guard = 0; guard < 40 && acts.homeworldCampaignStatusV1(progress).current; guard += 1) progress = playCurrent(progress);
  const status = acts.homeworldCampaignStatusV1(progress);
  // Assert
  assert.equal(status.complete, true);
  assert.equal(status.current, null);
  assert.equal(status.verdict, "affrontement");
  assert.deepEqual(status.acts.map((act) => act.status), ["done", "done", "done", "done", "done"]);
  assert.deepEqual(status.rewards.map((reward) => reward.id), DATA.acts.map((act) => act.reward.id));
  assert.ok(status.rewards.every((reward) => !/couronn/i.test(reward.description) || /aucune couronne/i.test(reward.description)));
});

test("the ledger normaliser drops absent, garbage and inconsistent data and keeps valid entries", () => {
  const ok = { version: 1, steps: { "act1-flanc-marque": { at: AT, seed: 7, dishonour: 0 }, "act3-accusation": { at: AT, choice: "cour" } } };
  // Absent or garbage → undefined (field omitted).
  for (const value of [undefined, null, "acte", 4, [], {}, { version: 2, steps: {} }, { version: 1 }, { version: 1, steps: [] }, { version: 1, steps: {} }]) {
    assert.equal(acts.normalizeHomeworldCampaignActsV1(value), undefined, JSON.stringify(value));
  }
  assert.deepEqual(acts.normalizeHomeworldCampaignActsV1(ok), ok);
  const messy = { version: 1, steps: {
    ...ok.steps,
    "act1-releve-quais": { at: AT }, // city steps are never stored
    "inconnu": { at: AT, choice: "cour" },
    "act2-rides": { at: AT, seed: 7, dishonour: 2 }, // over its limit (1)
    "act2-enclos-detournes": { at: "hier", seed: 7, dishonour: 0 },
    "act4-alliance": { at: AT, choice: "invente" },
    "act4-quartier": { at: AT, choice: "port", seed: 3 },
    "act5-preuves": { at: AT, seed: 2 ** 32, dishonour: 0 },
  } };
  assert.deepEqual(acts.normalizeHomeworldCampaignActsV1(messy), ok);
});

test("old saves load unchanged; a valid ledger round-trips through export/import; garbage is dropped", () => {
  // Arrange
  const old = saves.defaultSave(OWNER);
  const ledger = { version: 1, steps: { "act1-flanc-marque": { at: AT, seed: 7, dishonour: 0 } } };
  const withLedger = saves.defaultSave(OWNER);
  withLedger.homeworld = { ...withLedger.homeworld, campaignActsV1: ledger };
  const garbage = saves.defaultSave(OWNER);
  garbage.homeworld = { ...garbage.homeworld, campaignActsV1: { version: 1, steps: { "act1-flanc-marque": "oui" } } };
  // Act
  const roundTrip = (save) => { const parsed = saves.parseSaveImport(saves.exportSave(save)); assert.ok(parsed.save, parsed.failure); return parsed.save; };
  // Assert
  assert.equal("campaignActsV1" in old.homeworld, false);
  assert.equal("campaignActsV1" in roundTrip(old).homeworld, false);
  assert.deepEqual(roundTrip(withLedger).homeworld.campaignActsV1, ledger);
  assert.equal("campaignActsV1" in world.normalizeHomeworldProgress({ ...world.defaultHomeworldProgress(), campaignActsV1: garbage.homeworld.campaignActsV1 }), false);
  assert.deepEqual(world.normalizeHomeworldProgress({ ...world.defaultHomeworldProgress(), campaignActsV1: ledger }).campaignActsV1, ledger);
});

test("a campaign hunt step rewrites the hunt's briefing and Alpha title, never its terrain", () => {
  // Arrange
  const plain = hunts.createHomeworldRegionHuntV1({ regionId: "ash-marches", seed: 7 });
  // Act
  const campaign = hunts.createHomeworldRegionHuntV1({ regionId: "ash-marches", seed: 7, campaignStepId: "act1-flanc-marque" });
  const wrongRegion = hunts.createHomeworldRegionHuntV1({ regionId: "cold-crown", seed: 7, campaignStepId: "act1-flanc-marque" });
  // Assert
  assert.deepEqual(campaign.errors, []);
  assert.deepEqual(campaign.level.world, plain.level.world);
  assert.equal(campaign.briefing.campaign.stepId, "act1-flanc-marque");
  assert.equal(campaign.briefing.campaign.actTitle, "Le Trophée impossible");
  assert.equal(campaign.briefing.campaign.maxDishonour, 0);
  assert.equal(campaign.mission.boss.title, "Brouteur au flanc marqué");
  assert.ok(campaign.briefing.text.startsWith("Acte I"));
  assert.equal(plain.briefing.campaign, null);
  assert.equal(wrongRegion.briefing.campaign, null, "a step only applies to its own region");
  assert.notEqual(campaign, plain);
});

test("the act panel shows the current act, its next step and the final choice", () => {
  // Arrange
  let progress = cityDone();
  for (let guard = 0; guard < 40; guard += 1) {
    const current = acts.homeworldCampaignStatusV1(progress).current;
    if (current?.stepId === "act5-verdict") break;
    progress = playCurrent(progress);
  }
  // Act
  const first = qa.render("app/game/HomeworldCampaignActsPanelV1.tsx", { progress: world.defaultHomeworldProgress(), onCommit: () => true });
  const last = qa.render("app/game/HomeworldCampaignActsPanelV1.tsx", { progress, onCommit: () => true });
  // Assert
  assert.match(first, /data-homeworld-campaign-acts-v1="impossible-trophy"/);
  assert.match(first, /Relever la marque du trophée suspect/);
  assert.match(last, /data-homeworld-campaign-step="act5-verdict"/);
  for (const label of ["L’affronter en duel rituel", "Le capturer pour la Cour", "Exposer les preuves en place publique"]) assert.ok(last.includes(label), label);
});

test("the riding licence is granted by completing Act I and by nothing else", () => {
  // Arrange
  const fresh = world.defaultHomeworldProgress();
  let progress = world.defaultHomeworldProgress();
  progress.evidenceIds = ["suspect-trophy"];
  progress.expeditions = { ...progress.expeditions, "ash-marches": { reportedAt: AT } };
  progress = playCurrent(progress); // Act I hunt
  const beforeRegister = progress;
  // Act
  const done = { ...progress, evidenceIds: ["suspect-trophy", "memory-register"] };
  // Assert
  assert.equal(acts.homeworldCampaignHasRidingLicenceV1(fresh), false);
  assert.equal(acts.homeworldCampaignHasRidingLicenceV1(beforeRegister), false, "Act I is not over before the register");
  assert.equal(acts.homeworldCampaignHasRidingLicenceV1(done), true);
  for (const value of [null, undefined, "save", 3]) assert.equal(acts.homeworldCampaignHasRidingLicenceV1(value), false);
  assert.equal(DATA.acts[0].reward.id, acts.HOMEWORLD_CAMPAIGN_RIDING_LICENCE_V1);
});
