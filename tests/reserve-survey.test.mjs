import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const { defaultSave, normalizeSave, parseSaveImport, writeSaveWithStatus } = source.load("app/game/save.ts");
const {
  RESERVE_SURVEY_SITES, normalizeReserveSurvey, reserveSurveyAccess, reserveSurveyRevision,
  reserveSurveySuccessor, runReserveSurvey,
} = source.load("app/game/systems/reserveSurvey.ts");

const owner = "2026-11-29T08:00:00.000Z";
const fleet = { personalShipAvailable: true };
function eligibleSave() {
  const save = defaultSave(owner);
  save.profile = { ...save.profile, honor: 5_000, rankId: "elite", acquiredRankIdV166: "elite" };
  return save;
}
function accepted(value, command, save = eligibleSave()) {
  const result = runReserveSurvey(value, command, save, fleet);
  assert.equal(result.ok, true, result.message);
  return result.state;
}
function reservePath(site) {
  const depart = accepted(null, { type: "depart", siteId: site.id, expectedRevision: 0 });
  const [first, second, third] = site.stops;
  const one = accepted(depart, { type: "place", markerId: first.id, at: first.x, expectedRevision: 1 });
  const two = accepted(normalizeReserveSurvey(JSON.parse(JSON.stringify(one)), owner),
    { type: "place", markerId: second.id, at: second.x, expectedRevision: 2 });
  const three = accepted(two, { type: "place", markerId: third.id, at: third.x, expectedRevision: 3 });
  const returned = accepted(three, { type: "return", at: 0, expectedRevision: 4 });
  const archive = accepted(returned, { type: "archive", expectedRevision: 5 });
  return [depart, one, two, three, returned, archive];
}

test("la prospection requiert Elite et une coque disponible, distinctement des réserves jouables", () => {
  const save = eligibleSave();
  assert.equal(reserveSurveyAccess(save, fleet), null);
  assert.match(reserveSurveyAccess(save, { personalShipAvailable: false }), /vaisseau personnel/);
  assert.match(reserveSurveyAccess(defaultSave(owner), fleet), /Elite/);
  assert.match(reserveSurveyAccess({ ...save, prologue: { chronicle: {} } }, fleet), /Elite/);
  assert.match(reserveSurveyAccess({ ...save, clanShipDocking: { status: "berthed" } }, fleet), /désamarrage/);
  assert.equal(runReserveSurvey(null, { type: "depart", siteId: "dorsale", expectedRevision: 0 }, save, {}).ok, false);
});

for (const site of RESERVE_SURVEY_SITES) {
  test(`${site.name} · trois balises, retour à la navette, dépôt et reprise du même rapport`, () => {
    assert.equal(existsSync("public" + site.scenery), true);
    const [depart, one, two, three, returned, archive] = reservePath(site);
    assert.deepEqual(archive.markers, site.stops.map(stop => stop.id));
    assert.equal(archive.phase, "archived");
    assert.equal(reserveSurveyRevision(archive), 6);
    assert.equal(reserveSurveySuccessor(null, depart, owner), true);
    assert.equal(reserveSurveySuccessor(one, two, owner), true);
    assert.equal(reserveSurveySuccessor(two, returned, owner), false);
    assert.equal(reserveSurveySuccessor(three, returned, owner), true);
    assert.equal(reserveSurveySuccessor(returned, archive, owner), true);
    assert.equal(reserveSurveySuccessor(archive, returned, owner), false);
    const save = { ...eligibleSave(), reserveSurvey: archive };
    const restored = parseSaveImport(JSON.stringify(save));
    assert.equal(restored.failure, null);
    assert.deepEqual(restored.save.reserveSurvey, archive);
    assert.equal(restored.save.profile.rankId, "elite");
    assert.equal(restored.save.gameReserveV66, null);
  });
}

test("refuse l’ordre, l’ancienne révision, le retour prématuré et la falsification d’un reçu", () => {
  const save = eligibleSave();
  const site = RESERVE_SURVEY_SITES[0];
  const [first, second] = site.stops;
  const [depart, one, , , returned] = reservePath(site);
  const rejected = (record, command) => assert.equal(runReserveSurvey(record, command, save, fleet).ok, false);
  rejected(depart, { type: "place", markerId: second.id, at: second.x, expectedRevision: 1 });
  rejected(depart, { type: "place", markerId: first.id, at: first.x + 1, expectedRevision: 1 });
  rejected(one, { type: "place", markerId: second.id, at: second.x, expectedRevision: 1 });
  rejected(one, { type: "return", at: 0, expectedRevision: 2 });
  rejected(one, { type: "archive", expectedRevision: 2 });
  rejected(returned, { type: "return", at: 0, expectedRevision: 5 });
  assert.equal(normalizeSave(save).reserveSurvey, undefined);
  assert.equal(parseSaveImport(JSON.stringify({ ...save, reserveSurvey: { ...one, ownerCreatedAt: "other" } })).failure, "invalid-save");
  assert.equal(parseSaveImport(JSON.stringify({ ...save, reserveSurvey: { ...one, version: 2 } })).failure, "future-version");
  assert.equal(parseSaveImport(JSON.stringify({ ...save, reserveSurvey: { ...one, phase: "archived" } })).failure, "invalid-save");
});

test("le stockage garde une seule version et refuse une régression du relevé", () => {
  const save = eligibleSave();
  const entries = new Map();
  const storage = { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key) };
  const states = reservePath(RESERVE_SURVEY_SITES[0]);
  assert.equal(writeSaveWithStatus(save, storage).persisted, true);
  assert.equal(writeSaveWithStatus({ ...save, reserveSurvey: states[2] }, storage).failure, "save-conflict");
  for (const reserveSurvey of states) {
    assert.equal(writeSaveWithStatus({ ...save, reserveSurvey }, storage).persisted, true);
  }
  assert.equal(writeSaveWithStatus({ ...save, reserveSurvey: states[1] }, storage).failure, "save-conflict");
  assert.equal(writeSaveWithStatus(save, storage).failure, "save-conflict");
});
