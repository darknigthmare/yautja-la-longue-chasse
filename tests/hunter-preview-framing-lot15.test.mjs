import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
// Run the actual preview's elements and measurement lifecycle. The browser
// proof separately checks real layout, image loading and clipping.
const bundle = await build({
  stdin: { contents: [
    'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
    'export { defaultSave } from "./app/game/save.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export * from "./app/game/userHunterVariants.ts";',
    'export * from "./app/game/hunterRig.ts";',
    'export * from "./app/game/hunterRigPreviewFraming.ts";',
    'export { begin, flush, reset, cleanups, effects } from "react";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
  jsx: "automatic", plugins: [{ name: "preview-measurement-boundary", setup(builder) {
    builder.onResolve({ filter: /^react(?:\/jsx-runtime)?$/ }, args => ({ path: args.path, namespace: "preview-hooks" }));
    builder.onLoad({ filter: /.*/, namespace: "preview-hooks" }, args => ({ loader: "js", contents: args.path === "react" ? `
      let slots=[], cursor=0; export let effects=[], cleanups=[];
      export const begin=()=>{cursor=0};
      export const reset=()=>{for(const cleanup of cleanups)cleanup?.();slots=[];cursor=0;effects=[];cleanups=[]};
      export const flush=()=>{const pending=effects;effects=[];for(const effect of pending)cleanups.push(effect())};
      export const useMemo=fn=>fn();
      export const useId=()=>"preview-boundary-id";
      export function useRef(value){const index=cursor++;return slots[index]??=( {current:value} );}
      export function useState(initial){const index=cursor++;if(!(index in slots))slots[index]=typeof initial==='function'?initial():initial;
        return [slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value}];}
      export function useEffect(effect,deps){const index=cursor++;const old=slots[index];
        if(!old||deps.some((value,i)=>!Object.is(value,old[i]))){slots[index]=deps;effects.push(effect);}}
    ` : 'export const Fragment="fragment"; export const jsx=(type,props,key)=>({type,props,key}); export const jsxs=jsx;' }));
  } }],
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...nodes(tree.props?.children)];
}
const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
function matrix(css) {
  if (!css) return identity;
  const q = css.match(/matrix\(([^)]+)\)/);
  assert.ok(q, css);
  const [a, b, c, d, x, y] = q[1].split(",").map(Number);
  const translation = css.match(/translate\(([-\d.e]+)%, ([-\d.e]+)%\)/);
  return { a, b, c, d, e: x + (translation ? Number(translation[1]) * 256 / 100 : 0),
    f: y + (translation ? Number(translation[2]) * 384 / 100 : 0) };
}
function sourceMatrix(tree, slot, visual) {
  const wrapper = nodes(tree).find(node => node.props?.["data-rig-placement"] === slot);
  assert.ok(wrapper, slot);
  const img = nodes(wrapper).find(node => node.type === "img");
  const s = img.props.style;
  return api.multiplyAffine(matrix(wrapper.props.style.transform), {
    a: parseFloat(s.width) * 256 / 100 / visual.width, b: 0, c: 0,
    d: parseFloat(s.height) * 384 / 100 / visual.height,
    e: parseFloat(s.left) * 256 / 100, f: parseFloat(s.top) * 384 / 100,
  });
}
function mounted(props, viewport) {
  api.reset();
  const observers = [];
  const previous = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.disconnected = true; }
  };
  let tree;
  const element = { clientWidth: viewport.width, clientHeight: viewport.height };
  const render = () => { api.begin(); tree = api.HunterRigPreview(props); return tree; };
  try {
    render();
    if (tree.props.ref) tree.props.ref.current = element;
    api.flush(); render();
  } finally { globalThis.ResizeObserver = previous; }
  return { get tree() { return tree; }, observers, render, resize(width, height) {
    element.clientWidth = width; element.clientHeight = height;
    for (const observer of observers) observer.callback([{ contentRect: { width, height } }]);
    return render();
  } };
}
function previewFor(id, facing, viewport, overrides = {}) {
  const save = api.defaultSave("2026-12-05T08:00:00.000Z");
  const entry = api.producedArsenalById(id);
  const binding = entry.binding;
  return { ...mounted({
    armorId: save.loadout.armorId, weaponIds: binding.kind === "weapon" ? [binding.id] : [],
    gearIds: binding.kind === "gear" ? [binding.id] : [],
    size: "100%", framing: "contain", facing, bladesExtended: true, ...overrides,
    appearance: { ...save.appearance, ...overrides.appearance, producedArsenalSelections: { [binding.id]: id } },
  }, viewport), entry, visual: api.producedArsenalEntryVisual(entry) };
}
function assertNativeContained(tree, entry, visual, viewport) {
  const camera = nodes(tree).find(node => node.props?.["data-hunter-rig-camera"] !== undefined);
  // The baseline has no presentation camera: a 256×384 rig fills its declared width.
  const presentation = camera ? matrix(camera.props.style.transform)
    : { ...identity, a: viewport.width / 256, d: viewport.width / 256 };
  const slot = entry.binding.kind === "gear" ? `produced-gear-${entry.binding.id}`
    : entry.binding.id === "plasma-caster" ? "produced-caster"
    : entry.binding.id === "wrist-cannon" ? "produced-wrist-cannon"
    : entry.binding.id === "wristblades" ? `produced-wristblades-${visual.id}`
    : `produced-weapon-${entry.binding.id}`;
  const q = api.multiplyAffine(presentation, sourceMatrix(tree, slot, visual));
  // Full PNG corners, including faint alpha/fringes and transparent margins.
  for (const source of [{x:0,y:0},{x:visual.width,y:0},{x:visual.width,y:visual.height},{x:0,y:visual.height}]) {
    const p = api.transformPoint(q, source);
    assert.ok(p.x >= -1e-5 && p.x <= viewport.width + 1e-5 && p.y >= -1e-5 && p.y <= viewport.height + 1e-5,
      `${entry.id}: native corner (${p.x}, ${p.y}) outside ${viewport.width}×${viewport.height}`);
  }
}

test("LOT15 long equipped native weapons remain whole in narrow and short preview frames on both sides", () => {
  for (const id of ["bad-blood-deluxe-sword-neca", "bad-blood-ultimate-spear-neca", "viking-battle-axe-phg", "valkyrie-norse-hammer-phg"])
    for (const facing of [-1, 1]) for (const viewport of [{width:240,height:320}, {width:300,height:450}, {width:420,height:260}]) {
      const {tree,entry,visual} = previewFor(id, facing, viewport);
      assertNativeContained(tree, entry, visual, viewport);
    }
});

test("LOT15 resizing the actual preview recalculates its camera instead of clipping the native weapon", () => {
  const view = previewFor("bad-blood-ultimate-spear-neca", -1, {width:420,height:600});
  const tree = view.resize(180, 240);
  assertNativeContained(tree, view.entry, view.visual, {width:180,height:240});
  assert.equal(view.observers.length, 1);
  api.reset();
  assert.equal(view.observers[0].disconnected, true);
});

test("user-reference body parts stay inside the inspection camera through all six poses without changing scene registration", () => {
  const viewport = { width: 240, height: 320 };
  for (const variant of api.USER_HUNTER_VARIANTS) for (const facing of [-1, 1])
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) {
    const save = api.defaultSave("2026-12-05T08:00:00.000Z");
    const appearance = api.selectUserHunterVariant(save.appearance, variant.id);
    const props = { appearance, armorId: save.loadout.armorId, weaponIds: [], facing, pose,
      phase: .34, speed: 240, verticalVelocity: pose === "fall" ? 280 : 0, extractionProgress: .5 };
    const actor = mounted(props, viewport).tree;
    const framed = mounted({ ...props, size: "100%", framing: "contain" }, viewport).tree;
    const camera = nodes(framed).find(node => node.props?.["data-hunter-rig-camera"] !== undefined);
    assert.ok(camera, variant.id);
    assert.equal(framed.props["data-user-variant"], variant.id);
    for (const part of api.userHunterVariantParts(appearance)) {
      const slot = `user-variant-${part.slot}`;
      const rawLayer = nodes(actor).find(node => node.props?.["data-rig-placement"] === slot);
      const layer = nodes(framed).find(node => node.props?.["data-rig-placement"] === slot);
      assert.deepEqual(layer.props.style, rawLayer.props.style, `${variant.id}:${slot}: camera leaves the actor transform intact`);
      const img = nodes(layer).find(node => node.type === "img");
      const style = img.props.style;
      const rectangle = { x: parseFloat(style.left) * 256 / 100, y: parseFloat(style.top) * 384 / 100,
        width: parseFloat(style.width) * 256 / 100, height: parseFloat(style.height) * 384 / 100 };
      const q = api.multiplyAffine(matrix(camera.props.style.transform), matrix(layer.props.style.transform));
      const contained = api.transformHunterPreviewBounds(rectangle, q);
      assert.ok(contained.x >= -1e-4 && contained.y >= -1e-4
        && contained.x + contained.width <= viewport.width + 1e-4
        && contained.y + contained.height <= viewport.height + 1e-4, `${variant.id}:${pose}:${slot}`);
    }
  }
});

test("every complete user-reference and series03 cannon fits its own character preview at the authored size", () => {
  const entries = api.PRODUCED_ARSENAL.filter(entry => (entry.id.startsWith("user-ref") || entry.id.startsWith("user-series03-"))
    && entry.binding.id === "plasma-caster");
  assert.ok(entries.length > 0);
  for (const entry of entries) for (const facing of [-1, 1]) for (const viewport of [{ width: 180, height: 260 }, { width: 384, height: 576 }]) {
    const variant = api.USER_HUNTER_VARIANTS.find(item => item.weaponEntryIds.includes(entry.id));
    const appearance = api.selectUserHunterVariant(api.defaultSave().appearance, variant.id);
    const view = previewFor(entry.id, facing, viewport, { appearance });
    assertNativeContained(view.tree, view.entry, view.visual, viewport);
    assert.equal(view.tree.props["data-user-variant"], variant.id);
  }
});

test("LOT15 every selected native model and paired piece fits, including belt gear and aimed firearms", () => {
  const viewport = {width:260,height:360};
  for (const entry of api.PRODUCED_ARSENAL) for (const facing of [-1, 1]) for (const aiming of [false, true]) {
    const view = previewFor(entry.id, facing, viewport, { aiming });
    for (const visual of [view.visual, ...entry.visuals.filter(item => item.role === "paired")]) {
      assertNativeContained(view.tree, entry, visual, viewport);
    }
  }
  for (const entry of api.PRODUCED_ARSENAL.filter(item => item.binding.kind === "gear")) {
    const view = previewFor(entry.id, -1, viewport, { gearIds: ["motion-sensor", entry.binding.id] });
    assertNativeContained(view.tree, entry, view.visual, viewport);
  }
});

test("LOT15 a folded or coiled carried model is measured from the actual displayed state", () => {
  const viewport = {width:210,height:290};
  for (const id of ["kwei-combi-sword-neca", "dek-whip-neca"]) for (const facing of [-1, 1]) {
    const view = previewFor(id, facing, viewport, { pose: "climb" });
    const state = view.entry.binding.id === "whip" ? "coiled" : "folded";
    const visual = api.producedArsenalEntryVisual(view.entry, state);
    assertNativeContained(view.tree, view.entry, visual, viewport);
  }
});

test("LOT15 framing composes the optional body study without stretching the camera or losing equipment", () => {
  const viewport = {width:240,height:340};
  for (const facing of [-1, 1]) {
    const view = previewFor("bad-blood-ultimate-spear-neca", facing, viewport, {
      appearance: {bodyMorphId:"super",bodyBuildIdV180:"colossal"}, previewBodyBuildV186:true,
    });
    assertNativeContained(view.tree, view.entry, view.visual, viewport);
    assert.equal(view.tree.props.style.transform, undefined, "study is inside the fitted camera, not on the viewport");
    assert.equal(view.tree.props["data-rig-frame-ready"], "true");
  }
});

test("LOT15 default scene actors retain raw registration, dimensions and ground origin without an observer", () => {
  const viewport = {width:300,height:450};
  const save = api.defaultSave("2026-12-05T08:00:00.000Z");
  for (const id of ["bad-blood-deluxe-sword-neca", "ahab-spear", "broken-tusk-rifle-neca"]) for (const facing of [-1, 1]) {
    const entry = api.producedArsenalById(id), visual = api.producedArsenalEntryVisual(entry);
    const input = {appearance:{...save.appearance,producedArsenalSelections:{[entry.binding.id]:id}},
      armorId:save.loadout.armorId,weaponIds:[entry.binding.id],size:92,facing,pose:"run",phase:.37};
    const actor = mounted(input, viewport);
    assert.equal(actor.observers.length, 0);
    assert.equal(actor.tree.props.style.width, 92);
    assert.equal(actor.tree.props.style.aspectRatio, "2 / 3");
    assert.equal(actor.tree.props.style.overflow, "visible");
    assert.equal(actor.tree.props.style.transform, undefined);
    assert.equal(nodes(actor.tree).some(node=>node.props?.["data-hunter-rig-camera"]!==undefined), false);
    const actorMatrix = sourceMatrix(actor.tree, `produced-weapon-${entry.binding.id}`, visual);
    const inspector = mounted({...input,framing:"contain",size:"100%"}, viewport);
    assert.deepEqual(sourceMatrix(inspector.tree, `produced-weapon-${entry.binding.id}`, visual), actorMatrix);
    const before = structuredClone(input.appearance);
    inspector.render();
    assert.deepEqual(input.appearance, before, "camera is not saved into appearance or model calibration");
  }
});

test("LOT15 zero-sized or hidden frames stay unready, recover on resize and never emit invalid transforms", () => {
  const view = previewFor("bad-blood-ultimate-spear-neca", 1, {width:0,height:0});
  assert.equal(view.tree.props["data-rig-frame-ready"], "false");
  let camera = nodes(view.tree).find(node => node.props?.["data-hunter-rig-camera"] !== undefined);
  assert.equal(camera.props.style.visibility, "hidden");
  assert.equal(camera.props.style.transform, undefined);
  const visible = view.resize(280, 400);
  assert.equal(visible.props["data-rig-frame-ready"], "true");
  assertNativeContained(visible, view.entry, view.visual, {width:280,height:400});
  const hidden = view.resize(0, 0);
  assert.equal(hidden.props["data-rig-frame-ready"], "false");
  camera = nodes(hidden).find(node => node.props?.["data-hunter-rig-camera"] !== undefined);
  assert.equal(camera.props.style.transform, undefined);
});

test("LOT15 the pure camera contains negative bounds with one uniform scale and rejects unusable sizes", () => {
  const bounds = Object.freeze({x:-130,y:-45,width:520,height:475});
  const viewport = Object.freeze({width:208,height:290});
  const camera = api.containHunterPreview(bounds, viewport);
  assert.ok(camera); assert.equal(camera.a, camera.d); assert.equal(camera.b, 0); assert.equal(camera.c, 0);
  const fitted = api.transformHunterPreviewBounds(bounds, camera);
  assert.ok(fitted.x >= 12 - 1e-9 && fitted.y >= 12 - 1e-9);
  assert.ok(fitted.x + fitted.width <= viewport.width - 12 + 1e-9);
  assert.ok(fitted.y + fitted.height <= viewport.height - 12 + 1e-9);
  for (const invalid of [null,{width:0,height:10},{width:24,height:100},{width:100,height:NaN},{width:Infinity,height:100}])
    assert.equal(api.containHunterPreview(bounds, invalid), null);
  assert.equal(api.containHunterPreview({...bounds,width:0}, viewport), null);
  assert.equal(api.containHunterPreview(bounds, viewport, -1), null);
});
