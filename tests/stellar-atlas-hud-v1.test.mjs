import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const hud = qa.load("app/game/systems/stellarAtlasHudV1.ts");
const closed = hud.STELLAR_DRAWERS_CLOSED_V1;
const reduce = (state, ...actions) => actions.reduce((current, action) => hud.reduceStellarDrawersV1(current, action), state);
const systemContext = { level: "system", hasTarget: true, hasOrbitalLog: true, hasRoutesPanel: true, hasDestinations: true };

test("drawers: one side and one bottom at a time, Escape closes the latest first", () => {
  let state = reduce(closed, { type: "open", id: "releve" }, { type: "open", id: "couloirs" });
  assert.equal(state.side, "releve");
  assert.equal(state.bottom, "couloirs");
  assert.deepEqual([...state.order], ["releve", "couloirs"]);

  // A second side drawer replaces the first, the bottom drawer stays.
  state = reduce(state, { type: "open", id: "capteurs" });
  assert.equal(state.side, "capteurs");
  assert.equal(state.bottom, "couloirs");
  assert.deepEqual([...state.order], ["couloirs", "capteurs"]);
  assert.equal(hud.stellarTopDrawerV1(state), "capteurs");

  state = reduce(state, { type: "escape" });
  assert.equal(state.side, null);
  assert.equal(state.bottom, "couloirs");
  state = reduce(state, { type: "escape" });
  assert.deepEqual(state, { side: null, bottom: null, order: [] });
  assert.equal(reduce(state, { type: "escape" }), state, "Escape with nothing open is a no-op");
});

test("drawers: a short screen keeps only the latest drawer", () => {
  assert.equal(hud.stellarCompactHudV1(390), true);
  assert.equal(hud.stellarCompactHudV1(hud.STELLAR_COMPACT_HEIGHT_V1), true);
  assert.equal(hud.stellarCompactHudV1(720), false);
  assert.equal(hud.stellarCompactHudV1(0), false, "an unmeasured stage is not compact");
  const both = reduce(closed, { type: "open", id: "releve" }, { type: "open", id: "couloirs" });
  const single = reduce(both, { type: "single" });
  assert.deepEqual(single, { side: null, bottom: "couloirs", order: ["couloirs"] });
  assert.equal(reduce(single, { type: "single" }), single, "unchanged identity");
  const sideLast = reduce(closed, { type: "open", id: "couloirs" }, { type: "open", id: "capteurs" }, { type: "single" });
  assert.deepEqual(sideLast, { side: "capteurs", bottom: null, order: ["capteurs"] });
  assert.equal(reduce(closed, { type: "single" }), closed);
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  assert.match(map, /stellarCompactHudV1\(hudLayout\.height\)/, "the map applies the compact rule to its measured stage");
});

test("drawers: toggle, close, outside click and unchanged identity", () => {
  let state = reduce(closed, { type: "toggle", id: "theatres" });
  assert.equal(state.side, "theatres");
  assert.equal(hud.stellarDrawerOpenV1(state, "theatres"), true);
  state = reduce(state, { type: "toggle", id: "theatres" });
  assert.equal(state.side, null);
  assert.equal(reduce(state, { type: "close", id: "releve" }), state);

  state = reduce(closed, { type: "open", id: "cap" }, { type: "open", id: "couloirs" });
  const reopened = reduce(state, { type: "open", id: "cap" });
  assert.deepEqual([...reopened.order], ["couloirs", "cap"], "re-opening brings a drawer to the front");
  assert.equal(reduce(reopened, { type: "outside" }), closed);
  assert.equal(reduce(closed, { type: "outside" }), closed);
});

test("context decides which drawers apply and reconcile closes the others", () => {
  const galaxy = { ...systemContext, level: "galaxy" };
  assert.equal(hud.stellarDrawerAvailableV1("capteurs", systemContext), true);
  assert.equal(hud.stellarDrawerAvailableV1("capteurs", galaxy), false);
  assert.equal(hud.stellarDrawerAvailableV1("chasses", galaxy), false);
  assert.equal(hud.stellarDrawerAvailableV1("chasses", { ...galaxy, portActive: true }), true, "a docked ship keeps its port");
  assert.equal(hud.stellarDrawerAvailableV1("chasses", { ...systemContext, hasOrbitalLog: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("releve", { ...systemContext, hasTarget: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("couloirs", { ...systemContext, hasRoutesPanel: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("cap", { ...systemContext, hasDestinations: false }), false);
  assert.equal(hud.stellarDrawerAvailableV1("theatres", galaxy), true);

  const open = reduce(closed, { type: "open", id: "capteurs" }, { type: "open", id: "couloirs" });
  const reconciled = reduce(open, { type: "reconcile", context: galaxy });
  assert.equal(reconciled.side, null);
  assert.equal(reconciled.bottom, "couloirs");
  assert.equal(reduce(open, { type: "reconcile", context: systemContext }), open);
});

test("compact card: preview has no action, locked target offers only applicable actions", () => {
  const base = {
    kind: "system", kindLabel: null, name: "Oseris", facts: [["Corps", 6], ["Étoile", "K2"], ["Extra", "ignoré"]],
    preview: true, canEnter: false, onCourse: false, detailsAvailable: true,
  };
  const preview = hud.stellarContextCardV1(base);
  assert.equal(preview.title, "Oseris");
  assert.match(preview.eyebrow, /^Système · survol$/);
  assert.deepEqual(preview.actions, []);
  assert.deepEqual(preview.facts, [["Corps", "6"], ["Étoile", "K2"]], "at most two facts, as text");

  const far = hud.stellarContextCardV1({ ...base, preview: false });
  assert.deepEqual(far.actions.map(action => action.id), ["trace", "details"]);
  assert.match(far.status, /trace la route/);

  const near = hud.stellarContextCardV1({ ...base, preview: false, canEnter: true, detailsAvailable: false });
  assert.deepEqual(near.actions.map(action => action.id), ["enter"]);
  assert.match(near.status, /entrée possible/);

  const course = hud.stellarContextCardV1({ ...base, preview: false, onCourse: true, kind: "body", kindLabel: "Station" });
  assert.match(course.eyebrow, /^Station · cible verrouillée$/);
  assert.match(course.status, /approche en cours/);
});

test("tokens copy the Isles biomask HUD values and map to --sah-* properties", () => {
  const tokens = hud.STELLAR_HUD_TOKENS_V1;
  assert.equal(tokens.durBase, "220ms");
  assert.equal(tokens.ease, "cubic-bezier(.2,.7,.2,1)");
  assert.equal(tokens.amber, "#ffb547");
  assert.equal(tokens.focus, "#ffd36a");
  assert.equal(tokens.target, "44px");
  assert.equal(hud.stellarHudCssVarNameV1("durBase"), "--sah-dur-base");
  assert.equal(hud.stellarHudCssVarNameV1("space1"), "--sah-space-1");
  const variables = hud.stellarHudCssVarsV1();
  assert.equal(Object.keys(variables).length, Object.keys(tokens).length);
  assert.equal(variables["--sah-side-width"], tokens.sideWidth);
  assert.equal(variables["--sah-bar-height"], tokens.barHeight);

  const css = fs.readFileSync("app/game/StellarAtlasHudV1.module.css", "utf8");
  const used = new Set(css.match(/--sah-[a-z0-9-]+/g));
  for (const name of used) assert.ok(name in variables, name + " is declared by the token module");
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("every drawer has a French label, purpose and original glyph", () => {
  const ids = hud.STELLAR_DRAWERS_V1.map(drawer => drawer.id);
  assert.deepEqual(ids, ["releve", "capteurs", "chasses", "theatres", "cap", "couloirs"]);
  for (const drawer of hud.STELLAR_DRAWERS_V1) {
    assert.ok(drawer.label && drawer.purpose && drawer.glyph);
    assert.equal(drawer.slot === "bottom", drawer.edge === "bottom");
  }
  assert.throws(() => hud.stellarDrawerDefinitionV1("inconnu"));
});

test("the galaxy map mounts its panels inside HUD drawers instead of a scrolling page", () => {
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  assert.match(map, /data-stellar-hud-v1/);
  for (const id of ["releve", "capteurs", "chasses", "theatres", "cap", "couloirs"]) {
    assert.match(map, new RegExp(`<StellarAtlasDrawerV1 id="${id}"`));
  }
  assert.match(map, /const latestDrawer = stellarTopDrawerV1\(drawersRef\.current\)/, "Escape and pad B close drawers first");
  assert.match(map, /dispatchDrawer\(\{ type: "outside" \}\)/);
  assert.match(map, /onPreview=\{setPreviewItemId\}/);
  assert.doesNotMatch(map, /atlasToggleRow|href="#space-routes-v159-title"/);
});

test("chart framing: untouched when nothing is covered, panned/scaled when the HUD bar hides a node", () => {
  const stage = { width: 1280, height: 720 };
  const bar = { left: 12, top: 70, right: 528, bottom: 150 };
  const rail = { left: 680, top: 70, right: 1268, bottom: 124 };
  const free = [{ x: 50, y: 50 }, { x: 30, y: 70 }];
  assert.deepEqual(hud.stellarChartFramingV1({ stage, points: free, occluders: [bar, rail] }), hud.STELLAR_CHART_FRAMING_IDENTITY_V1);
  assert.deepEqual(hud.stellarChartFramingV1({ stage: { width: 0, height: 0 }, points: free, occluders: [] }), hud.STELLAR_CHART_FRAMING_IDENTITY_V1);

  // A sector node at (18 %, 15 %) sits under the place panel.
  const points = [...free, { x: 18, y: 15 }, { x: 88, y: 55 }];
  assert.equal(hud.stellarHiddenPointCountV1({ stage, points, occluders: [bar, rail] }), 1);
  const framing = hud.stellarChartFramingV1({ stage, points, occluders: [bar, rail] });
  assert.equal(framing.fits, true);
  assert.equal(framing.hidden, 0);
  assert.ok(framing.scale <= 1 && framing.scale >= hud.STELLAR_CHART_FIT_V1.minScale);
  assert.equal(hud.stellarHiddenPointCountV1({ stage, points, occluders: [bar, rail] }, framing), 0, "every point is clear after framing");
  assert.deepEqual(hud.stellarChartFramingV1({ stage, points, occluders: [bar, rail] }), framing, "deterministic");
  // Prefers a pan at full scale when one is enough.
  assert.equal(framing.scale, 1);
  assert.ok(framing.y > 0, "the chart moves down, away from the bar");
});

test("chart framing: open drawers are insets, the stage edge counts, and the best effort is reported", () => {
  const stage = { width: 1280, height: 720 };
  const top = { left: 0, top: 0, right: 1280, bottom: 150 };
  const side = { left: 884, top: 158, right: 1268, bottom: 708 };
  const bottom = { left: 12, top: 418, right: 872, bottom: 708 };
  const points = [{ x: 20, y: 30 }, { x: 50, y: 50 }, { x: 80, y: 60 }, { x: 40, y: 85 }];
  const withSide = hud.stellarChartFramingV1({ stage, points, occluders: [top, side] });
  assert.equal(withSide.fits, true);
  assert.ok(withSide.scale < 1, "a right drawer pulls the chart into the free width");
  assert.equal(hud.stellarHiddenPointCountV1({ stage, points, occluders: [top, side] }, withSide), 0);

  // A node beyond the right edge is not selectable either.
  const offEdge = hud.stellarChartFramingV1({ stage, points: [{ x: 99, y: 50 }], occluders: [] });
  assert.equal(offEdge.fits, true);
  assert.ok(offEdge.x < 0 || offEdge.scale < 1);

  // Side + bottom + bar leave too little room: best effort, never below minScale.
  const crowded = hud.stellarChartFramingV1({ stage, points, occluders: [top, side, bottom], minScale: 0.94 });
  assert.equal(crowded.fits, false);
  assert.ok(crowded.scale >= 0.94);
  assert.equal(crowded.hidden, hud.stellarHiddenPointCountV1({ stage, points, occluders: [top, side, bottom] }, crowded));
  assert.ok(crowded.hidden <= hud.stellarHiddenPointCountV1({ stage, points, occluders: [top, side, bottom] }));
});

// Lot 3 fixture: the 1280×720 Oseris system with Relevé (right) and Couloirs
// (bottom, beside it) open, measured in the browser (lot 2 capture 04).
const oseris1280 = Object.freeze({
  stage: { width: 1280, height: 720 },
  occluders: [
    { left: 12, top: 70, right: 528, bottom: 150 }, // place panel
    { left: 680, top: 70, right: 1268, bottom: 122 }, // drawer rail
    { left: 12, top: 158, right: 256, bottom: 204 }, // map scale
    { left: 884, top: 158, right: 1268, bottom: 708 }, // Relevé
    { left: 12, top: 450, right: 872, bottom: 708 }, // Couloirs
  ],
  // Lune Khepri, Oseris, Oseris-II, Ceinture Saal, the belt probe's world.
  points: [{ x: 17.6, y: 37.5 }, { x: 33, y: 49.2 }, { x: 43, y: 54.2 }, { x: 6.6, y: 66 }, { x: 50.6, y: 78.5 }],
  // Two signal markers and the ship.
  secondary: [{ x: 14.8, y: 65.4 }, { x: 60.5, y: 72.4 }, { x: 45, y: 58 }],
});

test("chart framing: with a side and the bottom drawer open at 1280×720 every body stays clear", () => {
  const before = hud.stellarHiddenPointCountV1(oseris1280);
  assert.ok(before >= 3, "the lot 2 layout hides several bodies at identity");
  const framing = hud.stellarChartFramingV1(oseris1280);
  assert.equal(framing.fits, true, JSON.stringify(framing));
  assert.equal(framing.hiddenNodes, 0);
  assert.equal(hud.stellarHiddenPointCountV1(oseris1280, framing), 0);
  assert.ok(framing.scale >= hud.STELLAR_CHART_FIT_V1.minScale && framing.scale < 1);
  // Glyphs keep a readable floor while positions shrink.
  const glyph = hud.stellarGlyphScaleV1(framing.scale);
  assert.ok(glyph >= hud.STELLAR_CHART_FIT_V1.glyphFloor);
  assert.ok(Math.abs(framing.scale * hud.stellarGlyphCounterScaleV1(framing.scale) - glyph) < 0.002);
  assert.equal(hud.stellarGlyphCounterScaleV1(1), 1);
  assert.equal(hud.stellarGlyphScaleV1(0.52), hud.STELLAR_CHART_FIT_V1.glyphFloor);
});

test("chart framing: a best effort never hides a body to keep a marker or the ship clear", () => {
  const stage = { width: 800, height: 400 };
  // Room for one column only: the body on the left, a marker on the right edge band.
  const wall = { left: 220, top: 0, right: 800, bottom: 400 };
  const points = [{ x: 12, y: 50 }];
  const secondary = [{ x: 80, y: 50 }];
  const framing = hud.stellarChartFramingV1({ stage, points, secondary, occluders: [wall], minScale: 0.94 });
  assert.equal(framing.fits, false);
  assert.equal(framing.hiddenNodes, 0, "the body is kept");
  assert.equal(framing.hidden, 1, "only the marker is sacrificed");
  // Secondary points count in the hidden total and do not alone disturb identity when clear.
  assert.equal(hud.stellarHiddenPointCountV1({ stage, points, secondary, occluders: [] }), 0);
  assert.deepEqual(hud.stellarChartFramingV1({ stage, points: [], secondary: [{ x: 50, y: 50 }], occluders: [] }), hud.STELLAR_CHART_FRAMING_IDENTITY_V1);
});

// Crowded Oseris chart (lot 3 review, captures *-etiquettes): six bodies, the
// star and two signal markers, with the HUD measured in the browser.
const oserisBodies = [["khepri", 17.6, 37.5, 11], ["oseris-iv", 15.5, 40.5, 10], ["oseris-ii", 43, 54.2, 9, true],
  ["lune-cretes", 6.6, 66, 22], ["saal", 50.6, 78.5, 12], ["oseris-vi", 12, 72, 9]];
function crowdedLayout(stage, nodeWidth, occluders, preferCompact = false) {
  const nodes = oserisBodies.map(([id, x, y, title, locked]) =>
    ({ id, x, y, width: nodeWidth, compactWidth: Math.min(nodeWidth, 75 + title * 8), height: 64, anchor: 33, locked: !!locked }));
  const markers = [{ id: "sonde", x: 14.8, y: 65.4, width: 150, height: 44, compactWidth: 44 }, { id: "relais", x: 60.5, y: 72.4, width: 140, height: 44, compactWidth: 44 }];
  return {
    fit: { stage, occluders, points: [...nodes.map(({ x, y }) => ({ x, y })), { x: 33, y: 49.2 }], secondary: markers.map(({ x, y }) => ({ x, y })) },
    labels: { zoom: 1.15, star: { id: "star", x: 33, y: 49.2, width: 120, height: 104 }, nodes, markers, preferCompact },
  };
}
const labelCases = [
  ["1920×1080 Relevé + Couloirs", crowdedLayout({ width: 1920, height: 1080 }, 196, [
    { left: 12, top: 70, right: 528, bottom: 150 }, { left: 1320, top: 70, right: 1908, bottom: 122 }, { left: 12, top: 158, right: 256, bottom: 204 },
    { left: 1468, top: 158, right: 1908, bottom: 1068 }, { left: 12, top: 688, right: 1456, bottom: 1068 }])],
  ["1280×720 Relevé + Couloirs", crowdedLayout(oseris1280.stage, 166, oseris1280.occluders)],
  ["844×390 Couloirs", crowdedLayout({ width: 844, height: 390 }, 132, [
    { left: 12, top: 70, right: 480, bottom: 114 }, { left: 540, top: 70, right: 832, bottom: 114 }, { left: 12, top: 122, right: 256, bottom: 168 },
    { left: 12, top: 122, right: 417, bottom: 382 }, { left: 482, top: 292, right: 832, bottom: 382 }], true)],
];

test("chart labels: no pair of node, name or marker rectangles overlaps at the three sizes", () => {
  for (const [name, input] of labelCases) {
    const { framing, labels } = hud.stellarChartLayoutV1(input);
    assert.equal(framing.hiddenNodes, 0, name);
    assert.ok((framing.glyph ?? hud.stellarGlyphScaleV1(framing.scale)) >= 0.68, name + ": glyphs keep a readable size");
    assert.equal(labels.collisions, 0, name + " " + JSON.stringify(framing));
    const { rects } = labels;
    assert.equal(rects.length, 1 + input.labels.nodes.length + input.labels.markers.length, name + ": every glyph is placed");
    for (let i = 0; i < rects.length; i += 1) {
      const a = rects[i].rect;
      // Hard limit: inside the chart area, never under the HUD.
      assert.ok(a.left >= 0 && a.top >= 0 && a.right <= input.fit.stage.width && a.bottom <= input.fit.stage.height, name + ": " + rects[i].id + " inside");
      for (const o of input.fit.occluders) assert.ok(!(a.left < o.right && a.right > o.left && a.top < o.bottom && a.bottom > o.top), name + ": " + rects[i].id + " clear of the HUD");
      for (let j = i + 1; j < rects.length; j += 1) {
        const b = rects[j].rect;
        const overlap = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        assert.equal(overlap, false, name + ": " + rects[i].id + " × " + rects[j].id);
      }
    }
    // The star never moves; the locked target is placed right after it.
    assert.deepEqual(labels.placements.star, { side: "right", compact: false, dx: 0, dy: 0 });
    assert.equal(rects[1].id, "oseris-ii", name);
    for (const placement of Object.values(labels.placements)) assert.ok(Math.hypot(placement.dx, placement.dy) <= 8 * 10 * Math.SQRT2 + 1e-9, name + ": nudges stay short");
    assert.deepEqual(hud.stellarChartLayoutV1(input), { framing, labels }, name + ": deterministic");
  }
  assert.equal(hud.stellarLabelNeedsLeaderV1({ dx: 20, dy: 10 }), false);
  assert.equal(hud.stellarLabelNeedsLeaderV1({ dx: 30, dy: 0 }), true);
  // An uncrowded chart is left untouched.
  const calm = hud.stellarLabelLayoutV1({ stage: { width: 1280, height: 720 }, framing: { scale: 1, x: 0, y: 0 }, zoom: 1,
    nodes: [{ id: "a", x: 20, y: 30, width: 166, compactWidth: 140, height: 64, anchor: 33 }, { id: "b", x: 60, y: 70, width: 166, compactWidth: 140, height: 64, anchor: 33 }] });
  assert.deepEqual(calm.placements, { a: { side: "right", compact: false, dx: 0, dy: 0 }, b: { side: "right", compact: false, dx: 0, dy: 0 } });
});

test("chart framing helpers: zoomed points and the map wiring", () => {
  assert.deepEqual(hud.stellarZoomedPointV1({ x: 10, y: 20 }, { x: 50, y: 50 }, 1.5), { x: -10, y: 5 });
  assert.deepEqual(hud.stellarZoomedPointV1({ x: 10, y: 20 }, { x: 50, y: 50 }, 1), { x: 10, y: 20 });
  const map = fs.readFileSync("app/game/GalaxyMapPanel.tsx", "utf8");
  assert.match(map, /data-stellar-chart-frame/);
  assert.match(map, /stellarChartLayoutCachedV1\(\{\s+fit: \{ stage: hudLayout, points: \[\.\.\.fitPoints/);
  assert.equal(hud.stellarChartFramingCachedV1({ stage: { width: 100, height: 100 }, points: [], occluders: [] }), hud.STELLAR_CHART_FRAMING_IDENTITY_V1);
  assert.match(map, /\[data-stellar-hud-bar\] > \*/, "the bar panels are measured as insets");
  assert.match(map, /\[data-stellar-drawer\]\[data-open="true"\]/, "open drawers are measured as insets");
  const drawer = fs.readFileSync("app/game/StellarAtlasDrawerV1.tsx", "utf8");
  assert.match(drawer, /aria-pressed=\{expanded\}/, "the bottom drawer height toggle is a pressed button");
});

test("the HUD stylesheet is a pure CSS module, as the Next production build requires", async () => {
  const require = createRequire(import.meta.url);
  const postcss = require("postcss");
  const localByDefault = require("next/dist/compiled/postcss-modules-local-by-default");
  const file = "app/game/StellarAtlasHudV1.module.css";
  await postcss([localByDefault({ mode: "pure" })]).process(fs.readFileSync(file, "utf8"), { from: file });
});

test("portrait signals clear a target card even beyond the usual label offsets", () => {
  const occluders = [
    { left: 12, right: 308, top: 70, bottom: 194 },
    { left: 12, right: 308, top: 571, bottom: 828 },
  ];
  const marker = { id: "pelagos", x: 64, y: 84, width: 168, height: 44, compactWidth: 44 };
  const input = { stage: { width: 320, height: 844 }, framing: { scale: 1, x: 0, y: 0 },
    zoom: 1, nodes: [], markers: [marker], occluders };
  const layout = hud.stellarLabelLayoutV1(input);
  assert.equal(layout.collisions, 0);
  assert.equal(layout.placements.pelagos.compact, true);
  assert.equal(hud.stellarLabelNeedsLeaderV1(layout.placements.pelagos), true);
  assert.ok(layout.rects[0].rect.bottom < occluders[1].top);
  assert.equal(hud.stellarLabelLayoutV1({ ...input, occluders: [] }).placements.pelagos.dy, 0);
  const covered = [{ left: 0, top: 0, right: 320, bottom: 844 }];
  assert.ok(hud.stellarLabelLayoutV1({ ...input, occluders: covered }).collisions > 0);
});

test("the route to Naraka stays reachable below a stacked navigation bar and zoom strip", () => {
  const occluders = [
    { left: 0, right: 320, top: 0, bottom: 194 },
    { left: 12, right: 290, top: 198, bottom: 246 },
    { left: 12, right: 308, top: 590, bottom: 828 },
  ];
  const sector = { id: "naraka", x: 50, y: 18, width: 168, compactWidth: 135, anchor: 33, height: 64, locked: false };
  const layout = hud.stellarLabelLayoutV1({ stage: { width: 320, height: 844 }, framing: { scale: 1, x: 0, y: 0 },
    zoom: 1, nodes: [sector], markers: [], occluders, preferCompact: true });
  assert.equal(layout.collisions, 0);
  assert.ok(layout.rects[0].rect.top > 246);
  assert.ok(layout.rects[0].rect.bottom < 590);
  assert.ok(hud.stellarLabelNeedsLeaderV1(layout.placements.naraka));
});
