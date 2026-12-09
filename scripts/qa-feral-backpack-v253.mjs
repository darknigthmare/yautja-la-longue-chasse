/** Real Forge selection/removal and production DOM/traversal render with retained image bytes. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname, sep, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.FERAL_BACKPACK_REPORT_DIR || "production/freeroam-continuation-v253/feral-backpack");
await mkdir(out, { recursive: true });
const startedAt = new Date().toISOString(), stamp = startedAt.replace(/[:.]/g, "-");
const attempt = resolve(out, "attempts", stamp); await mkdir(attempt, { recursive: true });
const spec = JSON.parse(await readFile(resolve(root, "app/game/data/feralBackpackV253.json"), "utf8"));
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/feral-backpack-v253.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent",
  metafile: true, outfile: "/tmp/yautja-feral-v253-qa/fixture.js", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(js);
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourcePaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "app/game/HuntCanvas.tsx", "app/game/MountedHunterPreview.tsx", "scripts/qa-feral-backpack-v253.mjs"])].sort();
const sourceHashes = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha(await readFile(resolve(root, path)))])));
const errors = [], missing = [], requests = [], results = [], pixels = [], bodyIdentity = [], captures = [], gitAssets = new Set();
let stage = "launch";
const mark = next => { stage = next; console.log(JSON.stringify({ stage })); };
const exec = promisify(execFile), sourceCache = new Map(), gitWaiters = [];
let activeGitReads = 0;
async function gitBytes(path) {
  if (activeGitReads >= 2) await new Promise(done => gitWaiters.push(done)); else activeGitReads++;
  try {
    const { stdout } = await exec("git", ["show", `HEAD:${path}`], { cwd: root, encoding: "buffer", maxBuffer: 16 * 1024 * 1024 });
    gitAssets.add(path); return stdout;
  } finally { const next = gitWaiters.shift(); if (next) next(); else activeGitReads--; }
}
async function sourceBytes(file) {
  let pending = sourceCache.get(file);
  if (!pending) {
    pending = readFile(file).catch(() => gitBytes(relative(root, file).split(sep).join("/")));
    sourceCache.set(file, pending);
    if (sourceCache.size > 80) sourceCache.delete(sourceCache.keys().next().value);
  }
  return pending;
}
let browser, server, page, failure;
try {
  const assetBytes = await sourceBytes(resolve(root, "public", "." + spec.source.src));
  assert.equal(sha(assetBytes), spec.source.sha256, "the rendered original image matches the pinned source bytes");
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  server = createServer(async (request, response) => {
    const path = new URL(request.url || "/", "http://localhost").pathname;
    const entry = { path, status: null }; requests.push(entry);
    const send = (status, type, body = "") => { entry.status = status; response.writeHead(status, { "Content-Type": type }); response.end(body); };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Feral V253 QA</title><link rel="stylesheet" href="/qa.css"><style>body{margin:24px;background:#14221c;color:#e8e9dc;font:15px Arial}button,select,input{font:inherit}button,select{margin:4px;padding:8px}main{display:flex;gap:12px}figure{margin:0;padding:16px;background:#25372d}figcaption{max-width:256px;height:40px}canvas,[data-live-rig]{display:block;width:256px;height:384px}output[hidden],canvas[hidden]{display:none}[data-real-forge]{margin-top:24px;max-width:1050px}button{cursor:pointer}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", js.contents);
    if (path === "/qa.css") return send(200, "text/css", css?.contents ?? "");
    if (path === "/favicon.ico") return send(204, "text/plain");
    const file = resolve(root, "public", "." + decodeURIComponent(path));
    if (!file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain");
    try { return send(200, ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" })[extname(file)] ?? "application/octet-stream", await sourceBytes(file)); }
    catch { missing.push(path); return send(404, "text/plain"); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(15000);
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const ready = async () => {
    await page.waitForFunction(() => JSON.parse(document.querySelector("[data-state]").textContent).ready, undefined, { timeout: 60000 });
    await page.locator("[data-live-rig] img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const packCount = () => page.locator("[data-live-rig] [data-feral-backpack-v253]").count();
  const modularPackCount = () => page.locator('[data-live-rig] [data-rig-slot="user-variant-backpack"]').count();
  const goldenCount = () => page.locator('[data-live-rig] [data-scabbard-layer-v252="sheath"]').count();
  const forge = page.locator("[data-real-forge]");
  const catalogue = async () => {
    if (!(await state()).editor) await page.locator("[data-editor]").click();
    await forge.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
    await forge.getByLabel(/^État graphique/).selectOption("accessory-v253");
    return forge.locator(`[data-official-reference-v251="${spec.referenceId}"]`);
  };
  const commit = async () => { await forge.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click(); await ready(); };
  const capture = async (label, locator = page.locator("[data-proof]")) => {
    const file = resolve(attempt, label + ".png"); await locator.screenshot({ path: file });
    captures.push({ label, path: relative(root, file), sha256: sha(await readFile(file)) });
  };
  mark("real-forge-selection-cancel-confirm-reload");
  await page.goto(base + "?reset=1", { waitUntil: "domcontentloaded" }); await ready();
  mark("real-forge-ready-and-opening-catalogue");
  const original = await state();
  let card = await catalogue();
  const art = card.locator("[data-official-accessory-image-v253]");
  await art.scrollIntoViewIfNeeded();
  assert.deepEqual(await art.evaluate(async image => { await image.decode(); return [image.getAttribute("src"), image.naturalWidth, image.naturalHeight]; }),
    [spec.source.src, spec.source.width, spec.source.height]);
  await card.getByRole("button", { name: "Porter le backpack Feral", exact: true }).click(); await ready();
  assert.equal((await state()).preview.officialSelectionsV181.dos, spec.referenceId);
  assert.deepEqual((await state()).appearance, original.appearance, "a Forge draft does not mutate the durable campaign");
  assert.equal(await packCount(), 1);
  await forge.getByRole("button", { name: "Annuler", exact: true }).click(); await ready();
  assert.deepEqual((await state()).preview, original.appearance); assert.equal(await packCount(), 0);
  await card.getByRole("button", { name: "Porter le backpack Feral", exact: true }).click(); await commit();
  await capture("forge-worn-source", card);
  await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181.dos, spec.referenceId);
  assert.deepEqual((await state()).inventory, original.inventory); assert.deepEqual((await state()).loadout, original.loadout);
  await page.locator("[data-editor]").click(); await ready();
  results.push("real Forge catalogue filter, exact source preview and onApply support draft, cancel, confirm and campaign reload without inventory/loadout changes");

  mark("golden-coexistence-and-real-forge-removal");
  await page.locator("[data-equip-golden]").click(); await ready();
  assert.deepEqual((await state()).inventory, original.inventory);
  assert.equal(await packCount(), 1); assert.equal(await goldenCount(), 1);
  const equipped = await state();
  await page.locator("select[data-body]").selectOption("observations-hornhead"); await ready();
  assert.equal((await state()).appearance.userVariant.variantId, "observations-hornhead");
  const previousParts = (await state()).appearance.userVariant;
  assert.equal(await modularPackCount(), 0);
  card = await catalogue();
  await card.getByRole("button", { name: "Retirer le backpack Feral", exact: true }).click(); await ready();
  assert.equal(await packCount(), 0); assert.equal(await modularPackCount(), 1);
  assert.equal((await state()).appearance.officialSelectionsV181.dos, spec.referenceId);
  await forge.getByRole("button", { name: "Annuler", exact: true }).click(); await ready();
  assert.equal(await packCount(), 1); assert.equal(await modularPackCount(), 0);
  await card.getByRole("button", { name: "Retirer le backpack Feral", exact: true }).click(); await commit();
  await page.reload(); await ready();
  assert.equal(await packCount(), 0); assert.equal(await modularPackCount(), 1); assert.equal(await goldenCount(), 1);
  assert.deepEqual((await state()).appearance.userVariant, previousParts);
  assert.deepEqual((await state()).inventory, equipped.inventory); assert.deepEqual((await state()).loadout, equipped.loadout);
  card = await catalogue();
  await card.getByRole("button", { name: "Porter le backpack Feral", exact: true }).click(); await commit();
  await page.locator("[data-editor]").click(); await ready();
  results.push("Feral and normally equipped Golden coexist; real Forge removal/cancel/confirm restores the previous Hornhead backpack without destroying its saved parts or Golden selection");

  for (const body of ["native", "observations-spiked-tail", "observations-hornhead"]) {
    await page.locator("select[data-body]").selectOption(body);
    for (const pose of ["idle", "run", "climb", "extract"]) {
      await page.locator("select[data-pose]").selectOption(pose);
      for (const facing of [1, -1]) {
        mark(`pixel-occlusion/${body}/${pose}/${facing}`);
        if ((await state()).facing !== facing) await page.locator("[data-turn]").click();
        await ready(); const current = await state();
        assert.equal(await packCount(), 1); assert.equal(await modularPackCount(), 0); assert.equal(await goldenCount(), 1);
        assert.equal(current.assembly.visual.id, spec.source.assetId);
        assert.equal(current.assembly.visual.sha256, spec.source.sha256);
        const domMatrix = JSON.parse(await page.locator("[data-live-rig] [data-feral-backpack-v253]")
          .getAttribute("data-feral-backpack-matrix-v253"));
        assert.deepEqual(domMatrix, current.assembly.matrix);
        const socket = spec.source.registrationPoint;
        const attachmentGap = Math.hypot(domMatrix.a * socket.x + domMatrix.c * socket.y + domMatrix.e - current.assembly.attachment.x,
          domMatrix.b * socket.x + domMatrix.d * socket.y + domMatrix.f - current.assembly.attachment.y);
        assert.ok(attachmentGap < 1e-8, "the rendered DOM matrix seats the retained drawing reference on the solved torso attachment");
        const proof = await page.evaluate(() => window.feralBackpackQA.pixelEvidence());
        assert.ok(proof.occluded > 20, `${body}/${pose}/${facing}: real torso/equipment overlap`);
        assert.ok(proof.retainedPixels > 200, `${body}/${pose}/${facing}: the actual retained source is drawn`);
        assert.ok(proof.largestCompositePremultipliedDifference <= 4, JSON.stringify({ body, pose, facing, ...proof }));
        assert.ok(proof.largestOccludedDifference <= 4, JSON.stringify({ body, pose, facing, ...proof }));
        assert.ok(proof.largestExposedDifference <= 3, JSON.stringify({ body, pose, facing, ...proof }));
        pixels.push({ body, pose, facing, alpha: 1, attachmentGap, fullyOccludedByFrontalBody: proof.exposed === 0, ...proof });
        if (pose === "idle") await capture(`${body}-${facing === 1 ? "right" : "left"}`);
      }
    }
  }
  assert.ok(pixels.some(proof => proof.exposed > 20), "at least one inspected view exposes the actual backpack beyond anatomy");
  results.push("24 actual DOM/Canvas cases retain one source and torso registration, both directions, body occlusion and independent Golden equipment on three bodies/four poses");

  mark("owner-cloak-opacity-and-explicit-modular-replacement");
  await page.locator("select[data-body]").selectOption("native");
  await page.locator("select[data-pose]").selectOption("run");
  await page.locator("select[data-alpha]").selectOption("0.27"); await ready();
  const cloaked = await page.evaluate(() => window.feralBackpackQA.pixelEvidence());
  assert.ok(cloaked.exposed > 20); assert.ok(cloaked.maximumDorsalAlpha <= 69);
  assert.ok(cloaked.largestOwnerAlphaDifference <= 2); assert.ok(cloaked.largestExposedDifference <= 4, JSON.stringify(cloaked));
  assert.equal(await page.locator("[data-live-rig]").evaluate(element => getComputedStyle(element).opacity), "0.27");
  assert.equal(await page.locator("[data-live-rig] [data-feral-backpack-v253]").evaluate(element => getComputedStyle(element).opacity), "1");
  pixels.push({ body: "native", pose: "run", facing: -1, alpha: .27, ...cloaked });
  await capture("native-run-owner-alpha-027");
  await page.locator("select[data-alpha]").selectOption("1");
  await page.locator("select[data-body]").selectOption("observations-hornhead"); await ready();
  await page.locator("[data-restore-backpack]").click(); await ready();
  assert.equal(await packCount(), 0); assert.equal(await modularPackCount(), 1); assert.equal(await goldenCount(), 1);
  await page.reload(); await ready();
  assert.equal(await packCount(), 0); assert.equal(await modularPackCount(), 1);
  assert.deepEqual((await state()).inventory, equipped.inventory); assert.deepEqual((await state()).loadout, equipped.loadout);
  results.push("owner alpha 0.27 applies to the actual backpack pixels; an explicit valid modular backpack choice supersedes Feral, persists and retains Golden/inventory/loadout");

  mark("real-forge-assassin-modular-body-reconciliation");
  await forge.getByRole("tab", { name: "Corps et tête", exact: true }).click();
  await forge.locator("[data-anatomy-profile]").selectOption("assassin-upgrade-screen");
  await forge.locator("[data-anatomy-build]").selectOption("balanced"); await ready();
  const assassin = await state();
  assert.equal(assassin.preview.morphologyProfileIdV185, "assassin-upgrade-screen");
  assert.equal(assassin.worldMorphology.heightScale, 1.46);
  await forge.getByRole("tab", { name: "Variantes modulaires", exact: true }).click();
  await forge.locator("[data-user-variant-select]").selectOption("observations-spiked-tail"); await ready();
  const modular = await state();
  assert.equal(modular.preview.userVariant.variantId, "observations-spiked-tail");
  assert.equal(modular.preview.morphologyProfileIdV185, undefined);
  assert.equal(modular.preview.bodyMorphId, "super"); assert.equal(modular.worldMorphology.heightScale, 1.18);
  assert.deepEqual(modular.preview.piecesV146, assassin.preview.piecesV146);
  assert.deepEqual(modular.inventory, equipped.inventory); assert.deepEqual(modular.loadout, equipped.loadout);
  assert.equal(await page.locator("[data-live-rig] [data-hunter-rig]").getAttribute("data-user-variant"), "observations-spiked-tail");
  await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.userVariant.variantId, "observations-spiked-tail");
  assert.equal((await state()).appearance.morphologyProfileIdV185, undefined);
  assert.equal((await state()).worldMorphology.heightScale, 1.18);
  bodyIdentity.push({ path: "Assassin to Spiked Tail through real Forge", before: assassin.worldMorphology,
    after: (await state()).worldMorphology, selected: (await state()).appearance.userVariant.variantId });
  await capture("forge-assassin-to-spiked-tail");
  results.push("real Forge Assassin profile to modular Spiked Tail clears the stale profile and world scale 1.46 to 1.18; equipment/colours and selected body survive confirm/reload");

  mark("real-forge-modular-to-phg-native-reference");
  await forge.getByRole("tab", { name: "Corpulences PHG", exact: true }).click();
  await forge.locator("[data-phg-body-reference]").selectOption(""); await ready();
  assert.equal((await state()).preview.userVariant.variantId, "observations-spiked-tail",
    "the real empty PHG option preserves the modular body");
  await forge.locator("[data-phg-body-reference]").selectOption("viking"); await ready();
  const phg = await state();
  assert.equal(phg.preview.userVariant, undefined); assert.equal(phg.preview.phgBodyReferenceIdV177, "viking");
  assert.equal(phg.preview.bodyMorphId, "super");
  assert.equal(await page.locator("[data-live-rig] [data-hunter-rig]").getAttribute("data-user-variant"), null);
  assert.equal(await page.locator("[data-live-rig] [data-hunter-rig]").getAttribute("data-body-morph"), "super");
  assert.deepEqual(phg.preview.piecesV146, assassin.preview.piecesV146);
  await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.userVariant, undefined);
  assert.equal((await state()).appearance.phgBodyReferenceIdV177, "viking");
  assert.deepEqual((await state()).inventory, equipped.inventory); assert.deepEqual((await state()).loadout, equipped.loadout);
  bodyIdentity.push({ path: "Spiked Tail to PHG Viking through real Forge", reference: "viking",
    worldMorphology: (await state()).worldMorphology, userVariant: (await state()).appearance.userVariant ?? null });
  await capture("forge-phg-viking-native-proxy");
  results.push("real empty PHG choice preserves the modular body; selecting Viking clears it, displays the existing native Super proxy and retains the PHG reference/equipment/colours after confirm/reload");
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  const finalHashes = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha(await readFile(resolve(root, path)))])));
  assert.deepEqual(finalHashes, sourceHashes, "production and fixture sources must remain unchanged during the captured run");
} catch (error) {
  failure = String(error);
  if (page && !page.isClosed()) {
    try { await writeFile(resolve(attempt, "failure-state.json"), JSON.stringify({
      state: await page.locator("[data-state]").textContent({ timeout: 2000 }),
      labels: await page.locator("[data-real-forge] label").allTextContents(),
      canvasReadiness: await page.evaluate(() => window.feralBackpackQA?.diagnostics()),
    }, null, 2) + "\n"); } catch { /* The original failure and request ledger remain authoritative. */ }
    try { await page.screenshot({ path: resolve(attempt, "failure-viewport.png"), timeout: 5000 }); } catch { /* A crashed page may not capture. */ }
  }
  throw error;
}
finally {
  await browser?.close();
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  const report = { status: failure ? "FAIL" : "PASS", startedAt, finishedAt: new Date().toISOString(), results, pixels, bodyIdentity, captures,
    failure, errors, missing, requests, lastStage: stage, sourceAssetSha256: spec.source.sha256, sourceHashes,
    gitSourceAssets: [...gitAssets].sort(),
    scope: "Actual Forge/Archive callbacks and campaign persistence; production DOM rig and traversal Canvas, three bodies/four poses/two directions. Alpha proof covers owner-controlled presentation at 0.27, not a full-game cloak ability simulation. Retained rear-view source and working registration; no 1:1, hidden mount, alternate-view or full-game certification." };
  const text = JSON.stringify(report, null, 2) + "\n";
  await writeFile(resolve(attempt, "browser-report.json"), text);
  if (!failure) await writeFile(resolve(out, "browser-report.json"), text);
  console.log(JSON.stringify({ status: report.status, scenarios: results.length, pixelCases: pixels.length, failure,
    report: relative(root, resolve(attempt, "browser-report.json")) }));
}
