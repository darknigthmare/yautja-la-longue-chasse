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
const reframeOnly = process.env.CLAN_WRIST_QA_REFRAME_ONLY === "1";
const output = resolve(root, "production/freeroam-continuation-v264/clan-leader-wrist/" + (reframeOnly ? "reframed-captures" : "browser"));
const attempt = resolve(output, "attempts", startedAt.replace(/[:.]/g, "-")); await mkdir(attempt, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex"), sourceHashes = {}, assets = {}, errors = [], missing = [];
sourceHashes["scripts/qa-clan-leader-wrist-v264.mjs"] = sha(readFileSync(fileURLToPath(import.meta.url)));
const results = [], captures = [], socketCases = [], leftReference = "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche";
const rightReference = "v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit", modelId = "clan-leader-tentacle-neca";
const built = await build({ absWorkingDir: root, entryPoints: ["tests/browser/clan-leader-wrist-v264.fixture.tsx"],
  bundle: true, write: false, minify: true, format: "esm", jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/clan-leader-wrist-v264/fixture.js", logLevel: "silent",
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
const bodies = reframeOnly ? ["hornhead-life-and-death", "spiked-tail-kenner"]
  : ["classic", "elder", "super", "feral", "huntress", "young", "hornhead-life-and-death", "spiked-tail-kenner"];
let browser, page, server, failure, scenario = "";
const capture = async name => {
  const bytes = await page.screenshot({ type: "jpeg", quality: 78 }); const path = resolve(attempt, name + ".jpg");
  await writeFile(path, bytes); captures.push({ name, path: relative(root, path), sha256: sha(bytes) });
};
const read = async attr => JSON.parse(await page.locator(`[${attr}]`).textContent());
const card = async side => {
  await page.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
  const archive = page.locator("[data-hunter-official-parts-v181]");
  await archive.locator("label").filter({ hasText: "Partie du Yautja" }).locator("select").selectOption(side === "right" ? "bras-droit" : "bras-gauche");
  await archive.getByRole("searchbox").fill("Clan Leader");
  const found = archive.locator(`[data-official-reference-v251="${side === "right" ? rightReference : leftReference}"]`);
  await found.scrollIntoViewIfNeeded(); return found;
};
const choose = async side => {
  const before = await read("data-saved"), found = await card(side);
  const button = found.locator(`[data-official-arsenal-model-v251="${modelId}"] button`);
  assert.equal(await button.isEnabled(), true, `${side}: same model keeps opposite socket selectable`); await button.click();
  await page.waitForFunction(side => {
    const a = JSON.parse(document.querySelector("[data-preview]").textContent);
    return a.producedArsenalSelections?.whip === "clan-leader-tentacle-neca" && (a.clanLeaderTentacleMountV264 === "right") === (side === "right");
  }, side);
  assert.deepEqual(await read("data-saved"), before, "Forge keeps the socket change in draft before confirmation");
  await page.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("main[data-commits]").dataset.commits === "1");
  const after = await read("data-saved");
  assert.deepEqual(after.inventory, before.inventory); assert.deepEqual(after.loadout, before.loadout);
  assert.equal(after.appearance.bodyMorphId, before.appearance.bodyMorphId);
  assert.deepEqual(after.appearance.userVariant, before.appearance.userVariant);
  assert.equal(after.appearance.clanLeaderTentacleMountV264, side === "right" ? "right" : undefined);
  assert.equal(after.appearance.officialSelectionsV181[side === "right" ? "bras-droit" : "bras-gauche"], side === "right" ? rightReference : leftReference);
  assert.notEqual(after.appearance.officialSelectionsV181[side === "right" ? "bras-gauche" : "bras-droit"], side === "right" ? leftReference : rightReference);
  await page.reload({ waitUntil: "domcontentloaded" }); assert.deepEqual(await read("data-saved"), after);
  const restored = await card(side); assert.equal(await restored.locator(`[data-official-arsenal-model-v251="${modelId}"] button`).isDisabled(), true);
  const opposite = await card(side === "right" ? "left" : "right");
  assert.equal(await opposite.locator(`[data-official-arsenal-model-v251="${modelId}"] button`).isEnabled(), true);
  results.push({ scenario, side, status: "PASS", survivedReload: true, inventoryUnchanged: true, loadoutUnchanged: true });
};
try {
  server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    const send = (status, type, bytes) => { response.writeHead(status, { "content-type": type, "cache-control": "no-store" }); response.end(bytes); };
    if (path === "/") return send(200, "text/html; charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Clan Leader V264</title><link rel="stylesheet" href="/qa.css"><style>body{margin:0;background:#0b1411;color:#e6eddf;font:14px system-ui}#root{padding:14px}h1{font-size:22px;margin:0}.portrait>h2{position:absolute;top:0;left:0;right:0;font-size:14px;margin:8px;text-align:center;z-index:10}.probes{display:grid;grid-template-columns:1fr 1fr;gap:12px;position:sticky;top:0;height:650px}main{display:grid;grid-template-columns:760px 1fr;gap:16px}.portrait{position:relative;background:#17271f;border:1px solid #465342;border-radius:8px;height:640px;overflow:hidden}.portrait canvas{width:100%;height:590px;object-fit:contain}[data-real-forge]{min-width:0}</style><div id="root"></div><script type="module" src="/qa.js"></script></html>');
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
    if (body === "classic") await choose("left");
    await choose("right");
    const views = reframeOnly ? [{ pose: "climb", facing: body === "hornhead-life-and-death" ? -1 : 1 }]
      : ["idle", "walk", "climb"].flatMap(pose => [-1, 1].map(facing => ({ pose, facing })));
    for (const { pose, facing } of views) {
      const view = { pose, phase: .42, facing, mounted: pose === "climb" };
      await page.evaluate(view => window.setWristViewV264(view), view);
      await page.waitForFunction(view => {
        const e = JSON.parse(document.querySelector("[data-evidence]").textContent ?? "null");
        return e && JSON.stringify(e.view) === JSON.stringify(view) && e.readiness.selected === e.readiness.ready
          && e.draws.filter(draw => draw.src.includes("/modular-weapons/clan-leader-tentacle-neca/")).length === 7;
      }, view);
      await page.waitForFunction(() => [...document.querySelectorAll("[data-rig-inspection] img")].every(image => image.complete && image.naturalWidth > 0));
      const evidence = await read("data-evidence"); assert.equal(evidence.owner, "armBackLower"); assert.equal(evidence.layers.length, 1);
      assert.equal(evidence.layers[0].bone, "armBackLower"); assert.equal(evidence.carried.includes(modelId), false);
      assert.equal(evidence.draws.some(draw => draw.src === `/assets/produced-arsenal/${modelId}.png`), false, "complete modular chain replaces its master");
      const dom = await page.locator(`[data-rig-inspection] [data-modular-model="${modelId}"]`).evaluate(group => ({
        depth: getComputedStyle(group).zIndex,
        pieces: [...group.querySelectorAll("[data-rig-slot]")].map(layer => ({ slot: layer.dataset.rigSlot,
          visible: getComputedStyle(layer).visibility !== "hidden" && layer.getBoundingClientRect().width > 0,
          src: layer.querySelector("img")?.getAttribute("src") })),
      }));
      assert.equal(dom.depth, "31"); assert.equal(dom.pieces.length, 7); assert.ok(dom.pieces.every(piece => piece.visible));
      socketCases.push({ body, view, status: "PASS", evidence, dom });
      if (body === "classic" && pose === "idle" && facing === 1 || body === "young" && pose === "walk" && facing === -1
        || body === "hornhead-life-and-death" && pose === "climb" && facing === -1 || body === "spiked-tail-kenner" && pose === "climb" && facing === 1) {
        await page.evaluate(() => window.scrollTo(0, 0)); await capture(`${body}-${pose}-${facing}`);
      }
    }
    if (body === "classic") { await choose("left"); assert.equal((await read("data-preview")).clanLeaderTentacleMountV264, undefined); }
    await browser.close(); browser = null; console.log(JSON.stringify({ scenario, status: "PASS" }));
  }
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) { failure = String(error); process.exitCode = 1; if (page) await capture("failure").catch(() => {}); }
finally {
  await browser?.close(); server?.closeAllConnections(); if (server) await new Promise(done => server.close(done));
  const changedSources = []; for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedSources.push(path);
  if (changedSources.length) { failure ??= "Sources changed during browser verification"; process.exitCode = 1; }
  const report = { startedAt, finishedAt: new Date().toISOString(), status: failure ? "FAIL" : "PASS", failure, scenario,
    scope: reframeOnly
      ? "Targeted recapture of Hornhead climb facing -1 and Spiked Tail climb facing +1. Recipe headings no longer consume mannequin height, so the complete chain fits in the capture. The exact same production modules remain fingerprinted. Two real Forge selections/reloads and two DOM/traversal poses; this does not replace or add to the distinct 48 cases in the complete browser report."
      : "One existing Clan Leader item. Actual Forge draft, confirmation and reload on eight anatomies; left/right reversibility on Classic; 48 DOM and production traversal Canvas poses (idle/walk/climb, both facings). Climb also uses the mounted DOM path. Preview shows the sole studied equipment without armor/net; real Canvas retains its actual native armor pass. No new item, source pixels, unlocks, loadout, shoulder attachment or human 1:1 art certification. Combat matrix tests are reported separately.",
    results, socketCases, captures, errors, missing, changedSources, sourceHashes, assets, bundleSha256: sha(js) };
  await writeFile(resolve(attempt, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(output, "latest-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, selections: results.length, poses: socketCases.length, captures: captures.length, errors, missing, changedSources, failure }));
}
