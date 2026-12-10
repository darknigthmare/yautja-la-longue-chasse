#!/usr/bin/env node
/** Browser interaction of the production weapon inspector and native DOM fallback. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { resolve, dirname, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.env.YAUTJA_MELEE_QA_OUT ?? "production/modular-weapons-20261207/qa/continuation-20261208c/browser");
mkdirSync(out, { recursive: true });
const kits = JSON.parse(readFileSync(resolve(root, "app/game/data/modularWeaponKits.json"), "utf8")).kits;
const modelIds = ["wolf-chain-whip-avpr", "clan-leader-tentacle-neca"];
const bundle = await build({
  stdin: { contents: `
    import {useState} from 'react';
    import {createRoot} from 'react-dom/client';
    import Inspector from './app/game/ModularWeaponInspector';
    import {HunterRigPreview} from './app/game/HunterRigPreview';
    import {MODULAR_WEAPON_KITS,modularWeaponKit} from './app/game/modularWeapons';
    import {producedArsenalById} from './app/game/producedArsenal';
    import {createModularWeaponActionPreview} from './app/game/systems/modularWeaponActionPreview';
    import {defaultSave} from './app/game/save';
    const models=['wolf-chain-whip-avpr','clan-leader-tentacle-neca','warrior-flail-neca-r2'];
    const params=new URLSearchParams(location.search);
    function Workbench(){
      const [id,setId]=useState(params.get('model')??models[0]);
      const kit=modularWeaponKit(id),entry=producedArsenalById(kit.modelId);
      const rig=params.get('view')==='rig';
      const save=defaultSave('2026-12-08T16:00:00.000Z');
      const appearance={...save.appearance,producedArsenalSelections:{[entry.binding.id]:entry.id}};
      const contracts=Object.fromEntries(['light','heavy'].map(kind=>[kind,createModularWeaponActionPreview(kit,0,kind)]));
      return <main><header><p>YAUTJA · LA LONGUE CHASSE</p><h1>Arsenal — mouvement des armes</h1>
        <p>Préparation, frappe et retour · contrôle des composants de production</p></header>
        <label className="model-choice">Arme examinée<select data-model-select value={id} onChange={event=>setId(event.target.value)}>
          {models.map(value=><option key={value} value={value}>{producedArsenalById(modularWeaponKit(value).modelId).label}</option>)}
        </select></label>
        {rig?<section data-native-rig className="rig"><HunterRigPreview key={id} appearance={appearance}
          armorId={save.loadout.armorId} weaponIds={['wristblades',entry.binding.id]} gearIds={[]}
          size="100%" framing="contain"/></section>:<Inspector visualId={id}/>}
        <script type="application/json" data-action-contracts>{JSON.stringify(contracts)}</script>
      </main>;
    }
    createRoot(document.getElementById('root')).render(<Workbench/>);
  `, loader: "tsx", resolveDir: root },
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' }, external: ["/game/*", "/assets/*"],
  outfile: "/tmp/yautja-melee-qa/fixture.js", logLevel: "silent",
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Yautja — mouvement des armes</title><link rel="stylesheet" href="/fixture.css">
  <style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}
  main{max-width:920px;margin:auto}header{border-bottom:1px solid #576749;margin-bottom:20px}
  header>p:first-child{color:#d1bd7c;letter-spacing:.18em;font-size:12px}h1{font-size:28px}h5{font-size:16px;margin:12px 0}
  a{color:#d2ddb4}button,select{font:inherit}button{cursor:pointer}button:disabled{opacity:.5}
  select{max-width:100%;display:block;padding:8px;background:#24372c;color:#edf6ee}input{min-height:32px}
  .model-choice{display:block;margin-bottom:18px}.rig{height:620px}output{display:block;font-variant-numeric:tabular-nums;color:#ffda74}
  @media(max-width:600px){body{padding:10px}h1{font-size:22px}.rig{height:440px}}</style>
  <div id="root"></div><script src="/fixture.js"></script></html>`;
const publicRoot = resolve(root, "public");
const gitTree = new Map(execFileSync("git", ["ls-tree", "-r", "HEAD", "--", "public"], {
  cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
}).trim().split("\n").filter(Boolean).map(line => {
  const [meta, path] = line.split("\t"); return [path, meta.split(" ")[2]];
}));
const cached = new Map(), served = new Map(), missing = [], errors = [], requestFailures = [], expectedFailures = new Set(), results = [];
const mime = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer((request, response) => {
  try {
    const pathname = new URL(request.url, "http://localhost").pathname;
    if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html" }); response.end(html); return; }
    if (pathname === "/fixture.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(js.contents); return; }
    if (pathname === "/fixture.css") { response.writeHead(200, { "Content-Type": "text/css" }); response.end(css?.contents ?? ""); return; }
    if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
    const relative = "public" + decodeURIComponent(pathname), file = resolve(root, relative);
    if (!file.startsWith(publicRoot + sep)) throw Error("Invalid asset path");
    let bytes = cached.get(relative);
    if (!bytes) {
      if (existsSync(file)) bytes = readFileSync(file);
      else if (gitTree.has(relative)) bytes = execFileSync("git", ["show", "HEAD:" + relative], { cwd: root, maxBuffer: 32 * 1024 * 1024 });
      else { missing.push(relative); response.writeHead(404); response.end(); return; }
      const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
      if (gitTree.has(relative) && blob !== gitTree.get(relative)) throw Error("Asset differs from repository HEAD: " + relative);
      cached.set(relative, bytes);
      served.set(relative, { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
    }
    response.writeHead(200, { "Content-Type": mime[extname(file)] ?? "application/octet-stream" }); response.end(bytes);
  } catch (error) { errors.push(String(error)); response.writeHead(500); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
let browser, failure;
const matrices = page => page.locator("[data-weapon-part]").evaluateAll(groups => groups.map(group => group.getAttribute("transform")));
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const inFrame = page => page.locator("[data-modular-weapon]").evaluate(svg => {
  const box = svg.viewBox.baseVal, misses = [];
  for (const group of svg.querySelectorAll("[data-weapon-part]")) {
    const matrix = group.transform.baseVal.consolidate().matrix;
    const image = group.querySelector("image"), width = image.width.baseVal.value, height = image.height.baseVal.value;
    for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height]]) {
      const p = new DOMPoint(x, y).matrixTransform(matrix);
      if (p.x < box.x - 1e-6 || p.y < box.y - 1e-6 || p.x > box.x + box.width + 1e-6 || p.y > box.y + box.height + 1e-6) misses.push(group.dataset.weaponPart);
    }
  }
  return misses;
});
async function loadKit(page, id) {
  await page.locator("[data-model-select]").selectOption(id);
  await page.locator(`[data-modular-weapon="${id}"]`).waitFor();
  await page.locator("[data-modular-weapon] image").evaluateAll(images => Promise.all(images.map(element => new Promise((resolve, reject) => {
    const image = new Image(); image.onload = () => resolve(); image.onerror = () => reject(Error(element.href.baseVal)); image.src = element.href.baseVal;
  }))));
  return JSON.parse(await page.locator("[data-action-contracts]").textContent());
}
async function scrub(page, ratio) {
  const slider = page.getByLabel("Progression du coup", { exact: true });
  const box = await slider.boundingBox(); assert.ok(box);
  await slider.click({ position: { x: 8 + Math.max(0, Math.min(1, ratio)) * (box.width - 16), y: box.height / 2 } });
  await settle(page);
  const actual = Number(await slider.inputValue());
  assert.ok(Math.abs(actual - ratio) < 0.035, `actual range click ${actual} remains near ${ratio}`);
  return actual;
}
function expectedPhase(contract, ratio) {
  const seconds = ratio * contract.durationSeconds;
  if (ratio >= 1) return "idle";
  if (seconds < contract.attack.startupSeconds) return "startup";
  if (seconds < contract.attack.startupSeconds + contract.attack.activeSeconds) return "active";
  return "recovery";
}
async function assertPhase(page, contract, ratio, requestedPhase) {
  const actual = await scrub(page, ratio);
  const phase = await page.locator("[data-melee-phase]").getAttribute("data-melee-phase");
  assert.equal(phase, expectedPhase(contract, actual), "scrubbed phase agrees with the real action timings");
  assert.equal(phase, requestedPhase, "the requested phase is reachable by the visible range control");
  assert.deepEqual(await inFrame(page), []);
  return await matrices(page);
}
async function holdStill(page, label) {
  await settle(page);
  const before = { matrices: await matrices(page), value: await page.getByLabel("Progression du coup", { exact: true }).inputValue() };
  await page.waitForTimeout(140);
  assert.deepEqual({ matrices: await matrices(page), value: await page.getByLabel("Progression du coup", { exact: true }).inputValue() }, before, label);
}

try {
  browser = await chromium.launch({ executablePath: process.env.YAUTJA_WEAPON_CHROMIUM ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1100 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.on("requestfailed", request => requestFailures.push({ path: new URL(request.url()).pathname, error: request.failure()?.errorText }));
  await page.goto(origin);
  for (const id of modelIds) {
    const contracts = await loadKit(page, id);
    assert.equal(await page.getByRole("button", { name: "Aperçu du coup", exact: true }).getAttribute("aria-pressed"), "false");
    const resting = await matrices(page);
    if (process.env.YAUTJA_MELEE_QA_DIAGNOSTIC === "1") console.log("DIAGNOSTIC before action mode");
    await page.getByRole("button", { name: "Aperçu du coup", exact: true }).click();
    if (process.env.YAUTJA_MELEE_QA_DIAGNOSTIC === "1") console.log("DIAGNOSTIC action mode activated", await page.locator("label").allTextContents());
    const stableBox = await page.locator("[data-modular-weapon]").getAttribute("viewBox");
    const actions = [];
    for (const kind of ["light", "heavy"]) {
      const actionSelect = page.getByLabel("Type de coup");
      if (process.env.YAUTJA_MELEE_QA_DIAGNOSTIC === "1") console.log("DIAGNOSTIC selecting", kind);
      if (await actionSelect.inputValue() !== kind) await actionSelect.selectOption(kind);
      const contract = contracts[kind], { startupSeconds: startup, activeSeconds: active, recoverySeconds: recovery } = contract.attack;
      assert.equal(await page.getByLabel("Progression du coup", { exact: true }).inputValue(), "0");
      const preparation = await assertPhase(page, contract, startup * 0.5 / contract.durationSeconds, "startup");
      const strike = await assertPhase(page, contract, (startup + active * 0.5) / contract.durationSeconds, "active");
      const returning = await assertPhase(page, contract, (startup + active + recovery * 0.5) / contract.durationSeconds, "recovery");
      assert.notDeepEqual(preparation, resting, "preparation articulates the native pieces");
      assert.notDeepEqual(strike, preparation, "active strike has its own pose");
      assert.notDeepEqual(returning, strike, "recovery returns through a different pose");
      assert.equal(await page.locator("[data-modular-weapon]").getAttribute("viewBox"), stableBox, "action scrubbing keeps the same camera");
      const slider = page.getByLabel("Progression du coup", { exact: true });
      await slider.focus(); await page.keyboard.press("Home");
      await page.getByRole("button", { name: "Lire le coup", exact: true }).click();
      await page.waitForFunction(() => Number(document.querySelector('[role="group"] input[type="range"]')?.value) > 0.04);
      await page.getByRole("button", { name: "Mettre en pause", exact: true }).click();
      await holdStill(page, "pausing preserves the exact time and part matrices");
      const paused = Number(await slider.inputValue());
      await page.getByRole("button", { name: "Lire le coup", exact: true }).click();
      await page.waitForFunction(before => Number(document.querySelector('[role="group"] input[type="range"]')?.value) > before + 0.01, paused);
      await page.waitForFunction(() => document.querySelector("[data-melee-phase]")?.dataset.meleePhase === "idle");
      assert.equal(await slider.inputValue(), "1");
      assert.equal(await page.getByRole("button", { name: "Lire le coup", exact: true }).getAttribute("aria-pressed"), "false");
      assert.deepEqual(await matrices(page), resting, "the completed action returns to the original native pose");
      assert.equal(await page.locator("[data-modular-weapon]").getAttribute("viewBox"), stableBox, "play/pause/completion never pumps the camera");
      actions.push({ kind, durationSeconds: contract.durationSeconds, startupSeconds: startup, activeSeconds: active, recoverySeconds: recovery,
        phasesScrubbed: ["startup", "active", "recovery"], pauseResume: true, returnsToRest: true, stableViewport: true });
    }
    // Completing a strike enables replay; replay starts at the beginning, not beyond the end.
    await page.getByRole("button", { name: "Lire le coup", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("[data-melee-phase]")?.dataset.meleePhase === "startup");
    await page.getByRole("button", { name: "Mettre en pause", exact: true }).click();
    // Headless Chromium keeps actual tabs visible. Exercise the real visibility handler
    // with an explicit browser-fixture signal, and report this limit instead of implying OS occlusion.
    await page.evaluate(() => { window.__qaHidden = false; Object.defineProperty(document, "hidden", { configurable: true, get: () => window.__qaHidden }); });
    await page.getByRole("button", { name: "Lire le coup", exact: true }).click();
    await page.evaluate(() => { window.__qaHidden = true; document.dispatchEvent(new Event("visibilitychange")); });
    await page.getByRole("button", { name: "Lire le coup", exact: true }).waitFor();
    await holdStill(page, "the visibility handler holds the current action");
    await page.evaluate(() => { window.__qaHidden = false; document.dispatchEvent(new Event("visibilitychange")); });
    await holdStill(page, "returning to visibility does not silently restart playback");
    await page.evaluate(() => { delete document.hidden; delete window.__qaHidden; });
    await page.getByRole("button", { name: "Lire le coup", exact: true }).click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => [...document.querySelectorAll("button")].find(button => button.textContent === "Lire le coup")?.disabled);
    await holdStill(page, "native reduced-motion preference stops automatic action playback");
    await assertPhase(page, contracts.heavy, (contracts.heavy.attack.startupSeconds + contracts.heavy.attack.activeSeconds * 0.5) / contracts.heavy.durationSeconds, "active");
    assert.ok(await page.getByRole("button", { name: "Lire le coup", exact: true }).isDisabled());
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await holdStill(page, "removing reduced-motion preference does not silently restart playback");
    // The historical mechanical chain viewer remains available independently.
    await page.getByRole("button", { name: "Animer la chaîne", exact: true }).click();
    assert.equal(await page.getByRole("group", { name: "Aperçu du coup", exact: true }).count(), 0);
    const mechanical = await matrices(page);
    await page.waitForFunction(before => JSON.stringify([...document.querySelectorAll("[data-weapon-part]")].map(group => group.getAttribute("transform"))) !== JSON.stringify(before), mechanical);
    await page.getByRole("button", { name: "Arrêter", exact: true }).click(); await settle(page);
    const mechanicalPaused = await matrices(page); await page.waitForTimeout(100);
    assert.deepEqual(await matrices(page), mechanicalPaused, "historical chain inspection still pauses");
    await page.getByLabel("Phase de la chaîne", { exact: true }).focus(); await page.keyboard.press("Home"); await page.keyboard.press("ArrowRight");
    assert.equal(await page.getByLabel("Phase de la chaîne", { exact: true }).inputValue(), "0.01");
    await page.getByRole("button", { name: "Vue d’origine", exact: true }).click();
    assert.deepEqual(await matrices(page), resting);
    results.push({ id, actions, replay: true, visibilityHandlerSimulated: true, reducedMotion: true, historicalInspection: true, reset: true });
    console.log(JSON.stringify({ id, status: "PASS", actions: actions.length }));
  }
  // Changing the selected native model resets local action state and selected pieces.
  const contracts = await loadKit(page, "wolf-chain-whip-avpr");
  await page.getByRole("button", { name: "Aperçu du coup", exact: true }).click();
  await page.getByLabel("Type de coup").selectOption("heavy");
  await page.getByLabel("Examiner une pièce").selectOption("chain-root");
  await page.getByRole("button", { name: "Lire le coup", exact: true }).click();
  await loadKit(page, "clan-leader-tentacle-neca");
  assert.equal(await page.getByRole("group", { name: "Aperçu du coup", exact: true }).count(), 0);
  assert.equal(await page.getByLabel("Examiner une pièce").inputValue(), "");
  assert.equal(await page.getByLabel("Phase de la chaîne", { exact: true }).inputValue(), "0");
  await loadKit(page, "warrior-flail-neca-r2");
  assert.equal(await page.getByRole("button", { name: "Aperçu du coup", exact: true }).count(), 0, "fixed kits do not acquire a fictional articulation");
  results.push({ id: "model-switch", status: "PASS", resetsAction: true, resetsSelection: true, fixedKitHasNoActionPreview: true });

  // Two intentionally compact visual records of the production inspector.
  await loadKit(page, "wolf-chain-whip-avpr");
  await page.getByRole("button", { name: "Aperçu du coup", exact: true }).click();
  await assertPhase(page, contracts.light, (contracts.light.attack.startupSeconds + contracts.light.attack.activeSeconds * 0.5) / contracts.light.durationSeconds, "active");
  await page.locator("main").screenshot({ path: resolve(out, "wolf-strike-desktop.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Type de coup").selectOption("heavy");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await assertPhase(page, contracts.heavy, (contracts.heavy.attack.startupSeconds + contracts.heavy.attack.activeSeconds + contracts.heavy.attack.recoverySeconds * 0.5) / contracts.heavy.durationSeconds, "recovery");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "390px viewport has no horizontal overflow");
  assert.deepEqual(await inFrame(page), [], "native weapon remains fully framed at 390px");
  await page.locator("main").screenshot({ path: resolve(out, "wolf-recovery-mobile.png") });
  results.push({ id: "mobile-390", status: "PASS", noHorizontalOverflow: true, completeNativeFrame: true, manualReducedMotion: true });

  // Real image-error events must switch the real hunter DOM to its complete master.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1100, height: 900 });
  for (const id of modelIds) {
    const kit = kits.find(item => item.id === id), missingPart = kit.parts.find(part => part.joint.type === "chain");
    const url = `${origin}/?view=rig&model=${id}`;
    await page.goto(url);
    await page.waitForFunction(model => document.querySelector(`[data-native-rig] [data-modular-model="${model}"]`) !== null, kit.modelId);
    await page.waitForFunction(() => [...document.querySelectorAll("[data-native-rig] img")].every(image => image.complete && image.naturalWidth > 0));
    assert.equal(await page.locator(`[data-native-rig] img[src^="/assets/modular-weapons/${id}/"]`).count(), kit.parts.length);
    expectedFailures.add(missingPart.src);
    await page.route(origin + missingPart.src, route => route.abort("failed"));
    await page.reload();
    await page.waitForFunction(src => [...document.querySelectorAll("[data-native-rig] img")].some(image => image.getAttribute("src") === src && image.complete && image.naturalWidth > 0), kit.masterSrc);
    assert.equal(await page.locator(`[data-native-rig] img[src="${kit.masterSrc}"]`).count(), 1);
    assert.equal(await page.locator(`[data-native-rig] img[src^="/assets/modular-weapons/${id}/"]`).count(), 0, "failed assembly has no surviving or doubled piece");
    assert.equal(await page.locator(`[data-native-rig] [data-modular-model="${kit.modelId}"]`).count(), 0);
    await page.unroute(origin + missingPart.src);
    results.push({ id: id + ":dom-onerror", status: "PASS", failedPart: missingPart.id, completeMasterCount: 1, remainingPartCount: 0 });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(missing, []);
  assert.deepEqual(requestFailures.filter(request => !expectedFailures.has(request.path)), [], "no unexpected failed resource");
  for (const path of expectedFailures) assert.ok(requestFailures.some(request => request.path === path), `${path}: actual failed image event observed`);
} catch (error) { failure = String(error); console.error(failure); }
finally {
  const report = {
    status: failure ? "FAIL" : "PASS", browser: browser?.version(), reactEnvironment: "production", failure,
    results, errors, missing, requestFailures, expectedFailurePaths: [...expectedFailures],
    servedAssets: Object.fromEntries(served), screenshots: ["wolf-strike-desktop.png", "wolf-recovery-mobile.png"],
    visibility: "Headless Chromium reports real background tabs as visible. The document.hidden value and visibilitychange signal are controlled in the browser fixture; the production event handler runs unchanged. This is not a native OS/tab occlusion certification.",
    scope: "Actual production inspector interactions, native PNG loading and DOM image-error fallback. No campaign, FPS, mobile performance or 1:1 artistic certification.",
  };
  writeFileSync(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ status: report.status, browser: report.browser, groups: results.length, failure }));
}
if (failure) process.exitCode = 1;
