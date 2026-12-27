import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const compiled = await build({ stdin: { contents: ["save", "data", "systems/arsenal", "systems/huntSystems", "systems/weaponModelGameplay", "systems/weaponCraftV1",
  "systems/harvestInventoryV112", "systems/clanWarHeroContractV116"].map(file => `export * from "./app/game/${file}";`).join(""), resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));
const lot = (speciesId, partId, count) => ({ speciesId, partId, label: partId, count, qualityTotal: count * 60 });
/** A hunter with everything the forge asks for. */
const hunter = () => {
  const s = api.defaultSave("2026-12-23T00:00:00.000Z");
  s.profile.honor = 1000;
  s.inventory.weaponUpgrades["plasma-caster"] = 2; s.inventory.weaponUpgrades.wristblades = 2;
  s.inventory.harvestV112.archive = [lot("oseris-iv--mist-pouncer", "hide", 9), lot("xeno-drone", "bone", 9), lot("echange-clan-v147", "CL7", 9)];
  return s;
};

test("every tree is complete: three branches, two pieces, known materials that divide the cost", () => {
  for (const { id } of api.WEAPONS) for (const branch of api.CRAFT_BRANCHES_V1) for (const step of [1, 2]) {
    const rung = api.craftRungV1(id, branch, step);
    assert.equal(!!rung, api.hasWeaponCraftV1(id));
    if (!rung) continue;
    const quote = api.quoteWeaponCraftV1(hunter(), id, branch, step);
    assert.ok(rung.name && rung.text && Object.keys(rung.effect).length && rung.needs.every(kind => kind in api.CRAFT_MATERIALS_V1));
    assert.ok(Object.values(quote.materials).every(Number.isInteger));
  }
  assert.equal(api.hasWeaponCraftV1("wrist-shield"), false);
});

test("only beasts, machines and forge lots feed the forge: never a trophy, a human or a hunter", () => {
  const of = (speciesId, partId) => api.craftMaterialOfV1({ speciesId, partId });
  assert.deepEqual([of("oseris-iv--mist-pouncer", "hide"), of("xeno-drone", "bone"), of("weyland-synth", "component"), of("nivalis-k--rime-automaton", "component"), of("echange-clan-v147", "CL15")],
    ["bone", "chitin", "component", "metal", "metal"]);
  for (const part of ["bone", "hide", "tissue", "skull", "head", "spine", "hand", "eye", "ear", "finger", "tooth", "jaw"]) assert.equal(of("rifle-soldier", part), null, part);
  for (const part of ["mandible", "head", "tooth", "bone", "hide"]) assert.equal(of("bad-blood-duelist", part), null, part);
  assert.equal(of("xeno-drone", "head"), null);
  assert.equal(of("echange-clan-v147", "CL3"), null);
});

test("one piece costs honour and materials once, and leaves the source save untouched", () => {
  const s = hunter(), before = structuredClone(s), r = api.forgeWeaponCraftV1(s, "wristblades", "stealth", 1);
  assert.equal(r.ok, true); assert.deepEqual(s, before);
  assert.equal(r.save.profile.honor, 1000 - r.quote.honor);
  assert.equal(api.craftStockV1(r.save.inventory).bone, api.craftStockV1(s.inventory).bone - 2);
  assert.equal(api.craftStockV1(r.save.inventory).chitin, api.craftStockV1(s.inventory).chitin);
  const again = api.forgeWeaponCraftV1(r.save, "wristblades", "stealth", 1);
  assert.equal(again.ok, false); assert.equal(again.quote.refusal, "done"); assert.equal(again.save, r.save);
});

test("loose parts go first, poorest first; mounted trophies and open work stay", () => {
  const s = hunter(), run = "jungle-vey:0:", part = (corpse, quality, stage = "raw") => ({ id: `${run}${corpse}:hide`, sourceId: run + corpse, speciesId: "oseris-iv--mist-pouncer", partId: "hide",
    label: "Peau", quality, massKg: 3, volumeUnits: 2, stage });
  s.inventory.harvestV112.specimens = [part("a", 90), part("b", 20), part("c", 50), part("d", 10)];
  s.inventory.harvestV112.jobs = [{ id: `${run}d:hide:cleaned`, specimenId: `${run}d:hide`, fromStage: "raw", toStage: "cleaned", unitsDone: 0, unitsRequired: 3, costPaid: 2, status: "paused" }];
  assert.ok(api.normalizeHarvestInventoryV112(s.inventory.harvestV112));
  assert.equal(api.craftStockV1(s.inventory).bone, 12);
  const r = api.forgeWeaponCraftV1(s, "wristblades", "stealth", 1);
  assert.equal(r.ok, true);
  assert.deepEqual(r.save.inventory.harvestV112.specimens.map(item => item.quality), [90, 10]);
  assert.equal(r.save.inventory.harvestV112.jobs.length, 1);
});

test("the ladder holds: forge level, first piece, honour above the rank, materials", () => {
  const refusal = (change, branch = "power", step = 1) => { const s = hunter(); change(s); return api.quoteWeaponCraftV1(s, "wristblades", branch, step).refusal; };
  assert.equal(refusal(() => {}), null);
  assert.equal(refusal(() => {}, "power", 2), "previous");
  assert.equal(refusal(s => { s.inventory.weaponUpgrades.wristblades = 0; }), "level");
  assert.equal(refusal(s => { s.profile.honor = 59; }), "honor");
  assert.equal(refusal(s => { s.profile.rankId = "blooded"; s.profile.honor = 1559; }), "honor");
  assert.equal(refusal(s => { s.profile.rankId = "blooded"; s.profile.honor = 1560; }), null);
  assert.equal(refusal(s => { s.inventory.harvestV112.archive = []; }), "materials");
  assert.equal(refusal(s => { s.inventory.unlockedWeaponIds = ["plasma-caster"]; }), "locked");
  assert.equal(refusal(s => { s.inventory.weaponCraftV1 = { version: 2, weapons: {} }; }), "unreadable");
});

test("one mastery a weapon: mounting another branch takes the first one down to its first piece", () => {
  let s = hunter();
  for (const [branch, step] of [["power", 1], ["stealth", 1], ["power", 2]]) { const r = api.forgeWeaponCraftV1(s, "wristblades", branch, step); assert.equal(r.ok, true, branch + step); s = r.save; }
  const r = api.forgeWeaponCraftV1(s, "wristblades", "stealth", 2);
  assert.equal(r.quote.replaces, "power"); assert.equal(r.ok, true);
  assert.deepEqual(api.craftStepsV1(r.save.inventory, "wristblades"), { power: 1, stealth: 2, utility: 0 });
});

test("the pieces change the blow that is really struck", () => {
  const stats = (inventory, id) => api.effectiveWeaponStats(id, inventory.weaponUpgrades[id] ?? 0, inventory.weaponCraftV1);
  const s = hunter(), attack = inventory => api.resolveWeaponModelAttack("wristblades", stats(inventory, "wristblades"));
  const bare = attack(s.inventory), craft = steps => ({ ...s.inventory, weaponCraftV1: { version: 1, weapons: { wristblades: { power: 0, stealth: 0, utility: 0, ...steps } } } });
  assert.deepEqual(stats(s.inventory, "wristblades"), api.effectiveWeaponStats("wristblades", 2));
  assert.ok(attack(craft({ power: 1 })).damage > bare.damage);
  assert.equal(attack(craft({ power: 2 })).maxTargetHits, bare.maxTargetHits + 1);
  assert.ok(attack(craft({ stealth: 2 })).noiseRadius < bare.noiseRadius * .55);
  assert.ok(attack(craft({ utility: 2 })).cooldownSeconds < bare.cooldownSeconds && attack(craft({ utility: 2 })).staminaCost < bare.staminaCost);
  const caster = steps => api.resolveWeaponModelAttack("plasma-caster", stats({ ...s.inventory, weaponCraftV1: { version: 1, weapons: { "plasma-caster": { power: 0, stealth: 0, utility: 0, ...steps } } } }, "plasma-caster"), 1);
  assert.ok(caster({ power: 2 }).splashRadius > caster({}).splashRadius * 1.3);
  assert.ok(caster({ utility: 1 }).energyCost < caster({}).energyCost);
});

test("the record survives the save and the war projection, and a broken one is refused, not replaced", () => {
  const forged = api.forgeWeaponCraftV1(hunter(), "wristblades", "power", 1).save;
  const reread = api.normalizeSave(JSON.parse(JSON.stringify(forged)));
  assert.deepEqual(reread.inventory.weaponCraftV1, forged.inventory.weaponCraftV1);
  assert.equal("weaponCraftV1" in api.normalizeSave(api.defaultSave("2026-12-23T00:00:00.000Z")).inventory, false);
  assert.deepEqual(api.importWarHeroHunterV116(forged, forged.appearance).inventory.weaponCraftV1, forged.inventory.weaponCraftV1);
  for (const weapons of [{ "wrist-shield": { power: 1, stealth: 0, utility: 0 } }, { wristblades: { power: 2, stealth: 2, utility: 0 } }, { wristblades: { power: 3, stealth: 0, utility: 0 } }, { wristblades: { power: 1 } }]) {
    const broken = structuredClone(forged); broken.inventory.weaponCraftV1 = { version: 1, weapons };
    assert.equal(api.normalizeWeaponCraftV1(broken.inventory.weaponCraftV1), null);
    assert.equal(api.parseSaveImport(JSON.stringify(broken)).save, null);
  }
});
