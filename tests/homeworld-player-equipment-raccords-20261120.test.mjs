import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";
import {nativeRigAttachment20261208, assertNativeRigAttachment20261208} from "../scripts/lib/native-rig-equipment-observation-20261208.mjs";
import {nativeEquipmentPreloads20261209} from "../scripts/lib/native-equipment-preloads-20261209.mjs";

// These are presentation fixtures, not played campaign or artistic proofs.
// Bundle the real parents. Only CSS class lookup is neutralized; React keeps
// the exact installed instance also used by react-dom/server in this test.
const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
const directory = await mkdtemp(join(tmpdir(), "yautja-homeworld-equipment-ssr-"));
let api;
try {
  const output = join(directory, "parents.mjs");
  await build({
    stdin: {
      contents: [
        'export { default as Hub } from "./app/game/HomeworldHub.tsx";',
        'export { default as Passage } from "./app/game/HomeworldPassageV67.tsx";',
        'export { default as Region } from "./app/game/HomeworldRegionV68.tsx";',
        'export { default as Modular } from "./app/game/HomeworldModularHunter.tsx";',
        'export { defaultSave } from "./app/game/save.ts";',
        'export * from "./app/game/userHunterVariants.ts";',
        'export { producedArsenalById, producedArsenalVisualFor } from "./app/game/producedArsenal.ts";',
        'export { createNurseryCampaign } from "./app/game/systems/nurseryCampaign.ts";',
        'export { readHunterGauntletV133 } from "./app/game/systems/useHunterGauntletV133.ts";',
        'export { DEFAULT_SHIP_ID } from "./app/game/shipCatalogue.ts";',
        'export { hunterNativeArmorAsset } from "./app/game/hunterNativeOutfits.ts";',
        'export { hunterNativeAccessoryForSource } from "./app/game/hunterNativeAccessories.ts";',
        'export { HUNTER_EQUIPMENT_V3 } from "./app/game/hunterVisuals.ts";',
        'export { gauntletFrontArmMatrixV145 } from "./app/game/systems/gauntletRigSpritesV139.ts";',
        'export { gauntletRigSpriteV139 } from "./app/game/systems/gauntletRigSpritesV139.ts";',
        'export { DEFAULT_GAUNTLET_ID_V132 } from "./app/game/systems/clanWarGauntletCatalogV132.ts";',
        'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
      ].join("\n"),
      resolveDir: root,
      loader: "tsx",
    },
    outfile: output,
    bundle: true,
    platform: "node",
    format: "esm",
    jsx: "automatic",
    logLevel: "silent",
    plugins: [
      {
        name: "one-installed-react-instance",
        setup(builder) {
          builder.onResolve({ filter: /^(?:react|react-dom)(?:\/.*)?$/ }, args => ({
            path: require.resolve(args.path),
            external: true,
          }));
        },
      },
      {
        name: "css-classes-only-for-ssr",
        setup(builder) {
          builder.onLoad({ filter: /\.css$/ }, () => ({
            contents: 'export default new Proxy({}, { get: (_target, key) => typeof key === "string" ? key : "" });',
            loader: "js",
          }));
        },
      },
    ],
  });
  api = await import(pathToFileURL(output).href);
} finally {
  await rm(directory, { recursive: true, force: true });
}

function adultSave() {
  const save = api.defaultSave("2026-11-20T00:00:00.000Z");
  save.appearance = { ...save.appearance, presetId: "custom" };
  save.profile = { ...save.profile, rankId: "blooded", honor: 250 };
  save.gauntletV134 = {
    version: 1,
    ownerCreatedAt: save.createdAt,
    equippedId: "city-hunter",
    claimedStudies: [],
  };
  save.loadout = { ...save.loadout, armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"] };
  return save;
}

function ownedGauntlet(save) {
  return api.readHunterGauntletV133(null, save.createdAt, save.profile.rankId, new Map(), save.gauntletV134);
}

test("native preparation includes real initial factory cuts and keeps the selected City Hunter originals", async () => {
  const save = adultSave();
  const expected = {gauntlet: Object.fromEntries(["base", "lid"].map(part => [part, api.gauntletRigSpriteV139("city-hunter", part)]))};
  const rows = nativeEquipmentPreloads20261209(api, [{save, expected}]);
  const prepared = new Set(rows.flatMap(row => [row.source, row.fitted]).filter(Boolean));
  const declarations = JSON.parse(await readFile(join(root, "scripts/runtime-v113-inputs.json"), "utf8")).sourceInputs;
  for (const {fitted} of rows) if (fitted)
    assert.ok(declarations.includes("public" + fitted), "The official snapshot must include each newly prepared native cut: " + fitted);
  const initialRig = renderToStaticMarkup(React.createElement(api.HunterRigPreview, {
    appearance: save.appearance, armorId: "scout", weaponIds: ["wristblades"], gearIds: [],
    gauntletVariantId: api.DEFAULT_GAUNTLET_ID_V132, pose: "idle", phase: 0,
  }));
  const fitted = [...initialRig.matchAll(/src="([^"]*\/accessories-fitted\/[^"]+)"/g)].map(match => match[1]);
  assert.ok(fitted.length >= 3, "The unchanged initial rig actually requests fitted accessory cuts.");
  for (const source of fitted) assert.ok(prepared.has(source), "Every cut rendered by the native initial rig must be prepared: " + source);
  for (const part of ["gauntlet-factory-base", "gauntlet-factory-lid", "blades"])
    assert.ok(prepared.has(`/game/assets/v3/actors/yautja/hunter/accessories-fitted/classic/${part}.png`));
  for (const source of Object.values(expected.gauntlet)) {
    assert.ok(prepared.has(source));
    assert.equal(rows.find(row => row.source === source).fitted, null, "The selected City Hunter SVG is not substituted by a factory cut.");
  }
});

// Limit assertions to the actual player subtree: React 19 may emit preload
// links above the parent and these scenes also render unrelated native NPCs.
function playerSubtree(html, marker) {
  const opening = new RegExp("<([a-z][\\w:-]*)\\b[^>]*\\b" + marker + "(?==|\\s|>)[^>]*>", "i").exec(html);
  assert.ok(opening, "The real parent must render its " + marker + " player");
  const tag = opening[1];
  const tokens = new RegExp("<\\/?"+ tag + "\\b[^>]*>", "gi");
  tokens.lastIndex = opening.index;
  let depth = 0;
  for (let token; (token = tokens.exec(html));) {
    if (token[0].startsWith("</")) depth -= 1;
    else if (!token[0].endsWith("/>")) depth += 1;
    if (depth === 0) return html.slice(opening.index, tokens.lastIndex);
  }
  assert.fail("The actual player's markup must have a closing element");
}

function renderPlayer(scene, save) {
  const before = JSON.stringify(save);
  const common = { save, gauntletVariantId: ownedGauntlet(save), suspended: true };
  let element;
  let marker;
  if (scene === "hub") {
    marker = "data-homeworld-actor";
    element = React.createElement(api.Hub, {
      ...common,
      selectedShipId: api.DEFAULT_SHIP_ID,
      ephemeralSession: true,
      onProgress: () => false,
      onService: () => {},
      onReturnShip: () => {},
      onNotify: () => {},
    });
  } else if (scene === "passage") {
    marker = "data-passage-actor";
    element = React.createElement(api.Passage, {
      ...common,
      regionId: "ash-marches",
      onCheckpoint: () => false,
      onReachBiome: () => false,
      onReachCity: () => false,
    });
  } else {
    marker = "data-region-player";
    element = React.createElement(api.Region, {
      ...common,
      regionId: "pillar-jungle",
      startAtVillage: true,
      onCheckpoint: () => false,
      onReachCity: () => false,
    });
  }
  const html = renderToStaticMarkup(element);
  assert.equal(JSON.stringify(save), before, "Rendering equipment must not mutate the campaign");
  return playerSubtree(html, marker);
}

function assertGauntlet(player, id, save) {
  for (const part of ["base", "lid"]) {
    const source = "/game/assets/v139/rig-gauntlets/" + id + "/" + part + ".svg";
    assert.ok(player.includes('src="' + source + '"'), "The player must wear " + source);
    assertNativeRigAttachment20261208(nativeRigAttachment20261208(rigTransform(player, "body-lower-arm-front"),
      rigTransform(player, "gauntlet-" + part)), api.gauntletFrontArmMatrixV145(save.appearance.bodyMorphId, true), part);
  }
}

function rigTransform(player, slot) {
  const placed = [...player.matchAll(/<span\b[^>]*>/g)].map(match => match[0])
    .find(tag => tag.includes(`data-rig-placement="${slot}"`));
  const transform = (placed ?? rigImage(player, slot)).match(/(?:;|style=")transform:([^;"<>]+)/)?.[1];
  assert.ok(transform, "The native layer has its actual bone transform: " + slot);
  return transform;
}

function rigImage(player, slot) {
  const images = [...player.matchAll(/<img\b[^>]*>/g)].map(match => match[0])
    .filter(tag => tag.includes(`data-rig-slot="${slot}"`));
  assert.equal(images.length, 1, "Exactly one native image must occupy " + slot);
  return images[0];
}

function assertNativeArmor(player, save, plate, side = "front") {
  const slot = `armor-${plate}${side === "back" ? "-far" : ""}`;
  const asset = api.hunterNativeArmorAsset(save.appearance.bodyMorphId, plate, side);
  const image = rigImage(player, slot);
  assert.ok(image.includes(`src="${asset.src}"`), "The actual worn plate must use its body's native cut: " + slot);
  const {x, y, width, height} = asset.placement;
  for (const [property, value] of Object.entries({left: x / 256 * 100, top: y / 384 * 100,
    width: width / 256 * 100, height: height / 384 * 100})) {
    assert.ok(image.includes(`${property}:${value}%`), slot + " preserves its native " + property);
  }
}

function assertBladeHousing(player, save) {
  const source = api.HUNTER_EQUIPMENT_V3.wristblades.housing;
  const cut = api.hunterNativeAccessoryForSource(save.appearance.bodyMorphId, source);
  assert.ok(rigImage(player, "blade-housing").includes(`src="${cut?.src ?? source}"`),
    "The equipped adult keeps the native blade housing for its own morphology.");
}

test("native wrist registration survives real rig movement while a displaced attachment is rejected", () => {
  const save = adultSave(), transforms = new Set();
  for (const [pose, phase, facing] of [["idle", 0, 1], ["run", .37, 1], ["run", .71, -1]]) {
    const player = renderToStaticMarkup(React.createElement(api.HunterRigPreview, {
      appearance: save.appearance, armorId: "scout", weaponIds: ["wristblades"], gearIds: [],
      gauntletVariantId: "city-hunter", pose, phase, facing,
    }));
    assertGauntlet(player, "city-hunter", save);
    const body = rigTransform(player, "body-lower-arm-front"), gauntlet = rigTransform(player, "gauntlet-base");
    transforms.add(gauntlet);
    const actual = nativeRigAttachment20261208(body, gauntlet);
    assert.throws(() => assertNativeRigAttachment20261208({...actual, e: actual.e + 1},
      api.gauntletFrontArmMatrixV145(save.appearance.bodyMorphId, true), "displaced native wrist"), /attachment changed/);
  }
  assert.equal(transforms.size, 3, "The test observes different real poses instead of freezing a global matrix.");
});

for (const scene of ["hub", "passage", "region"]) {
  test(scene + ": the actual custom player keeps its owner-resolved City Hunter kit", () => {
    const save = adultSave();
    assert.equal(ownedGauntlet(save), "city-hunter");
    const player = renderPlayer(scene, save);
    assertGauntlet(player, "city-hunter", save);
    assert.doesNotMatch(player, /\/rig-gauntlets\/jungle-hunter\//);
    assert.match(player, /data-modular-status="native-equipped-rig"/);
    assertNativeArmor(player, save, "chest-classic");
    assertNativeArmor(player, save, "bracer");
    assertNativeArmor(player, save, "shin");
    assertNativeArmor(player, save, "shin", "back");
    assertBladeHousing(player, save);
  });

  test(scene + ": scout armor and a loadout without wristblades omit the same plates as the Hub", () => {
    const save = adultSave();
    // Explicit owned inventory for this presentation fixture, not an award.
    save.inventory.unlockedArmorIds = [...new Set([...save.inventory.unlockedArmorIds, "scout"])];
    save.loadout = { ...save.loadout, armorId: "scout", weaponIds: ["combistick", "plasma-caster"] };
    const player = renderPlayer(scene, save);
    assertGauntlet(player, "city-hunter", save);
    assertNativeArmor(player, save, "chest-classic");
    assert.doesNotMatch(player, /data-armor-module="(?:bracer|thigh|thigh-lower|knee|shin)"/);
    assert.doesNotMatch(player, /data-rig-slot="armor-(?:bracer|thigh|thigh-lower|knee|shin)(?:-far)?(?:-wrap)?"/);
    assert.doesNotMatch(player, /data-homeworld-layer="blade-housing"/);
    assert.doesNotMatch(player, /data-rig-slot="blade-housing(?:-left)?"/);
  });

  test(scene + ": the actual player forwards custom anatomy, removed mask, swapped armor and its native weapon", () => {
    const save = adultSave();
    const variant = api.USER_HUNTER_VARIANTS.find(item => item.id === "ref07-blue-dreads-polearm");
    assert.ok(variant);
    save.appearance = api.selectUserHunterPart(api.selectUserHunterVariant(save.appearance, variant.id), "mask", null);
    const donor = api.USER_HUNTER_PARTS.find(part => part.slot === "chest" && part.variantId !== variant.id);
    assert.ok(donor);
    save.appearance = api.selectUserHunterPart(save.appearance, "chest", donor.id);
    const weapon = variant.weaponEntryIds.map(api.producedArsenalById).find(item => item?.binding.kind === "weapon");
    assert.ok(weapon);
    save.appearance.producedArsenalSelections = {[weapon.binding.id]:weapon.id};
    save.loadout.weaponIds = ["wristblades",weapon.binding.id];
    const native = api.producedArsenalVisualFor(save.appearance,weapon.binding.id);
    const player = renderPlayer(scene,save);
    assert.match(player,/data-modular-status="user-variant-rig"/);
    assert.ok(player.includes(`data-user-variant="${variant.id}"`));
    assert.doesNotMatch(player,/data-rig-slot="user-variant-mask"/);
    assert.ok(player.includes(`src="${donor.src}"`));
    assert.ok(player.includes(`src="${native.src}"`));
    const placement=api.userHunterVariantGroundPlacement(save.appearance);
    for (const [key,value] of Object.entries(placement)) assert.ok(player.includes(`${key}:${value}px`),`${scene}:${key} uses selected anatomy ground calibration`);
  });

  test(scene + ": the existing named whole-character plate remains unchanged", () => {
    const save = adultSave();
    save.appearance.presetId = "jungle-hunter";
    const player = renderPlayer(scene, save);
    assert.ok(player.includes('src="/game/sprites/v5/film-plates/jungle-hunter.png"'));
    assert.doesNotMatch(player, /data-modular-homeworld-character/);
    assert.doesNotMatch(player, /data-homeworld-layer="gauntlet"/);
    assert.doesNotMatch(player, /data-rig-slot="gauntlet-(?:base|lid)"/);
  });
}

for (const scene of ["hub", "region"]) {
  test(scene + ": the real youth presentation keeps its own branch without an adult kit", () => {
    const save = api.defaultSave("2026-11-20T00:00:00.000Z");
    save.appearance = { ...save.appearance, presetId: "custom", bodyMorphId: "young" };
    save.prologue = api.createNurseryCampaign();
    const player = renderPlayer(scene, save);
    assert.doesNotMatch(player, /data-modular-homeworld-character/);
    assert.doesNotMatch(player, /data-homeworld-layer="(?:armor|gauntlet|blade-housing)"/);
    assert.doesNotMatch(player, /data-rig-slot="(?:armor-[^"]+|gauntlet-(?:base|lid)|blade-housing(?:-left)?)"/);
  });
}

test("an adult custom young morphology keeps the adult kit: morphology does not grant or remove campaign age", () => {
  const save = adultSave();
  save.appearance.bodyMorphId = "young";
  const player = renderPlayer("region", save);
  assert.match(player, /data-modular-homeworld-character/);
  assertGauntlet(player, "city-hunter", save);
  assertBladeHousing(player, save);
});

test("the existing anatomical chooser remains without armor or wrist equipment", () => {
  const save = adultSave();
  const player = renderToStaticMarkup(React.createElement(api.Modular, {
    morphId: save.appearance.bodyMorphId,
    dreadStyleId: save.appearance.dreadStyleId,
    appearance: save.appearance,
    gauntletVariantId: ownedGauntlet(save),
    hasWristblades: true,
  }));
  assert.match(player, /data-modular-homeworld-character/);
  assert.doesNotMatch(player, /data-homeworld-layer="(?:armor|gauntlet|blade-housing)"/);
  assert.doesNotMatch(player, /data-rig-slot="(?:armor-[^"]+|gauntlet-(?:base|lid)|blade-housing(?:-left)?)"/);
});
