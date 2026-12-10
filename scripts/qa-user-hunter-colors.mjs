/** Isolated browser regression: native crops, pigment/material alpha and DOM/Canvas parity. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { deflateSync } from "node:zlib";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1]
  : "production/yautja-colors-20261207/qa");
await mkdir(output, { recursive: true });
const entry = `import React from "react"; import { createRoot } from "react-dom/client";
  import * as native from "./app/game/hunterNativeColorCanvas.ts";
  import * as variant from "./app/game/userHunterColors.ts";
  import UserHunterColorLayer from "./app/game/UserHunterColorLayer.tsx";
  const root = createRoot(document.querySelector("#rig"));
  window.colorsQA = { ...native, ...variant, render(part, descriptor) {
    root.render(React.createElement(UserHunterColorLayer, { part, descriptor,
      style: { zIndex: 2, transform: "none" },
      base: React.createElement("img", { "data-original-part": true, src: part.src, alt: "Source de contrôle",
        style: { position: "absolute", left: part.placement.x, top: part.placement.y,
          width: part.placement.width, height: part.placement.height } }) }));
  } };`;
const built = await build({ stdin: { contents: entry, resolveDir: root, loader: "tsx" }, bundle: true,
  platform: "browser", format: "iife", target: "es2022", jsx: "automatic", write: false, logLevel: "silent" });
// Deliberately synthetic texture for a controlled algorithm test, never a game asset.
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, bytes) {
  const name = Buffer.from(type), size = Buffer.alloc(4), crc = Buffer.alloc(4);
  size.writeUInt32BE(bytes.length); crc.writeUInt32BE(crc32(Buffer.concat([name, bytes])));
  return Buffer.concat([size, name, bytes, crc]);
}
const pngHeader = Buffer.alloc(13); pngHeader.writeUInt32BE(8, 0); pngHeader.writeUInt32BE(8, 4);
pngHeader[8] = 8; pngHeader[9] = 6;
const rows = Buffer.alloc(8 * (1 + 8 * 4));
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  const at = y * 33 + 1 + x * 4, light = (x + y) % 2 ? 210 : 45;
  rows[at] = light; rows[at + 1] = Math.round(light * .6); rows[at + 2] = 20; rows[at + 3] = 255;
}
const materialPNG = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk("IHDR", pngHeader),
  pngChunk("IDAT", deflateSync(rows)), pngChunk("IEND", Buffer.alloc(0))]);
const html = `<!doctype html><meta charset="utf-8"><title>Contrôle des couleurs natives Yautja</title>
  <style>body{margin:0;padding:24px 48px;background:#10221c;color:#e3efdc;font:16px system-ui}h1{font-size:22px}p{max-width:760px}
  #rig{position:relative;margin:52px 25px 0;width:256px;height:220px;border:1px dashed #7e9a80;background:#1a3027}
  #samples{display:grid;gap:12px;margin:12px 0}#samples canvas{width:513px;height:72px;background:#27382e;border:1px solid #637868}</style>
  <h1>Couleurs de pièces natives · contrôle navigateur</h1><p>Forme synthétique aux bords transparents.
  Le rectangle pointillé représente le cadre du rig : la pièce dépasse volontairement ses côtés.</p>
  <div id="rig"></div><div id="samples"></div><script src="/bundle.js"></script>`;
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/bundle.js") { response.setHeader("content-type", "text/javascript"); response.end(built.outputFiles[0].text); }
  else if (url.pathname === "/game/assets/v113/phg/armor_classe_samurai_laque_rouge_volutes.png") {
    response.setHeader("content-type", "image/png"); response.end(materialPNG);
  } else if (url.pathname === "/") { response.setHeader("content-type", "text/html"); response.end(html); }
  else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.YAUTJA_COLORS_CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox", "--disable-dev-shm-usage"], headless: true });
  const page = await browser.newPage({ viewport: { width: 940, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${address.port}/`);
  await page.waitForFunction(() => !!window.colorsQA);
  const results = await page.evaluate(async () => {
    const api = window.colorsQA;
    const source = document.createElement("canvas"); source.width = 513; source.height = 96;
    const ctx = source.getContext("2d");
    // Both native edges are occupied; interior holes and fractional alpha test clipping.
    for (let x = 0; x < 513; x++) {
      const shade = Math.round(35 + 185 * x / 512);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${x % 41 === 0 ? .4 : 1})`;
      ctx.fillRect(x, 8 + Math.round(6 * Math.sin(x / 35)), 1, 68);
    }
    ctx.clearRect(230, 30, 30, 22);
    const image = new Image(); image.src = source.toDataURL(); await image.decode();
    const bytes = canvas => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const original = bytes(source);
    const alphaErrors = canvas => [...bytes(canvas)].reduce((sum, value, i) => sum + (i % 4 === 3 && value !== original[i] ? 1 : 0), 0);
    const different = (a, b) => {
      const left = bytes(a), right = bytes(b);
      return [...left].filter((value, i) => i % 4 !== 3 && value !== right[i]).length;
    };
    const colors = { primary: "#158e57", secondary: "#17452a", accent: "#c5ed97", light: null };
    const plain = api.nativeHunterColorCanvasSource(image, { channel: "armor", colors });
    const chromatics = { armorMaterialId: "phg-samurai-red-lacquer" };
    await api.prepareNativeHunterColorMaterial(chromatics, "armor");
    const material = api.nativeHunterColorCanvasSource(image, { channel: "armor", chromatics });
    const combined = api.nativeHunterColorCanvasSource(image, { channel: "armor", colors, chromatics });
    if (!plain || !material || !combined) throw new Error("a compositor unexpectedly fell back");
    const descriptor = { piece: "chest", channel: "armor", mode: "custom", colors, chromatics };
    const part = { id: "qa-wide-part", src: image.src, slot: "chest", placement: { x: -18, y: -24, width: 310, height: 96 } };
    window.fixture = { part, descriptor, plain, combined, source };
    api.render(part, descriptor);
    for (const [label, canvas] of [["Source", source], ["Pigments", plain], ["Pigments et matière", combined]]) {
      const title = document.createElement("span"); title.textContent = label;
      document.querySelector("#samples").append(title, canvas.cloneNode());
      const copy = document.querySelector("#samples").lastElementChild;
      copy.getContext("2d").drawImage(canvas, 0, 0);
    }
    return { width: plain.width, height: plain.height, alphaErrors: { pigments: alphaErrors(plain), material: alphaErrors(material), combined: alphaErrors(combined) },
      pigmentChanges: different(plain, source), materialChanges: different(material, source), combinedChanges: different(combined, plain) };
  });
  await page.waitForSelector('[data-user-part-colored="qa-wide-part"]');
  const parity = await page.evaluate(() => {
    const canvas = document.querySelector('[data-user-part-colored="qa-wide-part"] canvas');
    const a = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const other = window.fixture.combined;
    const b = other.getContext("2d").getImageData(0, 0, other.width, other.height).data;
    const rect = canvas.getBoundingClientRect(), rig = document.querySelector("#rig").getBoundingClientRect();
    return { differentBytes: [...a].filter((value, index) => value !== b[index]).length, width: canvas.width, height: canvas.height,
      leftBeyondFrame: rect.left < rig.left, rightBeyondFrame: rect.right > rig.right,
      originalVisible: !!document.querySelector("[data-original-part]") };
  });
  assert.equal(results.width, 513); assert.equal(results.height, 96);
  assert.deepEqual(results.alphaErrors, { pigments: 0, material: 0, combined: 0 });
  assert.ok(results.pigmentChanges > 1000 && results.materialChanges > 1000 && results.combinedChanges > 1000);
  assert.equal(parity.differentBytes, 0); assert.equal(parity.width, 513); assert.equal(parity.height, 96);
  assert.equal(parity.leftBeyondFrame, true); assert.equal(parity.rightBeyondFrame, true); assert.equal(parity.originalVisible, false);
  await page.screenshot({ path: resolve(output, "native-colors.png"), fullPage: true });
  await page.evaluate(() => window.colorsQA.render(window.fixture.part,
    { ...window.fixture.descriptor, mode: "original", colors: null, chromatics: undefined }));
  await page.waitForSelector("[data-original-part]");
  assert.equal(await page.locator("[data-user-part-colored]").count(), 0);
  assert.deepEqual(errors, []);
  const sourcePaths = ["app/game/hunterNativeColorCanvas.ts", "app/game/userHunterColors.ts", "app/game/UserHunterColorLayer.tsx",
    "app/game/hunterPieceZonesV148.ts", "scripts/qa-user-hunter-colors.mjs"];
  const sources = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path,
    createHash("sha256").update(await readFile(resolve(root, path))).digest("hex")])));
  const report = { status: "pass", browser: browser.version(), checkedAt: new Date().toISOString(),
    scope: "Synthetic native crop and material, real production compositors and React colour layer; not an artistic review of game assets.",
    results, parity, originalRestored: true, browserErrors: errors, sources };
  await writeFile(resolve(output, "native-colors.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, results, parity, report: resolve(output, "native-colors.json") }, null, 2));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
