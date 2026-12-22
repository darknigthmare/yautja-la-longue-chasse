import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({
  stdin: { contents: `${source.replace("export default function HuntCanvas", "function HuntCanvas")}
    export { makeGameState, solvePlayerRigFrame, updateAimState, selectWeaponSlot, playerWeapon, clonePlayerState,
      updatePlayerWeaponMechanics, interruptPlayerWeapons, captureCheckpoint, restoreCheckpoint,
      drawProducedArsenalLayer, drawHuntCasterEmissionV1, drawHuntCasterPairUnitV2,
      huntCasterAssetBanksV1, createEmptyHunterAssetBank, sweptProjectileImpactTime };
    export { defaultSave, normalizeSave } from "./save";
    export { MISSION_BY_ID } from "./data";
    export { effectiveWeaponStats } from "./systems/arsenal";
    export * from "./systems/huntCasterPairV2";
    export * from "./systems/huntCasterMotionV1";
    export * from "./systems/weaponModelGameplay";
    export * from "./hunterAssembliesV188";
    export * from "./producedArsenal";
    export * from "./modularWeapons";
    export * from "./hunterRig";
    export * from "./userHunterVariants";
    export { HunterRigPreview } from "./HunterRigPreview";
  `, resolveDir: root + "app/game", loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const api = loaded.exports;
const plain = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const near = (a, b, label = "value", tolerance = 1e-8) => assert.ok(Math.abs(a - b) < tolerance, `${label}: ${a} / ${b}`);
const nearPoint = (a, b, label) => { near(a.x, b.x, label + ".x"); near(a.y, b.y, label + ".y"); };
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const saved = api.defaultSave("2026-12-11T00:00:00.000Z");
function appearance(mode = "alternate") {
  return { ...saved.appearance, producedArsenalSelections: { "plasma-caster": api.WOLF_CASTER_MODEL_V2 },
    assembliesV188: { caster: { baseId: "caster-base", articulationIds: ["caster-articulation-1"],
      cannonSegmentIds: ["caster-cannon-1"], mountSide: "reference", colors: { energy: "#d743ab" },
      ...(mode ? { wolfPairV2: { fireMode: mode } } : {}) } } };
}
const base = api.effectiveWeaponStats("plasma-caster", 0);
function planInput(mode = "alternate") {
  return { appearance: appearance(mode), weaponIds: ["wristblades", "plasma-caster"],
    units: api.createHuntCasterUnitsV2(true, false, 0, 1), mechanics: api.createWeaponMechanicsState(),
    base, energy: 1000, stamina: 1000, totalAmmo: -1 };
}
function fixture(mode = "alternate", partsLoaded = true) {
  const look = appearance(mode), loadout = { ...saved.loadout, weaponIds: ["wristblades", "plasma-caster"] };
  const mission = api.MISSION_BY_ID["jungle-vey"];
  const state = api.makeGameState(mission, loadout, saved.inventory, "hunter", look, false, false, 0, saved.exploration);
  Object.assign(state.player, { x: 1800, y: 430, width: 72, height: 116, grounded: true,
    velocityX: 0, velocityY: 0, aiming: true, aimAngle: 0, facing: 1, weaponCooldown: 0,
    weaponChargeSeconds: 0, activeWeaponSlot: 1, energy: 1000, stamina: 1000 });
  state.elapsed = 0; state.paused = false; state.phase = "tracking";
  state.world = { ...state.world, platforms: [], covers: [] };
  state.enemies = []; state.boss.active = false;
  const assets = api.createEmptyHunterAssetBank();
  const visual = api.producedArsenalVisualFor(look, "plasma-caster");
  assets.hunterProducedArsenal[visual.id] = { id: visual.id, naturalWidth: visual.width, naturalHeight: visual.height };
  const kit = api.modularWeaponKit(visual.id);
  if (partsLoaded) for (const part of kit.parts)
    assets.hunterProducedArsenal[part.src] = { id: part.src, naturalWidth: part.sourceRect.width, naturalHeight: part.sourceRect.height };
  api.huntCasterAssetBanksV1.set(state, assets);
  const input = { keyboardHeld: new Set(["aim"]), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    pointerScreen: { x: 2400 - state.cameraX, y: 460 - (state.cameraY ?? 0) } };
  return { state, look, loadout, mission, input, assets, visual, kit,
    aim: (dt = 1 / 60) => api.updateAimState(state, input, loadout, dt, saved.inventory, look),
    tick: dt => api.updatePlayerWeaponMechanics(state, loadout, look, dt),
    fire: () => api.playerWeapon(state, mission, loadout, saved.inventory, look) };
}
function geometry(f) {
  const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.look);
  const units = f.state.player.casterUnitsV2;
  return api.resolveCasterPairGeometryV2(frame, f.look, f.loadout.weaponIds,
    units && { primary: units.primary.motion, secondary: units.secondary.motion });
}
function recorder() {
  let matrix = identity();
  const stack = [], draws = [], glows = [];
  const context = { globalAlpha: 1,
    save() { stack.push({ matrix: { ...matrix }, alpha: this.globalAlpha }); },
    restore() { const item = stack.pop(); matrix = item.matrix; this.globalAlpha = item.alpha; },
    transform(a, b, c, d, e, f) { matrix = api.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(a) { this.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(image, ...args) {
      let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight, x, y, w = sw, h = sh;
      if (args.length === 2) [x, y] = args;
      else if (args.length === 4) [x, y, w, h] = args;
      else [sx, sy, sw, sh, x, y, w, h] = args;
      draws.push({ image, matrix: api.multiplyAffine(matrix,
        { a: w / sw, b: 0, c: 0, d: h / sh, e: x - sx * w / sw, f: y - sy * h / sh }) });
    }, beginPath() {}, arc(x, y) { glows.push({ x, y }); }, fill() {},
  };
  return { context, draws, glows };
}

function domCropMatrix(markup, slot, part) {
  const layer = markup.match(new RegExp(`<span\\b[^>]*data-rig-placement="${slot}"[^>]*><img\\b[^>]*>`));
  assert.ok(layer, slot);
  const [outer, image] = layer[0].split("><img");
  const transform = outer.match(/transform:translate\(([-\d.e]+)%, ([-\d.e]+)%\) matrix\(([^)]+)\)/);
  assert.ok(transform, slot + " transform");
  const [a, b, c, d] = transform[3].split(",").map(Number);
  const prop = key => {
    const value = image.match(new RegExp(`(?:[;" ])${key}:([-\\d.e]+)%`));
    assert.ok(value, slot + ":" + key); return Number(value[1]);
  };
  return { ...api.multiplyAffine({ a, b, c, d, e: Number(transform[1]) * 2.56, f: Number(transform[2]) * 3.84 },
    { a: prop("width") * 2.56 / part.sourceRect.width, b: 0, c: 0,
      d: prop("height") * 3.84 / part.sourceRect.height, e: prop("left") * 2.56, f: prop("top") * 3.84 }),
    depth: Number(outer.match(/z-index:([-\d.]+)/)?.[1]) };
}

test("the Wolf pair is explicit, model-specific and never equips itself; normalization preserves old mounts", () => {
  const look = appearance();
  assert.equal(api.casterPairModeV2(look, ["plasma-caster"]), "alternate");
  assert.deepEqual(plain(api.resolveCasterUnitsV2(look, ["plasma-caster"]).map(unit => [unit.id, unit.side])),
    [["primary", "left"], ["secondary", "right"]]);
  for (const invalid of [appearance(null), { ...look, producedArsenalSelections: { "plasma-caster": "scar-plasma-caster-avp" } }])
    assert.equal(api.resolveCasterUnitsV2(invalid, ["plasma-caster"]).length, 0);
  assert.equal(api.resolveCasterUnitsV2(look, ["wristblades"]).length, 0);
  const normalized = api.normalizeAssembliesV188(look.assembliesV188);
  assert.deepEqual(plain(normalized), plain(look.assembliesV188));
  assert.notEqual(normalized.caster.wolfPairV2, look.assembliesV188.caster.wolfPairV2);
  const invalid = api.normalizeAssembliesV188({ caster: { ...look.assembliesV188.caster, wolfPairV2: { fireMode: "free-ammo" } } });
  assert.equal(invalid.caster.wolfPairV2, undefined); assert.equal(invalid.caster.mountSide, "reference");
  const save = api.normalizeSave({ ...saved, appearance: look });
  assert.equal(save.appearance.assembliesV188.caster.wolfPairV2.fireMode, "alternate");
});

test("each shoulder has a distinct mounted source, exact Canvas mouth and its own axis in both facings", () => {
  const f = fixture();
  for (const facing of [-1, 1]) for (const deployment of [0, .4, 1]) {
    Object.assign(f.state.player, { facing, aimAngle: facing > 0 ? -.3 : Math.PI + .3 });
    f.state.player.casterUnitsV2 = api.createHuntCasterUnitsV2(true, false, f.state.player.aimAngle, facing);
    for (const [id, angle] of [["primary", -.3], ["secondary", .25]]) f.state.player.casterUnitsV2[id].motion = {
      ...f.state.player.casterUnitsV2[id].motion, deployment, aimAngle: facing > 0 ? angle : Math.PI - angle,
    };
    f.state.player.casterMotionV1 = f.state.player.casterUnitsV2.primary.motion;
    f.look.assembliesV188.caster.mountSide = "right"; // Single configuration must not collapse the pair.
    const units = geometry(f);
    assert.equal(units.length, 2);
    assert.ok(Math.hypot(units[0].muzzle.x - units[1].muzzle.x, units[0].muzzle.y - units[1].muzzle.y) > 2);
    for (const unit of units) {
      const rec = recorder();
      api.drawProducedArsenalLayer(rec.context, f.assets, f.visual, unit.frame, "casterCannon", { appearance: f.look });
      assert.equal(rec.draws.length, f.kit.parts.length);
      const barrel = f.kit.parts.find(part => part.role === "barrel");
      const drawn = rec.draws.find(draw => draw.image.id === barrel.src);
      const cropMuzzle = { x: f.visual.muzzle.x - barrel.sourceRect.x, y: f.visual.muzzle.y - barrel.sourceRect.y };
      nearPoint(api.transformPoint(drawn.matrix, cropMuzzle), unit.muzzle, `${facing}/${deployment}/${unit.id}: actual painted crop mouth`);
      if (deployment === 1) {
        const source = api.producedArsenalRigPlacement(f.visual).sourceToRig;
        const inverse = api.invertAffine(source);
        const v = { x: inverse.a, y: inverse.b };
        const world = { x: drawn.matrix.a * v.x + drawn.matrix.c * v.y, y: drawn.matrix.b * v.x + drawn.matrix.d * v.y };
        const angle = f.state.player.casterUnitsV2[unit.id].motion.aimAngle;
        near(world.x / Math.hypot(world.x, world.y), Math.cos(angle), "barrel world X");
        near(world.y / Math.hypot(world.x, world.y), Math.sin(angle), "barrel world Y");
      }
    }
  }
});

test("a missing part keeps two complete masters and projects their actual fallback mouths", () => {
  const f = fixture("alternate", false); f.aim();
  for (const unit of geometry(f)) {
    assert.equal(unit.frame.casterModular, false);
    const rec = recorder();
    api.drawProducedArsenalLayer(rec.context, f.assets, f.visual, unit.frame, "casterCannon", { appearance: f.look });
    assert.equal(rec.draws.length, 1); assert.equal(rec.draws[0].image.id, f.visual.id);
    nearPoint(api.transformPoint(rec.draws[0].matrix, f.visual.muzzle), unit.muzzle, "whole source fallback mouth");
  }
});

test("the Wolf folded barrel points up and the two real bases stay on their anatomical shoulders", () => {
  const f = fixture(); f.aim(0);
  f.state.player.casterUnitsV2.primary.motion = { ...f.state.player.casterUnitsV2.primary.motion, deployment: 0 };
  f.state.player.casterUnitsV2.secondary.motion = { ...f.state.player.casterUnitsV2.secondary.motion, deployment: 1, aimAngle: 0 };
  for (const unit of geometry(f)) {
    const rec = recorder(); api.drawProducedArsenalLayer(rec.context, f.assets, f.visual, unit.frame, "casterCannon", { appearance: f.look });
    const mount = f.kit.parts.find(part => !part.parentId);
    const baseDraw = rec.draws.find(draw => draw.image.id === mount.src);
    const point = api.transformPoint(baseDraw.matrix, { x: mount.pivot.x - mount.sourceRect.x, y: mount.pivot.y - mount.sourceRect.y });
    const bone = unit.side === "left" ? "armFrontUpper" : "armBackUpper";
    nearPoint(point, { x: unit.frame.bones[bone].e, y: unit.frame.bones[bone].f }, "base remains at the shoulder");
    const barrel = f.kit.parts.find(part => part.role === "barrel");
    const drawn = rec.draws.find(draw => draw.image.id === barrel.src);
    const sourceForward = api.invertAffine(api.producedArsenalRigPlacement(f.visual).sourceToRig);
    const world = { x: drawn.matrix.a * sourceForward.a + drawn.matrix.c * sourceForward.b,
      y: drawn.matrix.b * sourceForward.a + drawn.matrix.d * sourceForward.b };
    if (unit.id === "primary") assert.ok(world.y / Math.hypot(world.x, world.y) < -.98, "folded barrel points upward along the back");
    else near(world.y / Math.hypot(world.x, world.y), 0, "other cannon retains its independent horizontal aim");
  }
});

test("the stowed pair stays behind the back until the near barrel clears the torso, for both facings and body registrations", () => {
  for (const custom of [false, true]) for (const facing of [-1, 1]) {
    const f = fixture();
    if (custom) Object.assign(f.look, api.selectUserHunterVariant(f.look, "ref02-heavy-twin-cannon"));
    Object.assign(f.state.player, { facing, aimAngle: facing > 0 ? 0 : Math.PI });
    f.state.player.casterUnitsV2 = api.createHuntCasterUnitsV2(true, false, f.state.player.aimAngle, facing);
    for (const deployment of [0, .3, .45, .54, .55, .8, 1, .8, .55, .54, .3, 0]) {
      for (const active of [true, false]) {
        for (const id of ["primary", "secondary"])
          f.state.player.casterUnitsV2[id].motion = { ...f.state.player.casterUnitsV2[id].motion, deployment, active };
        f.state.player.casterMotionV1 = f.state.player.casterUnitsV2.primary.motion;
        const [near, far] = geometry(f);
        assert.equal(near.drawsBehindBody, deployment < .55,
          `${custom}/${facing}/${deployment}: near breech stays behind the chest during stowage`);
        assert.equal(far.drawsBehindBody, true, "far cannon never jumps through the body");
      }
    }
  }
});

test("a custom body is retargeted once and both independent servo rays reach the observed point", () => {
  const f = fixture("salvo");
  const selected = api.selectUserHunterVariant(f.look, "ref02-heavy-twin-cannon");
  assert.ok(selected.userVariant);
  Object.assign(f.look, selected);
  for (const side of [-1, 1]) {
    f.state.player.casterUnitsV2 = undefined;
    const target = { x: f.state.player.x + side * 220, y: f.state.player.y + 35 };
    f.input.pointerScreen = { x: target.x - f.state.cameraX, y: target.y - (f.state.cameraY ?? 0) };
    for (let i = 0; i < 12; i++) f.aim(.1);
    for (const unit of geometry(f)) {
      const rec = recorder(); api.drawProducedArsenalLayer(rec.context, f.assets, f.visual, unit.frame, "casterCannon", { appearance: f.look });
      const barrel = f.kit.parts.find(part => part.role === "barrel");
      const matrix = rec.draws.find(draw => draw.image.id === barrel.src).matrix;
      nearPoint(api.transformPoint(matrix, { x: f.visual.muzzle.x - barrel.sourceRect.x, y: f.visual.muzzle.y - barrel.sourceRect.y }),
        unit.muzzle, "custom registered crop mouth");
      const angle = f.state.player.casterUnitsV2[unit.id].motion.aimAngle;
      const rayError = Math.abs((target.x - unit.muzzle.x) * Math.sin(angle) - (target.y - unit.muzzle.y) * Math.cos(angle));
      assert.ok(rayError < .001, `${side}/${unit.id}: pointer ray error ${rayError}`);
    }
  }
});

test("the native DOM and Canvas use identical Wolf pair crop matrices through folding and custom bodies", () => {
  for (const custom of [false, true]) for (const facing of [-1, 1]) for (const deployment of [0, .45, 1]) {
    const f = fixture("salvo");
    if (custom) Object.assign(f.look, api.selectUserHunterVariant(f.look, "ref02-heavy-twin-cannon"));
    const angle = facing > 0 ? -.38 : Math.PI + .38;
    Object.assign(f.state.player, { facing, aimAngle: angle });
    f.state.player.casterUnitsV2 = api.createHuntCasterUnitsV2(true, false, angle, facing);
    for (const id of ["primary", "secondary"])
      f.state.player.casterUnitsV2[id].motion = { ...f.state.player.casterUnitsV2[id].motion, deployment };
    f.state.player.casterMotionV1 = f.state.player.casterUnitsV2.primary.motion;
    const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.look);
    const markup = renderToStaticMarkup(createElement(api.HunterRigPreview, { appearance: f.look,
      armorId: f.loadout.armorId, weaponIds: f.loadout.weaponIds, gearIds: [], rigFrame: frame,
      aiming: true, facing, aimAngle: angle, casterDeployment: deployment, recoil: 0 }));
    assert.equal((markup.match(/data-caster-unit-v2=/g) ?? []).length, 2);
    for (const unit of geometry(f)) {
      // CSS drops fractional depths. Canvas rank 35.5 is therefore depth 35, last in document order.
      const group = markup.match(new RegExp(`data-caster-unit-v2="${unit.id}"[^>]*><span\\b[^>]*data-modular-visual=[^>]*z-index:(\\d+)[;"]`));
      assert.ok(group, `${unit.id}: DOM weapon group`);
      assert.equal(Number(group[1]), unit.drawsBehindBody ? 24 : 35,
        `${custom}/${facing}/${deployment}/${unit.id}: DOM respects the shared stowage depth`);
      if (!unit.drawsBehindBody) assert.doesNotMatch(markup.slice(group.index + group[0].length), /z-index:35[;"]/,
        "no plate of the same depth is painted over the near cannon");
      const rec = recorder(); api.drawProducedArsenalLayer(rec.context, f.assets, f.visual, unit.frame, "casterCannon", { appearance: f.look });
      for (const part of f.kit.parts) {
        const dom = domCropMatrix(markup, `produced-caster-${unit.id}-${part.id}`, part);
        const canvas = rec.draws.find(draw => draw.image.id === part.src).matrix;
        assert.equal(dom.depth, Math.round(part.z), "parts stay ordered inside their weapon's own stacking context");
        for (const key of ["a", "b", "c", "d", "e", "f"])
          near(dom[key], canvas[key], `${custom}/${facing}/${deployment}/${unit.id}/${part.id}/${key}`, .0005);
      }
    }
  }
});

test("alternate mode owns separate heat and cooldown; switching never refills the primary", () => {
  const input = planInput();
  const first = api.planCasterPairShotV2(input);
  assert.equal(first.accepted, true); assert.deepEqual(plain(first.shots.map(shot => shot.id)), ["primary"]);
  assert.equal(first.nextUnit, "secondary");
  assert.equal(first.mechanics.casterSecondaryV2, undefined);
  const heat = first.mechanics.models[api.WOLF_CASTER_MODEL_V2].heat;
  const second = api.planCasterPairShotV2({ ...input, mechanics: first.mechanics, units: { ...input.units, nextUnit: first.nextUnit } });
  assert.equal(second.accepted, true); assert.equal(second.shots[0].id, "secondary");
  near(second.mechanics.models[api.WOLF_CASTER_MODEL_V2].heat, heat, "primary not billed twice");
  near(second.mechanics.casterSecondaryV2.heat, heat, "secondary real heat");
  const third = api.planCasterPairShotV2({ ...input, mechanics: second.mechanics });
  assert.equal(third.accepted, false); assert.equal(third.reason, "cooldown");
  const normalized = api.normalizeWeaponMechanics(second.mechanics);
  assert.notEqual(normalized.casterSecondaryV2, second.mechanics.casterSecondaryV2);
  const cooled = api.tickWeaponMechanics(normalized, .1);
  assert.ok(cooled.casterSecondaryV2.heat < heat);
  near(cooled.casterSecondaryV2.heat, cooled.models[api.WOLF_CASTER_MODEL_V2].heat, "same real cooling rate, once per unit");
  near(second.mechanics.casterSecondaryV2.heat, heat, "no mutation of checkpoint input");
  const disabled = api.planCasterPairShotV2({ ...input, appearance: appearance(null), mechanics: second.mechanics });
  assert.equal(disabled.accepted, false); near(disabled.mechanics.casterSecondaryV2.heat, heat, "off is not a refill");
});

test("salvo is atomic on battery, heat, cooldown, folding and blocked mouths", () => {
  const input = planInput("salvo");
  input.units.primary.chargeSeconds = .4; input.units.secondary.chargeSeconds = 1.4;
  const accepted = api.planCasterPairShotV2(input);
  assert.equal(accepted.accepted, true); assert.equal(accepted.shots.length, 2);
  near(accepted.energyCost, accepted.shots.reduce((sum, shot) => sum + shot.attack.energyCost, 0), "two real costs, one debit");
  assert.ok(accepted.mechanics.casterSecondaryV2.heat > accepted.mechanics.models[api.WOLF_CASTER_MODEL_V2].heat);
  const original = api.normalizeWeaponMechanics(accepted.mechanics);
  original.models[api.WOLF_CASTER_MODEL_V2].heat = 0;
  original.models[api.WOLF_CASTER_MODEL_V2].cooldownRemainingSecondsV2 = 0;
  original.casterSecondaryV2.heat = 99; original.casterSecondaryV2.overheated = true;
  original.casterSecondaryV2.cooldownRemainingSecondsV2 = 0;
  const before = plain(original);
  const refused = api.planCasterPairShotV2({ ...input, mechanics: original });
  assert.equal(refused.reason, "overheated"); assert.equal(refused.accepted, false);
  assert.deepEqual(plain(refused.mechanics), before); assert.deepEqual(plain(original), before);
  for (const extra of [{ energy: accepted.energyCost - .001 }, { obstructed: { secondary: true } },
    { units: { ...input.units, secondary: { ...input.units.secondary, motion: { ...input.units.secondary.motion, deployment: .99 } } } }]) {
    const denied = api.planCasterPairShotV2({ ...input, ...extra });
    assert.equal(denied.accepted, false); assert.equal(denied.shots.length, 0); assert.equal(denied.energyCost, 0);
    assert.deepEqual(plain(denied.mechanics), plain(input.mechanics));
  }
});

test("native hunt emits full shots from both distinct Canvas mouths, without biomask or resource duplication", () => {
  const f = fixture("salvo"); f.state.player.maskOn = false;
  for (let i = 0; i < 6; i++) f.aim(.1);
  assert.equal(f.state.plasmaLock, null);
  const before = f.state.player.energy;
  const charges = plain(f.state.player.casterUnitsV2);
  f.fire(); assert.equal(f.state.projectiles.length, 2);
  const units = geometry(f);
  let expectedCost = 0;
  for (const shot of f.state.projectiles) {
    const unit = units.find(unit => unit.id === shot.casterUnitIdV2);
    nearPoint(shot, unit.muzzle, `${shot.casterUnitIdV2}: physical mouth`);
    const expected = api.resolveWeaponModelAttack("plasma-caster", api.effectiveWeaponStats("plasma-caster", saved.inventory.weaponUpgrades["plasma-caster"]),
      charges[shot.casterUnitIdV2].chargeSeconds, api.WOLF_CASTER_MODEL_V2);
    expectedCost += expected.energyCost;
    near(shot.damage, expected.damage, "full per-barrel damage, not split burst");
    near(Math.atan2(shot.velocityY, shot.velocityX), f.state.player.casterUnitsV2[shot.casterUnitIdV2].motion.aimAngle, "actual servo axis");
    assert.equal(shot.color, "#d743ab"); assert.equal(shot.coverGraceSeconds, 0.14); // same launch grace as every weapon (main)
    nearPoint(shot.launchGraceOriginV279, shot, "grace is bound to this cannon's own mouth");
    const rec = recorder(); api.drawHuntCasterPairUnitV2(rec.context, f.state, f.loadout, f.look, f.assets, unit, false);
    assert.equal(rec.glows.length, 2); nearPoint(rec.glows[0], shot, "same emission flash mouth");
  }
  near(before - f.state.player.energy, expectedCost, "single atomic debit of both costs");
  f.fire(); assert.equal(f.state.projectiles.length, 2); near(before - f.state.player.energy, expectedCost, "repeated blocked input spends nothing");
});

test("a completed lock sends both salvo shots from their own mouths to the locked point, like the single cannon on main", () => {
  const f = fixture("salvo"); for (let i = 0; i < 5; i++) f.aim(.1);
  const point = { x: f.state.player.x + 260, y: f.state.player.y - 190 };
  f.state.player.maskOn = true; f.state.plasmaLock = { targetId: "locked", point, progress: 1 };
  f.fire(); assert.equal(f.state.projectiles.length, 2);
  for (const shot of f.state.projectiles) {
    nearPoint(shot, geometry(f).find(unit => unit.id === shot.casterUnitIdV2).muzzle, "real mouth");
    near(Math.atan2(shot.velocityY, shot.velocityX), Math.atan2(point.y - shot.y, point.x - shot.x), "locked point");
  }
  const partial = fixture("salvo"); for (let i = 0; i < 5; i++) partial.aim(.1);
  partial.state.player.maskOn = true; partial.state.plasmaLock = { targetId: "locked", point, progress: .9 };
  partial.fire(); assert.equal(partial.state.projectiles.length, 2);
  for (const shot of partial.state.projectiles)
    near(Math.atan2(shot.velocityY, shot.velocityX), partial.state.player.casterUnitsV2[shot.casterUnitIdV2].motion.aimAngle,
      "an unfinished lock never steers the shot");
});

test("outside aiming both cannons rest with the body while the servos keep their own angle", () => {
  const f = fixture("salvo");
  const frameOf = () => api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.look);
  const motions = angle => Object.fromEntries(["primary", "secondary"].map(id =>
    [id, { ...f.state.player.casterUnitsV2[id].motion, deployment: 1, aimAngle: angle }]));
  for (let i = 0; i < 90; i++) f.aim();
  f.state.player.aiming = false;
  const resting = angle => api.resolveCasterPairGeometryV2(frameOf(), f.look, f.loadout.weaponIds, motions(angle), false);
  const raised = resting(-.9), level = resting(.2);
  assert.equal(raised.length, 2);
  raised.forEach((unit, index) => nearPoint(unit.muzzle, level[index].muzzle, unit.id));
  const tracking = api.resolveCasterPairGeometryV2(frameOf(), f.look, f.loadout.weaponIds, motions(-.9), true);
  tracking.forEach((unit, index) => assert.ok(
    Math.hypot(unit.muzzle.x - raised[index].muzzle.x, unit.muzzle.y - raised[index].muzzle.y) > 4, unit.id));
});

test("holding first-person gear charges neither cannon", () => {
  const f = fixture("salvo"); f.input.firstPersonGearV1 = 0; f.aim(.1); f.aim(.1);
  for (const id of ["primary", "secondary"]) near(f.state.player.casterUnitsV2[id].chargeSeconds, 0, id);
  f.input.firstPersonGearV1 = undefined; f.aim(.1);
  for (const id of ["primary", "secondary"]) assert.ok(f.state.player.casterUnitsV2[id].chargeSeconds > 0, id);
});

test("native alternate fire can use the second cannon while the first recovers; servo convergence stays independent", () => {
  const f = fixture(); for (let i = 0; i < 5; i++) f.aim(.1);
  assert.notEqual(f.state.player.casterUnitsV2.primary.motion.aimAngle, f.state.player.casterUnitsV2.secondary.motion.aimAngle);
  const oldPrimary = f.state.player.casterUnitsV2.primary.motion.aimAngle;
  f.input.pointerScreen = { x: 2000 - f.state.cameraX, y: 300 - (f.state.cameraY ?? 0) };
  f.aim(1 / 120); f.fire(); f.fire();
  assert.deepEqual(plain(f.state.projectiles.map(shot => shot.casterUnitIdV2)), ["primary", "secondary"]);
  assert.ok(Math.abs(f.state.player.casterUnitsV2.primary.motion.aimAngle - oldPrimary) <= 7.5 / 120 + 1e-8);
  for (const shot of f.state.projectiles) {
    const unit = geometry(f).find(unit => unit.id === shot.casterUnitIdV2);
    nearPoint(shot, unit.muzzle, "changing target never snaps launch away from visible barrel");
  }
  f.fire(); assert.equal(f.state.projectiles.length, 2);
});

test("switching from another weapon preserves its positive recovery on both cannons without resetting heat", () => {
  const f = fixture(); f.aim(.1); f.fire(); f.fire();
  f.tick(1); f.state.player.weaponCooldown = 0;
  api.selectWeaponSlot(f.state, f.loadout, 0, f.look);
  f.state.player.weaponCooldown = .37; // Actual recovery owned by the previously selected weapon.
  const before = plain(f.state.player.weaponMechanics);
  api.selectWeaponSlot(f.state, f.loadout, 1, f.look);
  for (const id of ["primary", "secondary"])
    near(api.casterUnitCooldownV2(f.state.player.weaponMechanics, id), .37, "swap cannot bypass recovery");
  near(f.state.player.weaponMechanics.models[api.WOLF_CASTER_MODEL_V2].heat, before.models[api.WOLF_CASTER_MODEL_V2].heat, "primary heat retained");
  near(f.state.player.weaponMechanics.casterSecondaryV2.heat, before.casterSecondaryV2.heat, "secondary heat retained");
  const energy = f.state.player.energy; f.fire();
  assert.equal(f.state.projectiles.length, 2); near(f.state.player.energy, energy, "no swapped free shot");
  f.tick(.38); f.aim(0); f.fire();
  assert.equal(f.state.projectiles.length, 3, "recovery eventually releases the next real cannon");
  const legacy = fixture(); legacy.state.player.activeWeaponSlot = 0; legacy.state.player.weaponCooldown = .28;
  assert.equal(legacy.state.player.weaponMechanics, undefined);
  api.selectWeaponSlot(legacy.state, legacy.loadout, 1, legacy.look);
  near(legacy.state.player.weaponCooldown, .28, "legacy player recovery itself stays unchanged");
  for (const id of ["primary", "secondary"])
    near(api.casterUnitCooldownV2(legacy.state.player.weaponMechanics, id), .28, "legacy cooldown is inherited without stored unit states");
  const inherited = api.deferCasterPairRecoveryV2(f.state.player.weaponMechanics, .1);
  assert.ok(inherited.models[api.WOLF_CASTER_MODEL_V2].cooldownRemainingSecondsV2 >=
    f.state.player.weaponMechanics.models[api.WOLF_CASTER_MODEL_V2].cooldownRemainingSecondsV2, "shorter external recovery never truncates the unit's own recovery");
});

test("native salve preflight refuses a blocked second muzzle before the first can spend energy", () => {
  const f = fixture("salvo"); f.aim(.1);
  const unit = geometry(f).find(unit => unit.id === "secondary");
  f.state.world.covers = [{ id: "second-mouth-cover", x: unit.muzzle.x - 1, y: unit.muzzle.y - 1, width: 2, height: 2 }];
  const first = geometry(f).find(unit => unit.id === "primary");
  const shoulder = { x: first.frame.bones.armFrontUpper.e, y: first.frame.bones.armFrontUpper.f };
  assert.equal(api.sweptProjectileImpactTime(shoulder, first.muzzle, 0, f.state.world.covers[0]), null,
    "the first barrel is clear, so refusal is caused by the second physical barrel");
  const energy = f.state.player.energy, mechanisms = plain(f.state.player.weaponMechanics);
  f.fire(); assert.equal(f.state.projectiles.length, 0); near(f.state.player.energy, energy, "no first cannon debit");
  assert.deepEqual(plain(f.state.player.weaponMechanics), mechanisms);
});

test("folding, treatment, extraction, pause and equipment changes interrupt both charges safely", () => {
  for (const reason of ["climb", "treatment", "extract", "pause", "slot", "energy"]) {
    const f = fixture("salvo"); f.aim(.1);
    if (reason === "climb") f.state.player.climbing = true;
    if (reason === "treatment") f.state.player.medicompTreatment = { interrupted: false, phase: "position" };
    if (reason === "extract") f.state.trophyExtracting = true;
    if (reason === "pause") { f.state.paused = true; api.interruptPlayerWeapons(f.state); }
    if (reason === "slot") api.selectWeaponSlot(f.state, f.loadout, 0, f.look);
    if (reason === "energy") f.state.energyWeaponsLocked = true;
    f.aim(.1);
    for (const id of ["primary", "secondary"]) near(f.state.player.casterUnitsV2[id].chargeSeconds, 0, `${reason}: no stored charge`);
    const energy = f.state.player.energy; f.fire(); near(f.state.player.energy, energy, `${reason}: no battery change`);
    assert.equal(f.state.projectiles.filter(shot => shot.weaponId === "plasma-caster").length, 0);
  }
});

test("checkpoint clones clear transient unit poses and charges but retain independent heat and recovery", () => {
  const f = fixture("salvo"); f.aim(.1); f.fire();
  const cloned = api.clonePlayerState(f.state.player);
  assert.equal(cloned.casterUnitsV2, undefined); assert.equal(cloned.casterMotionV1, undefined);
  assert.ok(cloned.weaponMechanics.casterSecondaryV2.heat > 0);
  assert.ok(cloned.weaponMechanics.casterSecondaryV2.cooldownRemainingSecondsV2 > 0);
  assert.notEqual(cloned.weaponMechanics.casterSecondaryV2, f.state.player.weaponMechanics.casterSecondaryV2);
  assert.equal(api.isWeaponMechanicsSnapshot(cloned.weaponMechanics), true);
  const checkpoint = api.captureCheckpoint(f.state);
  assert.equal(checkpoint.player.casterUnitsV2, undefined);
  assert.deepEqual(plain(checkpoint.player.weaponMechanics.casterSecondaryV2), plain(cloned.weaponMechanics.casterSecondaryV2));
  const heat = checkpoint.player.weaponMechanics.casterSecondaryV2.heat;
  f.tick(.2); near(checkpoint.player.weaponMechanics.casterSecondaryV2.heat, heat, "checkpoint is isolated from live cooling");
  for (const mode of ["retry", "resume"]) {
    const restored = api.restoreCheckpoint(f.state, checkpoint, mode);
    assert.equal(restored.player.casterUnitsV2, undefined); assert.equal(restored.player.casterMotionV1, undefined);
    near(restored.player.weaponMechanics.casterSecondaryV2.heat, heat, `${mode}: secondary heat persists`);
    assert.notEqual(restored.player.weaponMechanics.casterSecondaryV2, checkpoint.player.weaponMechanics.casterSecondaryV2);
    api.updateAimState(restored, f.input, f.loadout, 0, saved.inventory, f.look);
    const energy = restored.player.energy, projectiles = restored.projectiles.length;
    api.playerWeapon(restored, f.mission, f.loadout, saved.inventory, f.look);
    near(restored.player.energy, energy, `${mode}: retained recovery prevents an immediate free shot`);
    assert.equal(restored.projectiles.length, projectiles);
    assert.equal(restored.player.casterUnitsV2.primary.chargeSeconds, 0);
    assert.equal(restored.player.casterUnitsV2.secondary.chargeSeconds, 0);
  }
  const invalid = plain(cloned.weaponMechanics); invalid.casterSecondaryV2.cooldownRemainingSecondsV2 = -1;
  assert.equal(api.isWeaponMechanicsSnapshot(invalid), false);
});
