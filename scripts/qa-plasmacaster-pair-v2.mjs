/** Production workshop plus native hunt routines, with separate browser evidence. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.CASTER_BROWSER_REPORT_DIR || "production/plasmacaster-v2/browser");
const discovery = process.argv.includes("--discover-assets");
mkdirSync(out, { recursive: true });
const digest = value => createHash("sha256").update(value).digest("hex");
const sources = {}, bundles = {};
for (const [name, entry] of [["workshop", "tests/browser/plasmacaster-workbench-v1.fixture.tsx"],
  ["hunt", "tests/browser/plasmacaster-pair-v2.fixture.tsx"]]) {
  const result = await build({ absWorkingDir: root, entryPoints: [entry], bundle: true, write: false,
    jsx: "automatic", platform: "browser", format: "esm", target: "es2022", logLevel: "silent",
    minify: true, define: { "process.env.NODE_ENV": '"production"' },
    external: ["/game/*", "/assets/*"], outfile: `/tmp/plasmacaster-pair-v2/${name}.js`,
    plugins: [{ name: "source-provenance-and-native-observation", setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = digest(bytes);
        let contents = bytes.toString();
        if (args.path === resolve(root, "app/game/HuntCanvas.tsx")) {
          const anchor = "    canvas,\n    maskOpticsCanvas,";
          assert.equal(contents.split(anchor).length, 2, "native renderer return must be unambiguous");
          contents = contents.replace(anchor, "    qaBank: bank,\n" + anchor);
          contents += "\nexport const qaCasterPairV2 = {makeGameState, solvePlayerRigFrame, updateAimState, playerWeapon, selectWeaponSlot, updateProjectiles, drawHunterLayered, drawHunterProjectile, createModularHunterCanvasRenderer};\n";
        }
        const extension = extname(args.path).slice(1);
        return { contents, loader: extension === "css" ? (args.path.endsWith(".module.css") ? "local-css" : "css") : extension };
      });
    } }, { name: "distinct-biomask-module-cases", setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
        path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
      }));
    } }],
  });
  bundles[name] = { js: result.outputFiles.find(file => file.path.endsWith(".js")).contents,
    css: result.outputFiles.find(file => file.path.endsWith(".css"))?.contents || "" };
}
// Release the compiler service before Chromium decodes native high-resolution art.
await stop();
const publicRoot = resolve(root, "public");
const fallbackRoots = (process.env.CASTER_ASSET_ROOTS || "").split(sep === "\\" ? ";" : ":").filter(Boolean).map(path => resolve(path));
const assets = new Map(), missing = new Set(), cache = new Map();
function nativeAsset(pathname) {
  if (cache.has(pathname)) return cache.get(pathname);
  for (const [index, base] of [publicRoot, ...fallbackRoots].entries()) {
    const candidate = resolve(base, "." + pathname);
    if (!candidate.startsWith(base + sep) || !existsSync(candidate)) continue;
    const data = readFileSync(candidate);
    if (index) {
      const object = execFileSync("git", ["ls-tree", "HEAD", "public" + pathname], { cwd: root, encoding: "utf8" }).trim();
      const hash = createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex");
      if (!object.includes(`blob ${hash}\t`)) continue;
    }
    cache.set(pathname, data); assets.set("public" + pathname, { bytes: data.length, sha256: digest(data) }); return data;
  }
  return null;
}
const types = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
  const reply = (type, data) => { response.writeHead(200, { "Content-Type": type }); response.end(data); };
  const route = /^\/(workshop|hunt)(?:\/(fixture\.(js|css)))?\/?$/.exec(pathname);
  if (route) {
    const [, name, file, extension] = route;
    if (file) return reply(extension === "js" ? "text/javascript" : "text/css", bundles[name][extension]);
    return reply("text/html; charset=utf-8", `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plasmacasters · contrôle V2</title><link rel="stylesheet" href="/${name}/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#0b1410;color:#e3e5d7;font:16px Arial,sans-serif}main,#root{max-width:1180px;margin:auto}button,input,select{font:inherit}a{color:#d8ce98}canvas{display:block}.proof-option{font-size:12px}@media(max-width:600px){body{padding:10px}}</style><div id="root"></div><script type="module" src="/${name}/fixture.js"></script></html>`);
  }
  if (pathname === "/favicon.ico") { response.writeHead(204); return response.end(); }
  const data = nativeAsset(pathname);
  if (data) return reply(types[extname(pathname)] || "application/octet-stream", data);
  missing.add("public" + pathname); response.writeHead(404); response.end();
});
const results = [], errors = [];
let browser, failure;
async function check(name, run) { const evidence = await run(); results.push({ name, status: "PASS", evidence }); console.log("PASS " + name); }
function capture(name, result) {
  const { png, ...evidence } = result;
  if (png && !discovery) { const bytes = Buffer.from(png.split(",")[1], "base64"); writeFileSync(resolve(out, name + ".png"), bytes);
    evidence.image = { file: name + ".png", sha256: digest(bytes) }; }
  return evidence;
}
try {
  await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const launch = () => chromium.launch({ executablePath: process.env.CASTER_CHROMIUM_PATH || "/tmp/chromium",
    args: ["--no-sandbox", "--disable-dev-shm-usage"], headless: true });
  browser = await launch();
  let page = await browser.newPage({ viewport: { width: 1400, height: 1100 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  const saved = async () => JSON.parse(await page.locator("[data-caster-proof-state]").textContent());
  const openWorkshop = async (reset = false) => {
    await page.goto(`${origin}/workshop/${reset ? "?reset=1" : ""}`);
    await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Canon", exact: true }).click();
  };
  const settle = async () => {
    await page.evaluate(() => new Promise(resolveFrames => requestAnimationFrame(() => requestAnimationFrame(resolveFrames))));
    if (!discovery) await page.waitForFunction(() => [...document.querySelectorAll("[data-caster-workbench-v1] img")]
      .every(image => image.complete && image.naturalWidth > 0));
  };
  await check("Wolf pair configuration persists through the real save writer without granting inventory", async () => {
    await openWorkshop(true); const before = await saved();
    await page.locator("[data-caster-pair-v2]").selectOption("salvo"); await openWorkshop(); const after = await saved();
    assert.equal(after.appearance.assembliesV188.caster.wolfPairV2.fireMode, "salvo");
    assert.deepEqual(after.loadout, before.loadout); assert.deepEqual(after.inventory, before.inventory);
    assert.equal(await page.locator("[data-caster-unit-v2]").count(), 2);
    await page.getByRole("button", { name: "Tir", exact: true }).click(); await settle();
    assert.equal(await page.locator("[data-caster-shot-v1]").count(), 2);
    if (!discovery) await page.locator("[data-caster-workbench-v1]").screenshot({ path: resolve(out, "wolf-atelier-salve.png") });
    return { mode: after.appearance.assembliesV188.caster.wolfPairV2.fireMode };
  });
  await check("Alternate preview selects separate emitters and another model remains single", async () => {
    await page.locator("[data-caster-pair-v2]").selectOption("alternate");
    await page.getByRole("button", { name: "Tir", exact: true }).click();
    assert.equal(await page.locator("[data-caster-shot-v1][data-caster-emitter-v2=primary]").count(), 1);
    assert.equal(await page.locator("[data-caster-shot-v1][data-caster-emitter-v2=secondary]").count(), 0);
    await page.locator("[data-caster-model]").selectOption("scar-plasma-caster-avp");
    assert.equal(await page.locator("[data-caster-unit-v2]").count(), 0);
    assert.equal(await page.locator("[data-caster-pair-v2]").count(), 0);
    await page.locator("[data-caster-model]").selectOption("wolf-plasma-caster-avpr");
    assert.equal(await page.locator("[data-caster-pair-v2]").inputValue(), "alternate");
  });
  await check("Mobile pair controls fit and remain usable with reduced motion", async () => {
    await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator("[data-caster-pair-v2]").selectOption("salvo");
    await page.getByRole("button", { name: "Replié", exact: true }).click(); await settle();
    assert.equal(await page.locator("[data-caster-unit-v2]").count(), 2);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    if (!discovery) await page.locator("[data-caster-workbench-v1]").screenshot({ path: resolve(out, "wolf-atelier-mobile.png") });
  });
  // These are independent scenarios. Release the workshop's decoded textures
  // and JS heap before loading the native hunt renderer in a bounded runtime.
  await browser.close();
  browser = await launch();
  page = await browser.newPage({ viewport: { width: 1140, height: 780 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin + "/hunt/"); await page.waitForFunction(() => window.casterPairQA);
  for (const facing of [1, -1]) await check(`Native Canvas folded/deployed/salvo, facing ${facing}`, async () => {
    const folded = await page.evaluate(facing => window.casterPairQA.prepare("salvo", facing), facing);
    if (!discovery) assert.deepEqual(folded.missing, []);
    capture(`wolf-replie-${facing > 0 ? "droite" : "gauche"}`, folded);
    const deployed = await page.evaluate(() => window.casterPairQA.deploy());
    capture(`wolf-visee-${facing > 0 ? "droite" : "gauche"}`, deployed);
    const fired = await page.evaluate(() => window.casterPairQA.fire());
    assert.equal(fired.emitted.length, 2); assert.ok(fired.energy < fired.energyBefore);
    for (const shot of fired.emitted) {
      const mouth = fired.emissionGeometry.find(unit => unit.id === shot.unit).muzzle;
      assert.ok(Math.hypot(shot.x - mouth.x, shot.y - mouth.y) < 1e-7);
    }
    assert.ok(Math.hypot(fired.emitted[0].x - fired.emitted[1].x, fired.emitted[0].y - fired.emitted[1].y) > 1);
    return capture(`wolf-salve-${facing > 0 ? "droite" : "gauche"}`, fired);
  });
  await check("A blocked second mouth refuses the entire native salvo without side effects", async () => {
    await page.evaluate(() => window.casterPairQA.prepare("salvo", 1));
    await page.evaluate(() => window.casterPairQA.deploy());
    const result = await page.evaluate(() => window.casterPairQA.obstructSecondary());
    assert.deepEqual(result.after, result.before); return result;
  });
  await check("Native alternating fire uses primary then secondary without sharing a mouth", async () => {
    await page.evaluate(() => window.casterPairQA.prepare("alternate", 1));
    await page.evaluate(() => window.casterPairQA.deploy());
    const first = await page.evaluate(() => window.casterPairQA.fire());
    const second = await page.evaluate(() => window.casterPairQA.fire());
    assert.deepEqual(first.emitted.map(shot => shot.unit), ["primary"]);
    assert.deepEqual(second.emitted.map(shot => shot.unit), ["secondary"]);
    return { first: first.emitted, second: second.emitted };
  });
  assert.deepEqual(errors, []); if (!discovery) assert.deepEqual([...missing], []);
} catch (error) { failure = String(error); console.error(failure); process.exitCode = 1; }
finally {
  writeFileSync(resolve(out, "browser-report.json"), JSON.stringify({ status: failure ? "FAIL" : discovery ? "DISCOVERY" : "PASS",
    checkedAt: new Date().toISOString(), scope: "Actual production workshop and native hunt aim/fire/projectile/Canvas routines in an isolated scene. No full campaign or artistic certification.",
    results, errors, failure, missing: [...missing], sources, assets: [...assets].map(([path, value]) => ({ path, ...value })) }, null, 2) + "\n");
  await browser?.close(); await new Promise(resolveClose => server.close(resolveClose));
}
