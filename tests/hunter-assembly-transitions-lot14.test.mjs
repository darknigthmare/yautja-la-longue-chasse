import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
// Execute the production select handlers with a minimal element/hook harness.
// Interactive React rendering is verified separately by the LOT14 browser run.
const { outputFiles } = await build({
  stdin: { contents: [
    'export { default as Forge } from "./app/game/HunterAssembliesForgeV188.tsx";',
    'export { selectSection } from "react";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
  jsx: "automatic", loader: { ".css": "empty" },
  plugins: [{ name: "assembly-handler-harness", setup(builder) {
    builder.onLoad({ filter: /\.css$/ }, () => ({ loader: "js", contents: "export default {};" }));
    builder.onResolve({ filter: /^react(?:\/jsx-runtime)?$/ }, args => ({ path: args.path, namespace: "handler-harness" }));
    builder.onLoad({ filter: /.*/, namespace: "handler-harness" }, args => ({ loader: "js", contents: args.path === "react"
      ? 'let section="caster"; export const selectSection=value=>{section=value}; export const useState=()=>[section,selectSection];'
      : 'export const Fragment="fragment"; export const jsx=(type,props,key)=>({type,props,key}); export const jsxs=jsx;' }));
  } }],
});
const ui = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const { outputFiles: coreOutput } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterAssembliesV188.ts";',
    'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(coreOutput[0].text).toString("base64"));

const caster = {
  baseId: "authored-shoulder-base", articulationIds: ["authored-joint", "caster-articulation-3"],
  cannonSegmentIds: ["authored-barrel", "caster-cannon-3"], mountSide: "left",
  colors: { base: "#123456", articulation: "#abcdef", cannon: "#443322", energy: "#00ffcc" },
};
const backpack = {
  modelId: "field-pack", state: "open", colors: { shell: "#112233", lid: "#334455", straps: "#556677", interior: "#778899" },
  contents: { main: [{ itemId: "authored-medicomp", kind: "medicomp" }, { itemId: "authored-trap", kind: "trap" }],
    side: [{ itemId: "authored-cell", kind: "cell" }] },
};
const assemblies = {
  caster, backpack,
  wristblades: [{ side: "right", housingId: "authored-housing", bladeIds: ["authored-blade"], bladeStaggerMs: [35] }],
  triLaser: { color: "#ff4433", dotColors: [null, "#00ff00", null] },
  belt: { beltId: "authored-belt", items: [{ mount: "back", kind: "combistick", itemId: "stored-combistick" }], colors: { strap: "#443322" } },
  dreadColors: { hair: "#223344", ornament: "#bbaa55", tips: "#000011", ornamentOverrides: { "3": "#ccddee" } },
  maskAttachments: [{ socket: "brow", attachmentId: "teeth-row", color: "#ccddee" }],
};

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...nodes(tree.props?.children)];
}
function changeSelect(section, label, value, source = assemblies) {
  ui.selectSection(section);
  let next = source;
  const tree = ui.Forge({ assemblies: source, onChange: changed => { next = changed; } });
  const control = nodes(tree).find(node => node.type === "label"
    && (Array.isArray(node.props.children) ? node.props.children[0] : node.props.children)?.trim() === label);
  assert.ok(control, `production label ${label}`);
  const select = nodes(control).find(node => node.type === "select");
  assert.ok(select, `production select ${label}`);
  select.props.onChange({ target: { value: String(value) } });
  return next;
}

test("LOT14 switching caster shoulder preserves the authored base, parts and colours", () => {
  const before = structuredClone(assemblies);
  const next = changeSelect("caster", "Montage", "right");
  assert.deepEqual(next.caster, { ...caster, mountSide: "right" });
  assert.strictEqual(next.backpack, backpack);
  assert.deepEqual(assemblies, before);
});

test("LOT14 caster count controls retain authored part prefixes without new ID collisions", () => {
  const larger = changeSelect("caster", "Articulations", 3);
  assert.deepEqual(larger.caster.articulationIds.slice(0, 2), caster.articulationIds);
  assert.equal(new Set(larger.caster.articulationIds).size, 3);
  assert.strictEqual(larger.caster.cannonSegmentIds, caster.cannonSegmentIds);
  const longer = changeSelect("caster", "Segments de canon", 4, larger);
  assert.deepEqual(longer.caster.cannonSegmentIds.slice(0, 2), caster.cannonSegmentIds);
  assert.equal(new Set(longer.caster.cannonSegmentIds).size, 4);
  assert.strictEqual(longer.caster.colors, caster.colors);
  assert.deepEqual(changeSelect("caster", "Articulations", 1, longer).caster.articulationIds, ["authored-joint"]);
  assert.deepEqual(changeSelect("caster", "Segments de canon", 1, longer).caster.cannonSegmentIds, ["authored-barrel"]);
});

test("LOT14 backpack model changes retain colours, allowed opening and same-compartment contents", () => {
  const before = structuredClone(assemblies);
  const next = changeSelect("pack", "Modèle", "survival-pack");
  assert.deepEqual(next.backpack, { ...backpack, modelId: "survival-pack", contents: { main: backpack.contents.main } });
  assert.strictEqual(next.caster, caster);
  assert.deepEqual(assemblies, before);
});

const sameOtherAssemblies = (next, key, source = assemblies) => {
  for (const [field, value] of Object.entries(source)) {
    if (field !== key) assert.strictEqual(next[field], value, `${field} retains its authored data`);
  }
};

test("LOT14 a new caster receives defaults and clearing its mount removes only that override", () => {
  const created = api.setCasterMountV188(undefined, "right");
  assert.deepEqual(created, { caster: { baseId: "caster-base", articulationIds: ["caster-articulation-1"],
    cannonSegmentIds: ["caster-cannon-1"], mountSide: "right" } });
  assert.deepEqual(api.validateAssembliesV188(created), []);
  const next = changeSelect("caster", "Montage", "");
  assert.equal(next.caster, undefined);
  sameOtherAssemblies(next, "caster");
  assert.equal(api.setCasterMountV188(created, ""), undefined);
  assert.equal(api.setCasterMountV188(undefined, ""), undefined);
});

test("LOT14 caster controls reject invalid inputs and leave unchanged configurations intact", () => {
  for (const side of ["middle", "none", undefined, null, 0]) {
    assert.strictEqual(api.setCasterMountV188(assemblies, side), assemblies);
  }
  assert.strictEqual(api.setCasterMountV188(assemblies, "left"), assemblies);
  for (const [part, invalid] of [["articulationIds", [0, -1, 4, 1.5, NaN, Infinity, "2", null]],
    ["cannonSegmentIds", [0, -1, 5, 1.5, NaN, Infinity, "2", null]]]) {
    for (const count of invalid) assert.strictEqual(api.setCasterPartCountV188(assemblies, part, count), assemblies);
    assert.strictEqual(api.setCasterPartCountV188(assemblies, part, 2), assemblies);
    assert.equal(api.setCasterPartCountV188(undefined, part, 2), undefined);
  }
  for (const part of ["baseId", "colors", "", undefined, null]) {
    assert.strictEqual(api.setCasterPartCountV188(assemblies, part, 1), assemblies);
  }
});

test("LOT14 every supported caster length preserves the retained prefix and unrelated assemblies", () => {
  for (const [part, max] of [["articulationIds", 3], ["cannonSegmentIds", 4]]) {
    for (let count = 1; count <= max; count++) {
      const before = structuredClone(assemblies);
      const next = api.setCasterPartCountV188(assemblies, part, count);
      assert.equal(next.caster[part].length, count);
      assert.deepEqual(next.caster[part].slice(0, Math.min(2, count)), caster[part].slice(0, count));
      assert.equal(new Set(next.caster[part]).size, count);
      assert.equal(next.caster.baseId, caster.baseId);
      assert.equal(next.caster.mountSide, caster.mountSide);
      assert.strictEqual(next.caster.colors, caster.colors);
      sameOtherAssemblies(next, "caster");
      assert.deepEqual(api.validateAssembliesV188(next), []);
      assert.deepEqual(api.normalizeAssembliesV188(next), next);
      assert.deepEqual(assemblies, before);
    }
  }
});

test("LOT14 backpack changes enforce destination types and capacities without relocating contents", () => {
  const source = { ...assemblies, backpack: { ...backpack, modelId: "survival-pack", contents: { main: [
    { itemId: "medicomp", kind: "medicomp" }, { itemId: "injector", kind: "injector" },
    { itemId: "tool", kind: "tool" }, { itemId: "cell", kind: "cell" },
  ] } } };
  const before = structuredClone(source);
  assert.deepEqual(api.validateAssembliesV188(source), []);
  const changed = api.setBackpackModelV188(source, "field-pack");
  assert.deepEqual(changed.backpack.contents, { main: [source.backpack.contents.main[0], source.backpack.contents.main[2]] });
  assert.equal(changed.backpack.contents.side, undefined, "no invented move into another compartment");
  assert.strictEqual(changed.backpack.colors, backpack.colors);
  assert.deepEqual(api.validateAssembliesV188(changed), []);
  sameOtherAssemblies(changed, "backpack");
  assert.deepEqual(source, before);
  const full = { ...source, backpack: { ...source.backpack, contents: { main: [1, 2, 3, 4].map(n => ({ itemId: `tool-${n}`, kind: "tool" })) } } };
  const resized = api.setBackpackModelV188(full, "field-pack");
  assert.deepEqual(resized.backpack.contents.main.map(item => item.itemId), ["tool-1", "tool-2", "tool-3"]);
  assert.deepEqual(api.validateAssembliesV188(resized), []);
});

test("LOT14 non-opening backpacks close while retaining colours, and none clears only the backpack", () => {
  const closed = changeSelect("pack", "Modèle", "trophy-frame");
  assert.deepEqual(closed.backpack, { ...backpack, modelId: "trophy-frame", state: "closed", contents: {} });
  sameOtherAssemblies(closed, "backpack");
  const next = changeSelect("pack", "Modèle", "none");
  assert.equal(next.backpack, undefined);
  sameOtherAssemblies(next, "backpack");
  assert.equal(api.setBackpackModelV188({ backpack }, "none"), undefined);
  assert.equal(api.setBackpackModelV188(undefined, "none"), undefined);
  const created = api.setBackpackModelV188(undefined, "field-pack");
  assert.deepEqual(created, { backpack: { modelId: "field-pack", state: "closed", contents: {} } });
});

test("LOT14 unchanged or unknown backpack choices preserve the original draft", () => {
  assert.strictEqual(api.setBackpackModelV188(assemblies, "field-pack"), assemblies);
  for (const model of ["unknown", "", undefined, null, 0]) {
    assert.strictEqual(api.setBackpackModelV188(assemblies, model), assemblies);
  }
  for (const model of api.BACKPACK_MODELS_V188) {
    const changed = api.setBackpackModelV188(assemblies, model.id);
    assert.deepEqual(api.validateAssembliesV188(changed), []);
    assert.deepEqual(api.normalizeAssembliesV188(changed), changed);
  }
});

test("LOT14 real UI assembly edits survive the look transition and save round-trip without changing inventory", () => {
  const save = api.defaultSave();
  const transitions = [
    changeSelect("caster", "Montage", "right"),
    changeSelect("caster", "Articulations", 3),
    changeSelect("caster", "Segments de canon", 4),
    changeSelect("caster", "Montage", ""),
    changeSelect("pack", "Modèle", "survival-pack"),
    changeSelect("pack", "Modèle", "trophy-frame"),
    changeSelect("pack", "Modèle", "none"),
  ];
  for (const changed of transitions) {
    const appearance = api.applyHunterLookChoice(save.appearance, "assembliesV188", changed);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance })));
    assert.deepEqual(restored.appearance.assembliesV188, changed);
    assert.deepEqual(restored.loadout, save.loadout);
    assert.deepEqual(restored.inventory, save.inventory);
    assert.deepEqual(restored.profile, save.profile);
  }
});
