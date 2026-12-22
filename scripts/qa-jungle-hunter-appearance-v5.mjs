/** Actual Lab UI and pixel proof for V5 weapon skins. No campaign or Next server is booted. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(process.env.JH87_QA_OUTPUT ?? resolve(tmpdir(), "jh87-appearance-v5-browser"));
const bundleDir = resolve(output, "browser-bundle");
const runId = new Date().toISOString().replaceAll(/[:.]/g, "-");
await mkdir(bundleDir, { recursive: true });
await build({
  stdin: { contents: 'import React from "react"; import { createRoot } from "react-dom/client"; import Lab from "./app/dev/jungle-hunter/lab.tsx"; createRoot(document.getElementById("root")).render(<Lab />);',
    loader: "tsx", resolveDir: root },
  bundle: true, outfile: resolve(bundleDir, "app.js"), format: "esm", platform: "browser",
  jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
});
await writeFile(resolve(bundleDir, "index.html"), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><title>Jungle Hunter · QA V5</title><style>body{margin:0}button,input{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');

const publicRoots = [resolve(root, "public"), ...(process.env.YAUTJA_QA_PUBLIC_FALLBACK ? [resolve(process.env.YAUTJA_QA_PUBLIC_FALLBACK)] : [])];
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const missingFiles = new Set(), servedAssets = new Set();
const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  for (const base of path.startsWith("/game/") ? publicRoots : [bundleDir]) {
    const file = resolve(base, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(base + sep)) continue;
    try {
      if (!(await stat(file)).isFile()) continue;
      const contents = await readFile(file);
      res.writeHead(200, { "Content-Type": mime[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
      res.end(contents); if (path.startsWith("/game/")) servedAssets.add(path); return;
    } catch { /* The fallback is a read-only local asset checkout. */ }
  }
  missingFiles.add(path); res.writeHead(404); res.end("Not found");
});
await new Promise(ready => server.listen(0, "127.0.0.1", ready));
const report = {
  version: "V5", runId, status: "running", browser: null,
  scope: "Actual production Lab, UI controls and native DOM rigs; two separate Chromium lifetimes. Three independent reference views only. No campaign, Next production build, gallery stress test or artistic certification.",
  instrumentation: "Read-only drawImage provenance trace forwards every real native draw unchanged; no renderer or compositor is stubbed. Screenshots are actual page crops with original layout.",
  bundleSha256: createHash("sha256").update(await readFile(resolve(bundleDir, "app.js"))).digest("hex"),
  checks: [], sessions: [], pixelChanges: {}, identities: {}, layers: {}, snapshots: {}, views: [],
  placementToleranceLogicalPixels: 0.001, maxPlacementDifferenceLogicalPixels: 0,
  errors: [], consoleErrors: [], requestFailures: [], crashes: [], screenshots: [],
  limitations: [
    "The two live facings are the existing modular rig, whose Jungle Hunter fidelity is not artistically approved.",
    "Independent reference PNGs remain flattened and untintable; matching snapshots establish shared selection only, not recolored art in those views.",
    "This browser sequence exercises the equipped native plasmacaster. Other weapons, Canvas gameplay, mounted carry and PIT have separate focused renderer tests.",
    "The native caster muzzle PNG contains a baked red detail that follows the whole-layer pigment. A separate authored optical/material mask is not established by this proof.",
    "No campaign persistence, reload of a saved campaign, gameplay stats, full-gallery memory stability or performance target is established here.",
  ],
};
const check = (name, assertion) => { assertion(); report.checks.push(name); console.log("PASS", name); };
const differences = async (before, after) => {
  const a = await sharp(before).ensureAlpha().raw().toBuffer(), b = await sharp(after).ensureAlpha().raw().toBuffer();
  assert.equal(a.length, b.length); let changed = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++;
  return changed;
};

async function session(name, run) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  report.browser = browser.version();
  const started = Date.now();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1450 }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(20000);
    page.on("pageerror", error => report.errors.push({ session: name, message: error.message }));
    page.on("console", message => { if (message.type() === "error") report.consoleErrors.push({ session: name, message: message.text() }); });
    page.on("crash", () => report.crashes.push(name));
    page.on("requestfailed", request => { if (request.failure()?.errorText !== "net::ERR_ABORTED") report.requestFailures.push({ session: name, url: request.url(), error: request.failure()?.errorText }); });
    await page.addInitScript(() => {
      const sources = new WeakMap();
      window.__jh87QaCanvasSources = sources;
      const drawImage = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
        const result = drawImage.call(this, source, ...args);
        const inherited = source instanceof HTMLImageElement
          ? [{ src: new URL(source.currentSrc || source.src, location.href).pathname, destination: args,
            sourceWidth: source.naturalWidth, sourceHeight: source.naturalHeight }]
          : sources.get(source) ?? [];
        const records = [...(sources.get(this.canvas) ?? []), ...inherited];
        sources.set(this.canvas, [...new Map(records.map(record => [JSON.stringify(record), record])).values()]);
        return result;
      };
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
    await page.locator("[data-weapon-skin-control]").waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll("img")].every(img => img.complete && img.naturalWidth > 0));
    await run(page);
    report.sessions.push({ name, durationMs: Date.now() - started, completed: true });
  } catch (error) {
    report.sessions.push({ name, durationMs: Date.now() - started, completed: false }); throw error;
  } finally { await browser.close(); }
}

const panel = page => page.locator("[data-jh87-shared-appearance]");
const snapshot = async page => JSON.parse(await panel(page).locator("[data-jh87-choice-snapshot]").textContent());
const screenshots = async page => {
  const rigs = page.locator("[data-jh87-live-facing]");
  return [await rigs.nth(0).screenshot({ animations: "disabled" }), await rigs.nth(1).screenshot({ animations: "disabled" })];
};
async function compareRigPixels(page, baseline, key) {
  const current = await screenshots(page);
  const changed = [];
  for (let i = 0; i < 2; i++) changed.push(await differences(baseline[i], current[i]));
  report.pixelChanges[key] = changed; return current;
}
async function captureControlsAndRigs(page, filename) {
  const clip = await page.evaluate(() => {
    const nodes = [document.querySelector("[data-weapon-skin-control]"), document.querySelector('[aria-label="Essai du rendu modulaire existant"]')];
    const rectangles = nodes.map(node => node.getBoundingClientRect());
    const x = Math.floor(Math.min(...rectangles.map(rect => rect.left)) + scrollX);
    const y = Math.floor(Math.min(...rectangles.map(rect => rect.top)) + scrollY);
    return { x, y, width: Math.ceil(Math.max(...rectangles.map(rect => rect.right)) + scrollX - x),
      height: Math.ceil(Math.max(...rectangles.map(rect => rect.bottom)) + scrollY - y) };
  });
  await page.screenshot({ path: resolve(output, filename), clip, animations: "disabled" });
  report.screenshots.push({ filename, ...clip });
}
async function selectSkin(page, value, painted = true) {
  await page.getByLabel("Arme à habiller", { exact: true }).selectOption("plasma-caster");
  await page.getByLabel("Skin de l’arme", { exact: true }).selectOption(value);
  await page.waitForFunction(({ value, painted }) => {
    if (document.querySelector('[aria-label="Skin de l’arme"]')?.value !== value) return false;
    const rigs = [...document.querySelectorAll("[data-jh87-live-facing]")];
    return rigs.length === 2 && rigs.every(rig => {
      const nodes = [...rig.querySelectorAll('[data-rig-slot^="caster-"]')];
      return nodes.length === 7 && nodes.every(node => node.tagName === (painted ? "CANVAS" : "IMG"));
    });
  }, { value, painted });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function color(page, label, value) {
  await page.getByLabel(label, { exact: true }).evaluate((input, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
  await page.waitForFunction(value => [...document.querySelectorAll("[data-jh87-zone-state]")].some(node => node.textContent === value), value);
  await page.waitForFunction(() => [...document.querySelectorAll("[data-jh87-live-facing]")].every(rig => rig.querySelectorAll('canvas[data-rig-slot^="caster-"]').length === 7));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function casterLayers(page) {
  return page.locator("[data-jh87-live-facing]").evaluateAll(figures => figures.map(figure => ({
    facing: figure.getAttribute("data-jh87-live-facing"),
    layers: [...figure.querySelectorAll('[data-rig-slot^="caster-"]')].map(node => {
      const wrapper = node.closest("[data-rig-placement]") ?? node;
      const style = getComputedStyle(wrapper);
      const round = values => values.map(value => Math.round(value * 1e6) / 1e6);
      const destination = wrapper === node ? [0, 0, 256, 384]
        : [parseFloat(node.style.left) * 2.56, parseFloat(node.style.top) * 3.84,
          parseFloat(node.style.width) * 2.56, parseFloat(node.style.height) * 3.84];
      const provenance = node instanceof HTMLImageElement
        ? [{ src: new URL(node.currentSrc || node.src, location.href).pathname, destination,
          sourceWidth: node.naturalWidth, sourceHeight: node.naturalHeight }]
        : window.__jh87QaCanvasSources.get(node) ?? [];
      return { slot: node.getAttribute("data-rig-slot"),
        sources: provenance.map(record => ({ ...record, destination: round(record.destination) })),
        transform: style.transform, transformOrigin: style.transformOrigin, zIndex: style.zIndex,
        opacity: getComputedStyle(node).opacity, clipPath: style.clipPath };
    }).sort((a, b) => a.slot.localeCompare(b.slot)),
  })));
}
function assertSameActorAndModel(initial, current) {
  assert.deepEqual(current.identity, initial.identity); assert.deepEqual(current.loadout, initial.loadout);
  const model = value => {
    const result = { ...value.appearance }; delete result.weaponSkinsV5; delete result.piecesV146; delete result.presetId; return result;
  };
  assert.deepEqual(model(current), model(initial));
}
function assertSameLayers(initial, current) {
  // CSS serializes percentage lengths to limited decimal precision. A native
  // 201px placement can therefore read back as 200.999936px; keep this measured
  // tolerance separate from the exact source, matrix, opacity and depth checks.
  const withoutDestinations = layers => layers.map(rig => ({ ...rig, layers: rig.layers.map(layer => ({
    ...layer, sources: layer.sources.map(source => ({ ...source, destination: null })),
  })) }));
  assert.deepEqual(withoutDestinations(current), withoutDestinations(initial));
  for (let rig = 0; rig < initial.length; rig++) for (let layer = 0; layer < initial[rig].layers.length; layer++) {
    const before = initial[rig].layers[layer].sources, after = current[rig].layers[layer].sources;
    for (let source = 0; source < before.length; source++) {
      assert.equal(after[source].destination.length, before[source].destination.length);
      before[source].destination.forEach((value, dimension) => {
        const difference = Math.abs(value - after[source].destination[dimension]);
        report.maxPlacementDifferenceLogicalPixels = Math.max(report.maxPlacementDifferenceLogicalPixels, difference);
        assert.ok(difference <= report.placementToleranceLogicalPixels, `Source placement changed by ${difference}px`);
      });
    }
  }
}

try {
  await session("caster-ui-and-pixels", async page => {
    const initial = await snapshot(page);
    report.identities.initial = initial.identity;
    report.snapshots.initial = initial;
    const options = await page.getByLabel("Skin de l’arme", { exact: true }).locator("option").evaluateAll(nodes => nodes.map(node => node.value));
    check("The real UI offers inherit, original and the three game-created skins", () => assert.deepEqual(options, ["inherit", "original", "field-patina", "tempered-steel", "clan-ochre"]));
    check("Baseline has no manual or weapon-skin tint", () => {
      assert.equal(initial.appearance.piecesV146?.caster, undefined);
      assert.equal(initial.appearance.weaponSkinsV5?.["plasma-caster"], undefined);
      assert.ok(!initial.appearance.chromaticsV113?.armorHex);
    });
    const baseline = await screenshots(page);
    report.layers.original = await casterLayers(page);
    const liveActors = await page.locator("[data-jh87-live-facing]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-appearance-actor-id")));
    check("Both live orientations share the same actor", () => assert.deepEqual(liveActors, [initial.identity.actorInstanceId, initial.identity.actorInstanceId]));
    await captureControlsAndRigs(page, "JH87_V5_caster_sans_habillage.png");

    await selectSkin(page, "clan-ochre");
    const skinned = await snapshot(page);
    report.snapshots.skinOnly = skinned;
    check("A skin alone reaches the shared snapshot without changing actor, loadout or model", () => {
      assertSameActorAndModel(initial, skinned);
      assert.equal(skinned.appearance.weaponSkinsV5["plasma-caster"], "clan-ochre");
      assert.equal(skinned.appearance.piecesV146?.caster, undefined);
      assert.notEqual(skinned.visualSignature, initial.visualSignature);
    });
    report.layers.skinOnly = await casterLayers(page);
    check("The seven real caster layer sources, placements, transforms and depths stay identical in both facings", () => {
      report.layers.skinOnly.forEach(rig => assert.equal(rig.layers.length, 7));
      assertSameLayers(report.layers.original, report.layers.skinOnly);
    });
    const skinPixels = await compareRigPixels(page, baseline, "skinOnlyVsOriginal");
    check("A skin with no manual pigment visibly changes both real rig orientations", () => report.pixelChanges.skinOnlyVsOriginal.forEach(count => assert.ok(count > 25, String(count))));
    await captureControlsAndRigs(page, "JH87_V5_caster_skin_seul.png");

    await selectSkin(page, "original", false);
    const original = await snapshot(page);
    report.snapshots.explicitOriginal = original;
    await compareRigPixels(page, baseline, "explicitOriginalVsBaseline");
    check("Without added skin stores explicit null and restores the original native pixels", () => {
      assert.equal(original.appearance.weaponSkinsV5["plasma-caster"], null);
      assert.deepEqual(report.pixelChanges.explicitOriginalVsBaseline, [0, 0]);
    });
    await selectSkin(page, "inherit", false);
    const inherited = await snapshot(page);
    check("The inherited snapshot no longer contains a plasma-caster skin override", () => assert.equal(inherited.appearance.weaponSkinsV5?.["plasma-caster"], undefined));

    await selectSkin(page, "clan-ochre");
    await page.getByLabel("Pièce à personnaliser", { exact: true }).selectOption("caster");
    await color(page, "Couleur principale de la pièce", "#486fa8");
    const primary = await snapshot(page);
    report.snapshots.manualPrimary = primary;
    await compareRigPixels(page, skinPixels, "manualPrimaryVsSkinOnly");
    check("A manual caster primary survives in the snapshot and visibly repaints both facings", () => {
      assert.equal(primary.appearance.piecesV146.caster.primary, "#486fa8");
      assert.equal(primary.appearance.weaponSkinsV5["plasma-caster"], "clan-ochre");
      report.pixelChanges.manualPrimaryVsSkinOnly.forEach(count => assert.ok(count > 25, String(count)));
    });
    await color(page, "Couleur secondaire de la pièce", "#192940");
    await color(page, "Couleur détails de la pièce", "#c5cfee");
    const manual = await screenshots(page);
    await selectSkin(page, "field-patina");
    await compareRigPixels(page, manual, "fullyManualAcrossTwoMatteSkins");
    report.snapshots.manualPriority = await snapshot(page);
    report.layers.manualPriority = await casterLayers(page);
    check("Three manual colors override both different matte skins, with exactly identical rendered pixels", () => {
      assert.deepEqual(report.pixelChanges.fullyManualAcrossTwoMatteSkins, [0, 0]);
      assertSameActorAndModel(initial, report.snapshots.manualPriority);
      assertSameLayers(report.layers.original, report.layers.manualPriority);
      assert.equal(report.snapshots.manualPriority.appearance.weaponSkinsV5["plasma-caster"], "field-patina");
    });
    await captureControlsAndRigs(page, "JH87_V5_couleurs_manuelles_prioritaires.png");
  });

  await session("three-reference-views", async page => {
    await selectSkin(page, "tempered-steel");
    const choices = await panel(page).locator("[data-jh87-choice-snapshot]").textContent();
    report.snapshots.viewSession = JSON.parse(choices);
    for (const view of ["F", "T", "FPS-PLAYER"]) {
      await panel(page).locator(`[data-jh87-view="${view}"]`).click();
      await page.waitForFunction(() => { const image = document.querySelector("[data-jh87-master-image]"); return image?.complete && image.naturalWidth > 0; });
      assert.equal(await panel(page).getAttribute("data-appearance-view"), view);
      assert.equal(await panel(page).locator("[data-jh87-choice-snapshot]").textContent(), choices);
      const master = await panel(page).locator("[data-jh87-master-image]").evaluate(image => ({
        src: new URL(image.src).pathname, width: image.naturalWidth, height: image.naturalHeight,
        expectedWidth: Number(image.getAttribute("width")), expectedHeight: Number(image.getAttribute("height")),
      }));
      assert.equal(master.width, master.expectedWidth); assert.equal(master.height, master.expectedHeight);
      report.views.push({ view, ...master, actor: await panel(page).getAttribute("data-appearance-actor-id"),
        profile: await panel(page).getAttribute("data-appearance-profile-id") });
    }
    check("Face, top and player-FPS reference views preserve exactly the same skin, actor, profile and choices", () => {
      assert.equal(report.views.length, 3);
      assert.equal(report.snapshots.viewSession.appearance.weaponSkinsV5["plasma-caster"], "tempered-steel");
      for (const view of report.views) {
        assert.equal(view.actor, report.snapshots.viewSession.identity.actorInstanceId);
        assert.equal(view.profile, report.snapshots.viewSession.identity.appearanceProfileId);
      }
    });
  });
  check("No browser runtime errors or renderer crashes", () => { assert.deepEqual(report.errors, []); assert.deepEqual(report.crashes, []); });
  check("No required assets or network requests failed", () => {
    assert.deepEqual([...missingFiles].filter(file => file !== "/favicon.ico"), []);
    assert.deepEqual(report.requestFailures, []);
  });
  report.status = "passed";
} catch (error) {
  report.status = "failed"; report.failure = String(error); process.exitCode = 1;
} finally {
  report.missingFiles = [...missingFiles]; report.servedAssets = [...servedAssets].sort();
  await writeFile(resolve(output, `browser-report-${runId}.json`), JSON.stringify(report, null, 2));
  await writeFile(resolve(output, "browser-results.json"), JSON.stringify(report, null, 2));
  await new Promise(done => server.close(done));
  console.log(JSON.stringify({ output, status: report.status, checks: report.checks.length,
    pixelChanges: report.pixelChanges, errors: report.errors, missingFiles: report.missingFiles, failure: report.failure }, null, 2));
}
