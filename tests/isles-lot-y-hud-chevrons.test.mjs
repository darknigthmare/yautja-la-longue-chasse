// ISLES-LOT-Y · edge chevrons of the labels layer keep their distance from the labels, from each other and from the glyph rows
// of the visor: they slide along their side, and one without a free place is hidden, never drawn over another marker.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {test} from "node:test";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const kit = await build({stdin: {contents: [
  'export * from "./app/game/isles/hud/islesHudMarkerLayoutV1";',
  'export * from "./app/game/isles/hud/islesHudTokensV1";'].join("\n"), resolveDir: ".", loader: "ts"},
platform: "node", bundle: true, write: false, format: "cjs"});
const mod = {exports: {}};
new Function("exports", "module", "require", kit.outputFiles[0].text)(mod.exports, mod, require);
const M = mod.exports;

/** The Calder 4.1 frame at 960×540 (lot U), plus the two glyph rows of the visor (9 px from each side, centred, 61 px tall). */
const GLYPHS = [{left: 9, top: 239.5, right: 16, bottom: 300.5}, {left: 944, top: 239.5, right: 951, bottom: 300.5}];
const PANELS = [{left: 530, top: 440, right: 740, bottom: 528}, {left: 10, top: 368, right: 452, bottom: 508}, {left: 884, top: 160, right: 950, bottom: 380}, ...GLYPHS];
const options = (extra = {}) => ({...M.ISLES_HUD_MARKERS_V1, width: 960, height: 540, top: 40, panels: PANELS,
  widthOf: text => text.length * 8.4 + 30, ...extra});
const mark = (id, x, y, extra = {}) => ({id, text: "Fouille", tone: "state-searching", x, y, visible: true, edge: true, group: "state-searching|Fouille", ...extra});
const kinds = ["searching|Fouille", "alerted|Engagé", "wounded|Blessé"];
/** Off-screen mark `i` of a kind that never merges with its neighbours (three kinds in turn, each with its own group). */
const odd = (i, x, y) => { const [state, text] = kinds[i % 3].split("|"); return mark("m" + i, x, y, {visible: false, text, tone: "state-" + state, group: "state-" + state + "|" + text + i}); };
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const labelBox = (l, o) => { const w = o.widthOf(l.text, l.tone); return {left: l.x - w / 2, top: l.y - o.labelHeight, right: l.x + w / 2, bottom: l.y}; };
const edgeBox = (e, o) => ({left: e.x - o.edgeSize / 2, top: e.y - o.edgeSize / 2, right: e.x + o.edgeSize / 2, bottom: e.y + o.edgeSize / 2});
const grow = (r, d) => ({left: r.left - d, top: r.top - d, right: r.right + d, bottom: r.bottom + d});
/** Pairs of markers closer than the spacing, and markers over a panel. */
function clashes(out, o) {
  const boxes = [...out.labels.map(l => ({box: labelBox(l, o), edge: false})), ...out.edges.map(e => ({box: edgeBox(e, o), edge: true}))];
  let pairs = 0, overPanels = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const spaced = boxes[i].edge || boxes[j].edge ? o.edgeSpacing : 0;
    if (overlaps(grow(boxes[i].box, spaced), boxes[j].box)) pairs++;
  }
  for (const {box} of boxes) if (PANELS.some(p => overlaps(box, p))) overPanels++;
  return {pairs, overPanels};
}
/** A ring of 14 off-screen marks of different kinds all around and behind the hunter, and three labels near the left side. */
const RING = Array.from({length: 14}, (_, i) => { const a = i / 14 * 2 * Math.PI; return odd(i, 480 + Math.cos(a) * 900, 270 + Math.sin(a) * 600); });
const LABELS = [mark("l1", 40, 120, {edge: false}), mark("l2", 60, 200, {edge: false, text: "Le Banquier", tone: "human", group: undefined}), mark("l3", 930, 110, {edge: false, text: "Engagé", tone: "state-alerted", group: "state-alerted|Engagé"})];

test("the chevron spacing is a frozen token of 6 px", () => {
  assert.equal(M.ISLES_HUD_MARKERS_V1.edgeSpacing, 6);
  assert.ok(M.ISLES_HUD_MARKER_PANELS_V1.split(",").includes("[data-isles-hud-glyphs]"), "the glyph rows are panels");
});

test("without the lot Y spacing the dense ring clashes (the scene provokes the bug)", () => {
  const o = options({edgeSpacing: 0}), before = M.layoutIslesWorldMarkersV1([...LABELS, ...RING], options());
  // The ring itself: chevrons at their ray points, before any sliding, do touch.
  const raw = RING.map(m => M.islesEdgePointV1(m.x, m.y, o));
  let touching = 0;
  for (let i = 0; i < raw.length; i++) for (let j = i + 1; j < raw.length; j++) if (overlaps(edgeBox(raw[i], o), edgeBox(raw[j], o))) touching++;
  assert.ok(touching > 0, "the ring makes chevrons touch at their ray points");
  assert.ok(before.edges.length > 0);
});

test("in a dense ring, no chevron touches a label, another chevron or a panel", () => {
  const o = options(), out = M.layoutIslesWorldMarkersV1([...LABELS, ...RING], o);
  assert.deepEqual(clashes(out, o), {pairs: 0, overPanels: 0});
  assert.equal(out.labels.length + out.edges.length + out.hidden.length, LABELS.length + RING.length, "every mark is drawn or hidden");
  for (const e of out.edges) {
    const b = edgeBox(e, o);
    assert.ok(b.left >= o.margin - 1e-9 && b.right <= o.width - o.margin + 1e-9 && b.top >= o.top - 1e-9 && b.bottom <= o.height - o.margin + 1e-9, "inside the safe frame");
  }
});

test("labels keep their places; the chevron gives way", () => {
  const o = options(), alone = M.layoutIslesWorldMarkersV1(LABELS, o), withRing = M.layoutIslesWorldMarkersV1([...LABELS, ...RING], o);
  assert.deepEqual(withRing.labels, alone.labels);
});

test("a left chevron at mid-height slides off the glyph row of the visor", () => {
  const o = options({panels: GLYPHS}), out = M.layoutIslesWorldMarkersV1([mark("a", -300, 270, {visible: false})], o);
  assert.equal(out.edges.length, 1);
  assert.ok(!overlaps(edgeBox(out.edges[0], o), GLYPHS[0]), "chevron over the glyph row at y " + out.edges[0].y);
  assert.ok(Math.abs(Math.abs(out.edges[0].angle) - 180) < 10, "still points left");
});

test("two chevrons of different kinds at the same point are set apart by the spacing", () => {
  const o = options({panels: []}), out = M.layoutIslesWorldMarkersV1([odd(0, -300, 200), odd(1, -300, 200)], o);
  assert.equal(out.edges.length, 2);
  assert.ok(Math.abs(out.edges[0].y - out.edges[1].y) >= o.edgeSize + o.edgeSpacing, "gap " + Math.abs(out.edges[0].y - out.edges[1].y));
  assert.equal(out.edges[0].x, out.edges[1].x, "both on the left side");
});

test("a full side hides the extra chevrons (no mixed chip, no overlap)", () => {
  const o = options({panels: []}), many = Array.from({length: 20}, (_, i) => odd(i, -300, 270));
  const out = M.layoutIslesWorldMarkersV1(many, o);
  assert.ok(out.hidden.length > 0, "some are hidden");
  assert.equal(out.edges.length + out.hidden.length, 20);
  assert.ok(out.edges.every(e => e.count === 1 && e.text === ""), "no merge across kinds");
  assert.equal(clashes(out, o).pairs, 0);
  // Hidden first are the lowest-priority ones (the input order is the priority).
  assert.deepEqual(out.edges.map(e => e.id), many.slice(0, out.edges.length).map(m => m.id));
});

test("the layout stays deterministic", () => {
  const o = options(), marks = [...LABELS, ...RING];
  assert.deepEqual(M.layoutIslesWorldMarkersV1(marks, o), M.layoutIslesWorldMarkersV1(marks, o));
});

test("a chevron with no free place joins a touching chevron of its own kind (its count grows)", () => {
  // A side 104 px long (centres 63 to 167) holds two chevrons; the third of a kind already placed there merges, the third of another kind is hidden.
  const o = options({panels: [], height: 200, collapseEdgePixels: 0});
  const same = M.layoutIslesWorldMarkersV1([odd(0, -300, 100), odd(1, -300, 100), mark("s", -300, 100, {visible: false, group: odd(0, 0, 0).group})], o);
  assert.equal(same.hidden.length, 0);
  assert.equal(same.edges.reduce((n, e) => n + e.count, 0), 3);
  const joined = same.edges.find(e => e.count === 2);
  assert.ok(joined && joined.text === "×2" && joined.id === "m0");
  const other = M.layoutIslesWorldMarkersV1([odd(0, -300, 100), odd(1, -300, 100), odd(2, -300, 100)], o);
  assert.deepEqual(other.hidden, ["m2"]);
});
