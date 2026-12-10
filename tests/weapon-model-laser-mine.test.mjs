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
  export {makeGameState, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint,
    restoreCheckpoint, playerWeapon, updateLaserMines, recoverPlayerLaserMine, stepGame, interruptPlayerWeapons};
  export {defaultSave, normalizeSave} from './save';
  export {MISSION_BY_ID, WEAPONS, PREPARED_WEAPONS, PRODUCED_WEAPON_FAMILY_IDS} from './data';
  export {effectiveWeaponStats} from './systems/arsenal';
  export {PRODUCED_ARSENAL, selectedProducedArsenal} from './producedArsenal';
  export * from './systems/weaponModelGameplay';
  export * from './systems/laserMineNetwork';
  export * from './laserMineRendering';
  export function decodeMineCheckpointJson(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const technicalWorld = (surfaces = []) => ({ width: 900, minY: 0, floorY: 400, surfaces,
  portsForMine: m.laserMineSimulationPorts });
const armed = (id, x, floorY = 400) => ({ id, modelId: "wolf-laser-mine-avpr", slot: 1,
  x, y: floorY - 7, stage: "armed", velocityX: 0, velocityY: 0, normalX: 0, normalY: -1,
  surfaceId: "world-floor", armRemainingSeconds: 0, damage: 22 });
const network = (positions = [100, 300], floorY = 400) => ({ version: 1, nextId: positions.length + 1,
  mines: positions.map((x, i) => armed(i + 1, x, floorY)), targetCooldowns: {}, online: false });
const target = { id: "prey", x: 180, y: 300, width: 30, height: 100 };
const tick = (state, deltaSeconds = 0.02, options = {}, world = technicalWorld()) => m.stepLaserMineNetwork(state, world,
  { deltaSeconds, energy: 100, jammed: false, targets: [target], ...options });

test("the prepared mine has gameplay but no unlock, catalogue entry, default model or substitute art", () => {
  assert.ok(m.PREPARED_WEAPONS.some(weapon => weapon.id === "laser-mine"));
  assert.equal(m.WEAPONS.some(weapon => weapon.id === "laser-mine"), false);
  assert.equal(m.PRODUCED_WEAPON_FAMILY_IDS.includes("laser-mine"), false);
  assert.equal(m.PRODUCED_ARSENAL.some(entry => entry.binding.id === "laser-mine"), false);
  assert.equal(m.selectedProducedArsenal({}, "laser-mine"), null);
  assert.equal(m.nativeLaserMineAsset("wolf-laser-mine-avpr"), null);
  const save = m.defaultSave("2026-12-07T12:00:00.000Z");
  save.profile.honor = 100000;
  save.inventory.unlockedWeaponIds.push("laser-mine"); save.loadout.weaponIds = ["wristblades", "laser-mine"];
  save.appearance.producedArsenalSelections = { "laser-mine": "wolf-laser-mine-avpr" };
  const restored = m.normalizeSave(save);
  assert.equal(restored.inventory.unlockedWeaponIds.includes("laser-mine"), false);
  assert.equal(restored.loadout.weaponIds.includes("laser-mine"), false);
  for (const level of [0, 1, 2]) assert.equal(m.effectiveWeaponStats("laser-mine", level).ammo, 5);
  const profile = m.resolveWeaponModelGameplay("laser-mine", "wolf-laser-mine-avpr");
  assert.equal(profile.mechanism, "laser-network"); assert.match(profile.gameplayNote, /visuel en attente/i);
  assert.equal(m.resolveWeaponModelAttack("laser-mine", m.effectiveWeaponStats("laser-mine", 0), 0, profile.modelId).splashRadius, 0);
});

test("a mine really flies, anchors to the first surface, and waits for arming without creating a projectile hit", () => {
  const world = technicalWorld();
  let state = m.requestLaserMineThrow(undefined, { origin: { x: 100, y: 180 }, angle: 0, speed: 250,
    slot: 1, damage: 22, ammo: 5 }, world).state;
  assert.equal(state.mines[0].stage, "flying");
  let landing = null;
  for (let frame = 0; frame < 100; frame++) {
    const result = tick(state, 0.02, {}, world); state = result.state;
    assert.equal(result.hits.length, 0, "an isolated or airborne mine has no damage field");
    if (state.mines[0].stage === "arming") { landing = plain(state.mines[0]); break; }
  }
  assert.ok(landing); assert.ok(landing.x > 100); assert.equal(landing.y, 393);
  assert.equal(landing.surfaceId, "world-floor"); assert.equal(landing.normalY, -1);
  assert.ok(landing.armRemainingSeconds > 0.55);
  const half = tick(state, 0.2); assert.equal(half.state.mines[0].stage, "arming");
  const ready = tick(half.state, 0.5); assert.equal(ready.state.mines[0].stage, "armed");
  assert.equal(ready.state.online, false); assert.equal(ready.energy, 100);
});

test("swept mine flight cannot tunnel through a wall; one-way undersides do not anchor", () => {
  const wall = { id: "wall", x: 300, y: 0, width: 20, height: 400 };
  const world = technicalWorld([wall]);
  let thrown = m.requestLaserMineThrow(undefined, { origin: { x: 100, y: 180 }, angle: 0, speed: 1200,
    slot: 1, damage: 22, ammo: 5 }, world);
  const landed = tick(thrown.state, 0.3, {}, world).state.mines[0];
  assert.equal(landed.x, 293); assert.equal(landed.normalX, -1); assert.equal(landed.surfaceId, "wall");
  assert.equal(landed.velocityX, 0);
  const platformWorld = technicalWorld([{ id: "ledge", x: 80, y: 200, width: 150, height: 16, topOnly: true }]);
  thrown = m.requestLaserMineThrow(undefined, { origin: { x: 100, y: 260 }, angle: -Math.PI / 2, speed: 420,
    slot: 1, damage: 22, ammo: 5 }, platformWorld);
  const rising = tick(thrown.state, 0.2, {}, platformWorld).state;
  assert.equal(rising.mines[0].stage, "flying"); assert.ok(rising.mines[0].y < 200);
  const descending = tick(rising, 1.4, {}, platformWorld).state.mines[0];
  assert.equal(descending.surfaceId, "ledge"); assert.equal(descending.y, 193); assert.equal(descending.normalY, -1);
});

test("lost cover detaches its mine into real falling motion, preserving stock and its arming cycle", () => {
  const state = network([100]);
  Object.assign(state.mines[0], { x: 293, y: 180, normalX: -1, normalY: 0, surfaceId: "wall" });
  assert.equal(m.laserMineGeometryValid(state, technicalWorld()), false);
  const fallen = tick(state, 0.1).state;
  assert.equal(fallen.mines.length, 1); assert.equal(fallen.mines[0].stage, "flying");
  assert.equal(fallen.mines[0].surfaceId, null); assert.ok(fallen.mines[0].y > 180);
  assert.equal(fallen.mines[0].armRemainingSeconds, 0.6);
});

test("stock stays bounded and a rejected launch never mutates the owned network", () => {
  const world = technicalWorld(); let state = m.createLaserMineNetwork();
  for (let i = 0; i < 5; i++) {
    const launched = m.requestLaserMineThrow(state, { origin: { x: 100 + 50 * i, y: 200 }, angle: 0, speed: 250,
      slot: 1, damage: 22, ammo: 5 - i }, world);
    assert.equal(launched.accepted, true); assert.equal(state.mines.length, i); state = launched.state;
  }
  const before = plain(state);
  for (const ammo of [0, 1, 5, NaN, Infinity]) {
    const result = m.requestLaserMineThrow(state, { origin: { x: 100, y: 200 }, angle: 0, speed: 250,
      slot: 1, damage: 22, ammo }, world);
    assert.equal(result.accepted, false); assert.deepEqual(plain(result.state), before);
  }
  const blocked = m.requestLaserMineThrow(undefined, { origin: { x: 100, y: 200 }, angle: 0, speed: 250,
    slot: 1, damage: 22, ammo: 5 }, technicalWorld([{ id: "cover", x: 80, y: 180, width: 80, height: 80 }]));
  assert.equal(blocked.accepted, false); assert.equal(blocked.state.mines.length, 0);
});

test("links need two armed mines and clear cover; each of the three physical ports has one connection", () => {
  assert.equal(m.laserMineLinks(network([100]), technicalWorld()).length, 0);
  const arming = network(); Object.assign(arming.mines[1], { stage: "arming", armRemainingSeconds: 0.2 });
  assert.equal(m.laserMineLinks(arming, technicalWorld()).length, 0);
  assert.equal(m.laserMineLinks(network(), technicalWorld()).length, 1);
  assert.equal(m.laserMineLinks(network(), technicalWorld([{ id: "cover", x: 190, y: 300, width: 20, height: 100 }])).length, 0);
  assert.equal(m.laserMineLinks(network([100, 700]), technicalWorld()).length, 0);
  assert.equal(m.laserMineLinks(network(), { ...technicalWorld(), portsForMine: () => [] }).length, 0,
    "missing native emitter coordinates cannot create invisible links");
  const five = network([100, 180, 260, 340, 420]), links = m.laserMineLinks(five, technicalWorld());
  assert.ok(links.length >= 4 && links.length <= 7);
  const ports = links.flatMap(link => [`${link.aMineId}:${link.aPort}`, `${link.bMineId}:${link.bPort}`]);
  assert.equal(new Set(ports).size, ports.length);
  assert.equal(new Set(links.map(link => link.id)).size, links.length);
  assert.deepEqual(plain(m.laserMineLinks({ ...five, mines: [...five.mines].reverse() }, technicalWorld())), plain(links));
});

test("beam collision sweeps the actor motion without diagonal bounding-box false hits", () => {
  const beam = { a: { x: 200, y: 100 }, b: { x: 200, y: 300 } };
  assert.equal(m.laserMineLinkHitsTarget(beam, { id: "fast", x: 300, y: 190, width: 10, height: 10,
    previous: { x: 100, y: 190, width: 10, height: 10 } }), true);
  assert.equal(m.laserMineLinkHitsTarget({ a: { x: 100, y: 280 }, b: { x: 130, y: 280 } }, {
    id: "diagonal", x: 300, y: 300, width: 10, height: 10, previous: { x: 100, y: 100, width: 10, height: 10 } }), false);
  assert.equal(m.laserMineLinkHitsTarget(beam, { ...target, x: NaN }), false);
});

test("the whole network shares a per-target cooldown, instead of multiplying damage at intersections", () => {
  const first = tick(network([100, 180, 260, 340, 420]), 0.02, { targets: [{ ...target, width: 250 }] });
  assert.equal(first.hits.length, 1); assert.equal(first.hits[0].damage, 22);
  const second = tick(first.state, 0.64); assert.equal(second.hits.length, 0);
  const third = tick(second.state, 0.01); assert.equal(third.hits.length, 1);
  assert.equal(first.state.targetCooldowns.prey, 0.65, "the returned state is detached from the next update");
});

test("jamming and depleted power stop actual collisions, with a restart threshold and no resource debt", () => {
  const powered = tick(network(), 0.2);
  assert.equal(powered.state.online, true); assert.equal(powered.energy, 99.5); assert.equal(powered.hits.length, 1);
  const jammed = tick(powered.state, 1, { jammed: true, energy: 60 });
  assert.equal(jammed.energy, 60); assert.equal(jammed.hits.length, 0); assert.equal(jammed.links.length, 0);
  const weak = tick(jammed.state, 0.2, { energy: 4.99 }); assert.equal(weak.state.online, false); assert.equal(weak.energy, 4.99);
  const restarted = tick(weak.state, 0.2, { energy: 5 }); assert.equal(restarted.state.online, true); assert.equal(restarted.energy, 4.5);
  const depleted = tick(restarted.state, 0.2, { energy: 0.1 });
  assert.equal(depleted.state.online, false); assert.equal(depleted.energy, 0); assert.equal(depleted.hits.length, 0);
  for (const delta of [0, -1, NaN, Infinity]) {
    const frozen = tick(powered.state, delta, { energy: powered.energy });
    assert.deepEqual(plain(frozen.state), plain(powered.state)); assert.equal(frozen.energy, powered.energy); assert.equal(frozen.hits.length, 0);
  }
});

test("an overfull technical target fixture never emits untracked hits or erases the physical mine stock", () => {
  const targets = Array.from({ length: 129 }, (_, index) => ({ ...target, id: `prey-${index}` }));
  const first = tick(network(), 0.02, { targets });
  assert.equal(first.hits.length, 128); assert.equal(Object.keys(first.state.targetCooldowns).length, 128);
  assert.equal(m.isLaserMineNetworkSnapshot(first.state), true);
  const next = tick(first.state, 0.02, { targets });
  assert.equal(next.state.mines.length, 2); assert.equal(next.hits.length, 0);
  assert.equal(m.isLaserMineNetworkSnapshot(next.state), true);
});

test("recovery removes one reachable mine and cannot retrieve through solid cover or into a full stock", () => {
  const state = network(), player = { x: 80, y: 300, width: 50, height: 100 };
  const retrieved = m.recoverLaserMine(state, player, [-1, 3], technicalWorld());
  assert.equal(retrieved.recovered.id, 1); assert.equal(retrieved.state.mines.length, 1); assert.equal(state.mines.length, 2);
  assert.equal(m.recoverLaserMine(state, player, [-1, 5], technicalWorld()).recovered, null);
  assert.equal(m.recoverLaserMine(state, { ...player, x: 600 }, [-1, 3], technicalWorld()).recovered, null);
  const blocked = technicalWorld([{ id: "cover", x: 90, y: 365, width: 50, height: 20 }]);
  assert.equal(m.recoverLaserMine(state, player, [-1, 3], blocked).recovered, null);
});

function nativeFixture() {
  const save = m.defaultSave("2026-12-07T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", "laser-mine"]; save.inventory.weaponUpgrades["laser-mine"] = 0;
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.player.activeWeaponSlot = 1; state.player.weaponAmmo = [-1, 3]; state.player.energy = 100;
  const x = state.player.x + 150;
  state.laserMineNetwork = network([x, x + 250], state.world.floorY);
  state.player.weaponMechanics = m.requestWeaponMechanismFire(undefined,
    m.resolveWeaponModelGameplay("laser-mine", "wolf-laser-mine-avpr"), 5).state;
  const enemy = state.enemies[0];
  Object.assign(enemy, { active: true, alive: true, health: 100, maxHealth: 100, scanned: true,
    x: x + 100, y: state.world.floorY - enemy.height, moveSpeed: 0, damage: 0, attackCooldown: 1000 });
  const world = { ...technicalWorld(), width: state.world.width, minY: state.world.minY ?? 0, floorY: state.world.floorY };
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  return { save, mission, state, enemy, world, input };
}

test("native mine fire is blocked before spending when its authored sprite and emitter kit are missing", () => {
  const f = nativeFixture(); delete f.state.laserMineNetwork;
  f.state.player.weaponAmmo[1] = 5; const before = plain(f.state.player);
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.deepEqual(plain(f.state.player), before); assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.laserMineNetwork, undefined);
});

test("native contact damage credits a real death and trophy once, without an explosion projectile", () => {
  const f = nativeFixture(); f.enemy.health = 20;
  const kills = f.state.kills, trophies = f.state.regularTrophyDrops.length;
  m.updateLaserMines(f.state, f.mission, 0.02, new Map(), f.world);
  assert.equal(f.enemy.alive, false); assert.equal(f.enemy.health, 0); assert.equal(f.state.kills, kills + 1);
  assert.equal(f.state.regularTrophyDrops.length, trophies + 1); assert.equal(f.state.projectiles.length, 0);
  const honor = f.state.honorEvents.length;
  m.updateLaserMines(f.state, f.mission, 2, new Map(), f.world);
  assert.equal(f.state.kills, kills + 1); assert.equal(f.state.honorEvents.length, honor);
});

test("native pauses and terminal states stop energy and damage; missing art has no invisible network", () => {
  const f = nativeFixture(), initial = plain(f.state.laserMineNetwork);
  f.state.paused = true;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 10, () => {});
  m.updateLaserMines(f.state, f.mission, 10, new Map(), f.world);
  assert.deepEqual(plain(f.state.laserMineNetwork), initial); assert.equal(f.enemy.health, 100); assert.equal(f.state.player.energy, 100);
  f.state.paused = false;
  for (const phase of ["dead", "finished"]) {
    f.state.phase = phase; m.updateLaserMines(f.state, f.mission, 10, new Map(), f.world);
    assert.equal(f.enemy.health, 100); assert.equal(f.state.player.energy, 100);
  }
  f.state.phase = "tracking"; m.updateLaserMines(f.state, f.mission, 0.02);
  assert.equal(f.enemy.health, 100); assert.equal(f.state.laserMineNetwork.online, false);
  const calls = [];
  m.drawWorldLaserMines(new Proxy({}, { get: (_, property) => (...args) => calls.push([property, ...args]) }),
    f.state.laserMineNetwork, f.world, f.state.player.height, {}, true, 0);
  assert.equal(calls.length, 0, "no invented primitive body or unanchored beam is rendered");
  f.state.laserMineNetwork.online = true; m.interruptPlayerWeapons(f.state, true);
  assert.equal(f.state.laserMineNetwork.online, false); assert.equal(f.state.player.weaponAmmo[1], 3);
});

test("native recovery returns exactly one real charge and survives changing the active weapon slot", () => {
  const f = nativeFixture(); f.state.world = { ...f.state.world, covers: [], platforms: [] };
  f.state.player.x = f.state.laserMineNetwork.mines[0].x - f.state.player.width / 2;
  f.state.player.y = f.state.world.floorY - f.state.player.height; f.state.player.activeWeaponSlot = 0;
  assert.equal(m.recoverPlayerLaserMine(f.state), true); assert.equal(f.state.player.weaponAmmo[1], 4);
  assert.equal(f.state.player.weaponAmmo[0], -1); assert.equal(f.state.laserMineNetwork.mines.length, 1);
  assert.equal(m.recoverPlayerLaserMine(f.state), false); assert.equal(f.state.player.weaponAmmo[1], 4);
  f.state.paused = true; f.state.player.x += 250;
  assert.equal(m.recoverPlayerLaserMine(f.state), false); assert.equal(f.state.player.weaponAmmo[1], 4);
});

test("native checkpoint roundtrip owns mines, cooldowns and launch motion; legacy snapshots restore no ghost mines", () => {
  const f = nativeFixture(); f.state.laserMineNetwork.targetCooldowns[f.enemy.id] = 0.4;
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const decoded = m.decodeMineCheckpointJson(JSON.stringify(m.serializeActiveHuntCheckpoint(checkpoint, 0)));
  assert.ok(decoded); assert.deepEqual(plain(decoded.checkpoint.laserMineNetwork), plain(checkpoint.laserMineNetwork));
  f.state.laserMineNetwork.mines[0].damage = 99; f.state.laserMineNetwork.targetCooldowns[f.enemy.id] = 0.1;
  assert.equal(checkpoint.laserMineNetwork.mines[0].damage, 22); assert.equal(checkpoint.laserMineNetwork.targetCooldowns[f.enemy.id], 0.4);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.laserMineNetwork), plain(decoded.checkpoint.laserMineNetwork));
  restored.laserMineNetwork.mines[0].damage = 90; assert.equal(decoded.checkpoint.laserMineNetwork.mines[0].damage, 22);
  const legacy = { ...checkpoint }; delete legacy.laserMineNetwork;
  const legacyRestored = m.restoreCheckpoint(f.state, legacy, "resume"); assert.equal(legacyRestored.laserMineNetwork, undefined);
  assert.equal(legacyRestored.player.weaponAmmo[1], checkpoint.player.weaponAmmo[1], "legacy loading never grants charges");
  const launched = m.requestLaserMineThrow(undefined, { origin: { x: f.state.player.x + 50, y: f.state.player.y + 20 },
    angle: 0.2, speed: 500, slot: 1, damage: 22, ammo: 5 }, f.world);
  const flying = { ...checkpoint, laserMineNetwork: launched.state, player: { ...checkpoint.player, weaponAmmo: [-1, 4] } };
  assert.ok(m.decodeMineCheckpointJson(JSON.stringify(m.serializeActiveHuntCheckpoint(flying, 0))));
});

test("checksummed snapshots reject overstock, fake anchors, IDs, non-cardinal normals and unsupported mine models", () => {
  const f = nativeFixture(), checkpoint = m.captureCheckpoint(f.state, "resume");
  for (const tamper of [
    cp => { cp.player.weaponAmmo[1] = 5; },
    cp => { cp.laserMineNetwork.mines[0].modelId = "invented-mine"; },
    cp => { cp.laserMineNetwork.mines[0].surfaceId = "missing-wall"; },
    cp => { cp.laserMineNetwork.mines[0].y -= 30; },
    cp => { cp.laserMineNetwork.mines[0].normalX = 0.5; cp.laserMineNetwork.mines[0].normalY = -0.5; },
    cp => { cp.laserMineNetwork.mines[0].id = cp.laserMineNetwork.mines[1].id; },
    cp => { cp.laserMineNetwork.targetCooldowns.unknown = 0.4; },
    cp => { cp.laserMineNetwork.targetCooldowns[f.enemy.id] = 2; },
    cp => { delete cp.player.weaponMechanics; },
  ]) {
    const changed = { ...checkpoint, player: plain(checkpoint.player), laserMineNetwork: plain(checkpoint.laserMineNetwork) };
    tamper(changed);
    const snapshot = m.serializeActiveHuntCheckpoint(changed, 0); assert.ok(snapshot);
    assert.equal(m.decodeMineCheckpointJson(JSON.stringify(snapshot)), null);
  }
});
