import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = relative => readFileSync(root + relative, "utf8");
const bundle = build({
  stdin: { contents: `export * from "./app/game/hunterPieceZonesV148.ts"; export * from "./app/game/hunterPiecesV146.ts"; export { allowedPiecesV148, decodeOutfitShareCodeV146, encodeOutfitShareCodeV146 } from "./app/game/systems/hunterCustomizationV146.ts"; export { gauntletRigColorsV139, gauntletRigSpriteV139 } from "./app/game/systems/gauntletRigSpritesV139.ts";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, loader: { ".json": "json" }, logLevel: "silent",
}).then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")));

/** A plate with a luminance ramp: 100 opaque pixels from dark to bright, plus 4 transparent ones. */
function plate() {
  const data = new Uint8ClampedArray(104 * 4);
  for (let i = 0; i < 100; i++) { const v = Math.round(20 + i * 2.2); data.set([v, v, v, 255], i * 4); }
  return data;
}
const lum = (d, i) => (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;

test("V148 zones split a plate into dark, middle and bright shares", async () => {
  const m = await bundle;
  const stats = m.autoZoneStatsV148(plate());
  assert.equal(stats.opaquePixels, 100);
  assert.ok(stats.darkEdge < stats.medians[1] && stats.medians[1] < stats.brightEdge);
  assert.ok(stats.medians[0] < stats.darkEdge && stats.medians[2] > stats.brightEdge);
  for (const l of [0.05, stats.darkEdge, 0.5, stats.brightEdge, 0.95]) {
    const w = m.autoZoneWeightsV148(l, stats);
    assert.ok(Math.abs(w[0] + w[1] + w[2] - 1) < 1e-9);
  }
  assert.deepEqual(m.autoZoneWeightsV148(0.01, stats).map(Math.round), [1, 0, 0]);
  assert.deepEqual(m.autoZoneWeightsV148(0.99, stats).map(Math.round), [0, 0, 1]);
});

test("V148 each zone takes its own colour; a pale colour shows on a dark zone", async () => {
  const m = await bundle;
  const source = plate();
  const out = m.recolorPlateAutoV148(source, { primary: "#c83214", secondary: "#f0f0e0", accent: "#1040ff", light: null });
  // middle of the ramp: red dominant (primary)
  assert.ok(out[50 * 4] > out[50 * 4 + 1] + 60 && out[50 * 4] > out[50 * 4 + 2] + 60);
  // dark end: the pale secondary colour is clearly brighter than the original dark pixels
  assert.ok(lum(out, 8) > lum(source, 8) + 0.25, `dark zone stays dark: ${lum(out, 8)}`);
  // bright end: blue dominant (accent)
  assert.ok(out[96 * 4 + 2] > out[96 * 4] + 60);
  // volumes kept: inside the primary zone brighter source pixels stay brighter
  assert.ok(lum(out, 60) > lum(out, 40));
  // alpha untouched, transparent pixels untouched
  assert.equal(out[50 * 4 + 3], 255);
  assert.deepEqual([...out.slice(100 * 4)], [...source.slice(100 * 4)]);
});

test("V148 untouched zones keep the plate's pixels; overlay mode leaves them transparent", async () => {
  const m = await bundle;
  const source = plate();
  const onlyAccent = { primary: null, secondary: null, accent: "#00ff00", light: null };
  const replaced = m.recolorPlateAutoV148(source, onlyAccent);
  assert.deepEqual([...replaced.slice(40 * 4, 41 * 4)], [...source.slice(40 * 4, 41 * 4)]);
  assert.ok(replaced[97 * 4 + 1] > replaced[97 * 4] + 60);
  const overlay = m.recolorPlateAutoV148(source, onlyAccent, undefined, true);
  assert.equal(overlay[40 * 4 + 3], 0);
  assert.equal(overlay[97 * 4 + 3], 255);
  const none = m.recolorPlateAutoV148(source, { primary: null, secondary: null, accent: null, light: "#ffffff" });
  assert.deepEqual([...none], [...source]);
  assert.equal(m.hasZoneColorsV148({ primary: null, secondary: null, accent: null, light: "#fff" }), false);
});

test("V148 piece colours are read from the appearance", async () => {
  const m = await bundle;
  const appearance = { piecesV146: { gauntlet: { secondary: "#112233" }, chest: { light: "#ffffff" } } };
  assert.equal(m.pieceZoneColorsV148(appearance, "gauntlet").secondary, "#112233");
  assert.equal(m.pieceZoneColorsV148(appearance, "chest"), null);
  assert.equal(m.pieceZoneColorsV148(appearance, "caster"), null);
  assert.equal(m.pieceZoneColorsV148(null, "caster"), null);
});

test("V148 renderers use zones on every layer, including gauntlet, blades, caster and weapons", async () => {
  const hunt = read("app/game/HuntCanvas.tsx");
  const preview = read("app/game/HunterRigPreview.tsx");
  const surface = read("app/game/ChromaticSurfaceV113.tsx");
  assert.match(hunt, /pieceCanvasSourceV148\(image, zoneColors/);
  assert.match(hunt, /gauntletRigColorsV139\(appearance\)/);
  assert.match(hunt, /loadGauntletRigPartV141\(gauntletVisualId,moduleId,loadImage,legacyPath,gauntletColors\)/);
  const { gauntletRigColorsV139, gauntletRigSpriteV139 } = await bundle;
  const livery = gauntletRigColorsV139({
    piecesV146: { gauntlet: { primary: "#c040a0", secondary: "#369cf0", accent: "#d2a620", light: "#23effc" } },
  });
  const base = decodeURIComponent(gauntletRigSpriteV139("jungle-hunter", "base", livery));
  const lid = decodeURIComponent(gauntletRigSpriteV139("jungle-hunter", "lid", livery));
  assert.match(base, /#c040a0/);
  assert.match(lid, /#369cf0/);
  assert.match(base, /#23effc/);
  assert.match(lid, /#23effc/);
  for (const piece of ["wristblades", "caster", "weapons"])
    assert.match(hunt, new RegExp(`pieceTint: \\{ appearance, piece: "${piece}"`), piece);
  assert.match(hunt, /state\.plasmaColorV146 \? state\.plasmaColorV146 : weaponDefinition\.color/);
  assert.match(preview, /<PieceZoneLayerV148 src=\{path\}/);
  assert.match(surface, /pieceZoneColorsV148\(appearance, piece\)/);
});

test("V148 finishes change the shading; bone and gold bring their own colours and must be earned", async () => {
  const m = await bundle;
  const source = plate();
  const red = { primary: "#c83214", secondary: null, accent: null, light: null };
  const spread = d => lum(d, 70) - lum(d, 30);
  const standard = spread(m.recolorPlateAutoV148(source, red));
  assert.ok(spread(m.recolorPlateAutoV148(source, { ...red, finish: "polished" })) > standard);
  assert.ok(spread(m.recolorPlateAutoV148(source, { ...red, finish: "matte" })) < standard);
  const bone = { primary: null, secondary: null, accent: null, light: null, finish: "bone" };
  assert.equal(m.hasZoneColorsV148(bone), true);
  assert.equal(m.effectiveZoneColorsV148(bone).primary, "#d8cfb8");
  assert.equal(m.effectiveZoneColorsV148({ ...bone, primary: "#111111" }).primary, "#111111");
  assert.equal(m.hasZoneColorsV148({ ...bone, finish: "matte" }), false);
  const normalized = m.normalizePieceColorsV146({ chest: { finish: "gold" }, belt: { finish: "nope" }, knee: { primary: "#fff", finish: "matte" } });
  assert.deepEqual(normalized.chest, { primary: null, secondary: null, accent: null, light: null, finish: "gold" });
  assert.equal(normalized.belt, undefined);
  assert.equal(normalized.knee.finish, "matte");
  const filtered = m.allowedPiecesV148(normalized, ["material:bone"]);
  assert.equal(filtered.pieces.chest, undefined);       // gold not earned, no colour left
  assert.equal(filtered.pieces.knee.finish, "matte");   // free finish kept
  assert.deepEqual(filtered.removed, ["material:gold"]);
  const code = m.encodeOutfitShareCodeV146({ piecesV146: { chest: { primary: "#123456", finish: "gold" } } });
  const decoded = m.decodeOutfitShareCodeV146(code, raw => ({ ...raw }), []);
  assert.deepEqual(decoded.appearance.piecesV146.chest, { primary: "#123456", secondary: null, accent: null, light: null });
  assert.deepEqual(decoded.replaced, ["material:gold"]);
});
