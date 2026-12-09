import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, playerMelee, updatePlayerMeleeCombat, playerWeapon, updateProjectiles, fireHostileProjectile,
    updateRegularEnemy, updateBoss};
  export {defaultSave} from './save';
  export {MISSION_BY_ID, WEAPON_BY_ID} from './data';
  export {PRODUCED_ARSENAL} from './producedArsenal';
  export {MODULAR_WEAPON_KITS} from './modularWeapons';
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const deliveredModels = [...new Map(m.MODULAR_WEAPON_KITS.map(kit => {
  const entry = m.PRODUCED_ARSENAL.find(candidate => candidate.id === kit.modelId);
  assert.ok(entry, `${kit.id}: every modular view must retain its actual catalogue model`);
  assert.ok(entry.visuals.some(visual => visual.id === kit.visualId), `${kit.id}: the model must own this exact modular view`);
  return [entry.id, entry];
})).values()];

function fixture(weaponId, modelId) {
  const save = m.defaultSave("2026-12-07T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = weaponId === "wristblades" ? ["wristblades", "plasma-caster"] : ["wristblades", weaponId];
  save.appearance.producedArsenalSelections = { [weaponId]: modelId };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height,
    activeWeaponSlot: weaponId === "wristblades" ? 0 : 1, facing: 1, aiming: true, aimAngle: 0, energy: state.player.maxEnergy });
  const enemy = state.enemies[0];
  Object.assign(enemy, { active: true, alive: true, health: 500, maxHealth: 500, scanned: true,
    x: state.player.x + state.player.width + 4, y: state.player.y,
    moveSpeed: 0, damage: 0, attackCooldown: 1000, restrainedUntil: 0, hitStunSeconds: 0,
    knockbackVelocityX: 0, knockbackVelocityY: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  return { save, mission, state, enemy };
}
function strike(f) {
  m.playerMelee(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.melee.phase, "startup");
  m.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001, false);
}
function coverAt(x, world, protection = 1) {
  return { id: "test-cover", x, y: 0, width: 3, height: world.floorY, protection, destructible: false };
}

test("a protective cover stops native whip contact, restraint and pull before any enemy state changes", () => {
  for (const modelId of ["wolf-chain-whip-avpr", "clan-leader-tentacle-neca"]) {
    const f = fixture("whip", modelId);
    f.state.world.covers = [coverAt(f.state.player.x + f.state.player.width + 1, f.state.world)];
    strike(f);
    assert.equal(f.enemy.health, 500, `${modelId}: no damage through the cover`);
    assert.equal(f.enemy.restrainedUntil, 0, `${modelId}: no restraint through the cover`);
    assert.equal(f.enemy.knockbackVelocityX, 0, `${modelId}: no pull through the cover`);
  }
});

test("native blades cannot apply wounds through cover; open, soft and destroyed cover retain real contact", () => {
  for (const obstacle of ["open", "soft", "solid", "destroyed", "behind-target", "wall"]) {
    const f = fixture("sword", "samurai-katana-phg");
    const cover = coverAt(f.state.player.x + f.state.player.width + 1, f.state.world, obstacle === "soft" ? 0.2 : 1);
    if (obstacle === "behind-target") cover.x = f.enemy.x + f.enemy.width + 20;
    if (obstacle === "wall") f.state.world.platforms = [{ ...cover, collision: "solid" }];
    else if (obstacle !== "open") f.state.world.covers = [cover];
    if (obstacle === "destroyed") f.state.brokenPillarIds.add(cover.id);
    strike(f);
    if (["solid", "wall"].includes(obstacle)) {
      assert.equal(f.enemy.health, 500, obstacle); assert.equal(f.enemy.weaponBleed, undefined, obstacle);
    } else {
      assert.ok(f.enemy.health < 500, obstacle); assert.equal(f.enemy.weaponBleed.stacks, 1, obstacle);
    }
  }
});

const throwingFamilies = new Set(["plasma-caster", "energy-rifle", "wrist-cannon", "rifle", "spear-gun", "grappling-hook",
  "smart-disc", "yautja-bow", "combistick", "shuriken"]);
const projectileModels = deliveredModels.filter(entry => entry.binding.kind === "weapon" && throwingFamilies.has(entry.binding.id));

test("every delivered melee kit, including both Combisticks, waits for an unobstructed actual contact", t => {
  const meleeFamilies = new Set(["wristblades", "sword", "polearm", "heavy-melee", "whip", "combistick"]);
  const models = deliveredModels.filter(entry => entry.binding.kind === "weapon" && meleeFamilies.has(entry.binding.id));
  assert.ok(models.length >= 22, "all delivered melee kits remain in the audit");
  for (const entry of models) {
    const f = fixture(entry.binding.id, entry.id);
    f.state.world.covers = [coverAt(f.state.player.x + f.state.player.width + 1, f.state.world)];
    strike(f);
    assert.equal(f.enemy.health, 500, `${entry.id}: obstructed contact`);
    assert.equal(f.enemy.hitStunSeconds, 0, `${entry.id}: no contact reaction through cover`);
    assert.equal(f.enemy.restrainedUntil, 0, `${entry.id}: no control through cover`);
    f.state.world.covers = [];
    m.updatePlayerMeleeCombat(f.state, f.mission, 0.001, false);
    assert.ok(f.enemy.health < 500, `${entry.id}: removing the obstacle allows the still-active swing to connect`);
    const afterContact = f.enemy.health;
    m.updatePlayerMeleeCombat(f.state, f.mission, 0.001, false);
    assert.equal(f.enemy.health, afterContact, `${entry.id}: only one registered contact`);
  }
  t.diagnostic(`${models.length} real modular melee models checked against protective cover and an open path`);
});

test("real newly launched modular projectiles cannot bypass a nearby cover or structural wall during their launch grace", t => {
  assert.ok(projectileModels.length >= 14, "all delivered projectile kits remain in the audit");
  for (const entry of projectileModels) for (const obstacle of ["cover", "wall"]) {
    const f = fixture(entry.binding.id, entry.id);
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    assert.equal(f.state.projectiles.length, 1, `${entry.id}: use the real weapon launch`);
    const shot = f.state.projectiles[0];
    assert.equal(shot.weaponModelId, entry.id); assert.ok(shot.coverGraceSeconds > 0);
    const cover = coverAt(shot.x + shot.radius + 10, f.state.world);
    Object.assign(cover, { y: shot.y - 100, height: 200 });
    if (obstacle === "wall") f.state.world.platforms = [{ ...cover, collision: "solid" }];
    else f.state.world.covers = [cover];
    Object.assign(f.enemy, { x: cover.x + 14, y: shot.y - 15, width: 30, height: 30 });
    m.updateProjectiles(f.state, f.mission, 0.1);
    assert.equal(f.enemy.health, 500, `${entry.id}:${obstacle}: the first actual shot is blocked`);
    assert.equal(f.enemy.restrainedUntil, 0, `${entry.id}:${obstacle}: blocked grapples do not pull`);
    if (shot.recovery === "pickup") assert.equal(shot.spentPickup, true, entry.id);
    if (shot.recovery === "return") assert.equal(shot.returning, true, entry.id);
  }
  t.diagnostic(`${projectileModels.length} real modular models fired into both cover and structural walls`);
});

test("launch grace permits leaving the containing cover but never skips a second obstacle", () => {
  for (const secondObstacle of [false, true]) {
    const f = fixture("rifle", "broken-tusk-rifle-neca");
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles[0]; assert.ok(shot);
    const originCover = { ...coverAt(shot.x - 12, f.state.world), y: shot.y - 30, width: 24, height: 60 };
    f.state.world.covers = [originCover];
    if (secondObstacle) f.state.world.covers.push({ ...originCover, id: "next-cover", x: shot.x + 35, width: 3 });
    Object.assign(f.enemy, { x: shot.x + 65, y: shot.y - 15, width: 30, height: 30 });
    m.updateProjectiles(f.state, f.mission, 0.1);
    if (secondObstacle) assert.equal(f.enemy.health, 500, "another cover keeps its full collision during launch grace");
    else assert.ok(f.enemy.health < 500, "the containing cover does not consume an otherwise clear outgoing shot");
  }
});

test("structural launch overlap stays blocked while a disc can physically leave the wall it has just hit", () => {
  const inside = fixture("rifle", "broken-tusk-rifle-neca");
  m.playerWeapon(inside.state, inside.mission, inside.save.loadout, inside.save.inventory, inside.save.appearance);
  const bullet = inside.state.projectiles[0];
  inside.state.world.platforms = [{ id: "wall", x: bullet.x - 12, y: bullet.y - 30, width: 24, height: 60, collision: "solid" }];
  Object.assign(inside.enemy, { x: bullet.x + 65, y: bullet.y - 15, width: 30, height: 30 });
  m.updateProjectiles(inside.state, inside.mission, 0.1);
  assert.equal(inside.enemy.health, 500); assert.equal(inside.state.projectiles.length, 0);

  for (const weaponId of ["smart-disc", "grappling-hook"]) {
    const f = fixture(weaponId, weaponId === "smart-disc" ? "smart-disc-phg" : "lasershot-assault-cannon-neca");
    const initialAmmo = f.state.player.weaponAmmo[1]; f.enemy.x += 2000;
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles[0];
    f.state.world.platforms = [{ id: "return-wall", x: shot.x + 40, y: shot.y - 100, width: 3, height: 200, collision: "solid" }];
    m.updateProjectiles(f.state, f.mission, 0.1);
    assert.equal(shot.returning, true, weaponId); assert.equal(f.state.player.weaponAmmo[1], initialAmmo - 1, weaponId);
    m.updateProjectiles(f.state, f.mission, 0.01);
    assert.equal(f.state.projectiles.length, 1, `${weaponId}: departure from the hit surface is not an immediate remote pickup`);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo - 1, weaponId);
    for (let frame = 0; frame < 300 && f.state.projectiles.length; frame++) m.updateProjectiles(f.state, f.mission, 0.01);
    assert.equal(f.state.projectiles.length, 0, weaponId); assert.equal(f.state.player.weaponAmmo[1], initialAmmo, weaponId);
    m.updateProjectiles(f.state, f.mission, 1); assert.equal(f.state.player.weaponAmmo[1], initialAmmo, `${weaponId}: one recovery`);
  }
});

test("every delivered Smart Disc shares one contact budget across outbound flight and return", () => {
  const discs = deliveredModels.filter(entry => entry.binding.kind === "weapon" && entry.binding.id === "smart-disc");
  assert.ok(discs.length >= 2);
  for (const entry of discs) for (const earlyRecall of [false, true]) {
    const f = fixture("smart-disc", entry.id), initialAmmo = f.state.player.weaponAmmo[1];
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles[0]; assert.ok(shot); assert.equal(shot.weaponModelId, entry.id);
    const cap = shot.maxTargetHits, firstContacts = earlyRecall ? cap - 1 : cap;
    assert.ok(cap >= 2);
    f.state.enemies = Array.from({ length: cap + 1 }, (_, index) => ({ ...f.enemy,
      id: `${entry.id}-prey-${index}`, x: shot.x + 40 + 30 * index + (index >= firstContacts ? 500 : 0),
      y: shot.y - 10, width: 10, height: 20 }));
    m.updateProjectiles(f.state, f.mission, 0.2);
    assert.equal(shot.hitEnemyIds.length, firstContacts);
    for (const enemy of f.state.enemies.slice(0, firstContacts)) assert.ok(enemy.health < 500);
    if (earlyRecall) m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    assert.equal(shot.returning, true);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo - 1, "recall alone never refunds a charge");
    const nextTarget = f.state.enemies[firstContacts];
    Object.assign(nextTarget, { x: shot.x - 40, y: shot.y - 10 });
    m.updateProjectiles(f.state, f.mission, 0.05);
    if (earlyRecall) assert.ok(nextTarget.health < 500, "a manually recalled disc may use its remaining contact");
    else assert.equal(nextTarget.health, 500, `${entry.id}: a fifth contact must not deal damage on return`);
    assert.equal(shot.hitEnemyIds.length, cap, "outbound and return use the same total cap");
    const excessTarget = f.state.enemies[cap];
    Object.assign(excessTarget, { x: shot.x - 30, y: shot.y - 10 });
    for (let frame = 0; frame < 60 && f.state.projectiles.length; frame++) m.updateProjectiles(f.state, f.mission, 0.02);
    assert.equal(excessTarget.health, 500, "subsequent return frames cannot spend the exhausted budget again");
    assert.equal(f.state.projectiles.length, 0);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo, "the spent disc still physically returns");
    m.updateProjectiles(f.state, f.mission, 0.2);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo, "catching restores exactly one charge");
  }
});

test("a blocked or expired disc return preserves one physical copy until local recovery", () => {
  for (const safetyReason of ["blocked", "expired"]) {
    const f = fixture("smart-disc", "smart-disc-phg"), initialAmmo = f.state.player.weaponAmmo[1];
    f.state.enemies = [];
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    const shot = f.state.projectiles[0];
    m.updateProjectiles(f.state, f.mission, 0.1);
    m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
    assert.equal(shot.returning, true); assert.equal(f.state.player.weaponAmmo[1], initialAmmo - 1);
    if (safetyReason === "blocked") {
      f.state.world.covers = [{ ...coverAt(shot.x - 25, f.state.world), y: shot.y - 100, height: 200 }];
    } else shot.life = 0.001;
    m.updateProjectiles(f.state, f.mission, 0.02);
    assert.equal(f.state.projectiles.length, 1, safetyReason);
    assert.equal(shot.spentPickup, true, safetyReason);
    assert.equal(shot.recovery, "pickup", safetyReason);
    assert.equal(shot.damage, 0, safetyReason);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo - 1, safetyReason);
    m.updateProjectiles(f.state, f.mission, 0.1);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo - 1, "waiting does not refund a distant disc");
    f.state.world.covers = [];
    Object.assign(f.state.player, { x: shot.x - f.state.player.width / 2,
      y: shot.y + shot.radius - f.state.player.height });
    m.updateProjectiles(f.state, f.mission, 0.01);
    assert.equal(f.state.projectiles.length, 0, safetyReason);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo, "the physical pickup restores one charge");
    m.updateProjectiles(f.state, f.mission, 0.1);
    assert.equal(f.state.player.weaponAmmo[1], initialAmmo, "local recovery cannot run twice");
  }
});

test("real Jotun knockback stops regular prey and bosses at structural walls while open and one-way paths stay free", () => {
  for (const bossTarget of [false, true]) for (const direction of [1, -1]) {
    for (const obstacle of ["solid", "one-way", "open"]) for (const steps of [[0.2], Array(6).fill(1 / 60)]) {
      const f = fixture("wrist-gauntlet", "jotun-shock-gauntlet-phg");
      const target = bossTarget ? f.state.boss : f.enemy;
      if (bossTarget) f.state.enemies = [];
      Object.assign(f.state.player, { facing: direction, aimAngle: direction > 0 ? 0 : Math.PI });
      Object.assign(target, { active: true, alive: true, health: 500, maxHealth: 500,
        x: direction > 0 ? f.state.player.x + 200 : f.state.player.x - target.width - 150,
        y: f.state.world.floorY - target.height, patrolLeft: 0, patrolRight: f.state.world.width - target.width,
        hitStunSeconds: 0, knockbackVelocityX: 0, knockbackVelocityY: 0 });
      target.knockbackRestY = target.y;
      const start = { x: target.x, y: target.y };
      const wall = { id: "reaction-wall", x: direction > 0 ? target.x + target.width + 10 : target.x - 14,
        y: 0, width: 4, height: f.state.world.floorY, collision: obstacle };
      if (obstacle !== "open") f.state.world.platforms = [wall];
      m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
      assert.ok(target.health < 500, "the real sonic contact occurs before the obstacle");
      assert.ok(target.knockbackVelocityX * direction > 0, "the sonic action creates the real push");
      const healthAfterContact = target.health;
      for (const delta of steps) {
        if (bossTarget) m.updateBoss(f.state, f.mission, "hunter", delta);
        else m.updateRegularEnemy(f.state, target, f.mission, delta);
      }
      const label = `${bossTarget ? "boss" : "prey"}:${direction}:${obstacle}:${steps.length} steps`;
      if (obstacle === "solid") {
        assert.ok(Math.abs(target.x - (direction > 0 ? wall.x - target.width : wall.x + wall.width)) < 1e-6,
          `${label}: the swept body stops at the near wall face`);
        assert.equal(target.knockbackVelocityX, 0, `${label}: stop the blocked horizontal impulse`);
        assert.equal(target.velocityX, 0, label);
      } else {
        assert.ok((target.x - start.x) * direction > 10, `${label}: a clear horizontal push remains available`);
        assert.ok(target.knockbackVelocityX * direction > 0, label);
      }
      assert.equal(target.y, start.y, `${label}: no vertical reaction or teleport is introduced`);
      assert.equal(target.health, healthAfterContact, `${label}: movement does not apply the impact a second time`);
    }
  }
});

test("new hostile shots respect the same immediate cover protection", () => {
  for (const blocked of [false, true]) {
    const f = fixture("wristblades", "jungle-wrist-blades"); f.state.player.invulnerability = 0;
    const origin = { x: f.state.player.x - 70, y: f.state.player.y + f.state.player.height / 2 };
    const target = { x: f.state.player.x + f.state.player.width / 2, y: origin.y };
    if (blocked) f.state.world.covers = [coverAt(f.state.player.x - 30, f.state.world)];
    const health = f.state.player.health;
    m.fireHostileProjectile(f.state, f.enemy, 20, 1000, "#fff", "enemy", 0, target, origin);
    assert.ok(f.state.projectiles[0].coverGraceSeconds > 0);
    m.updateProjectiles(f.state, f.mission, 0.1);
    if (blocked) assert.equal(f.state.player.health, health);
    else assert.ok(f.state.player.health < health);
  }
});
