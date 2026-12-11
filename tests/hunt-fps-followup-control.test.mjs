import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

let runtimePromise;
function nativeRuntime() {
  return runtimePromise ??= (async () => {
    const url = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
    const source = await readFile(url, "utf8");
    const result = await build({
      stdin: {
        contents: `${source}\nexport { makeGameState, updateAimState, playerWeapon, nativeHuntFpsFrameV1, createEmptyHunterAssetBank, selectWeaponSlot, huntFirstPersonAimV1, solvePlayerRigFrame, hunterWeaponProjectileOrigin, selectedProducedArsenal, sweptProjectileImpactTime, VIEW_WIDTH, VIEW_HEIGHT };\nexport { projectHuntFirstPersonRectV1, projectHuntFirstPersonV1 } from './fps/huntFirstPersonV1';\nexport { defaultSave } from './save';\nexport { MISSION_BY_ID } from './data';`,
        resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)),
        sourcefile: fileURLToPath(url), loader: "tsx",
      },
      bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
      loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
    });
    const nativeModule = { exports: {} };
    runInNewContext(result.outputFiles[0].text, {
      module: nativeModule, exports: nativeModule.exports, require: createRequire(import.meta.url), console,
      document: { hasFocus: () => true, visibilityState: "visible", createElement: () => ({ width: 0, height: 0, getContext: () => null }) },
      navigator: { getGamepads: () => [] },
    });
    return nativeModule.exports;
  })();
}

function fixture(r, modelId = null) {
  const save = r.defaultSave("2026-12-10T12:00:00.000Z"), mission = r.MISSION_BY_ID["jungle-vey"];
  if (modelId) save.appearance.producedArsenalSelections = { "plasma-caster": modelId };
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  // Harmless declared engine fixture. It has a nearer enemy behind, an opaque
  // low screen and a more distant visible enemy above that screen.
  const template = structuredClone(state.enemies[0]);
  assert.ok(template, "the fixture keeps a real native enemy profile");
  state.boss.active = false;
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [] };
  Object.assign(state.player, { x: 420, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, velocityX: 0, velocityY: 0, grounded: true,
    climbing: false, facing: 1, weaponChargeSeconds: 0, weaponCooldown: 0 });
  state.paused = false; state.phase = "tracking"; state.plasmaLock = null;
  const enemy = (id, x, y) => ({ ...structuredClone(template), id, x, y, width: 48, height: 114,
    active: true, alive: true, health: 1000, maxHealth: 1000, boss: false });
  const behind = enemy("nearest-behind", 330, state.player.y);
  const hidden = enemy("closer-occluded", 620, state.world.floorY - 112);
  const front = enemy("visible-front", 1040, state.player.y - 150);
  state.enemies = [behind, hidden, front];
  state.world.covers = [{ id: "low-opaque-screen", x: 510, y: state.world.floorY - 70, width: 80, height: 70 }];
  r.selectWeaponSlot(state, save.loadout, save.loadout.weaponIds.indexOf("plasma-caster"), save.appearance);
  assert.equal(save.loadout.weaponIds[state.player.activeWeaponSlot], "plasma-caster");
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  const assets = r.createEmptyHunterAssetBank();
  const frame = (width, height, presentation) => {
    const context = new Proxy({ canvas: { width, height } }, { get: (target, key) => key in target ? target[key] : () => {} });
    return r.nativeHuntFpsFrameV1(context, state, mission, save.loadout, save.appearance, assets, presentation, false, 1);
  };
  const aim = (dt = .05) => r.updateAimState(state, input, save.loadout, dt, save.inventory, save.appearance);
  return { save, mission, state, input, behind, hidden, front, frame, aim };
}

function pointAtFront(r, f, width, height, mode = "mobile", extra = {}) {
  const initial = f.frame(width, height, { mode, pointer: null, ...extra });
  const visible = initial.actors.find(a => a.id === f.front.id), occluded = initial.actors.find(a => a.id === f.hidden.id);
  assert.ok(visible && !visible.occluded, "the requested enemy must actually be visible");
  assert.equal(occluded?.occluded, true, "the nearer screen must genuinely occlude its enemy");
  const rect = r.projectHuntFirstPersonRectV1(initial.camera, visible);
  assert.ok(rect);
  const screen = { x: rect.x + rect.width * .5, y: rect.y + rect.height * .35 };
  const pointer = { x: screen.x / width * r.VIEW_WIDTH, y: screen.y / height * r.VIEW_HEIGHT };
  const frame = f.frame(width, height, { mode, pointer, ...extra });
  assert.ok(Math.hypot(frame.aim.x - screen.x, frame.aim.y - screen.y) < 1e-7,
    "the displayed FPS reticle must follow the actual pointer without requiring held aim");
  f.input.pointerScreen = pointer;
  f.input.firstPersonFixedV1 = mode === "fixed";
  f.input.firstPersonAimV1 = r.huntFirstPersonAimV1(frame.camera, frame.aim, frame.actors.filter(a => a.hostile));
  return { frame, point: { ...f.input.firstPersonAimV1 } };
}

test("the classic no-aim path retains its existing nearest-target rule", async () => {
  const r = await nativeRuntime(), f = fixture(r);
  f.input.pointerScreen = { x: 1100, y: 180 };
  f.aim();
  assert.equal(f.state.player.aiming, false);
  assert.equal(f.state.player.aimPoint.x, f.behind.x + f.behind.width / 2);
  assert.equal(f.state.player.aimPoint.y, f.behind.y + f.behind.height * .42);
  assert.equal(f.state.player.weaponChargeSeconds, 0);
  assert.equal(f.state.plasmaLock, null);
});

test("manual FPS input owns the native aim ahead of nearer hidden or rear targets without granting charge or lock", async () => {
  const r = await nativeRuntime();
  for (const [width, height] of [[1280, 720], [390, 650], [780, 1300]]) for (const mode of ["mobile", "fixed"]) {
    const f = fixture(r), { point } = pointAtFront(r, f, width, height, mode);
    assert.equal(point.x, f.front.x + f.front.width / 2);
    for (let i = 0; i < 4; i++) f.aim(.2);
    assert.equal(f.state.player.aiming, false, `${mode}/${width}: manual targeting must not latch the native aim action`);
    assert.equal(f.state.player.facing, 1);
    assert.equal(f.state.player.aimPoint.x, point.x);
    assert.equal(f.state.player.aimPoint.y, point.y);
    assert.equal(f.state.player.weaponChargeSeconds, 0);
    assert.equal(f.state.plasmaLock, null);
  }
});

test("a real native plasma shot follows the displayed FPS point from its actual registered muzzle", async () => {
  const r = await nativeRuntime();
  for (const modelId of [null, "jungle-plasmacaster", "city-plasma-caster"])
    for (const [width, height] of [[1280, 720], [390, 650], [780, 1300]]) {
    const f = fixture(r, modelId), { point } = pointAtFront(r, f, width, height);
    assert.equal(r.selectedProducedArsenal(f.save.appearance, "plasma-caster")?.id ?? null, modelId,
      "a named test must genuinely resolve that native produced model");
    const muzzle = () => r.hunterWeaponProjectileOrigin(r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.save.appearance),
      "plasma-caster", undefined, f.save.appearance);
    const beforeAim = muzzle();
    f.aim();
    const afterAim = muzzle();
    const energy = f.state.player.energy, sequence = f.state.nextProjectileId;
    r.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles.find(p => p.id === sequence && !p.hostile);
    assert.ok(shot, "the native weapon handler must actually emit a projectile");
    assert.ok(f.state.player.energy < energy, "the native shot must still pay its actual energy cost");
    assert.equal(f.state.player.aiming, false);
    assert.equal(f.state.player.weaponChargeSeconds, 0);
    assert.equal(f.state.plasmaLock, null);
    const speed = Math.hypot(shot.velocityX, shot.velocityY), dx = point.x - shot.x, dy = point.y - shot.y;
    const miss = Math.abs(dx * shot.velocityY - dy * shot.velocityX) / speed;
    if (process.env.FPS_AIM_DIAGNOSTICS === "1") console.log(JSON.stringify({ width, height,
      model: r.selectedProducedArsenal(f.save.appearance, "plasma-caster")?.id ?? null,
      point, beforeAim, afterAim, shot: { x: shot.x, y: shot.y, radius: shot.radius, angle: Math.atan2(shot.velocityY, shot.velocityX) }, miss }));
    assert.ok(dx * shot.velocityX + dy * shot.velocityY > 0, "the point must lie ahead of the actual emitted ray");
    // The existing native rig has muzzle/pose feedback between the input update
    // and launch. Judge it against the actual projectile's collision radius,
    // not an invented requirement for mathematical zero deviation.
    assert.ok(miss < shot.radius * .25,
      `muzzle deviation ${miss.toFixed(3)}px must remain below a quarter of its native ${shot.radius}px radius`);
    const end = { x: point.x + 40, y: shot.y + (point.x + 40 - shot.x) * shot.velocityY / shot.velocityX };
    const start = { x: shot.x, y: shot.y };
    assert.notEqual(r.sweptProjectileImpactTime(start, end, shot.radius, f.front), null,
      "the real emitted projectile must intersect the selected native body");
    assert.equal(r.sweptProjectileImpactTime(start, end, shot.radius, f.hidden), null);
    assert.equal(r.sweptProjectileImpactTime(start, end, shot.radius, f.behind), null);
    assert.equal(r.sweptProjectileImpactTime(start, end, shot.radius, f.state.world.covers[0]), null,
      "the selected visible body must have a genuinely clear native ballistic path");
  }
});

test("native optical zoom changes the displayed ray without moving the post or manufacturing charge", async () => {
  const r = await nativeRuntime();
  for (const [width, height] of [[390, 650], [780, 1300]]) {
    const f = fixture(r), before = JSON.stringify(f.state);
    const pointer = { x: r.VIEW_WIDTH * .5, y: r.VIEW_HEIGHT * .32 };
    const base = f.frame(width, height, { mode: "fixed", pointer, zoom: 1 });
    for (const zoom of [2, 4]) {
      const enlarged = f.frame(width, height, { mode: "fixed", pointer, zoom });
      assert.equal(enlarged.hud.zoom, zoom);
      assert.equal(enlarged.camera.focal, base.camera.focal * zoom);
      for (const field of ["x", "eyeY", "facing", "near", "far", "horizon"]) assert.equal(enlarged.camera[field], base.camera[field]);
      const unzoomed = r.huntFirstPersonAimV1(base.camera, base.aim, []);
      const aimed = r.huntFirstPersonAimV1(enlarged.camera, enlarged.aim, []);
      assert.ok(Math.abs((aimed.y - enlarged.camera.eyeY) * zoom - (unzoomed.y - base.camera.eyeY)) < 1e-8);
      const projected = r.projectHuntFirstPersonV1(enlarged.camera, aimed);
      assert.ok(projected && Math.hypot(projected.x - enlarged.aim.x, projected.y - enlarged.aim.y) < 1e-7);
    }
    assert.equal(JSON.stringify(f.state), before, "optical presentation must be read-only");
    f.state.player.maskOn = false;
    const bare = f.frame(width, height, { mode: "fixed", pointer, zoom: 4 });
    assert.equal(bare.hud.zoom, 1);
    assert.equal(bare.camera.focal, base.camera.focal);
  }
});

test("the native FPS HUD reports a genuinely acquired plasma lock, measured range and native suppression", async () => {
  const r = await nativeRuntime();
  for (const [width, height] of [[1280, 720], [390, 650], [780, 1300]]) for (const mode of ["mobile", "fixed"]) {
    const f = fixture(r);
    const empty = f.frame(width, height, { mode, pointer: { x: r.VIEW_WIDTH / 2, y: 0 } });
    assert.equal(empty.hud.aimDistance, null, "an empty ray's projection limit must not become a sensor range");
    pointAtFront(r, f, width, height, mode);
    f.input.keyboardHeld.add("aim");
    assert.equal(f.state.plasmaLock, null, "the fixture must not manufacture a lock");
    for (let i = 0; i < 30; i++) f.aim(1 / 60);
    const acquired = f.state.plasmaLock;
    assert.ok(acquired, "thirty real native held-aim updates must acquire the visible body");
    assert.equal(acquired.targetId, f.front.id);
    assert.equal(acquired.progress, 1);
    assert.equal(f.state.player.aiming, true);
    assert.ok(f.state.player.weaponChargeSeconds > 0);
    const presentation = { mode, pointer: f.input.pointerScreen };
    const locked = f.frame(width, height, presentation), projected = r.projectHuntFirstPersonV1(locked.camera, acquired.point);
    assert.ok(projected);
    assert.equal(locked.hud.worn, true);
    assert.equal(locked.hud.laser.active, true);
    assert.equal(locked.hud.plasmaLock.progress, acquired.progress);
    assert.ok(Math.hypot(locked.hud.plasmaLock.point.x - projected.x, locked.hud.plasmaLock.point.y - projected.y) < 1e-8,
      "the HUD lock must project the native acquired point in the actual backing size");
    const metres = Math.hypot(acquired.point.x - locked.camera.x, acquired.point.y - locked.camera.eyeY) / 40;
    assert.ok(Math.abs(locked.hud.aimDistance - metres) < 1e-8);
    assert.notEqual(locked.hud.aimDistance, locked.camera.far / 40);
    f.state.energyWeaponsLocked = true;
    f.aim();
    const suppressed = f.frame(width, height, presentation);
    assert.equal(f.state.plasmaLock, null);
    assert.equal(suppressed.hud.laser.active, false);
    assert.equal(suppressed.hud.plasmaLock, null);
    assert.equal(suppressed.hud.charge, 0);
    assert.equal(suppressed.hud.worn, true, "energy suppression must not blank the entire biomask");
    assert.equal(suppressed.hud.health, f.state.player.health);
    assert.equal(suppressed.hud.energy, f.state.player.energy);
    assert.equal(suppressed.hud.weaponName, locked.hud.weaponName);
    assert.ok(suppressed.hud.aimDistance > 0, "the intersected visible body can still supply manual range");
    f.state.player.maskOn = false;
    f.aim();
    const bare = f.frame(width, height, { ...presentation, zoom: 4 });
    assert.equal(bare.hud.worn, false);
    assert.equal(bare.hud.laser.active, false);
    assert.equal(bare.hud.plasmaLock, null);
    assert.equal(bare.hud.aimDistance, null);
    assert.equal(bare.hud.zoom, 1);
  }
});
