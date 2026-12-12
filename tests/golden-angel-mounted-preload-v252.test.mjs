import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import { createElement } from "react";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const built = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterGoldenAngelScabbardV252';
  export * from './app/game/hunterFeralBackpackV253';
  export {hunterOfficialEquipmentAssetsV258, HUNTER_OFFICIAL_EQUIPMENT_V258, selectHunterOfficialEquipmentV258} from './app/game/hunterOfficialEquipmentV258';
  export {hunterWristComputerBlockedV258} from './app/game/hunterEquipmentReadinessV258';
  export {hunterLasershotAssetsV258} from './app/game/hunterOfficialEquipmentArsenalV258';
  export {hunterKneeGuardAssetsV259} from './app/game/hunterKneeGuardsV259';
  export {producedArsenalVisualFor} from './app/game/producedArsenal';
  export * from './app/game/hunterMountedPose';
  export * from './app/game/hunterMountedCarry';
  export * from './app/game/mountedGripHands';
  export * from './app/game/mountedBodyProfiles';
  export * from './app/game/userHunterMountAnimations';
  export {USER_HUNTER_VARIANTS, selectUserHunterVariant} from './app/game/userHunterVariants';
  export {transformPoint} from './app/game/hunterRig';
  export {defaultSave} from './app/game/save';
` }, bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", built.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const text = await readFile(root + "app/game/MountedHunterPreview.tsx", "utf8");
const source = ts.createSourceFile("MountedHunterPreview.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declaration = source.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "MountedHunterPreview");
assert.ok(declaration);
// Keep the actual component body, including its effect, status guard, cleanup
// and retry button. Only its export modifiers and JSX compilation are adapted
// so image completion and hook scheduling can be controlled deterministically.
const callable = ts.factory.updateFunctionDeclaration(declaration,
  declaration.modifiers?.filter(modifier => modifier.kind !== ts.SyntaxKind.ExportKeyword && modifier.kind !== ts.SyntaxKind.DefaultKeyword),
  declaration.asteriskToken, declaration.name, declaration.typeParameters, declaration.parameters, declaration.type, declaration.body);
const code = ts.transpileModule(ts.createPrinter().printNode(ts.EmitHint.Unspecified, callable, source), {
  compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const loaderCode = ts.transpileModule(await readFile(root + "app/game/systems/nativeImagePreloadV94.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const recoveryCode = ts.transpileModule(await readFile(root + "app/game/useHunterImageRecoveryV258.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const retained = m.goldenAngelScabbardSourcesV252();
const defaultAppearance = m.defaultSave("2026-12-08T00:00:00.000Z").appearance;
const selected = m.selectGoldenAngelScabbardV252(defaultAppearance, m.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0];

function descendants(value) {
  if (Array.isArray(value)) return value.flatMap(descendants);
  if (!value || typeof value !== "object") return [];
  return [value, ...descendants(value.props?.children)];
}
function harness(initialProps) {
  const states = [], memos = [], effects = [], requests = [], refreshes = [];
  let stateCursor = 0, memoCursor = 0, effectCursor = 0, pending = [], props = initialProps, tree;
  const Image = class {
    constructor() { requests.push(this); this.naturalWidth = 0; this.naturalHeight = 0; }
    decode() { return new Promise((resolve, reject) => { this.resolve = resolve; this.reject = reject; }); }
    removeAttribute() { this.detached = true; }
  };
  const loader = runInNewContext(`${loaderCode}\nexports`, {
    exports: {}, Image, AbortController, setTimeout, clearTimeout,
    fetch: async (src, options) => {
      refreshes.push({ src, options });
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
    },
  });
  const hooks = {
    useRef(initial) { return hooks.useState({ current: initial })[0]; },
    useState(initial) {
      const index = stateCursor++;
      if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
      return [states[index], update => { states[index] = typeof update === "function" ? update(states[index]) : update; }];
    },
    useMemo(calculate, dependencies) {
      const index = memoCursor++, previous = memos[index];
      if (!previous || dependencies.some((value, i) => !Object.is(value, previous.dependencies[i])))
        memos[index] = { dependencies, value: calculate() };
      return memos[index].value;
    },
    useEffect(effect, dependencies) {
      const index = effectCursor++, previous = effects[index];
      if (!previous || dependencies.some((value, i) => !Object.is(value, previous.dependencies[i]))) {
        pending.push(() => { previous?.cleanup?.(); effects[index] = { dependencies, cleanup: effect() }; });
      }
    },
  };
  const useHunterImageRecoveryV258 = runInNewContext(`${recoveryCode}\nexports.useHunterImageRecoveryV258`, {
    exports: {}, require: name => name === "react" ? hooks : loader,
  });
  const component = runInNewContext(`${code}\nMountedHunterPreview`, {
    ...m, ...loader, ...hooks, useHunterImageRecoveryV258,
    React: { createElement }, HunterRigPreview: "production-rig-placeholder", styles: {},
  });
  function render(next = props) {
    props = next; stateCursor = 0; memoCursor = 0; effectCursor = 0; pending = [];
    tree = component(props); for (const effect of pending) effect(); return tree;
  }
  render();
  return { requests, refreshes, render, get props() { return props; }, get tree() { return tree; },
    status: () => tree.props["data-mounted-status"],
    retry() { const button = descendants(tree).find(node => node.props?.["data-mounted-retry"]);
      assert.ok(button, "the production retry control must be available"); button.props.onClick(); render(); },
    unmount() { for (const effect of effects) effect.cleanup?.(); },
  };
}
function dimensions(props) {
  const result = new Map();
  for (const clip of props.mount.clips) for (const frame of clip.frames)
    for (const src of [frame.src, ...(frame.foregroundSrc ? [frame.foregroundSrc] : [])])
      result.set(src, { width: frame.width, height: frame.height });
  for (const visual of [retained.sheath, retained.sword]) result.set(visual.src, visual);
  for (const visual of m.feralBackpackAssetsV253(props.appearance)) result.set(visual.src, visual);
  for (const visual of m.hunterOfficialEquipmentAssetsV258(props.appearance, { gauntletVariantId: props.gauntletVariantId,
    blockGauntlet: m.hunterWristComputerBlockedV258(props.appearance, props.weaponIds ?? []) })) result.set(visual.src, visual);
  if (props.weaponIds?.includes("wristblades")) for (const visual of m.hunterLasershotAssetsV258(m.producedArsenalVisualFor(props.appearance, "wristblades")))
    result.set(visual.src, visual);
  for (const visual of m.mountedGripHandAssets(props.appearance)) result.set(visual.src, visual);
  for (const visual of m.mountedBodyProfileAssets(props.appearance)) result.set(visual.src, visual);
  const frame = m.solveMountedHunterPose({ appearance: props.appearance, anchors: props.mount.clips[0].frames[0].anchors,
    riderScale: props.mount.riderScale, canvasWidth: props.mount.frameWidth }).frame;
  for (const visual of m.mountedHunterCarryLayers(props.appearance, props.weaponIds, frame)) result.set(visual.src, visual.placement);
  return result;
}
async function finish(requests, props, fault, held = new Set()) {
  const sizes = dimensions(props);
  // The actual production loader admits only six decoders at once. Continue
  // draining its real queue, while explicitly holding any requested source.
  for (let pass = 0; pass < 100; pass++) {
    let completed = 0;
    for (const image of requests) {
      if (image.done || image.detached || held.has(image.src)) continue;
      const size = sizes.get(image.src); assert.ok(size, `unexpected image ${image.src}`);
      image.naturalWidth = size.width; image.naturalHeight = size.height; image.done = true; completed++;
      if (fault?.src === image.src && fault.kind === "missing") image.reject(new Error("controlled missing source"));
      else {
        if (fault?.src === image.src && fault.kind === "wrong-size") image.naturalWidth--;
        image.resolve();
      }
    }
    await new Promise(resolve => setImmediate(resolve));
    if (!completed && requests.every(image => image.done || image.detached || held.has(image.src))) break;
  }
}

test("the actual mounted preloader waits for the exact Golden images, retains their dimensions and does not reload on animation ticks", async () => {
  for (const body of ["native", "observations-spiked-tail"]) {
    const appearance = body === "native" ? selected : m.selectUserHunterVariant(selected, body);
    const h = harness({ mount, appearance, weaponIds: ["sword"], cycleMs: 0 });
    assert.equal(h.status(), "loading");
    assert.ok(h.requests.length <= 6, "initial decoding obeys the shared concurrency budget");
    await finish(h.requests, h.props, undefined, new Set([retained.sheath.src])); h.render();
    for (const visual of [retained.sheath, retained.sword]) assert.equal(h.requests.filter(image => image.src === visual.src).length, 1);
    assert.equal(h.status(), "loading", "the rider cannot be declared ready before the sheath completes");
    await finish(h.requests.filter(image => image.src === retained.sheath.src), h.props); h.render();
    assert.equal(h.status(), "ready");
    const count = h.requests.length;
    for (const cycleMs of [16, 33, 87, 120, 420]) {
      h.render({ ...h.props, cycleMs, appearance: { ...appearance }, mount: { ...mount } });
      assert.equal(h.status(), "ready"); assert.equal(h.requests.length, count, "frame/memo object changes cannot restart preload");
    }
    h.unmount();
  }
});

test("a missing or malformed Golden source blocks the actual mounted composition and its retry recovers without changing the saved selection", async () => {
  for (const visual of [retained.sheath, retained.sword]) for (const kind of ["missing", "wrong-size"]) {
    const before = JSON.stringify(selected), h = harness({ mount, appearance: selected, weaponIds: ["sword"] });
    await finish(h.requests, h.props, { src: visual.src, kind }); h.render();
    assert.equal(h.status(), "error", `${visual.id}/${kind}`);
    assert.equal(descendants(h.tree).some(node => node.props?.["data-mounted-pass"]), false,
      "the production status gate does not expose a partially loaded mounted rider");
    const previous = [...h.requests], start = h.requests.length;
    h.retry(); assert.equal(h.status(), "loading");
    await finish(h.requests, h.props); h.render(); assert.equal(h.status(), "ready");
    const retried = h.requests.slice(start);
    assert.equal(retried.filter(image => image.src === visual.src).length, 1);
    assert.ok(h.refreshes.some(request => request.src === visual.src && request.options.cache === "reload"),
      "retry refreshes the same source cache entry before decoding");
    assert.ok(previous.every(image => image.done), "all previous decoders settled before this explicit retry");
    assert.equal(descendants(h.tree).filter(node => node.props?.["data-mounted-pass"]).length, 3);
    assert.equal(JSON.stringify(selected), before, "load errors/retry cannot mutate appearance or inventory selections");
    h.unmount();
  }
});

test("removing the equipped sword cancels its pending preload and an old image completion cannot replace the new status", async () => {
  const h = harness({ mount, appearance: selected, weaponIds: ["sword"] });
  const old = [...h.requests], delayedHandlers = old.map(image => image.resolve), start = old.length;
  h.render({ ...h.props, weaponIds: [] });
  assert.ok(old.every(image => image.detached), "changing selections cancels pending decoders");
  await finish(h.requests, h.props); h.render(); assert.equal(h.status(), "ready");
  const current = h.requests.slice(start);
  assert.equal(current.some(image => image.src === retained.sheath.src || image.src === retained.sword.src), false);
  // Simulate callbacks already queued before cleanup. Their resolved Promise.all
  // must still observe the effect's inactive guard rather than overwrite ready.
  delayedHandlers.forEach(handler => handler?.());
  await new Promise(resolve => setImmediate(resolve)); h.render();
  assert.equal(h.status(), "ready");
  h.unmount();
});

test("the actual mounted preloader waits for Feral, rejects wrong dimensions, retries and cancels its removed selection", async () => {
  const visual = m.feralBackpackSourceV253();
  const appearance = m.selectFeralBackpackV253(selected, m.FERAL_BACKPACK_V253.referenceId);
  const h = harness({ mount, appearance, weaponIds: ["sword"] });
  await finish(h.requests, h.props, undefined, new Set([visual.src])); h.render();
  assert.equal(h.requests.filter(image => image.src === visual.src).length, 1);
  assert.equal(h.status(), "loading");
  await finish(h.requests.filter(image => image.src === visual.src), h.props, { src: visual.src, kind: "wrong-size" });
  h.render(); assert.equal(h.status(), "error");
  const start = h.requests.length; h.retry();
  await finish(h.requests, h.props); h.render(); assert.equal(h.status(), "ready");
  assert.equal(h.requests.slice(start).filter(image => image.src === visual.src).length, 1);
  const currentRequests = h.requests.length;
  h.render({ ...h.props, cycleMs: 120, appearance: { ...appearance } });
  assert.equal(h.requests.length, currentRequests, "animation does not reload the same accessory");
  const after = h.requests.length;
  h.render({ ...h.props, appearance: m.clearFeralBackpackV253(appearance) });
  await finish(h.requests, h.props); h.render(); assert.equal(h.status(), "ready");
  const retainedRequests = h.requests.slice(after);
  assert.ok(retainedRequests.every(image => image.src !== visual.src));
  assert.equal(m.feralBackpackSelectedV253(appearance), true, "loading and removal do not mutate the previous selection");
  h.unmount();
});

test("optional official equipment belongs to the rider previews and cannot block the required mounted composition", async () => {
  const city = m.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.id === "city-wrist-computer-v258");
  const boar = m.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.id === "boar-chest-v258");
  for (const modular of [false, true]) {
    const body = modular ? m.selectUserHunterVariant(selected, "observations-spiked-tail") : selected;
    const appearance = m.selectHunterOfficialEquipmentV258(m.selectHunterOfficialEquipmentV258(body, city.referenceId), boar.referenceId);
    const before = JSON.stringify(appearance), h = harness({ mount, appearance, gauntletVariantId: "city-hunter",
      weaponIds: ["sword", "wrist-shield"] });
    await finish(h.requests, h.props, { src: city.source.src, kind: "missing" }); h.render();
    assert.equal(h.status(), "ready", "an inactive cosmetic cannot hold the mounted composition behind its load gate");
    for (const source of [city.source, city.closedFace.source])
      assert.equal(h.requests.some(image => image.src === source.src), false, "hidden cuff/lid sources must not be requested");
    assert.equal(h.requests.filter(image => image.src === boar.source.src).length, 1,
      "one shared optional loader supplies the three rider passes");
    assert.equal(descendants(h.tree).filter(node => node.props?.["data-mounted-pass"]).length, 3);
    // Removing the wrist owner activates City in the preview. Its failure is
    // handled there, where the old cuff and healthy Boar remain visible.
    h.render({ ...h.props, weaponIds: ["sword"] });
    await finish(h.requests, h.props, { src: city.source.src, kind: "missing" }); h.render();
    assert.equal(h.requests.some(image => image.src === city.source.src), true);
    assert.equal(h.status(), "ready");
    const previews = descendants(h.tree).filter(node => node.type === "production-rig-placeholder");
    assert.equal(previews.length, 3);
    for (const preview of previews) {
      assert.equal(preview.props.appearance, appearance);
      assert.equal(preview.props.gauntletVariantId, "city-hunter");
      assert.deepEqual(preview.props.weaponIds, ["sword"]);
      assert.equal(preview.props.optionalImageRecoveryV259, previews[0].props.optionalImageRecoveryV259);
      assert.ok(preview.props.optionalImageRecoveryV259.equipment.imageFor(boar.source.src));
      assert.equal(preview.props.optionalImageRecoveryV259.equipment.imageFor(city.source.src), undefined);
    }
    assert.equal(JSON.stringify(appearance), before); h.unmount();
  }
});

test("the retained sheath and hilt fit the actual fixed mounted cameras without altering rider contacts", t => {
  const appearances = [selected, ...m.USER_HUNTER_VARIANTS.map(variant => m.selectUserHunterVariant(selected, variant.id))];
  let cases = 0;
  for (const currentMount of m.USER_HUNTER_MOUNT_ANIMATIONS) for (const facing of [-1, 1]) {
    const camera = m.mountedCompositionBounds(currentMount, facing);
    for (const appearance of appearances) for (const [action, seatAmount] of [["idle", 1], ["run", 1], ["hurt", 1], ["dismount", .5], ["dismount", 0]]) {
      const pose = m.solveMountedHunterPose({ appearance, anchors: currentMount.clips[0].frames[0].anchors,
        riderScale: currentMount.riderScale, canvasWidth: currentMount.frameWidth, facing, action, seatAmount, hurtAmount: .7 });
      const before = JSON.stringify(pose);
      const assembly = m.goldenAngelScabbardV252(appearance, ["sword"], pose.frame, { handsOccupied: true });
      assert.equal(assembly.state, "stowed");
      for (const layer of assembly.layers) for (const sourcePoint of layer.clip) {
        const point = m.transformPoint(layer.matrix, sourcePoint);
        assert.ok(point.x + camera.padX >= 0 && point.x + camera.padX <= camera.width
          && point.y + camera.padTop >= 0 && point.y + camera.padTop <= camera.height,
        `${currentMount.id}/${appearance.userVariant?.variantId ?? "native"}/${action}/${seatAmount}/${facing}/${layer.role}`);
      }
      assert.equal(JSON.stringify(pose), before, "dorsal carry cannot change the saddle, limbs or grip targets");
      cases++;
    }
  }
  t.diagnostic(`${cases} actual mount/body/pose/facing camera cases`);
});
