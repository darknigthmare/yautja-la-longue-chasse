import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/huntWeaponEffectsV276';
  export * from './app/game/systems/phgWeaponBurnV275';
  export {adultHydraBurnAttachmentV276, adultHydraCue} from './app/game/systems/adultHydraSprite';
  export {createVisionCanvasContext, withVisionSignature} from './app/game/visionCanvas';
  export {getVisionResponse} from './app/game/visionMaterials';
`, resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const shot = { weaponId: "wrist-cannon", weaponModelId: "city-wrist-launcher-phg", hostile: false };
const actor = () => ({ x: 30, y: 20, width: 44, height: 80, alive: true, active: true,
  weaponBurnV275: m.applyWeaponBurnV275(null, "wrist-cannon", shot.weaponModelId) });

function recorder() {
  const paints = [], path = [], stack = [];
  return { paints, path, globalAlpha: 1, fillStyle: "#010203", strokeStyle: "#000000", shadowColor: "#000000",
    globalCompositeOperation: "source-over", shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    save() { stack.push({ globalAlpha: this.globalAlpha, fillStyle: this.fillStyle }); },
    restore() { Object.assign(this, stack.pop()); },
    beginPath() { path.length = 0; }, closePath() { path.push(["close"]); },
    moveTo(...p) { path.push(["move", ...p]); }, bezierCurveTo(...p) { path.push(["curve", ...p]); },
    ellipse(...p) { path.push(["ellipse", ...p]); },
    fill() { paints.push({ color: this.fillStyle, alpha: this.globalAlpha, path: structuredClone(path) }); },
    fillRect(...p) { paints.push({ color: this.fillStyle, alpha: this.globalAlpha, rect: p }); },
  };
}

test("the actual PHG wrist payload is hot but does not impersonate a plasma charge", () => {
  const fire = m.huntProjectileVisionV276(shot);
  const plasma = m.huntProjectileVisionV276({ ...shot, weaponModelId: "assassin-wrist-cannon-neca" });
  assert.equal(fire.material, "fire"); assert.equal(plasma.material, "plasma");
  assert.ok(fire.heat > .9 && plasma.heat > .9);
  assert.ok(fire.electrical < plasma.electrical / 4);
  for (const weaponId of ["energy-rifle", "plasma-caster"]) assert.equal(m.huntProjectileVisionV276({ weaponId }).material, "plasma");
  const thermal = m.getVisionResponse("thermal", fire);
  assert.ok(thermal[0] > thermal[2]);
});

test("paint, equipped slot and charge cannot reclassify an in-flight physical payload", () => {
  const physical = { weaponId: "spear-gun", weaponModelId: "feral-crossbolt-gun-phg" };
  assert.equal(m.huntProjectileVisionV276(physical).material, "metal");
  assert.deepEqual(plain(m.huntProjectileVisionV276({ ...physical, color: "#ff0000", activeWeaponId: "plasma-caster", charge: 1 })),
    plain(m.huntProjectileVisionV276(physical)));
  assert.equal(m.huntProjectileVisionV276({ weaponId: "smart-disc" }).material, "technology");
  const pickup = m.huntProjectileVisionV276({ weaponId: "smart-disc", spentPickup: true });
  assert.equal(pickup.material, "metal"); assert.equal(pickup.electrical, 0); assert.ok(pickup.heat < .3);
  assert.equal(m.huntProjectileVisionV276({ ...shot, netCaptureV275: { durationSeconds: 5 } }).electrical, 0);
  assert.equal(m.huntProjectileVisionV276({ weaponId: null, hostile: true }).predtech, 0);
  assert.equal(m.huntProjectileVisionV276({ weaponId: null, hostile: true, payloadV276: "plasma" }).material, "plasma");
  assert.equal(m.huntProjectileVisionV276({ weaponId: null, hostile: true, color: "#ff3300" }).material, "metal");
  assert.equal(m.huntProjectileVisionV276({ weaponId: "sword", hostile: false, payloadV276: "plasma" }).material, "metal");
});

test("burn VFX follows only a confirmed living target and never advances the damage clock", () => {
  const target = actor(), before = structuredClone(target), ctx = recorder();
  assert.equal(m.drawHuntWeaponBurnV276(ctx, target), true);
  assert.equal(ctx.paints.length, 13); assert.deepEqual(plain(target), plain(before));
  assert.equal(ctx.globalAlpha, 1); assert.equal(ctx.fillStyle, "#010203");
  for (const invalid of [{ ...target, alive: false }, { ...target, active: false },
    { ...target, weaponBurnV275: undefined }, { ...target, width: NaN },
    { ...target, weaponBurnV275: { ...target.weaponBurnV275, remainingSeconds: 0 } }]) {
    const empty = recorder(); assert.equal(m.drawHuntWeaponBurnV276(empty, invalid), false); assert.equal(empty.paints.length, 0);
  }
});

test("pause and serialization preserve geometry while simulation time animates and expires it", () => {
  const target = actor(), first = recorder(), restored = recorder(), advanced = recorder();
  m.drawHuntWeaponBurnV276(first, target);
  m.drawHuntWeaponBurnV276(restored, plain(target));
  assert.deepEqual(first.paints, restored.paints);
  const later = { ...target, weaponBurnV275: m.tickWeaponBurnV275(target.weaponBurnV275, .25).state };
  m.drawHuntWeaponBurnV276(advanced, later); assert.notDeepEqual(first.paints, advanced.paints);
  const expired = { ...target, weaponBurnV275: m.tickWeaponBurnV275(target.weaponBurnV275, 4).state };
  assert.equal(m.drawHuntWeaponBurnV276(recorder(), expired), false);
  const extinguished = { ...target, weaponBurnV275: m.tickWeaponBurnV275(target.weaponBurnV275, 0, true).state };
  assert.equal(m.drawHuntWeaponBurnV276(recorder(), extinguished), false);
});

test("reduced motion removes sparks and freezes flame motion without claiming an absent effect", () => {
  const target = actor(), first = recorder(), later = recorder();
  m.drawHuntWeaponBurnV276(first, target, { reducedMotion: true });
  m.drawHuntWeaponBurnV276(later, { ...target, weaponBurnV275: m.tickWeaponBurnV275(target.weaponBurnV275, .5).state }, { reducedMotion: true });
  assert.equal(first.paints.length, 10); assert.deepEqual(first.paints, later.paints);
  assert.equal(m.drawHuntWeaponBurnV276(recorder(), target, { alpha: 0 }), false);
  const fading = recorder();
  m.drawHuntWeaponBurnV276(fading, { ...target, weaponBurnV275: { ...target.weaponBurnV275, remainingSeconds: .1 } }, { reducedMotion: true });
  assert.ok(fading.paints.every(p => p.alpha < .25));
});

test("localized thermal flames restore the actor signature and do not become predtech", () => {
  const target = actor(), native = recorder(), spectral = m.createVisionCanvasContext(native, "thermal");
  m.withVisionSignature(spectral, { material: "vegetation" }, () => {
    spectral.fillStyle = "#ffffff"; spectral.fillRect(0, 0, 2, 2);
    m.drawHuntWeaponBurnV276(spectral, target, { reducedMotion: true });
    spectral.fillStyle = "#ffffff"; spectral.fillRect(4, 0, 2, 2);
  });
  assert.equal(native.paints[0].color, native.paints.at(-1).color);
  assert.notEqual(native.paints[1].color, native.paints[0].color);
  const pred = recorder(); m.drawHuntWeaponBurnV276(m.createVisionCanvasContext(pred, "predtech"), target, { reducedMotion: true });
  assert.notEqual(pred.paints[0].color, native.paints[1].color);
});

test("Hydra burns follow the selected live joint under motion and facing", () => {
  const hydra = { x: 100, y: 30, width: 300, height: 220, facing: -1, alive: true,
    velocityX: 0, pendingAttackId: null, telegraph: 0, hitFlash: 0, hitStunSeconds: 0,
    hydraHeads: { morsure: 100, feinte: 100, bile: 100, target: "morsure" } };
  const idle = { motion: "veille", progress: 0, winding: false };
  const one = m.adultHydraBurnAttachmentV276(hydra, "morsure", 0, idle, true);
  const opposite = m.adultHydraBurnAttachmentV276({ ...hydra, facing: 1 }, "morsure", 0, idle, true);
  assert.ok(one && opposite);
  assert.ok(Math.abs((one.x + one.width / 2) + (opposite.x + opposite.width / 2) - (hydra.x * 2 + hydra.width)) < 1e-8);
  assert.notDeepEqual(plain(m.adultHydraBurnAttachmentV276(hydra, "morsure", 0,
    { motion: "jaillissement", progress: .5, winding: true }, true)), plain(one));
  assert.equal(m.adultHydraBurnAttachmentV276({ ...hydra, hydraHeads: { ...hydra.hydraHeads, morsure: 0 } }, "morsure", 0, idle, true), null);
  const target = { ...actor(), weaponBurnV275: m.applyWeaponBurnV275(null, "wrist-cannon", shot.weaponModelId, "projectile", "morsure") };
  assert.equal(m.drawHuntWeaponBurnV276(recorder(), target), false);
  assert.equal(m.drawHuntWeaponBurnV276(recorder(), target, { attachment: one }), true);
});
