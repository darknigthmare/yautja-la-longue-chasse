import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// The live cloak balance belongs to the scene. Execute its actual handoff to
// the equipment reducer so this fixture cannot debit or credit it independently.
const scene = ts.createSourceFile("IslesModeV1.tsx",
  await readFile(new URL("../app/game/IslesModeV1.tsx", import.meta.url), "utf8"),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function sceneCallback(name) {
  const found = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name)
      found.push(node.initializer);
    ts.forEachChild(node, visit);
  }
  visit(scene);
  assert.equal(found.length, 1, name);
  return found[0].getText(scene);
}

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesEquipmentV268';
  import {mitigateIslesBiomaskHitV3} from './app/game/isles/islesBiomaskCombatV3';
  // This scenario has no mask, boarding, ride or external objectives.
  export function sceneReceipts(equipment,actor) {
    const match=null, free=null, living=null, biomask={item:null}, fieldcraft={rites:{}};
    const health=()=>100, pausedNow=false, seconds=equipment.time, shieldContacts=[];
    const unexpected=()=>{throw new Error('No mask surface or terrain interaction expected')};
    const supportGround=unexpected, lineClear=unexpected, biomaskResult=unexpected, groundBiomaskSurfaceV5=unexpected;
    let biomaskFailureInStepV3=false, observed=[];
    const subjects=()=>observed;
    const biomaskInput=${sceneCallback("biomaskInput")};
    const receiveHunterHitV3=${sceneCallback("receiveHunterHitV3")};
    return { shieldContacts, receive(amount,position) {
      observed=position?[{id:'prey',y:0,...position}]:[];
      return receiveHunterHitV3(amount,position?'prey':undefined);
    }};
  }
  export * from './app/game/systems/weaponModelGameplay';
  export {effectiveWeaponStats} from './app/game/systems/arsenal';
  export {resolveHunterWeaponAttack} from './app/game/systems/huntSystems';
  export {currentHuntMeleeAttack} from './app/game/systems/huntMeleeCombat';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const dt = 1 / 60;
const loadout = weapon => ({ armorId: "hunter", weaponIds: [weapon, "wristblades"], gearIds: ["netgun", "snare"] });
const fixture = (weapon, model, options = {}) => {
  const { armorId = "hunter", ...equipmentOptions } = options;
  const kit = { ...loadout(weapon), armorId }, state = m.createIslesEquipmentV268(kit, { ...equipmentOptions, ...(model === undefined ? {} : { modelSelections: { [weapon]: model } }) });
  return { state, input: { dt, actor: { x: 10, y: 0, z: 10, facing: 0, grounded: true }, loadout: kit, targets: [{ id: "prey", x: 10, y: 0, z: 16 }], clear: () => true, health: 100, maxHealth: 100,
    maskWorn: true, guidanceEnabled: true } };
};
function ticks(f, seconds, extra = {}) {
  const out = [];
  for (let left = seconds; left > 1e-8; left -= dt) out.push(m.stepIslesEquipmentV268(f.state, { ...f.input, ...extra, dt: Math.min(left, dt) }));
  return out;
}
const shot = (f, extra = {}) => m.stepIslesEquipmentV268(f.state, { ...f.input, firePressed: true, ...extra });
const heat = f => m.islesWeaponHeatV283(f.state, f.input.loadout.weaponIds[f.state.selected]).heat;

test("without the option the legacy state and attack remain unchanged, while selections are frozen and family checked", () => {
  const old = fixture("rifle"), attack = m.resolveHunterWeaponAttack("rifle", old.state.weapons.rifle);
  assert.equal(Object.hasOwn(old.state, "modelProfiles"), false); assert.equal(Object.hasOwn(old.state, "weaponMechanics"), false);
  shot(old); assert.deepEqual(old.state.projectiles[0].attack, attack); assert.equal(Object.hasOwn(old.state.projectiles[0], "modelId"), false);
  const selections = { rifle: "scout-long-range-blaster-neca" }, kit = loadout("rifle"), state = m.createIslesEquipmentV268(kit, { modelSelections: selections });
  selections.rifle = "renegade-rifle-neca";
  assert.equal(state.modelProfiles.rifle.modelId, "scout-long-range-blaster-neca"); assert.ok(Object.isFrozen(state.modelProfiles));
  const wrong = fixture("sword", "jotun-shock-gauntlet-phg");
  assert.equal(wrong.state.modelProfiles.sword.mechanism, "melee"); assert.equal(wrong.state.modelProfiles.sword.modelId, "base-sword");
  assert.ok(m.isWeaponMechanicsSnapshot(wrong.state.weaponMechanics));
});

test("selected melee identities control real startup, range, impact and one hit per swing through cover", () => {
  const compare = id => {
    const f = fixture("wristblades", id); f.input.targets = [{ id: "front", x: 10, y: 0, z: 12.9 }, { id: "covered", x: 10.1, y: 0, z: 11 }, { id: "behind", x: 10, y: 0, z: 9 }];
    f.input.loadout.weaponIds[1] = "combistick";
    m.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true }); ticks(f, .3);
    m.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true });
    f.input.clear = (_a, b) => b.x === 10;
    const begun = m.stepIslesEquipmentV268(f.state, { ...f.input, melee: true });
    assert.equal(begun.hits.length, 0); assert.equal(f.state.melee.profile.modelId, id);
    const startup = f.state.melee.phaseRemainingSeconds, damage = m.currentHuntMeleeAttack(f.state.melee).damage;
    const results = ticks(f, .8), hits = results.flatMap(r => r.hits);
    return { f, startup, damage, hits };
  };
  const classic = compare("jungle-wrist-blades"), long = compare("celtic-wrist-blades-avp");
  assert.ok(long.startup > classic.startup, "the chosen heavy blade must change the real prepared swing");
  assert.equal(classic.hits.length, 0); assert.deepEqual(long.hits.map(h => h.targetId), ["front"]);
  assert.equal(long.hits[0].amount, long.damage); assert.ok(long.damage > classic.damage);
  assert.ok(m.isWeaponMechanicsSnapshot(long.f.state.weaponMechanics));
});

test("selected casters use their own charge, damage and heat without the historical global heat gate", () => {
  const run = id => {
    const f = fixture("plasma-caster", id); f.input.targets = [];
    shot(f, { fireHeld: true }); ticks(f, .7, { fireHeld: true });
    const fired = m.stepIslesEquipmentV268(f.state, f.input);
    assert.deepEqual(fired.fired, ["plasma-caster"]);
    return f;
  };
  const celtic = run("celtic-plasma-caster-avp"), chopper = run("chopper-plasma-caster-avp");
  assert.ok(celtic.state.projectiles[0].attack.damage > chopper.state.projectiles[0].attack.damage);
  assert.ok(heat(celtic) > heat(chopper)); assert.ok(celtic.state.energy < celtic.state.maxEnergy);
  const beforeHeat = heat(celtic);
  const before = JSON.stringify(celtic.state); ticks(celtic, 1, { paused: true }); assert.equal(JSON.stringify(celtic.state), before);
  ticks(celtic, 1); assert.ok(heat(celtic) < beforeHeat);
});

test("energy magazines fire immediately and cannot refill through switching or interrupted reloads", () => {
  const f = fixture("energy-rifle", "anubis-eye-of-ra-phg", { armorId: "scout", upgrades: { armorUpgrades: { scout: 2 }, weaponUpgrades: {}, gearUpgrades: {} } }); f.input.targets = [];
  const profile = f.state.modelProfiles["energy-rifle"];
  for (let i = 0; i < profile.magazineCapacity; i++) {
    assert.deepEqual(shot(f, { fireHeld: true }).fired, ["energy-rifle"]);
    assert.equal(f.state.chargeWeapon, null); ticks(f, f.state.cooldowns["energy-rifle"] + dt);
  }
  const id = profile.modelId, energy = f.state.energy;
  assert.equal(f.state.weaponMechanics.models[id].magazineRemaining, 0);
  m.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true }); m.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true });
  assert.equal(f.state.weaponMechanics.models[id].magazineRemaining, 0);
  assert.equal(shot(f).fired.length, 0); assert.ok(f.state.weaponMechanics.models[id].reloadRemainingSeconds > 0);
  assert.equal(f.state.energy, energy, "starting reload may not pay for a shot that did not happen");
  m.suspendIslesEquipmentV268(f.state); assert.equal(f.state.weaponMechanics.models[id].reloadRemainingSeconds, 0);
  shot(f); ticks(f, profile.reloadSeconds + dt);
  assert.equal(f.state.weaponMechanics.models[id].magazineRemaining, profile.magazineCapacity);
  assert.deepEqual(shot(f).fired, ["energy-rifle"]);
});

test("spear-gun magazines preserve finite reserves, model identity and physical recovery", () => {
  const f = fixture("spear-gun", "scarface-spear-gun"); f.input.targets = [];
  const initial = f.state.ammo["spear-gun"], profile = f.state.modelProfiles["spear-gun"];
  assert.deepEqual(shot(f).fired, ["spear-gun"]); assert.equal(f.state.ammo["spear-gun"], initial - 1);
  assert.equal(f.state.projectiles[0].modelId, profile.modelId);
  ticks(f, f.state.cooldowns["spear-gun"] + dt); assert.equal(shot(f).fired.length, 0);
  ticks(f, profile.reloadSeconds + dt); assert.deepEqual(shot(f).fired, ["spear-gun"]);
  ticks(f, 4); const drop = f.state.projectiles.find(p => p.dropped); assert.ok(drop);
  const before = f.state.ammo["spear-gun"];
  const input = { ...f.input, actor: { ...f.input.actor, x: drop.x, y: drop.y, z: drop.z } };
  m.stepIslesEquipmentV268(f.state, input); const recovered = f.state.ammo["spear-gun"];
  assert.ok(recovered > before && recovered <= initial); m.stepIslesEquipmentV268(f.state, input); assert.equal(f.state.ammo["spear-gun"], recovered);
});

test("PHG crossbolts turn in three dimensions only toward a visible aim point while the NECA model stays ballistic", () => {
  const launch = id => { const f = fixture("spear-gun", id); f.input.targets = []; shot(f); return f; };
  const guided = launch("feral-crossbolt-gun-phg"), ballistic = launch("feral-spear-gun-neca");
  const point = { x: 14, y: 5, z: 18 }, previous = { ...guided.state.projectiles[0] };
  m.stepIslesEquipmentV268(guided.state, { ...guided.input, aimPoint: point });
  m.stepIslesEquipmentV268(ballistic.state, { ...ballistic.input, aimPoint: point });
  assert.ok(guided.state.projectiles[0].vx > 0 && guided.state.projectiles[0].vy > 0);
  assert.equal(ballistic.state.projectiles[0].vx, 0); assert.equal(ballistic.state.projectiles[0].vy, 0);
  const now = guided.state.projectiles[0], speed = Math.hypot(previous.vx, previous.vy, previous.vz), cosine = (previous.vx * now.vx + previous.vy * now.vy + previous.vz * now.vz) / speed ** 2;
  assert.ok(Math.acos(Math.min(1, cosine)) <= guided.state.modelProfiles["spear-gun"].projectileGuidanceTurnRate * dt + 1e-7);
  const occluded = launch("feral-crossbolt-gun-phg");
  m.stepIslesEquipmentV268(occluded.state, { ...occluded.input, aimPoint: point, clear: (_a, b) => b !== point });
  assert.equal(occluded.state.projectiles[0].vx, 0); assert.equal(occluded.state.projectiles[0].vy, 0);
});

test("crossbolt penetration is model specific and stops at cover, while an exhausted reserve never refills on reload", () => {
  const fireAt = (id, covered = false) => {
    const f = fixture("spear-gun", id);
    f.input.targets = [12, 14, 16].map((z, i) => ({ id: String(i), x: 10, y: 0, z }));
    if (covered) f.input.clear = (_a, b) => b.z < 13;
    return [shot(f), ...ticks(f, 1)].flatMap(r => r.hits).map(h => h.targetId);
  };
  assert.deepEqual(fireAt("feral-crossbolt-gun-phg"), ["0", "1", "2"]);
  assert.deepEqual(fireAt("feral-spear-gun-neca"), ["0"]);
  assert.deepEqual(fireAt("feral-crossbolt-gun-phg", true), ["0"]);
  const f = fixture("spear-gun", "feral-spear-gun-neca"); f.input.targets = [];
  const initial = f.state.ammo["spear-gun"], profile = f.state.modelProfiles["spear-gun"];
  let fired = 0;
  for (let attempt = 0; attempt < initial * 3 && f.state.ammo["spear-gun"] > 0; attempt++) {
    fired += shot(f).fired.length; ticks(f, Math.max(f.state.cooldowns["spear-gun"] ?? 0, profile.reloadSeconds) + dt);
  }
  assert.equal(fired, initial); assert.equal(f.state.ammo["spear-gun"], 0);
  m.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true }); m.stepIslesEquipmentV268(f.state, { ...f.input, switchWeapon: true });
  ticks(f, 2); assert.equal(shot(f).fired.length, 0); assert.equal(f.state.ammo["spear-gun"], 0);
});

test("the sonic model spends energy only on grounded cone attacks and cannot hit through walls or behind the hunter", () => {
  const f = fixture("wrist-gauntlet", "jotun-shock-gauntlet-phg");
  f.input.targets = [{ id: "front", x: 10, y: 0, z: 13 }, { id: "wall", x: 10.5, y: 0, z: 13 }, { id: "back", x: 10, y: 0, z: 8 }];
  f.input.clear = (_a, b) => b.x === 10;
  const energy = f.state.energy;
  const denied = shot(f, { actor: { ...f.input.actor, grounded: false } }); assert.equal(denied.fired.length, 0); assert.equal(f.state.energy, energy); assert.equal(heat(f), 0);
  const accepted = shot(f); assert.deepEqual(accepted.hits.map(h => h.targetId), ["front"]);
  assert.ok(accepted.hits[0].knockback > 0 && accepted.hits[0].restrain > 0 && accepted.hits[0].amount > 0);
  assert.equal(f.state.projectiles.length, 0); assert.ok(f.state.energy < energy); assert.ok(heat(f) > 0);
  const targeting = fixture("wrist-gauntlet", "feral-gauntlet-neca");
  assert.equal(shot(targeting).hits.length, 0); assert.ok(targeting.state.marks.prey > 0); assert.equal(targeting.state.projectiles.length, 0);
});

test("the real sonic and targeting cones follow vertical FPS aim instead of striking ground targets beneath a skyward reticle", () => {
  for (const id of ["jotun-shock-gauntlet-phg", "feral-gauntlet-neca"]) {
    const run = aimPoint => {
      const f = fixture("wrist-gauntlet", id); f.input.targets = [{ id: "front", x: 10, y: 0, z: 13 }, { id: "above", x: 10, y: 4, z: 10.01 }];
      const output = shot(f, { aimPoint });
      return id === "jotun-shock-gauntlet-phg" ? output.hits.map(hit => hit.targetId) : Object.keys(f.state.marks);
    };
    assert.deepEqual(run({ x: 10, y: 100, z: 10.01 }), ["above"]);
    assert.deepEqual(run({ x: 10, y: 1, z: 13 }), ["front"]);
    assert.deepEqual(run({ x: 100, y: 1.35, z: 10 }), []);
  }
});

const shieldKit = () => fixture("wrist-shield", "feral-wrist-shield");

test("one shield press pays the native costs once and lasts 1.4 seconds through release, hold and pause", () => {
  const f = shieldKit(), { state } = f;
  const cost = m.resolveWeaponModelAttack("wrist-shield", state.weapons["wrist-shield"], 0, "feral-wrist-shield");
  const loadout = structuredClone(f.input.loadout), ammo = structuredClone(state.ammo);
  const initial = state.weaponMechanics;
  const activated = shot(f, { fireHeld: true });
  assert.deepEqual(activated.activations.map(({kind,modelId,action}) => ({kind,modelId,action})),
    [{kind:"shield",modelId:"feral-wrist-shield",action:"activate"}]);
  assert.deepEqual(activated.fired, []);
  assert.deepEqual(activated.events, ["weapon-switch"]);
  assert.equal(activated.noise, 0);
  assert.deepEqual(activated.hits, []);
  assert.deepEqual(state.projectiles, []);
  assert.equal(state.chargeWeapon, null);
  assert.equal(state.energy, state.maxEnergy - cost.energyCost);
  assert.equal(state.stamina, state.maxStamina - cost.staminaCost);
  assert.equal(state.cooldowns["wrist-shield"], cost.cooldownSeconds);
  assert.equal(state.weaponMechanics.shieldRemainingSeconds, 1.4);
  assert.equal(state.weaponMechanics.shieldModelId, "feral-wrist-shield");
  assert.equal(initial.shieldRemainingSeconds, 0, "the previous snapshot stays unchanged");
  assert.ok(m.isWeaponMechanicsSnapshot(state.weaponMechanics));
  const duplicate = shot(f);
  assert.deepEqual(duplicate.fired, []);
  assert.deepEqual(duplicate.activations, [], "a second press during recovery cannot refresh the guard");
  assert.ok(state.weaponMechanics.shieldRemainingSeconds < 1.4);
  assert.ok(state.weaponMechanics.shieldRemainingSeconds > 1.3, "release does not retract the guard");
  const paused = JSON.stringify(state);
  ticks(f, 2, { paused: true, firePressed: true, switchWeapon: true });
  assert.equal(JSON.stringify(state), paused);
  const held = ticks(f, 1.4 - 2 * dt, { fireHeld: true });
  assert.equal(held.flatMap(step => step.fired).length, 0);
  assert.deepEqual(held.flatMap(step => step.activations), []);
  assert.ok(state.weaponMechanics.shieldRemainingSeconds > 0);
  ticks(f, dt, { fireHeld: false });
  assert.equal(state.weaponMechanics.shieldRemainingSeconds, 0);
  assert.equal(state.weaponMechanics.shieldModelId, null);
  assert.equal(state.energy, state.maxEnergy - cost.energyCost);
  assert.deepEqual(state.ammo, ammo);
  assert.deepEqual(f.input.loadout, loadout);
  const next = shot(f);
  assert.deepEqual(next.fired, []);
  assert.deepEqual(next.activations.map(event => event.modelId), ["feral-wrist-shield"]);
});

test("shield activation respects input locks, resources and the opt-in model contract", () => {
  for (const [resources, input] of [[{ energy: 0 }, {}], [{ stamina: 0 }, {}], [{}, { locked: true }],
    [{}, { rangedLocked: true }], [{}, { health: 0 }], [{}, { parry: true }]]) {
    const f = shieldKit();
    Object.assign(f.state, resources);
    const energy = f.state.energy;
    const refused = shot(f, input);
    assert.deepEqual(refused.fired, []);
    assert.deepEqual(refused.activations, []);
    assert.equal(f.state.energy, energy);
    assert.equal(f.state.weaponMechanics.shieldRemainingSeconds, 0);
    assert.equal(f.state.cooldowns["wrist-shield"], undefined);
  }
  const legacy = fixture("wrist-shield");
  assert.equal(Object.hasOwn(legacy.state, "weaponMechanics"), false);
  assert.deepEqual(shot(legacy).fired, []);
  assert.equal(Object.hasOwn(legacy.state, "modelProfiles"), false);
  assert.deepEqual(legacy.state.projectiles, []);
  const other = fixture("articulated-arm", "jungle-articulated-arm");
  assert.deepEqual(shot(other).fired, []);
  assert.equal(other.state.weaponMechanics.shieldModelId, null);
  assert.equal(other.state.energy, other.state.maxEnergy);
});

test("a shield reads current world facing and debits the live cloak reserve exactly once per frontal hit", () => {
  const f = shieldKit(), { state } = f;
  shot(f);
  const actor = { ...f.input.actor, facing: Math.PI / 2, cloakEnergy: 60, cloaked: true };
  const scene = m.sceneReceipts(state, actor);
  // The scene reads the live energy before each receipt, including refused hits.
  const incoming = source => scene.receive(50, source);
  assert.equal(incoming({ x: 5, z: 15 }), 50);
  const before = JSON.stringify(state);
  assert.equal(incoming({ x: NaN, z: 10 }), 50);
  assert.equal(incoming(), 50, "no position for environmental damage");
  assert.equal(JSON.stringify(state), before);
  assert.deepEqual(scene.shieldContacts, []);
  assert.equal(actor.cloakEnergy, 60);
  assert.equal(incoming({ x: 15, z: 5 }), 5);
  assert.equal(actor.cloakEnergy, 42);
  assert.equal(state.energy, 42);
  assert.equal(actor.cloaked, true);
  actor.facing = Math.PI;
  m.stepIslesEquipmentV268(state, { ...f.input, actor });
  assert.equal(incoming({ x: 15, z: 15 }), 50);
  assert.equal(incoming({ x: 5, z: 5 }), 5);
  assert.equal(actor.cloakEnergy, 24);
  assert.equal(state.energy, actor.cloakEnergy);
  assert.deepEqual(scene.shieldContacts.map(event => event.energySpent), [18, 18]);
});

test("mixed receipts debit only the attributed event and overload cannot restart a spent guard", () => {
  const f = shieldKit(), { state } = f;
  shot(f);
  const actor = { ...f.input.actor, cloakEnergy: 22, cloaked: true };
  const scene = m.sceneReceipts(state, actor);
  const direct = () => scene.receive(50, { x: 10, z: 20 });
  // V284 accepts separate receipts. An unattributed ambient event has no
  // world direction and leaves both the charge and the contact log intact.
  const ambient = scene.receive(4);
  assert.equal(ambient, 4);
  assert.equal(actor.cloakEnergy, 22);
  assert.deepEqual(scene.shieldContacts, []);
  assert.equal(ambient + direct(), 9);
  assert.equal(actor.cloakEnergy, 4);
  assert.equal(direct(), 40);
  assert.equal(actor.cloakEnergy, 0);
  assert.equal(state.energy, 0);
  assert.deepEqual(scene.shieldContacts.map(event => event.energySpent), [18, 4]);
  assert.equal(state.weaponMechanics.shieldRemainingSeconds, 0);
  assert.equal(state.weaponMechanics.shieldModelId, null);
  assert.ok(m.isWeaponMechanicsSnapshot(state.weaponMechanics));
  actor.cloakEnergy = 30;
  assert.equal(direct(), 50);
  assert.equal(actor.cloakEnergy, 30, "regeneration must not restore a broken guard");
});

test("switching away from the shield by key or at a rack folds it without affecting later hits", () => {
  for (const byKey of [true, false]) {
    const f = shieldKit(), { state } = f;
    shot(f);
    if (!byKey) state.selected = 1;
    m.stepIslesEquipmentV268(state, { ...f.input, switchWeapon: byKey });
    assert.equal(state.weaponMechanics.shieldModelId, null);
    assert.equal(state.weaponMechanics.shieldRemainingSeconds, 0);
    assert.equal(state.energy, state.maxEnergy - 4);
    assert.equal(m.mitigateIslesHitV268(state, 10, "prey"), 10);
  }
});
