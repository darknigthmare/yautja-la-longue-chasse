/** Targeted production DOM + traversal Canvas + durable selection; no catalogue gallery. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname, sep, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-continuation-v252/golden-angel-scabbard");
await mkdir(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/golden-angel-scabbard-v252.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent" });
const errors = [], missing = [], results = [], pixels = [], gitAssets = new Set();
let stage = "launch";
const mark = next => { stage = next; console.log(JSON.stringify({ stage })); };
const exec = promisify(execFile);
const sourceCache = new Map(), gitWaiters = [];
let activeGitReads = 0;
async function gitBytes(path) {
  if (activeGitReads >= 2) await new Promise(done => gitWaiters.push(done));
  else activeGitReads++;
  try {
    const { stdout } = await exec("git", ["show", `HEAD:${path}`], { cwd: root, encoding: "buffer", maxBuffer: 16 * 1024 * 1024 });
    gitAssets.add(path); return stdout;
  } finally {
    const next = gitWaiters.shift();
    if (next) next(); else activeGitReads--;
  }
}
// Sparse recovery: read retained Git blobs without populating the large public tree.
async function sourceBytes(file) {
  let pending = sourceCache.get(file);
  if (!pending) {
    pending = readFile(file).catch(() => gitBytes(relative(root, file).split(sep).join("/")));
    sourceCache.set(file, pending);
    if (sourceCache.size > 64) sourceCache.delete(sourceCache.keys().next().value);
  }
  return pending;
}
let browser, failure;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(45000);
  await page.route("http://scabbard-v252.local/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({ contentType: "text/html", body: '<!doctype html><html lang="fr"><meta charset="utf-8"><style>body{margin:24px;background:#14221c;color:#e8e9dc;font:15px Arial}button,select{margin:4px;padding:8px;font:inherit}main{display:flex;gap:12px}figure{margin:0;padding:16px;background:#25372d}figcaption{max-width:256px;height:40px}canvas,[data-live-rig]{display:block;width:256px;height:384px}output[hidden],canvas[hidden]{display:none}</style><div id="root"></div><script src="/qa.js"></script></html>' });
    if (path === "/qa.js") return route.fulfill({ contentType: "text/javascript", body: bundle.outputFiles[0].text });
    if (path === "/favicon.ico") return route.fulfill({ status: 204 });
    const file = resolve(root, "public", "." + decodeURIComponent(path));
    if (!file.startsWith(resolve(root, "public") + sep)) return route.fulfill({ status: 400 });
    try { return route.fulfill({ body: await sourceBytes(file), contentType: ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" })[extname(file)] ?? "application/octet-stream" }); }
    catch { missing.push(path); return route.fulfill({ status: 404 }); }
  });
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const ready = async () => {
    await page.waitForFunction(() => JSON.parse(document.querySelector("[data-state]").textContent).ready);
    await page.locator("[data-live-rig] img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const count = role => page.locator(`[data-live-rig] [data-scabbard-layer-v252="${role}"]`).count();
  mark("selection-cancel-save-reload-and-lock");
  await page.goto("http://scabbard-v252.local/?reset=1", { waitUntil: "domcontentloaded" }); await ready();
  const original = await state();
  await page.locator("[data-select]").click();
  assert.equal((await state()).preview.producedArsenalSelections.sword, "golden-angel-sword");
  assert.equal(await count("sheath"), 0);
  await page.locator("[data-cancel]").click();
  assert.equal((await state()).preview.producedArsenalSelections.sword, original.appearance.producedArsenalSelections.sword);
  await page.locator("[data-select]").click(); await page.locator("[data-save]").click(); await page.reload(); await ready();
  assert.equal((await state()).appearance.producedArsenalSelections.sword, "golden-angel-sword");
  assert.deepEqual((await state()).inventory, original.inventory); assert.deepEqual((await state()).loadout, original.loadout);
  await page.locator("[data-fixture-remove-sword]").click();
  const missingOwnership = (await state()).inventory;
  assert.equal(missingOwnership.unlockedWeaponIds.includes("sword"), false);
  await page.locator("[data-equip]").click(); await page.getByRole("status").filter({ hasText: "locked" }).waitFor();
  assert.deepEqual((await state()).loadout, original.loadout);
  assert.deepEqual((await state()).inventory, missingOwnership);
  results.push("exact cosmetic draft/cancel/save/reload preserves a normal inventory/loadout; the real equip reducer rejects an explicitly incomplete ownership input tested only in memory");

  mark("normal-equip-draw-stow");
  await page.locator("[data-fixture-unlock]").click(); const owned = (await state()).inventory;
  await page.locator("[data-equip]").click(); await ready();
  assert.deepEqual((await state()).inventory, owned);
  assert.equal(await count("sheath"), 1); assert.equal(await count("stowed-hilt"), 1);
  assert.equal(await page.locator('[data-live-rig] [data-equipment-id="sword"][data-mounted-carry]').count(), 0);
  assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-sword"]').count(), 0);
  await page.locator("[data-draw]").click(); await ready();
  assert.equal(await count("sheath"), 1); assert.equal(await count("stowed-hilt"), 0);
  assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-sword"]').count(), 1);
  await page.locator("[data-proof]").screenshot({ path: resolve(out, "native-drawn.png") });
  await page.locator("[data-stow]").click(); await ready();
  assert.equal(await count("stowed-hilt"), 1);
  results.push("normal equip creates one dorsal assembly; draw/stow changes exactly one sword between hand and retained hilt");

  for (const body of ["native", "observations-spiked-tail", "observations-bone-crown"]) {
    await page.locator("select[data-body]").selectOption(body);
    for (const pose of ["idle", "run", "climb", "extract"]) {
      await page.locator("select[data-pose]").selectOption(pose);
      for (const facing of [1, -1]) {
        mark(`pixel-occlusion/${body}/${pose}/${facing}`);
        if ((await state()).facing !== facing) await page.locator("[data-turn]").click();
        await ready(); const current = await state();
        assert.equal(await count("sheath"), 1); assert.equal(await count("stowed-hilt"), 1);
        assert.equal(current.assembly.state, "stowed");
        assert.ok(Math.hypot(current.assembly.mouth.x-current.assembly.seatedBladeRoot.x,
          current.assembly.mouth.y-current.assembly.seatedBladeRoot.y) < 1e-8);
        const proof = await page.evaluate(() => window.scabbardQA.pixelEvidence());
        assert.ok(proof.occluded > 20, `${body}/${pose}/${facing}: inspect real body overlap`);
        assert.ok(proof.exposed > 20, `${body}/${pose}/${facing}: retained source remains visible outside anatomy`);
        assert.ok(proof.largestOccludedDifference <= 4, JSON.stringify({ body, pose, facing, ...proof }));
        assert.ok(proof.largestExposedDifference <= 3, JSON.stringify({ body, pose, facing, ...proof }));
        pixels.push({ body, pose, facing, ...proof });
        if (pose === "idle") await page.locator("[data-proof]").screenshot({ path: resolve(out, `${body}-${facing === 1 ? "right" : "left"}-stowed.png`) });
      }
    }
  }
  results.push("24 actual DOM/Canvas body-pose-direction cases keep source identity, seating and body/dread occlusion without a generic sword duplicate");
  mark("climb-idle-reload");
  await page.locator("[data-draw]").click(); await page.locator("select[data-pose]").selectOption("climb"); await ready();
  assert.equal(await count("stowed-hilt"), 1);
  assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-sword"]').count(), 0);
  await page.locator("select[data-pose]").selectOption("idle"); await ready();
  assert.equal(await count("stowed-hilt"), 0);
  assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-sword"]').count(), 1);
  await page.reload(); await ready();
  assert.equal((await state()).appearance.producedArsenalSelections.sword, "golden-angel-sword");
  assert.deepEqual((await state()).inventory, owned);
  assert.equal(await count("stowed-hilt"), 1);
  results.push("climbing frees the hands without changing equipment; returning to idle redraws the sword and campaign reload keeps the selection");

  // Isolate valid historical/imported two-weapon saves from the normal equip
  // button, which deliberately chooses wristblades plus one secondary weapon.
  mark("other-active-rifle-golden-stowed-save-reload");
  await page.goto("http://scabbard-v252.local/?scenario=other-active&reset=1", { waitUntil: "domcontentloaded" }); await ready();
  const otherActive = await state();
  assert.deepEqual(otherActive.loadout.weaponIds, ["rifle", "sword"]);
  assert.equal(otherActive.mode, "other");
  for (const body of ["native", "observations-spiked-tail", "observations-bone-crown"]) {
    await page.locator("select[data-body]").selectOption(body); await ready();
    assert.equal(await count("sheath"), 1); assert.equal(await count("stowed-hilt"), 1);
    assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-rifle"]').count(), 1,
      `${body}: the other active firearm remains visible while Golden is stowed`);
    assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-sword"]').count(), 0);
  }
  await page.locator("[data-select]").click(); await page.locator("[data-save]").click(); await page.reload(); await ready();
  assert.deepEqual((await state()).inventory, otherActive.inventory);
  assert.deepEqual((await state()).loadout, otherActive.loadout);
  assert.equal(await page.locator('[data-live-rig] [data-rig-slot="produced-weapon-rifle"]').count(), 1);
  assert.equal(await count("stowed-hilt"), 1);
  await page.locator("[data-proof]").screenshot({ path: resolve(out, "other-active-rifle-golden-stowed.png") });
  results.push("valid owned legacy/imported rifle+sword loadout survives save/reload; native and both modular bodies retain the active rifle while Golden alone is stowed");
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) { failure = String(error); throw error; }
finally {
  await browser?.close();
  const report = { status: failure ? "FAIL" : "PASS", results, pixels, failure, errors, missing,
    lastStage: stage,
    gitSourceAssets: [...gitAssets].sort(),
    scope: "Isolated production DOM rig and traversal Canvas with real campaign selection/equip/save; 3 bodies × 4 poses × 2 directions, plus an explicitly seeded valid owned legacy/imported rifle+sword campaign. Sparse assets may be served directly from exact HEAD Git blobs, without extraction. No full-game, alternate-view art or physical 1:1 fit certification." };
  await writeFile(resolve(out, "browser-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: results.length, pixelCases: pixels.length, failure }));
}
