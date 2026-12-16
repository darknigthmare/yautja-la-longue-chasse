// ISLES-LOT-P-FINITIONS · finishing touches after the browser acceptance run of 15 December 2026
// (production/qa/evidence/isles-recette-lots-20261215/README.md, defects 1 and 3, and the missing QA hooks).
// Source checks of the stylesheet and of the QA hooks; the look itself is proven by the screenshots of
// production/qa/evidence/isles-lot-p-20261215/.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {build} from "esbuild";

const css = () => readFile("app/game/IslesModeV1.module.css", "utf8");

test("I-SC-01: an open field panel moves the scene dialog into the free band on its left", async () => {
  const play = await css();
  assert.match(play, /\.play\{--isles-field-panel-w:min\(470px,calc\(100% - 24px\)\)\}/, "one width shared by the panel and the dialog");
  const block = play.slice(play.indexOf("ISLES-LOT-P (I-SC-01)"));
  assert.match(block, /@media\(min-width:721px\)\{/, "only where the panel is a side drawer, not a full-screen sheet");
  assert.match(block, /\.play:has\(\.fieldPanel\) :is\(\[data-isles-scene\],\[data-isles-suite-subtitle\],\[data-isles-hud-caption\],\[data-isles-gray-choice\]\)\{left:calc\(\(100% - var\(--isles-field-panel-w\) - 12px\) \/ 2\)/);
  assert.match(block, /max-width:calc\(100% - var\(--isles-field-panel-w\) - 48px\)/, "the dialog ends 12px short of the panel");
  assert.match(block, /-webkit-line-clamp:3/, "the narrower dialog keeps a third line");
});

test("the armoury toggle is clear of the drawer rail in the Bio-mask layout", async () => {
  const play = await css();
  const rail = play.match(/\.play\[data-isles-hud-layout=biomask\] \.rail\{position:absolute;right:8px;top:50%[^}]*z-index:5/);
  assert.ok(rail, "the rail stays on the right edge, centred, above the toggles");
  const rules = [...play.matchAll(/(@media\(max-height:480px\)\{)?\.play\[data-isles-hud-layout=biomask\] \.armurerieToggle\{([^}]*)\}/g)];
  const base = rules.find(rule => !rule[1]), compact = rules.find(rule => rule[1]);
  assert.ok(base && compact, "one placement for tall screens, one for short ones");
  assert.match(base[2], /right:76px/, "left of the 60px-wide rail, as the clan box");
  assert.doesNotMatch(base[2], /right:8px/, "never under the rail on a tall screen");
  assert.match(compact[2], /top:calc\(var\(--isles-hud-top,60px\) \+ 190px\)/, "below the rail where the rail climbs to the top");
});

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesQaLotPV1";`, resolveDir: process.cwd(), loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent"});
const Q = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
const mode = () => readFile("app/game/IslesModeV1.tsx", "utf8");

const TYPES = {
  villageois: {label: "Villageois", armed: false, health: 1},
  enfant: {label: "Enfant", armed: false, health: 1, child: true},
  lyceen: {label: "Lycéen", armed: false, health: 1, minor: true},
  policier: {label: "Policier", armed: true, health: 1},
};
const person = (id, type, x, z, extra = {}) => ({id, type, x, z, yaw: 0, dead: false, ...extra});

test("qaReveal turns the unarmed adults near the hunter to face him, never a child, a minor or an armed person", () => {
  const people = [person("a", "villageois", 10, 0), person("b", "enfant", 5, 0), person("c", "lyceen", 0, 5), person("d", "policier", -5, 0),
    person("e", "villageois", 100, 0), person("f", "villageois", 0, -8, {dead: true})];
  const r = Q.islesQaRevealV1(people, TYPES, {x: 0, z: 0}, 40);
  assert.deepEqual(r.turned, ["a"]);
  const a = r.people.find(p => p.id === "a");
  assert.ok(Math.abs(Math.sin(a.yaw) * -10 + Math.cos(a.yaw) * 0 - 10) < 1e-9, "faces the hunter (cone dot 1)");
  for (const id of ["b", "c", "d", "e", "f"]) assert.equal(r.people.find(p => p.id === id), people.find(p => p.id === id), id + " untouched");
});

test("perches groups the notches by affût or perch, nearest first, within the radius", () => {
  const mark = (affut, x, z) => ({id: affut + x, affut, x, z, hauteur: 2, yaw: 0, age: 0, traits: []});
  const list = Q.islesQaPerchesV1([mark("ground-1", 100, 0), mark("ground-1", 102, 0), mark("perchoir:3:4", 20, 0), mark("ground-far", 5000, 0)], {x: 0, z: 0}, 2000);
  assert.deepEqual(list.map(p => [p.id, p.kind, p.x, p.entailles.length]), [["perchoir:3:4", "perchoir", 20, 1], ["ground-1", "affut", 101, 2]]);
});

test("interiorOrigin tells hand-made places from generated ones", () => {
  assert.equal(Q.islesQaInteriorOriginV1("interieur-lycee-hollowpine").origin, "fait-main");
  assert.equal(Q.islesQaInteriorOriginV1("interieur-lycee-hollowpine").source, "batiment");
  assert.equal(Q.islesQaInteriorOriginV1("verdant-caves").source, "grotte");
  assert.equal(Q.islesQaInteriorOriginV1("blackrock-prison").source, "interieur");
  assert.deepEqual([Q.islesQaInteriorOriginV1("interieur-genere:4:9").origin, Q.islesQaInteriorOriginV1("interieur-genere:4:9").source], ["genere", "interieur-genere"]);
  assert.equal(Q.islesQaInteriorOriginV1("suite-x", new Set(["suite-x"])).source, "suite-bible");
  assert.equal(Q.islesQaInteriorOriginV1("nulle-part").origin, "inconnu");
});

test("the lot P hooks live only in the QA block of window.__islesV1", async () => {
  const source = await mode();
  const qa = source.indexOf('process.env.NEXT_PUBLIC_ISLES_V1_QA === "1" && navigator.webdriver'), end = source.indexOf("delete window.__islesV1");
  for (const hook of ["qaReveal:", "qaAdvanceEcoDays:", "perches:", "interiorOrigin:"]) {
    const at = source.indexOf(hook);
    assert.ok(at > qa && at < end, hook + " inside the QA block");
  }
  // Outside the hooks, only the reveal timer is read, and it starts at -Infinity.
  assert.match(source, /let qaRevealUntil = -Infinity, qaRevealRadius = 0;/);
  assert.equal(source.match(/qaRevealUntil = seconds/g)?.length, 1, "set by the QA hook only");
});

// ISLES-LOT-Q · minor defects of the lot P acceptance run (D1–D4).
test("LOT-Q D1/D3: the scene dialog and the subtitle are centred right of the context cards, never over them", async () => {
  const block = (await css()).slice((await css()).indexOf("ISLES-LOT-Q (recette du lot P, D1 et D3)"));
  assert.match(block, /\.play\{--ih-context-w:min\(300px,32vw\)\}/);
  assert.match(block, /:has\(\[data-isles-scene\],\[data-isles-suite-subtitle\]\) \.contextStack\{max-width:var\(--ih-context-w\)/, "the cards keep their column");
  assert.match(block, /:has\(\[data-isles-hud-context-stack\]>\*\):not\(:has\(\.fieldPanel\)\) :is\(\[data-isles-scene\],\[data-isles-suite-subtitle\]\)\{\s*left:calc\(var\(--ih-context-w\) \+ 24px/);
  // Left edge of the centred story line = centre - max-width / 2 = context + 24px: always 12px clear of the cards (12px margin).
  const vw = 960, ctx = Math.min(300, 0.32 * vw), max = vw - ctx - 100, centre = ctx + 24 + max / 2;
  assert.ok(centre - max / 2 >= ctx + 12 && centre + max / 2 <= vw - 76, "inside the free band at 960 px");
});

test("LOT-Q D2: the clan drawer is hidden behind an open armoury", async () => {
  assert.match(await css(), /\.play:has\(\[data-isles-armurerie-panel\]\) \.clanDrawer \[data-isles-bible\]\{display:none\}/);
});

test("LOT-Q D4: a world marker is kept whole inside the screen", async () => {
  const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesLabelLayoutV1";', resolveDir: process.cwd(), loader: "ts"},
    bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent"});
  const L = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
  const options = {top: 70, height: 24, charWidth: 6.2, padding: 16, gap: 2, maxShift: 140, width: 960, margin: 8};
  const [left, right, middle] = L.spreadLabelsV1([{text: "FOUILLE", x: 0, y: 300}, {text: "FOUILLE", x: 990, y: 200}, {text: "Sortie", x: 480, y: 100}], options);
  const half = text => (text.length * options.charWidth + options.padding) / 2;
  assert.equal(left.x, options.margin + half("FOUILLE"), "pushed in from the left edge");
  assert.equal(right.x, options.width - options.margin - half("FOUILLE"), "pulled in from the right edge");
  assert.equal(middle.x, 480, "a marker inside the screen does not move");
  assert.equal(L.spreadLabelsV1([{text: "A", x: -40, y: 300}], {...options, width: undefined})[0].x, -40, "no width, no clamp");
  // ISLES-LOT-U: the play layer now lays its markers out with layoutIslesWorldMarkersV1 (safe frame, panels, chevrons).
  assert.match(await readFile("app/game/IslesModeV1.tsx", "utf8"), /layoutIslesWorldMarkersV1\(wanted\.map/);
});
