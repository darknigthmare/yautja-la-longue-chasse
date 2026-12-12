import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { build } from "esbuild";
import { sweptProjectileImpactTime, stepSmartDiscFlight, calculateLineOfSightOcclusion, resolveHunterSplashDamage } from "../app/game/systems/huntSystems.ts";

const nativeBundle = await build({
  stdin: { contents: `
    export { OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID } from "./app/game/systems/metroidvaniaPilot";
    export { stepWeaponModelProjectileV275, resolveWeaponModelGameplay } from "./app/game/systems/weaponModelGameplay";
    export { applyWeaponBurnV275 } from "./app/game/systems/phgWeaponBurnV275";
    export { isMimicryTrapV275, mimicryTrapActiveV275 } from "./app/game/systems/mimicryTrapsV275";
    export { motionDetectorActiveV275 } from "./app/game/systems/motionDetectorV275";
    export { effectiveWeaponStats, removeGearEffect } from "./app/game/systems/arsenal";
    export { selectedProducedArsenal } from "./app/game/producedArsenal";
    export { WEAPON_BY_ID } from "./app/game/data";
    export { sweepBiomaskGroundV4 } from "./app/game/biomaskGroundContactV4";
  `, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent",
});
const nativeModule = { exports: {} };
runInNewContext(nativeBundle.outputFiles[0].text, { module: nativeModule, exports: nativeModule.exports });
const { OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID } = nativeModule.exports;

const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function runtimeFunction(name, dependencies) {
  const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(declaration);
  const code = ts.transpileModule(declaration.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  return runInNewContext(`${code}\n${name};`, dependencies);
}
const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const cover = (id, x, overrides = {}) => ({ id, x, y: 0, width: 4, height: 100, protection: 1, destructible: false, ...overrides });
const enemy = (id, x, overrides = {}) => ({ id, x, y: 40, width: 8, height: 20, active: true, alive: true, health: 100, ...overrides });
function fixture(overrides = {}) {
  const projectile = { x: 0, y: 50, velocityX: 6000, velocityY: 0, radius: 2, life: 1, damage: 25, hostile: false, coverGraceSeconds: 0, weaponId: "yautja-bow", recovery: "none", maxTargetHits: 1, ...overrides };
  // These collision fixtures carry no deployed devices. The live device sweep
  // still runs against their empty native collections instead of being stubbed.
  const state = { projectiles: [projectile], traps: [], motionSensorsV275: [], mimicryAudioEventsV275: [], world: { width: 1000, floorY: 100, covers: [], platforms: [], hazards: [] }, brokenPillarIds: new Set(), screenShakeEnabled: false, enemies: [], boss: enemy("boss", 900, { active: false }), player: { x: 500, y: 40, width: 40, height: 50 } };
  const hits = [], playerHits = [], recovered = [];
  const dependencies = { ...nativeModule.exports, sweptProjectileImpactTime, stepSmartDiscFlight, calculateLineOfSightOcclusion, resolveHunterSplashDamage, overlaps, VIEW_HEIGHT: 720, OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID,
    distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    damageEnemy: (_state, _mission, target, amount) => { hits.push([target.id, amount]); target.health -= amount; if (target.health <= 0) target.alive = false; },
    hurtPlayer: (_state, amount) => playerHits.push(amount),
    restoreProjectileAmmo: (_state, shot) => recovered.push(shot),
    recordPlasmaRestraintViolation() {},
    settleRecoverableProjectile: runtimeFunction("settleRecoverableProjectile", { clamp: (n, low, high) => Math.max(low, Math.min(high, n)) }),
  };
  // No dropped mask or image bank in these scenes. The real collider takes
  // its no-mask path and the projectile still runs the native sweep.
  for (const name of ["huntGroundBiomaskColliderV4", "huntContactDevicesV279", "huntDeviceContactBodyV279", "neutralizeHuntDeviceV279", "hitHuntDeviceV275"])
    dependencies[name] = runtimeFunction(name, dependencies);
  const update = runtimeFunction("updateProjectiles", dependencies);
  return { projectile, state, hits, playerHits, recovered, step: (mission = {}) => update(state, mission, 1 / 60) };
}

test("sweep catches a thin obstacle crossed between two frames", () => {
  assert.equal(sweptProjectileImpactTime({ x: 0, y: 50 }, { x: 100, y: 50 }, 2, cover("wall", 40)), 0.38);
  assert.equal(sweptProjectileImpactTime({ x: 100, y: 50 }, { x: 0, y: 50 }, 2, cover("wall", 40)), 0.54);
});

test("sweep avoids diagonal broad-phase false positives and rejects invalid input", () => {
  assert.equal(sweptProjectileImpactTime({ x: 0, y: 0 }, { x: 100, y: 100 }, 2, { x: 60, y: 10, width: 4, height: 4 }), null);
  assert.equal(sweptProjectileImpactTime({ x: 42, y: 50 }, { x: 42, y: 50 }, 2, cover("wall", 40)), 0);
  assert.equal(sweptProjectileImpactTime({ x: NaN, y: 0 }, { x: 100, y: 0 }, 2, cover("wall", 40)), null);
  assert.equal(sweptProjectileImpactTime({ x: 0, y: 0 }, { x: 100, y: 0 }, -1, cover("wall", 40)), null);
});

test("nearest cover stops a shot before a farther enemy regardless of array ordering", () => {
  const f = fixture({ damage: 100 });
  f.state.world.covers = [cover("far", 80, { destructible: true }), cover("near", 40, { destructible: true })];
  f.state.enemies = [enemy("behind-wall", 70)];
  f.step();
  assert.equal(f.state.projectiles.length, 0);
  assert.deepEqual([...f.state.brokenPillarIds], ["near"]);
  assert.equal(f.projectile.x, 38);
  assert.deepEqual(f.hits, []);
});

test("a prey before cover is hit at contact rather than losing the shot to the wall behind it", () => {
  const f = fixture();
  f.state.world.covers = [cover("wall", 80)];
  f.state.enemies = [enemy("near", 20)];
  f.step();
  assert.deepEqual(f.hits, [["near", 25]]);
  assert.equal(f.projectile.x, 18);
  assert.equal(f.state.projectiles.length, 0);
});

test("piercing hit limits follow spatial order and never reach through intact cover", () => {
  const f = fixture({ maxTargetHits: 3 });
  f.state.world.covers = [cover("wall", 60)];
  f.state.enemies = [enemy("behind", 80), enemy("middle", 40), enemy("near", 20)];
  f.step();
  assert.deepEqual(f.hits.map(hit => hit[0]), ["near", "middle"]);
  assert.deepEqual(Array.from(f.projectile.hitEnemyIds), ["near", "middle"]);
  assert.equal(f.state.projectiles.length, 0);
});

test("hostile shots use the same sweep and cover protects the hunter", () => {
  const exposed = fixture({ hostile: true }); exposed.state.player.x = 30; exposed.step();
  assert.deepEqual(exposed.playerHits, [25]);
  const protectedHunter = fixture({ hostile: true });
  protectedHunter.state.player.x = 50; protectedHunter.state.world.covers = [cover("wall", 30)];
  protectedHunter.step(); assert.deepEqual(protectedHunter.playerHits, []);
});

test("recoverable weapons settle at the obstacle rather than teleporting through it", () => {
  const f = fixture({ recovery: "pickup" }); f.state.world.covers = [cover("wall", 40)]; f.step();
  assert.equal(f.state.projectiles.length, 1);
  assert.equal(f.projectile.x, 38);
  assert.equal(f.projectile.spentPickup, true);
  assert.equal(f.projectile.damage, 0);
});

test("a returning weapon stops its outbound step at its final allowed hit", () => {
  const f = fixture({ recovery: "return", maxTargetHits: 1 });
  f.state.enemies = [enemy("near", 20)]; f.state.world.covers = [cover("wall", 70)]; f.step();
  assert.equal(f.projectile.returning, true);
  assert.equal(f.projectile.x, 18);
  assert.equal(f.state.projectiles.length, 1);
  assert.deepEqual(f.hits, [["near", 25]]);
});

test("destroyed cover and inactive enemies never absorb the trajectory", () => {
  const f = fixture(); f.state.world.covers = [cover("destroyed", 20)]; f.state.brokenPillarIds.add("destroyed");
  f.state.enemies = [enemy("inactive", 30, { active: false }), enemy("live", 70)]; f.step();
  assert.deepEqual(f.hits, [["live", 25]]);
});


test("Oseris projectiles remain active throughout the authored vertical range", () => {
  const canopy = fixture({ x: 100, y: -500, velocityX: 0, velocityY: 0 });
  canopy.step({ id: PILOT_MISSION_ID });
  assert.equal(canopy.state.projectiles.length, 1);
  assert.equal(canopy.projectile.y, -500);

  const ordinary = fixture({ x: 100, y: -500, velocityX: 0, velocityY: 0 });
  ordinary.step({ id: "ice-cryostalker" });
  assert.equal(ordinary.state.projectiles.length, 0, "other missions keep their original viewport bound");
});

test("solid gallery floor blocks an ascending hostile shot but one-way ledges remain permeable", () => {
  for (const collision of ["solid", "one-way"]) {
    const f = fixture({ hostile: true, x: 50, y: 100, velocityX: 0, velocityY: -6000 });
    f.state.player = { x: 30, y: 0, width: 40, height: 20 };
    f.state.world.platforms = [{ id: "gallery", x: 0, y: 45, width: 200, height: 4, collision }];
    f.step();
    assert.equal(f.playerHits.length, collision === "solid" ? 0 : 1);
    assert.equal(f.state.brokenPillarIds.size, 0, "structural walls cannot be destroyed by projectiles");
  }
});

test("only the selected hunter disc follows its aimed direction, with capped curvature", () => {
  const a = fixture({weaponId:"smart-disc", recovery:"return", weaponSlotIndex:1,
    outboundSeconds:0.5, flightSpeed:820, velocityX:820});
  a.state.player = {...a.state.player, activeWeaponSlot:1, aiming:true, aimAngle:Math.PI / 2};
  a.step();
  assert(a.projectile.y > 50 && a.projectile.y < 52);
  assert(a.projectile.velocityY > 0 && a.projectile.velocityY < 44);
  assert(Math.abs(Math.hypot(a.projectile.velocityX, a.projectile.velocityY) - 820) < 0.01);

  const jammed = fixture({ weaponId:"smart-disc", recovery:"return", weaponSlotIndex:1,
    outboundSeconds:0.5, flightSpeed:820, velocityX:820 });
  jammed.state.player = { ...jammed.state.player, activeWeaponSlot:1, aiming:true, aimAngle:Math.PI / 2 };
  jammed.state.energyWeaponsLocked = true;
  jammed.step();
  assert.equal(jammed.projectile.velocityY, a.projectile.velocityY, "the Guardian field leaves kinetic guidance available");

  for (const restriction of [{ slot:0 }, { hostile:true }, { aim:false }]) {
    const b = fixture({weaponId:"smart-disc", recovery:"return", weaponSlotIndex:1, hostile:!!restriction.hostile,
      outboundSeconds:0.5, flightSpeed:820, velocityX:820});
    b.state.player = {...b.state.player, activeWeaponSlot:restriction.slot ?? 1, aiming:restriction.aim ?? true, aimAngle:Math.PI / 2};
    b.step();
    assert.equal(b.projectile.y, 50);
    assert.equal(b.projectile.velocityY, 0);
  }
});

test("recalling a live selected disc during recharge keeps its single projectile and resource charge", () => {
  const f = fixture({weaponId:"smart-disc", recovery:"return", weaponSlotIndex:1, outboundSeconds:0.5});
  f.state.phase = "target";
  Object.assign(f.state.player, {activeWeaponSlot:1, weaponCooldown:4, energy:16, weaponAmmo:[0,0]});
  const irrelevant = { ...f.projectile, hostile:true };
  const otherSlot = { ...f.projectile, weaponSlotIndex:0 };
  f.state.projectiles.push(irrelevant, otherSlot);
  const signals = [];
  const action = runtimeFunction("playerWeapon", {
    ...nativeModule.exports,
    equippedWeapon:runtimeFunction("equippedWeapon", nativeModule.exports),
    announce:(_state, text) => signals.push(text),
  });
  const loadout = {weaponIds:["wristblades", "smart-disc"]};
  action(f.state, {}, loadout, {weaponUpgrades:{}});
  action(f.state, {}, loadout, {weaponUpgrades:{}});
  assert.equal(f.projectile.returning, true);
  assert.equal(f.projectile.outboundSeconds, 0);
  assert.equal(irrelevant.returning, undefined);
  assert.equal(otherSlot.returning, undefined);
  assert.equal(f.state.projectiles.length, 3);
  assert.equal(f.state.player.energy, 16);
  assert.deepEqual(f.state.player.weaponAmmo, [0,0]);
  assert.equal(f.state.player.weaponCooldown, 4);
  assert.deepEqual(signals, ["Rappel du Smart Disc."]);
});
