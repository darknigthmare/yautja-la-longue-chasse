import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SHIP_IDS } from "../app/game/shipCatalogue.ts";
import { FLAGSHIP_HULL_IDS, flagshipHull } from "../app/game/systems/flagshipHulls.ts";
import { interiorThemeFor } from "../app/game/systems/shipInteriorTheme.ts";

test("chaque coque de chasse reprend son ambiance et ses couleurs, sans thème partagé", () => {
  const names = new Set();
  for (const id of FLAGSHIP_HULL_IDS) {
    const { interior, palette, cockpit } = flagshipHull(id);
    const theme = interiorThemeFor(id);
    assert.deepEqual(theme, { theme: interior.theme, light: interior.light, palette, displays: cockpit.displays }, id);
    names.add(theme.theme);
  }
  assert.equal(names.size, FLAGSHIP_HULL_IDS.length);
});

test("les thèmes sont gelés jusqu'à la palette et aux teintes des écrans", () => {
  for (const id of FLAGSHIP_HULL_IDS) {
    const theme = interiorThemeFor(id);
    assert.ok(Object.isFrozen(theme));
    assert.ok(Object.isFrozen(theme.palette));
    assert.ok(Object.isFrozen(theme.displays));
  }
});

test("sans coque de chasse, aucun thème par défaut", () => {
  const otherShips = SHIP_IDS.filter(id => !FLAGSHIP_HULL_IDS.includes(id));
  assert.ok(otherShips.length > 0);
  for (const id of [...otherShips, "inconnu", "__proto__", "", null, undefined]) {
    assert.equal(interiorThemeFor(id), null, String(id));
  }
});

/** Le rendu et le contrôle de géométrie doivent lire les mêmes instances de salles.
 * Les panneaux optionnels, jamais montés pendant cette visite, restent hors du bundle. */
async function loadInterior() {
  const panels = ["./CompanionQuartersScene", "./CompanionResidencePanel", "./BuriedCradleReturnPanel", "./ShipPreparationPanelV88"];
  const bundle = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { default as ShipInterior25D } from "./app/game/ShipInterior25D";
      export { SHIP_INTERIOR_25D_ROOMS as rooms, SHIP_INTERIOR_25D_METRICS as metrics } from "./app/game/systems/shipInterior25d";` },
    bundle: true, write: false, outdir: "out", logLevel: "silent", jsx: "automatic", platform: "node", format: "cjs",
    packages: "external", loader: { ".css": "local-css" }, external: ["/game/*", ...panels],
  });
  const require = createRequire(import.meta.url);
  const view = { exports: {} };
  const code = bundle.outputFiles.find(file => file.path.endsWith(".js")).text;
  new Function("module", "require", code)(view, name => panels.includes(name) ? null : require(name));
  return view.exports;
}

test("les quatre décors préservent les placements, la peinture et la géométrie des huit salles", async () => {
  const { ShipInterior25D, rooms, metrics } = await loadInterior();
  const geometry = structuredClone({ rooms, metrics });
  const render = (room, hullId) => renderToStaticMarkup(createElement(ShipInterior25D, {
    hullId, activeShipPaint: { hull: null, banner: "#307680", trophyLight: "#70aaff" },
    rescueTransfer: { restoreKey: room.id, restoreSource: { roomId: room.id, actor: room.spawn } },
    appearance: { presetId: "custom", bodyMorphId: "classic", headStyleId: "legacy-clan", skinId: "ashen-mottle",
      biomaskId: null, dreadStyleId: "braided", dreadTintId: "obsidian", armorStyleId: "classic", armorTintId: "bronze", trophyAdornmentId: "none" },
    loadout: { armorId: "scout", weaponIds: [], gearIds: [] },
  }));
  const placements = html => html.match(/<[^>]+data-ship-(?:world|fixture|actor|door|service-target|floor)=[^>]+>/g);
  for (const room of Object.values(rooms)) {
    const plain = render(room);
    assert.doesNotMatch(plain, /data-ship-hull-theme|--ship-hull-light|hullWall/);
    assert.equal(render(room, "lost-tribe-spaceship"), plain);
    const expected = placements(plain);
    assert.ok(expected?.length);
    for (const id of FLAGSHIP_HULL_IDS) {
      const html = render(room, id);
      const { theme, light } = flagshipHull(id).interior;
      assert.ok(html.includes(`data-ship-room="${room.id}"`));
      assert.ok(html.includes(`data-ship-hull-theme="${theme}"`));
      assert.ok(html.includes(`--ship-hull-light:${light}`));
      assert.ok(/<svg class="[^"]*hullWall"[^>]+aria-hidden="true"/.test(html));
      if (room.id === "galaxy-map") assert.match(html, /data-ship-banner="#307680"/);
      if (room.id === "trophy-hall") assert.match(html, /data-ship-gallery-light="#70aaff"/);
      assert.deepEqual(placements(html), expected, `${room.id} : ${id}`);
    }
  }
  assert.deepEqual({ rooms, metrics }, geometry);
});
