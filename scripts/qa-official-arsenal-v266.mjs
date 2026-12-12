/** Real Forge choices, draft confirmation, persisted appearance and decoded DOM kits. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, process.env.OFFICIAL_ARSENAL_QA_OUTPUT ?? "outputs/qa-bible-continuation-20261211/sprites-v266-browser");
const sourceCommit = (await promisify(execFile)("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" })).stdout.trim();
if (process.env.CLAN_LEADER_QA_SOURCE_COMMIT) assert.equal(sourceCommit, process.env.CLAN_LEADER_QA_SOURCE_COMMIT);
const startedAt = new Date().toISOString(), attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-"));
await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, assets = new Map(), missing = [], errors = [], httpFailures = [], results = [], captures = [];
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/official-arsenal-v266.fixture.tsx"],
  bundle: true, write: false, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/official-arsenal-v266/fixture.js", logLevel: "silent",
  plugins: [{ name: "fingerprint-production-sources", setup(builder) {
    builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
      if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
      const bytes = readFileSync(args.path); sourceHashes[relative(root, args.path)] = sha(bytes);
      const extension = extname(args.path).slice(1);
      return { contents: bytes.toString(), loader: extension === "css" ? (args.path.endsWith(".module.css") ? "local-css" : "css") : extension };
    });
  } }, { name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents ?? "";
const exec = promisify(execFile), cache = new Map(), waiters = [];
let reads = 0;
async function sourceBytes(path) {
  let pending = cache.get(path);
  if (!pending) {
    pending = readFile(resolve(root, "public", "." + path)).catch(async () => {
      if (reads >= 2) await new Promise(done => waiters.push(done)); else reads++;
      try { return (await exec("git", ["show", `HEAD:public${path}`], { cwd: root, encoding: "buffer", maxBuffer: 32 * 1024 * 1024, timeout: 90000 })).stdout; }
      finally { const next = waiters.shift(); if (next) next(); else reads--; }
    }); cache.set(path, pending);
  }
  return pending;
}

const MODEL = "clan-leader-tentacle-neca";
const left = "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche";
const right = "v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit";
const sourceSpec = JSON.parse(await readFile(resolve(root, "app/game/data/officialArsenalReferenceLinksV265.json"), "utf8")).links.find(spec => spec.referenceId === left);
const kit = JSON.parse(await readFile(resolve(root, "app/game/data/modularWeaponKits.json"), "utf8")).kits.find(kit => kit.visualId === MODEL);
assert.equal(kit.parts.length, 7);
const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
let browser, context, server, page, failure, scenario = "", failureEvidence, releaseDelayed;
const capture = async name => {
  const bytes = await page.screenshot({ type: "jpeg", quality: 80, fullPage: false });
  const path = resolve(attempt, name + ".jpg"); await writeFile(path, bytes);
  captures.push({ name, path: relative(root, path), sha256: sha(bytes) });
};
const observe = () => page.locator("[data-rig-inspection]").evaluate(node => ({
  torsoDepth: (() => {
    let torso = node.querySelector('[data-rig-placement="user-variant-torso"], [data-rig-placement="body-torso"]')
      ?? node.querySelector('[data-rig-slot="user-variant-torso"], [data-rig-slot="body-torso"]');
    while (torso && torso !== node) {
      const depth = getComputedStyle(torso).zIndex;
      if (depth !== "auto" && Number.isFinite(Number(depth))) return Number(depth);
      torso = torso.parentElement;
    }
    return null;
  })(),
  masters: [...node.querySelectorAll('[data-rig-placement="produced-weapon-whip"] img')].map(image => ({
    src: image.getAttribute("src"), complete: image.complete, width: image.naturalWidth, height: image.naturalHeight })),
  kits: [...node.querySelectorAll('[data-modular-model="clan-leader-tentacle-neca"]')].map(group => ({
    modelId: group.getAttribute("data-modular-model"), source: group.getAttribute("data-modular-visual"),
    depth: getComputedStyle(group).zIndex,
    parts: [...group.querySelectorAll("img")].map(image => ({ src: image.getAttribute("src"),
      complete: image.complete, width: image.naturalWidth, height: image.naturalHeight,
      transform: getComputedStyle(image.parentElement).transform })),
  })),
}));
try {
  server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    const send = (status, type, bytes) => { if (!response.destroyed) {
      response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes);
    } };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Clan Leader V266</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}#root{max-width:1320px;margin:auto;padding:16px}h1{font-size:23px;margin:6px 0}nav{display:flex;gap:20px;margin:12px}main{display:grid;grid-template-columns:470px 1fr;gap:18px}.portrait{width:460px;height:520px;background:#15231d;border:1px solid #35443b;border-radius:8px}canvas{width:460px;height:460px;background:#15231d}button{cursor:pointer}section[data-real-forge]{min-width:0}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript; charset=utf-8", js);
    if (path === "/qa.css") return send(200, "text/css; charset=utf-8", css);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    const file = resolve(root, "public", "." + path);
    if (!/^\/(game|assets)\//.test(path) || path.includes("\\") || !file.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain", "Invalid source");
    try { const bytes = await sourceBytes(path); assets.set(path, { bytes: bytes.length, sha256: sha(bytes) }); send(200, types[extname(path)] ?? "application/octet-stream", bytes); }
    catch { missing.push({ scenario, path }); send(404, "text/plain", "Missing native source"); }
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? chromium.executablePath(), headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--disable-gpu"] });
  const openContext = async () => {
    context = await browser.newContext({ viewport: { width: 1380, height: 1080 }, deviceScaleFactor: 1 });
    page = await context.newPage(); page.setDefaultTimeout(60000);
    page.on("pageerror", error => errors.push(String(error)));
    page.on("response", response => { if (response.status() >= 400) httpFailures.push({
      scenario, path: new URL(response.url()).pathname, status: response.status() }); });
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  };
  await openContext();
  const saved = async () => JSON.parse(await page.locator("[data-saved]").textContent());
  const preview = async () => JSON.parse(await page.locator("[data-preview]").textContent());
  const openCard = async referenceId => {
    await page.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
    const archive = page.locator("[data-hunter-official-parts-v181]");
    await archive.locator("label").filter({ hasText: "Partie du Yautja" }).locator("select").selectOption(referenceId === right ? "bras-droit" : "bras-gauche");
    await archive.getByRole("searchbox").fill("Clan Leader");
    const card = archive.locator('[data-official-reference-v251="' + referenceId + '"]');
    await card.scrollIntoViewIfNeeded(); return card;
  };
  const readyKit = async () => {
    await page.waitForFunction(() => {
      const group = document.querySelector('[data-rig-inspection] [data-modular-model="clan-leader-tentacle-neca"]');
      const images = group ? [...group.querySelectorAll("img")] : [];
      return images.length === 7 && images.every(image => image.complete && image.naturalWidth > 0);
    });
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll("[data-rig-inspection] img")];
      return images.length > 0 && images.every(image => image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
    });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const evidence = await observe();
    assert.equal(evidence.kits.length, 1); assert.equal(evidence.masters.length, 0);
    assert.equal(evidence.kits[0].parts.length, 7);
    assert.deepEqual(evidence.kits[0].parts.map(part => part.src).sort(), kit.parts.map(part => part.src).sort());
    return evidence;
  };
  for (const body of ["classic", "bone-crown-user-reference"]) {
    await page.goto(origin + "/?body=" + body, { waitUntil: "domcontentloaded" });
    const initial = await saved();
    for (const [index, referenceId] of [left, right, left, right].entries()) {
      scenario = body + "-confirm-" + index;
      const before = await saved(), card = await openCard(referenceId);
      await card.locator('[data-official-arsenal-model-v251="' + MODEL + '"] button').click();
      // HunterPieceForgeV146 publishes the preview from an effect after the click.
      await page.waitForFunction(({ model, rightSide }) => {
        const output = document.querySelector("[data-preview]");
        if (!output?.textContent) return false;
        const draft = JSON.parse(output.textContent);
        return draft.producedArsenalSelections?.whip === model
          && draft.clanLeaderTentacleMountV264 === (rightSide ? "right" : undefined);
      }, { model: MODEL, rightSide: referenceId === right });
      assert.deepEqual(await saved(), before, "catalogue action remains a draft");
      const selected = (await preview());
      assert.equal(selected.producedArsenalSelections.whip, MODEL);
      assert.equal(selected.clanLeaderTentacleMountV264, referenceId === right ? "right" : undefined);
      await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
      await page.waitForFunction(() => Number(document.querySelector("main[data-commits]").getAttribute("data-commits")) > 0);
      const accepted = await saved();
      assert.equal(accepted.appearance.clanLeaderTentacleMountV264, referenceId === right ? "right" : undefined);
      assert.equal(accepted.appearance.officialSelectionsV181[referenceId === right ? "bras-gauche" : "bras-droit"],
        undefined, "only the opposite mount of the same item is removed");
      assert.deepEqual(accepted.inventory, initial.inventory); assert.deepEqual(accepted.loadout, initial.loadout);
      await page.reload({ waitUntil: "domcontentloaded" });
      assert.deepEqual(await saved(), accepted);
      const evidence = await readyKit();
      assert.equal(evidence.kits[0].depth, referenceId === right ? "24" : "49");
      assert.ok(evidence.torsoDepth !== null);
      assert.ok(referenceId === right ? Number(evidence.kits[0].depth) < evidence.torsoDepth
        : Number(evidence.kits[0].depth) > evidence.torsoDepth, "actual DOM torso occludes the rear wrist and leaves the historical left in front");
      results.push({ name: scenario, status: "PASS", persistedReference: referenceId,
        mount: accepted.appearance.clanLeaderTentacleMountV264 ?? "historical-left", inventoryUnchanged: true, loadoutUnchanged: true, evidence });
    }
    await page.locator("[data-rig-inspection]").scrollIntoViewIfNeeded(); await capture(body + "-confirmed-right");
  }
  const bodies = ["classic", "elder", "super", "feral", "huntress", "young", "spiked-tail-kenner", "bone-crown-user-reference"];
  for (const body of bodies) for (const pose of ["idle", "run", "climb"]) for (const facing of ["1", "-1"]) {
    scenario = body + "-" + pose + "-" + facing;
    await page.locator("select[data-body]").selectOption(body);
    await page.locator("select[data-pose]").selectOption(pose);
    await page.locator("select[data-facing]").selectOption(facing);
    await page.waitForFunction(([body, pose, facing]) => {
      const main = document.querySelector("main"); return main.dataset.currentBody === body && main.dataset.currentPose === pose && main.dataset.currentFacing === facing;
    }, [body, pose, facing]);
    const evidence = await readyKit(); assert.equal(evidence.kits[0].depth, "24");
    assert.ok(evidence.torsoDepth !== null && Number(evidence.kits[0].depth) < evidence.torsoDepth);
    results.push({ name: scenario, status: "PASS", body, pose, facing: Number(facing), evidence });
    if (pose === "idle" && facing === "1") { await page.locator("[data-rig-inspection]").scrollIntoViewIfNeeded(); await capture(body + "-anatomy"); }
  }
  await context.close(); await openContext();
  scenario = "seventh-source-delayed";
  let blocked = false;
  const delayed = new Promise(done => { releaseDelayed = done; });
  await page.route("**" + kit.parts.at(-1).src, async route => { blocked = true; await delayed; await route.continue(); });
  await page.goto(origin + "/?body=classic&seed=right", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const master = document.querySelector('[data-rig-inspection] [data-rig-placement="produced-weapon-whip"] img');
    return master?.complete && master.naturalWidth === 1774;
  });
  await page.waitForFunction(() => [...performance.getEntriesByType("resource")].filter(entry =>
    entry.name.includes("/modular-weapons/clan-leader-tentacle-neca/")).length >= 6);
  assert.equal(blocked, true, "the seventh existing image must be held in a real browser request");
  const pending = await observe(); assert.equal(pending.kits.length, 0); assert.equal(pending.masters.length, 1);
  await capture("seventh-source-pending-master");
  releaseDelayed();
  const recovered = await readyKit(); await capture("seventh-source-complete-seven-parts");
  results.push({ name: scenario, status: "PASS", blockedSource: kit.parts.at(-1).src, pending, recovered });
  assert.equal(results.length, 57, "8 confirmations, 48 anatomical views and one delayed assembly");
  assert.deepEqual(errors, []); assert.deepEqual(missing, []); assert.deepEqual(httpFailures, []);
} catch (error) {
  failure = String(error); process.exitCode = 1;
  if (page) { failureEvidence = await observe().catch(() => null); await capture("failure").catch(() => {}); }
} finally {
  releaseDelayed?.();
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  if (changedSources.length) { failure ??= "Production sources changed during the browser run"; process.exitCode = 1; }
  const report = { scope: "Actual Forge selection, confirmation and normalized localStorage reload for both exclusive wrists; 48 decoded DOM compositions on eight existing anatomies, with the traversal renderer mounted alongside; separate unit matrices exercise Canvas and traversal; a real delayed seventh source request proves a whole-master fallback then one complete seven-part chain. Inventory and loadout remain authoritative. No new PNG, shoulder socket, physical item, gameplay statistic or human artistic certification.",
    sourceCommit, portSourceCommit: "63dd376a02a784eefd58dfce7c7b18b4c092b4e9", rawSourceSha256: sourceSpec.assetSha256,
    startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", scenario, failure, failureEvidence,
    results, captures, errors, missing, httpFailures, sourceHashes, changedSources, bundleSha256: sha(js), assets: Object.fromEntries(assets) };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: results.length, captures: captures.length,
    assets: assets.size, errors, missing, httpFailures, changedSources, failure }));
}
