import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { confirmedBadlandsEraFixtureV1 } from './helpers/badlands-era-fixture-v1.mjs';

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: `
    export * from "./app/game/producedArsenal.ts";
    export { createSpaceRoutesV159, SPACE_ROUTES_V159 } from "./app/game/systems/spaceRoutesV159.ts";
    export { PRODUCED_WEAPON_FAMILY_IDS, WEAPONS, GEAR } from "./app/game/data.ts";
    export { defaultSave, normalizeSave, normalizeHunterAppearanceV146, writeSaveWithStatus, loadSave } from "./app/game/save.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
});
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

test("legacy appearances stay additive and malformed produced references disappear", () => {
  const save = m.defaultSave("2026-12-04T10:00:00.000Z");
  assert.equal("producedArsenalSelections" in m.normalizeSave(save).appearance, false);
  const appearance = m.normalizeHunterAppearanceV146({ ...save.appearance, producedArsenalSelections: {
    sword: "samurai-katana-neca", rifle: "samurai-katana-neca", invalid: "city-smart-disc",
  } });
  assert.deepEqual(appearance.producedArsenalSelections, { sword: "samurai-katana-neca" });
});

test("an earlier-sorting new model does not change the default art of an existing saved heavy weapon", () => {
  const legacy = m.defaultSave("2026-12-04T10:00:00.000Z");
  legacy.inventory.unlockedWeaponIds = m.WEAPONS.map(weapon => weapon.id);
  legacy.loadout.weaponIds = ["wristblades", "heavy-melee"];
  const restored = m.normalizeSave(JSON.parse(JSON.stringify(legacy)));
  assert.equal(restored.appearance.producedArsenalSelections, undefined);
  const models = m.producedArsenalForEquipment("heavy-melee").map(entry => entry.id);
  assert.ok(models.indexOf("exiled-hook-war-club-phg") >= 0);
  assert.ok(models.indexOf("exiled-hook-war-club-phg") < models.indexOf("scarface-maul"));
  assert.equal(m.selectedProducedArsenal(restored.appearance, "heavy-melee").id, "scarface-maul");

  const chosen = m.equipProducedArsenal(restored, "exiled-hook-war-club-phg");
  assert.equal(chosen.ok, true);
  assert.equal(m.selectedProducedArsenal(chosen.save.appearance, "heavy-melee").id, "exiled-hook-war-club-phg");
  assert.equal(m.selectedProducedArsenal(restored.appearance, "heavy-melee").id, "scarface-maul");
});

test("a reduced catalogue retains explicit choices and falls back within the correct family", () => {
  const reduced = m.PRODUCED_ARSENAL.filter(entry => entry.id !== "scarface-maul");
  const fallback = m.selectedProducedArsenal({}, "heavy-melee", reduced);
  assert.ok(reduced.includes(fallback));
  assert.equal(fallback.binding.id, "heavy-melee");
  assert.notEqual(fallback.id, "scarface-maul");
  assert.equal(m.selectedProducedArsenal({ producedArsenalSelections: {
    "heavy-melee": "warrior-battle-axe-neca",
  } }, "heavy-melee", reduced).id, "warrior-battle-axe-neca");
  assert.equal(m.selectedProducedArsenal({ producedArsenalSelections: {
    "heavy-melee": "scarface-maul",
  } }, "heavy-melee", reduced), fallback);
  assert.equal(m.selectedProducedArsenal({}, "heavy-melee", reduced.filter(entry => entry.binding.id !== "heavy-melee")), null);
  assert.equal(m.selectedProducedArsenal({}, "wristblades", reduced), null, "original families keep their legacy art");
});

test("LOT14 Bad Blood models preserve legacy defaults and both chosen identities across weapon switching and reload", () => {
  const legacy = m.defaultSave("2026-12-05T06:00:00.000Z");
  legacy.inventory.unlockedWeaponIds = m.WEAPONS.map(weapon => weapon.id);
  assert.equal(m.selectedProducedArsenal(legacy.appearance, "sword").id, "golden-angel-sword");
  assert.equal(m.selectedProducedArsenal(legacy.appearance, "polearm").id, "ahab-spear");
  const swords = m.producedArsenalForEquipment("sword").map(entry => entry.id);
  assert.ok(swords.indexOf("bad-blood-deluxe-sword-neca") < swords.indexOf("golden-angel-sword"));

  const first = m.equipProducedArsenal(legacy, "bad-blood-deluxe-sword-neca");
  assert.equal(first.ok, true);
  const second = m.equipProducedArsenal(first.save, "bad-blood-ultimate-spear-neca");
  assert.equal(second.ok, true);
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  assert.equal(m.writeSaveWithStatus(second.save, storage, "lot14-bad-blood").persisted, true);
  const restored = m.loadSave(storage, "lot14-bad-blood");
  assert.equal(restored.appearance.producedArsenalSelections.sword, "bad-blood-deluxe-sword-neca");
  assert.equal(restored.appearance.producedArsenalSelections.polearm, "bad-blood-ultimate-spear-neca");
  assert.ok(restored.loadout.weaponIds.includes("polearm"));
  assert.equal(m.producedArsenalVisualFor(restored.appearance, "sword").id, "bad-blood-deluxe-sword-neca");
  assert.equal(m.producedArsenalVisualFor(restored.appearance, "polearm").id, "bad-blood-ultimate-spear-neca");
  const reselected = m.equipProducedArsenal(restored, "bad-blood-deluxe-sword-neca");
  assert.equal(reselected.ok, true);
  assert.ok(reselected.save.loadout.weaponIds.includes("sword"));
  assert.equal(reselected.save.appearance.producedArsenalSelections.polearm, "bad-blood-ultimate-spear-neca");
  assert.equal(legacy.appearance.producedArsenalSelections, undefined);
});

// Models reserved for Bad Bloods are equipped by a hunter the clan has declared one.
const BAD_BLOOD_MODELS = new Set(JSON.parse(readFileSync(new URL("../app/game/data/badBloodContentV1.json", import.meta.url), "utf8")).arsenalEntryIds);

test("every model selection survives the real campaign serializer and reload", () => {
  for (const entry of m.PRODUCED_ARSENAL) {
    let save = m.defaultSave("2026-12-04T10:00:00.000Z");
    Object.assign(save, confirmedBadlandsEraFixtureV1(m, save.createdAt));
    save.inventory.unlockedWeaponIds = m.WEAPONS.map(weapon => weapon.id);
    save.inventory.unlockedGearIds = m.GEAR.map(gear => gear.id);
    if (BAD_BLOOD_MODELS.has(entry.id)) {
      assert.equal(m.equipProducedArsenal(save, entry.id).failure, "bad-blood-only", entry.id);
      save.justice.declaration = "bad-blood";
    }
    const equipped = m.equipProducedArsenal(save, entry.id);
    assert.equal(equipped.ok, true, entry.id);
    const values = new Map();
    const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
    const result = m.writeSaveWithStatus(equipped.save, storage, "arsenal-roundtrip");
    assert.equal(result.persisted, true, entry.id);
    save = m.loadSave(storage, "arsenal-roundtrip");
    assert.equal(save.appearance.producedArsenalSelections[entry.binding.id], entry.id, entry.id);
    assert.equal(m.producedArsenalVisualFor(save.appearance, entry.binding.id).id, entry.defaultAssetId, entry.id);
    const ids = entry.binding.kind === "weapon" ? save.loadout.weaponIds : save.loadout.gearIds;
    assert.ok(ids.includes(entry.binding.id), entry.id);
  }
});

test("LOT15 net models share one gear slot and preserve legacy appearance across switching and real reload", () => {
  const legacy = m.defaultSave("2026-12-05T12:00:00.000Z");
  legacy.inventory.unlockedGearIds = m.GEAR.map(gear => gear.id);
  legacy.loadout.gearIds = ["netgun", "motion-sensor"];
  const restoredLegacy = m.normalizeSave(JSON.parse(JSON.stringify(legacy)));
  assert.equal(restoredLegacy.appearance.producedArsenalSelections, undefined);
  assert.equal(m.producedArsenalVisualFor(restoredLegacy.appearance, "netgun"), null,
    "an old unselected net retains its legacy artwork");
  const weapons = [...restoredLegacy.loadout.weaponIds];
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  let save = restoredLegacy;
  for (const id of ["city-net-launcher", "net-gun-phg", "city-net-launcher"]) {
    const selected = m.equipProducedArsenal(save, id);
    assert.equal(selected.ok, true, id);
    assert.strictEqual(selected.save.inventory, save.inventory, id);
    assert.equal(m.writeSaveWithStatus(selected.save, storage, "lot15-net-model").persisted, true);
    save = m.loadSave(storage, "lot15-net-model");
    assert.equal(save.appearance.producedArsenalSelections.netgun, id);
    assert.deepEqual(save.loadout.gearIds, ["netgun", "motion-sensor"]);
    assert.deepEqual(save.loadout.weaponIds, weapons);
    assert.equal(m.selectedProducedArsenal(save.appearance, "netgun").id, id);
  }
  assert.equal(m.producedArsenalById("net-gun-phg").binding.kind, "gear");
  const deliveredClub = m.producedArsenalById("war-club-phg");
  assert.equal(deliveredClub?.binding.id, "heavy-melee", "the later delivered War Club has its own existing melee-family identity");
  assert.ok(deliveredClub?.sourceUrls.length > 0, "the recovered production model keeps its reference provenance");
});

test("LOT16 PHG bow and handheld caster preserve legacy models, unlocks and selections through real campaign reload", () => {
  const legacy = m.defaultSave("2026-12-05T16:00:00.000Z");
  legacy.inventory.unlockedWeaponIds = ["wristblades", "combistick", "plasma-caster"];
  assert.equal(m.producedArsenalVisualFor(legacy.appearance, "yautja-bow"), null,
    "an old bow without a model selection keeps its authored legacy image");
  assert.equal(m.selectedProducedArsenal(legacy.appearance, "energy-rifle").id, "ahab-engineer-gun");
  for (const id of ["yautja-bow-phg", "handheld-plasma-caster-phg"])
    assert.equal(m.equipProducedArsenal(legacy, id).failure, "locked", id);
  legacy.inventory.unlockedWeaponIds = m.WEAPONS.map(weapon => weapon.id);
  let save = m.normalizeSave(legacy);
  const inventory = structuredClone(save.inventory), gear = [...save.loadout.gearIds];
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  for (const id of ["yautja-bow-phg", "handheld-plasma-caster-phg", "ahab-engineer-gun", "handheld-plasma-caster-phg", "yautja-bow-phg"]) {
    const entry = m.producedArsenalById(id), selected = m.equipProducedArsenal(save, id);
    assert.equal(selected.ok, true, id);
    assert.deepEqual(selected.save.inventory, inventory, "selection never grants ammo, upgrades or unlocks");
    assert.deepEqual(selected.save.loadout.gearIds, gear);
    assert.equal(m.writeSaveWithStatus(selected.save, storage, "lot16-phg-models").persisted, true);
    save = m.loadSave(storage, "lot16-phg-models");
    assert.equal(save.appearance.producedArsenalSelections[entry.binding.id], id);
    assert.equal(m.producedArsenalVisualFor(save.appearance, entry.binding.id).id, entry.defaultAssetId);
    assert.equal(save.loadout.weaponIds.filter(weapon => weapon === entry.binding.id).length, 1);
  }
  assert.equal(save.appearance.producedArsenalSelections["yautja-bow"], "yautja-bow-phg");
  assert.equal(save.appearance.producedArsenalSelections["energy-rifle"], "handheld-plasma-caster-phg");
  assert.equal(legacy.appearance.producedArsenalSelections, undefined);
  assert.deepEqual(m.normalizeHunterAppearanceV146({ ...save.appearance, producedArsenalSelections: {
    "yautja-bow": "handheld-plasma-caster-phg", "energy-rifle": "yautja-bow-phg",
  } }).producedArsenalSelections, undefined, "cross-family model references do not survive loading");
});

test("existing campaign evidence unlocks new families; a cosmetic choice grants nothing", () => {
  const legacy = m.defaultSave("2026-12-04T10:00:00.000Z");
  legacy.inventory.unlockedWeaponIds = ["wristblades", "combistick", "plasma-caster"];
  legacy.inventory.weaponUpgrades = { wristblades: 1, combistick: 2, "plasma-caster": 1, "yautja-bow": 0, "smart-disc": 0 };
  legacy.appearance.producedArsenalSelections = { rifle: "emissary-neca-rifle" };
  const fresh = m.normalizeSave(legacy);
  assert.equal(fresh.inventory.unlockedWeaponIds.includes("rifle"), false);
  assert.equal(m.equipProducedArsenal(fresh, "emissary-neca-rifle").failure, "locked");
  legacy.profile.honor = 600;
  for (const id of ["jungle-vey", "ice-cryostalker"]) {
    legacy.missionProgress[id] = { ...legacy.missionProgress[id], status: "completed", completions: 1 };
  }
  const experienced = m.normalizeSave(legacy);
  for (const id of ["wristblades", "combistick", "plasma-caster", "yautja-bow", "smart-disc"]) {
    assert.equal(experienced.inventory.weaponUpgrades[id], legacy.inventory.weaponUpgrades[id], id);
    assert.equal(experienced.inventory.unlockedWeaponIds.includes(id), legacy.inventory.unlockedWeaponIds.includes(id), id);
  }
  for (const id of m.PRODUCED_WEAPON_FAMILY_IDS) {
    assert.ok(experienced.inventory.unlockedWeaponIds.includes(id), id);
    assert.equal(experienced.inventory.weaponUpgrades[id], 0, id);
  }
});

test("failed durable writes report failure even when a selection reducer succeeded", () => {
  const save = m.defaultSave("2026-12-04T10:00:00.000Z");
  const selected = m.equipProducedArsenal(save, "samurai-katana-neca");
  assert.equal(selected.ok, true);
  const failed = m.writeSaveWithStatus(selected.save, null, "arsenal-unavailable");
  assert.equal(failed.persisted, false);
  assert.equal(failed.failure, "storage-unavailable");
  assert.equal(save.appearance.producedArsenalSelections, undefined);
});

test("the wrist cannon is additive to old selections and an undelivered flintlock cannot be equipped", () => {
  const legacy = m.defaultSave("2026-12-04T10:00:00.000Z");
  legacy.appearance.producedArsenalSelections = { wristblades: "ahab-wrist-blades-neca", "heavy-melee": "exiled-hook-war-club-phg" };
  legacy.inventory.unlockedWeaponIds = ["wristblades", "combistick", "plasma-caster", "heavy-melee"];
  legacy.loadout.weaponIds = ["wristblades", "heavy-melee"];
  const restored = m.normalizeSave(JSON.parse(JSON.stringify(legacy)));
  assert.deepEqual(restored.appearance.producedArsenalSelections, legacy.appearance.producedArsenalSelections);
  assert.deepEqual(restored.loadout.weaponIds, legacy.loadout.weaponIds);
  assert.equal(restored.inventory.unlockedWeaponIds.includes("wrist-cannon"), false);
  assert.equal(m.equipProducedArsenal(restored, "assassin-wrist-cannon-neca").failure, "locked");
  assert.equal(m.equipProducedArsenal(restored, "golden-angel-flintlock-neca").failure, "unknown-item");
  assert.equal(m.WEAPONS.some(weapon => weapon.id === "flintlock-pistol"), false);
  restored.inventory.unlockedWeaponIds.push("wrist-cannon");
  const equipped = m.equipProducedArsenal(restored, "assassin-wrist-cannon-neca");
  assert.equal(equipped.ok, true);
  assert.equal(equipped.save.appearance.producedArsenalSelections.wristblades, "ahab-wrist-blades-neca");
  assert.equal(equipped.save.appearance.producedArsenalSelections["heavy-melee"], "exiled-hook-war-club-phg");
  assert.deepEqual(equipped.save.loadout.weaponIds, ["wristblades", "wrist-cannon"]);
});
