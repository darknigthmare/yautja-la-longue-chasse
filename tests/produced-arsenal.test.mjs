import { assertProducedArsenalSourceCompositionV329, composedProducedArsenalSourceV329 } from "./helpers/produced-arsenal-sources-v329.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { confirmedBadlandsEraFixtureV1 } from './helpers/badlands-era-fixture-v1.mjs';

const root = fileURLToPath(new URL("../", import.meta.url));
const raw = composedProducedArsenalSourceV329;
const bundle = await build({
  stdin: { contents: `
    export * from "./app/game/producedArsenal.ts";
    export { createSpaceRoutesV159, SPACE_ROUTES_V159 } from "./app/game/systems/spaceRoutesV159.ts";
    export { WEAPONS, WEAPON_BY_ID, GEAR, PRODUCED_WEAPON_FAMILY_IDS } from "./app/game/data.ts";
    export { effectiveWeaponStats } from "./app/game/systems/arsenal.ts";
    export { resolveHunterWeaponAttack, hunterMeleeWeaponFor, hunterWeaponUsesHandAim,
      hunterWeaponIsCarried, hunterWeaponImpactControl } from "./app/game/systems/huntSystems.ts";
    export { createHuntMeleeState, requestHuntMeleeAttack, stepHuntMeleeCombat,
      currentHuntMeleeAttack, resolveHuntMeleeHitbox } from "./app/game/systems/huntMeleeCombat.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
});
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

function saveFixture() {
  return {
    ...confirmedBadlandsEraFixtureV1(m),
    ownerMarker: "do-not-replace",
    inventory: {
      unlockedWeaponIds: m.WEAPONS.map(weapon => weapon.id),
      unlockedGearIds: m.GEAR.map(gear => gear.id),
      unlockedArmorIds: ["hunter"],
      weaponUpgrades: Object.fromEntries(m.WEAPONS.map(weapon => [weapon.id, 0])),
      gearUpgrades: Object.fromEntries(m.GEAR.map(gear => [gear.id, 0])),
      armorUpgrades: { hunter: 0, scout: 0, berserker: 0 },
    },
    loadout: { armorId: "hunter", weaponIds: ["wristblades", "combistick"], gearIds: ["motion-sensor", "audio-decoy"] },
    appearance: { presetId: "jungle-hunter", officialSelectionsV181: { arme: "source-reference-kept" } },
  };
}

test("every declared produced model and preferred image is admitted once, with native PNG bytes", async () => {
  assertProducedArsenalSourceCompositionV329(m);
  assert.equal(m.PRODUCED_ARSENAL.length, raw.entries.length);
  assert.equal(m.PRODUCED_ARSENAL_ASSETS.length, raw.assets.length);
  assert.equal(new Set(m.PRODUCED_ARSENAL.map(entry => entry.id)).size, raw.entries.length);
  for (const asset of m.PRODUCED_ARSENAL_ASSETS) {
    const bytes = await readFile(root + "public" + asset.src);
    assert.equal(bytes.length, asset.bytes, asset.id);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, asset.id);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
  }
});

test("states, paired components and Emissary views do not create extra inventory weapons", () => {
  const city = m.producedArsenalById("city-combistick");
  assert.equal(m.producedArsenalEntryVisual(city, "folded").id, "city-combistick-collapsed");
  assert.equal(m.producedArsenalEntryVisual(city).id, "city-combistick-extended");
  const kwei = m.producedArsenalById("kwei-combi-sword-neca");
  assert.equal(m.producedArsenalEntryVisual(kwei, "folded").id, "kwei-yautja-sword-collapsed-neca");
  assert.equal(m.producedArsenalEntryVisual(kwei).id, "kwei-yautja-sword-extended-neca");
  const dek = m.producedArsenalById("dek-whip-neca");
  assert.equal(m.producedArsenalEntryVisual(dek, "coiled").id, "dek-razor-grass-whip-coiled-neca");
  assert.equal(m.producedArsenalEntryVisual(dek).id, "dek-razor-grass-whip-extended-neca");
  const emissary = m.producedArsenalById("emissary-neca-rifle");
  assert.equal(emissary.referenceIds.length, 2);
  assert.equal(emissary.visuals.length, 2);
  assert.equal(m.producedArsenalById("emissary2-rifle-packout-view-neca"), null);
  const alpha = m.equipProducedArsenal(saveFixture(), "alpha-wrist-blades");
  assert.equal(m.producedArsenalVisualsFor(alpha.save.appearance, "wristblades").length, 2);
  assert.equal(m.producedArsenalVisualFor(alpha.save.appearance, "wristblades").id, "alpha-wrist-blade-long-r3");
});

// Models reserved for Bad Bloods are equipped by a hunter the clan has declared one.
const BAD_BLOOD_MODELS = new Set(JSON.parse(readFileSync(new URL("../app/game/data/badBloodContentV1.json", import.meta.url), "utf8")).arsenalEntryIds);

test("all models equip their own functional family without granting or mutating inventory", () => {
  for (const entry of m.PRODUCED_ARSENAL) {
    const save = saveFixture();
    if (BAD_BLOOD_MODELS.has(entry.id)) {
      assert.equal(m.equipProducedArsenal(save, entry.id).failure, "bad-blood-only", entry.id);
      save.justice = { ...save.justice, declaration: "bad-blood" };
    }
    const before = JSON.stringify(save);
    const result = m.equipProducedArsenal(save, entry.id);
    assert.equal(result.ok, true, entry.id);
    assert.equal(JSON.stringify(save), before, entry.id);
    assert.strictEqual(result.save.inventory, save.inventory, entry.id);
    assert.equal(result.save.ownerMarker, save.ownerMarker);
    assert.equal(result.save.appearance.officialSelectionsV181.arme, "source-reference-kept");
    assert.equal(result.save.appearance.producedArsenalSelections[entry.binding.id], entry.id);
    const equipped = entry.binding.kind === "weapon" ? result.save.loadout.weaponIds : result.save.loadout.gearIds;
    assert.ok(equipped.includes(entry.binding.id), entry.id);
    assert.equal(m.selectedProducedArsenal(result.save.appearance, entry.binding.id).id, entry.id);
    assert.equal(m.producedArsenalVisualFor(result.save.appearance, entry.binding.id).id, entry.defaultAssetId);
  }
});

test("locked families and malformed selection IDs fail closed", () => {
  const save = saveFixture();
  save.inventory.unlockedWeaponIds = ["wristblades", "combistick", "plasma-caster"];
  save.inventory.unlockedGearIds = ["motion-sensor", "audio-decoy"];
  for (const id of ["emissary-neca-rifle", "city-net-launcher", "dek-whip-neca"]) {
    const result = m.equipProducedArsenal(save, id);
    assert.deepEqual(result, { ok: false, save, failure: "locked" });
    assert.strictEqual(result.save, save);
  }
  assert.equal(m.equipProducedArsenal(save, "unknown-png-r7").failure, "unknown-item");
  assert.deepEqual(m.normalizeProducedArsenalSelections({
    rifle: "emissary-neca-rifle", "yautja-bow": "emissary-neca-rifle", sword: "samurai-katana-neca-r99",
    unknown: "samurai-katana-neca", netgun: "city-net-launcher",
  }), { rifle: "emissary-neca-rifle", netgun: "city-net-launcher" });
  assert.equal(m.normalizeProducedArsenalSelections([]), undefined);
  assert.equal(m.normalizeProducedArsenalSelections(null), undefined);
  assert.equal(m.selectedProducedArsenal({}, "combistick"), null);
  for (const id of m.PRODUCED_WEAPON_FAMILY_IDS) assert.ok(m.producedArsenalVisualFor({}, id), id);
});

test("bad asset identity, duplicate models and invalid family bindings are not compiled", () => {
  const first = raw.entries[0];
  const duplicate = structuredClone(raw);
  duplicate.entries.push(structuredClone(first));
  assert.ok(!m.compileProducedArsenalCatalogue(duplicate).entries.some(entry => entry.id === first.id));
  const wrongFamily = structuredClone(raw);
  wrongFamily.entries[0].binding.id = "constructor";
  assert.ok(!m.compileProducedArsenalCatalogue(wrongFamily).entries.some(entry => entry.id === first.id));
  const badAsset = structuredClone(raw);
  const asset = badAsset.assets.find(item => item.id === first.defaultAssetId);
  asset.src = "https://invalid.example/other.png";
  assert.ok(!m.compileProducedArsenalCatalogue(badAsset).entries.some(entry => entry.id === first.id));
});

test("a firearm without its native launch point is not exposed as an equipable model", () => {
  const firearms = raw.entries.filter(entry => ["rifle", "energy-rifle", "spear-gun", "wrist-cannon"].includes(entry.binding.id));
  const installed = new Set(firearms.map(entry => entry.id));
  for (const id of ["ahab-engineer-gun", "broken-tusk-rifle-neca", "emissary-neca-rifle",
    "feral-spear-gun-neca", "fugitive-lab-rifle-neca", "scarface-spear-gun", "assassin-wrist-cannon-neca", "handheld-plasma-caster-phg"]) {
    assert.ok(installed.has(id), `Historical firearm ${id} remains covered`);
  }
  assert.deepEqual(m.PRODUCED_ARSENAL.filter(entry =>
    ["rifle", "energy-rifle", "spear-gun", "wrist-cannon"].includes(entry.binding.id)).map(entry => entry.id),
  firearms.map(entry => entry.id), "Every installed firearm is admitted before its muzzle is removed");
  for (const entry of firearms) {
    const bad = structuredClone(raw);
    delete bad.assets.find(asset => asset.id === entry.defaultAssetId).muzzle;
    assert.ok(!m.compileProducedArsenalCatalogue(bad).entries.some(item => item.id === entry.id), entry.id);
  }
});

test("native grip maps exactly to the same rig pivot under scale and rotation", () => {
  const visual = m.producedArsenalEntryVisual(m.producedArsenalById("samurai-katana-neca"));
  const sourcePivot = { x: 120, y: 680 }, rigPivot = { x: 218, y: 229 };
  const p = m.producedArsenalRigPlacement(visual, { sourcePivot, rigPivot, longSideRigPx: 155, rotationDegrees: -73, flipX: true });
  const t = p.sourceToRig;
  assert.ok(Math.abs(t.a * sourcePivot.x + t.c * sourcePivot.y + t.e - rigPivot.x) < 1e-8);
  assert.ok(Math.abs(t.b * sourcePivot.x + t.d * sourcePivot.y + t.f - rigPivot.y) < 1e-8);
  const x = p.placement.x + sourcePivot.x * p.scale;
  const y = p.placement.y + sourcePivot.y * p.scale;
  assert.ok(Math.abs(p.registration.a * x + p.registration.c * y + p.registration.e - rigPivot.x) < 1e-8);
  assert.ok(Math.abs(p.registration.b * x + p.registration.d * y + p.registration.f - rigPivot.y) < 1e-8);
  const leftFacing = m.producedArsenalRigPlacement(visual, { sourcePivot, rigPivot,
    longSideRigPx: 155, rotationDegrees: 0, flipX: true });
  const q = leftFacing.sourceToRig;
  // Mirroring a left-facing source must point right while retaining its vertical profile.
  const muzzle = { x: sourcePivot.x - 64, y: sourcePivot.y };
  assert.ok(q.a * muzzle.x + q.c * muzzle.y + q.e > rigPivot.x);
  assert.ok(Math.abs(q.b * muzzle.x + q.d * muzzle.y + q.f - rigPivot.y) < 1e-8);
  assert.ok(q.b * sourcePivot.x + q.d * (sourcePivot.y - 32) + q.f < rigPivot.y);
  assert.ok(Math.abs(q.a * q.d - q.b * q.c + leftFacing.scale ** 2) < 1e-8);
});

test("inspected left-facing firearm profiles point along rig +X without inverting their grip", () => {
  // Observed native barrel axes from the source-image registration audit.
  const axes = [
    ["fugitive-lab-rifle-neca", { x: 1390, y: 350 }, { x: 110, y: 350 }],
    ["jungle-plasmacaster-barrel", { x: 1450, y: 380 }, { x: 170, y: 500 }],
    ["boar-removable-shoulder-cannon-neca", { x: 1000, y: 310 }, { x: 130, y: 310 }],
  ];
  for (const [id, from, to] of axes) {
    const visual = m.PRODUCED_ARSENAL_ASSETS.find(asset => asset.id === id);
    assert.equal(visual.registration.flipX, true, id);
    const fit = m.producedArsenalRigPlacement(visual);
    const q = fit.sourceToRig;
    const transform = point => ({ x: q.a * point.x + q.c * point.y + q.e,
      y: q.b * point.x + q.d * point.y + q.f });
    const grip = transform(visual.pivot), start = transform(from), muzzle = transform(to);
    assert.ok(Math.abs(grip.x - fit.pivot.x) < 1e-8, id);
    assert.ok(Math.abs(grip.y - fit.pivot.y) < 1e-8, id);
    assert.ok(muzzle.x > start.x, id);
    assert.ok(Math.abs(muzzle.y - start.y) < .002, id);
    assert.ok(transform({ x: visual.pivot.x, y: visual.pivot.y - 20 }).y < grip.y, id);
    assert.ok(q.a * q.d - q.b * q.c < 0, id);
  }
});

test("new ranged profiles have distinct resources, firing behavior and recovery", () => {
  const attack = (id, seconds = 0) => m.resolveHunterWeaponAttack(id, m.effectiveWeaponStats(id, 0), seconds);
  const rifle = attack("rifle"), chargedRifle = attack("rifle", 9);
  assert.equal(rifle.family, "firearm");
  assert.equal(rifle.damage, chargedRifle.damage);
  assert.equal(rifle.ammoCost, 1);
  assert.equal(rifle.recovery, "none");
  assert.equal(rifle.energyCost, 0);
  const spear = attack("spear-gun");
  assert.equal(spear.family, "spear-launcher");
  assert.equal(spear.recovery, "pickup");
  assert.equal(spear.energyCost, 0);
  const energy = attack("energy-rifle", 2);
  assert.ok(energy.damage > attack("energy-rifle").damage);
  assert.ok(energy.energyCost > attack("energy-rifle").energyCost);
  assert.equal(energy.ammoCost, 0);
  assert.ok(energy.splashRadius > 0);
  assert.equal(attack("shuriken").recovery, "pickup");
  assert.equal(attack("grappling-hook").recovery, "return");
  assert.ok(m.hunterWeaponImpactControl("grappling-hook").restrainSeconds > 0);
  assert.ok(m.hunterWeaponImpactControl("grappling-hook").pullSpeedPx > 0);
  assert.ok(m.hunterWeaponUsesHandAim("rifle"));
  assert.equal(m.hunterWeaponUsesHandAim("plasma-caster"), false);
});

test("each new melee family drives real combo state with its own reach and cadence", () => {
  for (const id of ["polearm", "sword", "heavy-melee", "hook", "whip"]) {
    const stats = m.effectiveWeaponStats(id, 0);
    const attack = m.resolveHunterWeaponAttack(id, stats);
    assert.equal(m.hunterMeleeWeaponFor(id, 0), id);
    assert.equal(attack.projectileRadius, 0);
    assert.equal(attack.ammoCost, 0);
    const started = m.requestHuntMeleeAttack(m.createHuntMeleeState(), {
      weaponId: id, damage: attack.damage, cooldownSeconds: attack.cooldownSeconds, reachPx: attack.meleeReachPx,
      maxTargetHits: attack.maxTargetHits, noiseLoudness: attack.noiseLoudness, noiseRadius: attack.noiseRadius,
    }, 1);
    assert.equal(started.started, true, id);
    const spec = m.currentHuntMeleeAttack(started.state);
    assert.equal(spec.reachPx, attack.meleeReachPx, id);
    assert.ok(spec.damage > 0, id);
    assert.ok(spec.recoverySeconds > 0, id);
  }
  assert.equal(m.hunterMeleeWeaponFor("combistick", 0), "wristblades");
  assert.equal(m.hunterMeleeWeaponFor("rifle", 24), "wristblades");
});
