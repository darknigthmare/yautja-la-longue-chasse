/** Review the production native preview and Homeworld composition with real files. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const baseline = process.env.NATIVE_EQUIPMENT_BASELINE === "1";
const out = resolve(root, process.env.NATIVE_EQUIPMENT_REPORT_DIR || "docs/qa/native-equipment-20261206");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunter-native-equipment.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022", external: ["/game/*", "/assets/*"],
  outfile: "/tmp/native-equipment/fixture.js", logLevel: "silent",
  plugins: [{ name: "case-sensitive-biomask-module", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }, ...(baseline ? [{ name: "explicit-before-calibration-comparison", setup(builder) {
    builder.onLoad({ filter: /[/\\]hunterNativeEquipmentFit\.ts$/ }, () => ({
      contents: "export function hunterNativeEquipmentMatrix() { return undefined; }", loader: "ts",
    }));
  } }] : [])],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Équipements natifs</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0e1816;color:#edf6ee;font:16px Arial,sans-serif}h1{font-size:24px}h2{font-size:17px}.controls{display:flex;flex-wrap:wrap;gap:14px}.columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;max-width:1000px}.rig{position:relative;width:100%;height:600px;overflow:hidden;background:#192a24}button,select{font:inherit;padding:5px}@media(max-width:600px){.columns{grid-template-columns:1fr}.rig{height:480px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const execute = promisify(execFile), loaded = new Map(), missing = new Set(), served = new Map();
const publicRoot = resolve(root, "public");
const mime = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const hash = data => createHash("sha256").update(data).digest("hex");
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }); response.end(html); return; }
  if (pathname === "/fixture.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(js.contents); return; }
  if (pathname === "/fixture.css") { response.writeHead(200, { "Content-Type": "text/css" }); response.end(css?.contents || ""); return; }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(pathname));
  let bytes;
  if (file.startsWith(publicRoot + sep) && existsSync(file)) bytes = readFileSync(file);
  else if (/^\/game\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes("..")) {
    if (!loaded.has(pathname)) loaded.set(pathname, execute("git", ["show", `HEAD:public${pathname}`], {
      cwd: root, maxBuffer: 8 * 1024 * 1024, timeout: 45000, encoding: "buffer",
    }).then(result => result.stdout, () => null));
    bytes = await loaded.get(pathname);
  }
  if (bytes) {
    served.set("public" + pathname, hash(bytes));
    response.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" }); response.end(bytes);
  } else { missing.add(pathname); response.writeHead(404); response.end(); }
});
const records = [], captures = [], errors = [];
let browser, failure;
try {
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  const loadedProvider = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = loadedProvider?.default ?? loadedProvider;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH || "/usr/bin/chromium", headless: true });
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  const state = async () => JSON.parse(await page.locator("[data-native-state]").textContent());
  const ready = async () => {
    await page.locator('[data-native-preview] [data-rig-frame-ready="true"]').waitFor();
    const images = await page.locator(".columns img").evaluateAll(async images => Promise.all(images.map(async image => {
      try { await image.decode(); return image.naturalWidth > 0; } catch { return false; }
    })));
    assert.ok(images.every(Boolean), "Every rendered native image must decode");
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.locator('[data-native-preview] [data-rig-slot="armor-knee"]').count(), 1);
    assert.equal(await page.locator('[data-native-homeworld] [data-armor-module="knee"]').count(), 1);
    const transforms = await page.locator('[data-native-preview] [data-rig-slot^="armor-"]').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transform));
    assert.ok(transforms.every(value => !/NaN|Infinity/.test(value)), "All native equipment transforms are finite");
    records.push({ ...(await state()), armourLayers: transforms.length });
  };
  const capture = async name => {
    await page.locator(".columns").screenshot({ path: resolve(out, name + ".png") }); captures.push(name + ".png");
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await ready();
  const morphs = ["classic", "elder", "super", "feral", "huntress", "young"];
  for (const morph of morphs) {
    await page.locator("[data-native-morph]").selectOption(morph); await ready();
    assert.equal((await state()).morph, morph);
    await capture(morph + "-idle-right");
  }
  if (!baseline) {
    let buildCount = 0;
    for (const morph of morphs) {
      await page.locator("[data-native-morph]").selectOption(morph);
      const builds = await page.locator("[data-native-build] option").evaluateAll(nodes => nodes.map(node => node.value));
      for (const buildId of builds) {
        await page.locator("[data-native-build]").selectOption(buildId); await ready(); buildCount++;
        assert.equal((await state()).build, buildId);
        assert.notEqual(await page.locator("[data-native-preview] [data-hunter-rig]").getAttribute("data-body-build-preview"), "off");
        if (morph === "super" && buildId === "colossal") await capture("super-colossal");
      }
      await page.locator("[data-native-build]").selectOption("balanced");
      for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) {
        await page.locator("[data-native-pose]").selectOption(pose);
        for (const facing of [1, -1]) {
          if ((await state()).facing !== facing) await page.locator("[data-native-facing]").click();
          await ready();
          assert.equal((await state()).facing, facing);
          if ((pose === "run" && facing === 1) || (pose === "climb" && facing === -1)) await capture(`${morph}-${pose}-${facing}`);
        }
      }
      await page.locator("[data-native-pose]").selectOption("idle");
      if ((await state()).facing !== 1) await page.locator("[data-native-facing]").click();
    }
    assert.equal(buildCount, 17);
    await page.locator("[data-native-morph]").selectOption("super");
    await page.locator("[data-native-build]").selectOption("colossal");
    await page.locator("[data-native-mask]").uncheck(); await ready();
    assert.equal(await page.locator("[data-native-preview] [data-hunter-rig]").getAttribute("data-mask"), "off");
    await page.locator("[data-native-mask]").check();
    await page.locator("[data-native-weapons]").check(); await ready(); await capture("super-colossal-equipped");
    await page.reload(); await ready();
    assert.equal((await state()).morph, "super"); assert.equal((await state()).build, "colossal");
    await page.setViewportSize({ width: 390, height: 850 }); await ready(); await capture("mobile-390-super-colossal");
  }
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  console.log(JSON.stringify({ status: "PASS", baseline, observations: records.length, captures: captures.length, served: served.size }));
} catch (error) { failure = error; console.error(error); }
finally {
  const inputs = ["app/game/hunterNativeEquipmentFit.ts", "app/game/HunterRigPreview.tsx", "app/game/HomeworldModularHunter.tsx", "app/game/HuntCanvas.tsx",
    "app/game/hunterRig.ts", "app/game/hunterRigBodyBuildV186.ts", "tests/browser/hunter-native-equipment.fixture.tsx", "scripts/qa-hunter-native-equipment.mjs"];
  writeFileSync(resolve(out, "verification.json"), JSON.stringify({ status: failure ? "FAIL" : "PASS", baseline,
    sourceMode: baseline ? "calibration-disabled-comparison" : "production-native-renderers", browser: browser?.version(),
    records, captures, errors, missing: [...missing], sourceHashes: Object.fromEntries(inputs.map(path => [path, hash(readFileSync(resolve(root, path)))])),
    assets: Object.fromEntries(served), failure: failure ? String(failure) : null,
    limits: ["Browser covers native DOM preview and Homeworld composition; no complete hunt or campaign.",
      "V186 build variations remain opt-in 2D preview scales. No new anatomy, animation frame or 1:1 art certification.",
      "Canvas uses the same registration helper; matrix attachment behavior is covered by targeted native tests."] }, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
if (failure) process.exitCode = 1;
