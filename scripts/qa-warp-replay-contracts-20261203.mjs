/** Real Warp panel, contract reducers, successor gate and save serializer.
 * Isolated dev preparation; no live GameClient, native six-sector hunt or physical-device claim. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
import { playedWarpContractAdmission20261203, WARP_CONTRACT_ADMISSION_DISCLOSURE_20261203 } from "../tests/helpers/warp-contract-admission-20261203.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.env.WARP_CONTRACT_OUTPUT ?? resolve(root, "outputs/qa-warp-replay-contracts-20261203"));
const source = homeworldSceneSsrV78();
const warp = source.load("app/game/systems/warpEpochsV165.ts");
const contracts = source.load("app/game/systems/warpContractsR2.ts");
const trials = source.load("app/game/systems/warpBranchEncounterV165.ts");
const saves = source.load("app/game/save.ts");
const full = { blooded: true, personalShip: true, adjutant: true };
const ok = result => { assert.equal(result.accepted, true, result.message); return result.state; };

function solve(start) {
  const queue = [start], seen = new Set();
  for (const run of queue) for (const order of contracts.WARP_CONTRACT_ORDERS) {
    const next = contracts.advanceWarpContract(run, order);
    if (!next || next.view.phase === "retreat" || next.view.exposure !== 0) continue;
    const { x, lane, turn, covered, observations, phase } = next.view;
    if (phase === "complete") return next.run.orders.slice(start.orders.length);
    const key = [x, lane, turn % 3, covered, observations].join("/");
    if (seen.has(key)) continue;
    seen.add(key); queue.push(next.run);
  }
  throw new Error("No safe contract route: " + start.branch + "/" + start.serial);
}

function fixture(branch, serial) {
  const admission = playedWarpContractAdmission20261203();
  let save = admission.save;
  save = { ...save, warpEpochsV165: ok(warp.selectWarpBranchV165(save.warpEpochsV165, branch)) };
  assert.deepEqual(warp.warpAccessContextFromSaveV165(save, { personalShipAvailable: true }), full);
  let state = ok(warp.departWarpV165(save.warpEpochsV165, full));
  const survey = source.load(branch === "W-05" ? "app/game/systems/warpAirfieldW05.ts" : "app/game/systems/warpGreybackWGB.ts");
  if (branch === "W-05") {
    for (const kind of survey.W05_AIRFIELD_STAGES) {
      const { position: at, lane, dial } = survey.W05_AIRFIELD_STOPS[kind];
      state = ok(warp.advanceWarpAirfieldW05(state, { kind, at, lane, dial }));
    }
  } else {
    for (const kind of survey.WGB_GREYBACK_STAGES) state = ok(warp.advanceWarpGreybackWGB(state, survey.warpGreybackReplay(kind)));
  }
  state = ok(warp.departWarpV165(state, full));
  const entry = trials.WARP_BRANCH_ENCOUNTERS[branch];
  const act = action => { state = ok(warp.advanceWarpBranchEncounterV165(state, branch, action)); };
  const view = () => trials.warpEncounterView(branch, warp.branchVisitV165(state, branch).branchEncounter);
  act({ kind: "engage", at: entry.position });
  while (view().phase === "fight") {
    const { lane, target, warning, danger } = view();
    const step = lane > target ? "lower" : "raise";
    const destinationLane = lane + (step === "lower" ? -1 : 1);
    const move = warning ? lane !== target && !danger.includes(destinationLane) ? step : "guard" : lane === target ? "attack" : step;
    act({ kind: "move", move });
  }
  act({ kind: "recover", at: entry.position + 1 }); act({ kind: "return", at: 0 });
  for (let previous = 1; previous < serial; previous++) {
    state = ok(warp.departWarpContractV165(state, full));
    for (const order of solve(state.contractsR2.active)) state = ok(warp.advanceWarpContractV165(state, order));
  }
  save = { ...save, warpEpochsV165: state };
  const archive = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(archive.save, archive.failure);
  return archive.save;
}

const cases = ["W-05", "W-GB"].flatMap(branch => [1, 2, 3].map(serial => ({
  id: branch + "-" + serial, branch, serial, width: serial === 1 ? 1440 : serial === 2 ? 390 : 320,
  save: fixture(branch, serial),
})));
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/warp-replay-contracts-20261203.fixture.tsx"],
  bundle: true, platform: "browser", format: "iife", jsx: "automatic", external: ["/game/*"], write: false, outfile: "warp.js", logLevel: "warning" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents;
assert.ok(js && css, "Actual panel CSS and JS must compile.");
const checks = [], captures = [], errors = [], httpErrors = [], serverErrors = [];
const servedNativeAssets = new Map();
const pass = (name, detail = {}) => { checks.push({ name, status: "PASS", detail }); console.log("[WARP REPLAY PASS] " + name); };
const report = {
  sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  scope: "Real WarpEpochsPanelV165, contract reducer, successor gate, browser localStorage and actual save export/import. Explicit prerequisite fixture with replayed domain admission; not native main-mission/queen victories or a complete GameClient campaign.",
  fixture: "Historical career/catalogue prerequisites remain explicitly admitted. Temple, V161 ship acquisition, empty Cradle return/report, coordination, pack, M029 appointment and common Warp route are replayed through their actual reducers. Reconnaissance, duel and earlier contracts also use actual reducers before the browser scenario.",
  prerequisiteAdmission: WARP_CONTRACT_ADMISSION_DISCLOSURE_20261203,
  humanArtApproval: false, canonicalCertification: false, physicalDeviceTested: false,
  bundleSha256: createHash("sha256").update(js).digest("hex"), checks, captures, errors, httpErrors, serverErrors,
  nativeAssetPolicy: "Only regular, non-symlink public/game files whose bytes match the checked-out Git blob are served; missing resources remain HTTP errors.",
  status: "RUNNING",
};
const publicRoot = resolve(root, "public");
const publicRealRoot = await realpath(publicRoot);
const mime = {
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml", ".gif": "image/gif", ".avif": "image/avif", ".ico": "image/x-icon",
  ".json": "application/json;charset=utf-8", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
};
const server = createServer(async (request, response) => {
  try {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { allow: "GET, HEAD" }); response.end("Read-only isolated fixture"); return;
    }
    const rawPath = (request.url ?? "/").split("?")[0];
    let decodedPath;
    try { decodedPath = decodeURIComponent(rawPath); }
    catch { response.writeHead(400); response.end("Invalid fixture path"); return; }
    if (decodedPath.includes("\0") || decodedPath.includes("\\") || decodedPath.split("/").some(part => part === "." || part === "..")) {
      response.writeHead(403); response.end("Invalid fixture path"); return;
    }
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname === "/") {
      const item = cases.find(entry => entry.id === url.searchParams.get("case"));
      if (!item) { response.writeHead(404); response.end("Unknown isolated scenario"); return; }
      const input = JSON.stringify({ save: item.save, caseId: item.id }).replaceAll("<", "\\u003c");
      response.writeHead(200, { "content-type": "text/html;charset=utf-8" });
      response.end('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recette des contrats Warp</title><link rel="stylesheet" href="/warp.css"><style>*{box-sizing:border-box}body{margin:0;padding:8px;background:#0d1419;color:#eef3e7;font:16px system-ui}main{max-width:1120px;margin:auto}.fixture-control{display:block;min-height:44px;padding:8px}</style></head><body><div id="root"></div><script type="application/json" id="warp-fixture-input">' + input + '</script><script src="/warp.js"></script></body></html>');
      return;
    }
    if (url.pathname === "/warp.js") { response.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); response.end(js); return; }
    if (url.pathname === "/warp.css") { response.writeHead(200, { "content-type": "text/css;charset=utf-8" }); response.end(css); return; }
    if (url.pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
    if (decodedPath.startsWith("/game/")) {
      const file = resolve(publicRoot, "." + decodedPath);
      const localPath = relative(publicRoot, file);
      if (!localPath || localPath === ".." || localPath.startsWith(".." + sep) || resolve(publicRoot, localPath) !== file) {
        response.writeHead(403); response.end("Invalid public resource"); return;
      }
      let stat;
      try { stat = await lstat(file); }
      catch (error) {
        if (error?.code === "ENOENT" || error?.code === "ENOTDIR") {
          response.writeHead(404); response.end("Missing committed public resource"); return;
        }
        throw error;
      }
      assert.ok(stat.isFile() && !stat.isSymbolicLink(), "Public fixture assets must be regular files.");
      const actualFile = await realpath(file);
      const actualRelative = relative(publicRealRoot, actualFile);
      assert.ok(actualRelative && actualRelative !== ".." && !actualRelative.startsWith(".." + sep), "Public asset real path must stay inside public.");
      assert.equal(actualFile, resolve(publicRealRoot, localPath), "Symlinked public asset directories are refused.");
      const gitPath = "public/" + localPath.split(sep).join("/");
      const entry = execFileSync("git", ["ls-tree", "-z", report.sourceCommit, "--", gitPath], { cwd: root, encoding: "utf8" });
      const parsed = /^(100644|100755) blob ([a-f0-9]{40})\t([^\0]+)\0$/.exec(entry);
      assert.ok(parsed && parsed[3] === gitPath, "Public resource must be a regular blob in the exact source commit: " + gitPath);
      const bytes = await readFile(file);
      const gitBlob = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
      assert.equal(gitBlob, parsed[2], "Public resource bytes differ from the checked-out Git blob: " + gitPath);
      servedNativeAssets.set(gitPath, { path: gitPath, bytes: bytes.length, gitBlob, sha256: createHash("sha256").update(bytes).digest("hex") });
      response.writeHead(200, {
        "content-type": mime[extname(file).toLowerCase()] ?? "application/octet-stream",
        "content-length": bytes.length, "cache-control": "no-store", "x-content-type-options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : bytes); return;
    }
    response.writeHead(404); response.end("Not an isolated fixture resource");
  } catch (error) {
    serverErrors.push({ url: request.url, message: error instanceof Error ? error.message : String(error) });
    if (!response.headersSent) response.writeHead(500);
    response.end("Isolated resource verification failed");
  }
});
let browser, page, online = false;
try {
  await mkdir(output, { recursive: true });
  await new Promise((accept, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", accept); }); online = true;
  const address = server.address(); assert.ok(address && typeof address === "object");
  browser = await chromium.launch(process.env.AUDIT_CHROME_EXECUTABLE || process.env.CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.AUDIT_CHROME_EXECUTABLE ?? process.env.CHROMIUM_EXECUTABLE, headless: true }
    : { channel: process.env.AUDIT_CHROME_CHANNEL ?? "chrome", headless: true });
  report.browserVersion = browser.version();
  for (const item of cases) {
    const touch = item.width !== 1440;
    const context = await browser.newContext({ locale: "fr-FR", viewport: { width: item.width, height: 900 },
      reducedMotion: "reduce", ...(touch ? { isMobile: true, hasTouch: true } : {}) });
    page = await context.newPage(); page.setDefaultTimeout(20000);
    page.on("pageerror", error => errors.push(item.id + ": " + error.message));
    page.on("response", response => { if (response.status() >= 400) httpErrors.push(item.id + ": " + response.status() + " " + response.url()); });
    const read = async () => JSON.parse(await page.locator("[data-warp-fixture-save]").textContent());
    const panel = page.locator("[data-warp-epochs-v165]");
    const field = page.locator("[data-warp-contract]");
    const activate = async locator => { if (touch) await locator.tap(); else await locator.click(); };
    await page.goto("http://127.0.0.1:" + address.port + "/?case=" + encodeURIComponent(item.id));
    await panel.waitFor();
    const original = await read();
    const originalTrophy = original.warpEpochsV165.branchVisitState[item.branch].trophy;
    const start = panel.locator('[data-warp-contract-start="' + item.branch + '"]');
    assert.equal(await start.isEnabled(), true);
    await activate(start);
    await field.waitFor();
    const engaged = (await read()).warpEpochsV165;
    assert.equal(engaged.contractsR2.active.serial, item.serial);
    assert.equal(await field.getAttribute("data-warp-contract"), item.branch);
    assert.equal(await field.locator('[data-warp-contract-order="inspect"]').isDisabled(), true);
    assert.equal(await field.locator('[data-warp-contract-order="return"]').isDisabled(), true);
    pass(item.id + ": real admission and situated controls", { width: item.width, touchBrowser: touch, tripId: engaged.activeWarpTripId });

    await page.locator("[data-warp-fixture-deny]").check();
    await activate(field.locator('[data-warp-contract-order="forward"]'));
    assert.deepEqual((await read()).warpEpochsV165, engaged);
    assert.equal(await field.getAttribute("data-warp-contract-position"), "0:1");
    assert.ok((await panel.textContent()).includes("Sauvegarde refusée"));
    await page.locator("[data-warp-fixture-deny]").uncheck();
    pass(item.id + ": refused persistence leaves the same active run and position");

    const planned = solve(engaged.contractsR2.active);
    const keys = { forward: "ArrowRight", back: "ArrowLeft", up: "ArrowUp", down: "ArrowDown", wait: "Space", cover: "c", inspect: "e", return: "Enter" };
    let expected = engaged, reloaded = false;
    for (const order of planned) {
      const next = ok(warp.advanceWarpContractV165(expected, order));
      if (touch) await activate(field.locator('[data-warp-contract-order="' + order + '"]'));
      else await field.getByRole("group", { name: "Terrain du contrat Warp", exact: true }).press(keys[order]);
      assert.deepEqual((await read()).warpEpochsV165, next, item.id + "/" + order);
      expected = next;
      if (!reloaded && order === "inspect") {
        await page.reload(); await field.waitFor();
        assert.deepEqual((await read()).warpEpochsV165, expected);
        reloaded = true;
        const rectangle = await field.evaluate(element => { const r = element.getBoundingClientRect(); return { left: r.left, right: r.right, width: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth }; });
        assert.ok(rectangle.left >= 0 && rectangle.right <= rectangle.width + 1, JSON.stringify(rectangle));
        assert.equal(rectangle.overflow, false);
        const capture = item.id + "-" + item.width + "-checkpoint.png";
        await field.screenshot({ path: resolve(output, capture), animations: "disabled" }); captures.push(capture);
      }
    }
    assert.equal(reloaded, true);
    const done = await read();
    assert.equal(done.warpEpochsV165.activeWarpTripId, null);
    assert.equal(done.warpEpochsV165.contractsR2.active, null);
    assert.equal(done.warpEpochsV165.contractsR2.reports.length, item.serial);
    assert.deepEqual(done.warpEpochsV165.branchVisitState[item.branch].trophy, originalTrophy);
    assert.deepEqual(done.profile, original.profile);
    assert.deepEqual(done.inventory, original.inventory);
    const registry = panel.locator('[data-warp-contract-reports="' + item.branch + '"]');
    if (!await registry.evaluate(element => element.open)) await registry.locator("summary").click();
    await registry.locator('[data-warp-contract-archived="' + engaged.activeWarpTripId + '"]').waitFor();
    await page.reload(); await panel.waitFor();
    if (!await registry.evaluate(element => element.open)) await registry.locator("summary").click();
    await registry.locator('[data-warp-contract-archived="' + engaged.activeWarpTripId + '"]').waitFor();
    assert.deepEqual((await read()).warpEpochsV165, done.warpEpochsV165);
    pass(item.id + ": both traces, actual return, same trophy and durable report", { orders: planned.length, checkpointReload: true, archivedReload: true });
    await context.close(); page = undefined;
  }
  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []); assert.deepEqual(serverErrors, []);
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.error = error instanceof Error ? error.message : String(error); throw error;
} finally {
  if (report.status !== "PASS" && page) {
    report.visibleText = (await page.locator("body").innerText().catch(() => "")).slice(0, 5000);
    await page.screenshot({ path: resolve(output, "failure.png"), animations: "disabled" }).catch(() => {});
  }
  report.servedNativeAssets = [...servedNativeAssets.values()].sort((a, b) => a.path.localeCompare(b.path));
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("WARP_REPLAY_REPORT", JSON.stringify({ status: report.status, checks: checks.length, captures: captures.length, error: report.error }));
  await browser?.close();
  if (online) await new Promise((accept, reject) => server.close(error => error ? reject(error) : accept()));
}
