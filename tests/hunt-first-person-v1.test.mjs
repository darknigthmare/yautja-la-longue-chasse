import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { canUseHuntFixedPostV1, drawHuntFirstPersonV1, huntFirstPersonAimV1, huntFirstPersonCameraV1,
  layoutHuntFirstPersonMarkersV1, projectHuntFirstPersonPlatformV1, huntFirstPersonPrimaryActionV1, huntFirstPersonUnavailableV1, huntFixedPostDisplacedV1, projectHuntFirstPersonRectV1, projectHuntFirstPersonSegmentV1, projectHuntFirstPersonV1 } from "../app/game/fps/huntFirstPersonV1.ts";

const player = { x: 200, y: 520, width: 42, height: 104, facing: 1 };
test("the native passage uses longitudinal depth and real height in both directions", () => {
  const c = huntFirstPersonCameraV1(player, 1280, 720);
  const front = { x: c.x + 400, y: c.eyeY - 80 }, behind = { ...front, x: c.x - 400 };
  assert.equal(projectHuntFirstPersonV1(c, front).depth, 400);
  assert.ok(projectHuntFirstPersonV1(c, front).y < c.horizon);
  assert.equal(projectHuntFirstPersonV1(c, behind), null);
  const reverse = huntFirstPersonCameraV1({ ...player, facing: -1 }, 1280, 720);
  assert.equal(projectHuntFirstPersonV1(reverse, front), null);
  assert.equal(projectHuntFirstPersonV1(reverse, behind).depth, 400);
});

test("reticle selection unprojects to the real native body and never to an occluded silhouette", () => {
  for (const [width, height] of [[1280, 720], [390, 650], [780, 1300]]) {
    const c = huntFirstPersonCameraV1(player, width, height);
    const body = { x: c.x + 280, y: 510, width: 48, height: 114, alive: true };
    const rect = projectHuntFirstPersonRectV1(c, body);
    const aim = huntFirstPersonAimV1(c, { x: rect.x + rect.width * .5, y: rect.y + rect.height * .35 }, [body]);
    assert.ok(Math.abs(aim.x - body.x - body.width / 2) < 1e-8);
    assert.ok(Math.abs(aim.y - body.y - body.height * .35) < 1e-8);
    const hidden = huntFirstPersonAimV1(c, { x: rect.x + rect.width * .5, y: rect.y + rect.height * .35 }, [{ ...body, occluded: true }]);
    assert.equal(hidden.x, c.x + c.far);
    assert.notEqual(hidden.x, aim.x);
  }
});

test("near native bodies own selection ahead of overlapping distant drawings", () => {
  const c = huntFirstPersonCameraV1(player, 960, 720);
  const near = { x: 500, y: 510, width: 42, height: 114, alive: true };
  const far = { ...near, x: 950 };
  const rect = projectHuntFirstPersonRectV1(c, far), pointer = { x: rect.x + rect.width / 2, y: rect.y + rect.height * .5 };
  assert.equal(huntFirstPersonAimV1(c, pointer, [far, near]).x, near.x + near.width / 2);
  assert.equal(huntFirstPersonAimV1(c, pointer, [{ ...near, alive: false }, far]).x, far.x + far.width / 2);
});

test("fixed-post admission excludes motion and climbing; displacement only requests a view exit", () => {
  const still = { ...player, grounded: true, climbing: false, velocityX: 0, velocityY: 0, health: 100 };
  assert.equal(canUseHuntFixedPostV1(still), true);
  for (const change of [{ grounded: false }, { climbing: true }, { velocityX: 3 }, { velocityY: -10 }, { canopySwing: {} }, { health: 0 }])
    assert.equal(canUseHuntFixedPostV1({ ...still, ...change }), false);
  assert.equal(canUseHuntFixedPostV1(still, true), false);
  const anchor = Object.freeze({ x: still.x, y: still.y }), pushed = Object.freeze({ ...still, x: still.x + 12 });
  assert.equal(huntFixedPostDisplacedV1(anchor, still), false);
  assert.equal(huntFixedPostDisplacedV1(anchor, pushed), true);
  assert.equal(pushed.x, still.x + 12, "the physical displacement is never rewound by the presentation");
  assert.equal(huntFixedPostDisplacedV1(anchor, still, true), true);
  assert.equal(huntFixedPostDisplacedV1({ ...anchor, facing: 1 }, { ...still, facing: -1 }), true,
    "an actual native reorientation releases the fixed view rather than rewinding its physical facing");
});

let nativeRuntime;
async function native() {
  if (nativeRuntime) return nativeRuntime;
  const url = new URL("../app/game/HuntCanvas.tsx", import.meta.url), source = await readFile(url, "utf8");
  const result = await build({ stdin: { contents: `${source}\nexport { makeGameState, stepGame, updateAimState, captureCheckpoint, nativeHuntFpsFrameV1, nativeHuntFpsUnavailableV1, createHuntScoutV1, resolveWeaponModelGameplay, WEAPON_BY_ID, interact, updateBoss, playerScan, resolvePlatformMotion, expansionDeviceVisuals, createEmptyHunterAssetBank };\nexport { defaultSave } from './save';\nexport { MISSION_BY_ID } from './data';\nexport { warHeroActionMissionV116 } from './systems/clanWarHeroActionV116';`,
    resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(url), loader: "tsx" },
    bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", loader: { ".module.css": "empty" },
    external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
  const bundledModule = { exports: {} };
  runInNewContext(result.outputFiles[0].text, { module: bundledModule, exports: bundledModule.exports, require: createRequire(import.meta.url), console,
    document: { hasFocus: () => true, visibilityState: "visible", createElement: () => ({ width: 0, height: 0, getContext: () => null }) }, navigator: { getGamepads: () => [] } });
  nativeRuntime = bundledModule.exports; return nativeRuntime;
}
function nativeFixture(r) {
  const save = r.defaultSave("2026-12-10T12:00:00.000Z"), mission = r.MISSION_BY_ID["jungle-vey"];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  // Declared harmless unit fixture: same production engine, no damage sources.
  state.enemies = []; state.boss.active = false; state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [] };
  Object.assign(state.player, { x: 420, y: state.world.floorY - state.player.height, previousY: state.world.floorY - state.player.height,
    velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  state.paused = false; state.phase = "tracking";
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const step = () => r.stepGame(state, mission, save.loadout, save.inventory, save.appearance, "hunter", input, 1 / 60, () => {});
  return { state, save, mission, input, step };
}
test("the actual native fixed-post input guard blocks voluntary movement but preserves physical displacement and archive shape", async () => {
  const r = await native(), f = nativeFixture(r), startX = f.state.player.x, startY = f.state.player.y;
  f.input.firstPersonFixedV1 = true; f.input.firstPersonTurnV1 = true; const startFacing = f.state.player.facing; f.input.keyboardHeld.add("right"); f.input.keyboardHeld.add("jump"); f.input.pressed.add("jump");
  for (let i = 0; i < 12; i++) f.step();
  assert.equal(f.state.player.x, startX); assert.equal(f.state.player.y, startY);
  assert.equal(f.state.player.facing, startFacing, "explicit half-turn cannot rotate an occupied fixed post");
  assert.equal(f.input.firstPersonTurnV1, true, "the forbidden turn intention was not consumed by fixed presentation");
  f.input.firstPersonTurnV1 = false;
  f.state.player.velocityX = 180; f.step();
  assert.ok(f.state.player.x > startX, "the presentation never rewinds an external physical impulse");
  assert.equal(huntFixedPostDisplacedV1({ x: startX, y: startY }, f.state.player), true);
  const archive = JSON.stringify(r.captureCheckpoint(f.state));
  assert.doesNotMatch(archive, /firstPerson|first-person/, "view preferences and input guards cannot become checkpoint authority");
  f.input.firstPersonFixedV1 = false; f.input.keyboardHeld.delete("jump"); f.input.pressed.clear();
  const displaced = f.state.player.x; for (let i = 0; i < 12; i++) f.step();
  assert.ok(f.state.player.x > displaced, "the same native fixture really moves when the local guard is absent");
});
test("native aiming consumes the real unprojected point and the classic path retains its existing auto aim", async () => {
  const r = await native(), f = nativeFixture(r);
  f.input.keyboardHeld.add("aim"); f.input.firstPersonAimV1 = { x: 950, y: 430 };
  r.updateAimState(f.state, f.input, f.save.loadout, 1 / 60, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.aimPoint.x, 950); assert.equal(f.state.player.aimPoint.y, 430);
  f.input.firstPersonAimV1 = undefined; f.input.pointerScreen = { x: 800, y: 350 };
  r.updateAimState(f.state, f.input, f.save.loadout, 1 / 60, f.save.inventory, f.save.appearance);
  assert.equal(f.state.player.aimPoint.x, f.state.cameraX + 800);
});

test("subjective admission keeps unrepresented doors, water, flight, transport and special volumes on the native classic view", () => {
  assert.equal(huntFirstPersonUnavailableV1({}), null);
  for (const kind of ["primitives", "waters", "shipInterior", "mounts", "bossMotion", "exploration", "specialEncounter"])
    assert.equal(typeof huntFirstPersonUnavailableV1({ [kind]: true }), "string", kind);
});

test("the production native frame includes real authored props, enabled neutral people and available sites with completed state", async () => {
  const r = await native(), f = nativeFixture(r);
  const sprite = { src: "/unit/native-identity.png", width: 40, height: 80, facing: 1 };
  const neutral = { id: "neutral", rosterId: "unit-neutral", label: "Interlocuteur", disposition: "neutral",
    x: 900, y: f.state.world.floorY, width: 40, height: 80, facing: 1, sprite, enabledAfter: "start" };
  const prop = { id: "relay", label: "Relais", x: 1100, y: f.state.world.floorY, width: 50, height: 90, sprite, siteId: "operate" };
  const objective = { id: "use", action: "interact", label: "Relais", instruction: "Interagir", requires: ["start"],
    sites: [{ id: "operate", x: 1100, y: f.state.world.floorY, radius: 90, label: "Relais" }], targetActorIds: [] };
  const scene = { missionKey: "unit-authored", actors: [neutral], props: [prop], objectives: [objective], extractionObjectiveId: "exit" };
  f.state.customLevel = { id: "unit-authored", world: f.state.world, authoredScene: scene, terrain: {} };
  f.state.authoredRuntimeV1 = { completedSiteIds: [], heldSeconds: {}, lastMessage: null };
  const sourceImage = { naturalWidth: 40, naturalHeight: 80 }, painted = [];
  const ctx = new Proxy({ canvas: { width: 960, height: 720 }, drawImage: (...args) => painted.push(args) },
    { get: (target, key) => key in target ? target[key] : () => {} });
  const frame = () => r.nativeHuntFpsFrameV1(ctx, f.state, f.mission, f.save.loadout, f.save.appearance,
    { authoredSpritesV1: { [sprite.src]: sourceImage } }, { mode: "mobile", pointer: null }, false, 1);
  assert.equal(r.nativeHuntFpsUnavailableV1(f.mission, f.state.customLevel), null, "an empty terrain object is supported");
  assert.ok(frame().actors.some(a => a.id === "prop:relay"));
  assert.equal(frame().actors.some(a => a.id === "neutral:neutral"), false, "enabledAfter remains the native authority");
  f.state.completedObjectives.add("start");
  const open = frame(), actor = open.actors.find(a => a.id === "neutral:neutral");
  assert.ok(actor); assert.equal(actor.hostile, false); assert.equal(actor.alive, false,
    "the neutral display never becomes a hostile FPS target");
  assert.ok(open.actors.some(a => a.id === "site:operate"));
  actor.paint(ctx); open.actors.find(a => a.id === "prop:relay").paint(ctx);
  assert.equal(painted.length, 2); assert.equal(painted[0][0], sourceImage); assert.equal(painted[1][0], sourceImage,
    "the actual registered native sprite supplies both callbacks");
  f.state.authoredRuntimeV1.completedSiteIds.push("operate");
  assert.equal(frame().actors.some(a => a.id === "site:operate"), false, "finished operation no longer requests an interaction");
  assert.ok(frame().actors.some(a => a.id === "prop:relay"), "the operated physical prop remains in the world");
  f.state.customLevel.terrain.primitives = [{ id: "gate", kind: "sealed-door", x: 1200, width: 60 }];
  assert.match(r.nativeHuntFpsUnavailableV1(f.mission, f.state.customLevel), /portes/);
});

test("real native laser endpoints clip at the eye plane in both facing directions", () => {
  for (const facing of [-1, 1]) {
    const c = huntFirstPersonCameraV1({ ...player, x: 200.123456, facing }, 390, 650);
    const behind = { x: c.x - facing * 100, y: c.eyeY - 30 }, ahead = { x: c.x + facing * 300, y: c.eyeY + 50 };
    const beam = projectHuntFirstPersonSegmentV1(c, behind, ahead);
    assert.equal(beam.from.depth, c.near); assert.equal(beam.to.depth, 300);
    assert.ok(Number.isFinite(beam.from.y));
    assert.equal(projectHuntFirstPersonSegmentV1(c, behind, { ...behind, y: c.eyeY + 20 }), null);
    assert.equal(projectHuntFirstPersonSegmentV1(c, ahead, { ...ahead, x: c.x + facing * 4000 }).to.depth, c.far);
  }
});

test("the production frame projects operational devices, dated scout reports, field stock and permitted tracking using native painters", async () => {
  const r = await native(), f = nativeFixture(r), y = f.state.world.floorY;
  f.state.traps = [{ id: "snare-unit", ownerId: "hunter", kind: "snare", x: 800, y, facing: 1,
    armed: true, triggered: false, remainingSeconds: 30, radius: 80, concealment: .5, targetId: null }];
  f.state.motionSensorsV275 = [{ version: 1, id: "sensor-unit", ownerId: "hunter", x: 900, y, phase: "active",
    origin: { x: 700, y }, destination: { x: 900, y }, flightElapsedSeconds: 1, flightDurationSeconds: 1,
    arcHeightPx: 20, armingRemainingSeconds: 0, remainingSeconds: 30, radiusPx: 300, pulseInSeconds: .9, pulseSerial: 1,
    lastSteppedAtSeconds: 0 }];
  const scout = r.createHuntScoutV1("falconer-drone", { x: 1000, y: y - 100, facing: 1 });
  Object.assign(scout, { phase: "following", x: 1000, y: y - 100, elapsedSeconds: 2,
    observations: [{ targetId: "already-observed", x: 1200, y: y - 80, observedAt: 1.5, expiresAt: 4 }] });
  f.state.player.weaponMechanics = { models: {}, scoutsV1: { "falconer-drone": scout } };
  f.state.tracks = [{ x: 1050, y, ownerId: "prey", ownerLabel: "Piste observée", ownerSpecies: "beast", material: "mud",
    createdAtSeconds: 0, lifetimeSeconds: 30, directionX: 1, strideIndex: 4, intensity: 1 }];
  f.state.scentNodes = [{ x: 1150, y: y - 30, radius: 60, strength: 1 }];
  f.state.huntRites.specimensV112 = [{ id: "stock-unit" }];
  f.state.huntRites.stashedSpecimensV112 = [{ specimenId: "stock-unit", x: 1300, y, fallSpeed: 0 }];
  const sourceImage = { complete: true, naturalWidth: 40, naturalHeight: 80 }, painted = [];
  const ctx = new Proxy({ canvas: { width: 960, height: 720 }, drawImage: (...args) => painted.push(args) },
    { get: (target, key) => key in target ? target[key] : () => {} });
  const frame = () => r.nativeHuntFpsFrameV1(ctx, f.state, f.mission, f.save.loadout, f.save.appearance,
    { hunterGear: { snare: sourceImage, "motion-sensor": sourceImage } }, { mode: "mobile", pointer: null }, false, 1);
  const stateBeforeFrame = JSON.stringify(f.state);
  const fp = frame();
  for (const id of ["trap:snare-unit", "sensor:sensor-unit", "scout:falconer-drone", "track:0", "stash:stock-unit"])
    assert.ok(fp.actors.some(actor => actor.id === id), id);
  assert.ok(fp.actors.some(actor => actor.id.startsWith("scout-observation:")));
  fp.actors.find(actor => actor.id === "trap:snare-unit").paint(ctx);
  fp.actors.find(actor => actor.id === "sensor:sensor-unit").paint(ctx);
  assert.equal(painted.length, 2); assert.equal(painted[0][0], sourceImage); assert.equal(painted[1][0], sourceImage);
  assert.equal(JSON.stringify(f.state), stateBeforeFrame, "projection and painters do not mutate the native simulation");
  assert.equal(fp.actors.some(actor => actor.id === "scent:0"), false, "smell does not appear without a native scan");
  f.state.scanPulse = 1; assert.ok(frame().actors.some(actor => actor.id === "scent:0"));
  scout.elapsedSeconds = 5;
  assert.equal(frame().actors.some(actor => actor.id.startsWith("scout-observation:")), false,
    "an expired report is never replaced with the target's current position");
});

test("the production pointer-primary helper routes real ranged/support definitions and melee model exceptions without changing the classic click", async () => {
  const r = await native();
  for (const [weaponId, modelId, expected] of [
    ["plasma-caster", undefined, "weapon"], ["combistick", undefined, "weapon"],
    ["recon-drone", undefined, "weapon"], ["wristblades", undefined, "melee"],
    ["polearm", "gladiator-trident-phg", "weapon"], ["whip", "oni-chain-whip-phg", "weapon"],
  ]) {
    const weapon = r.WEAPON_BY_ID[weaponId], profile = r.resolveWeaponModelGameplay(weaponId, modelId);
    assert.ok(weapon, weaponId);
    for (const mode of ["mobile", "fixed"])
      assert.equal(huntFirstPersonPrimaryActionV1(mode, weapon.attackType, profile.rangedPrimary), expected, weaponId + "/" + mode);
    assert.equal(huntFirstPersonPrimaryActionV1("classic", weapon.attackType, profile.rangedPrimary), "melee");
  }
  assert.equal(r.resolveWeaponModelGameplay("plasma-caster").rangedPrimary, false,
    "the regression is the real legacy plasma profile, not a fictional true projectile flag");
});

test("an FPS pointer-primary intent fires the real native plasma projectile and energy cost without an aim hold", async () => {
  const r = await native();
  for (const mode of ["mobile", "fixed", "classic"]) {
    const f = nativeFixture(r);
    f.save.loadout.weaponIds = ["plasma-caster", "wristblades"];
    f.state.player.activeWeaponSlot = 0; f.state.player.weaponAmmo = [-1, -1];
    f.input.firstPersonFixedV1 = mode === "fixed";
    const weapon = r.WEAPON_BY_ID["plasma-caster"], profile = r.resolveWeaponModelGameplay(weapon.id);
    const before = { sequence: f.state.nextProjectileId, energy: f.state.player.energy };
    f.input.pressed.add(huntFirstPersonPrimaryActionV1(mode, weapon.attackType, profile.rangedPrimary));
    f.step();
    if (mode === "classic") {
      assert.equal(f.state.nextProjectileId, before.sequence); assert.equal(f.state.player.energy, before.energy);
    } else {
      assert.ok(f.state.nextProjectileId > before.sequence, mode + " native projectile sequence");
      assert.ok(f.state.projectiles.some(projectile => !projectile.hostile && projectile.weaponId === weapon.id));
      assert.ok(f.state.player.energy < before.energy, mode + " native energy debit");
      assert.equal(f.state.player.melee.phase, "idle");
      assert.equal(f.state.player.aiming, false, "uncharged native fire does not require holding aim");
    }
  }
});

test("a real native wristblade backup attack selects its own FPS hands while the equipped plasma remains the HUD weapon", async () => {
  const r = await native(), f = nativeFixture(r);
  f.save.loadout.weaponIds = ["plasma-caster", "recon-drone"];
  f.state.player.activeWeaponSlot = 0; f.state.player.weaponAmmo = [-1, -1];
  f.input.pressed.add("melee"); f.step();
  assert.notEqual(f.state.player.melee.phase, "idle");
  assert.equal(f.state.player.melee.profile.weaponId, "wristblades", "native playerMelee owns the actual fallback");
  const before = JSON.stringify(f.state);
  const fp = r.nativeHuntFpsFrameV1({ canvas: { width: 390, height: 608 } }, f.state, f.mission,
    f.save.loadout, f.save.appearance, {}, { mode: "mobile", pointer: null }, false, 1);
  assert.equal(fp.hands.weaponId, "wristblades");
  assert.equal(fp.hands.modelId, f.state.player.melee.profile.modelId);
  assert.equal(fp.hands.held, true); assert.equal(fp.hands.charge, 0);
  assert.equal(fp.hud.weaponName, r.WEAPON_BY_ID["plasma-caster"].name);
  assert.equal(JSON.stringify(f.state), before, "showing the actual swing never swaps the equipped loadout or simulation");
});

function forgeFixture(r, abilities = []) {
  const save = r.defaultSave("2026-12-10T12:00:00.000Z"), mission = r.warHeroActionMissionV116("Forge technique");
  // Declared unit setup: genuine V116 mission and complete native terrain. The
  // optional capability variant exercises Cinder's existing branch contract;
  // the actual war host starts with no campaign exploration capabilities.
  const progress = { ...save.exploration, abilityIds: abilities };
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, progress);
  const assets = r.createEmptyHunterAssetBank(), context = { canvas: { width: 960, height: 720 } };
  const frame = () => r.nativeHuntFpsFrameV1(context, state, mission, save.loadout, save.appearance,
    assets, { mode: "mobile", pointer: null }, false, 1);
  const stand = (x, floor) => Object.assign(state.player, { x, y: floor - state.player.height,
    previousY: floor - state.player.height, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  return { save, mission, state, assets, frame, stand };
}

test("the real V116 forge template is admitted only after its complete native objects are mapped; other complex missions remain gated", async () => {
  const r = await native(), f = forgeFixture(r), fp = f.frame();
  assert.equal(f.mission.id, "volcano-bad-blood");
  assert.equal(f.mission.title, "Raid du relais de forge"); assert.equal(f.mission.baseRewards.honor, 0);
  assert.equal(r.nativeHuntFpsUnavailableV1(f.mission), null);
  for (const id of ["jungle-vey", "ice-cryostalker", "swamp-hydra", "desert-sandmaw", "ocean-leviathan", "fungal-hivemind", "ruins-ancient-guardian"])
    assert.equal(typeof r.nativeHuntFpsUnavailableV1(r.MISSION_BY_ID[id]), "string", id);
  assert.equal(typeof r.nativeHuntFpsUnavailableV1(f.mission, { terrain: { waters: [{}] } }), "string");
  assert.equal(typeof r.nativeHuntFpsUnavailableV1(f.mission, { terrain: { primitives: [{}] } }), "string");
  for (const platform of f.state.world.platforms) assert.ok(fp.platforms.some(p => p.id === platform.id), platform.id);
  for (const hazard of f.state.world.hazards) assert.ok(fp.actors.some(a => a.id === "hazard:" + hazard.id), hazard.id);
  for (const zone of f.state.world.climbables) assert.ok(fp.actors.some(a => a.id === "climb:" + zone.id), zone.id);
  for (const id of ["volcano-forge-module-device", "volcano-heat-seal", "volcano-acid-return"])
    assert.ok(fp.actors.some(a => a.id === "forge-device:" + id), id);
  assert.equal(fp.actors.some(a => a.id === "forge-device:volcano-blooded-skull"), false,
    "an undiscovered vault does not disclose its trophy");
  assert.equal(fp.actors.find(a => a.id === "forge-device:volcano-forge-module-device").occluded, true,
    "the real upper floor hides the device from the ground rather than giving a sensor shortcut");
  assert.equal(f.state.scanNodes.length, 3); assert.equal(f.state.recoveryNodes.length, 3);
  const node = f.state.scanNodes[0]; f.stand(node.x - f.state.player.width / 2, f.state.world.floorY);
  const energy = f.state.player.energy; r.playerScan(f.state, f.mission);
  assert.equal(node.scanned, true); assert.ok(f.state.player.energy < energy);
});

test("Cinder's actual interactions change the same projected gate, hazard, hatch and return chain without granting capability from the view", async () => {
  const r = await native(), blocked = forgeFixture(r);
  blocked.stand(810, 326); r.interact(blocked.state, blocked.mission);
  assert.equal(blocked.state.exploration.abilityIds.includes("thermal-resistance"), false);
  assert.ok(blocked.state.world.platforms.some(p => p.id === "volcano-heat-seal"));
  // This is an explicit capability fixture, not an award to the V116 war host.
  const f = forgeFixture(r, ["aerial-boost", "acid-protection"]), p = f.state.player;
  const start = { ...p, x: 920, y: 210, velocityX: 200, velocityY: 0 };
  assert.equal(r.resolvePlatformMotion(start, { x: 1100, y: 210 }, f.state.world.platforms, f.state.world.floorY).hitWall, true);
  f.stand(810, 326);
  const image = { naturalWidth: 40, naturalHeight: 50 }, drawn = [], labels = [];
  f.assets.expansionDeviceTextures = { module: image, bindings: image };
  const ctx = new Proxy({ measureText: text => ({ width: text.length * 6 }),
    drawImage: (...args) => drawn.push(args), fillText: text => labels.push(text) },
    { get: (target, key) => key in target ? target[key] : () => {} });
  let fp = f.frame(); const moduleId = "forge-device:volcano-forge-module-device";
  assert.equal(fp.actors.find(a => a.id === moduleId).occluded, false);
  fp.actors.find(a => a.id === moduleId).paint(ctx);
  assert.deepEqual(labels, ["Sceau calorique"]); assert.equal(drawn.length, 1); assert.equal(drawn[0][0], image,
    "the native device painter paints only this registered device, not fragments of its neighbours");
  r.interact(f.state, f.mission);
  assert.ok(f.state.exploration.abilityIds.includes("thermal-resistance"));
  assert.equal(f.state.world.hazards.some(h => h.id === "volcano-forge-ability-hazard"), false);
  labels.length = 0; fp = f.frame(); fp.actors.find(a => a.id === moduleId).paint(ctx);
  assert.deepEqual(labels, ["Résistance thermique installée"]);
  f.stand(930, 326); r.interact(f.state, f.mission);
  assert.ok(f.state.exploration.openedGateIds.includes("volcano-heat-seal"));
  fp = f.frame(); assert.equal(fp.platforms.some(p => p.id === "volcano-heat-seal"), false);
  assert.ok(fp.platforms.some(p => p.id === "volcano-forge-deployed-route"));
  assert.equal(r.resolvePlatformMotion(start, { x: 1100, y: 210 }, f.state.world.platforms, f.state.world.floorY).hitWall, false);
  f.stand(1260, 410); r.interact(f.state, f.mission);
  assert.ok(f.state.exploration.secretIds.includes("volcano-blooded-skull"));
  assert.ok(f.frame().actors.some(a => a.id === "forge-device:volcano-blooded-skull"));
  f.stand(1390, 410); r.interact(f.state, f.mission);
  assert.ok(f.state.exploration.openedGateIds.includes("volcano-acid-return"));
  fp = f.frame(); assert.equal(fp.platforms.some(p => p.id === "volcano-acid-return"), false);
  assert.ok(fp.actors.some(a => a.id === "climb:volcano-forge-return-chain"));
  assert.equal(r.expansionDeviceVisuals(f.mission.id, f.state.exploration).find(d => d.id === "volcano-acid-return").state, "complete");
  assert.doesNotMatch(JSON.stringify(r.captureCheckpoint(f.state)), /firstPerson|first-person/);
});

test("the real Cinder boss stage produces the projected sanctum pulse, weapon lock and three interactive purge consoles", async () => {
  const r = await native(), f = forgeFixture(r);
  // Explicit native-engine phase fixture, not a played victory or browser setter.
  f.state.phase = "target"; f.state.boss.active = true; f.state.boss.health = f.state.boss.maxHealth * .5;
  r.updateBoss(f.state, f.mission, "hunter", 1 / 60);
  assert.equal(f.state.energyWeaponsLocked, true); assert.ok(f.state.sanctumPulse);
  let fp = f.frame(); assert.ok(fp.actors.some(a => a.id === "sanctum-pulse"));
  assert.ok(fp.alerts.includes("ARMES ÉNERGÉTIQUES VERROUILLÉES"));
  assert.equal(fp.hud.jammed, undefined, "weapon interruption never pretends that the whole biomask lost its feed");
  f.state.boss.health = f.state.boss.maxHealth * .15;
  r.updateBoss(f.state, f.mission, "hunter", 1 / 60);
  assert.ok(f.state.bossMechanics.purgeSeconds > 44);
  fp = f.frame(); assert.equal(fp.actors.filter(a => a.id.startsWith("purge:")).length, 3);
  assert.ok(fp.alerts.some(text => text.includes("0/3 CONSOLES")));
  for (const console of f.state.purgeConsoleNodes) {
    f.stand(console.x - f.state.player.width / 2, f.state.world.floorY);
    r.interact(f.state, f.mission); assert.equal(console.recovered, true);
    r.updateBoss(f.state, f.mission, "hunter", 1 / 60);
  }
  assert.equal(f.state.bossMechanics.purgeResolved, true);
  assert.equal(f.state.energyWeaponsLocked, false);
  assert.equal(f.frame().alerts.some(text => text.startsWith("PURGE")), false);
});

const nearNumber = (actual, expected, message = "") => assert.ok(Math.abs(actual - expected) < 1e-7, message || `${actual} != ${expected}`);
const overlap = (a, b) => a.x < b.x + b.width - 1e-8 && a.x + a.width > b.x + 1e-8 &&
  a.y < b.y + b.height - 1e-8 && a.y + a.height > b.y + 1e-8;
const monoWidth = (text, size) => text.length * size * .61;

test("optical 1/2/4 changes the real focal and angular aim while preserving native depth and the legacy default", () => {
  for (const [width, height] of [[1280, 720], [390, 608], [780, 1216]]) {
    const base = huntFirstPersonCameraV1(player, width, height);
    assert.deepEqual(base, huntFirstPersonCameraV1(player, width, height, 1));
    for (const zoom of [1, 2, 4]) {
      const c = huntFirstPersonCameraV1(player, width, height, zoom);
      const point = { x: c.x + 500, y: c.eyeY - 30 }, projected = projectHuntFirstPersonV1(c, point, 20);
      assert.equal(c.focal, base.focal * zoom); assert.equal(c.near, base.near); assert.equal(c.far, base.far);
      assert.equal(projected.depth, 500);
      nearNumber(projected.x - width / 2, 20 * base.focal * zoom / 500);
      nearNumber(projected.y - c.horizon, -30 * base.focal * zoom / 500);
      const miss = huntFirstPersonAimV1(c, { x: width / 2, y: c.horizon - 20 }, []);
      nearNumber(miss.y - c.eyeY, -20 * c.far / (base.focal * zoom));
      const body = { x: c.x + 500, y: c.eyeY - 40, width: 40, height: 100, alive: true };
      const rect = projectHuntFirstPersonRectV1(c, body);
      const selected = huntFirstPersonAimV1(c, { x: rect.x + rect.width / 2, y: rect.y + rect.height * .25 }, [body]);
      nearNumber(selected.x, body.x + body.width / 2); nearNumber(selected.y, body.y + 25);
    }
  }
  assert.equal(huntFirstPersonCameraV1(player, 390, 608, NaN).zoom, 1);
});

test("identical nearby marker titles cluster with every exact native anchor and no invented category", () => {
  const c = huntFirstPersonCameraV1(player, 390, 608);
  const markers = Object.freeze([1800, 1900, 2000].map(depth => Object.freeze({ x: c.x + depth, y: c.eyeY + 40, label: "RELEVÉ" })));
  const layout = layoutHuntFirstPersonMarkersV1(c, markers, monoWidth);
  assert.equal(layout.labels.length, 1); const label = layout.labels[0];
  assert.equal(label.label, "RELEVÉ ×3"); assert.equal(label.count, 3);
  assert.equal(label.depth, 1800); assert.equal(label.farDepth, 2000);
  assert.equal(label.leaders.length, 3);
  for (const member of label.members) {
    assert.equal(member.marker, markers[member.index]);
    assert.deepEqual(member.anchor, projectHuntFirstPersonV1(c, markers[member.index]));
  }
  const mixed = layoutHuntFirstPersonMarkersV1(c, [...markers, { ...markers[0], label: "RÉCUPÉRATION" }], monoWidth);
  assert.equal(mixed.labels.length, 2); assert.ok(mixed.labels.some(l => l.label === "RÉCUPÉRATION"));
});

test("dense marker layouts stay bounded and disjoint on portrait, desktop, zoom and small viewports without discarding sources", () => {
  for (const [width, height] of [[1280, 720], [390, 608], [780, 1216], [120, 160], [1, 1]]) for (const zoom of [1, 2, 4]) {
    const c = huntFirstPersonCameraV1(player, width, height, zoom);
    const markers = Object.freeze(Array.from({ length: 41 }, (_, index) => Object.freeze({
      x: c.x + 70 + index * 64, y: c.eyeY + (index % 3 - 1) * 700,
      label: `REPÈRE ${index} · UN INTITULÉ AUTHORED ASSEZ LONG`, color: index % 2 ? "#efe" : "#fee",
    })));
    const before = JSON.stringify(markers), layout = layoutHuntFirstPersonMarkersV1(c, markers, monoWidth);
    assert.ok(layout.labels.length <= 6); assert.equal(layout.labels.reduce((sum, label) => sum + label.count, 0), markers.length);
    const members = layout.labels.flatMap(label => label.members);
    assert.equal(new Set(members.map(member => member.index)).size, markers.length);
    for (const label of layout.labels) {
      const r = label.rect;
      assert.ok(r.x >= -1e-8 && r.x + r.width <= width + 1e-8); assert.ok(r.y >= height * .42 - 1e-8);
      assert.ok(r.y + r.height <= height * .60 + 1e-8); assert.ok(r.width > 0 && r.height > 0);
      assert.ok(monoWidth(label.text, layout.fontSize) <= r.width + 1e-8);
      assert.equal(label.depth, Math.min(...label.members.map(m => m.anchor.depth)));
      assert.equal(label.farDepth, Math.max(...label.members.map(m => m.anchor.depth)));
      for (const member of label.members) assert.deepEqual(member.anchor, projectHuntFirstPersonV1(c, markers[member.index]));
      for (const line of label.leaders) for (const p of [line.from, line.to])
        assert.ok(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height);
    }
    for (let a = 0; a < layout.labels.length; a++) for (let b = a + 1; b < layout.labels.length; b++)
      assert.equal(overlap(layout.labels[a].rect, layout.labels[b].rect), false);
    assert.equal(JSON.stringify(markers), before);
    assert.deepEqual(layoutHuntFirstPersonMarkersV1(c, markers, monoWidth), layout, "layout is deterministic");
  }
});

test("marker and platform drawing coordinates scale exactly with DPR while native coordinates and grouping stay fixed", () => {
  const a = huntFirstPersonCameraV1(player, 390, 608, 2), b = huntFirstPersonCameraV1(player, 780, 1216, 2);
  const markers = Array.from({ length: 12 }, (_, i) => ({ x: a.x + 200 + i * 150, y: a.eyeY + i * 10, label: "SITE " + i }));
  const low = layoutHuntFirstPersonMarkersV1(a, markers, monoWidth), high = layoutHuntFirstPersonMarkersV1(b, markers, monoWidth);
  nearNumber(high.fontSize, low.fontSize * 2); assert.equal(high.labels.length, low.labels.length);
  for (let i = 0; i < low.labels.length; i++) {
    assert.equal(high.labels[i].label, low.labels[i].label); assert.equal(high.labels[i].depth, low.labels[i].depth);
    for (const key of ["x", "y", "width", "height"]) nearNumber(high.labels[i].rect[key], low.labels[i].rect[key] * 2);
  }
  const platform = { x: a.x + 350, y: a.eyeY + 60, width: 340, height: 24, collision: "one-way" };
  const lowFaces = projectHuntFirstPersonPlatformV1(a, platform), highFaces = projectHuntFirstPersonPlatformV1(b, platform);
  assert.deepEqual(highFaces.map(f => f.kind), lowFaces.map(f => f.kind));
  for (let i = 0; i < lowFaces.length; i++) for (let j = 0; j < lowFaces[i].points.length; j++) {
    nearNumber(highFaces[i].points[j].x, lowFaces[i].points[j].x * 2);
    nearNumber(highFaces[i].points[j].y, lowFaces[i].points[j].y * 2);
  }
});

test("platform faces preserve actual native depth, thickness and overhead undersides in both facing directions", () => {
  for (const facing of [-1, 1]) {
    const c = huntFirstPersonCameraV1({ ...player, facing }, 1280, 720);
    const p = Object.freeze({ x: c.x + (facing === 1 ? 200 : -600), y: c.eyeY + 60, width: 400, height: 24, collision: "one-way" });
    const faces = projectHuntFirstPersonPlatformV1(c, p), top = faces.find(f => f.kind === "top"), front = faces.find(f => f.kind === "front");
    assert.ok(top); assert.ok(front); assert.ok(faces.some(f => f.kind === "left")); assert.ok(faces.some(f => f.kind === "right"));
    assert.equal(front.depth, 200); assert.equal(top.near, 200); assert.equal(top.far, 600);
    nearNumber(top.points[0].x, c.width / 2 - 80 * c.focal / 200);
    nearNumber(top.points[0].y, c.horizon + 60 * c.focal / 200);
    nearNumber(front.points[1].y - front.points[0].y, p.height * c.focal / 200);
    assert.equal(faces.some(f => f.kind === "underside"), false);
    const ceiling = { ...p, y: c.eyeY - 145, height: 24 };
    assert.ok(projectHuntFirstPersonPlatformV1(c, ceiling).some(f => f.kind === "underside"), "an overhead ceiling cannot disappear behind a height cutoff");
    assert.equal(projectHuntFirstPersonPlatformV1(c, ceiling).some(f => f.kind === "top"), false);
  }
});

test("near/far and viewport clipping never manufacture a platform end cap or mutate collision rectangles", () => {
  for (const [width, height] of [[1280, 720], [390, 608], [780, 1216]]) for (const zoom of [1, 2, 4]) {
    const c = huntFirstPersonCameraV1(player, width, height, zoom);
    const p = Object.freeze({ x: c.x - 100, y: c.eyeY + 2, width: c.far + 300, height: 24, collision: "one-way" });
    const before = JSON.stringify(p), faces = projectHuntFirstPersonPlatformV1(c, p);
    assert.ok(faces.length); assert.equal(faces.some(f => f.kind === "front"), false);
    for (const face of faces) {
      assert.equal(face.near, c.near); assert.equal(face.far, c.far); assert.ok(face.depth >= c.near && face.depth <= c.far);
      for (const p of [...face.points, ...face.outline.flatMap(edge => [edge.from, edge.to])]) {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y)); assert.ok(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height);
      }
    }
    assert.equal(JSON.stringify(p), before);
    assert.deepEqual(projectHuntFirstPersonPlatformV1(c, { ...p, x: c.x - 500, width: 100 }), []);
    assert.deepEqual(projectHuntFirstPersonPlatformV1(c, { ...p, x: c.x + c.far + 1, width: 100 }), []);
  }
});

test("the production painter shades each native material and orders the real near face ahead of a more distant actor", () => {
  const camera = huntFirstPersonCameraV1(player, 1280, 720);
  for (const ground of ["#314739", "#6b4031", "#b89667"]) {
    const operations = [], properties = {}, stack = [];
    const ctx = new Proxy({ canvas: { width: 1280, height: 720 },
      save: () => stack.push({ ...properties }), restore: () => {
        for (const key of Object.keys(properties)) delete properties[key]; Object.assign(properties, stack.pop());
      },
      createLinearGradient: () => ({ addColorStop() {} }), measureText: text => ({ width: monoWidth(text, parseFloat(properties.font) || 12) }),
      fill: () => operations.push({ kind: "fill", color: properties.fillStyle, alpha: properties.globalAlpha ?? 1 }),
    }, { get: (target, key) => key in target ? target[key] : key in properties ? properties[key] : () => {},
      set: (_, key, value) => { properties[key] = value; return true; } });
    drawHuntFirstPersonV1(ctx, { camera, seconds: 0, floorY: 624, palette: { sky: "#010203", haze: "#112233", ground, accent: "#efe", danger: "#f00" },
      platforms: [{ x: camera.x + 200, y: camera.eyeY + 60, width: 400, height: 24, collision: "one-way" }],
      actors: [{ id: "actual-body", x: camera.x + 280, y: camera.eyeY, width: 40, height: 100, alive: true, hostile: true,
        paint: () => operations.push({ kind: "actor" }) }], projectiles: [], markers: [], aim: { x: 640, y: camera.horizon },
      maskOn: false, vision: "normal", mode: "mobile", health: 100, maxHealth: 100, energy: 100, maxEnergy: 100,
      ammo: null, weapon: "UNIT", objective: "UNIT", drawHands() {} });
    const actorIndex = operations.findIndex(op => op.kind === "actor"), shadows = operations.filter(op => op.color === "#000");
    assert.ok(actorIndex >= 0);
    assert.ok(operations.findIndex(op => op.color === "#000" && op.alpha === .24) > actorIndex,
      "the nearer real end hides the farther body; the whole volume is not a single average-depth band");
    assert.deepEqual(shadows.map(op => op.alpha), [.42, .42, .24], "the top remains unshaded while each side/end gets its own readability shade");
    for (let i = 0; i < operations.length; i++) if (operations[i].color === "#000")
      assert.equal(operations[i - 1].color, ground, "every shadow overlays the same native ground colour, never an invented green material");
    assert.deepEqual(properties, {}, "material modulation restores the caller's Canvas state");
  }
});
