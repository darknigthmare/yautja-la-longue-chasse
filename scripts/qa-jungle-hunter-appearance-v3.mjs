/** Browser proof of the actual lab component. Does not boot the full campaign. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const version = process.env.JH87_QA_VERSION === "V4" ? "V4" : "V3";
const output = resolve(process.env.JH87_QA_OUTPUT ?? await mkdtemp(resolve(tmpdir(), "jh87-appearance-qa-")));
await mkdir(output, { recursive: true });
const bundleDir = resolve(output, "browser-bundle");
await mkdir(bundleDir, { recursive: true });
await build({
  stdin: { contents: 'import React from "react"; import { createRoot } from "react-dom/client"; import Lab from "./app/dev/jungle-hunter/lab.tsx"; createRoot(document.getElementById("root")).render(<Lab />);',
    loader: "tsx", resolveDir: root },
  bundle: true, outfile: resolve(bundleDir, "app.js"), format: "esm", platform: "browser",
  jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
});
await writeFile(resolve(bundleDir, "index.html"), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><title>Jungle Hunter · QA ${version}</title><style>body{margin:0}button,input{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>`);

const publicRoots = [resolve(root, "public"), ...(process.env.YAUTJA_QA_PUBLIC_FALLBACK ? [resolve(process.env.YAUTJA_QA_PUBLIC_FALLBACK)] : [])];
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const missingFiles = new Set();
const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const roots = path.startsWith("/game/") ? publicRoots : [bundleDir];
  for (const base of roots) {
    const file = resolve(base, "." + (path === "/" ? "/index.html" : path));
    if (!file.startsWith(base + sep)) continue;
    try { if (!(await stat(file)).isFile()) continue;
      res.writeHead(200, { "Content-Type": mime[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
      res.end(await readFile(file)); return;
    } catch { /* Try the optional read-only local asset checkout. */ }
  }
  missingFiles.add(path); res.writeHead(404); res.end("Not found");
});
await new Promise(ready => server.listen(0, "127.0.0.1", ready));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
const checks = [], errors = [];
const check = (name, assertion) => { assertion(); checks.push(name); };
const differences = async (before, after) => {
  const a = await sharp(before).ensureAlpha().raw().toBuffer(), b = await sharp(after).ensureAlpha().raw().toBuffer();
  assert.equal(a.length, b.length); let changed = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++;
  return changed;
};
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1180 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
  await page.locator("[data-jh87-master-image]").waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll("img")].every(img => img.complete));
  const panel = page.locator("[data-jh87-shared-appearance]");
  const snapshot = () => panel.locator("[data-jh87-choice-snapshot]").textContent();
  const actor = await panel.getAttribute("data-appearance-actor-id"), profile = await panel.getAttribute("data-appearance-profile-id");
  const initialSignature = await panel.getAttribute("data-appearance-signature");
  const rigs = page.locator("[data-jh87-live-facing]");
  const initialRigs = [await rigs.nth(0).screenshot(), await rigs.nth(1).screenshot()];
  const liveActors = await rigs.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-appearance-actor-id")));
  check("Two live renderers share the same actor", () => assert.deepEqual(liveActors, [actor, actor]));

  const color = async (label, value) => {
    await page.getByLabel(label, { exact: true }).evaluate((input, value) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, value);
  };
  await color("Couleur d’armure", "#376d88");
  await color("Couleur du biomasque", "#8c433b");
  await page.waitForFunction(() => document.querySelector('[data-jh87-color="Armure"]')?.textContent === "#376d88");
  await page.waitForTimeout(250);
  let colored = await snapshot(), coloredSignature = await panel.getAttribute("data-appearance-signature");
  check("Colors invalidate the visual signature without changing the actor", () => {
    assert.notEqual(coloredSignature, initialSignature); assert.equal(JSON.parse(colored).identity.actorInstanceId, actor);
    assert.equal(JSON.parse(colored).appearance.chromaticsV113.maskHex, "#8c433b");
  });
  const changedPixels = [];
  for (let i = 0; i < 2; i++) changedPixels.push(await differences(initialRigs[i], await rigs.nth(i).screenshot()));
  check("Both live orientations visibly recolor", () => changedPixels.forEach(count => assert.ok(count > 100, String(count))));

  const globalRigs = [await rigs.nth(0).screenshot(), await rigs.nth(1).screenshot()];
  await page.getByLabel("Pièce à personnaliser", { exact: true }).selectOption("chest");
  await color("Couleur principale de la pièce", "#7650b8");
  await page.waitForFunction(() => document.querySelector('[data-jh87-zone-state="primary"]')?.textContent === "#7650b8");
  await page.waitForTimeout(250);
  const perPieceChangedPixels = [];
  for (let i = 0; i < 2; i++) perPieceChangedPixels.push(await differences(globalRigs[i], await rigs.nth(i).screenshot()));
  check("An individual chest color visibly reaches both existing rig orientations", () => perPieceChangedPixels.forEach(count => assert.ok(count > 25, String(count))));
  const paletteSnapshot = () => panel.locator("[data-jh87-palette-snapshot]").textContent();
  const effective = async id => JSON.parse(await paletteSnapshot()).find(item => item.logicalPieceId === id);
  const chestOwn = await effective("chest");
  const afterChestOverride = JSON.parse(await snapshot());
  check("The resolved chest descriptor retains the exact per-piece primary", () => {
    assert.equal(chestOwn.palette.colors.primary, "#7650b8");
    assert.equal(afterChestOverride.appearance.chromaticsV113.armorHex, "#376d88");
  });
  if (process.env.JH87_QA_CAPTURE_ONLY === "1") {
    await page.locator('[aria-label="Essai du rendu modulaire existant"]').screenshot({ path: resolve(output, `JH87_${version}_personnalisation_rig.png`) });
    await panel.screenshot({ path: resolve(output, `JH87_${version}_vues_independantes.png`) });
    await panel.locator("details > summary").click();
    await panel.locator("details").screenshot({ path: resolve(output, `JH87_${version}_palettes_partagees.png`) });
    await writeFile(resolve(output, "capture-results.json"), JSON.stringify({
      version, scope: "short independent capture session of actual lab component; full gallery sequence not rerun here",
      browser: browser.version(), checks, liveRecolorChangedPixels: changedPixels,
      perPieceRecolorChangedPixels: perPieceChangedPixels, errors, missingFiles: [...missingFiles],
    }, null, 2));
    console.log(JSON.stringify({ output, scope: "capture-only", passed: checks.length, changedPixels, perPieceChangedPixels }, null, 2));
  } else {
  colored = await snapshot(); coloredSignature = await panel.getAttribute("data-appearance-signature");
  const paletteAcrossViews = await paletteSnapshot();

  const views = await panel.locator("[data-jh87-view]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-jh87-view")));
  let illustrated = 0, missing = 0;
  for (const view of views) {
    console.log("View", view);
    await panel.locator(`[data-jh87-view="${view}"]`).click();
    assert.equal(await panel.getAttribute("data-appearance-view"), view);
    assert.equal(await panel.getAttribute("data-appearance-actor-id"), actor);
    assert.equal(await panel.getAttribute("data-appearance-profile-id"), profile);
    assert.equal(await snapshot(), colored);
    assert.equal(await paletteSnapshot(), paletteAcrossViews);
    if (await panel.locator('[data-jh87-master-status="missing"]').count()) {
      missing++; assert.equal(await panel.locator("[data-jh87-master-image]").count(), 0);
    } else {
      illustrated++;
      await page.waitForFunction(() => { const image = document.querySelector("[data-jh87-master-image]"); return image?.complete && image.naturalWidth > 0; });
      const size = await panel.locator("[data-jh87-master-image]").evaluate(image => ({ width: image.naturalWidth, height: image.naturalHeight, expectedWidth: Number(image.getAttribute("width")), expectedHeight: Number(image.getAttribute("height")) }));
      assert.equal(size.width, size.expectedWidth); assert.equal(size.height, size.expectedHeight);
    }
  }
  check("All 17 cameras preserve exactly the same choices, identity and profile", () => assert.equal(views.length, 17));
  check("All 17 cameras resolve identical per-piece palettes from that profile", () => assert.equal(views.length, 17));
  check("12 illustrated views and 5 missing views are reported without substitutions", () => assert.deepEqual([illustrated, missing], [12, 5]));

  await page.getByLabel("Arme secondaire", { exact: true }).selectOption("combistick");
  const unequipped = JSON.parse(await snapshot());
  check("Equipment changes use the same common profile and invalidate its visual revision", () => {
    assert.ok(!unequipped.loadout.weaponIds.includes("plasma-caster"));
    assert.equal(unequipped.identity.actorInstanceId, actor); assert.notEqual(unequipped.visualSignature, coloredSignature);
  });
  await panel.locator('[data-jh87-view="FPS-PLAYER"]').click();
  const fpsLoadout = JSON.parse(await snapshot()).loadout;
  check("FPS reads the same changed loadout", () => {
    assert.deepEqual(fpsLoadout, unequipped.loadout);
    assert.deepEqual(fpsLoadout.weaponIds, ["wristblades", "combistick"]);
  });
  await panel.locator('[data-jh87-view="F"]').click();
  await page.getByRole("button", { name: "Inspecter à 100 %", exact: true }).click();
  const nativeWidth = await panel.locator("[data-jh87-master-image]").evaluate(image => ({ displayed: image.getBoundingClientRect().width, native: image.naturalWidth }));
  check("Native inspection displays the independent source at 100 percent", () => assert.equal(nativeWidth.displayed, nativeWidth.native));
  await page.getByRole("button", { name: "Adapter à la fenêtre", exact: true }).click();
  await page.getByLabel("Arme secondaire", { exact: true }).selectOption("plasma-caster");
  await page.getByLabel("Pièce à personnaliser", { exact: true }).selectOption("chest");
  await page.locator('[aria-label="Essai du rendu modulaire existant"]').screenshot({ path: resolve(output, `JH87_${version}_personnalisation_rig.png`) });
  await panel.screenshot({ path: resolve(output, `JH87_${version}_vues_independantes.png`) });
  await panel.locator("details > summary").click();
  await panel.locator("details").screenshot({ path: resolve(output, `JH87_${version}_palettes_partagees.png`) });
  await panel.locator("details > summary").click();
  await panel.locator('[data-jh87-view="CU-FACE"]').click();
  await page.waitForFunction(() => document.querySelector("[data-jh87-master-image]")?.naturalWidth === 1254);
  await panel.screenshot({ path: resolve(output, `JH87_${version}_visage_sans_masque.png`) });

  // The full-body skin compositor and all UHD master decodes are exercised
  // in separate page lifetimes on this constrained review host. Earlier
  // combined-session renderer crashes remain recorded in the QA report.
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(() => [...document.querySelectorAll("img")].every(img => img.complete));
  await color("Couleur d’armure", "#376d88");
  await color("Couleur principale de la pièce", "#7650b8");
  await color("Couleur d’armure", "#476d73");
  const chestAfterGlobal = await effective("chest");
  check("Changing the shared armor pigment preserves the chest override", () => assert.equal(chestAfterGlobal.palette.colors.primary, "#7650b8"));
  await page.getByLabel("Pièce à personnaliser", { exact: true }).selectOption("skin");
  await color("Couleur principale de la pièce", "#b57c42");
  const skin = await effective("skin"), head = await effective("head");
  check("Head and body resolve exactly the same skin colors", () => {
    assert.equal(skin.palette.colors.primary, "#b57c42");
    assert.deepEqual(head.palette, skin.palette);
  });
  await page.getByLabel("Pièce à personnaliser", { exact: true }).selectOption("chest");
  await page.getByRole("button", { name: "Reprendre les couleurs communes", exact: true }).click();
  const inheritedChest = await effective("chest"), inheritedAppearance = JSON.parse(await snapshot()).appearance;
  check("Removing a per-piece override restores inheritance without deleting the shared pigment", () => {
    assert.equal(inheritedAppearance.piecesV146.chest, undefined);
    assert.equal(inheritedAppearance.chromaticsV113.armorHex, "#476d73");
    assert.equal(inheritedChest.palette.chromatics.armorHex, "#476d73");
  });
  const inheritedInput = await page.getByLabel("Couleur principale de la pièce", { exact: true }).inputValue();
  check("The primary color input shows the inherited pigment after reset", () => assert.equal(inheritedInput, "#476d73"));

  await page.getByRole("button", { name: "Réinitialiser cet essai", exact: true }).click();
  const resetSignature = await panel.getAttribute("data-appearance-signature"), resetActor = await panel.getAttribute("data-appearance-actor-id");
  check("Reset retains the actor and restores the original content signature", () => {
    assert.equal(resetSignature, initialSignature); assert.equal(resetActor, actor);
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await panel.locator('[data-jh87-view="F"]').click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check("Mobile layout has no horizontal page overflow", () => assert.ok(overflow <= 1, String(overflow)));
  await page.screenshot({ path: resolve(output, `JH87_${version}_mobile.png`), fullPage: true });
  check("No browser runtime errors", () => assert.deepEqual(errors, []));
  check("All requested art files are present", () => assert.deepEqual([...missingFiles].filter(file => file !== "/favicon.ico"), []));
  await writeFile(resolve(output, "browser-results.json"), JSON.stringify({ version, scope: "actual production lab component mounted in isolated browser harness; gallery with chest override and full-body skin inheritance tested in separate page lifetimes; not a combined-session performance test; full campaign and Next production build not exercised", browser: browser.version(), checks, views, illustratedViews: illustrated, missingViews: missing, liveRecolorChangedPixels: changedPixels, perPieceRecolorChangedPixels: perPieceChangedPixels, errors, missingFiles: [...missingFiles] }, null, 2));
  console.log(JSON.stringify({ output, passed: checks.length, illustrated, missing, changedPixels }, null, 2));
  }
} catch (error) {
  await writeFile(resolve(output, "browser-failure.json"), JSON.stringify({ status: "failed", checksPassedBeforeFailure: checks, error: String(error), browserErrors: errors, missingFiles: [...missingFiles] }, null, 2));
  throw error;
} finally {
  await browser.close(); await new Promise(done => server.close(done));
}
