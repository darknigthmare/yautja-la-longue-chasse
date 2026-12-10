import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const api = build({
  stdin: {
    contents: `
export * from "./app/game/hunterSkinTones";
export * from "./app/game/hunterSkinPatterns";
export { HUNTER_SKIN_FILTERS_V114 } from "./app/game/hunterPaletteFiltersV114";
export { SkinPatternSurfaceV146 } from "./app/game/HunterCosmeticOverlaysV146";
export { normalizeHunterChromaticsV113 } from "./app/game/hunterChromaticsV113";
export { defaultSave, parseSaveImport } from "./app/game/save";
`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  external: ["react", "react/jsx-runtime"], logLevel: "silent",
}).then(result => {
  const compiled = { exports: {} };
  runInNewContext(result.outputFiles[0].text, {
    module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
    TextEncoder, TextDecoder, URL, URLSearchParams, atob, btoa,
  });
  return compiled.exports;
});

test("each exposed base skin tone and its authored grade survive the campaign archive", async () => {
  const m = await api;
  const save = m.defaultSave("2026-11-29T00:00:00.000Z");
  assert.equal(m.HUNTER_SKIN_TONES.length, 16);
  for (const tone of m.HUNTER_SKIN_TONES) {
    assert.equal(m.HUNTER_SKIN_FILTERS_V114[tone.id], tone.filter);
    const appearance = m.appearanceWithSkinTone(save.appearance, tone.id);
    const imported = m.parseSaveImport(JSON.stringify({ ...save, appearance })).save;
    assert.equal(imported?.appearance.skinId, tone.id);
  }
});

test("a base tone clears the three skin overrides while preserving the pattern, mask and equipment", async () => {
  const m = await api;
  const save = m.defaultSave("2026-11-29T00:00:00.000Z");
  const before = {
    ...save.appearance, presetId: "custom",
    chromaticsV113: m.normalizeHunterChromaticsV113({
      skinHex: "#33aa66", skinMaterialId: "phg-skin_classe_viking_base_observee",
      dreadHex: "#132431", maskHex: "#537285",
    }),
    skinPatternIdV146: "spots",
    piecesV146: {
      skin: { primary: "#112233", secondary: "#223344", accent: "#335577", light: null },
      chest: { primary: "#430011", secondary: null, accent: null, light: null },
      "skin-pattern": { primary: "#352110", secondary: "#a78361", accent: null, light: null },
    },
  };
  const after = m.appearanceWithSkinTone(before, "moss-mottle");
  assert.equal(after.chromaticsV113.skinHex, null);
  assert.equal(after.chromaticsV113.skinMaterialId, null);
  assert.equal(after.chromaticsV113.dreadHex, "#132431");
  assert.equal(after.chromaticsV113.maskHex, "#537285");
  assert.equal(after.piecesV146.skin.primary, null);
  assert.equal(after.piecesV146.skin.secondary, "#223344");
  assert.equal(after.piecesV146.skin.accent, "#335577");
  assert.equal(after.piecesV146.chest, before.piecesV146.chest);
  assert.equal(after.piecesV146["skin-pattern"], before.piecesV146["skin-pattern"]);
  assert.equal(after.skinPatternIdV146, "spots");
  assert.equal(before.piecesV146.skin.primary, "#112233");
});

test("the DOM consumes precisely the registered geometry and colours used by the Canvas pattern", async () => {
  const m = await api;
  const colors = { primary: "#571900", secondary: "#c38a5f" };
  for (const pattern of ["spots", "stripes", "marbled", "scales", "bands"]) {
    const svg = renderToStaticMarkup(createElement(m.SkinPatternSurfaceV146, {
      appearance: { skinPatternIdV146: pattern, piecesV146: { "skin-pattern": colors } },
      maskPath: "/game/anatomy.webp",
      placement: { x: 12, y: 22, width: 50, height: 63 },
    }));
    assert.ok(svg.includes('patternUnits="userSpaceOnUse" width="18" height="18"'));
    assert.ok(svg.includes('href="/game/anatomy.webp" x="12" y="22" width="50" height="63"'));
    for (const layer of m.skinPatternPaint(pattern, colors)) {
      assert.ok(svg.includes(`d="${layer.path}"`));
      assert.ok(svg.includes(`${layer.strokeWidth ? "stroke" : "fill"}="${layer.color}"`));
    }
  }
});
