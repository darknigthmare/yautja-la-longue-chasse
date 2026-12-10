/** Isolated browser evidence for the real hound renderer and delivered PNGs.
 * This fixture does not exercise a campaign or certify artistic fidelity. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const artifactDirectory = path.join(root, "docs/gameplay");
const report = { date: "2026-12-08", scope: "Isolated native Canvas renderer, real hound assets and real leash drawing; no full campaign or artistic certification.",
  status: "RUNNING", browser: null, checkedFiles: [], draws: [], controls: [], errors: [], failedRequests: [],
  screenshots: ["hound-motion-v4-native.png", "hound-motion-v4-down.png", "hound-motion-v4-down-left.png", "hound-motion-v4-alert-left.png"] };
let server, browser;
try {
  const bundle = await build({ absWorkingDir: root, entryPoints: ["scripts/qa-hound-motion-v4.client.ts"],
    bundle: true, format: "iife", globalName: "HoundMotionReviewV4", platform: "browser", target: "es2022", write: false });
  const manifest = JSON.parse(await fs.readFile(path.join(root, "app/game/data/huntSupportArtV1.json"), "utf8"));
  const assets = manifest.assets.filter(asset => asset.id.includes("hound-") || asset.id === "hound-collar" || asset.id.startsWith("chain-"));
  const routes = new Map();
  for (const asset of assets) {
    const bytes = await fs.readFile(path.join(root, "public", asset.src));
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    assert.equal(sha256, asset.sha256, asset.id); routes.set(asset.src, bytes);
    report.checkedFiles.push({ id: asset.id, sha256, bytes: bytes.length });
  }
  assert.equal(assets.filter(asset => asset.houndFrameV4).length, 6, "Six V4 measured poses must be delivered");
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Molosses V4 · revue de rendu</title><style>
  *{box-sizing:border-box}body{margin:0;background:#f8f8f1;color:#254238;font:14px/1.5 Arial,sans-serif}main{width:1184px;margin:26px auto}h1{font-size:27px;margin:0 0 6px}h2{font-size:17px;margin:20px 0 7px}p{margin:5px 0 12px}.eyebrow{font-size:10px;font-weight:bold;letter-spacing:.13em;text-transform:uppercase}.scope{padding:9px 13px;border-left:3px solid #6d947f;background:#e8eee4;font-size:12px}canvas{display:block;width:1184px}.controls{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0 12px}button{border:1px solid #8eaa99;border-radius:4px;background:white;color:#254238;padding:8px 11px;font:12px Arial;cursor:pointer}button:focus{outline:2px solid #3c8767}#live-status{font:11px monospace;color:#61756b}footer{font-size:12px;border-top:1px solid #becdc0;padding:13px 0;margin-top:12px}</style></head>
  <body><main><p class="eyebrow">Yautja · La Longue Chasse · contrôle technique V4</p><h1>Molosses : poses, échelle et attache de collier</h1><p>54 pixels au repos, une échelle commune par animal. Le point vert indique le socket mesuré du cou.</p><p class="scope">Fixture du renderer natif : PNG réels, huit états, deux identités et deux directions. Images générées, validation artistique et canonique encore ouverte.</p><div id="review"></div><footer>Marche liée à la distance parcourue. Les deux dessins de foulée forment une alternance limitée ; les nouvelles poses ne sont pas des animations complètes. Ce parcours isolé ne constitue pas un test de campagne.</footer></main><script src="/review.js"></script></body></html>`;
  server = createServer((request, response) => {
    const pathname = new URL(request.url, "http://127.0.0.1").pathname;
    if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); response.end(html); }
    else if (pathname === "/review.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(bundle.outputFiles[0].text); }
    else if (routes.has(pathname)) { response.writeHead(200, { "Content-Type": "image/png" }); response.end(routes.get(pathname)); }
    else { response.writeHead(404); response.end("Not found"); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--js-flags=--max-old-space-size=768", "--no-zygote", "--single-process"] });
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: { width: 1376, height: 1100 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("requestfailed", request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort("blockedbyclient"));
  await page.goto(origin, { waitUntil: "load" });
  const gallery = await page.evaluate(async () => {
    window.reviewV4 = await window.HoundMotionReviewV4.renderHoundMotionReviewV4();
    return { draws: window.reviewV4.draws, devicePixelRatio: window.reviewV4.devicePixelRatio };
  });
  report.draws = gallery.draws;
  assert.equal(gallery.devicePixelRatio, 1); assert.equal(report.draws.length, 32);
  assert.ok(report.draws.every(draw => draw.drawn && draw.spriteId));
  for (const draw of report.draws) {
    const prefix = draw.catalogueId === "tracker-hound-2010" ? "tracker-hound-2010" : "assassin-hound-2018";
    const suffix = draw.phase === "moving" ? draw.gaitDistance ? "stride-b" : "stride-a" : draw.phase === "tracking" ? "sniff" :
      draw.phase === "incapacitated" || draw.phase === "dead" ? "down" : draw.phase;
    assert.equal(draw.spriteId, `${prefix}-${suffix}-right`);
  }
  async function clickAndCheck(label, phase, suffix) {
    await page.getByRole("button", { name: label, exact: true }).click();
    const rows = await page.evaluate(() => window.reviewV4.getLive());
    for (const row of rows) {
      assert.equal(row.phase, phase); assert.ok(row.spriteId.endsWith(`-${suffix}-right`)); assert.equal(row.drawn, true);
      assert.deepEqual(row.missingIds, []); assert.equal(row.linksDrawn, 24);
      assert.deepEqual(row.collar, row.physicalCollar);
    }
    report.controls.push({ label, expectedPhase: phase, rows });
    return rows;
  }
  await clickAndCheck("Avancer 24 px", "moving", "stride-a");
  const walking = await clickAndCheck("Avancer 24 px", "moving", "stride-b");
  assert.ok(walking.every(row => row.distance === 48));
  await clickAndCheck("Pister à l’arrêt", "tracking", "sniff");
  await page.screenshot({ path: path.join(artifactDirectory, report.screenshots[0]), fullPage: true });
  await clickAndCheck("Piste bloquée", "alert", "alert");
  const alertLeft = await clickAndCheck("Miroir", "alert", "alert");
  assert.ok(alertLeft.every(row => row.facing === -1 && row.collarRotation === 0.95));
  await page.screenshot({ path: path.join(artifactDirectory, report.screenshots[3]), fullPage: true });
  await clickAndCheck("Miroir", "alert", "alert");
  await clickAndCheck("Incapacité", "incapacitated", "down");
  await clickAndCheck("Mort", "dead", "down");
  const stale = await clickAndCheck("Reprendre l’ordre", "dead", "down");
  assert.ok(stale.every(row => row.dead && row.distance === 48));
  await page.screenshot({ path: path.join(artifactDirectory, report.screenshots[1]), fullPage: true });
  const mirrored = await clickAndCheck("Miroir", "dead", "down");
  assert.ok(mirrored.every(row => row.facing === -1 && row.collarRotation === 0.18));
  await page.screenshot({ path: path.join(artifactDirectory, report.screenshots[2]), fullPage: true });
  await clickAndCheck("Nouveau scénario", "idle", "idle");
  assert.deepEqual(report.errors, []); assert.deepEqual(report.failedRequests, []);
  report.status = "PASS";
  console.log(JSON.stringify({ status: report.status, nativeDraws: report.draws.length, controls: report.controls.length, pngs: report.checkedFiles.length }));
} catch (error) {
  report.status = "FAIL"; report.failure = error.stack; throw error;
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(artifactDirectory, "hound-motion-v4-browser-qa.json"), JSON.stringify(report, null, 2) + "\n");
}
