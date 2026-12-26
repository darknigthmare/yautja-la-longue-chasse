/** Plays the real orbital scene, controls, physics and reducers in Chromium.
 * The fixture admits an undocked AVPR scout in Oseris and a played OR-7 dossier.
 * Its isolated localStorage is not the campaign writer or GameClient. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, resolve } from "node:path";
import { build, stop as stopEsbuild } from "esbuild";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";
import { chromium } from "playwright-core";

const root = process.cwd();
const out = resolve(process.env.WARP_PROTOTYPE_SEARCH_QA_OUTPUT || "/tmp/yautja-prototype-search-v10-browser");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const gitOid = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
// The admission helper is prepared in a separate process before Chromium. Its
// native campaign/compiler cache need not coexist with the browser renderer.
const parentPreparationPath = resolve(out, "parent-preparation.json");
const prepareParent = `
import {readFileSync,writeFileSync} from 'node:fs';
import {homeworldSceneSsrV78} from './tests/helpers/homeworld-scene-ssr-v78.mjs';
const supplied = process.argv[2];
const admission = supplied ? null : await import('./tests/helpers/warp-prototype-search-campaign-v10.mjs');
const save = supplied ? JSON.parse(readFileSync(supplied,'utf8')) : admission.prototypeSearchSessionV10().roundtrip();
const qa = admission?.prototypeSearchQaV10 ?? homeworldSceneSsrV78();
const owned = qa.load('app/game/systems/shipReceiptV161.ts').shipReceiptV161(save).receipt;
if (!owned) throw Error('Parent admission has no native hull receipt');
const html = qa.render('app/game/HunterRigPreview.tsx',{appearance:save.appearance,armorId:save.loadout.armorId,
  weaponIds:save.loadout.weaponIds,gearIds:save.loadout.gearIds,size:64,facing:1}).replaceAll('&quot;','"').replaceAll('&#x27;',"'");
const images = new Set(['public/game/warp-universe/20261109/200_module_salle_avatar_fond.png',
  'public'+qa.load('app/game/shipCatalogue.ts').shipTopAssetPath(owned.shipId)]);
for (const match of html.matchAll(/\\/game\\/[^\\s"'<>);]+/g)) images.add('public'+match[0]);
writeFileSync(process.argv[1],JSON.stringify({save,assets:[...images],shipId:owned.shipId,
  source:supplied?'supplied importable campaign':'prototypeSearchSessionV10().roundtrip()'}));
`;
execFileSync(process.execPath, ["--input-type=module", "-e", prepareParent, parentPreparationPath,
  process.env.WARP_PROTOTYPE_SEARCH_PARENT_SAVE || ""], { timeout: 90000, maxBuffer: 1024 * 1024,
  env: { ...process.env, NODE_OPTIONS: process.env.WARP_PROTOTYPE_SEARCH_PARENT_SAVE ? "--max-old-space-size=384" : "--max-old-space-size=1024" } });
const parentPreparation = JSON.parse(await readFile(parentPreparationPath, "utf8"));
const parentCampaignBytes = JSON.stringify(parentPreparation.save);
const selected = [...new Set(["public/game/backgrounds/v11/systems/system-oseris.webp", "public/game/ships/v14/avpr-scout-ship-top.webp", ...parentPreparation.assets])];
const tracked = execFileSync("git", ["ls-tree", "-r", "HEAD", "--", ...selected], { encoding: "utf8" }).trim()
  .split("\n").filter(Boolean).map(line => { const [meta, path] = line.split("\t"); return { path, gitBlob: meta.split(/\s+/)[2] }; });
assert.equal(tracked.length, selected.length, "all original scene and parent images are tracked");
assert.ok(selected.length < 100, "bounded parent hunter resources");
let materializedBytes = 0;
const assets = [];
for (const row of tracked) {
  if (!existsSync(row.path) && process.env.WARP_PROTOTYPE_SEARCH_QA_FETCH_ASSETS === "1") {
    const bytes = execFileSync("git", ["show", "HEAD:" + row.path], { maxBuffer: 8 * 1024 * 1024, timeout: 15000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
    materializedBytes += bytes.length; assert.ok(materializedBytes < 40 * 1024 * 1024, "bounded asset materialization");
    assert.equal(gitOid(bytes), row.gitBlob);
    await mkdir(dirname(row.path), { recursive: true }); await writeFile(row.path, bytes);
  }
  assert.ok(existsSync(row.path), "Missing original navigation image: " + row.path);
  const bytes = await readFile(row.path); assert.equal(gitOid(bytes), row.gitBlob);
  assets.push({ ...row, bytes: bytes.length, sha256: sha(bytes) });
}
const bundleDirectory = "/tmp/warp-prototype-search-v10-bundle";
const bundle = await build({ entryPoints: ["tests/browser/warp-prototype-search-v10.fixture.tsx"], bundle: true, splitting: true,
  write: false, minify: true, format: "esm", platform: "browser", jsx: "automatic", metafile: true,
  loader: { ".css": "local-css" }, external: ["/game/*"], define: { "process.env.NODE_ENV": '"production"' },
  outdir: bundleDirectory, logLevel: "silent" });
stopEsbuild();
const js = bundle.outputFiles.find(file => file.path.endsWith("/warp-prototype-search-v10.fixture.js")).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith("/warp-prototype-search-v10.fixture.css")).contents;
const bundleFiles = new Map(bundle.outputFiles.map(file => [file.path.slice(bundleDirectory.length), file.contents]));
const globals = (await postcss([tailwindcss()]).process(await readFile("app/globals.css", "utf8"), { from: resolve("app/globals.css") })).css;
const inputs = [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "scripts/qa-warp-prototype-search-v10.mjs", "app/globals.css", "tests/helpers/warp-prototype-search-campaign-v10.mjs",
  "tests/helpers/warp-prototype-campaign-v9.mjs"])];
const hashes = async () => Object.fromEntries(await Promise.all(inputs.map(async path => [path, sha(await readFile(path))])));
const sourceHashes = await hashes(), checks = [], captures = [], missingRequests = [], pageErrors = [], loadedImages = new Set();
const report = { status: "running", startedAt: new Date().toISOString(),
  scope: "Production WarpPrototypeSearchSceneV10 played with native keyboard and touch controls, real galaxyFlight steps, OR-7 and V10 reducers. The isolated scene fixture admits rank/hull/location and writes its test journal. A separate mode mounts the actual WarpEpochsPanelV165 around an importable campaign from the native helper, retaining its scene DOM across start, flight, suspension, return and report. Its onPersist still writes only a fixture localStorage key. The real campaign writer, route travel into Oseris, GameClient navigation, boarding, duel and terminal BB-E2 inheritance are outside this browser recipe.",
  sourceHashes, bundleSha256: sha(js), globalCssSha256: sha(globals),
  bundleFiles: Object.fromEntries([...bundleFiles].map(([path, bytes]) => [path, { bytes: bytes.length, sha256: sha(bytes) }])),
  parentCampaign: { bytes: Buffer.byteLength(parentCampaignBytes), sha256: sha(parentCampaignBytes), shipId: parentPreparation.shipId, source: parentPreparation.source },
  checks, captures, missingRequests, pageErrors, assets };
const shell = '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sortie orbitale de Saal · V10</title><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/app.css"><style>body{margin:0;padding:20px;background:#061217;color:#dce9e4;font-family:Arial,sans-serif}.qa-search-page{max-width:1060px;margin:auto}.qa-search-page>header{margin-bottom:18px}.qa-search-page>header p{font-size:12px;line-height:1.6;color:#9db8b5;max-width:85ch;margin:8px 0}.qa-search-page>header h1{font-size:27px;margin:8px 0}.qa-tools{margin-bottom:18px;color:#a7bdb7;font-size:11px}.qa-tools>div{display:flex;flex-wrap:wrap;gap:6px;padding:10px 0}.qa-tools button{background:#1c3035;border:1px solid #59736c;color:#dce5dc;padding:8px;min-height:42px;border-radius:4px}.qa-observer{margin-top:16px;font-size:10px;color:#83a3a0}.qa-observer output{display:block;overflow-wrap:anywhere;max-height:180px;overflow:auto}summary{cursor:pointer}@media(max-width:480px){body{padding:10px}.qa-search-page>header h1{font-size:23px}}</style><div id="root"></div><script type="module" src="/app.js"></script></html>';
const publicRoot = resolve(root, "public");
const mime = { ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const bundled = bundleFiles.get(path);
  const payload = path === "/" ? ["text/html", shell] : path === "/app.js" ? ["application/javascript", js]
    : path === "/app.css" ? ["text/css", css] : path === "/global.css" ? ["text/css", globals]
    : path === "/parent-campaign.json" ? ["application/json", parentCampaignBytes]
    : bundled ? [path.endsWith(".css") ? "text/css" : "application/javascript", bundled] : null;
  if (payload) { response.writeHead(200, { "content-type": payload[0] }); response.end(payload[1]); return; }
  if (path === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(path));
  if (file.startsWith(publicRoot + "/") && existsSync(file)) {
    response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" }); response.end(await readFile(file));
    if (/\.(png|webp|svg)$/.test(file)) loadedImages.add("public" + path);
    return;
  }
  missingRequests.push(path); response.writeHead(404); response.end();
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const check = (name, value, detail) => { assert.ok(value, name); checks.push({ name, passed: true, ...(detail === undefined ? {} : { detail }) }); };
const record = async page => JSON.parse(await page.locator("[data-qa-record]").textContent());
const rootSelector = "[data-warp-search-v10]";
async function enabled(page, selector, timeout = 25000) {
  await page.waitForFunction(selector => { const node = document.querySelector(selector); return node && !node.disabled; }, selector, { timeout });
}
/** Holds a key for at least 550 ms, and until the slow machines have drawn its effect on the flight. */
async function hold(page, key, shown, than = 0) {
  await page.keyboard.down(key); await page.waitForTimeout(550);
  await page.waitForFunction(([shown, than]) => { const { position, velocity } = JSON.parse(document.querySelector("[data-qa-record]").textContent).flight;
    return shown === "moves" ? position.x > 12 && velocity.x > 0 : Math.hypot(velocity.x, velocity.y) < than; }, [shown, than], { timeout: 10000 }).catch(() => {});
  await page.keyboard.up(key);
}
async function stopped(page) { await page.locator('[data-warp-search-running="false"]').waitFor(); }
async function capture(page, name) {
  assert.ok(captures.length < 4, "bounded screenshot count");
  const path = name + ".png";
  const bounds = await page.locator(rootSelector).boundingBox();
  try { await page.locator(rootSelector).screenshot({ path: resolve(out, path) }); }
  catch (error) {
    report.captureFailure = { name, bounds, dimensions: await page.evaluate(() => ({
      width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight, devicePixelRatio,
    })) };
    throw error;
  }
  const bytes = await readFile(resolve(out, path)); captures.push({ path, bytes: bytes.length, sha256: sha(bytes) });
}
let browser;
async function launchBrowser() {
  return chromium.launch({ executablePath: process.env.WARP_PROTOTYPE_SEARCH_QA_BROWSER ||
    (existsSync("/tmp/chromium") ? "/tmp/chromium" : chromium.executablePath()), headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
}
try {
  const url = "http://127.0.0.1:" + server.address().port + "/";
  for (const viewport of [{ name: "desktop", width: 1320, height: 1100, touch: false }, { name: "mobile", width: 390, height: 844, touch: true }]) {
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.touch, hasTouch: viewport.touch, reducedMotion: "reduce" });
    const page = await context.newPage(); page.on("pageerror", error => pageErrors.push(String(error)));
    const click = async selector => viewport.touch ? page.locator(selector).tap() : page.locator(selector).click();
    const pause = async () => { if (await page.locator("[data-warp-search-pause]").count()) await click("[data-warp-search-pause]"); await stopped(page); };
    const resume = async () => { await click("[data-warp-search-resume]"); await page.locator('[data-warp-search-running="true"]').waitFor(); };
    const tools = async () => { await page.locator(".qa-tools").evaluate(element => { element.open = true; }); };
    await page.goto(url); await page.locator('[data-warp-search-start="council"]').waitFor();
    check(viewport.name + ": no unseen contact is drawn", await page.locator('[data-warp-search-target="source"]').count() === 0);
    await click('[data-warp-search-start="' + (viewport.touch ? "independent" : "council") + '"]');
    await page.locator("[data-warp-search-map]").waitFor();
    check(viewport.name + ": starts at the physical entry", (await record(page)).flight.position.x === 12 && (await record(page)).flight.position.y === 80);
    check(viewport.name + ": remote sensor actions stay unavailable", await page.locator('[data-warp-search-inspect="echo"]').isDisabled());
    if (!viewport.touch) {
      await page.locator("[data-warp-search-map]").focus(); await page.keyboard.press("e");
      check("desktop: keyboard sensor command at range reads no clue", !(await record(page)).echoCleared);
      await hold(page, "ArrowRight", "moves");
      const moving = await record(page);
      check("desktop: held keyboard thrust changes native position and velocity", moving.flight.position.x > 12 && moving.flight.velocity.x > 0);
      await hold(page, " ", "slows", Math.hypot(moving.flight.velocity.x, moving.flight.velocity.y));
      const braked = await record(page);
      check("desktop: braking dissipates inertia without resetting position", braked.flight.position.x >= moving.flight.position.x &&
        Math.hypot(braked.flight.velocity.x, braked.flight.velocity.y) < Math.hypot(moving.flight.velocity.x, moving.flight.velocity.y));
    } else {
      const node = page.locator('[data-warp-search-thrust="right"]'); await node.tap();
      check("mobile: tap thrust moves the actual ship", (await record(page)).flight.position.x > 12);
    }
    await pause(); const paused = await record(page);
    await page.locator("[data-warp-search-map]").focus(); await page.keyboard.press("ArrowUp"); await page.waitForTimeout(600);
    check(viewport.name + ": pause freezes both flight and source clock", JSON.stringify(await record(page)) === JSON.stringify(paused));
    check(viewport.name + ": paused touch controls are disabled", await page.locator('[data-warp-search-thrust="up"]').isDisabled());
    await page.reload(); await page.locator("[data-warp-search-resume]").waitFor();
    check(viewport.name + ": reload restores exact position, inertia and tick without autorun", JSON.stringify(await record(page)) === JSON.stringify(paused) &&
      await page.locator(rootSelector).getAttribute("data-warp-search-running") === "false");

    if (viewport.touch) {
      await tools();
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      const refused = await record(page); await page.waitForTimeout(500);
      check("mobile: refusal before write retains the confirmed native state", JSON.stringify(refused) === JSON.stringify(paused) &&
        JSON.stringify(await record(page)) === JSON.stringify(refused));
      check("mobile: failed write freezes all pilot controls", await page.locator('[data-warp-search-thrust="right"]').isDisabled());
      await click("[data-warp-search-retry]");
      check("mobile: exact retry advances only its one native tick", (await record(page)).tick === refused.tick + 1 && (await record(page)).revision === refused.revision + 1);
      await stopped(page);
      const beforeReadback = await record(page);
      await click("[data-qa-refuse-after]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      check("mobile: failed readback keeps the last confirmed UI", JSON.stringify(await record(page)) === JSON.stringify(beforeReadback));
      const writes = Number(await page.locator("main").getAttribute("data-qa-writes"));
      await click("[data-warp-search-retry]");
      check("mobile: retry after durable write does not write or simulate twice", (await record(page)).tick === beforeReadback.tick + 1 &&
        Number(await page.locator("main").getAttribute("data-qa-writes")) === writes);
      await stopped(page);
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      const beforeReorderedRetry = await record(page);
      await click("[data-qa-reorder]");
      check("mobile: reordered nested keys preserve the pending journal identity", await page.locator("[data-warp-search-retry]").count() === 1 &&
        await page.locator("[data-warp-search-reconcile]").count() === 0);
      await click("[data-warp-search-retry]"); await stopped(page);
      check("mobile: retry after equivalent JSON reordering advances exactly once", (await record(page)).tick === beforeReorderedRetry.tick + 1 &&
        (await record(page)).revision === beforeReorderedRetry.revision + 1);
      await resume(); await click("[data-qa-reorder]");
      const reorderedTick = (await record(page)).tick;
      await page.waitForFunction(tick => Number(document.querySelector("[data-warp-search-v10]").dataset.warpSearchTick) > tick, reorderedTick);
      check("mobile: equivalent reordered JSON does not pause live flight", await page.locator(rootSelector).getAttribute("data-warp-search-running") === "true");
      await click("[data-qa-alternate-revision]"); await stopped(page);
      const alternateFlight = await record(page), liveFork = JSON.parse(await page.locator("main").getAttribute("data-qa-fork"));
      await page.waitForTimeout(400);
      check("mobile: a different native history at the same revision stops live flight", liveFork.beforeRevision === liveFork.afterRevision &&
        !liveFork.samePosition && JSON.stringify(await record(page)) === JSON.stringify(alternateFlight));
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      await click("[data-qa-alternate-revision]"); await page.locator("[data-warp-search-reconcile]").waitFor();
      const alternatePending = await record(page), pendingFork = JSON.parse(await page.locator("main").getAttribute("data-qa-fork"));
      await click("[data-warp-search-reconcile]");
      check("mobile: a pending order cannot move another history with the same revision", pendingFork.beforeRevision === pendingFork.afterRevision &&
        !pendingFork.samePosition && JSON.stringify(await record(page)) === JSON.stringify(alternatePending) && await page.locator("[data-warp-search-retry]").count() === 0);
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      await click("[data-qa-advance-elsewhere]"); const foreign = await record(page);
      await page.locator("[data-warp-search-reconcile]").waitFor(); await click("[data-warp-search-reconcile]");
      check("mobile: a newer journal discards the old local order without replay", JSON.stringify(await record(page)) === JSON.stringify(foreign));
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      await click("[data-qa-restore-start]"); await click("[data-warp-search-reconcile]");
      check("mobile: restoring an older revision also releases the local order", (await record(page)).revision === 1 && await page.locator("[data-warp-search-retry]").count() === 0);
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      await click("[data-qa-remove-record]"); await click("[data-warp-search-reconcile]");
      check("mobile: null archive cannot receive the former pending command", await record(page) === null);
      await click('[data-warp-search-start="council"]'); await pause();
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      await click("[data-qa-switch-hull]"); await click("[data-warp-search-reconcile]");
      check("mobile: changing hull does not replay the pending command", await record(page) === null);
      await click('[data-warp-search-start="council"]'); await pause();
      await click("[data-qa-refuse-before]"); await resume(); await page.locator("[data-warp-search-retry]").waitFor();
      await click("[data-qa-switch-owner]"); await click("[data-warp-search-reconcile]");
      check("mobile: changing owner does not replay the pending command", await record(page) === null);
      await click("[data-qa-future]"); await page.locator('[data-warp-search-v10="protected"]').waitFor();
      check("mobile: future record stays visible as protected", (await record(page)).version === 11 && await page.locator("[data-warp-search-map]").count() === 0);
      await click("[data-qa-invalid]");
      check("mobile: fabricated position cannot become a scene", await page.locator('[data-warp-search-v10="protected"]').count() === 1 && await page.locator("[data-warp-search-map]").count() === 0);
      await click("[data-qa-reset]"); await click('[data-warp-search-start="independent"]');
      await click("[data-qa-future]"); await page.locator('[data-warp-search-v10="protected"]').waitFor();
      await click("[data-qa-restore-protected]"); await stopped(page); const restoredProtected = await record(page);
      await page.waitForTimeout(350);
      check("mobile: restoring the exact pre-protection archive requires explicit resume", JSON.stringify(await record(page)) === JSON.stringify(restoredProtected) &&
        await page.locator("[data-warp-search-resume]").isEnabled());
      await resume();
      await click("[data-qa-suspend]"); await stopped(page); const suspended = await record(page); await page.waitForTimeout(450);
      check("mobile: parent suspension freezes the simulation", JSON.stringify(await record(page)) === JSON.stringify(suspended));
      await click("[data-qa-suspend]"); await stopped(page); await page.waitForTimeout(350);
      check("mobile: closing the overlay requires explicit flight resume", JSON.stringify(await record(page)) === JSON.stringify(suspended));
      await click("[data-qa-block]");
      check("mobile: concurrent campaign activity disables resumption", await page.locator("[data-warp-search-resume]").isDisabled());
      await click("[data-qa-block]");
      await resume(); await click("[data-qa-block]"); await stopped(page);
      const activityPaused = await record(page);
      await click("[data-qa-block]"); await page.waitForTimeout(350);
      check("mobile: clearing another activity does not restart the former controller", JSON.stringify(await record(page)) === JSON.stringify(activityPaused) &&
        await page.locator("[data-warp-search-resume]").isEnabled());
      await page.locator(".qa-tools").evaluate(element => { element.open = false; });
    }
    await resume();
    await click('[data-warp-search-plot="echo"]');
    const plotted = await record(page);
    check(viewport.name + ": plotting retains a physical distance to the target", Math.hypot(plotted.flight.position.x - 34, plotted.flight.position.y - 30) > 20);
    if (!viewport.touch) {
      await page.locator("[data-warp-search-map]").focus(); await page.keyboard.press(" ");
      check("desktop: brake cancels an automatic course", (await record(page)).flight.mode === "manual");
      await page.keyboard.down(" "); await page.locator('[data-warp-search-plot="echo"]').focus(); await page.keyboard.up(" ");
      await click('[data-warp-search-plot="echo"]');
      await page.waitForTimeout(350);
      check("desktop: leaving keyboard focus releases a held brake", (await record(page)).flight.mode === "autopilot");
    }
    await enabled(page, '[data-warp-search-inspect="echo"]');
    check(viewport.name + ": echo needs a slow real approach", Math.hypot((await record(page)).flight.position.x - 34, (await record(page)).flight.position.y - 30) <= 5 &&
      Number(await page.locator(rootSelector).getAttribute("data-warp-search-speed")) <= 2);
    await click('[data-warp-search-inspect="echo"]');
    check(viewport.name + ": mineral reflection unlocks the beacon, not the hidden source", (await record(page)).echoCleared &&
      await page.locator('[data-warp-search-target="beacon"]').count() === 1 && await page.locator('[data-warp-search-target="source"]').count() === 0);
    if (!viewport.touch) await capture(page, "desktop-mineral-echo");
    await click('[data-warp-search-plot="beacon"]'); await enabled(page, '[data-warp-search-inspect="beacon"]');
    await click('[data-warp-search-inspect="beacon"]');
    check(viewport.name + ": recovered memory reveals the mobile sensor contact", (await record(page)).beaconRecovered &&
      await page.locator('[data-warp-search-target="source"]').count() === 1);
    await click('[data-warp-search-plot="source"]'); await enabled(page, '[data-warp-search-inspect="source"]');
    const targetBefore = await page.locator('[data-warp-search-target="source"]').getAttribute("style");
    const sampleCount = viewport.touch ? 3 : 2;
    for (let index = 0; index < sampleCount; index++) {
      await enabled(page, '[data-warp-search-inspect="source"]'); await click('[data-warp-search-inspect="source"]');
      check(viewport.name + ": native sample " + (index + 1) + " is retained", (await record(page)).sourceSamples.length === index + 1);
      if (index < sampleCount - 1) check(viewport.name + ": another sample waits for time and a new observation point", await page.locator('[data-warp-search-inspect="source"]').isDisabled());
    }
    check(viewport.name + ": source position evolves during confirmed flight", await page.locator('[data-warp-search-target="source"]').getAttribute("style") !== targetBefore);
    await enabled(page, "[data-warp-search-hold]"); await click("[data-warp-search-hold]");
    await page.locator('[data-warp-search-approach="held"]').waitFor({ timeout: 20000 });
    const rendezvous = await record(page);
    check(viewport.name + ": rendezvous follows eight stable native ticks", rendezvous.approachHeld && rendezvous.holdTicks === 8 && !!rendezvous.approachReceipt);
    check(viewport.name + ": remote report remains impossible", await page.locator("[data-warp-search-report]").isDisabled());
    await pause();
    const projection = await page.locator("[data-warp-search-map]").evaluate(element => {
      const map = element.getBoundingClientRect(), hull = element.querySelector("[data-warp-search-ship]"), box = hull.getBoundingClientRect();
      const root = element.closest("[data-warp-search-v10]");
      return { x: box.x + box.width / 2 - map.x - element.clientLeft, y: box.y + box.height / 2 - map.y - element.clientTop,
        expectedX: Number(root.dataset.warpSearchX) * element.clientWidth / 100,
        expectedY: Number(root.dataset.warpSearchY) * element.clientHeight / 100,
        images: [...element.querySelectorAll("img")].map(image => ({ src: image.getAttribute("src"), width: image.naturalWidth, height: image.naturalHeight })),
        touchTargets: [...document.querySelectorAll("[data-warp-search-thrust], [data-warp-search-brake]")].map(button => {
          const bounds = button.getBoundingClientRect(); return { width: bounds.width, height: bounds.height };
        }) };
    });
    check(viewport.name + ": visible ship center matches the native saved coordinate", Math.abs(projection.x - projection.expectedX) < 2 && Math.abs(projection.y - projection.expectedY) < 2, projection);
    check(viewport.name + ": original hull and Oseris images decode", projection.images.length === 2 && projection.images.every(image => image.width > 0 && image.height > 0));
    check(viewport.name + ": touch controls retain usable hit areas", projection.touchTargets.every(button => button.width >= 42 && button.height >= 44));
    check(viewport.name + ": scene has no horizontal page overflow", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await capture(page, viewport.name + "-confirmed-rendezvous");
    const stoppedContact = await record(page); await page.reload(); await page.locator("[data-warp-search-resume]").waitFor();
    check(viewport.name + ": the mobile contact and approach receipt survive reload", JSON.stringify(await record(page)) === JSON.stringify(stoppedContact));
    await resume(); const departure = await record(page); await click("[data-warp-search-return]");
    const returning = await record(page);
    check(viewport.name + ": return command does not teleport to the entry", returning.phase === "returning" &&
      Math.hypot(returning.flight.position.x - departure.flight.position.x, returning.flight.position.y - departure.flight.position.y) < 5 &&
      Math.hypot(returning.flight.position.x - 12, returning.flight.position.y - 80) > 20);
    await enabled(page, "[data-warp-search-report]"); await click("[data-warp-search-report]");
    await page.locator('[data-warp-search-conclusion="complete"]').waitFor();
    const complete = await record(page);
    check(viewport.name + ": a complete report retains the physical return", complete.tick > returning.tick &&
      Math.hypot(complete.flight.position.x - 12, complete.flight.position.y - 80) <= 3 && complete.outcome === "complete");
    check(viewport.name + ": a completed sortie cannot restart", await page.locator("[data-warp-search-start]").count() === 0);
    await page.reload(); await page.locator('[data-warp-search-conclusion="complete"]').waitFor();
    check(viewport.name + ": final report survives reload exactly", JSON.stringify(await record(page)) === JSON.stringify(complete));
    if (viewport.touch) await capture(page, "mobile-returned-report");
    console.log(JSON.stringify({ phase: viewport.name, checks: checks.length, revision: complete.revision, ticks: complete.tick }));
    await context.close(); await browser.close(); browser = null;
  }
  browser = await launchBrowser();
  const parentContext = await browser.newContext({ viewport: { width: 1320, height: 1100 }, reducedMotion: "reduce" });
  const parentPage = await parentContext.newPage(); parentPage.on("pageerror", error => pageErrors.push(String(error)));
  await parentPage.goto(url + "?mode=parent"); await parentPage.locator('[data-warp-search-start="council"]').waitFor();
  const originalScene = await parentPage.locator(rootSelector).elementHandle();
  const sameScene = () => originalScene.evaluate(element => element.isConnected && element === document.querySelector("[data-warp-search-v10]"));
  const initialWarp = JSON.parse(await parentPage.locator("[data-qa-parent-warp]").textContent());
  await parentPage.locator('[data-warp-search-start="council"]').click();
  await parentPage.locator('[data-warp-search-running="true"]').waitFor();
  check("parent: start keeps the same mounted scene and live controller", await sameScene());
  check("parent: other Warp scene controls disappear during the sortie", await parentPage.locator("[data-warp-common-scene]").count() === 0 &&
    await parentPage.locator("[data-warp-prototype-v9]").count() === 0);
  check("parent: the native owned hull is the displayed ship", await parentPage.locator("[data-warp-search-ship]").getAttribute("data-warp-search-ship") === parentPreparation.shipId);
  await parentPage.locator("[data-warp-search-map]").focus(); await parentPage.keyboard.down("ArrowRight");
  await parentPage.waitForTimeout(650); await parentPage.keyboard.up("ArrowRight");
  check("parent: keyboard flight reaches the actual Warp record", (await record(parentPage)).flight.position.x > 12 && await sameScene());
  await parentPage.locator("[data-warp-search-pause]").click(); const parentPaused = await record(parentPage);
  await parentPage.waitForTimeout(400);
  check("parent: paused record stays exact in its retained scene", JSON.stringify(await record(parentPage)) === JSON.stringify(parentPaused) && await sameScene());
  await parentPage.locator("[data-warp-search-resume]").click();
  await parentPage.locator("[data-qa-parent-suspend]").click(); await stopped(parentPage); const overlayPaused = await record(parentPage);
  await parentPage.locator("[data-qa-parent-suspend]").click(); await parentPage.waitForTimeout(400);
  check("parent: closing settings does not remount or restart flight", JSON.stringify(await record(parentPage)) === JSON.stringify(overlayPaused) && await sameScene() &&
    await parentPage.locator("[data-warp-search-resume]").isEnabled());
  await parentPage.locator("[data-warp-search-resume]").click();
  await parentPage.locator("[data-warp-search-return]").click(); const parentReturning = await record(parentPage);
  await enabled(parentPage, "[data-warp-search-report]"); await parentPage.locator("[data-warp-search-report]").click();
  await parentPage.locator('[data-warp-search-conclusion="withdrawn"]').waitFor();
  const parentReported = await record(parentPage);
  check("parent: return and withdrawal report retain the same scene", await sameScene() && parentReported.phase === "reported" &&
    parentReported.tick > parentReturning.tick && Math.hypot(parentReported.flight.position.x - 12, parentReported.flight.position.y - 80) <= 3);
  const finalWarp = JSON.parse(await parentPage.locator("[data-qa-parent-warp]").textContent());
  delete finalWarp.prototypeSearchV10;
  check("parent: existing OR-7 and other Warp fields survive the sortie", JSON.stringify(finalWarp) === JSON.stringify(initialWarp));
  check("parent: ordinary Warp controls return after the physical report", await parentPage.locator("[data-warp-common-scene]").count() === 1);
  await parentPage.reload(); await parentPage.locator('[data-warp-search-conclusion="withdrawn"]').waitFor();
  check("parent: the reported withdrawal survives reload", JSON.stringify(await record(parentPage)) === JSON.stringify(parentReported));
  await parentPage.locator('[data-warp-search-start="independent"]').click();
  await parentPage.locator('[data-warp-search-running="true"]').waitFor();
  check("parent: a later sortie starts explicitly in the same campaign", (await record(parentPage)).attempt === 2 && (await record(parentPage)).intent === "independent");
  await parentContext.close();
  check("no browser exception", pageErrors.length === 0, pageErrors);
  check("no missing resource", missingRequests.length === 0, missingRequests);
  check("all selected original scene and parent images were served", selected.every(path => loadedImages.has(path)));
  assert.deepEqual(await hashes(), sourceHashes, "qualification source files stayed unchanged");
  report.status = "passed";
} catch (error) {
  report.status = "failed"; report.failure = String(error?.stack ?? error); throw error;
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
  report.finishedAt = new Date().toISOString(); report.loadedImages = [...loadedImages].sort();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await writeFile(resolve(out, "assets.json"), JSON.stringify(assets, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: checks.length, captures: captures.length, output: out }));
}
