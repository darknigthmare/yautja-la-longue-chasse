import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const project = fileURLToPath(new URL("../../", import.meta.url));
const fixture = fileURLToPath(new URL("sonde-essayage.jsx", import.meta.url));
const bundle = await build({
  entryPoints: [fixture], bundle: true, write: false, outdir: "mask-audit", jsx: "automatic",
  loader: { ".css": "local-css" }, define: { "process.env.NODE_ENV": '"production"' }, target: "chrome120",
  plugins: [{ name: "test-hunt-renderer", setup(builder) {
    builder.onLoad({ filter: /HuntCanvas\.tsx$/ }, async ({ path }) => ({
      loader: "tsx", contents: await readFile(path, "utf8") + "\nexport {drawHunterLayered as drawHunterForTest};",
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(),
  headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage();
  const missing = new Set();
  await page.route("http://rig.test/**", async route => {
    const request = decodeURIComponent(new URL(route.request().url()).pathname);
    if (request === "/") return route.fulfill({ contentType: "text/html", body:
      '<!doctype html><meta charset="utf-8"><div id="preview"></div><script src="/probe.js"></script>' });
    if (request === "/probe.js") return route.fulfill({ contentType: "text/javascript", body: Buffer.from(js) });
    const extension = path.extname(request);
    const contentType = { ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml" }[extension];
    try { return await route.fulfill({ contentType, body: await readFile(path.join(project, "public", request)) }); }
    catch { missing.add(request); return route.fulfill({ status: 404 }); }
  });
  await page.goto("http://rig.test/");
  await page.waitForFunction(() => typeof window.runMaskFit === "function");
  let worn = 0, removed = 0;
  for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) {
    for (const style of ["reference", "legacy-clan"]) {
      worn += await page.evaluate(([m, s]) => window.runMaskFit(m, s), [morph, style]);
      removed++;
    }
  }
  assert.deepEqual([...missing], [], "Each rendered accessory must have a sprite in the repository");
  console.log(JSON.stringify({ options: worn/12, canvasWorn: worn, canvasRemoved: removed,
    forgeAndCityWorn: 2*worn, forgeAndCityRemoved: 2*removed, missingAssets: missing.size }));
} finally {
  await browser.close();
}
