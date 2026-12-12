/** Actual Forge confirmation/reload, DOM and traversal Canvas for one existing item. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";
import { readPublicAssetV252 } from "./lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), startedAt = new Date().toISOString();
const output = resolve(root, "production/freeroam-continuation-v265/clan-leader-shoulder/browser");
const attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-")); await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sourceHashes = {}, assets = {}, errors = [], missing = [];
sourceHashes["scripts/qa-clan-leader-shoulder-v265.mjs"] = sha(readFileSync(fileURLToPath(import.meta.url)));
const results = [], captures = [], socketCases = [], leftReference = "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche";
const rightReference = "v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit", modelId = "clan-leader-tentacle-neca";
const refs = { left: leftReference, right: rightReference,
  "shoulder-left": "v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche",
  "shoulder-right": "v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite" };
const slots = { left: "bras-gauche", right: "bras-droit", "shoulder-left": "epaule-gauche", "shoulder-right": "epaule-droite" };
const built = await build({ absWorkingDir: root, entryPoints: ["tests/browser/clan-leader-shoulder-v265.fixture.tsx"],
  bundle: true, write: false, minify: true, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/yautja-modular-v265/clan-shoulder-fixture.js", logLevel: "silent",
  plugins: [{ name: "source-receipt", setup(builder) { builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
    if (!args.path.startsWith(root) || args.path.includes("/node_modules/")) return;
    const bytes = readFileSync(args.path); sourceHashes[relative(root, args.path)] = sha(bytes);
    const extension = extname(args.path).slice(1);
    return { contents: bytes.toString(), loader: extension === "css" ? args.path.endsWith(".module.css") ? "local-css" : "css" : extension };
  }); } }, { name: "biomask-casing", setup(builder) { builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
    path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) })); } }],
});
stop();
const js = built.outputFiles.find(row => row.path.endsWith(".js")).contents, css = built.outputFiles.find(row => row.path.endsWith(".css"))?.contents ?? "";
const bodies = ["classic", "elder", "super", "feral", "huntress", "young", "hornhead-life-and-death", "spiked-tail-kenner"];
let browser, page, server, failure, scenario = "";
const capture = async name => {
  const bytes = await page.screenshot({ type: "jpeg", quality: 78 }); const path = resolve(attempt, name + ".jpg");
  await writeFile(path, bytes); captures.push({ name, path: relative(root, path), sha256: sha(bytes) });
};
const read = async attr => JSON.parse(await page.locator(`[${attr}]`).textContent());
const card = async side => {
  await page.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
  const archive = page.locator("[data-hunter-official-parts-v181]");
  await archive.locator("label").filter({ hasText: "Partie du Yautja" }).locator("select").selectOption(slots[side]);
  await archive.getByRole("searchbox").fill("Clan Leader");
  const found = archive.locator(`[data-official-reference-v251="${refs[side]}"]`);
  await found.scrollIntoViewIfNeeded(); return found;
};
const choose = async side => {
  const before = await read("data-saved"), found = await card(side);
  const button = found.locator(`[data-official-arsenal-model-v251="${modelId}"] button`);
  assert.equal(await button.isEnabled(), true, `${side}: same model keeps opposite socket selectable`); await button.click();
  await page.waitForFunction(side => {
    const a = JSON.parse(document.querySelector("[data-preview]").textContent);
    return a.producedArsenalSelections?.whip === "clan-leader-tentacle-neca" && (side.startsWith("shoulder-") ? a.clanLeaderTentacleMountV265 === side
      : !a.clanLeaderTentacleMountV265 && (a.clanLeaderTentacleMountV264 === "right") === (side === "right"));
  }, side);
  assert.deepEqual(await read("data-saved"), before, "Forge keeps the socket change in draft before confirmation");
  await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("main[data-commits]").dataset.commits === "1");
  const after = await read("data-saved");
  assert.deepEqual(after.inventory, before.inventory); assert.deepEqual(after.loadout, before.loadout);
  assert.equal(after.appearance.bodyMorphId, before.appearance.bodyMorphId);
  assert.deepEqual(after.appearance.userVariant, before.appearance.userVariant);
  assert.equal(after.appearance.clanLeaderTentacleMountV264, side === "right" ? "right" : undefined);
  assert.equal(after.appearance.clanLeaderTentacleMountV265, side.startsWith("shoulder-") ? side : undefined);
  for (const [other, reference] of Object.entries(refs))
    assert.equal(after.appearance.officialSelectionsV181[slots[other]] === reference, other === side);
  await page.reload({ waitUntil: "domcontentloaded" }); assert.deepEqual(await read("data-saved"), after);
  const restored = await card(side); assert.equal(await restored.locator(`[data-official-arsenal-model-v251="${modelId}"] button`).isDisabled(), true);
  const opposite = await card(side === "shoulder-right" ? "shoulder-left" : "shoulder-right");
  assert.equal(await opposite.locator(`[data-official-arsenal-model-v251="${modelId}"] button`).isEnabled(), true);
  results.push({ scenario, side, status: "PASS", survivedReload: true, inventoryUnchanged: true, loadoutUnchanged: true });
};
try {
  server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    const send = (status, type, bytes) => { response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes); };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Clan Leader V265</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#0b1411;color:#e6eddf;font:14px system-ui}#root{padding:14px}h1{font-size:22px;margin:0}.portrait>h2{position:absolute;top:0;left:0;right:0;font-size:14px;margin:8px;text-align:center;z-index:10}.probes{display:grid;grid-template-columns:1fr 1fr;gap:12px;position:sticky;top:0;height:650px}main{display:grid;grid-template-columns:760px 1fr;gap:16px}.portrait{position:relative;background:#17271f;border:1px solid #465342;border-radius:8px;height:640px;overflow:hidden}.portrait canvas{width:100%;height:590px;object-fit:contain}[data-real-forge]{min-width:0}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", js);
    if (path === "/qa.css") return send(200, "text/css", css);
    if (path === "/favicon.ico") return send(204, "text/plain", "");
    if (!/^\/(game|assets)\//.test(path)) return send(400, "text/plain", "Invalid path");
    const bytes = readPublicAssetV252(root, path);
    if (!bytes) { missing.push({ scenario, path }); return send(404, "text/plain", "Missing source"); }
    assets[path] = { bytes: bytes.length, sha256: sha(bytes) };
    return send(200, { ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg" }[extname(path)] ?? "application/octet-stream", bytes);
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done)); const origin = `http://127.0.0.1:${server.address().port}`;
  for (const body of bodies) {
    scenario = body; console.log(JSON.stringify({ scenario, stage: "start" }));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--disable-gpu", "--renderer-process-limit=1", "--js-flags=--max-old-space-size=512"] });
    const context = await browser.newContext({ viewport: { width: 1490, height: 850 }, deviceScaleFactor: 1 });
    page = await context.newPage(); page.setDefaultTimeout(45000); page.on("pageerror", error => errors.push(String(error)));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(`${origin}/?body=${body}`, { waitUntil: "domcontentloaded" });
    if (body === "classic") await choose("right");
    for (const side of ["shoulder-left", "shoulder-right"]) {
      await choose(side);
      for (const pose of ["idle", "walk", "climb"]) for (const facing of [-1, 1]) {
        const view = { pose, phase: .42, facing, mounted: pose === "climb" };
        await page.evaluate(view => window.setShoulderViewV265(view), view);
        await page.waitForFunction(view => {
          const e = JSON.parse(document.querySelector("[data-evidence]").textContent ?? "null");
          return e && JSON.stringify(e.view) === JSON.stringify(view) && e.readiness.selected === e.readiness.ready
            && e.draws.filter(draw => draw.src.includes("/modular-weapons/clan-leader-tentacle-neca/")).length === 7;
        }, view);
        await page.waitForFunction(() => [...document.querySelectorAll("[data-rig-inspection] img")].every(image => image.complete && image.naturalWidth > 0));
        const evidence = await read("data-evidence"), owner = side === "shoulder-left" ? "armFrontUpper" : "armBackUpper";
        assert.equal(evidence.owner, owner); assert.equal(evidence.layers.length, 1); assert.equal(evidence.unarmored, true);
        assert.equal(evidence.mount.mount, side); assert.equal(evidence.mount.renderBone, "torso");
        assert.equal(evidence.layers[0].bone, owner); assert.equal(evidence.carried.includes(modelId), false);
        assert.equal(evidence.draws.some(draw => draw.src === `/assets/produced-arsenal/${modelId}.png`), false);
        const dom = await page.locator(`[data-rig-inspection] [data-modular-model="${modelId}"]`).evaluate(group => ({
          depth: getComputedStyle(group).zIndex,
          pieces: [...group.querySelectorAll("[data-rig-slot]")].map(layer => ({ slot: layer.dataset.rigSlot,
            visible: getComputedStyle(layer).visibility !== "hidden" && layer.getBoundingClientRect().width > 0,
            src: layer.querySelector("img")?.getAttribute("src") })),
        }));
        assert.equal(dom.depth, "35"); assert.equal(dom.pieces.length, 7); assert.ok(dom.pieces.every(piece => piece.visible));
        const matrix = evidence.layers[0].matrix, pivot = { x: 82, y: 580 };
        const point = { x: matrix.a * pivot.x + matrix.c * pivot.y + matrix.e,
          y: matrix.b * pivot.x + matrix.d * pivot.y + matrix.f };
        assert.ok(Math.hypot(point.x - evidence.socket.x, point.y - evidence.socket.y) < 1e-8);
        socketCases.push({ body, side, view, status: "PASS", evidence, dom });
        const capturePose = ["idle", "walk", "climb"][bodies.indexOf(body) % 3];
        if (pose === capturePose && facing === (side === "shoulder-left" ? 1 : -1)) {
          await page.evaluate(() => window.scrollTo(0, 0)); await capture(`${body}-${side}-${pose}-${facing}`);
        }
      }
    }
    if (body === "classic") await choose("left");
    await browser.close(); browser = null; console.log(JSON.stringify({ scenario, status: "PASS" }));
  }
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) { failure = String(error); process.exitCode = 1; if (page) await capture("failure").catch(() => {}); }
finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = []; for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  if (changedSources.length) { failure ??= "Sources changed during browser verification"; process.exitCode = 1; }
  const report = { startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", failure, scenario,
    scope: "Two exclusive upper-chest socket adaptations of the SAME Clan Leader item. Actual Forge draft/confirmation/reload on eight anatomies, both shoulder choices, and Classic right-wrist to shoulders to historical left-wrist reversibility. 96 distinct DOM/production traversal Canvas views (two shoulders, idle/walk/climb, both facings); climb also uses the hands-occupied DOM path. Both inspection renderers show bare anatomy and the sole studied tentacle. The shoulder receiver absent from the source is not reconstructed. Seven exact parts or one complete master, no new equipment, art, unlock, scale, mirror or human 1:1 certification. Native Hunt/DOM matrices and mounted passes tested separately.",
    results, socketCases, captures, errors, missing, changedSources, sourceHashes, assets, bundleSha256: sha(js) };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, selections: results.length, poses: socketCases.length, captures: captures.length, errors, missing, changedSources, failure }));
}
