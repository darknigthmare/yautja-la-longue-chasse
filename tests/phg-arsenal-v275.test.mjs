import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/weaponModelGameplay.ts';
  export * from './app/game/systems/huntMeleeCombat.ts';
  export * from './app/game/systems/phgWeaponBurnV275.ts';
  export { effectiveWeaponStats } from './app/game/systems/arsenal.ts';
  export { PHG_NAMED_REFERENCES_V177 } from './app/game/phgCustomizationReferencesV177.ts';
`, loader: "ts", resolveDir: root }, bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const attack = (weapon, model, charge = 0) => m.resolveWeaponModelAttack(weapon, m.effectiveWeaponStats(weapon, 0), charge, model);

test("the Dual Swords reference points to their Exalted announcement", () => {
  const reference = m.PHG_NAMED_REFERENCES_V177.find(item => item.id === "weapon-dual-swords");
  assert.equal(reference?.sourceUrl, "https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265");
});

test("portable PHG casters use smaller/faster-or-slower energy magazines, not a held charge", () => {
  const handheld = m.resolveWeaponModelGameplay("energy-rifle", "handheld-plasma-caster-phg");
  const eye = m.resolveWeaponModelGameplay("energy-rifle", "anubis-eye-of-ra-phg");
  assert.ok(eye.magazineCapacity < handheld.magazineCapacity);
  assert.ok(eye.projectileGravityPx < handheld.projectileGravityPx);
  assert.ok(eye.projectileSpeedMultiplier > handheld.projectileSpeedMultiplier);
  assert.ok(eye.cooldownMultiplier > handheld.cooldownMultiplier);
  for (const profile of [handheld, eye]) {
    assert.equal(profile.magazineUsesReserve, false);
    assert.equal(m.weaponModelChargeRatio("energy-rifle", 5, profile.modelId), 0);
    assert.deepEqual(attack("energy-rifle", profile.modelId, 5), attack("energy-rifle", profile.modelId));
    assert.equal(attack("energy-rifle", profile.modelId).ammoCost, 0);
    assert.ok(attack("energy-rifle", profile.modelId).energyCost > 0);
    let state;
    for (let shot = 0; shot < profile.magazineCapacity; shot++) {
      const request = m.requestWeaponMechanismFire(state, profile, -1);
      assert.equal(request.accepted, true); state = request.state;
    }
    assert.equal(state.models[profile.modelId].magazineRemaining, 0);
    const changed = m.selectWeaponMechanism(state, m.resolveWeaponModelGameplay("wristblades"), -1);
    state = m.selectWeaponMechanism(changed, profile, -1);
    assert.equal(state.models[profile.modelId].magazineRemaining, 0, "swapping cannot replenish the magazine");
    let request = m.requestWeaponMechanismFire(state, profile, -1);
    assert.equal(request.reason, "reload-started");
    const half = m.tickWeaponMechanics(request.state, profile.reloadSeconds / 2);
    assert.equal(half.models[profile.modelId].magazineRemaining, 0);
    const interrupted = m.interruptWeaponMechanics(half);
    assert.equal(interrupted.models[profile.modelId].reloadRemainingSeconds, 0);
    assert.equal(interrupted.models[profile.modelId].magazineRemaining, 0);
    request = m.requestWeaponMechanismFire(interrupted, profile, -1);
    const saved = JSON.parse(JSON.stringify(request.state));
    assert.ok(m.isWeaponMechanicsSnapshot(saved));
    state = m.tickWeaponMechanics(saved, profile.reloadSeconds);
    assert.equal(state.models[profile.modelId].magazineRemaining, profile.magazineCapacity);
    assert.equal(saved.models[profile.modelId].magazineRemaining, 0);
  }
});

test("old Eye of Ra heat checkpoints survive the magazine migration without a free refill", () => {
  const profile = m.resolveWeaponModelGameplay("energy-rifle", "anubis-eye-of-ra-phg");
  const state = m.selectWeaponMechanism(undefined, profile, -1);
  Object.assign(state.models[profile.modelId], { heat: 70, overheated: true, magazineRemaining: 0 });
  assert.ok(m.isWeaponMechanicsSnapshot(state));
  const migrated = m.normalizeWeaponMechanics(state);
  assert.equal(migrated.activeModelId, profile.modelId);
  assert.equal(migrated.models[profile.modelId].heat, 0);
  assert.equal(migrated.models[profile.modelId].overheated, false);
  assert.equal(migrated.models[profile.modelId].magazineRemaining, 0);
  assert.equal(state.models[profile.modelId].heat, 70, "migration must not mutate the checkpoint");
  assert.equal(m.requestWeaponMechanismFire(migrated, profile, -1).reason, "reload-started");
});

test("Trident has one recoverable copy and falls back to blades; other polearms do not gain throwing", () => {
  const trident = attack("polearm", "gladiator-trident-phg");
  assert.equal(trident.family, "thrown"); assert.equal(trident.recovery, "pickup"); assert.equal(trident.ammoCost, 1);
  assert.ok(trident.projectileSpeedPx > 0); assert.ok(trident.rangePx > trident.meleeReachPx);
  assert.equal(m.weaponModelAmmunitionCapacity("polearm", "gladiator-trident-phg", null), 1);
  assert.equal(m.weaponModelMeleeWeaponFor("polearm", 0, "gladiator-trident-phg"), "wristblades");
  assert.equal(m.weaponModelMeleeWeaponFor("polearm", 1, "gladiator-trident-phg"), "polearm");
  assert.equal(m.weaponModelAmmunitionCapacity("polearm", "renegade-battle-blade-neca", null), null);
  assert.equal(m.weaponModelMeleeWeaponFor("polearm", -1, "renegade-battle-blade-neca"), "polearm");
  assert.equal(attack("polearm", "renegade-battle-blade-neca").family, "melee");
});

test("Crossbolt guidance requires a supplied visible target and preserves finite kinetic ammunition", () => {
  const profile = m.resolveWeaponModelGameplay("spear-gun", "feral-crossbolt-gun-phg");
  const projectile = { weaponId: "spear-gun", weaponModelId: profile.modelId, x: 0, y: 0, velocityX: 1000, velocityY: 0 };
  assert.deepEqual(m.stepWeaponModelProjectileV275(projectile, 0.1), { velocityX: 1000, velocityY: 0 });
  assert.deepEqual(m.stepWeaponModelProjectileV275(projectile, 0, { x: 0, y: 100 }), { velocityX: 1000, velocityY: 0 });
  const guided = m.stepWeaponModelProjectileV275(projectile, 0.1, { x: 0, y: 100 });
  assert.ok(guided.velocityY > 0); assert.ok(guided.velocityX > 0);
  assert.ok(Math.abs(Math.atan2(guided.velocityY, guided.velocityX)) <= profile.projectileGuidanceTurnRate * 0.1 + 1e-8);
  assert.ok(Math.abs(Math.hypot(guided.velocityX, guided.velocityY) - 1000) < 1e-5);
  const neca = { ...projectile, weaponModelId: "feral-spear-gun-neca" };
  assert.deepEqual(m.stepWeaponModelProjectileV275(neca, 0.1, { x: 0, y: 100 }), { velocityX: 1000, velocityY: 0 });
  assert.ok(attack("spear-gun", profile.modelId).maxTargetHits > 1);
  assert.equal(m.requestWeaponMechanismFire(undefined, profile, 0).reason, "empty");
  const shot = m.requestWeaponMechanismFire(undefined, profile, 1);
  assert.equal(shot.accepted, true); assert.equal(shot.state.models[profile.modelId].magazineRemaining, 0);
  assert.equal(m.requestWeaponMechanismFire(shot.state, profile, 0).reason, "empty");
});

test("Oni's distance pull remains distinct from the existing Wolf melee whip", () => {
  const oni = m.resolveWeaponModelGameplay("whip", "oni-chain-whip-phg");
  const wolf = m.resolveWeaponModelGameplay("whip", "wolf-chain-whip-avpr");
  assert.equal(oni.rangedPrimary, true); assert.equal(wolf.rangedPrimary, false);
  assert.equal(attack("whip", oni.modelId).family, "tether");
  assert.equal(attack("whip", wolf.modelId).family, "melee");
  assert.ok(oni.pullSpeedPx > wolf.pullSpeedPx); assert.equal(oni.maxTargetHits, 1);
  assert.equal(m.resolveWeaponModelGameplay("sword", oni.modelId).rangedPrimary, false);
});

test("Shock Gauntlet rejects an airborne request before changing weapon state or heat", () => {
  const previous = m.requestWeaponMechanismFire(undefined, m.resolveWeaponModelGameplay("plasma-caster"), -1).state;
  const profile = m.resolveWeaponModelGameplay("wrist-gauntlet", "jotun-shock-gauntlet-phg");
  const refused = m.requestWeaponMechanismFire(previous, profile, -1, 0, false, { grounded: false });
  assert.equal(refused.accepted, false); assert.equal(refused.reason, "grounded-required");
  assert.deepEqual(refused.state, previous);
  const grounded = m.requestWeaponMechanismFire(previous, profile, -1, 0, false, { grounded: true });
  assert.equal(grounded.accepted, true); assert.equal(grounded.state.models[profile.modelId].heat, profile.heatPerUse);
});

const meleeProfile = (modelId, weaponId = "sword") => ({ modelId, weaponId, damage: 30, cooldownSeconds: 0.32,
  reachPx: 130, maxTargetHits: 3, noiseLoudness: 0.5, noiseRadius: 400 });
test("Exalted secondary lunges only during contact, crosses guards and keeps a longer recovery", () => {
  const profile = meleeProfile("exalted-dual-swords-phg");
  const request = m.requestHuntMeleeTechniqueAttack(m.createHuntMeleeState(), profile, -1, "heavy", { grounded: true });
  assert.equal(request.accepted, true);
  assert.equal(m.huntMeleeLungeVelocityV275(request.state), 0);
  const spec = m.currentHuntMeleeAttack(request.state);
  assert.equal(spec.breaksGuard, true); assert.equal(spec.maxTargetHits, 3); assert.ok(spec.recoverySeconds >= 0.6);
  let state = m.stepHuntMeleeCombat(request.state, request.state.phaseRemainingSeconds).state;
  assert.equal(state.phase, "active"); assert.ok(m.huntMeleeLungeVelocityV275(state) < 0);
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state;
  assert.equal(state.phase, "recovery"); assert.equal(m.huntMeleeLungeVelocityV275(state), 0);
  assert.equal(m.huntMeleeComboLengthV275(profile), 2);
  assert.equal(m.huntMeleeComboLengthV275(meleeProfile("exalted-dual-swords-phg", "heavy-melee")), 3);
});

test("Battle Axe ends its light chain after two blows, while Alpha and Elder retain distinct three-hit timing", () => {
  const axe = meleeProfile("viking-battle-axe-phg", "heavy-melee");
  let state = m.requestHuntMeleeAttack(m.createHuntMeleeState(), axe, 1).state;
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state;
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state;
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds - 0.05).state;
  const buffered = m.requestHuntMeleeAttack(state, axe, 1);
  assert.equal(buffered.accepted, true);
  state = m.stepHuntMeleeCombat(buffered.state, buffered.state.phaseRemainingSeconds).state;
  assert.equal(state.comboIndex, 1);
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state;
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state;
  state = m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds - 0.04).state;
  assert.equal(m.requestHuntMeleeAttack(state, axe, 1).accepted, false);
  assert.equal(m.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state.phase, "idle");
  const alpha = m.requestHuntMeleeAttack(m.createHuntMeleeState(), meleeProfile("alpha-sickle-phg"), 1).state;
  const elder = m.requestHuntMeleeAttack(m.createHuntMeleeState(), meleeProfile("elder-sword-phg"), 1).state;
  assert.equal(m.huntMeleeComboLengthV275(alpha.profile), 3);
  assert.notEqual(m.currentHuntMeleeAttack(alpha).startupSeconds, m.currentHuntMeleeAttack(elder).startupSeconds);
});

test("Wrist Launcher consumes a bounded reserve and both burning weapons cannot ignite through body throws", () => {
  assert.equal(m.weaponModelAmmunitionCapacity("wrist-cannon", "city-wrist-launcher-phg", null), 8);
  const launcher = attack("wrist-cannon", "city-wrist-launcher-phg");
  assert.equal(launcher.ammoCost, 1); assert.equal(launcher.energyCost, 0);
  assert.equal(m.applyWeaponBurnV275(null, "sword", "father-yautja-sword-phg", "throw"), null);
  assert.equal(m.applyWeaponBurnV275(null, "sword", "elder-sword-phg", "blade"), null);
  assert.equal(m.applyWeaponBurnV275(null, "sword", "city-wrist-launcher-phg", "projectile"), null);
  let effect = m.applyWeaponBurnV275(null, "wrist-cannon", "city-wrist-launcher-phg", "projectile");
  assert.ok(m.isWeaponBurnSnapshotV275(effect));
  const paused = m.tickWeaponBurnV275(effect, 0);
  assert.equal(paused.damage, 0); assert.deepEqual(paused.state, effect);
  effect = m.tickWeaponBurnV275(effect, 0.3).state;
  effect = m.applyWeaponBurnV275(effect, "wrist-cannon", "city-wrist-launcher-phg", "projectile");
  assert.equal(effect.pulseRemainingSeconds, 0.2, "refresh cannot defer the next damage pulse");
  const saved = JSON.parse(JSON.stringify(effect));
  const ticked = m.tickWeaponBurnV275(saved, 0.2);
  assert.equal(ticked.damage, 2); assert.equal(ticked.pulses, 1);
  assert.equal(saved.pulseRemainingSeconds, 0.2);
  const expires = m.tickWeaponBurnV275(ticked.state, 10);
  assert.equal(expires.state, null);
  assert.deepEqual(m.tickWeaponBurnV275(saved, 1, true), { state: null, damage: 0, pulses: 0 });
  assert.equal(m.isWeaponBurnSnapshotV275({ ...saved, pulseRemainingSeconds: 0 }), false);
});

test("burn pulses survive fractional frame boundaries and checkpoint reloads", () => {
  for (const [weapon, model, contact, expected, damage] of [
    ["wrist-cannon", "city-wrist-launcher-phg", "projectile", 8, 2],
    ["sword", "father-yautja-sword-phg", "blade", 5, 2.5],
  ]) {
    let effect = m.applyWeaponBurnV275(null, weapon, model, contact);
    for (let frame = 0; frame < 24; frame++) effect = m.tickWeaponBurnV275(effect, 0.02).state;
    const early = m.tickWeaponBurnV275(effect, 0.019999);
    assert.equal(early.pulses, 0);
    assert.equal(early.state.pulseRemainingSeconds, 0.000001);
    const first = m.tickWeaponBurnV275(effect, 0.0199998);
    assert.equal(first.pulses, 1);
    assert.equal(first.damage, damage);
    const saved = JSON.parse(JSON.stringify(first.state));
    assert.ok(m.isWeaponBurnSnapshotV275(saved));
    assert.equal(saved.pulseRemainingSeconds, 0.5);
    const rest = m.tickWeaponBurnV275(saved, 5);
    assert.equal(rest.pulses + first.pulses, expected);
    assert.equal(rest.damage + first.damage, expected * damage);
    assert.equal(rest.state, null);
  }
});

test("burn cadence stays on the struck hydra head at 60 Hz", () => {
  const strike = (prior, head) => m.applyWeaponBurnV275(prior, "wrist-cannon", "city-wrist-launcher-phg", "projectile", head);
  let wound = strike(null, "morsure");
  for (let frame = 0; frame < 29; frame++) wound = m.tickWeaponBurnV275(wound, 1 / 60).state;
  const same = strike(wound, "morsure");
  const other = strike(wound, "bile");
  assert.equal(m.tickWeaponBurnV275(same, 1 / 60).damage, 2);
  assert.equal(other.targetPart, "bile");
  assert.equal(other.pulseRemainingSeconds, 0.5);
  assert.equal(m.tickWeaponBurnV275(other, 1 / 60).damage, 0);
  assert.equal(m.tickWeaponBurnV275(other, 0.5).damage, 2);
  assert.equal(m.isWeaponBurnSnapshotV275({ ...other, targetPart: ["bile"] }), false);
});
