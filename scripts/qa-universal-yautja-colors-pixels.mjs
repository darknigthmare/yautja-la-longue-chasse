import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = process.cwd();
const output = resolve(process.env.YAUTJA_COLOR_QA_OUTPUT ?? "production/universal-yautja-colors-20261207/qa");
await mkdir(output, { recursive: true });
const bundle = await build({ stdin: { contents: [
  'export * from "./app/game/hunterNativeColorCanvas.ts";',
  'export * from "./app/game/hunterChromaticCanvasV113.ts";',
].join("\n"), loader: "ts", resolveDir: root }, bundle: true, write: false,
  format: "iife", globalName: "colorApi", platform: "browser", logLevel: "silent" });
const html = `<!doctype html><meta charset="utf-8"><style>body{background:#15201c;color:#f1e9ce;font:16px sans-serif}
#plates{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}figure{margin:12px}canvas{width:100%;height:240px;object-fit:contain;background:#28332f}figcaption{overflow-wrap:anywhere}</style>
<h1>Couleurs — contrôle pixel des sources natives</h1><main id="plates"></main><script src="/qa-module.js"></script>`;
const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const publicRoot = resolve(root, "public");
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/") { res.setHeader("Content-Type", "text/html"); res.end(html); return; }
    if (url.pathname === "/qa-module.js") { res.setHeader("Content-Type", "application/javascript"); res.end(bundle.outputFiles[0].text); return; }
    const path = resolve(publicRoot, "." + decodeURIComponent(url.pathname));
    if (!path.startsWith(publicRoot + "/")) { res.writeHead(403); res.end(); return; }
    res.setHeader("Content-Type", types[extname(path)] ?? "application/octet-stream");
    res.end(await readFile(path));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolveListening => server.listen(0, "127.0.0.1", resolveListening));
const providerModule = process.env.YAUTJA_COLOR_BROWSER_PROVIDER
  ? createRequire(import.meta.url)(process.env.YAUTJA_COLOR_BROWSER_PROVIDER) : null;
const provider = providerModule?.default ?? providerModule;
const browser = await chromium.launch(provider
  ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
  : { executablePath: process.env.YAUTJA_COLOR_CHROMIUM_PATH,
      headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const files = [
  "/assets/produced-arsenal/city-combistick-extended.png",
  "/assets/produced-arsenal/alpha-wrist-blade-long-r3.png",
  "/assets/produced-arsenal/boar-removable-shoulder-cannon-neca.png",
];
try {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const result = await page.evaluate(async (sources) => {
    const a = window.colorApi;
    function check(condition, message) { if (!condition) throw new Error(message); }
    const load = src => new Promise((resolveImage, reject) => {
      const image = new Image(); image.onload = () => resolveImage(image);
      image.onerror = () => reject(new Error("Missing image: " + src)); image.src = src;
    });
    function sourceCanvas(image) { const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight; canvas.getContext("2d").drawImage(image, 0, 0); return canvas; }
    const data = canvas => canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
    function compare(left, right) { let alpha = 0, color = 0, visible = 0, maxAlpha = 0;
      for (let i = 0; i < left.length; i += 4) {
        if (left[i + 3] !== right[i + 3]) alpha++;
        maxAlpha = Math.max(maxAlpha, Math.abs(left[i + 3] - right[i + 3]));
        if (left[i + 3]) { visible++; if (left[i] !== right[i] || left[i + 1] !== right[i + 1] || left[i + 2] !== right[i + 2]) color++; }
      } return { alphaDifferences: alpha, maxAlphaDifference: maxAlpha, colorDifferences: color, visiblePixels: visible }; }
    const colors = { primary: "#427cc2", secondary: "#183768", accent: "#b0def3", light: null };
    const material = { armorMaterialId: "phg-samurai-red-lacquer" };
    await a.prepareNativeHunterColorMaterial(material, "armor");
    const rows = [];
    for (const src of sources) {
      const image = await load(src), original = sourceCanvas(image), authored = data(original);
      check(a.nativeHunterColorCanvasSource(image, { channel: "armor" }) === null, "Neutral appearance must use authored source");
      const tinted = a.nativeHunterColorCanvasSource(image, { channel: "armor", colors });
      const textured = a.nativeHunterColorCanvasSource(image, { channel: "armor", colors, chromatics: material });
      check(tinted && textured, "Expected colour outputs for " + src);
      for (const canvas of [tinted, textured]) check(canvas.width === image.naturalWidth && canvas.height === image.naturalHeight,
        "Native rectangle was clipped for " + src);
      const pure = compare(authored, data(tinted)), combined = compare(authored, data(textured));
      const textureContribution = compare(data(tinted), data(textured));
      check(pure.alphaDifferences === 0 && combined.alphaDifferences === 0, "Authored alpha changed for " + src);
      check(pure.colorDifferences > 100 && combined.colorDifferences > 100, "Pigment not rendered for " + src);
      check(textureContribution.colorDifferences > 100, "Texture disappeared under zones for " + src);
      check(a.nativeHunterColorCanvasSource(image, { channel: "armor", colors }) === tinted, "Repeated look did not reuse native cache");
      rows.push({ src, width: image.naturalWidth, height: image.naturalHeight, pure, combined, textureContribution });
      for (const [label, canvas] of [["Original", original], ["Teinte", tinted], ["Matière + teinte", textured]]) {
        const figure = document.createElement("figure"), caption = document.createElement("figcaption");
        caption.textContent = label + " — " + src.split("/").at(-1); figure.append(canvas, caption); document.querySelector("#plates").append(figure);
      }
    }
    const source = await load(sources[0]);
    const rigRows = [];
    for (const [channel, palette] of [
      ["skin", { skinMaterialId: "phg-shatter-demon-study" }],
      ["outfit", { outfitMaterialId: "phg-fine-net" }],
      ["armor", material],
    ]) {
      await a.prepareChromaticMaterialV113(palette, channel);
      const painted = a.chromaticCanvasSourceV113(source, {}, channel, undefined, "none", colors);
      const paintedMaterial = a.chromaticCanvasSourceV113(source, palette, channel, undefined, "none", colors);
      check(painted && paintedMaterial, "Missing rig composition for " + channel);
      const delta = compare(data(painted), data(paintedMaterial));
      check(delta.colorDifferences > 100, "Rig texture ignored when zones set for " + channel);
      check(delta.maxAlphaDifference <= 1, "Rig texture changed source silhouette for " + channel);
      rigRows.push({ channel, ...delta });
    }
    return { native: rows, rig: rigRows };
  }, files);
  assert.deepEqual(errors, []);
  await page.screenshot({ path: resolve(output, "native-color-pixels.png"), fullPage: true });
  const tracked = ["app/game/hunterNativeColorCanvas.ts", "app/game/hunterChromaticCanvasV113.ts", "app/game/hunterPieceZonesV148.ts",
    "app/game/hunterChromaticsV113.ts", "app/game/hunterPiecesV146.ts", "scripts/qa-universal-yautja-colors-pixels.mjs",
    ...files.map(src => "public" + src),
    "public/game/assets/v113/phg/skin_shatter_demon_provisoire.png",
    "public/game/assets/v113/phg/armor_filet_fin_noir_losanges.png",
    "public/game/assets/v113/phg/armor_classe_samurai_laque_rouge_volutes.png"];
  const hashes = Object.fromEntries(await Promise.all(tracked.map(async path => [path, createHash("sha256").update(await readFile(resolve(root, path))).digest("hex")])));
  const report = { status: "pass", browser: browser.version(), checkedAt: new Date().toISOString(), sources: hashes,
    scope: "Actual Chromium canvas pixels, native arsenal images and approved material files. Separate from gameplay/UI validation.",
    ...result, errors };
  await writeFile(resolve(output, "native-color-pixels.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, nativeSources: result.native.length, rigChannels: result.rig.length,
    report: resolve(output, "native-color-pixels.json") }));
} finally {
  await browser.close();
  await new Promise(resolveClosed => server.close(resolveClosed));
}
