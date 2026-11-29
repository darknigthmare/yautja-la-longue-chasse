import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { defaultSave, exportSave, parseSaveImport } = qa.load("app/game/save.ts");
const { DEFAULT_SHIP_ID, SHIP_CATALOGUE, shipTopAssetPath } = qa.load("app/game/shipCatalogue.ts");
const {
  ORIGINAL_SHIP_PAINT, normalizeShipAppearance, repaintShip, shipHullPaintMatrix, shipPaintFor,
} = qa.load("app/game/systems/shipAppearance.ts");

const paint = { hull: "#d34a79", banner: "#268b79", trophyLight: "#70aaff" };
const makeSave = () => defaultSave("2026-11-29T09:40:00.000Z");

test("a campaign export keeps a personal palette per hull and imports an older profile unchanged", () => {
  const legacy = parseSaveImport(exportSave(makeSave()));
  assert.equal(legacy.failure, null);
  assert.equal(legacy.save.shipAppearance, undefined);

  const first = DEFAULT_SHIP_ID;
  const other = SHIP_CATALOGUE.find(ship => ship.selectable && ship.id !== first).id;
  const second = { ...ORIGINAL_SHIP_PAINT, hull: "#3355CC" };
  const appearance = repaintShip(repaintShip(legacy.save.shipAppearance, first, paint), other, second);
  const back = parseSaveImport(exportSave({ ...legacy.save, shipAppearance: appearance }));
  assert.equal(back.failure, null);
  assert.deepEqual(shipPaintFor(back.save.shipAppearance, first), paint);
  assert.deepEqual(shipPaintFor(back.save.shipAppearance, other), { ...second, hull: "#3355cc" });

  const clear = repaintShip(back.save.shipAppearance, first, ORIGINAL_SHIP_PAINT);
  assert.deepEqual(shipPaintFor(clear, first), ORIGINAL_SHIP_PAINT);
  assert.equal(shipPaintFor(clear, other).hull, "#3355cc");
  assert.equal(repaintShip(clear, first, ORIGINAL_SHIP_PAINT), null);
});

test("invalid candidate colors and non-selectable entries cannot be installed", () => {
  const auxiliary = SHIP_CATALOGUE.find(ship => !ship.selectable).id;
  assert.equal(repaintShip(undefined, auxiliary, paint), null);
  assert.equal(repaintShip(undefined, DEFAULT_SHIP_ID, { ...paint, banner: "url(wrong)" }), null);
  assert.deepEqual(normalizeShipAppearance({ version: 1, byShip: {
    "__proto__": paint,
    [auxiliary]: paint,
    [DEFAULT_SHIP_ID]: { hull: "#AACCEE", trophyLight: "bad" },
  } }), {
    version: 1, byShip: { [DEFAULT_SHIP_ID]: { hull: "#aaccee", banner: null, trophyLight: null } },
  });
  const newer = { ...makeSave(), shipAppearance: { version: 2, byShip: {} } };
  assert.equal(parseSaveImport(JSON.stringify(newer)).failure, "future-version");
});

test("the shared paint filter preserves the original sprite and the alpha unchanged", () => {
  const src = shipTopAssetPath(DEFAULT_SHIP_ID);
  const markup = qa.render("app/game/ShipHullImage.tsx", { src, alt: "Coque", paint: paint.hull });
  assert.ok(markup.includes('src="' + src + '"'));
  assert.ok(markup.includes('data-ship-hull-color="' + paint.hull + '"'));
  assert.match(markup, /feColorMatrix/);
  const [r, g, b, a, offset] = shipHullPaintMatrix(paint.hull).split(" ").map(Number).slice(-5);
  assert.deepEqual([r, g, b, a, offset], [0, 0, 0, 1, 0]);
  const untouched = qa.render("app/game/ShipHullImage.tsx", { src, alt: "Coque", paint: null });
  assert.ok(untouched.includes('src="' + src + '"'));
  assert.doesNotMatch(untouched, /feColorMatrix|data-ship-hull-color/);
});
