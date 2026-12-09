import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: `
    export * from "./app/game/producedArsenal.ts";
    export * from "./app/game/hunterGoldenAngelScabbardV252.ts";
    export * from "./app/game/hunterFeralBackpackV253.ts";
    export * from "./app/game/hunterEquipmentV254.ts";
    export { WEAPONS, WEAPON_BY_ID, GEAR_BY_ID } from "./app/game/data.ts";
    export { effectiveWeaponStats, effectiveArmorStats, effectiveGearStats, createArsenalRuntime,
      useGearSlot as activateArsenalGearSlot, tickArsenalRuntime, removeGearEffect } from "./app/game/systems/arsenal.ts";
    export * from "./app/game/systems/huntSystems.ts";
    export * from "./app/game/systems/huntMeleeCombat.ts";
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
  "HUNTER_HAND_WEAPON_PIVOT", "HUNTER_GEAR_SLOT_OFFSETS", "equippedWeapon", "selectedHandWeapon",
  "producedArsenalRuntimeVisuals", "queueProducedArsenalRuntime", "drawProducedArsenalLayer",
  "drawHunterHandWeapon", "drawHunterWristCannon", "drawHunterBeltLoadout", "drawHunterProjectile", "hunterInitialMaskState", "hunterWeaponProjectileOrigin", "solveProducedWeaponAim",
  "selectWeaponSlot", "wristCannonActionBlocked", "wristCannonAimAngle",
  "playerMelee", "playerMeleeTechnique", "updatePlayerMeleeCombat", "playerWeapon", "updateAimState",
  "restoreProjectileAmmo", "settleRecoverableProjectile", "applyProducedWeaponImpactControl", "updateProjectiles",
  "nearestActiveEnemy", "trapPositionForEffect", "revealWithinEffect", "activateGearSlot", "updateHuntTraps",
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

function nativeRuntime() {
  const messages = [], sounds = [], hits = [], draws = [], rigAimAngles = [];
  const context = {
    ...m, clamp, overlaps, HUNTER_BIND_FRAME: bindFrame, VIEW_HEIGHT: 720, ACHERON_VACUUM_MISSION: "special-vacuum",
    distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    forceDecloak: state => { state.player.cloaked = false; },
    announce: (_state, message) => messages.push(message),
    queueSound: (_state, sound) => sounds.push(sound), emitNoise() {},
    recordPlasmaRestraintViolation() {},
    damageEnemy: (_state, _mission, enemy, damage, kind) => {
      hits.push({ id: enemy.id, damage, kind });
      enemy.health -= damage;
      if (enemy.health <= 0) enemy.alive = false;
    },
    hurtPlayer: (state, damage) => { state.player.health -= damage; },
    isHeld: (input, action) => input.held?.has(action) ?? false,
    stepHuntPlasmaLock() { throw new Error("a hand weapon must not acquire the shoulder-caster lock"); },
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
    trophyExtracting: false, trophyVictory: null, cameraX: 0, cameraY: 0,
    energyWeaponsLocked: false, plasmaLock: null, nextProjectileId: 1, projectiles: [],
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
    assert.equal(state.arsenal.activeEffects[0].kind, "restrain", id);
    assert.equal(state.arsenal.activeEffects[0].targetId, target.id, id);
    assert.equal(state.traps.length, 1, id);
    assert.equal(state.traps[0].kind, "netgun", id);
    runtime.activateGearSlot(state, slot);
    assert.equal(state.arsenal.slots[slot].charges, initialCharges - 1, "cooldown prevents a second charge");
    assert.equal(state.traps.length, 1, "cooldown prevents a second trap");
    runtime.updateHuntTraps(state, 1 / 60);
    assert.ok(target.restrainedUntil > state.elapsed, id);
    assert.equal(target.velocityX, 0, id);
    assert.equal(other.restrainedUntil, 0, id);
    assert.equal(target.health, 1000, "this gear immobilizes through the existing trap runtime");
    assert.equal(state.arsenal.activeEffects.length, 0, id);
    assert.equal(state.traps.length, 0, id);
    assert.deepEqual(state.player.weaponAmmo, weaponAmmo, id);
    outcomes.push({ initialCharges, cooldown: stats.cooldownSeconds, restrainedUntil: target.restrainedUntil });

    while (state.arsenal.slots[slot].charges > 0) {
      state.arsenal = m.tickArsenalRuntime(state.arsenal, stats.cooldownSeconds);
      runtime.activateGearSlot(state, slot);
      runtime.updateHuntTraps(state, 1 / 60);
    }
    state.arsenal = m.tickArsenalRuntime(state.arsenal, stats.cooldownSeconds);
    runtime.activateGearSlot(state, slot);
    assert.equal(state.arsenal.slots[slot].charges, 0, id);
    assert.equal(state.traps.length, 0, "an exhausted cosmetic model cannot create a free net");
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

test("LOT16 PHG bow and handheld caster load their native models, charge, spend resources and hit through the real hunt runtime", () => {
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
      assert.equal(f.state.player.weaponChargeSeconds, 1.3, id);
      assert.equal(f.state.plasmaLock, null);
      // Use a horizontal lane for the collision check; the separate real
      // DOM/Canvas aim suite exercises arbitrary targets and native muzzles.
      f.state.player.aimAngle = facing > 0 ? 0 : Math.PI;
      const frame = m.solveHunterRig({ pose: "idle", phase: 0, facing,
        handAimAngle: f.state.player.aimAngle, aimAngle: f.state.player.aimAngle });
      runtime.drawHunterHandWeapon({}, f.state, f.loadout, bank, frame, appearance);
      assert.ok(runtime.draws.some(draw => draw.image.src === visual.src), id);
      const attack = m.resolveHunterWeaponAttack(weaponId, m.effectiveWeaponStats(weaponId, 0), 1.3);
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

test("native thrown sprites and selected caster effects render without borrowing rifle art", () => {
  const runtime = nativeRuntime(), f = fixture("shuriken");
  const commands = [];
  const context = Object.fromEntries(["save", "restore", "translate", "rotate", "scale", "transform", "beginPath", "moveTo", "lineTo", "stroke", "arc", "fill", "drawImage"]
    .map(name => [name, (...args) => commands.push([name, ...args])]));
  const bank = { hunterProducedArsenal: Object.fromEntries(m.PRODUCED_ARSENAL_ASSETS.map(asset => [asset.id, { id: asset.id }])) };
  runtime.drawHunterProjectile(context, f.state, {}, bank, projectile("shuriken"));
  assert.equal(commands.find(command => command[0] === "drawImage")[1].id, "alpha-bone-shuriken");
  commands.length = 0;
  runtime.drawHunterProjectile(context, f.state, { producedArsenalSelections: { "plasma-caster": "jungle-plasmacaster" } }, bank, projectile("plasma-caster"));
  assert.equal(commands.find(command => command[0] === "drawImage")[1].id, "jungle-plasmacaster-blast");
  commands.length = 0;
  runtime.drawHunterProjectile(context, f.state, {}, bank, projectile("rifle"));
  assert.equal(commands.filter(command => command[0] === "drawImage").length, 0);
  assert.ok(commands.some(command => command[0] === "lineTo"));
});
