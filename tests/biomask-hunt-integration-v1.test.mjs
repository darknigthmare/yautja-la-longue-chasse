import assert from "node:assert/strict";
import test from "node:test";
import { biomaskHuntRuntimeV1 as r, createBiomaskHuntFixtureV1 as fixture, biomaskHuntInputV1 }
  from "./helpers/biomask-hunt-runtime-v1.mjs";

const plain = value => JSON.parse(JSON.stringify(value));
function shoot(f, heightRatio, amount = 8) {
  const p = f.state.player;
  p.invulnerability = 0;
  f.state.projectiles = [{ id: `biomask-shot-${heightRatio}`, x: p.x - 60,
    y: p.y + p.height * heightRatio, velocityX: 3000, velocityY: 0, radius: 2,
    life: 1, damage: amount, hostile: true, coverGraceSeconds: 0, recovery: "none", maxTargetHits: 1 }];
  r.updateProjectiles(f.state, f.mission, .05);
}
function decode(checkpoint) {
  const encoded = r.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(encoded, "native checkpoint serializes");
  const decoded = r.decodeStoredCheckpoint(JSON.stringify(encoded));
  assert.ok(decoded, "serialized checkpoint validates through the native decoder");
  return decoded.checkpoint;
}

test("HuntCanvas disconnects electronics before the physical mask leaves the face", () => {
  const f = fixture(), p = f.state.player;
  r.setSessionVisionMode(f.state, "electro");
  assert.equal(f.command("remove"), true);
  f.advance(.4);
  assert.equal(p.maskOn, true);
  assert.equal(r.huntBiomaskVisionV1(f.state), "electro");
  f.state.plasmaLock = { targetId: "previous-lock" }; f.state.scanPulse = .4;
  f.advance(.1);
  assert.equal(p.maskOn, false, "electronic access closes at disconnect");
  assert.equal(r.hunterBiomaskWornV1(p), true, "the physical shell is still on the face until detach");
  assert.equal(p.biomaskV1.location, "worn");
  assert.equal(f.state.plasmaLock, null); assert.equal(f.state.scanPulse, 0);
  assert.equal(r.huntBiomaskVisionV1(f.state), "native-red");
  assert.equal(r.getSessionVisionMode(f.state), "electro");
  f.advance(1.5);
  assert.equal(p.biomaskV1.location, "stowed"); assert.equal(p.biomaskV1.operation, null);
  assert.equal(f.command("equip"), true);
  f.advance(1.15);
  assert.equal(r.hunterBiomaskWornV1(p), true);
  assert.equal(p.maskOn, false, "seated and connected is still waiting for boot");
  f.advance(.3);
  assert.equal(p.maskOn, true);
  assert.equal(r.huntBiomaskVisionV1(f.state), "electro", "restores the selected mode, never forces thermal");
});

test("native input queues the physical gesture and pause cannot advance it", () => {
  const f = fixture();
  f.input.pressed.add("mask");
  r.updatePlayer(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance,
    "hunter", f.input, 1 / 60, () => {});
  assert.equal(f.state.player.biomaskV1.operation.kind, "remove");
  assert.equal(f.state.player.maskOn, true);
  f.advance(.2);
  const before = plain(f.state.player.biomaskV1);
  f.state.paused = true;
  r.updateHunterBiomaskV1(f.state, f.input, 5);
  assert.deepEqual(plain(f.state.player.biomaskV1), before);
});

test("dropping and retrieving transfers one damaged item without changing the inventory", () => {
  const f = fixture(), p = f.state.player;
  f.hit(8, .15);
  const condition = p.biomaskV1.condition, id = p.biomaskV1.maskId;
  const inventory = JSON.stringify(f.save.inventory);
  assert.ok(condition < 100 && condition > 0);
  assert.equal(f.command("drop"), true); f.advance(2);
  assert.equal(p.biomaskV1.location, "ground"); assert.ok(p.biomaskV1.ground);
  assert.equal(f.command("equip"), false, "a ground item is not in the hunter's hands");
  assert.equal(f.command("recover"), true); f.advance(1);
  assert.equal(p.biomaskV1.location, "stowed"); assert.equal(p.biomaskV1.ground, null);
  assert.equal(p.maskOn, false);
  assert.equal(p.biomaskV1.maskId, id); assert.equal(p.biomaskV1.condition, condition);
  assert.equal(f.command("recover"), false, "the same ground item cannot be recovered twice");
  assert.equal(f.command("equip"), true); f.advance(2);
  assert.equal(p.maskOn, true); assert.equal(p.biomaskV1.condition, condition);
  assert.equal(JSON.stringify(f.save.inventory), inventory);
});

test("interaction consumes an accepted mask pickup but leaves refused pickups available to the native extraction", () => {
  for (const reason of ["accepted", "too-far", "obstructed"]) {
    const f = fixture(), { state } = f, p = state.player;
    p.x = state.world.extraction.x - p.width / 2;
    p.y = state.world.extraction.y - p.height;
    assert.equal(f.command("drop"), true); f.advance(2);
    const ground = plain(p.biomaskV1.ground);
    assert.equal(p.biomaskV1.location, "ground");
    if (reason === "too-far") p.x -= 24; // 50px: inside the interaction cue, outside the physical hand reach.
    if (reason === "obstructed") state.world.covers = [{ id: "mask-pickup-barrier", x: p.x + p.width / 2 + 10,
      y: state.world.floorY - 40, width: 8, height: 40, protection: 1, solid: true, destructible: false }];
    state.phase = "extraction";
    state.dropShip = r.stepDropShip(r.createDropShipArrival(), {
      deltaSeconds: r.DROP_SHIP_TIMING.approachSeconds, playerAtBeacon: false, requestBoarding: false,
    }).state;
    assert.equal(state.dropShip.phase, "hover");
    r.interact(state, f.mission);
    if (reason === "accepted") {
      assert.equal(p.biomaskV1.operation?.kind, "recover");
      assert.equal(state.dropShip.phase, "hover", "one interaction cannot start pickup and boarding together");
    } else {
      assert.equal(p.biomaskV1.operation, null, reason);
      assert.deepEqual(plain(p.biomaskV1.ground), ground, "refusal never moves or duplicates the item");
      assert.equal(state.dropShip.phase, "boarding", reason + " must still reach the extraction action");
    }
  }
});

test("a ground mask outside hand reach cannot swallow a valid native Enforcer exit", () => {
  const { save } = fixture(), hunt = r.createEnforcerPursuitHuntV5();
  const state = r.makeGameState(hunt.mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 1, undefined, undefined, undefined, undefined, hunt.level);
  r.configureEnforcerPursuitV5(state, { runId: "biomask-exit-run", contextKey: "biomask-exit-context",
    maxProtection: hunt.mission.boss.maxHealth * r.DIFFICULTY_BY_ID.hunter.enemyHealthMultiplier }, "hunter");
  const finishes = [];
  r.enforcerPursuitRuntimeV5.set(state, { checkpoint: () => true, pending: null, finished: false,
    finish(result, persistence) { finishes.push({ result, persistence }); return true; } });
  const p = state.player;
  p.x = state.world.extraction.x + 24 - p.width / 2;
  p.y = state.world.extraction.y - p.height;
  state.paused = false;
  assert.equal(r.commandHunterBiomaskV1(state, { type: "drop" }), true);
  state.elapsed += 2;
  r.updateHunterBiomaskV1(state, biomaskHuntInputV1(), 2);
  const ground = plain(p.biomaskV1.ground);
  p.x -= 24;
  state.enforcerPursuitV5.contactLostSeconds = 2;
  r.interact(state, hunt.mission);
  assert.equal(state.enforcerPursuitV5.outcome, "escaped");
  assert.equal(finishes.length, 1);
  assert.equal(finishes[0].result.extracted, true);
  assert.equal(state.paused, true);
  assert.equal(p.biomaskV1.operation, null);
  assert.deepEqual(plain(p.biomaskV1.ground), ground);
  assert.ok(r.deserializeActiveHuntCheckpoint(finishes[0].persistence.snapshot, hunt.level),
    "the actual exit callback receives a complete, admissible native checkpoint");
});

test("pause and mortality locks reject mask commands, interactions and incoming damage", () => {
  for (const lock of ["paused", "dead", "zero-health", "companion-death"]) {
    const f = fixture(), { state } = f, p = state.player;
    if (lock === "paused") state.paused = true;
    if (lock === "dead") state.phase = "dead";
    if (lock === "zero-health") p.health = 0;
    if (lock === "companion-death") state.companionDeathBlockedV4 = true;
    const mask = plain(p.biomaskV1), health = p.health, sounds = state.soundEvents.length;
    assert.equal(f.command("remove"), false, lock);
    r.interact(state, f.mission);
    f.hit(12, .15);
    assert.deepEqual(plain(p.biomaskV1), mask, lock);
    assert.equal(p.health, health, lock);
    assert.equal(state.soundEvents.length, sounds, lock);
  }
});

test("hostile projectile collision distinguishes the mask from the torso and ignores blocked shots", () => {
  const f = fixture(), p = f.state.player;
  const health = p.health;
  shoot(f, .7);
  assert.ok(p.health < health, "the torso shot actually lands");
  assert.equal(p.biomaskV1.condition, 100);
  shoot(f, .15);
  assert.equal(p.biomaskV1.condition, 80);
  assert.equal(f.state.projectiles.length, 0);
  f.state.world.covers = [{ id: "mask-cover", x: p.x - 30, y: p.y - 20,
    width: 10, height: p.height + 40, protection: 1, destructible: false }];
  const protectedHealth = p.health;
  shoot(f, .15);
  assert.equal(p.health, protectedHealth); assert.equal(p.biomaskV1.condition, 80);
});

test("a head shot during disconnected-but-still-worn animation damages the physical shell", () => {
  const f = fixture(), p = f.state.player;
  assert.equal(f.command("remove"), true); f.advance(.6);
  assert.equal(p.maskOn, false); assert.equal(r.hunterBiomaskWornV1(p), true);
  shoot(f, .15);
  assert.equal(p.biomaskV1.condition, 80, "damage is evaluated before an interruption settles the gesture");
  assert.equal(p.maskOn, false);
  assert.equal(p.biomaskV1.operation, null);
});

test("critical mask failure forces removal and recovering the debris never repairs it", () => {
  const f = fixture(), p = f.state.player;
  f.hit(24, .15); f.hit(24, .15);
  assert.equal(p.biomaskV1.condition, 0);
  assert.equal(p.maskOn, false);
  assert.equal(p.biomaskV1.operation?.forced, true);
  f.advance(2);
  assert.equal(p.biomaskV1.location, "ground");
  assert.equal(f.command("recover"), true); f.advance(1);
  assert.equal(p.biomaskV1.location, "stowed"); assert.equal(p.biomaskV1.condition, 0);
  assert.equal(f.command("equip"), false); assert.equal(p.maskOn, false);
});

test("checkpoint capture and clone detach the item and native resume retains damage and ground location", () => {
  const f = fixture();
  f.hit(8, .15); f.command("drop"); f.advance(2);
  const snapshot = r.captureCheckpoint(f.state, "resume");
  const saved = plain(snapshot.player.biomaskV1);
  const clone = r.clonePlayerState(f.state.player);
  f.state.player.biomaskV1.ground.x += 10;
  f.state.player.biomaskV1.condition = 1;
  assert.deepEqual(plain(snapshot.player.biomaskV1), saved);
  assert.deepEqual(plain(clone.biomaskV1), saved);
  const next = fixture();
  const restored = r.restoreCheckpoint(next.state, decode(snapshot), "resume");
  assert.equal(restored.paused, true);
  assert.deepEqual(plain(restored.player.biomaskV1), saved);
  assert.equal(restored.player.maskOn, false);
});

test("retrying an older checkpoint cannot repair or duplicate the current broken ground mask", () => {
  const f = fixture();
  const earlier = r.captureCheckpoint(f.state, "resume");
  f.hit(24, .15); f.hit(24, .15); f.advance(2);
  const destroyed = plain(f.state.player.biomaskV1);
  const restored = r.restoreCheckpoint(f.state, earlier, "retry");
  assert.equal(restored.player.biomaskV1.condition, 0);
  assert.equal(restored.player.biomaskV1.location, "ground");
  assert.deepEqual(plain(restored.player.biomaskV1.ground), destroyed.ground);
  assert.equal(restored.player.maskOn, false);
});

test("normal and authored electronic scans are refused while the device is disconnected", () => {
  for (const scene of ["normal", "authored", "restricted-nonauthored"]) {
    const f = fixture(), p = f.state.player;
    f.command("remove"); f.advance(.6);
    if (scene === "restricted-nonauthored") f.state.customLevel = { restrictions: { equippedVision: false } };
    if (scene === "authored") f.state.customLevel = { authoredScene: { missionKey: "mask-scan-test", actors: [], props: [],
      objectives: [], extractionObjectiveId: "test-extract", extractionMode: "memory" } };
    const energy = p.energy, scans = f.state.scans, sounds = f.state.soundEvents.length;
    r.playerScan(f.state, f.mission);
    assert.equal(p.energy, energy); assert.equal(p.scanCooldown, 0);
    assert.equal(f.state.scans, scans); assert.equal(f.state.scanPulse, 0);
    assert.equal(f.state.soundEvents.length, sounds);
  }
});

test("authored memories that explicitly allow naked-eye observation retain their local action", () => {
  const f = fixture(), p = f.state.player;
  f.command("remove"); f.advance(2);
  f.state.customLevel = { restrictions: { equippedVision: false, observationOnly: true },
    authoredScene: { missionKey: "mask-observation-test", actors: [], props: [],
      extractionObjectiveId: "test-extract", extractionMode: "memory", objectives: [{ id: "test-observe",
        label: "Observer la trace", instruction: "Regarder la trace proche.", action: "scan", requires: [],
        targetActorIds: [], sites: [{ id: "test-trace", label: "Trace proche", x: p.x + p.width / 2,
          y: p.y + p.height, radius: 50 }] }] } };
  const energy = p.energy;
  r.playerScan(f.state, f.mission);
  assert.ok(f.state.authoredRuntimeV1.completedSiteIds.includes("test-trace"));
  assert.equal(p.energy, energy); assert.equal(f.state.scanPulse, 0);
  assert.equal(f.state.soundEvents.includes("scan"), false);
});

test("companion rendering cannot inherit the player's broken mask, removal pose or dropped object", () => {
  const f = fixture(), p = f.state.player;
  f.hit(24, .15); f.hit(24, .15);
  const member = { id: "mask-observer", x: p.x + 80, y: p.y, width: 48, height: 110,
    facing: -1, attackFlash: 0, health: 70, maxHealth: 100, status: "active" };
  const companion = r.companionPlayerState(p, member);
  assert.equal(companion.biomaskV1, undefined);
  assert.equal(companion.maskOn, true);
  assert.equal(p.biomaskV1.condition, 0); assert.equal(p.biomaskV1.operation.forced, true);
  assert.equal(companion.x, member.x);
});

test("offline non-plasma aiming loses automatic targets but keeps the player's pointer", () => {
  const f = fixture(), p = f.state.player;
  p.activeWeaponSlot = 0;
  f.input.keyboardHeld.add("aim");
  const enemy = { ...f.state.boss, boss: false, alive: true, active: true,
    x: p.x + 220, y: p.y - 90, width: 48, height: 100 };
  f.state.enemies = [enemy];
  const aim = () => r.updateAimState(f.state, f.input, f.save.loadout, .016, f.save.inventory, f.save.appearance);
  aim();
  assert.equal(p.aimPoint.x, enemy.x + enemy.width / 2, "connected optics acquire the visible target");
  assert.equal(p.aimPoint.y, enemy.y + enemy.height * .42);
  f.input.keyboardHeld.clear();
  f.command("remove"); f.advance(2);
  f.input.keyboardHeld.add("aim");
  aim();
  assert.equal(p.maskOn, false);
  assert.equal(p.aimAngle, 0, "without a pointer the unassisted aim follows the facing, not the nearby enemy");
  assert.notEqual(p.aimPoint.x, enemy.x + enemy.width / 2);
  const point = { x: p.x + 300, y: p.y + 35 };
  f.input.pointerScreen = { x: point.x - f.state.cameraX, y: point.y - (f.state.cameraY ?? 0) };
  aim();
  assert.deepEqual(plain(p.aimPoint), point, "the manual pointer remains authoritative while the mask is off");
});

test("marks on a dropped biomask use its fitted object matrix exactly once", () => {
  const f = fixture(), appearance = f.save.appearance;
  appearance.biomaskFitsV1 = r.setBiomaskFitV1(appearance.biomaskFitsV1,
    r.hunterMaskFitV1(appearance).key, { offsetX: 9, offsetY: -4, scaleX: 1.18, scaleY: .89, rotationDeg: 11 });
  appearance.marksV146 = { "bad-blood": { color: "#be4d40" } };
  const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, appearance);
  const attachment = r.hunterBiomaskAttachmentV1(appearance, frame);
  assert.notEqual(attachment.matrix.a, 1, "the fixture exercises a nonidentity fit");
  const matrix = r.biomaskGroundMatrixV1(frame, { x: 420, y: f.state.world.floorY }, attachment);
  const transforms = [], strokes = [];
  const context = { globalAlpha: 1, save() {}, restore() {},
    transform(...values) { transforms.push(values); }, stroke(path) { strokes.push(path.path); }, fill() {} };
  r.drawHuntBiomaskObjectV1(context, f.state, appearance, r.createEmptyHunterAssetBank(), frame, matrix);
  assert.equal(strokes.length, 1, "the real mask marking path is rendered");
  assert.deepEqual(transforms, [[matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]],
    "object marks receive the already fitted matrix with no second head-fit transform");
});
