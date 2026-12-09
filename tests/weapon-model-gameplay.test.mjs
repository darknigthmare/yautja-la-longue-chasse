import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/weaponModelGameplay.ts';
  export { resolveHunterWeaponAttack, hunterMeleeWeaponFor, hunterWeaponIsCarried } from './app/game/systems/huntSystems.ts';
  export { effectiveWeaponStats } from './app/game/systems/arsenal.ts';
  export { PRODUCED_ARSENAL } from './app/game/producedArsenal.ts';
  export { WEAPONS } from './app/game/data.ts';
`, loader: "ts", resolveDir: root }, bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

test("each installed weapon resolves its own durable model identity and documented game balance", () => {
  const weapons = m.PRODUCED_ARSENAL.filter(entry => entry.binding.kind === "weapon");
  assert.ok(weapons.length >= 150);
  for (const entry of weapons) {
    const profile = m.resolveWeaponModelGameplay(entry.binding.id, entry.id);
    assert.equal(profile.modelId, entry.id);
    assert.equal(profile.weaponId, entry.binding.id);
    assert.equal(profile.balanceSource, "la-longue-chasse-game-design");
    assert.ok(profile.actions.length >= 3);
    assert.ok(profile.damageMultiplier > 0);
    const attack = m.resolveWeaponModelAttack(entry.binding.id, m.effectiveWeaponStats(entry.binding.id, 0), 0.6, entry.id);
    assert.equal(attack.weaponId, entry.binding.id);
    assert.ok(Number.isFinite(attack.damage));
  }
});

test("unknown designs inherit their family while named mechanisms have explicit differences", () => {
  const base = m.effectiveWeaponStats("wristblades", 0);
  assert.deepEqual(m.resolveWeaponModelAttack("wristblades", base, 0, "user-unknown-shape"),
    m.resolveHunterWeaponAttack("wristblades", base));
  const longBlade = m.resolveWeaponModelAttack("wristblades", base, 0, "stone-heart-wrist-blades");
  const standard = m.resolveHunterWeaponAttack("wristblades", base);
  assert.ok(longBlade.meleeReachPx > standard.meleeReachPx);
  assert.ok(longBlade.cooldownSeconds > standard.cooldownSeconds);
  assert.equal(m.resolveWeaponModelGameplay("sword", "jotun-shock-gauntlet-phg").mechanism, "melee",
    "a mismatched family cannot acquire a sonic action");
  assert.equal(m.resolveWeaponModelGameplay("whip", "wolf-chain-whip-avpr").pullSpeedPx, 130);
  const anubis = m.resolveWeaponModelGameplay("energy-rifle", "anubis-eye-of-ra-phg");
  assert.equal(anubis.burstCount, 1); assert.ok(anubis.projectileSpeedMultiplier > 1); assert.ok(anubis.cooldownMultiplier > 1);
  const launcher = m.resolveWeaponModelGameplay("grappling-hook", "lasershot-assault-cannon-neca");
  assert.equal(launcher.mechanism, "tether"); assert.equal(launcher.heatPerUse, 0); assert.ok(launcher.pullSpeedPx > 0);
  const katana = m.resolveWeaponModelGameplay("sword", "samurai-katana-phg");
  assert.ok(katana.deploySeconds > 0); assert.ok(katana.bleeding.damagePerPulse > 0);
  assert.ok(katana.actions.includes("saignement temporaire"));
});

test("the three AVP cannon identities keep distinct heat and trade-offs while supports never fire", () => {
  const ids = ["scar", "celtic", "chopper"];
  const cannons = ids.map(id => m.resolveWeaponModelGameplay("plasma-caster", `${id}-plasma-caster-avp`));
  assert.equal(new Set(cannons.map(profile => profile.heatPerUse)).size, 3);
  assert.ok(cannons[1].damageMultiplier > cannons[0].damageMultiplier);
  assert.ok(cannons[1].cooldownMultiplier > cannons[0].cooldownMultiplier);
  assert.ok(cannons[2].damageMultiplier < cannons[0].damageMultiplier);
  assert.ok(cannons[2].cooldownMultiplier < cannons[0].cooldownMultiplier);
  let mechanics;
  for (const profile of cannons) mechanics = m.requestWeaponMechanismFire(mechanics, profile, -1).state;
  for (const profile of cannons) assert.equal(mechanics.models[profile.modelId].heat, profile.heatPerUse);
  for (const id of ids) {
    const arm = m.resolveWeaponModelGameplay("articulated-arm", `${id}-articulated-arm-avp`);
    assert.equal(arm.mechanism, "stabilizer"); assert.equal(arm.heatPerUse, 0);
    const attack = m.resolveWeaponModelAttack("articulated-arm", m.effectiveWeaponStats("articulated-arm", 0), 0, arm.modelId);
    assert.equal(attack.damage, 0);
  }
});

test("new licensed weapon identities preserve side, blade-count and reconnaissance contracts", () => {
  const left = m.resolveWeaponModelGameplay("wristblades", "viper-wrist-gauntlet-left-neca");
  const right = m.resolveWeaponModelGameplay("wristblades", "viper-wrist-gauntlet-right-neca");
  assert.notEqual(left.modelId, right.modelId);
  for (const key of ["damageMultiplier", "cooldownMultiplier", "reachMultiplier", "deploySeconds"]) assert.equal(left[key], right[key]);
  const ahab = m.resolveWeaponModelGameplay("wristblades", "ahab-wrist-blades-three-neca");
  assert.equal(ahab.burstCount, 1); assert.equal(ahab.bleeding, null);
  const falconer = m.resolveWeaponModelGameplay("recon-drone", "falconer-drone");
  const scoutAttack = m.resolveWeaponModelAttack("recon-drone", m.effectiveWeaponStats("recon-drone", 0), 0, falconer.modelId);
  assert.equal(falconer.mechanism, "recon"); assert.equal(scoutAttack.damage, 0);
  assert.equal(scoutAttack.maxTargetHits, 6); assert.ok(scoutAttack.rangePx > 420);
  const combistick = m.resolveWeaponModelGameplay("combistick", "wolf-combistick-avpr");
  const shuriken = m.resolveWeaponModelGameplay("shuriken", "wolf-shuriken-avpr");
  assert.ok(combistick.actions.includes("lancer")); assert.ok(combistick.actions.includes("récupération"));
  assert.ok(shuriken.actions.includes("récupération")); assert.ok(!shuriken.actions.includes("guidage"));
  for (const profile of [left, right, ahab, falconer, combistick, shuriken]) {
    const installed = m.PRODUCED_ARSENAL.find(entry => entry.id === profile.modelId);
    if (installed) assert.equal(installed.binding.id, profile.weaponId, "the installed model cannot acquire a mismatched family action");
  }
});

const nextWaveModels = [
  ["sword", "armored-lost-sword-neca"],
  ["polearm", "renegade-battle-blade-neca"],
  ["rifle", "scout-long-range-blaster-neca"],
  ["rifle", "renegade-rifle-neca"],
  ["rifle", "blade-fighter-wing-gun-a-neca"],
  ["smart-disc", "golden-angel-smart-disc-neca"],
];

test("the six next-wave profiles use their documented family without hidden powered mechanisms", () => {
  for (const [weaponId, modelId] of nextWaveModels) {
    const profile = m.resolveWeaponModelGameplay(weaponId, modelId);
    const attack = m.resolveWeaponModelAttack(weaponId, m.effectiveWeaponStats(weaponId, 0), 0, modelId);
    assert.equal(profile.balanceSource, "la-longue-chasse-game-design", modelId);
    assert.notEqual(profile.gameplayNote, m.resolveWeaponModelGameplay(weaponId).gameplayNote, modelId);
    assert.equal(profile.heatPerUse, 0, modelId); assert.equal(profile.bleeding, null, modelId);
    assert.equal(profile.burstCount, 1, modelId); assert.equal(profile.pullSpeedPx, 0, modelId);
    assert.equal(attack.splashRadius, 0, modelId);
    assert.deepEqual(m.resolveWeaponModelAttack(weaponId, m.effectiveWeaponStats(weaponId, 0), 99, modelId), attack,
      `${modelId}: holding the trigger cannot invent a charge attack`);
    const installed = m.PRODUCED_ARSENAL.find(entry => entry.id === modelId);
    if (installed) assert.equal(installed.binding.id, weaponId, `${modelId}: catalogue binding must match its mechanics`);
  }
  for (const [weaponId, modelId] of nextWaveModels.slice(0, 2)) {
    const profile = m.resolveWeaponModelGameplay(weaponId, modelId);
    const attack = m.resolveWeaponModelAttack(weaponId, m.effectiveWeaponStats(weaponId, 0), 0, modelId);
    assert.equal(profile.mechanism, "melee"); assert.equal(profile.deploySeconds, 0);
    assert.equal(attack.family, "melee"); assert.equal(attack.maxTargetHits, 2);
    assert.equal(attack.energyCost, 0); assert.equal(attack.ammoCost, 0);
    assert.equal(attack.projectileSpeedPx, 0); assert.equal(attack.recovery, "none");
    assert.ok(attack.meleeReachPx > m.resolveHunterWeaponAttack(weaponId, m.effectiveWeaponStats(weaponId, 0)).meleeReachPx);
    assert.ok(!profile.actions.includes("lancer")); assert.ok(!profile.actions.includes("rappel"));
  }
});

test("Scout, Renegade and wing gun A have useful distinct direct-fire roles at every upgrade level", () => {
  const ids = ["scout-long-range-blaster-neca", "renegade-rifle-neca", "blade-fighter-wing-gun-a-neca"];
  for (const level of [0, 1, 2]) {
    const base = m.effectiveWeaponStats("rifle", level);
    const [scout, compact, wing] = ids.map(id => m.resolveWeaponModelAttack("rifle", base, 0, id));
    assert.ok(scout.rangePx > wing.rangePx && wing.rangePx > compact.rangePx);
    assert.ok(scout.damage > wing.damage && wing.damage > compact.damage);
    assert.ok(scout.cooldownSeconds > wing.cooldownSeconds && wing.cooldownSeconds > compact.cooldownSeconds);
    for (const attack of [scout, compact, wing]) {
      assert.equal(attack.family, "firearm"); assert.equal(attack.energyCost, 0);
      assert.equal(attack.staminaCost, 0); assert.equal(attack.ammoCost, 1);
      assert.equal(attack.maxTargetHits, 1); assert.equal(attack.recovery, "none");
      assert.equal(attack.splashRadius, 0); assert.equal(attack.chargeRatio, 0);
    }
  }
  assert.deepEqual(ids.map(id => m.resolveWeaponModelGameplay("rifle", id).magazineCapacity), [1, 6, 5]);
});

test("Golden Angel preserves guided flight and a real return", () => {
  const discBase = m.effectiveWeaponStats("smart-disc", 0);
  const disc = m.resolveWeaponModelAttack("smart-disc", discBase, 0, "golden-angel-smart-disc-neca");
  assert.equal(disc.family, "guided"); assert.equal(disc.recovery, "return");
  assert.equal(disc.maxTargetHits, 4); assert.equal(disc.ammoCost, 1); assert.equal(discBase.ammo, 1);
  assert.equal(disc.energyCost, discBase.energyCost); assert.ok(disc.damage < discBase.damage);
  assert.ok(disc.rangePx > discBase.rangePx); assert.ok(disc.projectileSpeedPx < discBase.projectileSpeedPx);
  assert.deepEqual(m.resolveWeaponModelGameplay("smart-disc", "golden-angel-smart-disc-neca").actions,
    ["lancer", "guidage", "rappel", "récupération"]);
});

for (const [weaponId, modelId] of nextWaveModels.filter(([id]) => id === "rifle" || id === "spear-gun")) {
  test(`${modelId}: finite magazine, interrupted rearm, checkpoint and depleted reserve stay coherent`, () => {
    const profile = m.resolveWeaponModelGameplay(weaponId, modelId);
    let mechanics, ammunition = profile.magazineCapacity + 2;
    for (let shot = 0; shot < profile.magazineCapacity; shot++) {
      const request = m.requestWeaponMechanismFire(mechanics, profile, ammunition);
      assert.equal(request.accepted, true); ammunition -= 1; mechanics = request.state;
      assert.equal(mechanics.models[modelId].magazineRemaining, profile.magazineCapacity - shot - 1);
      assert.equal(m.isWeaponMechanicsSnapshot(mechanics), true);
    }
    assert.equal(ammunition, 2);
    let reload = m.requestWeaponMechanismFire(mechanics, profile, ammunition);
    assert.equal(reload.accepted, false); assert.equal(reload.reason, "reload-started");
    assert.equal(m.requestWeaponMechanismFire(reload.state, profile, ammunition).reason, "reloading");
    assert.deepEqual(m.tickWeaponMechanics(reload.state, 0, { [modelId]: ammunition }), reload.state);
    const partial = m.tickWeaponMechanics(reload.state, profile.reloadSeconds / 2, { [modelId]: ammunition });
    assert.ok(partial.models[modelId].reloadRemainingSeconds > 0);
    assert.equal(partial.models[modelId].magazineRemaining, 0);
    const paused = m.interruptWeaponMechanics(partial);
    assert.equal(paused.models[modelId].reloadRemainingSeconds, 0);
    assert.equal(paused.models[modelId].magazineRemaining, 0);
    reload = m.requestWeaponMechanismFire(paused, profile, ammunition);
    assert.equal(reload.reason, "reload-started");
    const changed = m.selectWeaponMechanism(reload.state, m.resolveWeaponModelGameplay("sword", "armored-lost-sword-neca"), -1);
    assert.equal(changed.models[modelId].reloadRemainingSeconds, 0);
    assert.equal(changed.models[modelId].magazineRemaining, 0);
    reload = m.requestWeaponMechanismFire(changed, profile, ammunition);
    assert.equal(reload.reason, "reload-started");
    const checkpoint = JSON.parse(JSON.stringify(reload.state));
    assert.equal(m.isWeaponMechanicsSnapshot(checkpoint), true);
    mechanics = m.tickWeaponMechanics(m.normalizeWeaponMechanics(checkpoint), profile.reloadSeconds,
      { [modelId]: ammunition });
    assert.equal(mechanics.models[modelId].magazineRemaining, Math.min(profile.magazineCapacity, ammunition));
    assert.equal(checkpoint.models[modelId].magazineRemaining, 0, "loading cannot mutate a stored checkpoint");
    const lostReserve = m.tickWeaponMechanics(checkpoint, profile.reloadSeconds, { [modelId]: 0 });
    assert.equal(lostReserve.models[modelId].magazineRemaining, 0, "rearming cannot replace missing reserve");
    while (ammunition > 0) {
      const request = m.requestWeaponMechanismFire(mechanics, profile, ammunition);
      if (request.accepted) { ammunition -= 1; mechanics = request.state; }
      else {
        assert.equal(request.reason, "reload-started");
        mechanics = m.tickWeaponMechanics(request.state, profile.reloadSeconds, { [modelId]: ammunition });
      }
    }
    const empty = m.requestWeaponMechanismFire(mechanics, profile, 0);
    assert.equal(empty.accepted, false); assert.equal(empty.reason, "empty");
    assert.equal(empty.state.models[modelId].magazineRemaining, 0);
    assert.equal(m.isWeaponMechanicsSnapshot(empty.state), true);
  });
}

test("Samurai wounds pulse in simulation time, cap stacks and refresh without delaying the next pulse", () => {
  const katana = "samurai-katana-phg";
  let effect = m.applyWeaponBleed(undefined, "sword", katana);
  assert.equal(effect.stacks, 1);
  assert.equal(m.tickWeaponBleed(effect, 0.6).damage, 0);
  effect = m.tickWeaponBleed(effect, 0.6).state;
  const before = JSON.parse(JSON.stringify(effect));
  for (let hit = 0; hit < 10; hit++) effect = m.applyWeaponBleed(effect, "sword", katana);
  assert.equal(effect.stacks, 3); assert.equal(effect.remainingSeconds, 4);
  assert.equal(effect.pulseRemainingSeconds, 0.4);
  assert.deepEqual(before, { version: 1, weaponId: "sword", modelId: katana,
    remainingSeconds: 3.4, pulseRemainingSeconds: 0.4, stacks: 1 }, "refreshing does not alias a checkpoint");
  const firstPulse = m.tickWeaponBleed(effect, 0.4);
  assert.equal(firstPulse.damage, 9); assert.equal(firstPulse.pulses, 1);
  const finish = m.tickWeaponBleed(firstPulse.state, 99);
  assert.equal(finish.damage, 27); assert.equal(finish.pulses, 3); assert.equal(finish.state, null);
  assert.equal(m.tickWeaponBleed(finish.state, 99).damage, 0);
  for (const delta of [0, -1, Number.NaN, Infinity]) assert.deepEqual(m.tickWeaponBleed(effect, delta),
    { state: effect, damage: 0, pulses: 0 });
  assert.equal(m.applyWeaponBleed(undefined, "wristblades", katana), null);
  assert.equal(m.applyWeaponBleed(undefined, "sword", "unrelated-sword"), null);
  assert.deepEqual(m.applyWeaponBleed(effect, "sword", "unrelated-sword"), effect);
  for (const invalid of [{ ...effect, stacks: 4 }, { ...effect, stacks: 1.5 }, { ...effect, remainingSeconds: 5 },
    { ...effect, remainingSeconds: 0 }, { ...effect, pulseRemainingSeconds: 0 },
    { ...effect, pulseRemainingSeconds: Number.NaN }, { ...effect, modelId: "unrelated-sword" },
    { ...effect, weaponId: "wristblades" }]) assert.equal(m.isWeaponBleedSnapshot(invalid), false);
});

test("Samurai bleeding deals the same bounded damage under coarse and fine simulation steps", () => {
  const initial = m.applyWeaponBleed(undefined, "sword", "samurai-katana-phg");
  const oneStep = m.tickWeaponBleed(initial, 10);
  let state = initial, damage = 0;
  for (let i = 0; i < 400 && state; i++) {
    const tick = m.tickWeaponBleed(state, 0.01); state = tick.state; damage += tick.damage;
  }
  assert.equal(damage, 12); assert.equal(damage, oneStep.damage); assert.equal(state, null);
  assert.equal(oneStep.pulses, 4);
});

test("overheating blocks without spending again, survives slot changes, and cools only in simulation", () => {
  const caster = m.resolveWeaponModelGameplay("plasma-caster", "jungle-plasmacaster");
  let state;
  for (let shot = 0; shot < 2; shot++) {
    const fire = m.requestWeaponMechanismFire(state, caster, -1, 1);
    assert.equal(fire.accepted, true); state = fire.state;
  }
  const heat = state.models[caster.modelId].heat;
  const denied = m.requestWeaponMechanismFire(state, caster, -1, 1);
  assert.equal(denied.accepted, false); assert.equal(denied.reason, "overheated");
  assert.equal(denied.state.models[caster.modelId].heat, heat);
  const switched = m.selectWeaponMechanism(denied.state, m.resolveWeaponModelGameplay("sword", "golden-angel-sword"), -1);
  const restored = m.selectWeaponMechanism(switched, caster, -1);
  assert.equal(restored.models[caster.modelId].overheated, true);
  assert.deepEqual(m.tickWeaponMechanics(restored, 0), restored);
  assert.deepEqual(m.tickWeaponMechanics(restored, Number.NaN), restored);
  const cooled = m.tickWeaponMechanics(restored, 3);
  assert.equal(cooled.models[caster.modelId].overheated, false);
  assert.equal(m.requestWeaponMechanismFire(cooled, caster, -1, 0).accepted, true);
});

test("a magazine swap never creates reserve ammunition and changing models cancels it", () => {
  const rifle = m.resolveWeaponModelGameplay("rifle", "broken-tusk-rifle-neca");
  let state, ammo = 7;
  for (let shot = 0; shot < rifle.magazineCapacity; shot++) {
    const fire = m.requestWeaponMechanismFire(state, rifle, ammo);
    assert.equal(fire.accepted, true); state = fire.state; ammo -= 1;
  }
  assert.equal(ammo, 3);
  const reload = m.requestWeaponMechanismFire(state, rifle, ammo);
  assert.equal(reload.accepted, false); assert.equal(reload.reason, "reload-started");
  assert.equal(reload.state.models[rifle.modelId].magazineRemaining, 0);
  assert.equal(m.requestWeaponMechanismFire(reload.state, rifle, ammo).reason, "reloading");
  const partial = m.tickWeaponMechanics(reload.state, 0.6, { [rifle.modelId]: ammo });
  assert.ok(partial.models[rifle.modelId].reloadRemainingSeconds > 0);
  const changed = m.selectWeaponMechanism(partial, m.resolveWeaponModelGameplay("combistick", "city-combistick"), 1);
  assert.equal(changed.models[rifle.modelId].reloadRemainingSeconds, 0);
  assert.equal(changed.models[rifle.modelId].magazineRemaining, 0);
  const retry = m.requestWeaponMechanismFire(changed, rifle, ammo);
  assert.equal(retry.reason, "reload-started");
  const loaded = m.tickWeaponMechanics(retry.state, 1.8, { [rifle.modelId]: ammo });
  assert.equal(loaded.models[rifle.modelId].magazineRemaining, 3);
  const empty = m.requestWeaponMechanismFire(loaded, rifle, 0);
  assert.equal(empty.accepted, false); assert.equal(empty.reason, "empty");
});

test("retracted blades must finish deploying before their next attack", () => {
  const blade = m.resolveWeaponModelGameplay("wristblades", "jungle-wrist-blades");
  let state = m.selectWeaponMechanism(undefined, blade, -1);
  state = m.selectWeaponMechanism(state, m.resolveWeaponModelGameplay("plasma-caster"), -1);
  state = m.tickWeaponMechanics(state, 1);
  assert.equal(state.models[blade.modelId].deployment, 0);
  const request = m.requestWeaponMechanismFire(state, blade, -1);
  assert.equal(request.reason, "deploying");
  const deployed = m.tickWeaponMechanics(request.state, blade.deploySeconds);
  assert.equal(m.requestWeaponMechanismFire(deployed, blade, -1).accepted, true);
});

test("mechanical snapshots round trip without shared references and reject malformed legacy additions", () => {
  const caster = m.resolveWeaponModelGameplay("plasma-caster", "jungle-plasmacaster");
  const state = m.requestWeaponMechanismFire(undefined, caster, -1).state;
  const saved = JSON.parse(JSON.stringify(state));
  assert.equal(m.isWeaponMechanicsSnapshot(saved), true);
  const restored = m.normalizeWeaponMechanics(saved);
  restored.models[caster.modelId].heat = 99;
  assert.notEqual(saved.models[caster.modelId].heat, 99);
  for (const value of [null, {}, { ...saved, version: 2 }, { ...saved, models: { invalid: {} } },
    { ...saved, shieldRemainingSeconds: Number.NaN }, { ...saved, activeModelId: "missing" },
    { ...saved, models: { [caster.modelId]: { ...saved.models[caster.modelId], heat: -1 } } },
    { ...saved, models: { [caster.modelId]: { ...saved.models[caster.modelId], heat: Infinity } } }]) {
    assert.equal(m.isWeaponMechanicsSnapshot(value), false);
    assert.deepEqual(m.normalizeWeaponMechanics(value), m.createWeaponMechanicsState());
  }
  const gauntlet = m.resolveWeaponModelGameplay("wrist-gauntlet", "jotun-shock-gauntlet-phg");
  const invalidFamily = m.selectWeaponMechanism(undefined, gauntlet, -1);
  invalidFamily.models[gauntlet.modelId].weaponId = "plasma-caster";
  assert.equal(m.isWeaponMechanicsSnapshot(invalidFamily), false, "a known mechanical model cannot be restored under another family");
});

test("the shield absorbs only frontal hits, spends energy proportionally and collapses under overload", () => {
  const shield = m.resolveWeaponModelGameplay("wrist-shield", "feral-wrist-shield");
  const state = m.selectWeaponMechanism(undefined, shield, -1);
  state.shieldModelId = shield.modelId; state.shieldRemainingSeconds = 1.4;
  const front = m.resolveWeaponShieldBlock(state, 50, 100, 100, 1, 200);
  assert.equal(front.blocked, true); assert.equal(front.damage, 5); assert.equal(front.energy, 82);
  const rear = m.resolveWeaponShieldBlock(state, 50, 100, 100, 1, 10);
  assert.equal(rear.blocked, false); assert.equal(rear.damage, 50); assert.equal(rear.energy, 100);
  const overloaded = m.resolveWeaponShieldBlock(state, 50, 4, 100, 1, 200);
  assert.equal(overloaded.overloaded, true); assert.equal(overloaded.energy, 0); assert.equal(overloaded.damage, 40);
  assert.equal(overloaded.state.shieldRemainingSeconds, 0);
  assert.equal(state.shieldRemainingSeconds, 1.4, "resolving an impact does not mutate a saved checkpoint");
  assert.equal(m.resolveWeaponShieldBlock(state, 50, 100, 100, -1, 10).blocked, true);
});

test("gauntlet cones have a real range and angle and retain impact identity", () => {
  const origin = { x: 0, y: 0 };
  assert.equal(m.weaponSonicConeContains(origin, { x: 200, y: 0 }, 0, 310), true);
  assert.equal(m.weaponSonicConeContains(origin, { x: -200, y: 0 }, 0, 310), false);
  assert.equal(m.weaponSonicConeContains(origin, { x: 100, y: 200 }, 0, 310), false);
  assert.equal(m.weaponSonicConeContains(origin, { x: 311, y: 0 }, 0, 310), false);
  assert.equal(m.weaponSonicConeContains(origin, { x: 200, y: 0 }, Number.NaN, 310), false);
  const shock = m.weaponModelImpactControl("wrist-gauntlet", "jotun-shock-gauntlet-phg");
  assert.ok(shock.pushSpeedPx > 0); assert.equal(shock.pullSpeedPx, 0);
  assert.equal(m.weaponModelImpactControl("wrist-gauntlet", "jungle-wrist-gauntlet").pushSpeedPx, 0);
});

test("support activation expires in game time while ordinary melee remains available", () => {
  const arm = m.resolveWeaponModelGameplay("articulated-arm", "jungle-articulated-arm");
  const state = m.selectWeaponMechanism(undefined, arm, -1);
  state.stabilizerModelId = arm.modelId; state.stabilizerRemainingSeconds = 8;
  const selected = m.selectWeaponMechanism(state, m.resolveWeaponModelGameplay("plasma-caster"), -1);
  assert.equal(selected.stabilizerRemainingSeconds, 8);
  assert.equal(m.tickWeaponMechanics(selected, 0).stabilizerRemainingSeconds, 8);
  assert.equal(m.tickWeaponMechanics(selected, 8).stabilizerRemainingSeconds, 0);
  for (const id of ["wrist-gauntlet", "wrist-shield", "articulated-arm", "recon-drone"]) {
    assert.equal(m.hunterMeleeWeaponFor(id, -1), "wristblades");
    assert.equal(m.hunterWeaponIsCarried(id), false);
    assert.ok(m.WEAPONS.some(weapon => weapon.id === id));
  }
});

test("the recon drone preserves legacy checkpoints and deploys and returns in simulation time", () => {
  const drone = m.resolveWeaponModelGameplay("recon-drone", "witch-scout-drone-phg");
  const state = m.selectWeaponMechanism(undefined, drone, -1);
  state.droneModelId = drone.modelId; state.droneRemainingSeconds = 6; state.dronePulseRemainingSeconds = 0.4;
  assert.equal(m.isWeaponMechanicsSnapshot(state), true);
  const legacy = { ...state };
  delete legacy.droneModelId; delete legacy.droneRemainingSeconds; delete legacy.dronePulseRemainingSeconds;
  assert.equal(m.isWeaponMechanicsSnapshot(legacy), true);
  assert.equal(m.normalizeWeaponMechanics(legacy).droneRemainingSeconds, 0);
  for (const invalid of [{ ...state, droneRemainingSeconds: 7 }, { ...state, dronePulseRemainingSeconds: Infinity },
    { ...state, droneModelId: "missing" }, { ...state, droneRemainingSeconds: undefined }]) {
    assert.equal(m.isWeaponMechanicsSnapshot(invalid), false);
  }
  assert.equal(m.tickWeaponMechanics(state, 0).droneRemainingSeconds, 6);
  const switched = m.selectWeaponMechanism(state, m.resolveWeaponModelGameplay("wristblades"), -1);
  assert.equal(switched.droneRemainingSeconds, 6);
  const airborne = m.tickWeaponMechanics(switched, 0.4);
  assert.equal(airborne.droneRemainingSeconds, 5.6); assert.equal(airborne.dronePulseRemainingSeconds, 0);
  const player = { x: 100, y: 200, width: 72, height: 116, facing: 1 };
  assert.equal(m.weaponReconDronePose(player, 6).deployment, 0);
  assert.equal(m.weaponReconDronePose(player, 5).deployment, 1);
  assert.ok(m.weaponReconDronePose(player, 0.2).deployment < 1);
  const right = m.weaponReconDronePose(player, 5), left = m.weaponReconDronePose({ ...player, facing: -1 }, 5);
  assert.equal(right.x - 136, 136 - left.x); assert.equal(right.y, left.y);
  const returned = m.tickWeaponMechanics(airborne, 5.6);
  assert.equal(returned.droneModelId, null); assert.equal(returned.droneRemainingSeconds, 0);
});
