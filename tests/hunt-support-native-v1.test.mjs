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
  export {makeGameState, playerWeapon, stepGame, updateReconDrone, issueHuntScoutCommandV1,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint,
    updateProjectiles, attachHoundV147, updateHoundV147, nativeHoundLeashEnvironmentV1, finalizeHoundLeashNativeV1,
    requestHuntSupportExitV2, confirmHuntSupportExitV2};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export * from './systems/weaponModelGameplay';
  export * from './systems/huntScoutV1';
  export * from './systems/huntingHoundsV147';
  export {createTrackMark} from './systems/huntSystems';
  export {huntHoundPoseV4} from './huntHoundMotionV4';
  export {huntHoundCollarMetadataOffsetV4} from './huntHoundArtV1';
  export {createFieldGadgetsV1, FIELD_GADGET_SAMPLE_SECONDS_V1, FIELD_GADGET_OBSERVATION_SECONDS_V1} from './systems/fieldGadgetsV1';
  export function decodeSupportCheckpointJson(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const WITCH = "witch-scout-drone-phg", FALCONER = "falconer-drone";

/** Real game factory and real simulation functions; a synthetic quiet encounter
 * removes unrelated geography/AI to isolate support behaviour. No art is mocked
 * into a production-complete status and no browser interaction is claimed. */
function nativeFixture(kind = WITCH) {
  const save = m.defaultSave("2026-12-08T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", "recon-drone"];
  save.inventory.weaponUpgrades["recon-drone"] = 0;
  save.appearance.producedArsenalSelections = { "recon-drone": kind };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.player.x = 200; state.player.y = state.world.floorY - state.player.height;
  state.player.facing = 1; state.player.activeWeaponSlot = 1;
  state.player.weaponAmmo = [-1, -1]; state.player.energy = 100; state.player.weaponCooldown = 0;
  state.energyWeaponsLocked = false;
  const enemy = state.enemies[0];
  assert.ok(enemy, "an enemy created by the native mission factory is available");
  Object.assign(enemy, { active: true, alive: true, health: 100, maxHealth: 100, scanned: false,
    x: state.player.x + 260, y: state.world.floorY - enemy.height,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  return { save, mission, state, enemy, input, kind };
}
const activeScout = (f, kind = f.kind) => f.state.player.weaponMechanics?.scoutsV1?.[kind];
const command = (f, action, kind = f.kind) => m.issueHuntScoutCommandV1(f.state, f.mission, f.save.loadout,
  f.save.inventory, f.save.appearance, { kind, command: action });
function deploy(f) {
  m.playerWeapon(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance);
  assert.ok(activeScout(f), f.state.announcement ?? "native weapon created scout state");
}
function scoutFrames(f, seconds) {
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) {
    m.updateReconDrone(f.state, f.save.loadout, f.save.appearance, 1 / 60);
  }
}

test("native Witch deployment spends player energy and exactly one unit, including repeated commands after cooldown", () => {
  const f = nativeFixture(); const beforeEnergy = f.state.player.energy;
  deploy(f);
  assert.equal(activeScout(f).phase, "deploying"); assert.equal(activeScout(f).charges, 1);
  assert.equal(activeScout(f).deploymentSerial, 1); assert.ok(f.state.player.energy < beforeEnergy);
  assert.equal(f.state.projectiles.length, 0, "reconnaissance does not shoot an invisible damage projectile");
  const paidEnergy = f.state.player.energy, expected = plain(activeScout(f));
  for (let attempt = 0; attempt < 4; attempt++) {
    f.state.player.weaponCooldown = 0;
    command(f, { type: "deploy" });
    assert.equal(f.state.player.energy, paidEnergy); assert.deepEqual(plain(activeScout(f)), expected);
  }
  assert.equal(f.enemy.health, 100); assert.equal(f.state.kills, 0);
});

test("the native command adapter selects the equipment slot temporarily and rejects absent or mismatched gear", () => {
  const f = nativeFixture(); f.state.player.activeWeaponSlot = 0;
  command(f, { type: "deploy" });
  assert.ok(activeScout(f)); assert.equal(f.state.player.activeWeaponSlot, 0);
  scoutFrames(f, 2);
  const before = plain(activeScout(f)), energy = f.state.player.energy;
  f.save.loadout.weaponIds = ["wristblades", "combistick"];
  command(f, { type: "recall" }); command(f, { type: "deploy" });
  assert.deepEqual(plain(activeScout(f)), before); assert.equal(f.state.player.energy, energy);
  f.save.loadout.weaponIds = ["wristblades", "recon-drone"];
  command(f, { type: "recall" }, FALCONER);
  assert.deepEqual(plain(activeScout(f)), before); assert.equal(activeScout(f, FALCONER), undefined);
});

test("native Falconer reports visible prey, keeps the last visible position behind real cover and never sets permanent scanned", () => {
  const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
  const observation = activeScout(f).observations.find(item => item.targetId === f.enemy.id);
  assert.ok(observation, `visible prey should be observed: scout=${JSON.stringify(activeScout(f))}, enemy=${f.enemy.x},${f.enemy.y}`);
  assert.equal(observation.x, f.enemy.x + f.enemy.width / 2); assert.equal(f.enemy.scanned, false);
  const old = plain(observation), wallX = activeScout(f).x + 80;
  f.state.world.covers = [{ id: "support-test-wall", x: wallX, y: -900, width: 28,
    height: f.state.world.floorY + 900, protection: 1, destructible: false }];
  f.enemy.x = wallX + 200;
  scoutFrames(f, 1);
  const retained = activeScout(f).observations.find(item => item.targetId === f.enemy.id);
  assert.ok(retained); assert.deepEqual(plain(retained), old);
  scoutFrames(f, 3.2);
  assert.equal(activeScout(f).observations.some(item => item.targetId === f.enemy.id), false);
  assert.equal(f.enemy.scanned, false); assert.equal(f.enemy.health, 100); assert.equal(f.state.kills, 0);
});

test("native Falconer recall moves physically, retains battery and preserves the same deployment through weapon-slot changes", () => {
  const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
  const before = activeScout(f), start = { x: before.x, y: before.y }, battery = before.resource;
  f.state.player.activeWeaponSlot = 0;
  command(f, { type: "recall" });
  assert.equal(activeScout(f).phase, "returning"); assert.equal(activeScout(f).x, start.x); assert.equal(activeScout(f).y, start.y);
  scoutFrames(f, 1 / 60);
  assert.ok(Math.hypot(activeScout(f).x - start.x, activeScout(f).y - start.y) < 5);
  assert.notEqual(activeScout(f).phase, "docked");
  scoutFrames(f, 2);
  assert.equal(activeScout(f).phase, "docked"); assert.equal(activeScout(f).deploymentSerial, 1);
  assert.ok(activeScout(f).resource < battery);
  const usedBattery = activeScout(f).resource;
  scoutFrames(f, 3);
  assert.equal(activeScout(f).resource, usedBattery);
});

test("switching native models preserves the spent Witch stock while a different model flies", () => {
  const f = nativeFixture(WITCH); deploy(f); scoutFrames(f, 2);
  f.save.appearance.producedArsenalSelections["recon-drone"] = FALCONER;
  scoutFrames(f, 1 / 60);
  assert.equal(activeScout(f, WITCH).phase, "spent"); assert.equal(activeScout(f, WITCH).charges, 1);
  f.kind = FALCONER; f.state.player.weaponCooldown = 0; deploy(f);
  assert.equal(activeScout(f, FALCONER).deploymentSerial, 1);
  scoutFrames(f, 2);
  f.save.appearance.producedArsenalSelections["recon-drone"] = WITCH; f.kind = WITCH;
  f.state.player.weaponCooldown = 0; deploy(f);
  assert.equal(activeScout(f, WITCH).charges, 0); assert.equal(activeScout(f, WITCH).deploymentSerial, 2);
  assert.ok(activeScout(f, FALCONER), "the other model's mission instance remains owned");
});

test("native pause freezes support through stepGame, direct update and the command adapter", () => {
  const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
  const before = plain(activeScout(f)), energy = f.state.player.energy;
  f.state.paused = true;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 10, () => {});
  m.updateReconDrone(f.state, f.save.loadout, f.save.appearance, 10);
  command(f, { type: "recall" });
  assert.deepEqual(plain(activeScout(f)), before); assert.equal(f.state.player.energy, energy);
  f.state.paused = false;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
  assert.ok(activeScout(f).elapsedSeconds > before.elapsedSeconds, "the real unpaused player update ticks support");
});

test("native checkpoint capture, serialization and restore preserve charged stock and deep-copy support state", () => {
  const f = nativeFixture(WITCH); deploy(f); scoutFrames(f, 2);
  const expected = plain(activeScout(f)), checkpoint = m.captureCheckpoint(f.state, "resume");
  const saved = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(saved);
  const decoded = m.decodeSupportCheckpointJson(JSON.stringify(saved));
  assert.ok(decoded, "real schema/checksum validation accepts the support instance");
  assert.deepEqual(plain(decoded.checkpoint.player.weaponMechanics.scoutsV1[WITCH]), expected);
  activeScout(f).charges = 0; activeScout(f).goal.x += 50;
  assert.deepEqual(plain(checkpoint.player.weaponMechanics.scoutsV1[WITCH]), expected);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.player.weaponMechanics.scoutsV1[WITCH]), expected);
  restored.player.weaponMechanics.scoutsV1[WITCH].goal.x += 60;
  restored.player.weaponMechanics.scoutsV1[WITCH].resource = 0.1;
  assert.deepEqual(plain(decoded.checkpoint.player.weaponMechanics.scoutsV1[WITCH]), expected);
  const forged = plain(checkpoint.player.weaponMechanics); forged.scoutsV1[WITCH].charges = 99;
  const tampered = m.serializeActiveHuntCheckpoint({ ...checkpoint,
    player: { ...checkpoint.player, weaponMechanics: forged } }, 0);
  assert.ok(tampered, "checksum is recomputed so semantic validation is actually reached");
  assert.equal(m.deserializeActiveHuntCheckpoint(tampered), null);
});

test("native battery, goal and observation timestamps survive serialization before continuing flight", () => {
  const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
  command(f, { type: "scout", point: { x: activeScout(f).x + 200, y: activeScout(f).y + 20 } });
  scoutFrames(f, 0.2);
  const before = plain(activeScout(f));
  const decoded = m.decodeSupportCheckpointJson(JSON.stringify(m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0)));
  assert.ok(decoded); const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(restored.player.weaponMechanics.scoutsV1[FALCONER]), before);
  assert.equal(restored.paused, true, "native resume deliberately waits for the player's acknowledgement");
  restored.paused = false;
  m.updateReconDrone(restored, f.save.loadout, f.save.appearance, 0.1);
  assert.ok(restored.player.weaponMechanics.scoutsV1[FALCONER].resource < before.resource);
  assert.ok(restored.player.weaponMechanics.scoutsV1[FALCONER].elapsedSeconds > before.elapsedSeconds);
  assert.notEqual(restored.player.weaponMechanics.scoutsV1[FALCONER].x, before.x);
});

function projectileAcross(scout, patch = {}) {
  return { id: 7001, x: scout.x - 70, y: scout.y, velocityX: 1400, velocityY: 0,
    radius: 3, damage: 7, life: 3, hostile: true, coverGraceSeconds: 0, color: "#d8ae68", ...patch };
}

test("native hostile projectile sweep damages the physical scout once and cannot redirect its damage to the player", () => {
  const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
  const health = activeScout(f).health, playerHealth = f.state.player.health;
  f.state.projectiles = [projectileAcross(activeScout(f))];
  m.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(activeScout(f).health, health - 7);
  assert.equal(f.state.player.health, playerHealth);
  assert.equal(f.state.projectiles.length, 0);
  m.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(activeScout(f).health, health - 7);
});

test("a native solid obstacle intercepts a hostile projectile before an otherwise hittable scout", () => {
  const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
  const scout = activeScout(f), health = scout.health, playerHealth = f.state.player.health;
  f.state.world.platforms = [{ id: "support-projectile-wall", x: scout.x - 35, y: scout.y - 30, width: 8, height: 60, collision: "solid" }];
  f.state.projectiles = [projectileAcross(scout)];
  m.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(activeScout(f).health, health); assert.equal(f.state.player.health, playerHealth);
  assert.equal(f.state.projectiles.length, 0);
});

function nativeHoundFixture(facing = 1, catalogueId = "original-companion-05") {
  const f = nativeFixture(FALCONER);
  f.state.player.x = 1300; f.state.player.facing = facing;
  const recruited = m.recruitHoundV147(m.emptyHuntingHoundsV147(), { id: "breche", name: "Brèche", catalogueId });
  assert.equal(recruited.ok, true);
  const hound = { ...recruited.state.hounds[0], bond: 100 };
  m.attachHoundV147(f.state, hound);
  f.state.houndFacingV147 = facing;
  const environment = m.nativeHoundLeashEnvironmentV1(f.state, f.save.appearance);
  f.state.houndFieldV147.x = environment.hand.x - environment.collarOffset.x;
  m.updateHoundV147(f.state, f.mission, f.input, 1 / 60, null, true, f.save.appearance);
  assert.equal(f.state.houndFieldV147.leashV1?.attached, true,
    `nearby ground hound must accept the chain; hand=${JSON.stringify(environment.hand)}, field=${JSON.stringify(f.state.houndFieldV147)}`);
  return f;
}

/** Fixed native footprint with an already acquired Wolf reading, opposite the
 * hunter's travel. This chain fixture seeds an observation snapshot rather than
 * testing the syringe interaction. Its owner is inactive and elsewhere: no
 * live enemy position supplies the destination. */
function opposedHoundFootprint(f, facing) {
  f.enemy.active = false;
  f.enemy.x = f.state.player.x + facing * 700;
  const floor = f.state.world.floorY;
  const track = m.createTrackMark({ id: "opposed-chain-footprint", sourceId: f.enemy.id,
    position: { x: f.state.houndFieldV147.x - facing * 400, y: floor }, facing: -facing,
    velocityX: -facing * 120, elapsedSeconds: f.state.elapsed,
    surface: { id: "chain-fixture-mud", x: 0, y: floor, width: f.state.world.width, height: 20,
      material: "mud", footprintPersistenceSeconds: 30, scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } });
  f.state.tracks = [{ ...track, ownerId: f.enemy.id }];
  const now = f.state.elapsed, traceId = `track:${track.id}`, signature = `owner:${track.sourceId}`;
  f.state.fieldGadgetsV1 = { ...m.createFieldGadgetsV1(f.state.insertion.runId, f.state.world.missionId), elapsed: now,
    sample: { traceId, signature, sampledAt: now, expiresAt: now + m.FIELD_GADGET_SAMPLE_SECONDS_V1 },
    observations: [{ traceId, sourceId: track.sourceId, signature, x: track.x, y: track.y,
      createdAt: track.createdAtSeconds, observedAt: now, expiresAt: now + m.FIELD_GADGET_OBSERVATION_SECONDS_V1 }] };
  return track;
}

test("native leash stays bound to the real rig hand during prolonged walking in both directions", () => {
  for (const facing of [-1, 1]) {
    const f = nativeHoundFixture(facing), startX = f.state.player.x;
    f.enemy.active = false;
    f.input.keyboardHeld.add(facing === 1 ? "right" : "left");
    let maximumStretch = 0;
    for (let frame = 0; frame < 360; frame++) {
      m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
      const leash = f.state.houndFieldV147.leashV1;
      assert.equal(leash?.attached, true, `direction ${facing}, frame ${frame}: no obstacle should force release`);
      const actual = m.nativeHoundLeashEnvironmentV1(f.state, f.save.appearance).hand;
      const anchorError = Math.hypot(actual.x - leash.hand.x, actual.y - leash.hand.y);
      assert.ok(anchorError < 0.1, `direction ${facing}, frame ${frame}: chain drift from actual hand ${anchorError}`);
      const stretch = Math.hypot(leash.hand.x - leash.collar.x, leash.hand.y - leash.collar.y) - leash.length;
      maximumStretch = Math.max(maximumStretch, stretch);
      assert.ok(stretch <= 2, `direction ${facing}, frame ${frame}: taut chain exceeded length by ${stretch}`);
    }
    assert.ok(Math.abs(f.state.player.x - startX) > 200, "the fixture actually walks instead of asserting an idle chain");
    assert.ok(maximumStretch <= 2);
  }
});

test("native leash pause cancels a queued release and checkpoint retains the same dog and physical nodes", () => {
  const f = nativeHoundFixture();
  const before = plain(f.state.houndFieldV147), checkpoint = m.captureCheckpoint(f.state, "resume");
  f.input.houndLeashCommandV1 = false; f.state.paused = true;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 5, () => {});
  assert.deepEqual(plain(f.state.houndFieldV147), before); assert.equal(f.input.houndLeashCommandV1, null);
  const decoded = m.decodeSupportCheckpointJson(JSON.stringify(m.serializeActiveHuntCheckpoint(checkpoint, 0)));
  assert.ok(decoded, "real schema/checksum validation accepts the attached physical chain");
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(restored.houndFieldV147.houndId, before.houndId);
  assert.deepEqual(plain(restored.houndFieldV147.leashV1), before.leashV1);
  assert.equal(restored.houndFieldV147.ordersCompleted, before.ordersCompleted);
  restored.houndFieldV147.leashV1.nodes[1].x += 7;
  assert.equal(decoded.checkpoint.houndFieldV147.leashV1.nodes[1].x, before.leashV1.nodes[1].x);
});

test("opposed native tracking and player walking actually tension the chain without gaining length from rig pose changes", () => {
  for (const facing of [-1, 1]) {
    const f = nativeHoundFixture(facing);
    const footprint = opposedHoundFootprint(f, facing);
    m.updateHoundV147(f.state, f.mission, f.input, 1 / 60, "track", null, f.save.appearance);
    assert.equal(f.state.houndTrackingV4.target?.traceId, `track:${footprint.id}`);
    assert.equal(f.state.houndTrackingV4.target?.x, footprint.x);
    assert.equal(f.state.houndTrackingV4.target?.origin, "wolf");
    assert.notEqual(f.state.houndTrackingV4.target?.x, f.enemy.x);
    const completed = f.state.houndFieldV147.ordersCompleted;
    f.input.keyboardHeld.add(facing === 1 ? "right" : "left");
    let tautFrames = 0;
    for (let frame = 0; frame < 300; frame++) {
      m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
      const leash = f.state.houndFieldV147.leashV1;
      assert.equal(leash?.attached, true);
      const actual = m.nativeHoundLeashEnvironmentV1(f.state, f.save.appearance).hand;
      assert.ok(Math.hypot(actual.x - leash.hand.x, actual.y - leash.hand.y) < 0.1);
      const endpointDistance = Math.hypot(actual.x - leash.collar.x, actual.y - leash.collar.y);
      if (endpointDistance >= leash.length - 4) tautFrames++;
      assert.ok(endpointDistance <= leash.length + 2,
        `direction ${facing}, frame ${frame}: real hand/collar distance ${endpointDistance} exceeds ${leash.length}`);
    }
    assert.ok(tautFrames > 60, `direction ${facing}: ${tautFrames} taut frames; fixture must exercise the constraint`);
    assert.equal(f.state.houndFieldV147.ordersCompleted, completed, "a blocked tracking order does not grant training credit");
  }
});

test("both film hounds keep their actual neck socket attached through mirrored turns and taut native walking", () => {
  for (const catalogueId of ["tracker-hound-2010", "user-preddog-2018"]) {
    for (const facing of [-1, 1]) {
      const f = nativeHoundFixture(facing, catalogueId);
      const verify = label => {
        const field = f.state.houndFieldV147, leash = field.leashV1;
        const actual = m.nativeHoundLeashEnvironmentV1(f.state, f.save.appearance);
        // Expected neck comes from the independently tested bitmap renderer's
        // pose/metadata contract, not HuntCanvas's native environment adapter.
        const phase = m.huntHoundPoseV4({ motion: f.state.houndMotionV4, dead: field.dead,
          biteCooldown: field.biteCooldown, trackingPhase: f.state.houndTrackingV4?.phase });
        const offset = m.huntHoundCollarMetadataOffsetV4(catalogueId, {
          phase, facing: f.state.houndFacingV147, gaitDistance: f.state.houndMotionV4?.distance });
        assert.ok(offset, `${catalogueId}: the selected bitmap has a neck registration`);
        const neck = { x: field.x + offset.x, y: field.y + offset.y };
        assert.deepEqual(plain(actual.collarOffset), plain(offset));
        assert.equal(leash?.attached, true, `${catalogueId} ${facing}, ${label}: a clear ground turn preserves the leash`);
        assert.ok(Math.hypot(actual.hand.x - leash.hand.x, actual.hand.y - leash.hand.y) < 0.1,
          `${catalogueId} ${facing}, ${label}: hand drift`);
        assert.ok(Math.hypot(neck.x - leash.collar.x, neck.y - leash.collar.y) < 0.1,
          `${catalogueId} ${facing}, ${label}: collar drift from the mirrored neck`);
        assert.ok(Math.hypot(actual.hand.x - neck.x, actual.hand.y - neck.y) <= leash.length + 2,
          `${catalogueId} ${facing}, ${label}: the real neck exceeds the chain length`);
        return Math.hypot(actual.hand.x - neck.x, actual.hand.y - neck.y);
      };
      // Isolate a body turn with no hunter pose or simulation-time change. A
      // finalizer checking only the hand would leave this collar on the old side.
      const initialHand = plain(m.nativeHoundLeashEnvironmentV1(f.state, f.save.appearance).hand);
      const initialFieldX = f.state.houndFieldV147.x, initialTime = f.state.elapsed;
      const initialCarry = f.state.houndFieldV147.leashV1.carrySeconds;
      f.state.houndFacingV147 *= -1;
      f.state.houndFieldV147 = m.finalizeHoundLeashNativeV1(f.state, f.state.houndFieldV147, f.save.appearance);
      verify("stationary neck flip");
      assert.deepEqual(plain(m.nativeHoundLeashEnvironmentV1(f.state, f.save.appearance).hand), initialHand);
      assert.equal(f.state.houndFieldV147.x, initialFieldX);
      assert.equal(f.state.elapsed, initialTime);
      assert.equal(f.state.houndFieldV147.leashV1.carrySeconds, initialCarry);

      const footprint = opposedHoundFootprint(f, facing);
      m.updateHoundV147(f.state, f.mission, f.input, 1 / 60, "track", null, f.save.appearance);
      assert.equal(f.state.houndTrackingV4.target?.traceId, `track:${footprint.id}`);
      assert.equal(f.state.houndTrackingV4.target?.x, footprint.x);
      assert.equal(f.state.houndTrackingV4.target?.origin, "wolf");
      assert.notEqual(f.state.houndTrackingV4.target?.x, f.enemy.x);
      f.input.keyboardHeld.add(facing === 1 ? "right" : "left");
      let tautFrames = 0;
      for (let frame = 0; frame < 180; frame++) {
        m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
        if (verify(`frame ${frame}`) >= f.state.houndFieldV147.leashV1.length - 4) tautFrames++;
      }
      assert.ok(tautFrames > 60, `${catalogueId} ${facing}: only ${tautFrames} taut frames`);
      const beforeTurn = plain(f.state.houndFieldV147), elapsed = f.state.elapsed;
      for (let turn = 0; turn < 2; turn++) {
        f.state.houndFacingV147 *= -1;
        f.state.houndFieldV147 = m.finalizeHoundLeashNativeV1(f.state, f.state.houndFieldV147, f.save.appearance);
        verify(`taut neck flip ${turn}`);
      }
      assert.equal(f.state.houndFieldV147.x, beforeTurn.x, "turning the collar never teleports the dog");
      assert.equal(f.state.houndFieldV147.health, beforeTurn.health);
      assert.equal(f.state.houndFieldV147.ordersCompleted, beforeTurn.ordersCompleted);
      assert.equal(f.state.houndFieldV147.leashV1.carrySeconds, beforeTurn.leashV1.carrySeconds);
      assert.equal(f.state.elapsed, elapsed);
    }
  }
});

test("native length command is consumed once, uses actual anchors and survives the checkpoint", () => {
  const f = nativeHoundFixture(); f.enemy.active = false;
  const before = plain(f.state.houndFieldV147), player = { x: f.state.player.x, y: f.state.player.y };
  m.updateHoundV147(f.state, f.mission, f.input, 0, null, null, f.save.appearance, 360);
  assert.equal(f.state.houndFieldV147.leashV1.length, 360);
  assert.equal(f.state.houndFieldV147.x, before.x); assert.equal(f.state.houndFieldV147.y, before.y);
  assert.equal(f.state.player.x, player.x); assert.equal(f.state.player.y, player.y);
  assert.equal(f.state.houndFieldV147.ordersCompleted, before.ordersCompleted);
  const decoded = m.decodeSupportCheckpointJson(JSON.stringify(m.serializeActiveHuntCheckpoint(m.captureCheckpoint(f.state, "resume"), 0)));
  assert.ok(decoded);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(restored.houndFieldV147.leashV1.length, 360);
  f.input.houndLeashLengthCommandV1 = 220;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
  assert.equal(f.state.houndFieldV147.leashV1.length, 220);
  assert.equal(f.input.houndLeashLengthCommandV1, null);
  const current = plain(f.state.houndFieldV147);
  f.state.paused = true; f.input.houndLeashLengthCommandV1 = 100;
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 5, () => {});
  m.updateHoundV147(f.state, f.mission, f.input, 5, null, null, f.save.appearance, 100);
  assert.equal(f.input.houndLeashLengthCommandV1, null);
  assert.deepEqual(plain(f.state.houndFieldV147), current);
});

test("native extraction or abandonment confirmation keeps simulation paused despite Escape or Start", () => {
  for (const intent of ["extraction", "abandon"]) {
    const f = nativeFixture(FALCONER); deploy(f); scoutFrames(f, 2);
    f.state.supportLeaseV2 = { ownerCreatedAt: f.save.createdAt, serial: 1,
      runId: "support-exit-regression", missionId: f.mission.id, kind: FALCONER, animalId: null };
    assert.equal(m.requestHuntSupportExitV2(f.state, intent), false);
    const time = f.state.elapsed, before = plain(activeScout(f)), energy = f.state.player.energy;
    for (let attempt = 0; attempt < 3; attempt++) {
      f.input.pressed.add("pause");
      f.input.scoutCommandV1 = { kind: FALCONER, command: { type: "recall" } };
      f.input.houndLeashLengthCommandV1 = 100;
      m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1, () => {});
      assert.equal(f.state.paused, true);
      assert.equal(f.state.supportExitPromptV2.intent, intent);
      assert.equal(f.state.elapsed, time);
      assert.equal(f.state.player.energy, energy);
      assert.deepEqual(plain(activeScout(f)), before);
      assert.equal(f.input.houndLeashLengthCommandV1, null);
      assert.equal(f.input.pressed.size, 0);
    }
    // The modal also reasserts its pause if an unrelated caller changed the bit.
    f.state.paused = false;
    m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1, () => {});
    assert.equal(f.state.paused, true); assert.equal(f.state.elapsed, time);
    assert.equal(m.confirmHuntSupportExitV2(f.state, false), null);
    assert.equal(f.state.supportExitPromptV2, null);
    assert.equal(f.state.supportExitConfirmedV2, null);
    assert.equal(f.state.paused, false);
    m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 1 / 60, () => {});
    assert.ok(f.state.elapsed > time);
  }
});
