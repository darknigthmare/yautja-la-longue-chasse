import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: [
    'export { default as ShipHub } from "./app/game/ShipHub.tsx";',
    'export { default as OserisReturn } from "./app/game/OserisReturnR2M053Panel.tsx";',
    'export { homeworldRegionHunterFromSaveV1 } from "./app/game/HomeworldRegionHuntV1.tsx";',
    'export { islesHunterLoadoutV268 } from "./app/game/isles/islesHunterLoadoutV268.ts";',
    'export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
    'export { resolveHunterPresentationV3 } from "./app/game/systems/hunterAppearanceIdentityV3.ts";',
    'export { emptyCustomizationV146, saveOutfitV146, assignModeOutfitV146 } from "./app/game/systems/hunterCustomizationV146.ts";',
  ].join("\n"), loader: "ts", resolveDir: root },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  external: ["react", "react-dom", "next/*"], loader: { ".css": "empty", ".module.css": "empty" }, logLevel: "silent",
  // These tests render the real hub and return scene and call the real handoff.
  // They do not mount the deferred hunting engine or simulate its game loop.
  plugins: [{ name: "defer-hunt-engine", setup(build) {
    build.onResolve({ filter: /(?:^|\/)HuntCanvas(?:\.tsx)?$/ }, args => ({ path: args.path, external: true }));
  } }],
});
const compiled = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), compiled, compiled.exports);
const api = compiled.exports;
const OWNER = "2026-12-11T12:15:00.000Z";

function campaign() {
  const save = api.defaultSave(OWNER);
  save.appearance = { ...save.appearance, presetId: "custom", bodyMorphId: "classic", biomaskId: "jungle" };
  save.loadout = { armorId: "scout", weaponIds: ["wristblades", "plasma-caster"], gearIds: ["motion-sensor", "audio-decoy"] };
  const outfit = { ...save.appearance, bodyMorphId: "feral", biomaskId: "feral",
    piecesV146: { chest: { primary: "#28bad5" } }, lightsV146: { laser: "#66dd22" } };
  save.customizationV146 = api.assignModeOutfitV146(api.saveOutfitV146(
    api.emptyCustomizationV146(), 2, "Tenue de campagne", outfit, OWNER,
  ), "campaign", 2);
  return save;
}
const resolve = save => api.resolveHunterPresentationV3(save, "campaign", api.normalizeHunterAppearanceV146);

test("the actual ship hub renders the campaign outfit while keeping the real equipped armor", () => {
  const save = campaign(), before = JSON.stringify(save);
  const html = renderToStaticMarkup(React.createElement(api.ShipHub, { save, suspended: true }));
  assert.match(html, /data-body-morph="feral"/);
  assert.match(html, /data-mask="feral"/);
  assert.match(html, /data-armor-equipped="scout"/);
  assert.doesNotMatch(html, /data-body-morph="classic"/);
  assert.equal(JSON.stringify(save), before, "rendering never writes the resolved outfit back into the editable save");
});

test("the Oseris actor receives both the outfit morphology and its matching modular appearance", () => {
  const save = campaign(), before = JSON.stringify(save);
  const html = renderToStaticMarkup(React.createElement(api.OserisReturn, {
    save, record: { priorCompletions: 1, orders: ["land"], returnedWorldCompared: false }, disabled: true,
    onOrder: () => assert.fail("render cannot order a campaign action"),
  }));
  assert.match(html, /data-body-morph="feral"/);
  assert.match(html, /src="\/game\/sprites\/v62\/masks\/feral\.png"/);
  assert.equal(JSON.stringify(save), before);
});

test("regional hunts and Isles copy the same worn choices; Isles preserves identity without live snapshot writes", () => {
  const save = campaign(), before = JSON.stringify(save), presentation = resolve(save);
  const regional = api.homeworldRegionHunterFromSaveV1(save), isles = api.islesHunterLoadoutV268(save);
  assert.deepEqual(regional.appearance, presentation.appearance);
  assert.deepEqual(isles.appearance, presentation.appearance);
  assert.equal(regional.appearance.piecesV146.chest.primary, "#28bad5");
  assert.deepEqual(regional.loadout, save.loadout);
  assert.deepEqual(isles.loadout, save.loadout);
  assert.deepEqual(isles.appearanceIdentityV3, presentation.identity);
  assert.equal(isles.outfitName, "Tenue de campagne");
  isles.appearance.piecesV146.chest.primary = "#ffffff";
  isles.loadout.weaponIds.length = 0;
  assert.equal(JSON.stringify(save), before);
  assert.equal(regional.appearance.piecesV146.chest.primary, "#28bad5");

  const next = structuredClone(save);
  next.customizationV146.outfits[2].appearance.piecesV146.chest.primary = "#bb7733";
  const nextIsles = api.islesHunterLoadoutV268(next);
  assert.equal(nextIsles.appearance.piecesV146.chest.primary, "#bb7733");
  assert.deepEqual(nextIsles.appearanceIdentityV3, isles.appearanceIdentityV3);
  assert.equal(isles.appearance.piecesV146.chest.primary, "#ffffff", "an existing outing retains its isolated snapshot");
});
