import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// One realm holds the production Canvas serializer, campaign transaction and
// importer. Controlled setup isolates settlement; browser QA plays the end.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const canvas = await readFile(canvasUrl, "utf8");
const built = await build({ stdin: { contents: canvas.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, resultFor, persistencePayloadFor, beginBoardingDecisionV13,
  boardingDecisionReportV13, beginBoardingReturnV13, stepBoardingNativeReturnV13,
  hurtPlayer, damageEnemy, finishTrophyExtraction, addHonor, defenselessKillViolationV1, HUNT_HONOR_CODE };
export * from "./systems/shipBoardingCampaignSettlementV15";
export { retryBoardingNativeCheckpointV13, deserializeActiveHuntCheckpoint, restoreCheckpoint };
export const setCheckpointWriter = (state, writer) => boardingNativePersistenceV13.set(state, writer);
export * from "./systems/shipBoardingCargoLogV19";
export { inspectShipBoardingJournalV2 } from "./systems/shipBoardingJournalV2";
export { settleBoardingBiomaskV3 } from "./systems/biomaskBoardingV3";
export * from "./systems/shipBoardingCampaignCheckpointV14";
export * from "./systems/shipBoardingNativeResumeV13";
export * from "./systems/shipBoardingResumeV4";
export * from "./systems/shipBoardingV1";
export { createIntegratedShipBoardingV14 } from "./systems/shipBoardingLayoutV14";
export * from "./systems/shipBoardingCrewV6";
export * from "./systems/shipBoardingCaptivesV10";
export * from "./systems/shipBoardingResolutionV2";
export * from "./systems/shipBoardingCrewEligibilityV6";
export { boardingNativeCarriedPoseV13 } from "./systems/shipBoardingNativeSessionV13";
export * from "./systems/spaceTravelBoardingV1";
export * from "./systems/spaceRoutesV159";
export * from "./systems/companionResidence";
export { loadSaveWithStatus, writeSaveWithStatus, parseSaveImport, reconcileSaveWrite } from "./save";
export * from "../../scripts/fixtures/ship-boarding-campaign-v15";
export const json = text => JSON.parse(text);
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const mod = { exports: {} };
// Acquisition clones JSON-only campaign records. Keep that setup clone inside
// this VM realm so strict plain-object archive checks see native prototypes.
runInNewContext("globalThis.structuredClone = value => JSON.parse(JSON.stringify(value));\n" + built.outputFiles[0].text,
  { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  TextEncoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = value => r.json(JSON.stringify(value));
const owner = "2026-12-08T10:00:00.024Z";
const key = "boarding-campaign-v15-test";
const baseline = r.createBoardingCampaignV15();
const contactFor = save => r.pendingSpaceTravelContactV1(save.spaceRoutesV159, r.spacePersonalShipV159(save));
const resolutionFor = (contact, result) => ({ kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result });
function prepare(save, result = r.createBoardingResultFixtureV15(save), contact = contactFor(save)) {
  return r.prepareSpaceTravelContactSettlementV15(save, plain(resolutionFor(contact, result)), contact);
}
function storage() {
  const entries = new Map();
  let blocked = false;
  return { entries, block(value) { blocked = value; }, get length() { return entries.size; },
    key: index => [...entries.keys()][index] ?? null, getItem: name => entries.get(name) ?? null,
    setItem(name, value) { if (blocked) throw new Error("Unavailable storage"); entries.set(name, String(value)); },
    removeItem: name => entries.delete(name) };
}
function nativeFixture(withCrew = true, historicalLayout = false) {
  const save = plain(withCrew ? baseline : r.createBoardingCampaignV15(owner, false));
  const contact = contactFor(save);
  const authored = r.createIntegratedShipBoardingV14({ direction: contact.direction, shipClassId: contact.shipClassId,
    seed: contact.seed, enemyName: contact.shipName, approach: "stealth" }, undefined, historicalLayout);
  assert.equal(!!authored.interior, !historicalLayout, "the fixture uses the requested native interior");
  const configuration = plain({ loadout: save.loadout, inventory: save.inventory, appearance: save.appearance,
    difficulty: save.settings.difficultyId });
  const state = r.makeGameState(authored.mission, configuration.loadout, configuration.inventory, configuration.difficulty,
    configuration.appearance, false, false, authored.encounterRun, undefined,
    withCrew ? plain({ version: 1, method: "ship", team: "triad", memberIds: ["karhek", "saketh"] }) : undefined,
    withCrew ? `boarding-v6:${contact.tripId}:${contact.contactId}` : undefined, undefined,
    authored.level, undefined, authored.captivesV10);
  state.nativeBoardingV13 = true;
  const f = { save, contact, authored, configuration, state, base: null };
  checkpoint(f);
  return f;
}
function checkpoint(f) {
  const payload = r.persistencePayloadFor(f.state);
  assert.ok(payload, "a living real native snapshot exists");
  const saved = r.prepareShipBoardingNativeCheckpointV14(f.save, f.contact, "stealth", f.configuration, f.base, payload);
  assert.ok(saved, "actual owner accepts this checkpoint");
  f.save = plain({ ...f.save, spaceBoardingResumeV4: saved });
  return saved;
}
function decision(f, successful = false) {
  f.state.elapsed += 20;
  if (successful) {
    f.state.boss.active = true;
    r.damageEnemy(f.state, f.authored.mission, f.state.boss, f.state.boss.health + 10, "melee");
    f.state.player.x = f.state.boss.x;
    f.state.player.y = f.state.world.floorY - f.state.player.height;
    f.state.player.grounded = true;
    f.state.trophyExtracting = true;
    f.state.trophyRitual = plain({ status: "complete", sequence: [], progress: 1 });
    r.finishTrophyExtraction(f.state, f.authored.mission);
  }
  assert.equal(r.beginBoardingDecisionV13(f.state, successful ? "success" : "abandoned"), true);
  f.report = r.boardingDecisionReportV13(f.state, f.authored.mission, f.configuration.difficulty);
  f.base = r.shipBoardingOutcomeV1(f.report, "attack");
  checkpoint(f);
  return f;
}
function returning(f, successful = false, cargoDecision) {
  decision(f, successful);
  const initial = r.prepareBoardingReturnV2(f.authored.briefing.decks, f.contact.seed, "stealth",
    f.base.hostileAlertsV2 ?? 0, f.base.exitVitalsV2, f.base.survivingHostilesV3 ?? [], f.base.exitPositionV3,
    100, f.report.boardingWorldHazardsV5, f.state.elapsed, f.base.boardingCrewWitnessV6,
    f.report.boardingWorldGeometryV7, f.base.boardingCaptivesWitnessV10);
  if (cargoDecision) {
    initial.cargoLogV19 = r.prepareBoardingCargoLogV19(f.authored);
    assert.ok(initial.cargoLogV19);
  }
  assert.equal(r.beginBoardingReturnV13(f.state, plain({ id: 1,
    decision: cargoDecision ?? (successful ? "leave" : "withdraw"), initial })), true);
  checkpoint(f);
  return f;
}
function seal(f, abandon = false) {
  // Controlled pose for this transaction test. The actual native passenger
  // command and hatch timer create the sealed running checkpoint; browser QA
  // verifies the rendered input and the subsequent safe separation.
  f.state.elapsed += 30;
  const floor = f.state.world.floorY, origin = f.state.insertion.origin.x;
  Object.assign(f.state.player, { x: origin - f.state.player.width / 2,
    y: floor - f.state.player.height, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  for (const [index, member] of f.state.insertion.companions.entries())
    Object.assign(member, { x: origin + 40 + index * 35 - member.width / 2,
      y: floor - member.height, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  for (const captive of f.state.boardingCaptivesV10 ?? [])
    Object.assign(captive, { x: origin + 90 - captive.width / 2, y: floor - captive.height,
      status: "freed", velocityX: 0, velocityY: 0, grounded: true });
  for (let frame = 0; frame < 60 && !f.state.boardingReturnV13.escape.hatchSealed; frame++) {
    f.state.elapsed += .1;
    r.stepBoardingNativeReturnV13(f.state, f.authored.mission, f.configuration.difficulty,
      plain({ interact: true, ...(abandon && frame === 0 ? { leaveCrew: true, leaveCaptives: true } : {}) }),
      .1, () => assert.fail("sealing alone does not finish ship separation"));
  }
  assert.equal(f.state.boardingReturnV13.escape.hatchSealed, true);
  assert.equal(f.state.boardingReturnV13.escape.status, "running");
  checkpoint(f);
  return f;
}
function loss(f) {
  f.state.elapsed += 1;
  r.hurtPlayer(f.state, f.state.player.health + 100, f.authored.mission);
  assert.equal(f.state.secondWindUsed, true, "real Second Wind is spent before final death");
  f.state.player.invulnerability = 0;
  r.hurtPlayer(f.state, f.state.player.health + 100, f.authored.mission);
  assert.equal(f.state.phase, "dead");
  const base = r.shipBoardingOutcomeV1(r.resultFor(f.state, f.authored.mission, f.configuration.difficulty, "failed"), "attack");
  return { ...base, approach: "stealth",
    ...(base.boardingCrewWitnessV6 ? { boardingCrewOutcomeV6: r.boardingCrewOutcomeV6(base.boardingCrewWitnessV6, undefined, false) } : {}),
    ...(base.boardingCaptivesWitnessV10 ? { boardingCaptivesOutcomeV10: {
      rescued: [], missing: base.boardingCaptivesWitnessV10.actors.filter(actor => actor.status !== "dead").map(actor => actor.id),
      dead: base.boardingCaptivesWitnessV10.actors.filter(actor => actor.status === "dead").map(actor => actor.id),
    } } : {}) };
}

test("V15 campaign setup requires actual ship ownership, paid installed berths and ready recruits", () => {
  const ship = r.spacePersonalShipV159(baseline);
  assert.equal(ship.owned, true);
  assert.deepEqual([...r.eligibleShipBoardingCrewV6(baseline, ship.shipId)], ["karhek", "saketh"]);
  assert.equal(baseline.profile.clanMarks, 60, "the two authored 20-mark refits were paid");
  assert.equal(baseline.companionResidence.revision, 6);
  assert.equal(contactFor(baseline).seed, 2393234835);
});

test("V15 prepares one route, payment, journal, crew and archive update without mutating its campaign", () => {
  const save = plain(baseline), before = JSON.stringify(save), target = storage();
  const prepared = prepare(save);
  assert.equal(prepared.accepted, true, prepared.message);
  assert.equal(JSON.stringify(save), before);
  assert.equal(prepared.clanMarksDelta, 60);
  assert.equal(prepared.patch.spaceRoutesV159.trip.legsDone, 2);
  assert.equal(prepared.patch.profile.clanMarks, 120);
  assert.equal(prepared.patch.spaceBoardingResumeV4, null);
  assert.deepEqual([...prepared.patch.expeditionRoster.members.map(member => member.availability)], ["recovering", "ready"]);
  const entry = prepared.patch.spaceBoardingJournalV2.entries[0];
  assert.deepEqual([entry.crewExtractedV6, entry.crewMissingV6, entry.captivesRescuedV10,
    entry.captivesMissingV10, entry.captivesDeadV10], [2, 0, 1, 0, 0]);
  assert.equal(r.writeSaveWithStatus(save, target, key).persisted, true);
  const written = r.writeSaveWithStatus(plain({ ...save, ...prepared.patch }), target, key);
  assert.equal(written.persisted, true, written.failure);
  const loaded = r.loadSaveWithStatus(target, key);
  assert.equal(loaded.loaded, true, loaded.failure);
  for (const field of Object.keys(prepared.patch)) assert.deepEqual(loaded.save[field], written.save[field], field);
  for (const field of ["inventory", "missionProgress", "statistics", "companionResidence"])
    assert.deepEqual(loaded.save[field], save[field], "settlement does not fabricate " + field);
  assert.equal(contactFor(loaded.save), null);
  assert.equal(r.parseSaveImport(JSON.stringify(written.save)).failure, null);
});

test("V15 a failed durable write preserves every old field; retry commits all fields once", () => {
  const save = plain(baseline), contact = contactFor(save), result = r.createBoardingResultFixtureV15(save), target = storage();
  assert.equal(r.writeSaveWithStatus(save, target, key).persisted, true);
  const before = target.getItem(key), prepared = prepare(save, result, contact);
  assert.equal(prepared.accepted, true);
  target.block(true);
  const failed = r.writeSaveWithStatus(plain({ ...save, ...prepared.patch }), target, key);
  assert.equal(failed.persisted, false);
  assert.equal(failed.failure, "write-failed");
  assert.equal(target.getItem(key), before);
  target.block(false);
  assert.equal(r.reconcileSaveWrite(failed, owner, target, key).status, "retry");
  const retried = prepare(save, result, contact);
  assert.deepEqual(retried.patch, prepared.patch);
  const written = r.writeSaveWithStatus(plain({ ...save, ...retried.patch }), target, key);
  assert.equal(written.persisted, true, written.failure);
  const stable = target.getItem(key), loaded = r.loadSaveWithStatus(target, key).save;
  const duplicate = prepare(loaded, result, contact);
  assert.equal(duplicate.accepted, false);
  assert.equal(duplicate.patch, null);
  assert.equal(target.getItem(key), stable);
  assert.equal(loaded.spaceBoardingJournalV2.entries.length, 1);
  assert.equal(loaded.expeditionRoster.settledRunIds.length, 1);
});

test("V15 binds every launch identity field and refuses a foreign or unreadable active archive", () => {
  const f = nativeFixture(), result = loss(f), before = JSON.stringify(f.save);
  const changes = { tripId: "voyage-v159-99", contactId: "other-contact", routeId: "route-oseris-cinder",
    atLeg: 2, seed: f.contact.seed + 1, shipClassId: "human-frigate", direction: "defence", stance: "hostile" };
  for (const [field, value] of Object.entries(changes)) {
    assert.equal(prepare(f.save, result, { ...f.contact, [field]: value }).accepted, false, field);
  }
  for (const mutate of [archive => { archive.ownerCreatedAt = "foreign"; }, archive => { archive.seed++; },
    archive => { archive.nativeV14.snapshot.checksum = "wrong"; }, archive => { archive.version = 4; }]) {
    const invalid = plain(f.save);
    mutate(invalid.spaceBoardingResumeV4);
    const refused = prepare(invalid, result, f.contact);
    assert.equal(refused.accepted, false);
    assert.equal(refused.patch, null);
  }
  assert.equal(JSON.stringify(f.save), before);
});

test("V15 refuses settled or foreign journals and inconsistent existing crew receipts before payment", () => {
  const save = plain(baseline), result = r.createBoardingResultFixtureV15(save), contact = contactFor(save);
  const prepared = prepare(save, result, contact);
  for (const mutate of [candidate => { candidate.spaceBoardingJournalV2 = prepared.patch.spaceBoardingJournalV2; },
    candidate => { candidate.spaceBoardingJournalV2 = { version: 1, ownerCreatedAt: "foreign", entries: [] }; },
    candidate => { candidate.expeditionRoster.settledRunIds.push(result.boardingCrewOutcomeV6.runId); }]) {
    const candidate = plain(save); mutate(candidate);
    const before = JSON.stringify(candidate), denied = prepare(candidate, result, contact);
    assert.equal(denied.accepted, false);
    assert.equal(denied.patch, null);
    assert.equal(JSON.stringify(candidate), before);
  }
});

test("V15 rechecks actual installation, assignment, availability and relation at settlement", () => {
  const result = r.createBoardingResultFixtureV15(baseline), contact = contactFor(baseline);
  for (const mutate of [save => { save.companionResidence.members[0].installation = null; },
    save => { save.companionResidence.members[0].relation = "suspended"; },
    save => { save.expeditionRoster.members[0].assignedShipId = null; },
    save => { save.expeditionRoster.members[0].availability = "recovering"; },
    save => { save.expeditionRoster.members[0].availability = "missing"; },
    save => { save.companionResidence = null; }]) {
    const candidate = plain(baseline); mutate(candidate);
    const before = JSON.stringify(candidate), denied = prepare(candidate, result, contact);
    assert.equal(denied.accepted, false);
    assert.equal(denied.patch, null);
    assert.equal(JSON.stringify(candidate), before);
  }
});

test("V15 actual native final death commits crew loss and captive fate, never a living checkpoint", () => {
  const f = nativeFixture();
  f.state.insertion.companions[0].health -= 23;
  f.state.boardingCaptivesV10[0].health -= 11;
  const terminal = loss(f), target = storage();
  assert.equal(r.persistencePayloadFor(f.state), null);
  const prepared = prepare(f.save, terminal, f.contact);
  assert.equal(prepared.accepted, true, prepared.message);
  assert.ok(prepared.clanMarksDelta < 0);
  assert.deepEqual([...prepared.patch.expeditionRoster.members.map(member => member.availability)], ["missing", "missing"]);
  assert.equal(prepared.patch.spaceBoardingJournalV2.entries[0].captivesMissingV10, 1);
  assert.equal(prepared.patch.spaceBoardingResumeV4, null);
  assert.equal(r.writeSaveWithStatus(plain(f.save), target, key).persisted, true);
  const preserved = target.getItem(key);
  const withoutMask = r.writeSaveWithStatus(plain({ ...f.save, ...prepared.patch }), target, key);
  assert.equal(withoutMask.persisted, false, "the native archive cannot disappear before its physical mask is settled");
  assert.equal(withoutMask.failure, "save-conflict");
  assert.equal(target.getItem(key), preserved);
  const biomask = r.settleBoardingBiomaskV3(f.save, f.contact, terminal,
    r.resultFor(f.state, f.authored.mission, f.configuration.difficulty, "failed"));
  assert.equal(biomask.ok, true, biomask.message);
  const written = r.writeSaveWithStatus(plain({ ...f.save, ...prepared.patch, ...biomask.patch }), target, key);
  assert.equal(written.persisted, true, written.failure);
  const loaded = r.loadSaveWithStatus(target, key);
  assert.equal(loaded.loaded, true, loaded.failure);
  assert.equal(contactFor(loaded.save), null);
  assert.equal(loaded.save.spaceBoardingResumeV4, null);
  assert.equal(loaded.save.biomaskCampaignV2.pieces[0].condition, f.state.player.biomaskV1.condition);
  assert.equal(loaded.save.biomaskCampaignV2.lastReturn.report.outcome, "failed");
  assert.equal(prepare(loaded.save, terminal, f.contact).accepted, false);
});

test("V15 native participants cannot be omitted, swapped, duplicated or invented in the terminal report", () => {
  const f = nativeFixture(), terminal = loss(f);
  for (const mutate of [result => { delete result.boardingCrewWitnessV6; delete result.boardingCrewOutcomeV6; },
    result => { delete result.boardingCaptivesWitnessV10; delete result.boardingCaptivesOutcomeV10; },
    result => { result.boardingCrewWitnessV6.runId = "boarding-v6:voyage-v159-99:foreign"; result.boardingCrewOutcomeV6.runId = result.boardingCrewWitnessV6.runId; },
    result => { result.boardingCrewWitnessV6.members.reverse(); result.boardingCrewWitnessV6.plan.memberIds.reverse(); result.boardingCrewOutcomeV6.members.reverse(); },
    result => { result.boardingCaptivesWitnessV10.actors[0].id = "invented-prisoner"; },
    result => { result.boardingCaptivesOutcomeV10.missing.push(result.boardingCaptivesOutcomeV10.missing[0]); },
    result => { result.approach = "assault"; }]) {
    const changed = plain(terminal); mutate(changed);
    assert.equal(prepare(f.save, changed, f.contact).accepted, false);
  }
  const solo = nativeFixture(false), soloTerminal = loss(solo);
  soloTerminal.boardingCrewWitnessV6 = terminal.boardingCrewWitnessV6;
  soloTerminal.boardingCrewOutcomeV6 = terminal.boardingCrewOutcomeV6;
  assert.equal(prepare(solo.save, soloTerminal, solo.contact).accepted, false);
});

test("V15 malformed captive bodies and receipts are refused without throwing or producing a patch", () => {
  const result = r.createBoardingResultFixtureV15(baseline), contact = contactFor(baseline);
  for (const mutate of [value => { value.boardingCaptivesWitnessV10.actors[0].status = "dead"; },
    value => { value.boardingCaptivesWitnessV10.actors[0].x = -1; },
    value => { value.boardingCaptivesWitnessV10.actors[0].velocityX = Infinity; },
    value => { value.boardingCaptivesWitnessV10.actors = [null]; },
    value => { value.boardingCrewOutcomeV6.members = [null, null]; },
    value => { value.boardingCaptivesOutcomeV10.rescued = ["invented"]; }]) {
    const resolution = plain(resolutionFor(contact, result)); mutate(resolution.result);
    const denied = r.prepareSpaceTravelContactSettlementV15(baseline, resolution, contact);
    assert.equal(denied.accepted, false);
    assert.equal(denied.patch, null);
  }
});

test("V15 direct outbound victory, passing an engaged hull and premature decision results stay blocked", () => {
  const f = nativeFixture(), result = r.createBoardingResultFixtureV15(f.save);
  assert.equal(prepare(f.save, result, f.contact).accepted, false);
  assert.equal(r.prepareSpaceTravelContactSettlementV15(f.save, plain({ kind: "pass",
    contactId: f.contact.contactId, tripId: f.contact.tripId }), f.contact).accepted, false);
  decision(f, true);
  assert.equal(f.save.spaceBoardingResumeV4.nativeV14.phase, "decision");
  assert.equal(prepare(f.save, result, f.contact).accepted, false);
});

test("V15 a real native return lease accepts later injuries and safe receipts while binding its disposition", () => {
  const f = returning(nativeFixture(), true), result = r.createBoardingResultFixtureV15(f.save);
  result.dishonour = f.base.dishonour;
  assert.equal(f.save.spaceBoardingResumeV4.nativeV14.phase, "return");
  assert.equal(prepare(f.save, result, f.contact).accepted, false, "preflight does not certify a sealed hatch");
  seal(f);
  const prepared = prepare(f.save, result, f.contact);
  assert.equal(prepared.accepted, true, prepared.message);
  assert.equal(prepared.patch.expeditionRoster.members[0].availability, "recovering");
  for (const changes of [{ outcome: "captured", shipFate: "prize" }, { outcome: "withdrawn", shipFate: "undetermined" },
    { returnedToAirlock: false }]) assert.equal(prepare(f.save, { ...result, ...changes }, f.contact).accepted, false);
  const withdrawal = seal(returning(nativeFixture()));
  assert.equal(prepare(withdrawal.save, r.createBoardingResultFixtureV15(withdrawal.save, "withdrawn"), withdrawal.contact).accepted, true);
  assert.equal(prepare(withdrawal.save, r.createBoardingResultFixtureV15(withdrawal.save, "extracted"), withdrawal.contact).accepted, false);
});

test("V15 recorded captive death and abandoned crew remain irreversible terminal facts", () => {
  const f = nativeFixture();
  f.state.boardingCaptivesV10[0].health = 0;
  f.state.boardingCaptivesV10[0].status = "dead";
  checkpoint(f);
  const terminal = loss(f), accepted = prepare(f.save, terminal, f.contact);
  assert.equal(accepted.accepted, true, accepted.message);
  assert.equal(accepted.patch.spaceBoardingJournalV2.entries[0].captivesDeadV10, 1);
  const revived = plain(terminal);
  revived.boardingCaptivesWitnessV10.actors[0].health = 20;
  revived.boardingCaptivesWitnessV10.actors[0].status = "freed";
  revived.boardingCaptivesOutcomeV10 = { rescued: [], missing: [revived.boardingCaptivesWitnessV10.actors[0].id], dead: [] };
  assert.equal(prepare(f.save, revived, f.contact).accepted, false);
  const abandoned = seal(returning(nativeFixture(), true), true);
  const safeLie = r.createBoardingResultFixtureV15(abandoned.save);
  for (const member of safeLie.boardingCrewWitnessV6.members) member.status = "left-behind";
  assert.equal(r.validBoardingCrewOutcomeV6(safeLie.boardingCrewWitnessV6, safeLie.boardingCrewOutcomeV6, true), true,
    "old receipt validation alone does not bind the committed abandon command");
  assert.equal(prepare(abandoned.save, safeLie, abandoned.contact).accepted, false);
});

test("V15 terminal carried bodies keep native dodge speed without discarding identity or finite bounds", () => {
  const f = nativeFixture(), terminal = loss(f), captive = terminal.boardingCaptivesWitnessV10.actors[0];
  const pose = r.boardingNativeCarriedPoseV13(captive, { x: 200, y: f.state.world.floorY - 112,
    width: 52, height: 112, velocityX: 620, velocityY: 0, grounded: true }, f.state.world);
  Object.assign(captive, pose, { health: 0, status: "downed" });
  // Captives have no climbing field, unlike the hunter whose pose carries them.
  delete captive.climbing;
  assert.equal(captive.velocityX, 620);
  assert.equal(prepare(f.save, terminal, f.contact).accepted, true);
  captive.velocityX = 2001;
  assert.equal(prepare(f.save, terminal, f.contact).accepted, false);
});

test("V15 a terminal result cannot erase dishonour already committed during combat", () => {
  const f = nativeFixture();
  r.hurtPlayer(f.state, f.state.player.health + 10, f.authored.mission);
  assert.equal(f.state.secondWindUsed, true);
  const emergencyCare = f.state.honorEvents.find(event => event.id === "second-wind");
  assert.equal(emergencyCare.kind, "objective", "emergency medical care is not a code violation");
  assert.equal(emergencyCare.value, 0);
  // This settlement fixture supplies a prior infraction, not a played kill.
  // Use the real code rule and native honour recorder to persist its event;
  // necessary medical care itself remains honour-neutral.
  const violation = r.defenselessKillViolationV1("v15-recorded-defenseless-prey", r.HUNT_HONOR_CODE);
  r.addHonor(f.state, violation.id, violation.label, violation.value, violation.kind);
  assert.ok(f.state.honorEvents.some(event => event.kind === "violation"));
  checkpoint(f);
  f.state.player.invulnerability = 0;
  const terminal = loss(f);
  assert.ok(terminal.dishonour > 0);
  assert.equal(prepare(f.save, terminal, f.contact).accepted, true);
  assert.equal(prepare(f.save, { ...terminal, dishonour: 0 }, f.contact).accepted, false);
});

test("V15 keeps legacy solo contacts and V2 return archives compatible without creating a roster", () => {
  const solo = r.createBoardingCampaignV15(owner, false), contact = contactFor(solo);
  const result = r.createBoardingResultFixtureV15(solo);
  const prepared = prepare(solo, result, contact);
  assert.equal(prepared.accepted, true, prepared.message);
  assert.equal(Object.hasOwn(prepared.patch, "expeditionRoster"), false);
  const passed = r.prepareSpaceTravelContactSettlementV15(solo, plain({ kind: "pass",
    contactId: contact.contactId, tripId: contact.tripId }), contact);
  assert.equal(passed.accepted, true, passed.message);
  assert.deepEqual(Object.keys(passed.patch), ["spaceRoutesV159"]);
  const f = returning(nativeFixture(true, true), true);
  const legacy = r.captureShipBoardingNativeResumeV13(owner, f.contact, "stealth", f.base, r.persistencePayloadFor(f.state));
  assert.ok(legacy);
  assert.equal(legacy.version, 2);
  const historical = { ...f.save, spaceBoardingResumeV4: legacy };
  assert.equal(prepare(historical, r.createBoardingResultFixtureV15(historical), f.contact).accepted, true);
});

// SYS19 controls poses only. Holds, the shared carry slot, committed copies,
// loss and separation are all run by the native return and campaign owner.
function cargoTick(f, input = {}) {
  f.state.elapsed += .1;
  r.stepBoardingNativeReturnV13(f.state, f.authored.mission, f.configuration.difficulty, plain(input), .1,
    report => { f.finalReport = report; });
}
function cargoPose(f, x) {
  const { player, world } = f.state;
  f.state.elapsed += 20;
  Object.assign(player, { x: x - player.width / 2, y: world.floorY - player.height,
    velocityX: 0, velocityY: 0, climbing: false, grounded: true });
}
const cargoAt = f => f.state.world.width - f.state.boardingReturnV13.escape.cargoLogV19.at;
function cargoDepart(f, takePassenger) {
  cargoPose(f, f.state.insertion.origin.x);
  if (!takePassenger) cargoTick(f, { leaveCaptives: true });
  for (let frame = 0; frame < 40 && !f.state.boardingReturnV13.escape.hatchSealed; frame++)
    cargoTick(f, { interact: true });
  const sealed = f.state.boardingReturnV13.escape;
  assert.equal(sealed.hatchSealed, true);
  assert.equal(sealed.status, "running");
  assert.equal(f.finalReport, undefined, "the hatch alone cannot issue a receipt");
  checkpoint(f);
  assert.throws(() => r.resolveBoardingWithdrawalV3(f.base, "stealth", sealed));
  for (let frame = 0; frame < 100 && !f.finalReport; frame++) cargoTick(f, { forward: true });
  assert.ok(f.finalReport);
  const { escape, decision } = f.state.boardingReturnV13;
  assert.equal(escape.status, "docked");
  const final = r.shipBoardingOutcomeV1(f.finalReport, "attack");
  return decision === "withdraw" ? r.resolveBoardingWithdrawalV3(final, "stealth", escape)
    : r.resolveBoardingDepartureV2(final, decision, "stealth", escape);
}

test("SYS19 cargo copy requires the original deck, free hands, a stationary hold and a durable checkpoint", () => {
  const f = returning(nativeFixture(false), false, "withdraw");
  assert.equal(r.prepareBoardingCargoLogV19({ ...f.authored, captivesV10: [] }), undefined);
  for (const change of [{ direction: "defence" }, { classFallback: true }, { shipClassId: "unknown" }, { decks: [] }])
    assert.equal(r.prepareBoardingCargoLogV19({ ...f.authored, briefing: { ...f.authored.briefing, ...change } }), undefined);
  const read = { copyCargoLog: true }, log = () => f.state.boardingReturnV13.escape.cargoLogV19;
  cargoPose(f, cargoAt(f) + 60);
  cargoTick(f, read);
  assert.equal(log().holdSeconds, 0);
  cargoPose(f, cargoAt(f));
  f.state.player.grounded = false;
  cargoTick(f, read);
  assert.equal(log().holdSeconds, 0);
  f.state.player.grounded = true;
  cargoTick(f, read);
  assert.ok(log().holdSeconds > 0);
  f.state.player.velocityX = 25;
  cargoTick(f, read);
  assert.equal(log().holdSeconds, 0);
  f.state.player.velocityX = 0;
  cargoTick(f, read);
  cargoTick(f);
  assert.equal(log().holdSeconds, 0, "release cancels the hold");
  const before = checkpoint(f);
  let attempts = 0;
  r.setCheckpointWriter(f.state, () => { if (++attempts === 1) return false; checkpoint(f); return true; });
  for (let i = 0; i < 24 && log().copiedAt === null; i++) cargoTick(f, read);
  assert.equal(f.state.boardingCheckpointBlockedV13, true);
  assert.equal(f.state.paused, true);
  assert.deepEqual(f.save.spaceBoardingResumeV4, before);
  assert.equal(r.retryBoardingNativeCheckpointV13(f.state), true);
  assert.equal(attempts, 2);
  assert.equal(f.state.paused, true);
  const copy = plain(log());
  assert.equal(copy.copiedAt, f.state.elapsed);
  const saved = f.save.spaceBoardingResumeV4;
  const decoded = r.deserializeActiveHuntCheckpoint(saved.nativeV14.snapshot, f.authored.level);
  assert.ok(decoded);
  f.state = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(log(), copy);
  f.state.paused = false;
  for (const change of [{ at: copy.at + 15 }, { copiedAt: null, holdSeconds: 0 }, { version: 2 }]) {
    f.state.boardingReturnV13.escape.cargoLogV19 = plain({ ...copy, ...change });
    const payload = r.persistencePayloadFor(f.state);
    assert.equal(payload && r.prepareShipBoardingNativeCheckpointV14(f.save, f.contact,
      "stealth", f.configuration, f.base, payload), null);
  }
  f.state.boardingReturnV13.escape.cargoLogV19 = copy;
  const result = cargoDepart(f, false);
  assert.equal(result.outcome, "withdrawn");
  assert.equal(result.cargoReturnV19.copiedAt, copy.copiedAt);
  assert.equal(result.cargoReturnV19.captiveHealth, null);
  for (const change of [{ separation: 0 }, { copiedAt: null }, { captiveHealth: 60 },
    { elapsed: saved.nativeV14.elapsed }]) {
    const fake = { ...result, cargoReturnV19: { ...result.cargoReturnV19, ...change } };
    assert.equal(prepare(f.save, fake, f.contact).accepted, false);
  }
  const settlement = prepare(f.save, result, f.contact);
  assert.equal(settlement.accepted, true, settlement.message);
  const target = storage(), next = plain({ ...f.save, ...settlement.patch });
  assert.equal(r.writeSaveWithStatus(next, target, key).persisted, true);
  const loaded = r.loadSaveWithStatus(target, key).save;
  const journal = loaded.spaceBoardingJournalV2, entry = journal.entries.at(-1);
  assert.equal(entry.cargoReceptionV19.copiedAt, copy.copiedAt);
  assert.equal(entry.captivesMissingV10, 1);
  assert.equal(entry.captivesDeadV10, 0);
  assert.deepEqual(loaded.inventory, f.save.inventory);
  assert.equal(prepare(loaded, result, f.contact).accepted, false);
  const inspected = r.inspectShipBoardingJournalV2(journal, owner);
  assert.equal(inspected.status, "valid");
  inspected.state.entries.at(-1).cargoReceptionV19.captiveHealth = 50;
  assert.equal(entry.cargoReceptionV19.captiveHealth, null, "journal inspection isolates nested receipts");
  assert.equal(r.inspectShipBoardingJournalV2(inspected.state, owner).status, "invalid-save");
});

test("SYS19 / SYS02-R1-QA-044 wounded arrival on a damaged boarding scene grants no second ship or crew member", () => {
  const f = returning(nativeFixture(false), true, "claim");
  const captive = f.state.boardingCaptivesV10[0];
  const damagedCover = f.state.world.covers.find(cover => cover.destructible);
  assert.ok(damagedCover);
  f.state.brokenPillarIds.add(damagedCover.id);
  cargoPose(f, captive.x + captive.width / 2);
  assert.equal(r.hurtBoardingCaptiveV12(captive, captive.health), true);
  cargoTick(f, { carryCaptive: true });
  assert.equal(f.state.boardingReturnV13.escape.captivesV10[0].status, "carried");
  cargoPose(f, cargoAt(f));
  for (let i = 0; i < 24; i++) cargoTick(f, { copyCargoLog: true });
  assert.equal(f.state.boardingReturnV13.escape.cargoLogV19.holdSeconds, 0);
  checkpoint(f);
  const result = cargoDepart(f, true);
  assert.equal(result.shipFate, "prize");
  const settled = prepare(f.save, result, f.contact);
  assert.equal(settled.accepted, true, settled.message);
  const entry = settled.patch.spaceBoardingJournalV2.entries.at(-1);
  assert.equal(entry.captivesRescuedV10, 1);
  assert.equal(entry.cargoReceptionV19.captiveId, captive.id);
  assert.equal(entry.cargoReceptionV19.captiveHealth, 0);
  assert.equal(entry.cargoReceptionV19.copiedAt, null);
  assert.match(r.boardingCargoReceptionLabelV19(entry.cargoReceptionV19), /soins requis/);
  assert.deepEqual(Object.keys(settled.patch).sort(),
    ["profile", "spaceBoardingJournalV2", "spaceBoardingResumeV4", "spaceRoutesV159"]);
  const next = plain({ ...f.save, ...settled.patch });
  assert.deepEqual(next.shipAcquisitionV89, f.save.shipAcquisitionV89);
  assert.deepEqual(r.spacePersonalShipV159(next), r.spacePersonalShipV159(f.save));
  assert.deepEqual(next.expeditionRoster, f.save.expeditionRoster);
});

test("SYS19 reception preserves a walking captive’s injury and the independently copied log through reload", () => {
  const f = returning(nativeFixture(false), false, "withdraw");
  const captive = f.state.boardingCaptivesV10[0];
  cargoPose(f, cargoAt(f));
  for (let frame = 0; frame < 24 && f.state.boardingReturnV13.escape.cargoLogV19.copiedAt === null; frame++)
    cargoTick(f, { copyCargoLog: true });
  const copied = checkpoint(f);
  cargoPose(f, captive.x + captive.width / 2);
  cargoTick(f, { releaseCaptive: true });
  assert.equal(captive.status, "freed");
  assert.equal(r.hurtBoardingCaptiveV12(captive, 13), true);
  // Controlled walking arrival. The hatch and separation still run natively.
  captive.x = f.state.insertion.origin.x - captive.width / 2;
  const result = cargoDepart(f, true);
  assert.equal(result.cargoReturnV19.captiveHealth, captive.maxHealth - 13);
  assert.equal(result.cargoReturnV19.copiedAt, copied.nativeV14.elapsed);
  const healed = plain(result);
  healed.cargoReturnV19.captiveHealth = captive.maxHealth;
  healed.boardingCaptivesWitnessV10.actors[0].health = captive.maxHealth;
  assert.equal(prepare(f.save, healed, f.contact).accepted, false, "no unobserved treatment after sealing");
  const settlement = prepare(f.save, result, f.contact);
  assert.equal(settlement.accepted, true, settlement.message);
  const target = storage(), next = plain({ ...f.save, ...settlement.patch });
  assert.equal(r.writeSaveWithStatus(next, target, key).persisted, true);
  const reloaded = r.loadSaveWithStatus(target, key).save;
  const arrival = reloaded.spaceBoardingJournalV2.entries.at(-1).cargoReceptionV19;
  assert.equal(arrival.captiveHealth, 47);
  assert.equal(arrival.copiedAt, result.cargoReturnV19.copiedAt);
  assert.match(r.boardingCargoReceptionLabelV19(arrival), /Bilan médical à prévoir/);
  assert.deepEqual(reloaded.expeditionRoster ?? null, f.save.expeditionRoster ?? null);
});

test("SYS19 losing the return after reading the log cannot deliver a copy or create a casualty receipt", () => {
  const f = returning(nativeFixture(false), false, "withdraw");
  cargoPose(f, cargoAt(f));
  for (let frame = 0; frame < 24 && f.state.boardingReturnV13.escape.cargoLogV19.copiedAt === null; frame++)
    cargoTick(f, { copyCargoLog: true });
  checkpoint(f);
  assert.ok(f.state.boardingReturnV13.escape.cargoLogV19.copiedAt > 0);
  loss(f);
  cargoTick(f);
  const escape = f.state.boardingReturnV13.escape;
  assert.equal(escape.status, "lost");
  const final = r.shipBoardingOutcomeV1(f.finalReport, "attack");
  const terminal = r.resolveBoardingWithdrawalV3({ ...f.base, dishonour: Math.max(f.base.dishonour, final.dishonour),
    boardingCaptivesWitnessV10: final.boardingCaptivesWitnessV10 }, "stealth", escape);
  assert.equal(terminal.cargoReturnV19, undefined);
  const settlement = prepare(f.save, terminal, f.contact);
  assert.equal(settlement.accepted, true, settlement.message);
  const entry = settlement.patch.spaceBoardingJournalV2.entries.at(-1);
  assert.equal(entry.cargoReceptionV19, undefined);
  assert.equal(entry.captivesMissingV10, 1);
  assert.equal(entry.captivesDeadV10, 0);
});
