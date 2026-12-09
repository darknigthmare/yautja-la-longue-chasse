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
  export {makeGameState, activateGearSlot, updateHuntTraps, stepGame, damageEnemy,
    captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint, snapshot};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {tickArsenalRuntime} from './systems/arsenal';
  export {MIMICRY_CLIPS_V275} from './systems/mimicryTrapsV275';
  export {enemyTrophyGameplayForEnemyId} from './enemyTrophyGameplayV18';
  export function decodeMimicryCheckpointJson(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));

/** These tests exercise the production slot debit, physical placement, simulation
 * dispatch and archive codec. Only unrelated encounter movement is quietened. */
function fixture(gearIds = ["audio-decoy", "snare"]) {
  const save = m.defaultSave("2026-12-09T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.gearIds = gearIds;
  save.inventory.unlockedGearIds = [...new Set([...save.inventory.unlockedGearIds, ...gearIds])];
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false; state.elapsed = 10; state.huntRites.elapsed = 10;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, grounded: true, climbing: false,
    facing: 1, aiming: true, velocityX: 0, velocityY: 0, weaponCooldown: 0, invulnerability: 0 });
  state.player.aimPoint = { x: 1330, y: state.world.floorY - 18 };
  const enemy = state.enemies.find(candidate => m.enemyTrophyGameplayForEnemyId(candidate.archetype)) ?? state.enemies[0];
  assert.ok(enemy, "actual mission factory supplies an enemy");
  Object.assign(enemy, { active: true, alive: true, health: 500, maxHealth: 500, scanned: false,
    x: 2600, y: state.world.floorY - enemy.height, velocityX: 0, velocityY: 0,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  state.mimicryAvailableClipIdsV275 = m.MIMICRY_CLIPS_V275.map(clip => clip.id);
  state.soundEvents.length = 0;
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  return { save, mission, state, enemy, input };
}
function tick(f, delta) {
  f.state.elapsed += delta; f.state.huntRites.elapsed = f.state.elapsed;
  f.state.arsenal = m.tickArsenalRuntime(f.state.arsenal, delta);
  m.updateHuntTraps(f.state, delta);
}
function program(f, gear, changes) {
  f.state.mimicryProgramV275[gear] = { ...f.state.mimicryProgramV275[gear], ...changes };
}
function decode(checkpoint) {
  const encoded = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(encoded, "archive encoder accepts bounded input and recomputes its checksum");
  return m.decodeMimicryCheckpointJson(JSON.stringify(encoded));
}
function wall(f, x, id = "native-device-wall") {
  const obstacle = { id, x, y: 0, width: 8, height: f.state.world.floorY, collision: "solid" };
  f.state.world.platforms.push(obstacle);
  return obstacle;
}
function killNearby(f) {
  f.enemy.x = f.state.player.x + f.state.player.width / 2 + 55 - f.enemy.width / 2;
  m.damageEnemy(f.state, f.mission, f.enemy, f.enemy.health, "melee");
  const corpse = f.state.huntRites.corpses.find(candidate => candidate.id === f.enemy.id);
  assert.ok(corpse, "native lethal contact registered a real body");
  assert.equal(corpse.protectedPrey, false);
  return corpse;
}

test("real audio and snare slots debit once and freeze independent recordings for the deployed devices", () => {
  const f = fixture(), before = f.state.arsenal.slots.map(slot => slot.charges);
  program(f, "audio-decoy", { clipId: "congo-releve", trigger: "repeat", placement: "throw" });
  program(f, "snare", { clipId: "yautja-roar", trigger: "proximity", placement: "ground" });
  m.activateGearSlot(f.state, 0); m.activateGearSlot(f.state, 1);
  assert.deepEqual(plain(f.state.arsenal.slots.map(slot => slot.charges)), [before[0] - 1, before[1] - 1]);
  assert.equal(f.state.traps.length, 2);
  assert.equal(new Set(f.state.traps.map(trap => trap.id)).size, 2);
  assert.equal(f.state.traps[0].mimicryV275.phase, "flying");
  assert.equal(f.state.traps[1].mimicryV275.phase, "arming");
  assert.equal(f.state.arsenal.activeEffects.length, 0, "physical devices replace immediate legacy circles");
  assert.equal(f.state.projectiles.length, 0);
  assert.equal(f.state.noiseEvents.length, 0);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0);
  assert.ok(f.state.soundEvents.every(sound => sound === "weapon-switch"), "no vocalization is played on the hunter");
  program(f, "audio-decoy", { clipId: "congo-guetteur", trigger: "armed", placement: "corpse" });
  program(f, "snare", { clipId: "yautja-click", trigger: "repeat", placement: "throw" });
  assert.deepEqual(plain(f.state.traps.map(trap => trap.mimicryV275.configuration)), [
    { clipId: "congo-releve", trigger: "repeat" }, { clipId: "yautja-roar", trigger: "proximity" },
  ]);
  m.activateGearSlot(f.state, 1);
  assert.equal(f.state.traps.length, 2, "native slot cooldown prevents a second debit");
  assert.equal(f.state.arsenal.slots[1].charges, before[1] - 1);
});

test("a proximity lure remains silent through arming, then emits from its own position", () => {
  const f = fixture(); program(f, "audio-decoy", { placement: "ground" });
  m.activateGearSlot(f.state, 0);
  const placed = f.state.traps[0];
  f.enemy.x = placed.x - f.enemy.width / 2;
  tick(f, .2);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0); assert.equal(f.state.noiseEvents.length, 0);
  assert.equal(f.enemy.restrainedUntil, 0);
  tick(f, .4);
  const audio = f.state.mimicryAudioEventsV275[0], noise = f.state.noiseEvents[0];
  assert.ok(audio); assert.ok(noise);
  assert.equal(audio.deviceId, placed.id); assert.equal(noise.decoyDeviceId, placed.id);
  assert.equal(audio.x, placed.x); assert.equal(audio.y, placed.y);
  assert.equal(noise.x, placed.x); assert.equal(noise.y, placed.y);
  assert.notEqual(noise.x, f.state.player.x + f.state.player.width / 2);
  assert.equal(noise.radius, 460);
  assert.equal(f.enemy.restrainedUntil, 0, "the audio-only device never restrains the prey");
  m.updateHuntTraps(f.state, .1);
  assert.equal(f.state.mimicryAudioEventsV275.length, 1, "same simulation timestamp cannot replay the event");
});

test("the native snare restrains once after arming and its selected sound is not redirected to the player", () => {
  const f = fixture(); program(f, "snare", { placement: "ground", clipId: "yautja-roar" });
  m.activateGearSlot(f.state, 1);
  const trap = f.state.traps[0], health = f.enemy.health;
  f.enemy.x = trap.x - f.enemy.width / 2; f.enemy.velocityX = 45;
  tick(f, .2); assert.equal(f.enemy.restrainedUntil, 0);
  tick(f, .4);
  const until = f.enemy.restrainedUntil;
  assert.ok(until > f.state.elapsed); assert.equal(f.enemy.velocityX, 0); assert.equal(f.enemy.health, health);
  assert.equal(f.state.mimicryAudioEventsV275[0].clipId, "yautja-roar");
  assert.equal(f.state.mimicryAudioEventsV275[0].deviceId, trap.id);
  tick(f, .2);
  assert.equal(f.enemy.restrainedUntil, until); assert.equal(f.state.mimicryAudioEventsV275.length, 1);
});

test("unsupported ground and unreachable bodies refuse placement without debiting a native charge", () => {
  const scenarios = [
    ["airborne", f => { program(f, "audio-decoy", { placement: "ground" }); f.state.player.grounded = false; }],
    ["ground gap", f => { program(f, "audio-decoy", { placement: "ground" });
      f.state.world.pits = [{ id: "device-gap", x: f.state.player.x + f.state.player.width / 2 + 10, width: 50 }]; }],
    ["ground beyond wall", f => { program(f, "audio-decoy", { placement: "ground" }); wall(f, f.state.player.x + f.state.player.width / 2 + 12); }],
    ["no body", f => { program(f, "audio-decoy", { placement: "corpse" }); }],
    ["body beyond wall", f => { const corpse = killNearby(f); program(f, "audio-decoy", { placement: "corpse" });
      wall(f, (corpse.x + f.state.player.x + f.state.player.width / 2) / 2); }],
    ["protected body", f => { killNearby(f).protectedPrey = true; program(f, "audio-decoy", { placement: "corpse" }); }],
  ];
  for (const [label, prepare] of scenarios) {
    const f = fixture(); prepare(f);
    const charge = f.state.arsenal.slots[0].charges, sequence = f.state.arsenal.sequence;
    m.activateGearSlot(f.state, 0);
    assert.equal(f.state.arsenal.slots[0].charges, charge, label);
    assert.equal(f.state.arsenal.sequence, sequence, label);
    assert.equal(f.state.traps.length, 0, label);
    assert.equal(f.state.mimicryAudioEventsV275.length, 0, label);
  }
});

test("a real corpse carries the attached lure, rejects a second anchor and loses the device when erased", () => {
  const f = fixture(), corpse = killNearby(f); program(f, "audio-decoy", { placement: "corpse" });
  const charge = f.state.arsenal.slots[0].charges;
  m.activateGearSlot(f.state, 0);
  assert.equal(f.state.traps.length, 1); assert.equal(f.state.traps[0].mimicryV275.anchor.corpseId, corpse.id);
  tick(f, .8);
  corpse.x += 90; corpse.y -= 4; tick(f, .1);
  assert.equal(f.state.traps[0].x, corpse.x); assert.equal(f.state.traps[0].y, corpse.y - 12);
  f.state.player.x += 90; tick(f, 4); m.activateGearSlot(f.state, 0);
  assert.equal(f.state.arsenal.slots[0].charges, charge - 1, "already anchored corpse cannot spend another device");
  corpse.erased = true; tick(f, .1);
  assert.equal(f.state.traps.length, 0); assert.equal(f.state.mimicryAudioEventsV275.length, 0);
});

test("native arced flight stops at a solid wall and cannot activate against a prey behind it", () => {
  const f = fixture(), barrier = wall(f, 1160);
  m.activateGearSlot(f.state, 0);
  f.enemy.x = 1190;
  tick(f, .8);
  const device = f.state.traps[0];
  assert.ok(device.x < barrier.x, "swept collision stops before a thin wall");
  assert.equal(device.mimicryV275.phase, "arming");
  assert.equal(f.state.noiseEvents.length, 0); assert.equal(f.state.mimicryAudioEventsV275.length, 0);
  tick(f, .6);
  assert.equal(f.state.traps[0].mimicryV275.phase, "arming", "post-impact descent does not spend the arming interval");
  assert.equal(f.state.traps[0].y, f.state.world.floorY - 5, "device falls onto a real support after wall contact");
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "falling device remains silent");
  tick(f, .6);
  assert.ok(f.state.traps[0].x < barrier.x);
  assert.equal(f.state.traps[0].mimicryV275.phase, "armed");
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "wall blocks proximity line of sight");
  f.enemy.x = device.x - f.enemy.width / 2;
  f.enemy.y = f.state.traps[0].y - f.enemy.height / 2;
  tick(f, .1);
  assert.equal(f.state.mimicryAudioEventsV275.length, 1);
  assert.ok(f.state.mimicryAudioEventsV275[0].x < barrier.x);
});

test("the native thrown detector samples moving living prey with line of sight and only temporarily reveals it", () => {
  const f = fixture(["motion-sensor", "audio-decoy"]), charge = f.state.arsenal.slots[0].charges;
  f.enemy.x = 1460;
  m.activateGearSlot(f.state, 0);
  assert.equal(f.state.arsenal.slots[0].charges, charge - 1);
  assert.equal(f.state.motionSensorsV275[0].phase, "flying");
  assert.equal(f.enemy.scanned, false);
  tick(f, .3);
  assert.equal(Object.keys(f.state.motionRevealsV275).length, 0, "no scan before landing and arming");
  tick(f, 1);
  assert.ok(f.state.motionSensorsV275[0].x > f.state.player.x + 200, "the detector reaches the aimed site");
  assert.equal(Object.keys(f.state.motionRevealsV275).length, 0, "stationary target stays unmarked");
  f.enemy.velocityX = 35; tick(f, 1.01);
  const mark = f.state.motionRevealsV275[f.enemy.id];
  assert.ok(mark.until > f.state.elapsed);
  assert.equal(mark.x, f.enemy.x + f.enemy.width / 2);
  const sampledX = mark.x; f.enemy.x += 55;
  assert.equal(f.state.motionRevealsV275[f.enemy.id].x, sampledX, "observation does not follow a hidden moving target");
  assert.equal(f.enemy.scanned, false, "temporary observation does not grant permanent scan credit");
  wall(f, 1410);
  tick(f, 2.1);
  assert.equal(f.state.motionRevealsV275[f.enemy.id], undefined, "observation expires behind a wall");
  f.state.world.platforms = []; f.enemy.alive = false; tick(f, 1.01);
  assert.equal(f.state.motionRevealsV275[f.enemy.id], undefined, "a moving dead body is not detected");
  assert.equal(f.state.mimicryAudioEventsV275.length, 0); assert.equal(f.state.noiseEvents.length, 0);
  assert.ok(f.state.soundEvents.every(sound => sound === "weapon-switch"), "detector does not play scan or voice on the hunter");
  tick(f, 20); assert.equal(f.state.motionSensorsV275.length, 0);
});

test("pause freezes native devices and resume restores their ledgers without persisting or replaying the audio queue", () => {
  const f = fixture(["audio-decoy", "motion-sensor"]);
  program(f, "audio-decoy", { placement: "ground", trigger: "repeat", clipId: "congo-releve" });
  m.activateGearSlot(f.state, 0); m.activateGearSlot(f.state, 1); tick(f, 1.5);
  assert.equal(f.state.mimicryAudioEventsV275.length, 1);
  const before = plain({ traps: f.state.traps, sensors: f.state.motionSensorsV275, arsenal: f.state.arsenal });
  const now = f.state.elapsed;
  f.state.paused = true;
  m.activateGearSlot(f.state, 0); m.updateHuntTraps(f.state, 30);
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, 30, () => {});
  assert.equal(f.state.elapsed, now);
  assert.deepEqual(plain({ traps: f.state.traps, sensors: f.state.motionSensorsV275, arsenal: f.state.arsenal }), before);
  assert.equal(f.state.mimicryAudioEventsV275.length, 1, "pause creates no additional event");
  const checkpoint = m.captureCheckpoint(f.state, "resume"), decoded = decode(checkpoint);
  assert.ok(decoded, "real schema/checksum validator accepts physical trap and detector state");
  assert.equal(checkpoint.mimicryAudioEventsV275, undefined, "transient audio queue is excluded from archive");
  f.state.traps[0].mimicryV275.configuration.clipId = "yautja-roar";
  f.state.motionSensorsV275[0].destination.x += 300;
  assert.equal(checkpoint.traps[0].mimicryV275.configuration.clipId, "congo-releve", "checkpoint owns its recording choice");
  assert.notEqual(checkpoint.motionSensorsV275[0].destination.x, f.state.motionSensorsV275[0].destination.x);
  f.state = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume"); f.state.paused = false;
  assert.equal(f.state.mimicryAudioEventsV275.length, 0);
  assert.equal(f.state.mimicryCaptionV275, null);
  assert.equal(f.state.traps[0].mimicryV275.pulseSerial, before.traps[0].mimicryV275.pulseSerial);
  assert.deepEqual(plain(f.state.arsenal.slots.map(slot => slot.charges)), before.arsenal.slots.map(slot => slot.charges));
  m.updateHuntTraps(f.state, .1);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "same simulation timestamp does not re-emit the saved pulse");
  tick(f, .1);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "unfinished recording is not replayed after reload");
});

test("native semantic archive validation rejects malformed device snapshots and accepts legacy archives", () => {
  const f = fixture(["audio-decoy", "motion-sensor"]);
  m.activateGearSlot(f.state, 0); m.activateGearSlot(f.state, 1);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  assert.ok(decode(checkpoint));
  const invalid = [
    value => { value.traps[0].mimicryV275.configuration.clipId = "https://untrusted.invalid/voice.mp3"; },
    value => { value.traps[0].mimicryV275.phase = "triggered"; },
    value => { value.traps[0].mimicryV275.armingRemainingSeconds = -1; },
    value => { value.traps[0].remainingSeconds = 301; },
    value => { value.motionSensorsV275[0].phase = "malformed"; },
    value => { value.motionSensorsV275[0].id = "__proto__"; },
    value => { value.motionSensorsV275[0].radiusPx = 99999; },
  ];
  for (const mutate of invalid) {
    const changed = { ...checkpoint, traps: plain(checkpoint.traps), motionSensorsV275: plain(checkpoint.motionSensorsV275) }; mutate(changed);
    assert.ok(decode(changed) === null, mutate.toString());
  }
  const legacy = { ...checkpoint, traps: [] };
  delete legacy.mimicryProgramV275; delete legacy.motionSensorsV275;
  const decoded = decode(legacy); assert.ok(decoded);
  const restored = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(restored.motionSensorsV275.length, 0);
  assert.equal(restored.mimicryProgramV275["audio-decoy"].clipId, "yautja-click");
});

test("native archives reject colliding device IDs and clocks later than their enclosing simulation", () => {
  const f = fixture(["audio-decoy", "motion-sensor"]);
  m.activateGearSlot(f.state, 0); m.activateGearSlot(f.state, 1);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const invalid = [
    ["duplicate traps", value => { value.traps.push(plain(value.traps[0])); }],
    ["trap and detector share an ID", value => { value.motionSensorsV275[0].id = value.traps[0].id; }],
    ["future trap clock", value => { value.traps[0].mimicryV275.lastSteppedAtSeconds = value.elapsed + 100; }],
    ["future detector clock", value => { value.motionSensorsV275[0].lastSteppedAtSeconds = value.elapsed + 100; }],
  ];
  for (const [label, mutate] of invalid) {
    const changed = { ...checkpoint, traps: plain(checkpoint.traps), motionSensorsV275: plain(checkpoint.motionSensorsV275) }; mutate(changed);
    assert.ok(decode(changed) === null, label);
  }
});


function elevatedDevices() {
  const f = fixture(["audio-decoy", "motion-sensor"]);
  const support = { id: "removed-device-support", x: 950, y: f.state.world.floorY - 180,
    width: 800, height: 20, collision: "solid" };
  f.state.world.platforms = [support];
  f.state.player.y = support.y - f.state.player.height;
  f.state.player.previousY = f.state.player.y;
  f.state.player.aimPoint = { x: 1200, y: support.y - 18 };
  program(f, "audio-decoy", { placement: "ground", trigger: "repeat", clipId: "congo-releve" });
  m.activateGearSlot(f.state, 0); m.activateGearSlot(f.state, 1); tick(f, 1.5);
  assert.equal(f.state.traps[0].mimicryV275.pulseSerial, 1);
  assert.equal(f.state.motionSensorsV275[0].pulseSerial, 1);
  f.state.world.platforms = [];
  return f;
}

test("losing a support preserves played lure and detector ledgers through falling, archive and restore", () => {
  const f = elevatedDevices(), beforeTrap = plain(f.state.traps[0]), beforeSensor = plain(f.state.motionSensorsV275[0]);
  tick(f, .1);
  const trap = f.state.traps[0], sensor = f.state.motionSensorsV275[0];
  assert.ok(trap.y > beforeTrap.y && sensor.y > beforeSensor.y);
  assert.equal(trap.mimicryV275.phase, "triggered"); assert.equal(trap.armed, true);
  assert.equal(sensor.phase, "active");
  assert.equal(trap.mimicryV275.pulseSerial, 1); assert.equal(sensor.pulseSerial, 1);
  assert.ok(trap.remainingSeconds < beforeTrap.remainingSeconds);
  assert.ok(trap.mimicryV275.playbackRemainingSeconds < beforeTrap.mimicryV275.playbackRemainingSeconds);
  assert.ok(sensor.remainingSeconds < beforeSensor.remainingSeconds);
  assert.ok(sensor.pulseInSeconds < beforeSensor.pulseInSeconds);
  assert.equal(f.state.mimicryAudioEventsV275.length, 1, "falling does not emit a second copy");
  const falling = plain({ trap, sensor });
  m.updateHuntTraps(f.state, .1);
  assert.deepEqual(plain({ trap: f.state.traps[0], sensor: f.state.motionSensorsV275[0] }), falling,
    "duplicate timestamp neither moves a falling device nor spends its timers");
  const decoded = decode(m.captureCheckpoint(f.state, "resume"));
  assert.ok(decoded, "a checkpoint during post-trigger descent remains valid");
  const world = f.state.world;
  f.state = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume"); f.state.paused = false;
  f.state.world = world; // The fixture's clear terrain is not an authored campaign mutation.
  assert.equal(f.state.mimicryAudioEventsV275.length, 0);
  tick(f, .1);
  assert.equal(f.state.traps[0].mimicryV275.pulseSerial, 1);
  assert.equal(f.state.motionSensorsV275[0].pulseSerial, 1);
  assert.equal(f.state.mimicryAudioEventsV275.length, 0, "restoring mid-fall never replays the consumed call");
  assert.ok(decode(m.captureCheckpoint(f.state, "resume")));
});

test("already armed devices expire while falling instead of extending their useful lifetime", () => {
  const f = elevatedDevices();
  f.state.traps[0].remainingSeconds = .05; f.state.motionSensorsV275[0].remainingSeconds = .05;
  tick(f, .1);
  assert.equal(f.state.traps.length, 0);
  assert.equal(f.state.motionSensorsV275.length, 0);
  assert.equal(f.state.mimicryAudioEventsV275.length, 1, "expiry adds no sound");
});
