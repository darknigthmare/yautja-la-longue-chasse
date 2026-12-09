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
  export * from './app/game/hunterMountedPose';
  export * from './app/game/hunterMountedCarry';
  export * from './app/game/mountedGripHands';
  export * from './app/game/mountedBodyProfiles';
  export * from './app/game/mountedHunterAnatomyAssetsV255';
  export * from './app/game/hunterEquipmentV254';
  export * from './app/game/hunterLasershotClawV254';
  export * from './app/game/hunterVisuals';
  export * from './app/game/userHunterMountAnimations';
  export * from './app/game/userHunterVariants';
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
  const states = [], effects = [], requests = [];
  let stateCursor = 0, effectCursor = 0, pending = [], props = initialProps, tree;
  const component = runInNewContext(`${code}\nMountedHunterPreview`, {
    ...m, React: { createElement }, HunterRigPreview: "production-rig-placeholder", styles: {},
    useState(initial) {
      const index = stateCursor++;
      if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
      return [states[index], update => { states[index] = typeof update === "function" ? update(states[index]) : update; }];
    },
    useMemo: calculate => calculate(),
    useEffect(effect, dependencies) {
      const index = effectCursor++, previous = effects[index];
      if (!previous || dependencies.some((value, i) => !Object.is(value, previous.dependencies[i]))) {
        pending.push(() => { previous?.cleanup?.(); effects[index] = { dependencies, cleanup: effect() }; });
      }
    },
    Image: class {
      constructor() { requests.push(this); this.naturalWidth = 0; this.naturalHeight = 0; }
      set src(value) { this.path = value; }
      get src() { return this.path; }
    },
  });
  function render(next = props) {
    props = next; stateCursor = 0; effectCursor = 0; pending = [];
    tree = component(props); for (const effect of pending) effect(); return tree;
  }
  render();
  return { requests, render, get props() { return props; }, get tree() { return tree; },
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
  for (const visual of m.mountedGripHandAssets(props.appearance)) result.set(visual.src, visual);
  for (const visual of m.mountedBodyProfileAssets(props.appearance)) result.set(visual.src, visual);
  for (const visual of m.hunterEquipmentAssetsV254(props.appearance)) result.set(visual.src, visual);
  const pose = m.solveMountedHunterPose({ appearance: props.appearance, anchors: props.mount.clips[0].frames[0].anchors,
    riderScale: props.mount.riderScale, canvasWidth: props.mount.frameWidth, seatAmount: props.seatAmount, bodyProfile: props.bodyProfile });
  for (const visual of m.mountedHunterAnatomyAssetsV255(props.appearance, { gripping: m.mountedHunterUsesGrip(pose.seatAmount),
    bodyProfileAmount: pose.bodyProfileAmount, weaponIds: props.weaponIds })) {
    // Unknown cutout dimensions exercise successful decoding, not a fictional
    // match between rig-placement units and source-image pixels.
    result.set(visual.src, { width: visual.width ?? 256, height: visual.height ?? 384 });
  }
  const frame = pose.frame;
  for (const visual of m.mountedHunterCarryLayers(props.appearance, props.weaponIds ?? [], frame)) result.set(visual.src, visual.placement);
  return result;
}

test("the actual mounted gate waits for each native body's selected anatomical pieces without requesting its full-body thumbnail", async () => {
  for (const bodyMorphId of ["classic", "elder", "super", "feral", "huntress", "young"]) for (const seatAmount of [0, 1]) {
    const appearance = { ...defaultAppearance, bodyMorphId, userVariant: undefined };
    const h = harness({ mount, appearance, weaponIds: [], seatAmount, bodyProfile: false });
    const requested = new Set(h.requests.map(image => image.src));
    assert.equal(requested.has(m.hunterBodyFullPath(bodyMorphId)), false, "catalogue thumbnail is not a rendered rig part");
    const hands = seatAmount === 1 ? m.mountedGripHandSelections(appearance) : [];
    for (const slot of m.HUNTER_BODY_PART_IDS) {
      const grip = hands.find(hand => hand.asset.slot === slot)?.asset;
      const expected = grip?.src ?? m.hunterBodyPartPath(bodyMorphId, slot, appearance.headStyleId, appearance.biomaskId);
      assert.ok(requested.has(expected), `${bodyMorphId}/${slot}/${seatAmount}: selected anatomy is required`);
      if (grip) assert.equal(requested.has(m.hunterBodyPartPath(bodyMorphId, slot)), false, "a replaced open hand cannot block the closed grip");
    }
    const torso = m.hunterBodyPartPath(bodyMorphId, "torso");
    await finish(h.requests.filter(image => image.src !== torso), h.props); h.render();
    assert.equal(h.status(), "loading", "all three passes wait for the real selected torso");
    assert.equal(descendants(h.tree).some(node => node.props?.["data-mounted-pass"]), false);
    await finish(h.requests.filter(image => image.src === torso), h.props); h.render(); assert.equal(h.status(), "ready");
    h.unmount();
  }
});

test("a missing selected modular part blocks every mounted pass and retry preserves exact borrowed-part identity", async () => {
  const owner = m.USER_HUNTER_VARIANTS[0], original = m.selectUserHunterVariant(defaultAppearance, owner.id);
  const oldTorso = m.userHunterVariantParts(original).find(part => part.slot === "torso");
  const borrowed = m.USER_HUNTER_PARTS.find(part => part.slot === "torso" && part.variantId !== owner.id);
  assert.ok(oldTorso && borrowed && oldTorso.src !== borrowed.src);
  const appearance = m.selectUserHunterPart(original, "torso", borrowed.id), saved = JSON.stringify(appearance);
  const h = harness({ mount, appearance, weaponIds: [], bodyProfile: false });
  assert.equal(h.requests.filter(image => image.src === borrowed.src).length, 1);
  assert.equal(h.requests.some(image => image.src === oldTorso.src || image.src === owner.fullBodySrc), false,
    "unselected anatomy and the unused thumbnail are not readiness requirements");
  assert.equal(h.requests.some(image => image.src.includes('/hunter/body/')), false, "a valid modular actor never waits for a native fallback body");
  await finish(h.requests, h.props, { src: borrowed.src, kind: "missing" }); h.render();
  assert.equal(h.status(), "error");
  assert.equal(descendants(h.tree).some(node => node.props?.["data-mounted-pass"]), false);
  const start = h.requests.length; h.retry();
  await finish(h.requests.slice(start), h.props); h.render();
  assert.equal(h.status(), "ready");
  assert.equal(descendants(h.tree).filter(node => node.props?.["data-mounted-pass"]).length, 3);
  assert.equal(JSON.stringify(appearance), saved);
  h.unmount();
});

test("changing the selected body cancels pending cutouts and a stale completion cannot release the new body's gate", async () => {
  const first = m.selectUserHunterVariant(defaultAppearance, m.USER_HUNTER_VARIANTS[0].id);
  const next = m.selectUserHunterVariant(defaultAppearance, m.USER_HUNTER_VARIANTS[1].id);
  const h = harness({ mount, appearance: first, weaponIds: [], bodyProfile: false });
  const old = [...h.requests], callbacks = old.map(image => image.onload), start = old.length;
  h.render({ ...h.props, appearance: next });
  assert.ok(old.every(image => image.onload === null && image.onerror === null));
  const current = h.requests.slice(start), torso = m.userHunterVariantParts(next).find(part => part.slot === "torso").src;
  await finish(current.filter(image => image.src !== torso), h.props); h.render(); assert.equal(h.status(), "loading");
  callbacks.forEach(callback => callback?.());
  await new Promise(resolve => setImmediate(resolve)); h.render(); assert.equal(h.status(), "loading");
  await finish(current.filter(image => image.src === torso), h.props); h.render(); assert.equal(h.status(), "ready");
  const count = h.requests.length;
  for (const cycleMs of [16, 33, 99, 245]) {
    h.render({ ...h.props, cycleMs, appearance: { ...next } });
    assert.equal(h.status(), "ready"); assert.equal(h.requests.length, count);
  }
  h.unmount();
});

test("an undecoded native anatomical cutout blocks the composition and its retry loads the same selected body", async () => {
  const appearance = { ...defaultAppearance, bodyMorphId: "feral", userVariant: undefined }, saved = JSON.stringify(appearance);
  const torso = m.hunterBodyPartPath("feral", "torso");
  for (const kind of ["missing", "empty"]) {
    const h = harness({ mount, appearance, weaponIds: [], bodyProfile: false });
    await finish(h.requests, h.props, { src: torso, kind }); h.render(); assert.equal(h.status(), "error");
    assert.equal(descendants(h.tree).some(node => node.props?.["data-mounted-pass"]), false);
    const start = h.requests.length; h.retry();
    await finish(h.requests.slice(start), h.props); h.render(); assert.equal(h.status(), "ready");
    assert.equal(JSON.stringify(appearance), saved); h.unmount();
  }
});

test("readiness follows worn native head, selected gloves and actual profile weight instead of a different owner's hand or head", () => {
  for (const headStyleId of ["reference", "legacy-clan"]) for (const biomaskId of [null, "jungle", "feral"]) {
    const appearance = { ...defaultAppearance, bodyMorphId: "young", userVariant: undefined, headStyleId, biomaskId };
    const assets = m.mountedHunterAnatomyAssetsV255(appearance);
    const head = assets.find(asset => asset.id === "native:young:head");
    assert.equal(head.src, m.hunterBodyPartPath("young", "head", headStyleId, biomaskId));
  }
  for (const id of ["series02-rhino-rider", "series02-biomech-rider"]) {
    const appearance = m.selectUserHunterVariant(defaultAppearance, id), parts = m.userHunterVariantParts(appearance);
    const grips = m.mountedGripHandSelections(appearance);
    for (const gripping of [false, true]) {
      const sources = new Set(m.mountedHunterAnatomyAssetsV255(appearance, { gripping }).map(asset => asset.src));
      for (const hand of grips) {
        const part = parts.find(part => part.id === hand.asset.sourcePartId); assert.ok(part);
        assert.equal(sources.has(hand.asset.src), gripping);
        assert.equal(sources.has(part.src), !gripping);
        if (hand.hidesAnatomy && gripping) for (const anatomical of parts.filter(part => part.bone === hand.bone && part.slot.startsWith("hand-")))
          assert.equal(sources.has(anatomical.src), false);
      }
    }
    const profile = m.mountedBodyProfileFor(appearance); assert.ok(profile);
    for (const amount of [0, .5, 1]) {
      const sources = new Set(m.mountedHunterAnatomyAssetsV255(appearance, { bodyProfileAmount: amount }).map(asset => asset.src));
      for (const layer of profile.layers) {
        const original = parts.find(part => part.id === layer.sourcePartId); assert.ok(original);
        assert.equal(sources.has(layer.src), amount > 0);
        assert.equal(sources.has(original.src), amount < 1);
      }
    }
  }
  const rider = m.selectUserHunterVariant(defaultAppearance, "series02-rhino-rider");
  const foreignGlove = m.USER_HUNTER_PARTS.find(part => part.slot === "glove-back"
    && !m.MOUNTED_GRIP_HANDS.some(asset => asset.sourcePartId === part.id));
  assert.ok(foreignGlove);
  const borrowed = m.selectUserHunterPart(rider, "glove-back", foreignGlove.id);
  const sources = new Set(m.mountedHunterAnatomyAssetsV255(borrowed).map(asset => asset.src));
  assert.ok(sources.has(foreignGlove.src));
  for (const originalGrip of m.mountedGripHandSelections(rider).filter(hand => hand.bone === "handBack"))
    assert.equal(sources.has(originalGrip.asset.src), false, "a foreign glove cannot inherit the original owner's closed-hand picture");
});

test("the mechanical mounted hand gates its source assembly and does not request the organic parts it replaces", async () => {
  for (const original of [defaultAppearance, m.selectUserHunterVariant(defaultAppearance, "series02-rhino-rider")]) {
    const appearance = m.selectLasershotClawV254(original, m.LASERSHOT_CLAW_V254.referenceId);
    const hidden = [...m.userHunterVariantParts(appearance).filter(part => ["hand-back", "glove-back"].includes(part.slot)).map(part => part.src),
      ...m.mountedGripHandSelections(original).filter(hand => hand.bone === "handBack").map(hand => hand.asset.src),
      m.hunterBodyPartPath(appearance.bodyMorphId, "hand-back")];
    const h = harness({ mount, appearance, weaponIds: [], bodyProfile: false });
    assert.equal(h.requests.some(image => hidden.includes(image.src)), false);
    const assets = m.lasershotClawAssetsV254(appearance); assert.ok(assets.length);
    for (const asset of assets) assert.ok(h.requests.some(image => image.src === asset.src));
    await finish(h.requests, h.props, { src: assets[0].src, kind: "missing" }); h.render(); assert.equal(h.status(), "error");
    h.unmount();
  }
});
async function finish(requests, props, fault) {
  const sizes = dimensions(props);
  for (const image of requests) {
    const size = sizes.get(image.src); assert.ok(size, `unexpected image ${image.src}`);
    image.naturalWidth = size.width; image.naturalHeight = size.height;
    if (fault?.src === image.src && fault.kind === "missing") image.onerror?.(new Error("controlled missing source"));
    else {
      if (fault?.src === image.src && fault.kind === "wrong-size") image.naturalWidth--;
      if (fault?.src === image.src && fault.kind === "empty") image.naturalWidth = 0;
      image.onload?.();
    }
  }
  await new Promise(resolve => setImmediate(resolve));
}

test("the actual mounted preloader waits for the exact Golden images, retains their dimensions and does not reload on animation ticks", async () => {
  for (const body of ["native", "observations-spiked-tail"]) {
    const appearance = body === "native" ? selected : m.selectUserHunterVariant(selected, body);
    const h = harness({ mount, appearance, weaponIds: ["sword"], cycleMs: 0 });
    assert.equal(h.status(), "loading");
    for (const visual of [retained.sheath, retained.sword]) assert.equal(h.requests.filter(image => image.src === visual.src).length, 1);
    const withoutSheath = h.requests.filter(image => image.src !== retained.sheath.src);
    await finish(withoutSheath, h.props); h.render();
    assert.equal(h.status(), "loading", "the rider cannot be declared ready before the sheath completes");
    await finish(h.requests.filter(image => image.src === retained.sheath.src), h.props); h.render();
    assert.equal(h.status(), "ready");
    const count = h.requests.length;
    for (const cycleMs of [16, 33, 87, 120, 420]) {
      h.render({ ...h.props, cycleMs, appearance: { ...appearance } });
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
    assert.ok(previous.every(image => image.onload === null && image.onerror === null), "retry cleans the stale handlers");
    const retried = h.requests.slice(start);
    assert.equal(retried.filter(image => image.src === visual.src).length, 1);
    await finish(retried, h.props); h.render(); assert.equal(h.status(), "ready");
    assert.equal(descendants(h.tree).filter(node => node.props?.["data-mounted-pass"]).length, 3);
    assert.equal(JSON.stringify(selected), before, "load errors/retry cannot mutate appearance or inventory selections");
    h.unmount();
  }
});

test("removing the equipped sword cancels its pending preload and an old image completion cannot replace the new status", async () => {
  const h = harness({ mount, appearance: selected, weaponIds: ["sword"] });
  const old = [...h.requests], delayedHandlers = old.map(image => image.onload), start = old.length;
  h.render({ ...h.props, weaponIds: [] });
  assert.ok(old.every(image => image.onload === null && image.onerror === null));
  const current = h.requests.slice(start);
  assert.equal(current.some(image => image.src === retained.sheath.src || image.src === retained.sword.src), false);
  await finish(current, h.props); h.render(); assert.equal(h.status(), "ready");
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
  assert.equal(h.requests.filter(image => image.src === visual.src).length, 1);
  await finish(h.requests.filter(image => image.src !== visual.src), h.props); h.render();
  assert.equal(h.status(), "loading");
  await finish(h.requests.filter(image => image.src === visual.src), h.props, { src: visual.src, kind: "wrong-size" });
  h.render(); assert.equal(h.status(), "error");
  const start = h.requests.length; h.retry();
  await finish(h.requests.slice(start), h.props); h.render(); assert.equal(h.status(), "ready");
  const currentRequests = h.requests.length;
  h.render({ ...h.props, cycleMs: 120, appearance: { ...appearance } });
  assert.equal(h.requests.length, currentRequests, "animation does not reload the same accessory");
  const old = [...h.requests], after = h.requests.length;
  h.render({ ...h.props, appearance: m.clearFeralBackpackV253(appearance) });
  assert.ok(old.every(image => image.onload === null && image.onerror === null));
  const retainedRequests = h.requests.slice(after);
  assert.ok(retainedRequests.every(image => image.src !== visual.src));
  await finish(retainedRequests, h.props); h.render(); assert.equal(h.status(), "ready");
  assert.equal(m.feralBackpackSelectedV253(appearance), true, "loading and removal do not mutate the previous selection");
  h.unmount();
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
