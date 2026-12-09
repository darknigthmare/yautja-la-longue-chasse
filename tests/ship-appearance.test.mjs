import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { defaultSave, exportSave, parseSaveImport } = qa.load("app/game/save.ts");
const { DEFAULT_SHIP_ID, SHIP_CATALOGUE, shipTopAssetPath } = qa.load("app/game/shipCatalogue.ts");
const {
  ORIGINAL_SHIP_PAINT, normalizeShipAppearance, repaintShip, repaintOwnedHullV15,
  shipHullPaintMatrix, shipPaintFor, shipPaintForHullV15,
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

test("V15 paints physical hull receipts separately, with safe migration from model paints", () => {
  const first = DEFAULT_SHIP_ID;
  const second = SHIP_CATALOGUE.find(ship => ship.selectable && ship.id !== first).id;
  const idA = "coque-personnelle-v161:2026-11-29T09:40:00.000Z";
  const idB = "coque-personnelle-v161:2026-12-01T10:00:00.000Z";
  const legacy = repaintShip(undefined, first, { ...ORIGINAL_SHIP_PAINT, hull: "#224466" });
  assert.equal(shipPaintForHullV15(legacy, first, idA).hull, "#224466");
  let next = repaintOwnedHullV15(legacy, first, idA, paint);
  assert.ok(next, "real receipt identity can scope a cosmetic independently");
  assert.deepEqual(shipPaintForHullV15(next, first, idA), paint);
  assert.equal(shipPaintForHullV15(next, first, idB).hull, "#224466",
    "a different physical hull never inherits the first hull's custom paint");
  assert.equal(shipPaintFor(next, first).hull, "#224466",
    "legacy model preview remains the original fallback");
  next = repaintOwnedHullV15(next, first, idB, { ...ORIGINAL_SHIP_PAINT, hull: "#AABBCC" });
  assert.equal(shipPaintForHullV15(next, first, idA).hull, paint.hull);
  assert.equal(shipPaintForHullV15(next, first, idB).hull, "#aabbcc");
  next = repaintOwnedHullV15(next, first, idA, ORIGINAL_SHIP_PAINT);
  assert.deepEqual(shipPaintForHullV15(next, first, idA), ORIGINAL_SHIP_PAINT,
    "explicit original paint overrides any model palette for this hull");
  assert.equal(shipPaintForHullV15(next, first, idB).hull, "#aabbcc");
  const retouchedModel = repaintShip(next, second, { ...ORIGINAL_SHIP_PAINT, hull: "#445566" });
  assert.equal(shipPaintForHullV15(retouchedModel, first, idB).hull, "#aabbcc",
    "subsequent older model recoloring must not erase a physical instance");
  const imported = parseSaveImport(exportSave({ ...makeSave(), shipAppearance: retouchedModel }));
  assert.equal(imported.failure, null);
  assert.equal(shipPaintForHullV15(imported.save.shipAppearance, first, idB).hull, "#aabbcc");
  assert.deepEqual(shipPaintForHullV15(imported.save.shipAppearance, first, idA), ORIGINAL_SHIP_PAINT);
});

test("V15 instance palette rejects forged keys, invalid colors, and wrong ship class", () => {
  const shipId = DEFAULT_SHIP_ID;
  const other = SHIP_CATALOGUE.find(ship => ship.selectable && ship.id !== shipId).id;
  const id = "coque-personnelle-v161:2026-11-29T09:40:00.000Z";
  assert.equal(repaintOwnedHullV15(undefined, shipId, "__proto__", paint), null);
  assert.equal(repaintOwnedHullV15(undefined, shipId, "coque-personnelle-v161:<script>", paint), null);
  assert.equal(repaintOwnedHullV15(undefined, shipId, id, { ...paint, hull: "url(example)" }), null);
  assert.equal(repaintOwnedHullV15(undefined, shipId, id, ORIGINAL_SHIP_PAINT), null,
    "no change from defaults should be a no-op");
  const stored = repaintOwnedHullV15(undefined, shipId, id, paint);
  assert.equal(shipPaintForHullV15(stored, other, id).hull, null,
    "a paint receipt for one ship model must not color another model");
  const corrupted = normalizeShipAppearance({
    version: 1, byShip: {}, byHull: {
      [id]: { shipId, paint: { hull: "#aabbcc", banner: null, trophyLight: null } },
      "coque-personnelle-v161:<bad>": { shipId, paint },
      "coque-personnelle-v161:invalid-color": { shipId, paint: { hull: "red" } },
      "coque-personnelle-v161:wrong-class": { shipId: "unknown-ship", paint },
    },
  });
  assert.deepEqual(Object.keys(corrupted.byHull), [id]);
  const writer = readFileSync("app/game/GameClient.tsx", "utf8");
  const hangar = readFileSync("app/game/ShipHub.tsx", "utf8");
  assert.match(writer, /shipReceiptV161\(current\)\.receipt/);
  assert.match(writer, /repaintOwnedHullV15/);
  assert.match(hangar, /shipReceiptV161\(save\)\.receipt/);
});
