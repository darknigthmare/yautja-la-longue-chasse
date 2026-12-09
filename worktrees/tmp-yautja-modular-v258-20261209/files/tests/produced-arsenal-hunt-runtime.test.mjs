import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const batchModels = new Set(JSON.parse(await readFile(root + "production/modular-weapons-20261207/spec.json", "utf8")).weapons.map(entry => entry.modelId ?? entry.id));
const bundle = await build({
  stdin: { contents: `
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/modularWeapons.ts";
    export * from "./app/game/systems/modularWeaponMeleePose.ts";
    export { hunterAppearanceHasMask } from "./app/game/userHunterVariants.ts";
    export { heavyHitPieceV146 } from "./app/game/systems/hunterCustomizationV146.ts";
    export { armorWearPieceIsWornV172 } from "./app/game/hunterArmorWearV172.ts";
    export { isTrophyExtractionProtected } from "./app/game/systems/trophyRitual.ts";
    export { WEAPONS, WEAPON_BY_ID, GEAR_BY_ID, HUNT_HONOR_CODE } from "./app/game/data.ts";
    export * from "./app/game/hunterVisionV269.ts";
    export * from "./app/game/visionCanvas.ts";
    export * from "./app/game/hunterEquipmentColors.ts";
    export * from "./app/game/hunterNativeColorCanvas.ts";
    export { cloakDisturbanceSecondsV1 } from "./app/game/systems/huntCodeV1.ts";
    export { appendHuntBloodV270, createHuntBloodBurstV270 } from "./app/game/systems/huntBloodV270.ts";
    export { triggerHuntFaceCue, bindHunterMask, pulseHunterMask } from "./app/game/huntFacePerformance.ts";
    export { normalizeYautjaEffectsPreferences } from "./app/game/biomaskStealthEffectsV267.ts";
    export * from "./app/game/hunterGoldenAngelScabbardV252.ts";
    export * from "./app/game/hunterFeralBackpackV253.ts";
    export * from "./app/game/hunterEquipmentV254.ts";
    export * from "./app/game/hunterFeralMedicalV257.ts";
    export * from "./app/game/hunterFeralMedicalPoseV257.ts";
    export * from "./app/game/hunterFeralMedicalLoadingV257.ts";
    export * from "./app/game/hunterCasterMuzzleV256.ts";
    export { effectiveWeaponStats, effectiveArmorStats, effectiveGearStats, createArsenalRuntime,
      useGearSlot as activateArsenalGearSlot, tickArsenalRuntime, removeGearEffect,
      stepArsenalFieldGadgetsV1 } from "./app/game/systems/arsenal.ts";
    export * from "./app/game/systems/huntSystems.ts";
    export * from "./app/game/systems/weaponModelGameplay.ts";
    export * from "./app/game/systems/phgWeaponBurnV275.ts";
    export { huntProjectileVisionV276 } from "./app/game/systems/huntWeaponEffectsV276.ts";
    export * from "./app/game/systems/huntScoutV1.ts";
    export * from "./app/game/systems/fieldGadgetsV1.ts";
    export { buildHuntFieldGadgetContextV1, nearestHuntFieldGadgetTraceV1,
      applyHuntFieldGadgetEventsV1 } from "./app/game/huntFieldGadgetBridgeV1.ts";
    export { stepHuntPlasmaLock } from "./app/game/systems/huntPlasmaTargeting.ts";
    export * from "./app/game/systems/huntMeleeCombat.ts";
    export { resolvePlatformMotion } from "./app/game/systems/platformCollision.ts";
    export { multiplyAffine, relativeBoneMatrix, solveHunterRig, HUNTER_RIG_CANVAS } from "./app/game/hunterRig.ts";
    export { huntStructuralBarrierV94 } from "./app/game/systems/huntStructuralBarrierV94.ts";
    export { OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID } from "./app/game/systems/metroidvaniaPilot.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent",
});
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = [
  "GRAVITY",
  "HUNTER_HAND_WEAPON_PIVOT", "HUNTER_GEAR_SLOT_OFFSETS", "equippedWeapon", "selectedHandWeapon",
  "producedArsenalRuntimeVisuals", "queueProducedArsenalRuntime", "drawProducedArsenalLayer", "drawProducedHunterArsenal",
  "huntCloakDisturbance", "disturbCloak",
  "drawHunterHandWeapon", "drawHunterWristCannon", "drawHunterBeltLoadout", "drawHunterProjectile", "drawHunterProjectilePayloadV276", "hunterInitialMaskState", "requestHunterMaskFlash", "hunterModelUsesWristAimV275", "hunterWeaponProjectileOrigin", "solveProducedWeaponAim",
  "selectWeaponSlot", "wristCannonActionBlocked", "wristCannonAimAngle",
  "playerMelee", "playerMeleeTechnique", "updatePlayerMeleeCombat", "playerWeapon", "updateAimState",
  "restoreProjectileAmmo", "settleRecoverableProjectile", "applyProducedWeaponImpactControl", "updateProjectiles",
  "fireHuntNetV275", "applyHuntNetCaptureV275", "drawHuntNetMeshV275",
  "nearestActiveEnemy", "trapPositionForEffect", "revealWithinEffect", "activateGearSlot", "updateHuntTraps",
  "nativeFieldGadgetContextV1", "updateFieldGadgetsV1", "huntScoutWorldV1", "selectedHuntScoutKindV1", "issueHuntScoutCommandV1",
  "clearHuntScoutTargetV4", "refreshHuntScoutTargetV4",
  "updateReconDrone", "updatePlayerWeaponMechanics", "interruptPlayerWeapons", "hurtPlayer", "trophyExtractionProtected",
];
const declarations = names.map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name ||
    ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => declaration.name.getText(ast) === name));
  assert.ok(node, `native declaration ${name}`);
  return node.getText(ast);
});
const nativeCode = ts.transpileModule(declarations.join("\n"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const plain = value => JSON.parse(JSON.stringify(value));
const bindFrame = m.solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

function nativeRuntime(options = {}) {
  const messages = [], sounds = [], hits = [], draws = [], rigAimAngles = [];
  const context = {
    ...m, clamp, overlaps, HUNTER_BIND_FRAME: bindFrame, VIEW_HEIGHT: 720, ACHERON_VACUUM_MISSION: "special-vacuum",
    distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    forceDecloak: state => { state.player.cloaked = false; },
    announce: (_state, message) => messages.push(message),
    queueSound: (_state, sound) => sounds.push(sound), emitNoise() {},
    recordPlasmaRestraintViolation() {},
    hitHuntDeviceV275: () => null, // This weapon renderer fixture has no deployed trap; real device collisions have V275 native coverage.
    damageEnemy: (_state, _mission, enemy, damage, kind) => {
      hits.push({ id: enemy.id, damage, kind });
      enemy.health -= damage;
      if (enemy.health <= 0) enemy.alive = false;
    },
    isHeld: (input, action) => input.held?.has(action) ?? false,
    stepHuntPlasmaLock: options.allowPlasmaLock ? m.stepHuntPlasmaLock
      : () => { throw new Error("a hand weapon must not acquire the shoulder-caster lock"); },
    solvePlayerRigFrame: (_state, _player, handAim, wristAim) => {
      rigAimAngles.push(handAim);
      return m.solveHunterRig({ pose: "idle", phase: 0, facing: _player.facing,
        handAimAngle: handAim, wristAimAngle: wristAim, aimAngle: _player.aimAngle });
    },
    drawRegisteredLayer: (_context, image, _frame, bone, options) => {
      if (!image) return false;
      draws.push({ image, bone, options }); return true;
    },
    applyAffine: (ctx, matrix) => ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f),
  };
  const runtime = runInNewContext(`${nativeCode}\n({${names.join(",")}});`, context);
  return { ...runtime, messages, sounds, hits, draws, rigAimAngles };
}

function fixture(weaponId = "rifle") {
  const loadout = { armorId: "hunter", weaponIds: ["wristblades", weaponId], gearIds: ["motion-sensor", "audio-decoy"] };
  const inventory = { weaponUpgrades: Object.fromEntries(m.WEAPONS.map(weapon => [weapon.id, 0])), armorUpgrades: { hunter: 0 } };
  const state = {
    elapsed: 10, phase: "target", screenShakeEnabled: false, screenShake: 0,
    trophyExtracting: false, trophyVictory: null, trophyClaim: null, cameraX: 0, cameraY: 0, damageTaken: 0,
    energyWeaponsLocked: false, plasmaLock: null, nextProjectileId: 1, projectiles: [], goreParticles: [],
    enemies: [], boss: { active: false, alive: false }, brokenPillarIds: new Set(),
    world: { missionId: "ordinary", width: 2000, floorY: 700, covers: [], platforms: [] },
    player: {
      x: 300, y: 350, width: 72, height: 116, grounded: true, facing: 1,
      health: 100, maxHealth: 100, energy: 100, stamina: 100, cloaked: false, maskOn: true,
      aiming: true, aimAngle: 0, aimPoint: { x: 700, y: 50 }, activeWeaponSlot: 1,
      weaponAmmo: [-1, m.WEAPON_BY_ID[weaponId].ammo ?? -1],
      weaponCooldown: 0, weaponChargeSeconds: 0, meleeCooldown: 0, attackFlash: 0,
      melee: m.createHuntMeleeState(), invulnerability: 0, climbing: false,
    },
  };
  return { state, loadout, inventory, mission: { id: "ordinary", honorRules: [] } };
}

const prey = (id, x, y = 40) => ({
  id, x, y, width: 10, height: 20, active: true, alive: true, health: 1000, maxHealth: 1000,
  restrainedUntil: 0, hitStunSeconds: 0, knockbackVelocityX: 0, knockbackVelocityY: 0,
  knockbackRestY: y, velocityX: 0, telegraph: 0.3, pendingAttackId: "attack", boss: false,
});
function projectile(weaponId, overrides = {}) {
  const base = m.effectiveWeaponStats(weaponId, 0);
  const attack = m.resolveHunterWeaponAttack(weaponId, base);
  return { id: 1, x: 0, y: 50, velocityX: 600, velocityY: 0, radius: attack.projectileRadius,
    life: 4, damage: attack.damage, hostile: false, source: "weapon", weaponId,
    color: m.WEAPON_BY_ID[weaponId].color, coverGraceSeconds: 0, weaponSlotIndex: 1,
    maximumAmmo: base.ammo, recovery: attack.recovery, hitEnemyIds: [], maxTargetHits: attack.maxTargetHits,
    splashRadius: attack.splashRadius, outboundSeconds: 0.5, flightSpeed: 600, returning: false,
    ...overrides };
}

test("the runtime loads only equipped native models, their states and pairs", () => {
  const runtime = nativeRuntime();
  const appearance = { producedArsenalSelections: {
    sword: "kwei-combi-sword-neca", wristblades: "alpha-wrist-blades", netgun: "city-net-launcher",
    rifle: "fugitive-lab-rifle-neca", "plasma-caster": "jungle-plasmacaster",
  } };
  const loadout = { weaponIds: ["wristblades", "sword"], gearIds: ["netgun", "motion-sensor"] };
  const bank = { hunterProducedArsenal: {} }, requests = [];
  runtime.queueProducedArsenalRuntime(appearance, loadout, bank, (path, assign) => requests.push({ path, assign }));
  assert.deepEqual(requests.map(request => request.path).sort(), [
    "alpha-wrist-blade-long-r3", "alpha-wrist-blade-short", "kwei-yautja-sword-collapsed-neca",
    "kwei-yautja-sword-extended-neca", "city-net-launcher-r2",
  ].map(id => `/assets/produced-arsenal/${id}.png`).sort());
  assert.equal(requests.length, 5);
  for (const request of requests) {
    const visual = m.PRODUCED_ARSENAL_ASSETS.find(asset => asset.src === request.path);
    const image = { naturalWidth: visual.width, naturalHeight: visual.height, src: visual.src };
    request.assign(image);
    assert.strictEqual(bank.hunterProducedArsenal[visual.id], image);
  }
  requests[0].assign({ naturalWidth: 1, naturalHeight: 1 });
  assert.equal(bank.hunterProducedArsenal[requests[0].path.split("/").at(-1).slice(0, -4)], null);
  assert.equal(runtime.producedArsenalRuntimeVisuals({}, fixture("combistick").loadout).length, 0,
    "unselected original families keep their existing art");
  const caster = runtime.producedArsenalRuntimeVisuals(appearance, fixture("plasma-caster").loadout);
  assert.ok(caster.some(visual => visual.role === "effect"));
  assert.ok(!caster.some(visual => visual.role === "support"), "an uncalibrated support is not fetched without a rendering use");
});

test("the actual hunt loader treats Feral as an explicit cosmetic attachment without an inventory grant or weapon binding", () => {
  const runtime = nativeRuntime(), source = m.feralBackpackSourceV253();
  const appearance = { officialSelectionsV181: { dos: m.FERAL_BACKPACK_V253.referenceId } };
  const loadout = { weaponIds: [], gearIds: [] }, before = JSON.stringify({ appearance, loadout });
  const assets = Array.from(runtime.producedArsenalRuntimeVisuals(appearance, loadout));
  assert.deepEqual(assets.map(asset => asset.id), [source.id]);
  assert.equal(assets[0].role, undefined, "the accessory must not be relabelled as a weapon main visual");
  const bank = { hunterProducedArsenal: {} }, requests = [];
  runtime.queueProducedArsenalRuntime(appearance, loadout, bank, (src, assign) => requests.push({ src, assign }));
  assert.equal(requests.length, 1);
  requests[0].assign({ naturalWidth: source.width, naturalHeight: source.height });
  assert.ok(bank.hunterProducedArsenal[source.id]);
  requests[0].assign({ naturalWidth: source.width - 1, naturalHeight: source.height });
  assert.equal(bank.hunterProducedArsenal[source.id], null);
  assert.equal(JSON.stringify({ appearance, loadout }), before);
  assert.equal(runtime.producedArsenalRuntimeVisuals({}, loadout).length, 0);
});

test("the actual hunt loader adds only Golden Angel's measured sheath when its sword is carried", () => {
  const runtime = nativeRuntime();
  const appearance = { producedArsenalSelections: { sword: "golden-angel-sword" } };
  const ids = weaponIds => Array.from(runtime.producedArsenalRuntimeVisuals(appearance,
    { weaponIds, gearIds: [] }), visual => visual.id).sort();
  assert.deepEqual(ids(["sword"]), ["golden-angel-back-scabbard", "golden-angel-sword-r2"]);
  assert.deepEqual(ids(["combistick"]), []);
  const hornhead = runtime.producedArsenalRuntimeVisuals({ producedArsenalSelections: { sword: "hornhead-champion-sword-neca" } },
    { weaponIds: ["sword"], gearIds: [] });
  assert.ok(hornhead.every(visual => visual.role !== "sheath"));
});

test("both produced net launchers use the real gear charges, cooldown and prey restraint without changing weapons", () => {
  const outcomes = [];
  for (const id of ["city-net-launcher", "net-gun-phg"]) {
    const runtime = nativeRuntime();
    const f = fixture("combistick");
    const inventory = { ...f.inventory,
      unlockedGearIds: ["motion-sensor", "audio-decoy", "netgun"],
      gearUpgrades: { "motion-sensor": 0, "audio-decoy": 0, netgun: 0 },
    };
    const selected = m.equipProducedArsenal({ loadout: f.loadout, inventory, appearance: {} }, id);
    assert.equal(selected.ok, true, id);
    assert.deepEqual(selected.save.loadout.weaponIds, f.loadout.weaponIds, id);
    assert.strictEqual(selected.save.inventory, inventory, id);
    assert.equal(selected.save.loadout.gearIds.filter(gear => gear === "netgun").length, 1, id);
    const requested = [];
    runtime.queueProducedArsenalRuntime(selected.save.appearance, selected.save.loadout,
      { hunterProducedArsenal: {} }, path => requested.push(path));
    assert.deepEqual(requested, [m.producedArsenalVisualFor(selected.save.appearance, "netgun").src], id);

    const state = f.state;
    state.arsenal = m.createArsenalRuntime({ loadout: selected.save.loadout, inventory, difficultyId: "hunter" });
    state.traps = []; state.noiseEvents = []; state.world.trapSockets = [];
    const target = { ...prey("net-target", 460, 400), kind: "human", velocityX: 120 };
    const other = { ...prey("outside-net", 1100, 400), kind: "human" };
    state.enemies = [target, other];
    state.player.aimPoint = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
    const slot = state.arsenal.slots.findIndex(item => item.gearId === "netgun");
    const stats = m.effectiveGearStats("netgun", 0, "hunter");
    const weaponAmmo = [...state.player.weaponAmmo];
    const initialCharges = state.arsenal.slots[slot].charges;
    runtime.activateGearSlot(state, slot);
    assert.equal(state.arsenal.slots[slot].charges, initialCharges - 1, id);
    assert.equal(state.arsenal.slots[slot].cooldownRemainingSeconds, stats.cooldownSeconds, id);
    assert.equal(state.arsenal.activeEffects.length, 0, id);
    assert.equal(state.projectiles.length, 1, id);
    assert.equal(state.projectiles[0].netCaptureV275.durationSeconds, stats.durationSeconds, id);
    assert.equal(state.traps.length, 0, "a launcher creates a real projectile, not a trap at its target");
    assert.equal(target.restrainedUntil, 0, "capture requires physical contact after launch");
    runtime.activateGearSlot(state, slot);
    assert.equal(state.arsenal.slots[slot].charges, initialCharges - 1, "cooldown prevents a second charge");
    assert.equal(state.projectiles.length, 1, "cooldown prevents a second net");
    runtime.updateProjectiles(state, f.mission, 0.4);
    assert.ok(target.restrainedUntil > state.elapsed, id);
    assert.equal(target.velocityX, 0, id);
    assert.equal(other.restrainedUntil, 0, id);
    assert.equal(target.health, 1000, "the physical net immobilizes without impact damage");
    assert.equal(state.projectiles.length, 0, "one projectile captures at most one body");
    assert.equal(state.arsenal.activeEffects.length, 0, id);
    assert.equal(state.traps.length, 0, id);
    assert.deepEqual(state.player.weaponAmmo, weaponAmmo, id);
    outcomes.push({ initialCharges, cooldown: stats.cooldownSeconds, restrainedUntil: target.restrainedUntil });

    while (state.arsenal.slots[slot].charges > 0) {
      state.arsenal = m.tickArsenalRuntime(state.arsenal, stats.cooldownSeconds);
      runtime.activateGearSlot(state, slot);
      runtime.updateProjectiles(state, f.mission, 0.4);
    }
    state.arsenal = m.tickArsenalRuntime(state.arsenal, stats.cooldownSeconds);
    runtime.activateGearSlot(state, slot);
    assert.equal(state.arsenal.slots[slot].charges, 0, id);
    assert.equal(state.traps.length, 0);
    assert.equal(state.projectiles.length, 0, "an exhausted cosmetic model cannot create a free net");
    assert.match(runtime.messages.at(-1), /charges épuisées/, id);
  }
  assert.deepEqual(outcomes[0], outcomes[1], "source model selection does not alter the game's net statistics");
});

test("produced melee models load from their selected family and enter the actual melee runtime", () => {
  for (const [id, family] of [
    ["sinestro-corps-sword-neca", "sword"],
    ["sinestro-corps-spear-neca", "polearm"],
    ["assassin-wristblade-neca", "wristblades"],
    ["viking-battle-axe-phg", "heavy-melee"],
    ["valkyrie-norse-hammer-phg", "heavy-melee"],
    ["bad-blood-deluxe-sword-neca", "sword"],
    ["bad-blood-ultimate-spear-neca", "polearm"],
  ]) {
    const runtime = nativeRuntime(), f = fixture("combistick");
    const equipped = m.equipProducedArsenal({
      appearance: {}, loadout: f.loadout,
      inventory: { ...f.inventory, unlockedWeaponIds: m.WEAPONS.map(weapon => weapon.id),
        unlockedGearIds: f.loadout.gearIds },
    }, id);
    assert.equal(equipped.ok, true, id);
    const { appearance, loadout, inventory } = equipped.save;
    f.state.player.activeWeaponSlot = family === "wristblades" ? 0 : 1;
    assert.equal(loadout.weaponIds[f.state.player.activeWeaponSlot], family, id);
    const bank = { hunterProducedArsenal: {}, hunterWeapons: {} }, requests = [];
    runtime.queueProducedArsenalRuntime(appearance, loadout, bank, (path, assign) => requests.push({ path, assign }));
    assert.deepEqual(requests.map(request => request.path), [`/assets/produced-arsenal/${id}.png`], id);
    const asset = m.producedArsenalVisualFor(appearance, family);
    requests[0].assign({ id, naturalWidth: asset.width, naturalHeight: asset.height });
    if (family !== "wristblades") {
      runtime.drawHunterHandWeapon({}, f.state, loadout, bank, { facing: 1 }, appearance);
      assert.equal(runtime.draws.at(-1).image.id, id);
    }
    f.state.enemies = [prey("contact", 390, 380)];
    runtime.playerMelee(f.state, f.mission, loadout, inventory);
    assert.equal(f.state.player.melee.profile.weaponId, family, id);
    assert.equal(f.state.player.melee.phase, "startup", id);
    assert.ok(f.state.player.stamina < 100, id);
    runtime.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001);
    assert.equal(runtime.hits.length, 1, id);
    assert.ok(runtime.hits[0].damage > 0, id);
  }
});

test("native hand sprites share placement and aim transforms, select compact states and preserve colors", () => {
  const runtime = nativeRuntime();
  const f = fixture("sword");
  const appearance = { producedArsenalSelections: { sword: "kwei-combi-sword-neca", whip: "dek-whip-neca" } };
  const bank = { hunterProducedArsenal: Object.fromEntries(m.PRODUCED_ARSENAL_ASSETS.map(asset => [asset.id, { id: asset.id }])), hunterWeapons: {} };
  runtime.drawHunterHandWeapon({}, f.state, f.loadout, bank, { facing: 1 }, appearance);
  assert.equal(runtime.draws.at(-1).image.id, "kwei-yautja-sword-extended-neca");
  f.state.player.climbing = true;
  runtime.drawHunterHandWeapon({}, f.state, f.loadout, bank, { facing: 1 }, appearance);
  assert.equal(runtime.draws.at(-1).image.id, "kwei-yautja-sword-collapsed-neca");
  f.loadout.weaponIds[1] = "whip";
  runtime.drawHunterHandWeapon({}, f.state, f.loadout, bank, { facing: 1 }, appearance);
  assert.equal(runtime.draws.at(-1).image.id, "dek-razor-grass-whip-coiled-neca");
  f.loadout.weaponIds[1] = "rifle"; f.state.player.climbing = false; f.state.player.aimAngle = 0.6;
  const frame = m.solveHunterRig({ pose: "idle", facing: -1, phase: 0,
    aimAngle: 0.6, handAimAngle: 0.6 });
  runtime.drawHunterHandWeapon({}, f.state, f.loadout, bank, frame, appearance);
  const draw = runtime.draws.at(-1), visual = m.producedArsenalVisualFor(appearance, "rifle");
  const fit = m.producedArsenalRigPlacement(visual);
  assert.equal(draw.image.id, visual.id); assert.equal(draw.bone, "handFront");
  assert.deepEqual(plain(draw.options.placement), fit.placement);
  assert.deepEqual(plain(draw.options.registration), m.multiplyAffine(m.producedArsenalAimRegistration(
    m.relativeBoneMatrix(frame, bindFrame, "handFront"), 0.6, fit.pivot), fit.registration));
  assert.equal(draw.options.pieceTint, undefined); assert.equal(draw.options.chromatics, undefined);
  assert.ok(!draw.image.id.includes("bow"));
});

test("new melee families enter the real melee runtime and the whip restrains only after contact", () => {
  for (const weaponId of ["polearm", "sword", "heavy-melee", "hook", "whip", "rifle"]) {
    const runtime = nativeRuntime(), f = fixture(weaponId);
    runtime.playerMelee(f.state, f.mission, f.loadout, f.inventory);
    assert.equal(f.state.player.melee.profile.weaponId, weaponId === "rifle" ? "wristblades" : weaponId);
    assert.equal(f.state.player.melee.phase, "startup");
  }
  for (const hit of [false, true]) {
    const runtime = nativeRuntime(), f = fixture("whip");
    const enemy = prey("target", hit ? 390 : 1400, 380); f.state.enemies = [enemy];
    runtime.playerMelee(f.state, f.mission, f.loadout, f.inventory);
    assert.equal(enemy.restrainedUntil, 0);
    runtime.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001);
    assert.equal(runtime.hits.length, hit ? 1 : 0);
    assert.equal(enemy.restrainedUntil, hit ? 10.25 : 0);
    if (hit) {
      runtime.updatePlayerMeleeCombat(f.state, f.mission, 0.001);
      assert.equal(runtime.hits.length, 1, "one active action applies its impact once");
    }
  }
});

test("the energy rifle charges, fires beyond the hand, spends its real energy and never uses a caster lock", () => {
  const runtime = nativeRuntime(), f = fixture("energy-rifle");
  const input = { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: { x: 700, y: 50 } };
  runtime.updateAimState(f.state, input, f.loadout, 1.3, f.inventory, { biomaskId: "jungle" });
  assert.equal(f.state.player.weaponChargeSeconds, 1.3);
  assert.equal(f.state.plasmaLock, null);
  f.state.plasmaLock = { progress: 1, point: { x: 100, y: -400 } };
  f.state.player.aimAngle = 0;
  const attack = m.resolveHunterWeaponAttack("energy-rifle", m.effectiveWeaponStats("energy-rifle", 0), 1.3);
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
  assert.equal(f.state.projectiles.length, 1);
  const shot = f.state.projectiles[0];
  const hand = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, handAimAngle: 0, aimAngle: 0 }).anchors.handGrip;
  assert.ok(Math.hypot(shot.x - hand.x, shot.y - hand.y) > 3);
  assert.equal(shot.velocityY, 0, "a shoulder lock never redirects a rifle shot");
  assert.equal(shot.splashRadius, 68); assert.equal(shot.damage, attack.damage);
  assert.equal(f.state.player.energy, 100 - attack.energyCost);
  assert.equal(f.state.player.weaponChargeSeconds, 0);
  assert.equal(runtime.sounds.at(-1), "plasma");
  assert.ok(runtime.messages.includes("Fusil énergétique : charge maximale."));
  const blocked = fixture("energy-rifle"); blocked.state.energyWeaponsLocked = true;
  runtime.updateAimState(blocked.state, input, blocked.loadout, 1.3, blocked.inventory, {});
  runtime.playerWeapon(blocked.state, blocked.mission, blocked.loadout, blocked.inventory);
  assert.equal(blocked.state.player.weaponChargeSeconds, 0);
  assert.equal(blocked.state.projectiles.length, 0); assert.equal(blocked.state.player.energy, 100);
  const kinetic = fixture("rifle");
  runtime.updateAimState(kinetic.state, input, kinetic.loadout, 2, kinetic.inventory, {});
  assert.equal(kinetic.state.player.weaponChargeSeconds, 0);
  runtime.playerWeapon(kinetic.state, kinetic.mission, kinetic.loadout, kinetic.inventory);
  assert.equal(kinetic.state.player.weaponAmmo[1], 23); assert.equal(kinetic.state.player.energy, 100);
  assert.equal(kinetic.state.projectiles[0].recovery, "none");
});

test("LOT16 PHG bow keeps its charge and the handheld caster fires immediately through their actual resource and hit paths", () => {
  for (const [id, weaponId] of [["yautja-bow-phg", "yautja-bow"], ["handheld-plasma-caster-phg", "energy-rifle"]]) {
    for (const facing of [-1, 1]) {
      const runtime = nativeRuntime(), f = fixture(weaponId);
      const appearance = { producedArsenalSelections: { [weaponId]: id } };
      const visual = m.producedArsenalVisualFor(appearance, weaponId);
      const bank = { hunterProducedArsenal: {}, hunterWeapons: { arrow: null } }, requests = [];
      runtime.queueProducedArsenalRuntime(appearance, f.loadout, bank, (path, assign) => requests.push({ path, assign }));
      assert.deepEqual(requests.map(request => request.path), [visual.src]);
      requests[0].assign({ src: visual.src, naturalWidth: visual.width, naturalHeight: visual.height });
      f.state.player.facing = facing;
      f.state.player.aimAngle = facing > 0 ? 0 : Math.PI;
      const input = { held: new Set(["aim"]), gamepadHeld: new Set(),
        pointerScreen: { x: f.state.player.x + facing * 400, y: f.state.player.y + 40 } };
      runtime.updateAimState(f.state, input, f.loadout, 1.3, f.inventory, appearance);
      assert.equal(f.state.player.weaponChargeSeconds, weaponId === "yautja-bow" ? 1.3 : 0, id);
      assert.equal(f.state.plasmaLock, null);
      // Use a horizontal lane for the collision check; the separate real
      // DOM/Canvas aim suite exercises arbitrary targets and native muzzles.
      f.state.player.aimAngle = facing > 0 ? 0 : Math.PI;
      const frame = m.solveHunterRig({ pose: "idle", phase: 0, facing,
        handAimAngle: f.state.player.aimAngle, aimAngle: f.state.player.aimAngle });
      runtime.drawHunterHandWeapon({}, f.state, f.loadout, bank, frame, appearance);
      assert.ok(runtime.draws.some(draw => draw.image.src === visual.src), id);
      const attack = m.resolveWeaponModelAttack(weaponId, m.effectiveWeaponStats(weaponId, 0), 1.3, id);
      const initialAmmo = f.state.player.weaponAmmo[1];
      runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
      assert.equal(f.state.projectiles.length, 1, id);
      const shot = f.state.projectiles[0];
      assert.equal(shot.weaponId, weaponId);
      assert.equal(shot.damage, attack.damage);
      assert.equal(f.state.player.energy, 100 - attack.energyCost);
      assert.equal(f.state.player.stamina, 100 - attack.staminaCost);
      assert.equal(f.state.player.weaponAmmo[1], initialAmmo - attack.ammoCost);
      assert.equal(f.state.player.weaponCooldown, attack.cooldownSeconds);
      assert.equal(f.state.player.weaponChargeSeconds, 0);
      runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
      assert.equal(f.state.projectiles.length, 1, "cooldown prevents a second free shot");
      f.state.enemies = weaponId === "yautja-bow"
        ? [prey("lot16-near", shot.x + facing * 45 - 5, shot.y - 10),
          prey("lot16-far", shot.x + facing * 75 - 5, shot.y - 10)]
        : [prey("lot16-target", shot.x + facing * 70 - 5, shot.y - 10)];
      runtime.updateProjectiles(f.state, f.mission, .1);
      assert.equal(runtime.hits.length, weaponId === "yautja-bow" ? 2 : 1, id);
      for (const hit of runtime.hits) assert.equal(hit.damage, attack.damage);
      if (weaponId === "yautja-bow") {
        assert.equal(shot.hitEnemyIds.length, 2, "the existing fully charged arrow pierces two targets");
        assert.equal(shot.spentPickup, true, "the real arrow becomes a recoverable pickup");
        f.state.player.x = shot.x - f.state.player.width / 2;
        f.state.player.y = shot.y - f.state.player.height / 2;
        runtime.updateProjectiles(f.state, f.mission, 1 / 60);
        assert.equal(f.state.player.weaponAmmo[1], initialAmmo);
        assert.equal(f.state.projectiles.length, 0);
        assert.ok(runtime.messages.includes("Flèche Yautja récupérée."));
        runtime.updateProjectiles(f.state, f.mission, 1 / 60);
        assert.equal(f.state.player.weaponAmmo[1], initialAmmo, "one arrow is restored only once");
      } else {
        assert.equal(shot.splashRadius, attack.splashRadius);
        assert.equal(f.state.projectiles.length, 0, "an energy shot never becomes a weapon pickup");
      }
    }
    const blocked = fixture(weaponId), runtime = nativeRuntime();
    if (weaponId === "yautja-bow") blocked.state.player.weaponAmmo[1] = 0;
    else blocked.state.energyWeaponsLocked = true;
    runtime.playerWeapon(blocked.state, blocked.mission, blocked.loadout, blocked.inventory,
      { producedArsenalSelections: { [weaponId]: id } });
    assert.equal(blocked.state.projectiles.length, 0, id);
    assert.equal(blocked.state.player.energy, 100);
    assert.equal(blocked.state.player.stamina, 100);
    assert.equal(blocked.state.player.weaponCooldown, 0);
  }
});

test("the hook flies without disc steering, pulls only the struck prey, and restores exactly one charge", () => {
  const runtime = nativeRuntime(), f = fixture("grappling-hook");
  Object.assign(f.state.player, { x: 300, y: 40, height: 40, aimAngle: Math.PI / 2, weaponAmmo: [-1, 0] });
  const shot = projectile("grappling-hook"); f.state.projectiles = [shot];
  runtime.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(shot.y, 50); assert.equal(shot.velocityY, 0, "aiming cannot steer a grapple");
  const target = prey("grappled", 30), other = prey("on-return", 190); f.state.enemies = [target, other];
  runtime.updateProjectiles(f.state, f.mission, 1 / 30);
  assert.equal(target.restrainedUntil, 11.1);
  assert.equal(target.knockbackVelocityX, 240);
  assert.equal(shot.returning, true); assert.equal(runtime.hits.length, 1);
  assert.equal(other.restrainedUntil, 0);
  for (let frame = 0; frame < 60 && f.state.projectiles.length; frame++) runtime.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.weaponAmmo[1], 1);
  assert.equal(runtime.hits.length, 1, "the returning rope does not hit another prey");
  assert.ok(runtime.messages.includes("Grappin revenu en main."));
  runtime.updateProjectiles(f.state, f.mission, 1 / 60);
  assert.equal(f.state.player.weaponAmmo[1], 1);
});

test("the Assassin cannon consumes energy once, respects cooldown across slot changes, and hits through the real collision path", () => {
  const runtime = nativeRuntime(), f = fixture("wrist-cannon");
  const attack = m.resolveHunterWeaponAttack("wrist-cannon", m.effectiveWeaponStats("wrist-cannon", 0), 2);
  const appearance = { bodyMorphId: "super", producedArsenalSelections: { "wrist-cannon": "assassin-wrist-cannon-neca" } };
  f.state.plasmaLock = { progress: 1, point: { x: 0, y: -400 } };
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.projectiles.length, 1);
  const shot = f.state.projectiles[0];
  assert.equal(shot.weaponId, "wrist-cannon");
  assert.equal(shot.velocityY, 0, "a shoulder lock never redirects a wrist shot");
  assert.equal(f.state.player.energy, 100 - attack.energyCost);
  assert.equal(f.state.player.weaponAmmo[1], -1);
  assert.equal(f.state.player.weaponCooldown, attack.cooldownSeconds);
  assert.equal(f.state.player.wristCannonFirePoseSeconds, 0.18);
  runtime.selectWeaponSlot(f.state, f.loadout, 0);
  runtime.selectWeaponSlot(f.state, f.loadout, 1);
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.projectiles.length, 1, "switching slots does not reload or clear cooldown");
  assert.equal(f.state.player.energy, 100 - attack.energyCost);
  f.state.enemies = [prey("hit-by-wrist-cannon", shot.x + 70, shot.y - 10)];
  runtime.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(runtime.hits.length, 1);
  assert.equal(runtime.hits[0].damage, attack.damage);
  assert.equal(f.state.projectiles.length, 0, "the consumed energy shot never becomes a weapon pickup");
});

test("wrist shots respect jamming, energy and occupied-arm states without charging or acquiring shoulder lock", () => {
  for (const block of ["jammed", "empty-energy", "climb", "extract", "boarding", "melee", "treatment"]) {
    const runtime = nativeRuntime(), f = fixture("wrist-cannon");
    if (block === "jammed") f.state.energyWeaponsLocked = true;
    if (block === "empty-energy") f.state.player.energy = 0;
    if (block === "climb") f.state.player.climbing = true;
    if (block === "extract") f.state.trophyExtracting = true;
    if (block === "boarding") f.state.dropShip = { phase: "boarding" };
    if (block === "melee") f.state.player.melee.phase = "active";
    if (block === "treatment") f.state.player.medicompTreatment = { interrupted: false };
    const energy = f.state.player.energy;
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
    assert.equal(f.state.projectiles.length, 0, block);
    assert.equal(f.state.player.energy, energy, block);
    assert.equal(f.state.player.weaponCooldown, 0, block);
  }
  const runtime = nativeRuntime(), f = fixture("wrist-cannon");
  runtime.updateAimState(f.state, { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: { x: 800, y: 120 } },
    f.loadout, 2, f.inventory, { bodyMorphId: "classic" });
  assert.equal(f.state.player.weaponChargeSeconds, 0);
  assert.equal(f.state.plasmaLock, null);
  assert.equal(runtime.rigAimAngles.at(-1), undefined, "wrist targeting never uses the two-arm hand solver");
});

test("a wall stops the grapple before its control effect and manual recall preserves ammunition", () => {
  const runtime = nativeRuntime(), f = fixture("grappling-hook");
  const target = prey("behind-wall", 80); f.state.enemies = [target];
  f.state.world.covers = [{ id: "wall", x: 35, y: 0, width: 4, height: 100, protection: 1, destructible: false }];
  const shot = projectile("grappling-hook"); f.state.projectiles = [shot];
  runtime.updateProjectiles(f.state, f.mission, 1 / 6);
  assert.equal(runtime.hits.length, 0); assert.equal(target.restrainedUntil, 0); assert.equal(shot.returning, true);
  assert.ok(shot.x < 35);
  const recalled = fixture("grappling-hook");
  recalled.state.player.weaponAmmo[1] = 0; recalled.state.player.weaponCooldown = 2;
  recalled.state.projectiles = [projectile("grappling-hook")];
  runtime.playerWeapon(recalled.state, recalled.mission, recalled.loadout, recalled.inventory);
  assert.equal(recalled.state.projectiles.length, 1); assert.equal(recalled.state.projectiles[0].returning, true);
  assert.equal(recalled.state.player.weaponAmmo[1], 0); assert.equal(recalled.state.player.weaponCooldown, 2);
  assert.ok(runtime.messages.includes("Rappel du grappin."));
});

test("spear and shuriken become physical pickups while rifle rounds are consumed", () => {
  for (const id of ["spear-gun", "shuriken", "rifle"]) {
    const runtime = nativeRuntime(), f = fixture(id), shot = projectile(id, { maxTargetHits: 1 });
    f.state.player.weaponAmmo[1] -= 1;
    f.state.projectiles = [shot]; f.state.enemies = [prey("hit", 40)];
    runtime.updateProjectiles(f.state, f.mission, 0.1);
    if (id === "rifle") { assert.equal(f.state.projectiles.length, 0); continue; }
    assert.equal(shot.spentPickup, true); assert.equal(shot.damage, 0);
    Object.assign(f.state.player, { x: shot.x - 10, y: shot.y - 20 });
    runtime.updateProjectiles(f.state, f.mission, 1 / 60);
    assert.equal(f.state.projectiles.length, 0);
    assert.equal(f.state.player.weaponAmmo[1], m.WEAPON_BY_ID[id].ammo);
    assert.ok(runtime.messages.at(-1).includes(id === "shuriken" ? "Shuriken" : "fusil-lance"));
  }
});

test("charged energy-rifle splash uses the real cover-aware collision path", () => {
  for (const blocked of [false, true]) {
    const runtime = nativeRuntime(), f = fixture("energy-rifle");
    const direct = prey("direct", 25), nearby = prey("nearby", 60);
    f.state.enemies = [direct, nearby];
    if (blocked) f.state.world.covers = [{ id: "cover", x: 45, y: 0, width: 5, height: 100, protection: 1, destructible: false }];
    f.state.projectiles = [projectile("energy-rifle", { damage: 100, splashRadius: 68 })];
    runtime.updateProjectiles(f.state, f.mission, 0.1);
    assert.ok(runtime.hits.some(hit => hit.id === "direct" && hit.damage === 100));
    const splash = runtime.hits.find(hit => hit.id === "nearby");
    if (blocked) assert.ok(!splash || splash.damage <= 2.5);
    else assert.equal(splash.damage, 45);
  }
});

test("native thrown sprites retain their art while the Jungle muzzle flash never becomes a projectile sprite", () => {
  const runtime = nativeRuntime(), f = fixture("shuriken");
  const commands = [];
  const context = Object.fromEntries(["save", "restore", "translate", "rotate", "scale", "transform", "beginPath", "moveTo", "lineTo", "stroke", "arc", "fill", "drawImage"]
    .map(name => [name, (...args) => commands.push([name, ...args])]));
  const bank = { hunterProducedArsenal: Object.fromEntries(m.PRODUCED_ARSENAL_ASSETS.map(asset => [asset.id, { id: asset.id }])) };
  runtime.drawHunterProjectile(context, f.state, {}, bank, projectile("shuriken"));
  assert.equal(commands.find(command => command[0] === "drawImage")[1].id, "alpha-bone-shuriken");
  commands.length = 0;
  runtime.drawHunterProjectile(context, f.state, { producedArsenalSelections: { "plasma-caster": "jungle-plasmacaster" } }, bank, projectile("plasma-caster"));
  assert.equal(commands.filter(command => command[0] === "drawImage").length, 0);
  assert.ok(commands.some(command => command[0] === "arc"), "the existing plasma projectile keeps its own flight presentation");
  commands.length = 0;
  runtime.drawHunterProjectile(context, f.state, {}, bank, projectile("rifle"));
  assert.equal(commands.filter(command => command[0] === "drawImage").length, 0);
  assert.ok(commands.some(command => command[0] === "lineTo"));
});

test("V258 Jungle muzzle receipt follows a real admitted shot, exact loaded cannon, pause and 140ms simulation time", () => {
  const runtime = nativeRuntime(), f = fixture("plasma-caster");
  const appearance = { producedArsenalSelections: { "plasma-caster": "jungle-plasmacaster" } };
  const profile = m.hunterCasterMuzzleProfileV256(appearance);
  assert.ok(profile);
  const images = Object.fromEntries([profile.cannon, profile.effect].map(v => [v.id, { naturalWidth: v.width, naturalHeight: v.height }]));
  const frame = m.solveHunterRig({ pose: "idle", facing: 1, aimAngle: 0 });
  const flash = (now = f.state.elapsed, bank = images) => m.hunterCasterMuzzleLayerV256(f.state.player, appearance, frame, now, bank);
  assert.equal(flash(), null, "selection and loaded textures cannot create a shot");
  const energyBefore = f.state.player.energy;
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.projectiles.length, 1);
  assert.ok(f.state.player.energy < energyBefore);
  const initial = flash();
  assert.ok(initial); assert.equal(initial.alpha, 1);
  assert.ok(Math.hypot(initial.muzzle.x - f.state.projectiles[0].x, initial.muzzle.y - f.state.projectiles[0].y) < 1e-8,
    "projectile origin and retained source flash share the rendered cannon mouth");
  assert.equal(flash(f.state.elapsed, { [profile.effect.id]: images[profile.effect.id] }), null);
  assert.equal(flash(f.state.elapsed, { ...images, [profile.cannon.id]: { naturalWidth: 1, naturalHeight: 1 } }), null);
  assert.equal(flash(f.state.elapsed, { ...images, [profile.effect.id]: { naturalWidth: profile.effect.width, naturalHeight: 1 } }), null);
  f.state.paused = true;
  assert.deepEqual(flash(), initial, "unchanged simulation time freezes the flash without a wall-clock timer");
  assert.ok(Math.abs(flash(f.state.elapsed + .07).alpha - .5) < 1e-9);
  assert.equal(flash(f.state.elapsed + .141), null);
  assert.equal(flash(f.state.elapsed - .001), null);
  assert.equal(m.hunterCasterMuzzleLayerV256({}, appearance, frame, f.state.elapsed, images), null,
    "a restored actor cannot replay a previous actor's shot");
});

test("V258 rejected plasma actions and unadmitted City selection create no muzzle flash", () => {
  const appearance = { producedArsenalSelections: { "plasma-caster": "jungle-plasmacaster" } };
  const profile = m.hunterCasterMuzzleProfileV256(appearance);
  const images = Object.fromEntries([profile.cannon, profile.effect].map(v => [v.id, { naturalWidth: v.width, naturalHeight: v.height }]));
  const frame = m.solveHunterRig({ pose: "idle", facing: 1 });
  for (const [label, block] of [
    ["empty energy", state => { state.player.energy = 0; }],
    ["jammed", state => { state.energyWeaponsLocked = true; }],
    ["cooldown", state => { state.player.weaponCooldown = 1; }],
    ["dead", state => { state.phase = "dead"; }],
    ["finished", state => { state.phase = "finished"; }],
  ]) {
    const runtime = nativeRuntime(), f = fixture("plasma-caster"); block(f.state);
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.equal(f.state.projectiles.length, 0, label);
    assert.equal(m.hunterCasterMuzzleLayerV256(f.state.player, appearance, frame, f.state.elapsed, images), null, label);
  }
  const owner = {};
  m.recordHunterCasterShotV256(owner, appearance, "combistick", 10, 0);
  assert.equal(m.hunterCasterMuzzleLayerV256(owner, appearance, frame, 10, images), null);
  const city = { producedArsenalSelections: { "plasma-caster": "city-plasmacaster" } };
  assert.equal(m.hunterCasterMuzzleProfileV256(city), null, "an absent exact owner cannot borrow the Jungle fallback");
  assert.equal(m.CASTER_MUZZLE_V256.city.admission, null);
  assert.equal(m.CASTER_MUZZLE_V256.city.acceptedCandidates, 0);
  assert.equal(m.qualifyHunterCasterMuzzleV256(m.selectedProducedArsenal(appearance, "plasma-caster"), null), null);
});

test("the actual rifle action empties a magazine, reloads from its remaining supply and cancels reload on a slot change", () => {
  const runtime = nativeRuntime(), f = fixture("rifle");
  const appearance = { producedArsenalSelections: { rifle: "broken-tusk-rifle-neca" } };
  for (let shot = 0; shot < 4; shot++) {
    f.state.player.weaponCooldown = 0;
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  }
  assert.equal(f.state.projectiles.length, 4); assert.equal(f.state.player.weaponAmmo[1], 20);
  f.state.player.weaponCooldown = 0;
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.projectiles.length, 4); assert.equal(f.state.player.weaponAmmo[1], 20);
  assert.ok(runtime.messages.at(-1).includes("Rechargement engagé"));
  assert.equal(f.state.player.weaponMechanics.models["broken-tusk-rifle-neca"].reloadRemainingSeconds, 1.8);
  runtime.selectWeaponSlot(f.state, f.loadout, 0, appearance);
  assert.equal(f.state.player.weaponMechanics.models["broken-tusk-rifle-neca"].reloadRemainingSeconds, 0);
  runtime.selectWeaponSlot(f.state, f.loadout, 1, appearance);
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  f.state.player.weaponMechanics = m.tickWeaponMechanics(f.state.player.weaponMechanics, 1.8,
    { "broken-tusk-rifle-neca": 20 });
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.projectiles.length, 5); assert.equal(f.state.player.weaponAmmo[1], 19);
});

test("the actual wrist cannon refuses an overheated shot without consuming energy or resetting heat on a switch", () => {
  const runtime = nativeRuntime(), f = fixture("wrist-cannon");
  for (let shot = 0; shot < 4; shot++) {
    f.state.player.weaponCooldown = 0;
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
  }
  assert.equal(f.state.projectiles.length, 4);
  const energy = f.state.player.energy;
  f.state.player.weaponCooldown = 0;
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
  assert.equal(f.state.projectiles.length, 4); assert.equal(f.state.player.energy, energy);
  assert.match(runtime.messages.at(-1), /surchauffe/);
  runtime.selectWeaponSlot(f.state, f.loadout, 0);
  runtime.selectWeaponSlot(f.state, f.loadout, 1);
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
  assert.equal(f.state.projectiles.length, 4);
  f.state.player.weaponMechanics = m.tickWeaponMechanics(f.state.player.weaponMechanics, 3);
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
  assert.equal(f.state.projectiles.length, 5); assert.ok(f.state.player.energy < energy);
});

test("the actual shield action creates only a timed guard and the articulated arm only accelerates caster acquisition", () => {
  const runtime = nativeRuntime({ allowPlasmaLock: true }), shield = fixture("wrist-shield");
  runtime.playerWeapon(shield.state, shield.mission, shield.loadout, shield.inventory);
  assert.equal(shield.state.projectiles.length, 0);
  assert.equal(shield.state.player.weaponMechanics.shieldRemainingSeconds, 1.4);
  assert.equal(shield.state.player.energy, 96); assert.equal(shield.state.player.stamina, 95);
  runtime.selectWeaponSlot(shield.state, shield.loadout, 0);
  assert.equal(shield.state.player.weaponMechanics.shieldRemainingSeconds, 0);

  const arm = fixture("plasma-caster");
  arm.loadout.weaponIds = ["articulated-arm", "plasma-caster"];
  arm.state.player.activeWeaponSlot = 0;
  runtime.playerWeapon(arm.state, arm.mission, arm.loadout, arm.inventory);
  assert.equal(arm.state.projectiles.length, 0); assert.equal(arm.state.player.energy, 97);
  assert.equal(arm.state.player.weaponMechanics.stabilizerRemainingSeconds, 8);
  runtime.selectWeaponSlot(arm.state, arm.loadout, 1);
  assert.equal(arm.state.player.weaponMechanics.stabilizerRemainingSeconds, 8);
  arm.state.player.weaponCooldown = 0;
  const normal = fixture("plasma-caster");
  const target = { ...prey("lock", 500, 140), width: 70, height: 100 };
  normal.state.enemies = [{ ...target }]; arm.state.enemies = [{ ...target }];
  const input = { held: new Set(["aim"]), gamepadHeld: new Set(), pointerScreen: { x: 535, y: 180 } };
  runtime.updateAimState(normal.state, input, normal.loadout, 0.1, normal.inventory, { biomaskId: "jungle" });
  runtime.updateAimState(arm.state, input, arm.loadout, 0.1, arm.inventory, { biomaskId: "jungle" });
  assert.ok(normal.state.plasmaLock?.progress > 0);
  assert.ok(arm.state.plasmaLock.progress > normal.state.plasmaLock.progress);
});

test("deferred burst projectiles cannot hit during their delay or paused time", () => {
  const runtime = nativeRuntime(), f = fixture("rifle");
  const shot = projectile("rifle", { x: 0, y: 50, launchDelaySeconds: 0.16 });
  f.state.projectiles = [shot]; f.state.enemies = [prey("delayed-target", 30)];
  runtime.updateProjectiles(f.state, f.mission, 0);
  assert.equal(shot.launchDelaySeconds, 0.16); assert.equal(runtime.hits.length, 0);
  runtime.updateProjectiles(f.state, f.mission, 0.1);
  assert.equal(runtime.hits.length, 0); assert.equal(shot.x, 0);
  runtime.updateProjectiles(f.state, f.mission, 0.11);
  assert.equal(runtime.hits.length, 1); assert.equal(f.state.projectiles.length, 0);
  const cancelled = projectile("rifle", { launchDelaySeconds: 0.1 });
  f.state.projectiles = [cancelled]; f.state.phase = "dead";
  runtime.updateProjectiles(f.state, f.mission, 0.02);
  assert.equal(f.state.projectiles.length, 0);
});

test("real shield impacts reduce frontal damage, leave rear and area damage intact, and overload against limited energy", () => {
  for (const [incomingX, reserve, health, energy, guard] of [
    [500, 100, 95, 78, true], [100, 100, 50, 96, true], [undefined, 100, 50, 96, true], [500, 8, 60, 0, false],
  ]) {
    const runtime = nativeRuntime(), f = fixture("wrist-shield");
    f.state.player.energy = reserve;
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory);
    runtime.hurtPlayer(f.state, 50, f.mission, incomingX);
    assert.equal(f.state.player.health, health);
    assert.equal(f.state.player.energy, energy);
    assert.equal(f.state.damageTaken, 100 - health);
    assert.equal(f.state.player.weaponMechanics.shieldRemainingSeconds > 0, guard);
  }
});

test("native scouts retain only temporary visible observations, pause, and distinguish Falconer return from disposable Witch recall", () => {
  for (const kind of ["falconer-drone", "witch-scout-drone-phg"]) {
    const runtime = nativeRuntime(), f = fixture("recon-drone");
    const appearance = { producedArsenalSelections: { "recon-drone": kind } };
    const active = () => f.state.player.weaponMechanics.scoutsV1[kind];
    const advance = seconds => {
      for (let frame = 0; frame < Math.ceil(seconds * 60); frame++) {
        runtime.updateReconDrone(f.state, f.loadout, appearance, 1 / 60);
      }
    };
    const visible = prey("visible", 500, 300), covered = prey("covered", 600, 300),
      walled = prey("wall", 400, 100), far = prey("far", 1300, 300), dead = { ...prey("dead", 510, 300), alive: false };
    f.state.enemies = [visible, covered, walled, far, dead];
    // Both sides of the physical deployment path are occluded consistently;
    // a brief sighting while the drone flies out would legitimately be retained.
    f.state.world.covers = [{ id: "pillar", x: 550, y: -1200, width: 24, height: 1900, protection: 1 }];
    f.state.world.platforms = [{ id: "wall", x: 0, y: 230, width: 550, height: 20, collision: "solid" }];
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.energy, 82);
    assert.equal(active().phase, "deploying", kind);
    assert.equal(active().deploymentSerial, 1, kind);
    assert.equal(active().charges, kind === "witch-scout-drone-phg" ? 1 : 0, kind);
    runtime.updateReconDrone(f.state, f.loadout, appearance, 0);
    assert.equal(active().observations.length, 0);
    advance(2);
    const observed = active().observations.find(entry => entry.targetId === visible.id);
    assert.ok(observed, `${kind} records the visible prey`);
    assert.equal(observed.x, visible.x + visible.width / 2);
    assert.equal(observed.y, visible.y + visible.height / 2);
    assert.ok(observed.observedAt <= active().elapsedSeconds && observed.expiresAt > active().elapsedSeconds);
    for (const enemy of [covered, walled, far, dead]) {
      assert.equal(active().observations.some(entry => entry.targetId === enemy.id), false, `${kind}: ${enemy.id}`);
    }
    for (const enemy of f.state.enemies) {
      assert.equal(enemy.scanned, undefined, `${kind} never grants a permanent scan`);
      assert.equal(enemy.health, 1000, enemy.id);
    }
    assert.equal(f.state.player.energy, 82); assert.equal(runtime.hits.length, 0);

    const newcomer = prey("newcomer", 480, 340); f.state.enemies.push(newcomer);
    const stock = active().charges, serial = active().deploymentSerial;
    runtime.selectWeaponSlot(f.state, f.loadout, 0, appearance);
    advance(2);
    assert.ok(active().observations.some(entry => entry.targetId === newcomer.id), kind);
    assert.equal(newcomer.scanned, undefined);
    assert.equal(active().charges, stock); assert.equal(active().deploymentSerial, serial);

    const lastVisible = plain(active().observations.find(entry => entry.targetId === visible.id));
    visible.x = 630;
    advance(0.2);
    assert.deepEqual(plain(active().observations.find(entry => entry.targetId === visible.id)), lastVisible,
      `${kind} preserves the last observed position behind cover`);
    f.state.paused = true;
    const paused = plain(active());
    runtime.updateReconDrone(f.state, f.loadout, appearance, 10);
    assert.deepEqual(plain(active()), paused);
    assert.equal(f.state.player.energy, 82);
    f.state.paused = false;
    advance(m.HUNT_SCOUT_PROFILES_V1[kind].observationLifetime + 0.2);
    assert.equal(active().observations.some(entry => entry.targetId === visible.id), false,
      `${kind} expires the old observation without learning the hidden position`);

    const beforeRecall = { x: active().x, y: active().y, resource: active().resource };
    runtime.issueHuntScoutCommandV1(f.state, f.mission, f.loadout, f.inventory, appearance,
      { kind, command: { type: "recall" } });
    assert.equal(active().charges, stock, "recall cannot refund a consumed unit");
    assert.equal(active().x, beforeRecall.x); assert.equal(active().y, beforeRecall.y);
    if (kind === "witch-scout-drone-phg") {
      assert.equal(active().phase, "spent");
      advance(2);
      assert.equal(active().phase, "spent"); assert.equal(active().charges, 1);
    } else {
      assert.equal(active().phase, "returning");
      advance(1 / 60);
      assert.ok(Math.hypot(active().x - beforeRecall.x, active().y - beforeRecall.y) < 5);
      advance(2);
      assert.equal(active().phase, "docked");
      assert.ok(active().resource < beforeRecall.resource, "the physical return spends the same battery");
      const battery = active().resource; advance(1);
      assert.equal(active().resource, battery, "portage never refills the technological battery");
    }
    assert.equal(f.state.projectiles.length, 0); assert.equal(runtime.hits.length, 0);

    const cancelled = fixture("recon-drone");
    runtime.playerWeapon(cancelled.state, cancelled.mission, cancelled.loadout, cancelled.inventory, appearance);
    cancelled.state.phase = "dead";
    runtime.updateReconDrone(cancelled.state, cancelled.loadout, appearance, 1 / 60);
    assert.equal(cancelled.state.player.weaponMechanics.scoutsV1[kind].phase, "landed");
  }
});

test("pause interruption cancels charge and reload without clearing heat or ammo and hunt end recalls temporary equipment", () => {
  const runtime = nativeRuntime(), f = fixture("rifle");
  const rifle = m.resolveWeaponModelGameplay("rifle", "broken-tusk-rifle-neca");
  const cannon = m.resolveWeaponModelGameplay("wrist-cannon", "assassin-wrist-cannon");
  let mechanics = m.requestWeaponMechanismFire(undefined, cannon, -1).state;
  mechanics = m.selectWeaponMechanism(mechanics, rifle, 10);
  mechanics.models[rifle.modelId].magazineRemaining = 0;
  mechanics = m.requestWeaponMechanismFire(mechanics, rifle, 10).state;
  f.state.player.weaponMechanics = mechanics; f.state.player.weaponChargeSeconds = 1.2;
  const ammo = [...f.state.player.weaponAmmo], heat = mechanics.models[cannon.modelId].heat;
  runtime.interruptPlayerWeapons(f.state);
  assert.equal(f.state.player.weaponChargeSeconds, 0);
  assert.equal(f.state.player.weaponMechanics.models[rifle.modelId].reloadRemainingSeconds, 0);
  assert.equal(f.state.player.weaponMechanics.models[rifle.modelId].magazineRemaining, 0);
  assert.equal(f.state.player.weaponMechanics.models[cannon.modelId].heat, heat);
  assert.deepEqual(f.state.player.weaponAmmo, ammo);
  const drone = fixture("recon-drone");
  runtime.playerWeapon(drone.state, drone.mission, drone.loadout, drone.inventory);
  drone.state.projectiles = [projectile("rifle", { id: 1, launchDelaySeconds: 0.1 }), projectile("rifle", { id: 2 })];
  runtime.interruptPlayerWeapons(drone.state, true);
  assert.equal(drone.state.player.weaponMechanics.droneRemainingSeconds, 0);
  assert.equal(drone.state.projectiles.length, 1); assert.equal(drone.state.projectiles[0].id, 2);
});

test("a ranged hunter extends the selected backup blades during melee startup and damages only after deployment", () => {
  const runtime = nativeRuntime(), f = fixture("plasma-caster");
  const appearance = { producedArsenalSelections: { wristblades: "alpha-wrist-blades" } };
  const blade = m.resolveWeaponModelGameplay("wristblades", "alpha-wrist-blades");
  let mechanics = m.selectWeaponMechanism(undefined, blade, -1);
  mechanics = m.selectWeaponMechanism(mechanics, m.resolveWeaponModelGameplay("plasma-caster"), -1);
  f.state.player.weaponMechanics = m.tickWeaponMechanics(mechanics, 1);
  assert.equal(f.state.player.weaponMechanics.models[blade.modelId].deployment, 0);
  f.state.enemies = [prey("close", 415, 380)];
  runtime.playerMelee(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.player.melee.phase, "startup");
  assert.equal(f.state.player.melee.profile.modelId, blade.modelId);
  assert.equal(f.state.player.melee.profile.deploymentSeconds, blade.deploySeconds);
  for (let frame = 0; frame < 20 && runtime.hits.length === 0; frame++) {
    runtime.updatePlayerWeaponMechanics(f.state, f.loadout, appearance, 0.02);
    runtime.updatePlayerMeleeCombat(f.state, f.mission, 0.02);
    if (frame < 7) assert.equal(runtime.hits.length, 0);
  }
  assert.equal(runtime.hits.length, 1);
  assert.equal(f.state.player.weaponMechanics.models[blade.modelId].deployment, 1);
  assert.equal(f.state.player.activeWeaponSlot, 1, "backup melee never changes the chosen ranged slot");
});

test("the selected Jotun gauntlet applies a sonic impact only inside its visible cone while computer gauntlets only mark", () => {
  const runtime = nativeRuntime(), f = fixture("wrist-gauntlet");
  const selected = { producedArsenalSelections: { "wrist-gauntlet": "jotun-shock-gauntlet-phg" } };
  assert.equal(m.selectedProducedArsenal(selected, "wrist-gauntlet").id, "jotun-shock-gauntlet-phg");
  Object.assign(f.state.player, { x: 0, y: 0, width: 256, height: 384 });
  const frame = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0, wristAimAngle: 0 });
  const origin = runtime.hunterWeaponProjectileOrigin(frame, "wrist-gauntlet", 0, selected);
  assert.ok(m.producedArsenalVisualFor(selected, "wrist-gauntlet").muzzle, "the sonic cone owns an inspected emitter on its master");
  const target = prey("front", origin.x + 80, origin.y - 10), rear = prey("rear", origin.x - 80, origin.y - 10),
    outside = prey("outside", origin.x + 80, origin.y - 180), blocked = prey("blocked", origin.x + 240, origin.y - 10),
    far = prey("far", origin.x + 320, origin.y - 10);
  f.state.world.covers = [{ id: "barrier", x: origin.x + 140, y: origin.y - 100, width: 30, height: 200, protection: 1 }];
  f.state.enemies = [target, rear, outside, blocked, far];
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, selected);
  assert.equal(f.state.projectiles.length, 0); assert.equal(f.state.player.energy, 86);
  assert.ok(target.health < 1000); assert.ok(target.restrainedUntil > f.state.elapsed);
  assert.equal(target.pendingAttackId, null); assert.equal(target.telegraph, 0);
  assert.ok(target.knockbackVelocityX > 0, "the impact pushes away from the hunter");
  for (const enemy of [rear, outside, blocked, far]) { assert.equal(enemy.health, 1000); assert.equal(enemy.restrainedUntil, 0); }
  assert.equal(f.state.player.weaponMechanics.models["jotun-shock-gauntlet-phg"].heat, 30);
  const computer = fixture("wrist-gauntlet"), scanned = prey("marked", 500, 385);
  computer.state.enemies = [scanned];
  runtime.playerWeapon(computer.state, computer.mission, computer.loadout, computer.inventory,
    { producedArsenalSelections: { "wrist-gauntlet": "jungle-wrist-gauntlet" } });
  assert.equal(scanned.scanned, true); assert.equal(scanned.health, 1000); assert.equal(scanned.restrainedUntil, 0);
  assert.equal(computer.state.projectiles.length, 0);
  for (const block of ["climbing", "trophyExtracting"]) {
    const occupied = fixture("wrist-gauntlet");
    if (block === "climbing") occupied.state.player.climbing = true; else occupied.state.trophyExtracting = true;
    runtime.playerWeapon(occupied.state, occupied.mission, occupied.loadout, occupied.inventory, selected);
    assert.equal(occupied.state.player.energy, 100, "an occupied sonic forearm cannot discharge");
    assert.equal(occupied.state.player.weaponCooldown, 0);
  }
});

test("the delivered Feral gauntlet marks only its two nearest visible in-cone targets with its authored support costs", () => {
  const runtime = nativeRuntime(), f = fixture("wrist-gauntlet"), modelId = "feral-gauntlet-neca";
  const appearance = { producedArsenalSelections: { "wrist-gauntlet": modelId } };
  assert.equal(m.selectedProducedArsenal(appearance, "wrist-gauntlet").id, modelId, "the real installed catalogue selects Feral");
  assert.ok(m.MODULAR_WEAPON_KITS.some(kit => kit.modelId === modelId), "the profile belongs to a delivered native kit");
  const profile = m.resolveWeaponModelGameplay("wrist-gauntlet", modelId);
  const attack = m.resolveWeaponModelAttack("wrist-gauntlet", m.effectiveWeaponStats("wrist-gauntlet", 0), 0, modelId);
  assert.equal(profile.mechanism, "targeting");
  assert.deepEqual([attack.rangePx, attack.energyCost, attack.cooldownSeconds, attack.maxTargetHits], [248, 11.9, 2.16, 2]);
  assert.deepEqual(m.weaponModelImpactControl("wrist-gauntlet", modelId), { restrainSeconds: 0, pullSpeedPx: 0, pushSpeedPx: 0 });
  assert.equal(profile.bleeding, null); assert.equal(profile.heatPerUse, 0);
  const origin = { x: f.state.player.x + f.state.player.width / 2, y: f.state.player.y + f.state.player.height * 0.4 };
  const target = (id, x, y = 0) => ({ ...prey(id, origin.x + x - 5, origin.y + y - 10), scanned: false });
  const nearest = target("nearest-visible", 90), second = target("second-visible", 130, 5), third = target("third-visible", 160),
    wall = target("nearer-behind-wall", 35, 20), cover = target("nearer-behind-cover", 50, -30),
    rear = target("behind-hunter", -30), outside = target("outside-cone", 10, -80), far = target("out-of-range", 249),
    dead = { ...target("dead", 20), alive: false }, inactive = { ...target("inactive", 25), active: false };
  f.state.world.platforms = [{ id: "scan-wall", x: origin.x + 17, y: origin.y + 5, width: 3, height: 20, collision: "solid" }];
  f.state.world.covers = [{ id: "scan-cover", x: origin.x + 25, y: origin.y - 22, width: 3, height: 12, protection: 1 }];
  f.state.enemies = [third, far, second, wall, rear, nearest, cover, outside, dead, inactive];
  const before = new Map(f.state.enemies.map(enemy => [enemy.id, plain(enemy)]));
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.deepEqual(f.state.enemies.filter(enemy => enemy.scanned).map(enemy => enemy.id).sort(), [nearest.id, second.id]);
  assert.equal(f.state.player.energy, 88.1); assert.equal(f.state.player.weaponCooldown, 2.16);
  assert.equal(f.state.player.weaponAmmo[1], -1); assert.equal(f.state.projectiles.length, 0); assert.deepEqual(runtime.hits, []);
  assert.equal(f.state.player.weaponMechanics.models[modelId].heat, 0);
  assert.equal(f.state.player.weaponMechanics.shieldRemainingSeconds, 0);
  for (const enemy of f.state.enemies) {
    const { scanned, ...after } = plain(enemy), { scanned: previousScan, ...previous } = before.get(enemy.id);
    assert.deepEqual(after, previous, `${enemy.id}: targeting changes no damage, restraint, telegraph or velocity`);
  }
  runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
  assert.equal(f.state.player.energy, 88.1, "another request during cooldown cannot spend energy again");
  assert.equal(third.scanned, false, "cooldown cannot reveal an additional target");
});

test("Feral, Jungle and City targeting gauntlets respect occupied-forearm, energy, jam and cooldown gates and become usable again", () => {
  const blockers = [
    ["ritual", f => { f.state.huntRites = { operation: { action: "flay" } }; }, f => { f.state.huntRites.operation = null; }],
    ["trophy", f => { f.state.trophyExtracting = true; }, f => { f.state.trophyExtracting = false; }],
    ["victory", f => { f.state.trophyVictory = { complete: false }; }, f => { f.state.trophyVictory.complete = true; }],
    ["climbing", f => { f.state.player.climbing = true; }, f => { f.state.player.climbing = false; }],
    ["treatment", f => { f.state.player.medicompTreatment = { interrupted: false }; }, f => { f.state.player.medicompTreatment.interrupted = true; }],
    ["melee", f => { f.state.player.melee = m.requestHuntMeleeAttack(f.state.player.melee,
      { weaponId: "wristblades", damage: 30, cooldownSeconds: 0.26, reachPx: 112, maxTargetHits: 2,
        noiseLoudness: 0.5, noiseRadius: 280 }, 1).state; }, f => { f.state.player.melee = m.createHuntMeleeState(); }],
    ["parry", f => { f.state.player.melee = m.requestHuntMeleeParry(f.state.player.melee).state; }, f => { f.state.player.melee = m.createHuntMeleeState(); }],
    ["boarding", f => { f.state.dropShip = { phase: "boarding" }; }, f => { f.state.dropShip = undefined; }],
    ["dead", f => { f.state.phase = "dead"; }, f => { f.state.phase = "target"; }],
    ["finished", f => { f.state.phase = "finished"; }, f => { f.state.phase = "target"; }],
    ["energy", f => { f.state.player.energy = 0; }, f => { f.state.player.energy = 100; }],
    ["jam", f => { f.state.energyWeaponsLocked = true; }, f => { f.state.energyWeaponsLocked = false; }],
    ["cooldown", f => { f.state.player.weaponCooldown = 0.5; }, f => { f.state.player.weaponCooldown = 0; }],
  ];
  for (const modelId of ["feral-gauntlet-neca", "jungle-wrist-gauntlet", "city-wrist-gauntlet"]) for (const [label, block, release] of blockers) {
    const runtime = nativeRuntime(), f = fixture("wrist-gauntlet"), enemy = { ...prey("visible", 400, 385), scanned: false };
    const appearance = { producedArsenalSelections: { "wrist-gauntlet": modelId } };
    assert.equal(m.selectedProducedArsenal(appearance, "wrist-gauntlet").id, modelId);
    f.state.enemies = [enemy]; block(f);
    const previous = { energy: f.state.player.energy, cooldown: f.state.player.weaponCooldown, enemy: plain(enemy) };
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.equal(f.state.player.energy, previous.energy, `${modelId}:${label}: no cost while blocked`);
    assert.equal(f.state.player.weaponCooldown, previous.cooldown, `${modelId}:${label}: no new cooldown while blocked`);
    assert.deepEqual(plain(enemy), previous.enemy, `${modelId}:${label}: no targeting through the gate`);
    assert.equal(f.state.player.weaponMechanics, undefined, "a rejected request cannot create a mechanism or deploy a different power");
    release(f);
    const energy = f.state.player.energy;
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.equal(enemy.scanned, true, `${modelId}:${label}: releasing the gate restores normal control`);
    assert.ok(f.state.player.energy < energy); assert.ok(f.state.player.weaponCooldown > 0);
    assert.equal(enemy.health, 1000); assert.equal(enemy.restrainedUntil, 0); assert.equal(enemy.pendingAttackId, "attack");
    assert.equal(f.state.projectiles.length, 0); assert.deepEqual(runtime.hits, []);
  }
});

test("every delivered melee model in the modular batch applies its own identity, damage, target cap and contact control", t => {
  const entries = m.PRODUCED_ARSENAL.filter(entry => batchModels.has(entry.id) && entry.binding.kind === "weapon" &&
    m.WEAPON_BY_ID[entry.binding.id].attackType === "melee");
  assert.ok(entries.length >= 8); t.diagnostic(`${entries.length} actual installed melee models from this production batch`);
  for (const entry of entries) {
    const runtime = nativeRuntime(), family = entry.binding.id, f = fixture(family);
    const appearance = { producedArsenalSelections: { [family]: entry.id } };
    const attack = m.resolveWeaponModelAttack(family, m.effectiveWeaponStats(family, 0), 0, entry.id);
    const profile = m.resolveWeaponModelGameplay(family, entry.id);
    f.state.player.weaponAmmo[1] = m.weaponModelAmmunitionCapacity(family, entry.id, m.WEAPON_BY_ID[family].ammo) ?? -1;
    f.state.enemies = Array.from({ length: 5 }, (_, index) => prey(`contact-${index}`, 392 + index, 380));
    runtime.playerMelee(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.equal(f.state.player.melee.profile.modelId, entry.id);
    assert.equal(f.state.player.melee.profile.maxTargetHits, attack.maxTargetHits);
    runtime.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001);
    assert.equal(runtime.hits.length, Math.min(5, attack.maxTargetHits), entry.id);
    const firstSwingMultiplier = { "viking-battle-axe-phg": 0.84, "exiled-hook-war-club-phg": 0.9 }[entry.id] ?? 1;
    const expectedDamage = attack.damage * m.effectiveArmorStats(f.loadout.armorId, 0).meleeDamageMultiplier * firstSwingMultiplier;
    assert.ok(Math.abs(runtime.hits[0].damage - expectedDamage) < 1e-8, entry.id);
    assert.equal(f.state.player.weaponMechanics.models[entry.id].heat, profile.heatPerUse, entry.id);
    if (profile.pullSpeedPx > 0) {
      assert.ok(f.state.enemies[0].knockbackVelocityX < 0, entry.id);
      assert.ok(f.state.enemies[0].restrainedUntil > f.state.elapsed, entry.id);
    }
  }
});

test("the delivered Lasershot cannon launches a recoverable claw from its mount and Ancient Disc retains guided return", () => {
  for (const [id, family] of [["lasershot-assault-cannon-neca", "grappling-hook"], ["cleopatra-ancient-disc-phg", "smart-disc"]]) {
    const runtime = nativeRuntime(), f = fixture(family), appearance = { producedArsenalSelections: { [family]: id } };
    assert.equal(m.selectedProducedArsenal(appearance, family).id, id);
    const ammo = f.state.player.weaponAmmo[1];
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.equal(f.state.projectiles.length, 1, id);
    const shot = f.state.projectiles[0];
    assert.equal(shot.weaponModelId, id); assert.equal(shot.recovery, "return");
    const attack = m.resolveWeaponModelAttack(family, m.effectiveWeaponStats(family, 0), 0, id);
    assert.equal(f.state.player.energy, 100 - attack.energyCost, "the disc retains its established energy cost and the grapple its family cost");
    assert.notEqual(m.resolveWeaponModelGameplay(family, id).mechanism, "charge");
    assert.equal(f.state.player.weaponAmmo[1], ammo - 1);
    if (family === "grappling-hook") {
      const frame = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
      const origin = runtime.hunterWeaponProjectileOrigin(frame, family, 0, appearance);
      assert.ok(Math.abs(shot.x - origin.x) < 1e-8); assert.ok(Math.abs(shot.y - origin.y) < 1e-8);
      const target = prey("claw-contact", shot.x + 50, shot.y - 10); f.state.enemies = [target];
      runtime.updateProjectiles(f.state, f.mission, 0.1);
      assert.equal(runtime.hits.length, 1); assert.ok(target.restrainedUntil > f.state.elapsed);
    }
    runtime.playerWeapon(f.state, f.mission, f.loadout, f.inventory, appearance);
    assert.ok(f.state.projectiles[0].returning);
    for (let frame = 0; frame < 150 && f.state.projectiles.length; frame++) runtime.updateProjectiles(f.state, f.mission, 1 / 60);
    assert.equal(f.state.projectiles.length, 0, id);
    assert.equal(f.state.player.weaponAmmo[1], ammo, "recall restores the single paid projectile once");
  }
});
