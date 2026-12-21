import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.CASTER_BROWSER_REPORT_DIR || "production/plasmacaster-v1/browser");
const discovery = process.argv.includes("--discover-assets");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/plasmacaster-workbench-v1.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022", logLevel: "silent",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/plasmacaster-v1-browser/fixture.js",
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plasmacaster · banc d’essai</title><link rel="stylesheet" href="/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#0b1410;color:#e3e5d7;font:16px Arial,sans-serif}main{max-width:1180px;margin:auto}header h1{font-size:26px;margin:0}header>p{color:#b4c0ac;font-size:13px;margin:8px 0 20px}button,input,select{font:inherit}a{color:#d8ce98}.proof-option{font-size:12px;color:#a8b8a1}body>main>header{margin-bottom:20px}@media(max-width:600px){body{padding:10px}}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public");
const fallbackRoots = (process.env.CASTER_ASSET_ROOTS || "").split(sep === "\\" ? ";" : ":").filter(Boolean).map(path => resolve(path));
const missing = new Set(), served = new Map(), fileCache = new Map();
function asset(pathname) {
  if (fileCache.has(pathname)) return fileCache.get(pathname);
  const path = resolve(publicRoot, "." + pathname);
  if (!path.startsWith(publicRoot + sep)) return null;
  if (existsSync(path)) { const data = readFileSync(path); fileCache.set(pathname, data); return data; }
  // Sparse-checkout QA may read an identical asset from another local checkout.
  // Verify Git blob identity before accepting it; never use another branch's art.
  for (const fallback of fallbackRoots) {
    const candidate = resolve(fallback, "." + pathname);
    if (!candidate.startsWith(fallback + sep) || !existsSync(candidate)) continue;
    const data = readFileSync(candidate);
    const record = execFileSync("git", ["ls-tree", "HEAD", "public" + pathname], { cwd: root, encoding: "utf8" }).trim();
    const sha = createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex");
    if (!record.includes(`blob ${sha}\t`)) continue;
    fileCache.set(pathname, data); return data;
  }
  return null;
}
const types = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
  const reply = (type, data) => { response.writeHead(200, { "Content-Type": type }); response.end(data); };
  if (pathname === "/") return reply("text/html; charset=utf-8", html);
  if (pathname === "/fixture.js") return reply("text/javascript; charset=utf-8", js.contents);
  if (pathname === "/fixture.css") return reply("text/css; charset=utf-8", css?.contents || "");
  if (pathname === "/favicon.ico") { response.writeHead(204); return response.end(); }
  const data = asset(pathname);
  if (data) {
    served.set("public" + pathname, createHash("sha256").update(data).digest("hex"));
    return reply(types[extname(pathname)] || "application/octet-stream", data);
  }
  missing.add("public" + pathname); response.writeHead(404); response.end();
});
const results = [], errors = [];
let browser, failure;
async function scenario(name, run) { await run(); results.push({ name, status: "PASS" }); console.log(name + ": PASS"); }
try {
  await new Promise((resolveListen, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolveListen); });
  const base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CASTER_CHROMIUM_PATH || undefined,
    args: ["--no-sandbox", "--disable-dev-shm-usage"], headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1100 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  const state = async () => JSON.parse(await page.locator("[data-caster-proof-state]").textContent());
  const open = async (reset = false) => {
    await page.goto(base + (reset ? "?reset=1" : ""));
    await page.getByRole("tab", { name: /Pièces/ }).click();
    await page.getByRole("button", { name: "Canon", exact: true }).click();
    await page.locator("[data-caster-workbench-v1]").waitFor();
  };
  const settle = async () => { await page.evaluate(() => new Promise(resolveFrames => requestAnimationFrame(() => requestAnimationFrame(resolveFrames)))); };
  await scenario("Le vrai établi ouvre le banc du plasmacaster", async () => { await open(true); assert.equal((await state()).appearance.producedArsenalSelections["plasma-caster"], "wolf-plasma-caster-avpr"); });
  await scenario("Les palettes conservent la fixation de référence et se sauvegardent", async () => {
    await page.getByRole("button", { name: "Bronze patiné", exact: true }).click();
    const current = await state(); assert.equal(current.appearance.assembliesV188.caster.mountSide, "reference");
    assert.equal(current.appearance.assembliesV188.caster.colors.cannon, "#95805d");
    await open(); assert.equal((await state()).appearance.assembliesV188.caster.colors.cannon, "#95805d");
  });
  await scenario("Forme et côté sont persistés sans changer l’inventaire", async () => {
    const before = await state();
    await page.locator("[data-caster-model]").selectOption("scar-plasma-caster-avp");
    await page.locator("[data-caster-mount]").selectOption("right");
    await open(); const after = await state();
    assert.equal(after.appearance.producedArsenalSelections["plasma-caster"], "scar-plasma-caster-avp");
    assert.equal(after.appearance.assembliesV188.caster.mountSide, "right");
    assert.deepEqual(after.inventory, before.inventory); assert.deepEqual(after.loadout, before.loadout);
  });
  await scenario("Le plasma change de couleur sans toucher au laser", async () => {
    const before = await state();
    await page.getByLabel("Couleur plasma du plasmacaster").fill("#a040ed");
    await page.getByRole("button", { name: "Chargé", exact: true }).click(); await settle();
    assert.equal(await page.locator("[data-caster-charge-v1]").getAttribute("data-caster-energy-color"), "#a040ed");
    assert.deepEqual((await state()).appearance.lightsV146, before.appearance.lightsV146);
  });
  await scenario("Cycle animé, déploiement, charge et arrêt accessibles", async () => {
    await page.getByRole("button", { name: "Lancer le cycle du canon" }).click();
    await page.waitForFunction(() => Number(document.querySelector('[aria-label="Instant de l’essai du canon"]').value) > 1.4);
    await page.getByRole("button", { name: "Suspendre l’essai du canon" }).click();
    const time = await page.getByLabel("Instant de l’essai du canon").inputValue();
    await page.waitForTimeout(100); assert.equal(await page.getByLabel("Instant de l’essai du canon").inputValue(), time);
    await page.getByRole("button", { name: "Tir", exact: true }).click(); assert.equal(await page.locator("[data-caster-shot-v1]").count(), 1);
  });
  if (!discovery) {
    await page.waitForFunction(() => [...document.querySelectorAll('[data-caster-workbench-v1] img')].every(image => image.complete && image.naturalWidth > 0));
    await page.locator("[data-caster-workbench-v1]").screenshot({ path: resolve(out, "scar-epaule-droite.png") });
  }
  await scenario("La fixation de référence restitue le côté propre au modèle", async () => {
    await page.locator("[data-caster-mount]").selectOption("reference");
    assert.equal((await state()).appearance.assembliesV188.caster.mountSide, "reference");
    await settle();
  });
  if (!discovery) {
    await page.locator("[data-caster-workbench-v1]").screenshot({ path: resolve(out, "scar-tir-desktop.png") });
  }
  await scenario("Une écriture refusée conserve le dernier équipement enregistré", async () => {
    const before = await state(); await page.getByLabel("Simuler un stockage indisponible").check();
    await page.locator("[data-caster-model]").selectOption("jungle-plasmacaster");
    assert.equal(await page.locator("[data-caster-write-result]").textContent(), "Écriture refusée");
    assert.deepEqual(await state(), before);
  });
  await scenario("Inspection mobile et préférence de mouvement réduit", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => document.querySelector('[aria-label="Lancer le cycle du canon"]').disabled);
    await page.getByRole("button", { name: "Chargé", exact: true }).click();
    assert.equal(await page.locator("[data-caster-preview-phase]").textContent(), "Charge");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    if (!discovery) await page.locator("[data-caster-workbench-v1]").screenshot({ path: resolve(out, "scar-mobile.png") });
  });
  assert.deepEqual(errors, []);
  if (!discovery) assert.deepEqual([...missing], []);
} catch (error) { failure = String(error); console.error(failure); process.exitCode = 1; }
finally {
  writeFileSync(resolve(out, "browser-report.json"), JSON.stringify({ status: failure ? "FAIL" : discovery ? "DISCOVERY" : "PASS",
    checkedAt: new Date().toISOString(), scope: "Actual production editor in isolated browser campaign; no full campaign playthrough",
    results, errors, failure, missing: [...missing], assets: [...served].map(([path, sha256]) => ({ path, sha256 })) }, null, 2) + "\n");
  await browser?.close(); await new Promise(resolveClose => server.close(resolveClose));
}
