import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const root = fileURLToPath(new URL("../", import.meta.url));
const api = build({ stdin: { contents: [
  'export * from "./app/game/pitPersonalFighterRenderingV147.ts";',
  'export * from "./app/game/pitPersonalFighterArt.ts";',
  'export * from "./app/game/userHunterVariants.ts";',
  'export * from "./app/game/userHunterColors.ts";',
  'export * from "./app/game/hunterRig.ts";',
  'export * from "./app/game/pitFighterAnimation.ts";',
  'export * from "./app/game/producedArsenal.ts";',
  'export * from "./app/game/pitFinisherRenderingV80.ts";',
  'export * from "./app/game/systems/pitFinishersV80.ts";',
  'export { createPitCombatState, serializePitCombat, PIT_FIGHTERS } from "./app/game/systems/pitCombat.ts";',
].join("\n"), loader: "ts", resolveDir: root }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" })
  .then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")));
const naked = { armorId: "scout", weaponIds: [], gearIds: [] };
const look = (m, id = m.USER_HUNTER_VARIANTS[0].id) => m.pitPersonalAppearance({ userVariant: { variantId: id, partOverrides: {} } });
function bankFor(m, appearance, loadout = naked) {
  const plan = m.getPitPersonalFighterArtPlan(appearance, loadout);
  return { plan, ready: true, images: new Map(plan.requiredSources.map(src => [src,
    { src, complete: true, naturalWidth: 256, naturalHeight: 384 }])), missingSources: [], supports: new Map() };
}
function context() {
  const calls = [], stack = [];
  const target = { calls, globalAlpha: 1, save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); } };
  return new Proxy(target, { get(target, key) { return key in target ? target[key] : (...args) => { calls.push([key, ...args]); }; } });
}
const rectPoints = p => [{ x: p.x, y: p.y }, { x: p.x + p.width, y: p.y },
  { x: p.x, y: p.y + p.height }, { x: p.x + p.width, y: p.y + p.height }];

test("every integrated modular fighter uses the exact selected parts in THE PIT", async () => {
  const m = await api, frame = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  assert.ok(m.USER_HUNTER_VARIANTS.length >= 76);
  for (const variant of m.USER_HUNTER_VARIANTS) {
    const appearance = look(m, variant.id), plan = m.getPitPersonalFighterArtPlan(appearance, naked);
    const expected = m.userHunterVariantLayers(appearance, frame, m.hunterAppearanceHasMask(appearance));
    assert.equal(plan.variantId, variant.id);
    assert.deepEqual(plan.layers.map(layer => layer.part?.id), expected.map(layer => layer.part.id), variant.id);
    assert.equal(plan.layers.filter(layer => layer.body).length, m.USER_HUNTER_BODY_SLOTS.length, variant.id);
    // The comics series keeps its own published folder; every other variant is under the shared one.
    const comics = variant.id.startsWith("spiderman-"), assetRoot = comics ? "/assets/comics/spiderman-skinner/" : "/assets/user-variants/";
    assert.ok(plan.layers.every(layer => layer.src.startsWith(assetRoot)), variant.id);
    assert.ok(plan.layers.every(layer => plan.requiredSources.includes(layer.src)), variant.id);
    // The comics series draws its parts from shared sheets, so it needs fewer files than a variant with one file per part.
    if (!comics) assert.ok(plan.requiredSources.length > 14, variant.id);
  }
});

test("grafted parts, removed accessories and mask choice survive the Pit render plan", async () => {
  const m = await api, appearance = look(m), donor = m.USER_HUNTER_PARTS.find(part => part.variantId !== appearance.userVariant.variantId && part.slot === "head");
  const edited = { ...appearance, userVariant: { ...appearance.userVariant, partOverrides: { head: donor.id, mask: null, dreads: null } } };
  const before = JSON.stringify(edited), plan = m.getPitPersonalFighterArtPlan(edited, naked);
  assert.equal(plan.layers.find(layer => layer.part?.slot === "head").part.id, donor.id);
  assert.equal(plan.layers.some(layer => layer.part?.slot === "mask" || layer.part?.slot === "dreads"), false);
  assert.equal(JSON.stringify(edited), before);
});

test("native morphology, bare head, armor silhouette and far-greave pigments use their actual campaign sources", async () => {
  const m = await api;
  for (const bodyMorphId of ["classic", "super", "feral", "huntress"]) {
    const a = m.pitPersonalAppearance({ bodyMorphId, biomaskId: null, dreadStyleId: "elder", armorStyleId: "feral",
      piecesV146: { "shin-far": { primary: "#1144aa" } } });
    const plan = m.getPitPersonalFighterArtPlan(a, { ...naked, armorId: "hunter" });
    assert.ok(plan.layers.find(layer => layer.id === "body-torso").src.includes("/" + bodyMorphId + "/"));
    assert.equal(plan.layers.some(layer => layer.id === "mask"), false);
    assert.ok(plan.layers.filter(layer => layer.dread).every(layer => layer.src.includes("elder")));
    assert.equal(plan.layers.find(layer => layer.id === "armor-shin-back").piece, "shin-far");
    assert.ok(plan.layers.find(layer => layer.id === "armor-shin").src.includes("/" + bodyMorphId + "/"));
    assert.ok(plan.layers.some(layer => layer.wrapMask), "armor keeps the same limb-wrapping masks");
    assert.equal(m.getPitPersonalFighterArtPlan(a, naked).layers.some(layer => layer.id === "armor-shin"), false);
  }
});

test("selected arsenal suppresses only its own duplicate carried cannon and retains local color ownership", async () => {
  const m = await api, carried = m.USER_HUNTER_PARTS.find(part => part.carriedWeaponEntryId && part.slot === "chest-accent");
  assert.ok(carried);
  const appearance = { ...look(m, carried.variantId), producedArsenalSelections: { "plasma-caster": carried.carriedWeaponEntryId },
    piecesV146: { caster: { primary: "#2244cc" }, chest: { primary: "#cc4422" } } };
  const idle = m.getPitPersonalFighterArtPlan(appearance, naked);
  assert.ok(idle.layers.some(layer => layer.part?.id === carried.id));
  assert.equal(m.userHunterColorDescriptor(appearance, carried).piece, "caster");
  const equipped = m.getPitPersonalFighterArtPlan(appearance, { ...naked, weaponIds: ["plasma-caster"] });
  assert.equal(equipped.layers.some(layer => layer.part?.id === carried.id), false);
  assert.equal(equipped.layers.filter(layer => layer.caster).length, 1);
  assert.equal(equipped.layers.find(layer => layer.caster).piece, "caster");
  assert.deepEqual(equipped.renderedWeaponEntryIds, [carried.carriedWeaponEntryId]);
});

test("asset identity changes only for the selected geometry, source grading, or equipped model", async () => {
  const m = await api, a = look(m), key = m.pitPersonalFighterArtKey(a, naked);
  assert.equal(m.pitPersonalFighterArtKey({ ...a, piecesV146: { chest: { primary: "#b0a020" } },
    userVariant: { ...a.userVariant, slotColors: { chest: null } }, chromaticsV113: { armorHex: "#2030e0" } }, naked), key);
  assert.notEqual(m.pitPersonalFighterArtKey(look(m, m.USER_HUNTER_VARIANTS[1].id), naked), key);
  assert.notEqual(m.pitPersonalFighterArtKey(a, { ...naked, weaponIds: ["combistick"] }), key);
  assert.equal(m.getPitPersonalFighterArtPlan(a, naked), m.getPitPersonalFighterArtPlan(a, naked));
});

test("personal plasma, cloak and wrist display keep independent light pigments", async () => {
  const m = await api, a = { piecesV146: { caster: { primary: "#1133aa" }, gauntlet: { primary: "#227744" } },
    lightsV146: { plasma: "#bc4ace", cloak: "#3163a9", display: "#41c7b0" } };
  assert.equal(m.pitPersonalLightColor(a, "plasma", "#f00"), "#bc4ace");
  assert.equal(m.pitPersonalLightColor(a, "cloak", "#f00"), "#3163a9");
  assert.equal(m.pitPersonalLightColor(a, "display", "#f00"), "#41c7b0");
  assert.equal(m.pitPersonalLightColor({ piecesV146: a.piecesV146 }, "plasma", "#ff3300"), "#ff3300");
  assert.equal(m.pitPersonalLightColor({ ...a, piecesV146: { caster: { light: "#123456" } } }, "plasma", "#f00"), "#123456");
  const normal = m.getPitPersonalFighterArtPlan(m.pitPersonalAppearance({}), naked);
  const display = m.getPitPersonalFighterArtPlan(m.pitPersonalAppearance({ lightsV146: { display: "#41c7b0" } }), naked);
  assert.notEqual(normal.key, display.key, "the authored colored wrist SVG is an actual source change");
  assert.ok(display.layers.filter(layer => layer.id.startsWith("gauntlet-")).every(layer => layer.src.startsWith("data:image/svg+xml,")));
});

test("bank loading is atomic; a failed selected image is explicit and retryable", async () => {
  const m = await api, a = look(m, m.USER_HUNTER_VARIANTS.at(-1).id), plan = m.getPitPersonalFighterArtPlan(a, naked);
  const old = globalThis.Image, requested = [], failedSource = plan.layers.find(layer => layer.part?.slot === "hand-front").src;
  let failure = true;
  globalThis.Image = class {
    naturalWidth = 256; naturalHeight = 384; complete = false;
    set src(value) { this._src = value; requested.push(value); queueMicrotask(() => {
      if (failure && value === failedSource) { this.onerror?.(); return; }
      this.complete = true; this.onload?.();
    }); }
    get src() { return this._src; }
  };
  try {
    const bank = await m.loadPitPersonalFighterArtV147(a, naked);
    assert.equal(bank.ready, false); assert.deepEqual(bank.missingSources, [failedSource]);
    assert.equal(m.isPitPersonalFighterArtReadyV147(bank, a, naked), false);
    const c = context(), fighter = m.createPitCombatState("jungle-hunter", "berserker").fighters[0];
    assert.equal(m.drawPitPersonalFighterV147(c, bank, fighter, 0, 500, a, { loadout: naked }), false);
    assert.equal(c.calls.length, 0, "no partial body was painted");
    const count = requested.length; await new Promise(resolve => setImmediate(resolve)); assert.equal(requested.length, count);
    failure = false;
    const retry = await m.loadPitPersonalFighterArtV147(a, naked);
    assert.equal(m.isPitPersonalFighterArtReadyV147(retry, a, naked), true);
    assert.equal(requested.length, count + 1, "only the failed source is requested again");
    assert.equal(m.isPitPersonalFighterArtReadyV147(retry, look(m), naked), false, "stale anatomy is rejected");
  } finally { if (old === undefined) delete globalThis.Image; else globalThis.Image = old; }
});

test("all modular rig matrices match the hunt adapter in both directions and combat states", async () => {
  const m = await api, combat = m.createPitCombatState("jungle-hunter", "berserker");
  for (const variant of m.USER_HUNTER_VARIANTS) for (const facing of [-1, 1]) for (const state of [
    {}, { crouching: true, guard: "low" }, { grounded: false, y: 80, velocityY: 3 }, { phase: "knockdown", health: 0, comboLastHitFrame: 0 },
  ]) {
    const a = look(m, variant.id), bank = bankFor(m, a), fighter = { ...combat.fighters[0], facing, ...state };
    const before = JSON.stringify(fighter), animation = m.resolvePitFighterAnimation(fighter, 30);
    const pose = m.resolvePitPersonalFighterPose(bank, fighter, 30, a);
    for (const layer of m.userHunterVariantLayers(a, animation.frame, m.hunterAppearanceHasMask(a)))
      assert.deepEqual(pose.matrices.get(layer.part.id), layer.matrix, variant.id + "/" + layer.part.slot);
    assert.ok(Number.isFinite(pose.scale) && pose.scale > 0);
    if (fighter.grounded) {
      const supporting = bank.plan.layers.filter(layer => pose.motion === "ko" || pose.motion === "knockdown" ? layer.body : layer.foot);
      const bottom = Math.max(...supporting.flatMap(layer => rectPoints(layer.placement)
        .map(point => m.transformPoint(pose.matrices.get(layer.id), point).y)));
      assert.ok(Math.abs((bottom - pose.originY) * pose.scale) < 1e-8, "floor support: " + variant.id);
    }
    assert.equal(JSON.stringify(fighter), before, "render-only pose mutated simulation");
  }
});

test("personal drawing paints the selected whole body and cannot replace J2 or mutate combat", async () => {
  const m = await api, a = look(m), bank = bankFor(m, a), state = m.createPitCombatState("jungle-hunter", "berserker");
  const before = m.serializePitCombat(state), c = context();
  assert.equal(m.drawPitPersonalFighterV147(c, bank, state.fighters[0], 24, 500, a, { loadout: naked }), true);
  const drawn = c.calls.filter(call => call[0] === "drawImage");
  assert.deepEqual(drawn.map(call => call[1].src), bank.plan.layers.map(layer => layer.src));
  assert.ok(drawn.every(call => call[1].src.startsWith("/assets/user-variants/")));
  assert.equal(m.drawPitPersonalFighterV147(c, bank, { ...state.fighters[0], slot: 1 }, 24, 500, a, { loadout: naked }), false);
  assert.equal(m.serializePitCombat(state), before);
});

test("all finisher phases retain the personal actor without changing choreography or the terminal state", async () => {
  const m = await api, appearance = look(m), bank = bankFor(m, appearance);
  const options = { mode: "stylized", reducedGore: false, reducedMotion: false, narrative: false, replay: false, cpuWinner: false };
  for (const winnerSlot of [0, 1]) for (const phase of ["approach", "signature", "settle"]) {
    const state = m.createPitCombatState("jungle-hunter", "berserker");
    state.fighters[winnerSlot === 0 ? 1 : 0].health = 0;
    state.fighters[0].guard = "low";
    const before = m.serializePitCombat(state);
    const calls = [], c = context(), view = { ...m.createPitFinisherViewV80(), phase, key: "qa-personal",
      profile: m.getPitFinisherProfileV80(state.fighters[winnerSlot].definitionId), winnerSlot, choice: 1,
      durationMs: 2000, elapsedMs: 900, options, nonlethal: false };
    const scene = m.samplePitFinisherSceneV80(view, state);
    assert.ok(scene);
    assert.equal(m.drawPitFinisherActorsV80(c, state, view, null, false, undefined, null, null, {
      appliesTo: fighter => fighter.slot === 0,
      bounds: fighter => ({ x: fighter.x - 25, y: 100, width: 50, height: 150 }),
      draw: (_ctx, fighter, frame, groundY) => {
        const actor = m.pitPersonalFinisherActorV147(fighter);
        const pose = m.resolvePitPersonalFighterPose(bank, actor, frame, appearance);
        assert.notEqual(pose.motion, "ko", "the scene rotation must not compound a terminal KO pose");
        assert.equal(actor.guard, null, "the conclusion must not replay the final tick's held guard");
        if (winnerSlot === 1) assert.equal(pose.motion, phase === "signature" ? "hitstun" : "idle");
        calls.push({ fighter, frame, groundY }); return true;
      },
    }), true);
    assert.equal(calls.length, 1); assert.deepEqual(calls[0].fighter, scene.actors[0]);
    assert.equal(c.calls.filter(call => call[0] === "fillText").length, 1, "only missing J2 uses its ordinary fallback");
    assert.equal(m.serializePitCombat(state), before);
  }
});

test("UI waits for the selected complete bank, rejects obsolete promises and exposes a manual retry", () => {
  const source = readFileSync(root + "app/game/PitCanvas.tsx", "utf8");
  assert.match(source, /personalArtPendingV147[\s\S]{0,800}const matchAssetsPending/);
  assert.match(source, /houndArtPending \|\| falconerArtPending \|\| feralNativeArtPending \|\| personalArtPendingV147/);
  assert.match(source, /personalArtV147\?\.plan\.key === personalArtKeyV147/);
  assert.match(source, /if \(!cancelled\) setPersonalArtV147\(bank\)/);
  assert.match(source, /data-pit-personal-art-retry/);
});
