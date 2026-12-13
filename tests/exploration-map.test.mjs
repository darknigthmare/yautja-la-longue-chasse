import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const bundle = await build({
  stdin: {
    contents: 'export * from "./app/game/systems/explorationMap"; export * from "./app/game/ExplorationMap"; export { WORLD_SCREENS_BY_MISSION } from "./app/game/worldScreens";',
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  external: ["react", "react-dom"],
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const { normalizeVisitedScreenIds, discoverWorldScreen, explorationMapSnapshot, ExplorationMap, WORLD_SCREENS_BY_MISSION } = compiled.exports;
const plain = (value) => JSON.parse(JSON.stringify(value));
const missionId = "jungle-vey";
const layout = WORLD_SCREENS_BY_MISSION[missionId];
const render = (props) => renderToStaticMarkup(createElement(ExplorationMap, { missionId, playerX: 150, visitedScreenIds: [], ...props }));

test("saved discovery filters foreign, duplicate and malformed sector ids", () => {
  assert.deepEqual(plain(normalizeVisitedScreenIds(missionId, [layout.screens[2].id, "ice-entry", null, layout.screens[0].id, layout.screens[2].id])), [layout.screens[0].id, layout.screens[2].id]);
  for (const value of [null, {}, "jungle-lisiere", 23]) {
    assert.deepEqual(plain(normalizeVisitedScreenIds(missionId, value)), []);
  }
});

test("discovery follows actual room boundaries and clamps overscan", () => {
  const boundary = layout.screens[0].endX;
  assert.deepEqual(plain(discoverWorldScreen(missionId, [], boundary - 0.1)), [layout.screens[0].id]);
  assert.deepEqual(plain(discoverWorldScreen(missionId, [], boundary)), [layout.screens[1].id]);
  assert.deepEqual(plain(discoverWorldScreen(missionId, [], 100000)), [layout.screens.at(-1).id]);
  assert.deepEqual(plain(discoverWorldScreen(missionId, [], NaN)), [layout.screens[0].id]);
});

test("backtracking preserves discovery without inferring unvisited intermediate rooms", () => {
  const ids = [layout.screens[4].id];
  const before = [...ids];
  const discovered = discoverWorldScreen(missionId, ids, 0);
  assert.deepEqual(plain(discovered), [layout.screens[0].id, layout.screens[4].id]);
  assert.deepEqual(ids, before);
  assert.equal(explorationMapSnapshot(missionId, 0, discovered).visitedCount, 2);
});

test("map hides unreached names and reveals only actual connected frontiers", () => {
  const snapshot = explorationMapSnapshot(missionId, 150, []);
  assert.equal(snapshot.visitedCount, 1);
  assert.equal(snapshot.percent, 17);
  assert.equal(snapshot.rooms[0].label, layout.screens[0].label);
  assert.ok(snapshot.rooms.slice(1).every((room) => room.label === null));
  assert.deepEqual(plain(snapshot.connections.map((edge) => edge.id)), [layout.connections[0].id]);
  assert.equal(snapshot.connections[0].explored, false);
});

test("all mission maps preserve authored spans, connections and full completion", () => {
  for (const entry of Object.values(WORLD_SCREENS_BY_MISSION)) {
    const snapshot = explorationMapSnapshot(entry.missionId, entry.worldWidth, entry.screens.map((screen) => screen.id));
    assert.equal(snapshot.percent, 100);
    assert.equal(snapshot.visitedCount, entry.screens.length);
    assert.equal(snapshot.playerRatio, 1);
    assert.equal(snapshot.currentScreenId, entry.screens.at(-1).id);
    assert.deepEqual(plain(snapshot.connections.map((edge) => edge.id)), plain(entry.connections.map((edge) => edge.id)));
    assert.ok(snapshot.connections.every((edge) => edge.explored));
    assert.equal(snapshot.rooms[0].startRatio, 0);
    assert.equal(snapshot.rooms.at(-1).endRatio, 1);
  }
});

test("the rendered pause map is accessible and does not leak unexplored labels", () => {
  const html = render({ objectiveLabel: "Reprendre le transpondeur" });
  assert.match(html, /Carte de chasse/);
  assert.match(html, /<progress aria-label="Secteurs explorés" value="1" max="6"/);
  assert.match(html, /aria-current="location"/);
  assert.match(html, /Objectif actif/);
  assert.match(html, /Reprendre le transpondeur/);
  assert.equal((html.match(/Secteur inexploré/g) ?? []).length, 5);
  for (const screen of layout.screens.slice(1)) assert.ok(!html.includes(screen.label));
  assert.doesNotMatch(html, /<button|<a /, "read-only map must not compete with pause controls");
});

test("legacy empty discovery still shows the saved current room after resume", () => {
  const screen = layout.screens[3];
  const html = render({ playerX: screen.startX + 30 });
  assert.ok(html.includes(screen.label));
  assert.equal((html.match(/Secteur inexploré/g) ?? []).length, 5);
  assert.ok(!html.includes(layout.screens[0].label));
});

const contact = Object.freeze({ id: "contact:secret", kind: "contact", label: "Avant-poste secret",
  x: layout.screens[1].startX, y: 120, observedAt: 12.25 });

test("a remote contact leaves discovery at 1/6 and hides both journal and pin names", () => {
  const props = { journal: [contact], elapsed: 16, fieldPin: contact };
  const unseen = render(props);
  assert.match(unseen, /data-sector-reading="contact"[^>]*> · Contact relevé il y a 3 s<\/span>/);
  assert.match(unseen, /value="1" max="6"/);
  assert.match(unseen, /Secteur non parcouru/);
  assert.ok(!unseen.includes(layout.screens[1].label));
  assert.doesNotMatch(unseen, /secret|<button|<a /);
  const entered = render({ ...props, visitedScreenIds: [layout.screens[0].id], playerX: contact.x });
  assert.match(entered, /value="2" max="6"/);
  assert.ok(entered.includes(layout.screens[1].label));
  assert.ok(entered.includes(contact.label));
});

test("readings respect real boundaries, subsecond order and immutable journal entries", () => {
  const journal = Object.freeze([Object.freeze({ ...contact, kind: "track", id: "track:other", observedAt: 12.5 }),
    contact, Object.freeze({ ...contact, kind: "signature", id: "signature:s", x: contact.x - 0.1 })]);
  const bySector = compiled.exports.sectorReadings(missionId, journal, 13);
  assert.equal(bySector.size, 2);
  assert.deepEqual(plain(bySector.get(layout.screens[0].id)), { count: 1, source: "signature", ageSeconds: 0.75 });
  assert.deepEqual(plain(bySector.get(layout.screens[1].id)), { count: 2, source: "track", ageSeconds: 0.5 });
  const html = render({ journal, elapsed: 13 });
  assert.match(html, /Empreinte laissée à l’instant · 2 relevés/);
  assert.match(html, /Signature détectée à l’instant/);
  assert.equal(render({ journal, elapsed: 13 }), html);
});

test("historical evidence ages on the simulation clock and never reports a live sighting", () => {
  const journal = [{ ...contact, kind: "signature", id: "signature:prey-r4:trophy-vey" }];
  const html = render({ journal, elapsed: 81.5 });
  assert.match(html, /Ancienne piste scannée il y a 1 min 9 s/);
  assert.doesNotMatch(html, /Signature détectée|Contact relevé|trophy-vey/);
  assert.match(html, /présence actuelle reste à vérifier/);
});

test("a pin survives an updated position and journal eviction without generating readings", () => {
  const props = { fieldPin: { ...contact, x: 90 }, elapsed: 18.5 };
  const before = render({ ...props, journal: [{ ...contact, observedAt: 18 }] });
  const after = render({ ...props, journal: [] });
  const marker = /<path data-map-wristcomp-pin[^>]+>/;
  assert.ok(marker.test(before));
  assert.equal(before.match(marker)[0], after.match(marker)[0]);
  assert.match(before, /relevé il y a 6 s/);
  assert.match(before, /Contact relevé à l’instant/);
  assert.doesNotMatch(after, /data-sector-reading/);
});

test("invalid coordinates or clocks cannot create a reading at a clamped border", () => {
  const journal = [{ x: NaN }, { x: -1 }, { x: layout.worldWidth + 1 }, { y: Infinity },
    { observedAt: -1 }, { observedAt: Infinity }, { observedAt: 14.01 }].map(p => ({ ...contact, ...p }));
  assert.doesNotMatch(render({ elapsed: 14, journal, fieldPin: { ...contact, x: Infinity } }),
    /data-sector-reading|data-map-wristcomp-pin|Infinity/);
  for (const elapsed of [NaN, Infinity, -1, undefined]) {
    assert.equal(render({ elapsed, journal: [contact] }), render({}));
  }
});
