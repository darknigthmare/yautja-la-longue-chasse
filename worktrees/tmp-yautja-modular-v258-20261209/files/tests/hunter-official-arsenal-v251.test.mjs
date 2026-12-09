import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";
import { build } from "esbuild";
import sharp from "sharp";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterOfficialArsenalLinksV251.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export * from "./app/game/hunterCustomizationCoverageV249.ts";',
    'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
    'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const linked = api.references.filter(reference => api.hunterOfficialArsenalLinksV251(reference.id).length);
const warriorId = "arme-necaother-warrior-fleau-et-hache-neca";

test("46 historical references expose exact registered equipment, reviewed aliases or the explicitly mounted Golden Angel sheath", () => {
  assert.equal(linked.length, 46);
  const hashes = new Set();
  for (const reference of linked) {
    assert.equal(reference.integration, "reference-a-illustrer", "historical source records stay unchanged");
    for (const link of api.hunterOfficialArsenalLinksV251(reference.id)) {
      assert.ok(link.entry.referenceIds.includes(link.sourceReferenceId ?? reference.id));
      assert.ok(link.carriedAccessory === "scabbard" || link.visuals.some(visual => visual.role === "main"));
      if (link.carriedAccessory) {
        assert.equal(reference.id, "v182-golden-dos-ornement-golden-angel-fourreau-dorsal");
        assert.equal(link.entry.id, "golden-angel-sword");
        assert.deepEqual(link.visuals.map(visual => visual.id), ["golden-angel-back-scabbard"]);
      }
      for (const visual of link.visuals) {
        assert.ok(visual.referenceIds.includes(link.sourceReferenceId ?? reference.id));
        assert.ok((link.carriedAccessory === "scabbard" ? ["sheath"] : ["main", "paired"]).includes(visual.role));
        if (hashes.has(visual.id)) continue;
        hashes.add(visual.id);
        const bytes = readPublicAssetV252(root, visual.src);
        assert.ok(bytes, visual.src);
        assert.equal(bytes.subarray(1, 4).toString(), "PNG");
        assert.equal(createHash("sha256").update(bytes).digest("hex"), visual.sha256, visual.id);
      }
    }
  }
});

test("every linked model survives save normalization with the existing body, inventory and loadout intact", () => {
  const original = api.defaultSave();
  const appearance = { ...api.applyHunterMorphologyProfileV185(original.appearance, "hornhead-life-and-death"),
    piecesV146: { chest: { primary: "#123456", secondary: "#654321", accent: null, light: null } },
    producedArsenalSelections: { "yautja-bow": "yautja-bow-phg" } };
  const snapshot = structuredClone(appearance);
  for (const reference of linked) {
    for (const link of api.hunterOfficialArsenalLinksV251(reference.id)) {
      const after = api.applyHunterOfficialVariantV181(appearance, reference.id, link.entry.id);
      const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: after })));
      assert.equal(restored.appearance.producedArsenalSelections[link.entry.binding.id], link.entry.id);
      assert.equal(restored.appearance.officialSelectionsV181[reference.slot], reference.id);
      assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
      assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
      assert.deepEqual(restored.appearance.piecesV146, appearance.piecesV146);
      assert.equal(restored.appearance.producedArsenalSelections["yautja-bow"], "yautja-bow-phg");
      assert.deepEqual(restored.inventory, original.inventory);
      assert.deepEqual(restored.loadout, original.loadout);
      assert.equal(api.selectedProducedArsenal(restored.appearance, link.entry.binding.id).id, link.entry.id);
      assert.equal(api.producedArsenalVisualFor(restored.appearance, link.entry.binding.id).id, link.entry.defaultAssetId);
    }
  }
  assert.deepEqual(appearance, snapshot);
});

test("Warrior's axe and flail remain explicit alternatives and can restore a changed model", () => {
  const links = api.hunterOfficialArsenalLinksV251(warriorId);
  assert.deepEqual(links.map(link => link.entry.id), ["warrior-battle-axe-neca", "warrior-flail-neca"]);
  let appearance = api.defaultSave().appearance;
  appearance = api.applyHunterOfficialVariantV181(appearance, warriorId, links[0].entry.id);
  assert.equal(api.hunterOfficialArsenalSelectedV251(appearance, links[0]), true);
  appearance = api.applyHunterOfficialVariantV181(appearance, warriorId, links[1].entry.id);
  assert.equal(api.hunterOfficialArsenalSelectedV251(appearance, links[0]), false);
  assert.equal(api.hunterOfficialArsenalSelectedV251(appearance, links[1]), true);
  assert.equal(api.producedArsenalVisualFor(appearance, "heavy-melee").id, "warrior-flail-neca-r2");
  appearance = api.applyHunterOfficialVariantV181(appearance, warriorId, links[0].entry.id);
  assert.equal(api.producedArsenalVisualFor(appearance, "heavy-melee").id, "warrior-battle-axe-neca");
});

test("a source-only action and invalid cross-source models never choose a first matching weapon", () => {
  const before = api.defaultSave().appearance;
  const referenceOnly = api.applyHunterOfficialVariantV181(before, warriorId);
  assert.deepEqual(referenceOnly.producedArsenalSelections, before.producedArsenalSelections);
  assert.equal(referenceOnly.officialSelectionsV181.arme, warriorId);
  for (const wrong of ["hornhead-champion-sword-neca", "warrior-flail-neca-r2", "", "invented-weapon"]) {
    assert.strictEqual(api.applyHunterOfficialVariantV181(before, warriorId, wrong), before);
  }
  assert.strictEqual(api.applyHunterOfficialVariantV181(before, "not-an-official-reference", "warrior-flail-neca"), before);
});

test("an unregistered sheath is not promoted by its role alone", () => {
  for (const referenceId of [
    "v185-hornhead-life-and-death-dos-ornement-hornhead-fourreau-dorsal-de-l-epee",
  ]) assert.deepEqual(api.hunterOfficialArsenalLinksV251(referenceId), []);
  for (const invalid of [undefined, null, "Warrior", "flail", "hornhead-champion-sword-neca"]) {
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(invalid), []);
  }
});

test("the explicit Emissary #2 appearance preserves the historical #1 default and uses the existing rifle equip gate", () => {
  const [link] = api.hunterOfficialArsenalLinksV251("v183-emissary2-arme-emissary-2-rifle");
  assert.equal(link.entry.id, "emissary2-neca-rifle-view");
  assert.equal(link.visuals[0].id, "emissary2-rifle-packout-view-neca");
  assert.deepEqual(link.visuals[0].muzzle, { x: 548, y: 32 });
  const legacy = api.producedArsenalById("emissary-neca-rifle");
  assert.equal(legacy.defaultAssetId, "emissary1-rifle-packout-view-neca");
  assert.equal(legacy.visuals.find(image => image.id === link.visuals[0].id).role, "alternate");
  const original = api.defaultSave();
  const selected = { ...original, appearance: { ...original.appearance,
    producedArsenalSelections: { rifle: legacy.id } } };
  const legacyReload = api.normalizeSave(JSON.parse(JSON.stringify(selected)));
  assert.equal(api.producedArsenalVisualFor(legacyReload.appearance, "rifle").id, legacy.defaultAssetId);
  const locked = api.equipProducedArsenal(selected, link.entry.id);
  assert.equal(locked.failure, "locked");
  assert.strictEqual(locked.save, selected);
  const unlocked = { ...selected, inventory: { ...selected.inventory,
    unlockedWeaponIds: [...selected.inventory.unlockedWeaponIds, "rifle"] } };
  const equipped = api.equipProducedArsenal(unlocked, link.entry.id);
  assert.equal(equipped.ok, true);
  assert.deepEqual(equipped.save.inventory, unlocked.inventory);
  assert.equal(equipped.save.loadout.weaponIds.filter(id => id === "rifle").length, 1);
  assert.equal(api.producedArsenalVisualFor(equipped.save.appearance, "rifle").id, link.visuals[0].id);
  assert.equal(api.equipProducedArsenal(equipped.save, legacy.id).save.appearance.producedArsenalSelections.rifle, legacy.id);
});

test("the Emissary #2 grip and launch point lie on the inspected retained source pixels", async () => {
  const [link] = api.hunterOfficialArsenalLinksV251("v183-emissary2-arme-emissary-2-rifle");
  const visual = link.visuals[0];
  const { data, info } = await sharp(readPublicAssetV252(root, visual.src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const point of [visual.pivot, visual.muzzle]) {
    const offset = (point.y * info.width + point.x) * info.channels;
    assert.ok(data[offset + 3] >= 128, `Registered point must be on the actual weapon: ${JSON.stringify(point)}`);
  }
  assert.deepEqual(visual.pivot, { x: 390, y: 1233 }, "historical rear grip is retained");
  assert.deepEqual([...data.subarray((32 * info.width + 548) * info.channels, (32 * info.width + 548) * info.channels + 4)],
    [110, 109, 114, 250], "mouth point remains on the inspected upper barrel lip");
});

test("folded and deployed references share one model without forcing its pose or adding duplicate inventory", () => {
  const original = api.defaultSave();
  const folded = "v183-city-arme-secondaire-city-hunter-lance-repliee";
  const deployed = "v183-city-arme-city-hunter-lance-deployee";
  const link = api.hunterOfficialArsenalLinksV251(folded)[0];
  assert.equal(link.visuals[0].id, "city-combistick-collapsed");
  assert.equal(api.hunterOfficialArsenalLinksV251(deployed)[0].entry.id, link.entry.id);
  const next = api.applyHunterOfficialVariantV181(original.appearance, folded, link.entry.id);
  assert.equal(api.producedArsenalVisualFor(next, "combistick").id, "city-combistick-extended");
  assert.equal(api.producedArsenalVisualFor(next, "combistick", "folded").id, "city-combistick-collapsed");
  assert.equal(Object.keys(next.producedArsenalSelections).filter(id => id === "combistick").length, 1);
});

test("selecting a locked family's art does not bypass the existing campaign equip gate", () => {
  const original = api.defaultSave();
  const referenceId = "v185-hornhead-life-and-death-arme-hornhead-epee-de-champion";
  const modelId = "hornhead-champion-sword-neca";
  const locked = { ...original, inventory: { ...original.inventory,
    unlockedWeaponIds: original.inventory.unlockedWeaponIds.filter(id => id !== "sword") } };
  const appearance = api.applyHunterOfficialVariantV181(locked.appearance, referenceId, modelId);
  const result = api.equipProducedArsenal({ ...locked, appearance }, modelId);
  assert.equal(result.ok, false);
  assert.equal(result.failure, "locked");
  assert.deepEqual(result.save.inventory, locked.inventory);
  assert.deepEqual(result.save.loadout, locked.loadout);
});

test("coverage counts each exact reference once, separates body/action accessories and retains five unattached fixed studies", () => {
  const rows = api.hunterCustomizationCoverageV249();
  const total = key => rows.reduce((sum, row) => sum + row[key], 0);
  assert.equal(total("referenceCount"), 406);
  assert.equal(total("arsenalReferenceCount"), 46);
  assert.equal(total("modularReferenceCount"), 6);
  assert.equal(total("accessoryReferenceCount"), 8);
  assert.equal(total("runtimeModuleCount"), 72);
  assert.equal(total("referenceOnlyCount"), 246);
  assert.equal(total("producedStudyCount"), 5);
  assert.equal(total("missingArtCount"), 241);
  const warrior = api.references.find(reference => reference.id === warriorId);
  const one = api.hunterCustomizationCoverageV249([warrior, warrior], []);
  assert.equal(one.reduce((sum, row) => sum + row.arsenalReferenceCount, 0), 1);
});


test("the two reviewed aliases resolve only their exact same-edition source, with Dek states separate", () => {
  const expected = [
    ["arme-necadek-neca-dek-fouet-de-razor-grass", "v182-dek-arme-dek-fouet-razor-grass-deploye", "dek-whip-neca"],
    ["arme-phgvalkyrie-valkyrie-norse-hammer", "v182-illfonic-arme-valkyrie-norse-hammer", "valkyrie-norse-hammer-phg"],
  ];
  const original = api.defaultSave();
  for (const [referenceId, sourceReferenceId, entryId] of expected) {
    const links = api.hunterOfficialArsenalLinksV251(referenceId);
    assert.equal(links.length, 1);
    const [link] = links;
    assert.equal(link.referenceId, referenceId);
    assert.equal(link.sourceReferenceId, sourceReferenceId);
    assert.equal(link.entry.id, entryId);
    assert.equal(link.entry.binding.kind, "weapon");
    assert.equal(link.carriedAccessory, undefined);
    assert.deepEqual(link.visuals, api.hunterOfficialArsenalLinksV251(sourceReferenceId)[0].visuals);
    assert.ok(Object.isFrozen(link) && Object.isFrozen(links));
    for (const wrong of [referenceId.toUpperCase(), referenceId + "-other-edition", entryId]) {
      assert.deepEqual(api.hunterOfficialArsenalLinksV251(wrong), []);
    }
  }
  const alias = expected[0][0];
  const coiledReference = "v182-dek-arme-secondaire-dek-fouet-razor-grass-enroule";
  const [coiled] = api.hunterOfficialArsenalLinksV251(coiledReference);
  assert.deepEqual(coiled.visuals.map(visual => visual.state), ["coiled"]);
  assert.deepEqual(api.hunterOfficialArsenalLinksV251(alias)[0].visuals.map(visual => visual.state), ["extended"]);
  const appearance = api.applyHunterOfficialVariantV181(original.appearance, alias, "dek-whip-neca");
  assert.equal(api.producedArsenalVisualFor(appearance, "whip").id, "dek-razor-grass-whip-extended-neca");
  assert.equal(api.producedArsenalVisualFor(appearance, "whip", "coiled").id, "dek-razor-grass-whip-coiled-neca");
  assert.equal(api.producedArsenalVisualFor(appearance, "whip", "extended").id, "dek-razor-grass-whip-extended-neca");
  const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance })));
  assert.deepEqual(restored.inventory, original.inventory);
  assert.deepEqual(restored.loadout, original.loadout);
});
