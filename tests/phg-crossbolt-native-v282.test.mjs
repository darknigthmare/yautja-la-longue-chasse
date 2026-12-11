import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build, stop } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, playerWeapon, updatePlayer, updateProjectiles, drawHunterHandWeapon,
    drawHunterProjectilePayloadV276, queueProducedArsenalRuntime, createEmptyHunterAssetBank,
    updatePlayerWeaponMechanics, selectWeaponSlot, interruptPlayerWeapons, captureCheckpoint,
    serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export * from './systems/phgCrossboltV282';
  export * from './hunterRig';
  export {producedArsenalById, producedArsenalEntryVisual, producedArsenalAimRegistration, producedArsenalMuzzlePoint} from './producedArsenal';
  export {HunterRigPreview} from './HunterRigPreview';
  export {parseIslesPresentationFrameV269, buildIslesHunterAppearanceV269} from './isles/islesHunterPresentationV269';
  export {createIslesRemoteHuntersV269} from './isles/islesRemoteHunterV269';
  export function decodeCrossboltCheckpointJsonV283(serialized) {
    return deserializeActiveHuntCheckpoint(JSON.parse(serialized));
  }
  export function crossboltQuietInputV282() { return {keyboardHeld:new Set(), touchHeld:new HuntHeldControls(),
    gamepadHeld:new Set(), pressed:new Set(), previousGamepadButtons:[], activeGamepadIndex:null,
    gamepadNeedsNeutral:true, gamepadDialogActions:[], pointerScreen:null}; }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
stop();
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports, bolt = m.PHG_CROSSBOLT_V282;
const plain = value => JSON.parse(JSON.stringify(value));
const weapon = m.producedArsenalEntryVisual(m.producedArsenalById(bolt.modelId));
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

function context() {
  let matrix = identity();
  const saved = [], draws = [];
  const ctx = { draws,
    save() { saved.push({ ...matrix }); }, restore() { assert.ok(saved.length); matrix = saved.pop(); },
    transform(a, b, c, d, e, f) { matrix = m.multiplyAffine(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); },
    rotate(a) { this.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); },
    scale(x, y) { this.transform(x, 0, 0, y, 0, 0); },
    drawImage(image, ...args) { draws.push({ image, matrix: { ...matrix }, args }); },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {},
    depth: () => saved.length,
  };
  return ctx;
}
function fixture(modelId = bolt.modelId) {
  const save = m.defaultSave("2026-12-10T13:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", "spear-gun"];
  save.appearance.producedArsenalSelections = { "spear-gun": modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, activeWeaponSlot: 1, grounded: true,
    facing: 1, aiming: true, aimAngle: 0, energy: state.player.maxEnergy });
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  const bank = m.createEmptyHunterAssetBank();
  const image = { src: bolt.src, naturalWidth: bolt.width, naturalHeight: bolt.height };
  bank.hunterProducedArsenal[bolt.id] = image;
  return { save, mission, state, bank, image };
}
function hand(f) {
  const ctx = context(), before = JSON.stringify(f.state);
  const frame = m.solveHunterRig({ pose: f.state.player.climbing ? "climb" : "idle", facing: f.state.player.facing,
    phase: 0, worldX: f.state.player.x, worldY: f.state.player.y,
    scale: f.state.player.height / 384, aimAngle: f.state.player.aimAngle });
  m.drawHunterHandWeapon(ctx, f.state, f.save.loadout, f.bank, frame, f.save.appearance);
  assert.equal(JSON.stringify(f.state), before, "drawing never mutates the native hunt");
  assert.equal(ctx.depth(), 0);
  return ctx.draws;
}
function reload(f) {
  const input = m.crossboltQuietInputV282();
  for (let i = 0; i < 180 && f.state.player.weaponCooldown > 0; i++) {
    f.state.elapsed += 1 / 60;
    m.updatePlayer(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance,
      "hunter", input, 1 / 60, () => assert.fail("the bounded reload fixture must remain in its hunt"));
  }
  assert.equal(f.state.player.weaponCooldown, 0, "the production player step completes the existing cooldown");
}

function emptyMagazine(f) {
  assert.ok(f.state.player.weaponAmmo[1] > 3, "the real initial reserve outlasts one magazine");
  for (let shot = 0; shot < 3; shot++) {
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    reload(f);
  }
  assert.equal(f.state.player.weaponMechanics.models[bolt.modelId].magazineRemaining, 0);
  assert.equal(f.state.projectiles.length, 3);
}

function stepMechanism(f, seconds) {
  m.updatePlayerWeaponMechanics(f.state, f.save.loadout, f.save.appearance, seconds);
}

test("the separate native PNG is pinned and adds no equipment identity or replacement of the V280 gun", async () => {
  const raw = await readFile(root + "public" + bolt.src);
  assert.equal(raw.length, bolt.bytes);
  assert.equal(createHash("sha256").update(raw).digest("hex"), bolt.sha256);
  assert.equal(raw.readUInt32BE(16), bolt.width); assert.equal(raw.readUInt32BE(20), bolt.height);
  assert.equal(weapon.id, bolt.weaponVisualId); assert.equal(weapon.sha256, bolt.weaponSha256);
  assert.equal(m.producedArsenalById(bolt.id), null);
  assert.equal(bolt.artStatus, "generated-unvalidated"); assert.equal(bolt.canonicalFidelity, "not-certified-1-to-1");
});

test("the loaded tip stays on the unchanged native muzzle for both facings, walking and aimed hand matrices", () => {
  const bind = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
  for (const facing of [-1, 1]) for (const pose of ["idle", "walk", "run"]) for (const angle of [-.7, 0, .7]) {
    const aimAngle = facing === 1 ? angle : Math.PI - angle;
    const frame = m.solveHunterRig({ pose, phase: .37, facing, aimAngle, speed: 150 });
    let mount = m.relativeBoneMatrix(frame, bind, "handFront");
    mount = m.multiplyAffine(mount, m.producedArsenalAimRegistration(mount, aimAngle, weapon.registration.rigPivot));
    const tip = m.transformPoint(m.multiplyAffine(mount, m.phgCrossboltLoadedMatrixV282(weapon)), bolt.tip);
    const muzzle = m.producedArsenalMuzzlePoint(weapon, mount);
    close(tip.x, muzzle.x); close(tip.y, muzzle.y);
  }
  assert.equal(m.phgCrossboltLoadedMatrixV282({ ...weapon, id: "feral-spear-gun-neca" }), null);
  assert.equal(m.phgCrossboltLoadedMatrixV282({ ...weapon, sha256: "0".repeat(64) }), null);
});

test("only the equipped Crossbolt queues the native component and mismatched dimensions remain unavailable", () => {
  const f = fixture(), paths = [];
  m.queueProducedArsenalRuntime(f.save.appearance, f.save.loadout, f.bank, (path, assign) => {
    paths.push(path); if (path === bolt.src) assign(f.image);
  });
  assert.equal(paths.filter(path => path === bolt.src).length, 1);
  assert.equal(f.bank.hunterProducedArsenal[bolt.id], f.image);
  m.queueProducedArsenalRuntime(f.save.appearance, f.save.loadout, f.bank, (path, assign) => {
    if (path === bolt.src) assign({ ...f.image, naturalWidth: 1 });
  });
  assert.equal(f.bank.hunterProducedArsenal[bolt.id], null);
  const other = fixture("feral-spear-gun-neca"), otherPaths = [];
  m.queueProducedArsenalRuntime(other.save.appearance, other.save.loadout, other.bank, path => otherPaths.push(path));
  assert.equal(otherPaths.includes(bolt.src), false);
});

test("the real native shot removes the loaded bolt, then the native cooldown restores it even while the old projectile lives", () => {
  const f = fixture(), ammo = f.state.player.weaponAmmo[1];
  assert.equal(hand(f).length, 1);
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.projectiles.length, 1); assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
  assert.ok(f.state.player.weaponCooldown > 0); assert.equal(hand(f).length, 0);
  reload(f);
  assert.equal(f.state.projectiles.length, 1, "the loaded visual is not tied to another round's flight lifetime");
  assert.equal(hand(f).length, 1);
  assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
});

test("a dry native weapon stays empty after cooldown and compact carry never exposes the loaded layer", () => {
  const f = fixture(); f.state.player.weaponAmmo[1] = 1;
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  reload(f); assert.equal(f.state.player.weaponAmmo[1], 0); assert.equal(hand(f).length, 0);
  f.state.player.weaponAmmo[1] = 2; f.state.player.climbing = true; assert.equal(hand(f).length, 0);
  assert.equal(hand(fixture("feral-spear-gun-neca")).length, 0);
  for (const value of [undefined, NaN, Infinity]) assert.equal(m.phgCrossboltLoadedV282(bolt.modelId, value, 0), false);
});

test("V283: three paid shots empty the visible chamber until the real magazine rearm finishes", () => {
  const f = fixture(), reserve = f.state.player.weaponAmmo[1];
  emptyMagazine(f);
  assert.equal(f.state.player.weaponAmmo[1], reserve - 3);
  assert.equal(hand(f).length, 0, "reserve ammunition is not a loaded chamber");
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.weaponMechanics.models[bolt.modelId].reloadRemainingSeconds, 1.25);
  assert.equal(hand(f).length, 0, "starting the real rearm does not load a bolt early");
  stepMechanism(f, .625);
  assert.equal(hand(f).length, 0, "a partial rearm remains visibly empty");
  stepMechanism(f, .625);
  assert.ok(f.state.player.weaponMechanics.models[bolt.modelId].magazineRemaining > 0);
  assert.equal(hand(f).length, 1, "the actual magazine completion restores the native bolt");
  assert.equal(f.state.player.weaponAmmo[1], reserve - 3, "rendering and rearming spend no extra round");
  assert.equal(f.state.projectiles.length, 3, "all three already paid projectiles remain independent");
});

test("V283: interrupted rearm stays empty across native pause and weapon changes without inventing a deployment delay", () => {
  const f = fixture(); emptyMagazine(f);
  for (const interrupt of [
    () => m.interruptPlayerWeapons(f.state),
    () => {
      m.selectWeaponSlot(f.state, f.save.loadout, 0, f.save.appearance);
      stepMechanism(f, .05);
      m.selectWeaponSlot(f.state, f.save.loadout, 1, f.save.appearance);
    },
  ]) {
    stepMechanism(f, 1);
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    stepMechanism(f, .5);
    assert.ok(f.state.player.weaponMechanics.models[bolt.modelId].reloadRemainingSeconds > 0);
    interrupt();
    assert.equal(f.state.player.weaponMechanics.models[bolt.modelId].reloadRemainingSeconds, 0);
    assert.equal(hand(f).length, 0, "interrupting cannot replenish the chamber");
  }
  stepMechanism(f, 1);
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  stepMechanism(f, 1.25);
  assert.equal(hand(f).length, 1);
  m.selectWeaponSlot(f.state, f.save.loadout, 0, f.save.appearance);
  stepMechanism(f, .05);
  m.selectWeaponSlot(f.state, f.save.loadout, 1, f.save.appearance);
  const deployment = f.state.player.weaponMechanics.models[bolt.modelId].deployment;
  assert.ok(deployment < 1, "the actual stored mechanism has not finished deploying");
  assert.equal(hand(f).length, 1, "this model has zero native deployment delay, so a loaded weapon remains ready");
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.projectiles.length, 4, "the unchanged gameplay permits immediate firing after that slot change");
  reload(f);
  assert.equal(hand(f).length, 1);
});

test("V283: a native checkpoint preserves the empty chamber and the remaining magazine rearm", () => {
  const f = fixture(); emptyMagazine(f);
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  stepMechanism(f, .5);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const envelope = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = m.decodeCrossboltCheckpointJsonV283(JSON.stringify(envelope));
  assert.ok(decoded, "the existing checksum and schema accept this native checkpoint");
  f.state = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  const saved = f.state.player.weaponMechanics.models[bolt.modelId];
  assert.equal(saved.magazineRemaining, 0);
  assert.equal(saved.reloadRemainingSeconds, .75);
  assert.equal(hand(f).length, 0, "resume cannot turn reserve ammunition into a chambered bolt");
  stepMechanism(f, .75);
  assert.equal(hand(f).length, 1);
});

test("the same native sprite follows the paid projectile tip without changing its state or subsequent collision result", () => {
  const f = fixture(), control = fixture();
  for (const one of [f, control]) m.playerWeapon(one.state, one.mission, one.save.loadout, one.save.inventory, one.save.appearance);
  const shot = f.state.projectiles[0], before = JSON.stringify(shot), ctx = context();
  m.drawHunterProjectilePayloadV276(ctx, f.state, f.save.appearance, f.bank, shot);
  assert.equal(ctx.draws.length, 1); assert.equal(ctx.draws[0].image, f.image);
  const point = m.transformPoint(ctx.draws[0].matrix, bolt.tip); close(point.x, shot.x); close(point.y, shot.y);
  assert.equal(JSON.stringify(shot), before); assert.equal(ctx.depth(), 0);
  for (let i = 0; i < 12; i++) for (const one of [f, control]) m.updateProjectiles(one.state, one.mission, 1 / 60);
  assert.deepEqual(plain(f.state.projectiles), plain(control.state.projectiles));
  assert.deepEqual(plain(f.state.player.weaponAmmo), plain(control.state.player.weaponAmmo));
  const throwing = context(); throwing.drawImage = () => { throw Error("observed canvas failure"); };
  assert.throws(() => m.drawPhgCrossboltV282(throwing, f.image, identity()), /observed canvas failure/);
  assert.equal(throwing.depth(), 0, "an exception cannot leak the component transform");
});

test("the native equipment preview is explicitly loaded by default and respects empty, recoil and folded presentation", () => {
  const f = fixture();
  const preview = extra => renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: f.save.appearance, armorId: f.save.loadout.armorId, weaponIds: f.save.loadout.weaponIds,
    gearIds: f.save.loadout.gearIds, ...extra,
  }));
  assert.equal((preview({}).match(/data-rig-slot="crossbolt-loaded-v282"/g) ?? []).length, 1);
  for (const extra of [{ crossboltLoaded: false }, { recoil: .5 }, { pose: "climb" }])
    assert.doesNotMatch(preview(extra), /data-rig-slot="crossbolt-loaded-v282"/);
});

test("the optional remote bit is bounded cosmetic state; stale and legacy peers cannot invent a loaded round", () => {
  const frame = { pose: "idle", phase: 0, speed: 0, verticalVelocity: 0, maskWorn: true, weaponSlot: 1,
    aiming: false, aimAngle: 0, bladeExtension: 0, cloakProfile: "classic-1987", cloakAmount: 0 };
  const f = fixture(), profile = m.buildIslesHunterAppearanceV269({ ...f.save, gauntletVariantId: "jungle-hunter" });
  assert.ok(profile);
  for (const flag of [false, true]) assert.ok(m.parseIslesPresentationFrameV269({ ...frame, crossboltLoaded: flag }));
  for (const flag of [0, "true", {}, null]) assert.equal(m.parseIslesPresentationFrameV269({ ...frame, crossboltLoaded: flag }), null);
  const view = { session: "crossbolt-v282-peer", revision: 1, profile, frame: { ...frame, crossboltLoaded: true },
    receivedAt: 1000, ageMs: 0, fresh: true, maskFlashAt: null, faceCue: null };
  const map = m.createIslesRemoteHuntersV269();
  const input = { id: "peer", state: { x: 1, y: 0, z: 2, facing: 0, cloaked: false, health: 100 },
    presentation: view, nowMs: 1000, seconds: 1, yaw: 0 };
  assert.equal(map.entity(input).hunterFrame.crossboltLoaded, true);
  assert.equal(map.entity({ ...input, presentation: { ...view, frame: { ...frame, crossboltLoaded: false } } }).hunterFrame.crossboltLoaded, false);
  assert.equal(map.entity({ ...input, presentation: { ...view, fresh: false } }).hunterFrame.crossboltLoaded, false);
  assert.equal(map.entity({ ...input, presentation: { ...view, frame } }).hunterFrame.crossboltLoaded, false);
  assert.equal("ammo" in map.entity(input), false);
});
