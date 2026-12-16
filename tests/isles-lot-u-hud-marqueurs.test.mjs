// ISLES-LOT-U · world markers of the labels layer: kept whole in the safe frame, off the fixed HUD panels, merged by kind,
// and an off-screen biomask state shown as a chevron on the frame (never a cut word).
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

/** The Calder 4.1 frame at 960×540: top bar, mission cards bottom-left, stat block bottom-centre, drawer rail right. */
const PANELS = [{left: 530, top: 440, right: 740, bottom: 528}, {left: 10, top: 368, right: 452, bottom: 508}, {left: 884, top: 160, right: 950, bottom: 380}];
const options = (extra = {}) => ({...M.ISLES_HUD_MARKERS_V1, width: 960, height: 540, top: 40, panels: PANELS,
  widthOf: text => text.length * 8.4 + 30, ...extra});
const mark = (id, x, y, extra = {}) => ({id, text: "Fouille", tone: "state-searching", x, y, visible: true, edge: true, group: "state-searching|Fouille", ...extra});
const boxOf = (label, o) => { const w = o.widthOf(label.text, label.tone); return {left: label.x - w / 2, top: label.y - o.labelHeight, right: label.x + w / 2, bottom: label.y}; };
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test("the marker tokens are frozen numbers", () => {
  assert.ok(Object.isFrozen(M.ISLES_HUD_MARKERS_V1));
  for (const [key, value] of Object.entries(M.ISLES_HUD_MARKERS_V1)) assert.ok(Number.isFinite(value) && value >= 0, key);
});

test("a label near the left edge stays whole inside the safe frame (no « ILLE »)", () => {
  const o = options(), out = M.layoutIslesWorldMarkersV1([mark("a", 12, 100, {edge: false})], o);
  assert.equal(out.labels.length, 1);
  const box = boxOf(out.labels[0], o);
  assert.ok(box.left >= o.margin, "left " + box.left);
  assert.ok(box.top >= o.top, "under the top bar");
});

test("an off-screen state becomes a chevron on the frame, pointing toward it, never a label", () => {
  const o = options(), out = M.layoutIslesWorldMarkersV1([mark("a", -200, 200, {visible: false})], o);
  assert.equal(out.labels.length, 0);
  assert.equal(out.edges.length, 1);
  const edge = out.edges[0];
  assert.equal(edge.text, "", "a single chevron carries no word");
  assert.ok(Math.abs(edge.x - (o.margin + o.edgeSize / 2)) < 1e-6, "on the left side of the frame");
  assert.ok(Math.abs(Math.abs(edge.angle) - 180) < 30, "points left: " + edge.angle);
});

test("a non-edge mark off screen is dropped", () => {
  const out = M.layoutIslesWorldMarkersV1([{id: "n", text: "Le Banquier", tone: "human", x: -50, y: 200, visible: false}], options());
  assert.equal(out.labels.length + out.edges.length, 0);
});

test("chevrons slide along the side off the panels (mission cards bottom-left)", () => {
  const o = options(), out = M.layoutIslesWorldMarkersV1([mark("a", -300, 430, {visible: false})], o);
  const e = out.edges[0], half = o.edgeSize / 2, box = {left: e.x - half, top: e.y - half, right: e.x + half, bottom: e.y + half};
  for (const p of PANELS) assert.ok(!overlaps(box, p), "chevron over a panel " + JSON.stringify(p));
  assert.ok(e.y >= o.top && e.y <= o.height - o.margin);
});

test("a label over the stat block is moved off it or hidden, never drawn on it", () => {
  const o = options(), out = M.layoutIslesWorldMarkersV1([mark("a", 600, 530)], o);
  for (const label of out.labels) for (const p of PANELS) assert.ok(!overlaps(boxOf(label, o), p), "label over a panel");
  assert.equal(out.labels.length + out.hidden.length, 1);
});

test("close states of the same kind merge into one label with a count; different kinds do not", () => {
  const out = M.layoutIslesWorldMarkersV1([mark("a", 400, 200), mark("b", 420, 210), mark("c", 430, 190),
    mark("d", 410, 205, {text: "Engagé", tone: "state-alerted", group: "state-alerted|Engagé"})], options());
  const fouille = out.labels.filter(l => l.tone === "state-searching");
  assert.equal(fouille.length, 1);
  assert.equal(fouille[0].count, 3);
  assert.equal(fouille[0].text, "Fouille ×3");
  assert.equal(out.labels.filter(l => l.tone === "state-alerted").length, 1);
});

test("chevrons of the same kind on the same side merge with a count", () => {
  const out = M.layoutIslesWorldMarkersV1([mark("a", -100, 200, {visible: false}), mark("b", -120, 215, {visible: false}),
    mark("c", 1200, 260, {visible: false})], options());
  assert.equal(out.edges.length, 2);
  const left = out.edges.find(e => e.x < 480);
  assert.equal(left.count, 2);
  assert.equal(left.text, "×2");
});

test("labels never overlap each other and the layout is deterministic", () => {
  const o = options({collapsePixels: 0});
  const marks = [mark("a", 300, 200), mark("b", 305, 205), mark("c", 310, 210), {id: "n", text: "Le Banquier", tone: "human", x: 300, y: 200, visible: true}];
  const one = M.layoutIslesWorldMarkersV1(marks, o), two = M.layoutIslesWorldMarkersV1(marks, o);
  assert.deepEqual(one, two);
  const boxes = one.labels.map(l => boxOf(l, o));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlaps(boxes[i], boxes[j]), `labels ${i} and ${j} overlap`);
});

test("collapseIslesMarksV1 keeps the first mark and never merges marks without a group", () => {
  const out = M.collapseIslesMarksV1([{id: 1, x: 0, y: 0}, {id: 2, x: 1, y: 1}, {id: 3, group: "g", x: 0, y: 0}, {id: 4, group: "g", x: 5, y: 0}], 10);
  assert.deepEqual(out.map(o => [o.mark.id, o.count]), [[1, 1], [2, 1], [3, 2]]);
});

test("a chevron slides past a rail of touching panels instead of bouncing between two of them", () => {
  const rail = [0, 1, 2, 3, 4].map(i => ({left: 884, top: 160 + i * 44, right: 950, bottom: 200 + i * 44}));
  const o = options({panels: rail}), e = M.layoutIslesWorldMarkersV1([mark("a", 1300, 250, {visible: false})], o).edges[0];
  const half = o.edgeSize / 2, box = {left: e.x - half, top: e.y - half, right: e.x + half, bottom: e.y + half};
  for (const p of rail) assert.ok(!overlaps(box, p), "chevron over a rail tab at y " + e.y);
});

test("a chevron blocked one way along the side (rail, Bible, weapon down to the frame) slides the other way", () => {
  const panels = [[884, 162, 952, 202], [884, 206, 952, 246], [884, 250, 952, 290], [884, 294, 952, 334], [884, 338, 952, 378], [891, 428, 948, 456], [748, 466, 948, 528]]
    .map(([left, top, right, bottom]) => ({left, top, right, bottom}));
  const o = options({panels}), e = M.islesEdgePointV1(2000, 600, o), half = o.edgeSize / 2;
  const box = {left: e.x - half, top: e.y - half, right: e.x + half, bottom: e.y + half};
  for (const p of panels) assert.ok(!overlaps(box, p), "chevron over a panel at y " + e.y);
});
