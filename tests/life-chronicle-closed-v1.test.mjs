import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

// The real component, React SSR and career/heritage reducers. Only the CSS
// module class names are substituted by the shared loader; no browser claim.
const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const life = qa.load("app/game/systems/lifePathsV1.ts");
const heritage = qa.load("app/game/systems/heritageV152.ts");
const origin = qa.load("app/game/systems/originsV151.ts");
const component = "app/game/LifeChronicleClosedV1.tsx";
const OWNER = "2026-12-01T10:00:00.000Z";
const SEALED = "2026-12-02T10:00:00.000Z";
const RETIRED = "2026-12-03T10:00:00.000Z";

function command(save, action) {
  const result = life.actLifePathV1(save, { ...action, expectedRevision: save.lifePathsV1?.revision ?? 0 }, RETIRED);
  assert.equal(result.ok, true, result.message);
  return { ...save, lifePathsV1: result.state };
}
function retiredElder() {
  let save = saves.defaultSave(OWNER);
  // Prepared presentation context for an existing Elder. This does not claim
  // that this test played the full campaign's rites or its six prior hunts.
  save.profile = { ...save.profile, hunterName: "Rha’Kesh", rankId: "elder", acquiredRankIdV166: "elder", honor: 12500 };
  save.statistics = { ...save.statistics, missionsCompleted: 6 };
  save.originV151 = origin.createOriginV151("O6");
  save = command(save, { type: "start", missionId: "EN-01" });
  const route = ["right", "right", "right", "interact", "right", "right", "up", "up", "interact", "up", "left", "left", "left", "interact", "left", "left", "down", "down", "down", "extract"];
  for (const action of route) save = command(save, { type: "field", action });
  save = command(save, { type: "settle" });
  const sealed = heritage.sealHeritageTestamentV152(save, { trigger: "elder-retirement", weaponId: "combistick" }, SEALED);
  assert.equal(sealed.ok, true, sealed.reason);
  save = { ...save, heritageV152: sealed.state };
  return command(save, { type: "retire", acknowledge: true });
}
const render = (save, extra = {}) => qa.render(component, { save, onMainMenu() {}, onExport() {}, ...extra });

test("closed life SSR renders sealed numbers, origin and earned operations with only archive controls", () => {
  const save = retiredElder();
  const before = JSON.stringify(save);
  const html = render(save, { exportMessage: "Chronique exportée." });
  assert.match(html, /data-archive-state="sealed"/);
  assert.match(html, /La chronique de Rha’Kesh est transmise/);
  assert.ok(html.includes(life.getLifePathViewV1(save).identity.origin));
  assert.match(html, /Rang reconnu<\/dt><dd>Elder/);
  assert.match(html, /Chasses accomplies<\/dt><dd>6<\/dd>/);
  assert.match(html, /Trophées conservés<\/dt><dd>0<\/dd>/);
  assert.match(html, /Honneur<\/dt><dd>12500<\/dd>/);
  assert.match(html, /Fonctions exercées.*Enforcer/);
  assert.ok(html.includes(life.lifePathMissionV1("EN-01").title));
  assert.match(html, /Chronique exportée\./);
  assert.equal((html.match(/<button\b/g) ?? []).length, 2);
  assert.doesNotMatch(html, /data-life-field|data-life-mission|Présenter le serment|Terminer cette vie de chasseur/);
  assert.equal(JSON.stringify(save), before, "reading the archive never mutates its records");
});

test("closed life SSR preserves the sealed snapshot when the visible profile differs", () => {
  const save = retiredElder();
  // A read-only presentation check: metrics are sourced from the immutable
  // testament, even when handed an inconsistent caller profile.
  const html = render({ ...save, profile: { ...save.profile, honor: 99999 }, statistics: { ...save.statistics, missionsCompleted: 999 } });
  assert.match(html, /Chasses accomplies<\/dt><dd>6<\/dd>/);
  assert.match(html, /Honneur<\/dt><dd>12500<\/dd>/);
  assert.doesNotMatch(html, /99999/);
});

test("future and foreign-owner life records remain protected without fabricated retirement metrics", () => {
  const save = retiredElder();
  const candidates = [
    { ...save, lifePathsV1: { ...save.lifePathsV1, version: 2 } },
    { ...save, lifePathsV1: { ...save.lifePathsV1, ownerCreatedAt: "2026-11-01T10:00:00.000Z" } },
    { ...save, heritageV152: { ...save.heritageV152, testament: { ...save.heritageV152.testament, ownerCreatedAt: "2026-11-01T10:00:00.000Z" } } },
    { ...save, lifePathsV1: { ...save.lifePathsV1, retirement: { ...save.lifePathsV1.retirement, testamentId: "unrelated-testament" } } },
  ];
  for (const candidate of candidates) {
    const before = JSON.stringify(candidate);
    const html = render(candidate);
    assert.match(html, /data-archive-state="protected"/);
    assert.doesNotMatch(html, /data-life-retired-metrics|data-life-retired-operations|est transmise/);
    assert.equal((html.match(/<button\b/g) ?? []).length, 2);
    assert.equal(JSON.stringify(candidate), before);
  }
});
