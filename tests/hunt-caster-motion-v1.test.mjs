import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({
  stdin: { contents: `${source.replace("export default function HuntCanvas", "function HuntCanvas")}
    export { makeGameState, solvePlayerRigFrame, hunterWeaponProjectileOrigin, updateAimState,
      selectWeaponSlot, playerWeapon, clonePlayerState, drawHuntCasterEmissionV1 };
    export { defaultSave } from "./save";
    export { MISSION_BY_ID } from "./data";
    export * from "./systems/huntCasterMotionV1";
    export * from "./producedArsenal";
    export * from "./hunterRig";
    `, resolveDir: root + "app/game", loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
});
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const api = loaded.exports;
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-8, `${label}: ${a} != ${b}`);
const nearPoint = (a, b, label) => { near(a.x, b.x, `${label}.x`); near(a.y, b.y, `${label}.y`); };

function fixture(modelId) {
  const save = api.defaultSave("2026-12-11T00:00:00.000Z");
  const appearance = { ...save.appearance, assembliesV188: { caster: {
    baseId: "caster-base", articulationIds: ["caster-articulation-1"], cannonSegmentIds: ["caster-cannon-1"],
    mountSide: "reference", colors: { energy: "#d743ab" },
  } }, ...(modelId ? { producedArsenalSelections: { "plasma-caster": modelId } } : {}) };
  const loadout = { ...save.loadout, weaponIds: ["wristblades", "plasma-caster"] };
  const mission = api.MISSION_BY_ID["jungle-vey"];
  const state = api.makeGameState(mission, loadout, save.inventory, "hunter", appearance, false, false, 0, save.exploration);
  Object.assign(state.player, { x: 1800, y: 430, width: 72, height: 116, grounded: true,
    velocityX: 0, velocityY: 0, aiming: true, aimAngle: 0, facing: 1, weaponCooldown: 0, weaponChargeSeconds: 0 });
  state.elapsed = 0; state.paused = false; state.phase = "tracking";
  state.world = { ...state.world, platforms: [], covers: [] };
  state.enemies = []; state.boss.active = false;
  const input = { keyboardHeld: new Set(["aim"]), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    pointerScreen: { x: 2400 - state.cameraX, y: 460 - (state.cameraY ?? 0) } };
  const aim = (dt = 1 / 60) => api.updateAimState(state, input, loadout, dt, save.inventory, appearance);
  const fire = () => api.playerWeapon(state, mission, loadout, save.inventory, appearance);
  return { state, save, appearance, loadout, input, aim, fire };
}

test("caster deployment and recoil advance on simulation time and converge independently of frame rate", () => {
  const run = fps => {
    let motion = { deployment: 0, recoil: 1, aimAngle: 0, facing: 1, active: false };
    for (let index = 0; index < fps; index++) motion = api.stepHuntCasterMotionV1(motion,
      { deltaSeconds: 1 / fps, selected: true, blocked: false, aimAngle: -.9, facing: 1 });
    return motion;
  };
  for (const fps of [30, 60, 120]) {
    const motion = run(fps); near(motion.deployment, 1, "deployed"); near(motion.recoil, 0, "recoil settled");
    near(motion.aimAngle, -.9, "servo aligned");
  }
  const first = api.stepHuntCasterMotionV1(undefined, { deltaSeconds: .01, selected: false, blocked: false, aimAngle: 0, facing: 1 });
  const halfway = api.stepHuntCasterMotionV1(first, { deltaSeconds: .1, selected: true, blocked: false, aimAngle: 1, facing: 1 });
  assert.ok(halfway.deployment > 0 && halfway.deployment < 1);
  assert.ok(halfway.aimAngle > 0 && halfway.aimAngle < 1);
  const paused = api.stepHuntCasterMotionV1(halfway, { deltaSeconds: 0, selected: true, blocked: false, aimAngle: -1, facing: 1 });
  near(paused.deployment, halfway.deployment, "pause deployment"); near(paused.aimAngle, halfway.aimAngle, "pause servo");
  const invalid = api.stepHuntCasterMotionV1({ deployment: NaN, recoil: Infinity, aimAngle: NaN, facing: 1 },
    { deltaSeconds: NaN, selected: true, blocked: false, aimAngle: Infinity, facing: 1 });
  assert.ok([invalid.deployment, invalid.recoil, invalid.aimAngle].every(Number.isFinite));
  assert.equal(api.huntCasterReadyV1(invalid), false);
});

test("switching to a folded caster refuses a shot before spending energy, then emits from the shared mouth", () => {
  const f = fixture(); f.state.player.activeWeaponSlot = 0; f.aim();
  near(f.state.player.casterMotionV1.deployment, 0, "stowed slot");
  api.selectWeaponSlot(f.state, f.loadout, 1, f.appearance); f.aim(.1);
  const energy = f.state.player.energy; const ammo = [...f.state.player.weaponAmmo];
  f.fire(); assert.equal(f.state.projectiles.length, 0); near(f.state.player.energy, energy, "no energy cost");
  assert.deepEqual([...f.state.player.weaponAmmo], ammo); near(f.state.player.weaponCooldown, 0, "no cooldown");
  f.aim(.1); f.aim(.1); f.aim(.1);
  near(f.state.player.casterMotionV1.deployment, 1, "ready");
  f.fire(); assert.equal(f.state.projectiles.length, 1); assert.ok(f.state.player.energy < energy);
  const shot = f.state.projectiles[0]; const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
  nearPoint(shot, api.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance), "rendered mouth");
  near(Math.atan2(shot.velocityY, shot.velocityX), f.state.player.aimAngle, "physical barrel axis");
  assert.equal(shot.color, "#d743ab"); assert.equal(shot.coverGraceSeconds, 0.14); // same launch grace as every weapon (main)
  near(f.state.player.casterMotionV1.recoil, 1, "one emission pulse");
  const spent = f.state.player.energy; f.fire(); near(f.state.player.energy, spent, "cooldown cannot spend twice");
});

test("climbing, field work and treatment retract and interrupt the caster; missing biomask only removes lock", () => {
  const f = fixture(); f.aim(.1); f.state.player.maskOn = false;
  f.aim(.1); assert.equal(f.state.plasmaLock, null); f.fire();
  assert.equal(f.state.projectiles.length, 1, "manual plasma shot remains available without the mask");
  for (const blocker of ["climb", "work", "treatment"]) {
    const g = fixture(); g.aim(.1); g.state.player.weaponChargeSeconds = 1;
    if (blocker === "climb") g.state.player.climbing = true;
    if (blocker === "work") g.state.huntRites.operation = { action: "flay", corpseId: "fixture", elapsed: 0 };
    if (blocker === "treatment") g.state.player.medicompTreatment = { interrupted: false, phase: "position" };
    g.aim(.1); assert.ok(g.state.player.casterMotionV1.deployment < 1, blocker);
    near(g.state.player.weaponChargeSeconds, 0, `${blocker}: charge cancelled`);
    const energy = g.state.player.energy; g.fire(); assert.equal(g.state.projectiles.length, 0, blocker);
    near(g.state.player.energy, energy, `${blocker}: no resource loss`);
  }
});

test("the drawn cannon turns at servo speed while a completed lock still sends the shot to its point", () => {
  const f = fixture("wolf-plasma-caster-avpr"); f.aim(.1);
  f.state.player.casterMotionV1 = { deployment: 1, recoil: 0, aimAngle: 0, facing: 1, active: true };
  f.input.pointerScreen = { x: 1950 - f.state.cameraX, y: 210 - f.state.cameraY };
  f.aim(1 / 120);
  const angle = f.state.player.casterMotionV1.aimAngle;
  assert.ok(angle < 0 && Math.abs(angle) <= api.HUNT_CASTER_MOTION_V1.turnRadiansPerSecond / 120 + 1e-8,
    "the cannon can only move through its allowed servo arc this frame");
  // Main's lock contract: a completed lock with the mask worn fires at the
  // locked point from the real mouth (user decision for the #330 reprise).
  f.state.player.maskOn = true;
  f.state.plasmaLock = { targetId: "tracked-prey", progress: 1, point: { x: 1880, y: 120 } };
  f.fire(); const shot = f.state.projectiles[0]; assert.ok(shot);
  const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
  nearPoint(shot, api.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance), "real mouth");
  near(Math.atan2(shot.velocityY, shot.velocityX),
    Math.atan2(f.state.plasmaLock.point.y - shot.y, f.state.plasmaLock.point.x - shot.x), "the completed lock aims the shot");
});

test("a wall between the shoulder and the real mouth refuses emission without consuming resources", () => {
  const f = fixture(); f.aim(.1);
  const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
  const mouth = api.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance);
  const shoulder = { x: frame.bones.casterShoulderMount.e, y: frame.bones.casterShoulderMount.f };
  f.state.world.platforms = [{ id: "barrel-wall", x: (shoulder.x + mouth.x) / 2 - 3,
    y: (shoulder.y + mouth.y) / 2 - 8, width: 6, height: 16, collision: "solid" }];
  const energy = f.state.player.energy; const mechanics = JSON.stringify(f.state.player.weaponMechanics);
  f.fire(); assert.equal(f.state.projectiles.length, 0); near(f.state.player.energy, energy, "blocked energy");
  assert.equal(JSON.stringify(f.state.player.weaponMechanics), mechanics, "heat and mechanical stock were not changed");
});

test("a segmented full mount and its projectile use the same side, deployment and recoil pose", () => {
  const f = fixture("wolf-plasma-caster-avpr");
  f.appearance.assembliesV188.caster.mountSide = "right";
  f.state.player.casterMotionV1 = { deployment: .62, recoil: .4, aimAngle: -.35, facing: 1, active: true };
  f.state.player.aimAngle = -.35;
  const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
  assert.equal(frame.casterMountSide, "right"); near(frame.casterDeployment, .62, "shared deployment");
  near(frame.casterRecoil, .4, "shared recoil");
  const visual = api.producedArsenalVisualFor(f.appearance, "plasma-caster"); assert.ok(visual?.muzzle);
  const bind = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  const assembly = api.producedArsenalCasterAssemblyV1(visual,
    api.relativeBoneMatrix(frame, bind, "casterCannon"), api.relativeBoneMatrix(frame, bind, "armBackUpper"),
    api.relativeBoneMatrix(frame, bind, "torso"), "right", { deployment: .62, recoil: .4 });
  nearPoint(api.hunterWeaponProjectileOrigin(frame, "plasma-caster", -.35, f.appearance),
    api.producedArsenalMuzzlePoint(visual, assembly.matrix, assembly.pose), "articulated native mouth");
  const clone = api.clonePlayerState(f.state.player);
  assert.equal(clone.casterMotionV1, undefined, "checkpoint never resumes a stale servo pulse");
  near(clone.energy, f.state.player.energy, "resource state kept");
});

test("charge emission uses the same mouth and the independent plasma pigment", () => {
  const f = fixture(); f.aim(.1); f.state.player.weaponChargeSeconds = .8;
  const records = []; const colors = [];
  const context = { globalAlpha: 1, save() {}, restore() {}, beginPath() {}, fill() {},
    set fillStyle(value) { colors.push(value); }, set shadowColor(value) {}, set shadowBlur(value) {},
    arc(x, y, radius) { records.push({ x, y, radius }); } };
  api.drawHuntCasterEmissionV1(context, f.state, f.loadout, f.appearance, true);
  const frame = api.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
  const mouth = api.hunterWeaponProjectileOrigin(frame, "plasma-caster", f.state.player.aimAngle, f.appearance);
  assert.ok(records.length > 0); nearPoint(records[0], mouth, "emission mouth");
  assert.equal(colors[0], "#d743ab");
});
