/** Comparative residency evidence, not an FPS benchmark or an OS crash diagnosis.
 * Reconstructed after the workspace loss. This file does not recreate lost reports. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readPublicAssetV252 } from "./lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const baselineCommit = "8cf71f8a";
const out = resolve(root, "production/freeroam-continuation-v252/bounded-galleries");
const startedAt = new Date().toISOString();
const scopes = ["measure", "interactions", "inventory", "profile"].filter(scope => process.argv.includes(`--${scope}-only`));
assert.ok(scopes.length <= 1, "Select at most one series");
const scope = scopes[0] ?? "all";
const modes = (scope !== "all" && scope !== "measure") || process.argv.includes("--current-only")
  ? ["current"] : ["baseline", "current"];
const reportName = scope === "all" || scope === "measure" ? "comparison-report.json" : `${scope}-report.json`;
const timestampedReport = reportName.replace(".json", `-${startedAt.replace(/[:.]/g, "-")}.json`);
const launchArgs = ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"];
const viewport = { width: 1440, height: 900 };
const sourceSha256 = Object.fromEntries([
  "app/game/ProducedArsenalSection.tsx", "app/game/ProducedArsenalSection.module.css",
  "app/game/HunterOfficialVariantArchiveV181.tsx", "app/game/HunterOfficialVariantArchiveV181.module.css",
  "app/game/HunterOfficialArsenalChoicesV251.tsx", "app/game/hunterOfficialArsenalLinksV251.ts",
  "app/game/data/producedArsenal.json", "tests/browser/bounded-gallery-v252.fixture.tsx",
  "scripts/qa-bounded-gallery-v252.mjs", "scripts/lib/read-public-asset-v252.mjs",
].map(path => [path, createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex")]));
const bundles = new Map(), missing = new Set(), errors = [], cleanupErrors = [], runs = [], results = [], network = new Map();
let activeRun, browser, page, cdp, failure, stage = "build", completed = false;
mkdirSync(out, { recursive: true });

function checkpoint() {
  const report = { status: failure ? "FAIL" : completed ? "PASS" : "RUNNING", startedAt, baselineCommit, scope,
    stage, failure, viewport, launchArgs, sourceSha256, runs, results, errors, cleanupErrors, missingLocalAssets: [...missing],
    baselineScope: "Historical gallery TSX/CSS only; both variants use the same current production catalogues, image bytes, save code and fixture. Each compared gallery starts in a fresh sequential Chromium process.",
    series: "Measurements, archive interactions and arsenal interactions have separate browser lifetimes. Exhaustive arsenal coverage is partitioned by real family filter, with a fresh browser for each family. No continuous full-catalogue cache stress pass is claimed.",
    measurements: "DOM images/nodes and decoded dimensions belong only to the mounted gallery. RGBA is width*height*4 per distinct decoded source, an estimate of one backing copy, not browser memory. RSS is sampled separately from Linux /proc for the Chromium process IDs. Response body bytes count image payloads served, not encoded wire overhead or browser memory.",
    limits: "Constrained gallery/component experiment with native images. No FPS or full-game performance measurement, and no operating-system cause attributed to V251 crashes. Browser caches may retain decoded images after DOM removal; unmounting removes the gallery's references, not a promise of immediate browser cache eviction. Earlier pre-outage reports are lost and are not recreated here.",
  };
  const json = JSON.stringify(report, null, 2) + "\n";
  writeFileSync(resolve(out, reportName), json);
  writeFileSync(resolve(out, timestampedReport), json);
}
function enter(next) { stage = next; checkpoint(); }
async function closeBrowser() {
  if (!browser) return;
  await browser.close();
  if (activeRun) activeRun.closed = true;
  browser = null; page = null; cdp = null;
  checkpoint();
}

const server = createServer((request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  const mode = pathname.split("/")[1], bundle = bundles.get(mode);
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Galeries bornées V252</title><link rel="stylesheet" href="/' + mode + '/fixture.css"><style>body{margin:0;padding:24px;background:#101816;color:#edf0e8;font:16px Arial}button,input,select{font:inherit}header button,.fixture-actions button{min-height:44px;padding:8px;color:inherit;background:#25342e;border:1px solid #79917f}a{color:#d6bd82}output[hidden]{display:none}</style></head><body><div id="root"></div><script src="/' + mode + '/fixture.js"></script></body></html>';
  const staticResponse = bundle && (pathname === `/${mode}` ? ["text/html", html]
    : pathname.endsWith("/fixture.js") ? ["text/javascript", bundle.js]
      : pathname.endsWith("/fixture.css") ? ["text/css", bundle.css] : null);
  if (staticResponse) { response.writeHead(200, { "Content-Type": staticResponse[0] + "; charset=utf-8" }); response.end(staticResponse[1]); return; }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const body = readPublicAssetV252(root, pathname);
  if (body) {
    if (/\.(png|webp|jpe?g)$/.test(pathname)) {
      const log = network.get(activeRun?.id) ?? [];
      log.push({ path: pathname, bodyBytes: body.length }); network.set(activeRun?.id, log);
    }
    response.writeHead(200, { "Content-Type": ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" })[extname(pathname)] ?? "application/octet-stream",
      "Content-Length": body.length, "Cache-Control": "public, max-age=3600" }); response.end(body);
  } else { missing.add(pathname); response.writeHead(404); response.end(); }
});

async function startBrowser(mode, scenario) {
  assert.equal(browser, null, "The prior browser must be closed before starting the next series");
  activeRun = { id: `${mode}:${scenario}`, mode, scenario, samples: [], closed: false };
  runs.push(activeRun); enter(`${activeRun.id}: launch`);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true, args: launchArgs });
  activeRun.browserVersion = browser.version();
  page = await browser.newPage({ viewport });
  page.setDefaultTimeout(60000);
  const runId = activeRun.id;
  page.on("pageerror", error => errors.push({ runId, error: String(error) }));
  cdp = await browser.newBrowserCDPSession();
  const archive = scenario.startsWith("archive");
  const query = archive ? `?screen=archive${scenario === "archive-profile-switch" ? "&profile-switch=1" : ""}` : "";
  await page.goto(`http://127.0.0.1:${server.address().port}/${mode}${query}`);
  await page.waitForSelector(archive ? "[data-hunter-official-parts-v181]" : "[data-produced-arsenal]");
  return JSON.parse(await page.locator("[data-gallery-expected-v252]").textContent());
}
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const state = async () => JSON.parse(await page.locator("[data-gallery-state-v252]").textContent());
const nextArsenal = () => page.getByRole("navigation", { name: "Pages des armes produites", exact: true }).getByRole("button", { name: "Page suivante" });
const nextArchive = () => page.getByRole("navigation", { name: "Pages des références officielles", exact: true }).getByRole("button", { name: "Page suivante" });
async function openArchive() {
  await page.locator('[data-gallery-screen="archive"]').click();
  await page.getByLabel("État graphique").selectOption("arsenal-model-v251");
  await settle();
}
// Decode only the requested mounted subset; never force the full catalogue eager.
async function decode(selector, limit = 12) {
  const images = page.locator(selector), count = Math.min(await images.count(), limit);
  for (let index = 0; index < count; index++) await images.nth(index).evaluate(async image => {
    image.loading = "eager"; await image.decode();
    if (!image.complete || !image.naturalWidth) throw new Error("Source image did not decode");
  });
  await settle();
}
async function sample(label) {
  const dom = await page.locator("[data-gallery-fixture-v252]").evaluate((element, label) => {
    const pictures = [...element.querySelectorAll("img")];
    const decoded = pictures.filter(image => image.complete && image.naturalWidth > 0);
    const unique = [...new Map(decoded.map(image => [image.currentSrc || image.src, image])).values()];
    return { label, nodes: element.querySelectorAll("*").length,
      cards: element.querySelectorAll("[data-produced-arsenal],[data-official-reference-v251]").length,
      imageNodes: pictures.length, decodedImageNodes: decoded.length, distinctDecodedSources: unique.length,
      decodedSourceIds: unique.map(image => image.dataset.producedAsset ?? image.dataset.officialArsenalAssetV251 ?? image.src),
      estimatedRgbaBytesOfMountedDecodedSources: unique.reduce((sum, image) => sum + image.naturalWidth * image.naturalHeight * 4, 0) };
  }, label);
  const info = await cdp.send("SystemInfo.getProcessInfo").catch(() => ({ processInfo: [] }));
  const processes = [...new Map(info.processInfo.map(process => [process.id, process])).values()].flatMap(process => {
    try {
      const text = readFileSync(`/proc/${process.id}/status`, "utf8");
      return [{ id: process.id, type: process.type, rssBytes: Number(text.match(/^VmRSS:\s+(\d+) kB$/m)?.[1] ?? 0) * 1024 }];
    } catch { return []; }
  });
  const sent = network.get(activeRun.id) ?? [];
  const value = { ...dom, browserProcesses: processes,
    measuredBrowserRssBytes: processes.length ? processes.reduce((sum, process) => sum + process.rssBytes, 0) : null,
    imageResponsesSent: sent.length, distinctImagePathsSent: new Set(sent.map(item => item.path)).size,
    imageResponseBodyBytesSent: sent.reduce((sum, item) => sum + item.bodyBytes, 0) };
  activeRun.samples.push(value); checkpoint(); return value;
}

try {
  checkpoint();
  for (const mode of modes) {
    const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/bounded-gallery-v252.fixture.tsx"],
      bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
      external: ["/game/*", "/assets/*"], outfile: "/tmp/bounded-gallery-v252.js", logLevel: "silent",
      plugins: mode === "baseline" ? [{ name: "historical-gallery-components", setup(builder) {
        builder.onLoad({ filter: /\/(?:ProducedArsenalSection|HunterOfficialVariantArchiveV181)\.(?:tsx|module\.css)$/ }, args => ({
          contents: execFileSync("git", ["show", `${baselineCommit}:${args.path.slice(root.length)}`], { cwd: root, encoding: "utf8" }),
          loader: args.path.endsWith(".tsx") ? "tsx" : "local-css", resolveDir: resolve(args.path, ".."),
        }));
      } }] : [],
    });
    bundles.set(mode, { js: bundle.outputFiles.find(file => file.path.endsWith(".js")).contents,
      css: bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents ?? "" });
  }
  await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
  browser = null;
  if (scope === "all" || scope === "measure") for (const mode of modes) {
    const expected = await startBrowser(mode, "arsenal-comparison");
    enter(`${activeRun.id}: first sources`);
    await decode("[data-produced-asset]", 12); const first = await sample("arsenal-first-12-requested-sources");
    enter(`${activeRun.id}: second batch`);
    if (mode === "baseline") await decode("[data-produced-asset]", 24);
    else {
      await nextArsenal().click(); await decode("[data-produced-asset]", 12);
      assert.equal(await page.locator(`[data-produced-arsenal="${expected.arsenal[0].id}"]`).count(), 0);
    }
    const second = await sample("arsenal-next-12-requested-sources");
    if (mode === "current") assert.ok([first, second].every(value => value.cards <= 12 && value.imageNodes <= 12));
    await closeBrowser();

    await startBrowser(mode, "archive-comparison");
    enter(`${activeRun.id}: first page`);
    await openArchive();
    await decode("[data-official-reference-v251]:nth-child(-n+12) [data-official-arsenal-asset-v251]", 24);
    await sample("archive-first-12-requested-references");
    const firstId = await page.locator("[data-official-reference-v251]").first().getAttribute("data-official-reference-v251");
    enter(`${activeRun.id}: next batch`);
    if (mode === "baseline") {
      await page.getByRole("button", { name: /^Voir les \d+ références suivantes$/ }).click();
      await decode("[data-official-reference-v251]:nth-child(-n+24) [data-official-arsenal-asset-v251]", 36);
    } else {
      await nextArchive().click(); await decode("[data-official-arsenal-asset-v251]", 24);
      assert.equal(await page.locator(`[data-official-reference-v251="${firstId}"]`).count(), 0);
    }
    const archive = await sample("archive-next-12-requested-references");
    if (mode === "current") assert.ok(archive.cards <= 12);
    await closeBrowser();
  }

  if (scope === "all" || scope === "interactions") {
    await startBrowser("current", "archive-interactions");
    const original = await state();
    enter(`${activeRun.id}: choose, filter, cancel and confirm`);
    await openArchive(); await nextArchive().click();
    await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill("Warrior");
    assert.equal(await page.locator("[data-hunter-official-parts-v181]").getAttribute("data-gallery-page"), "1");
    const flail = page.locator('[data-official-arsenal-model-v251="warrior-flail-neca"]').getByRole("button");
    await decode("[data-official-arsenal-asset-v251]", 12);
    await flail.click();
    assert.equal((await state()).preview.producedArsenalSelections["heavy-melee"], "warrior-flail-neca");
    assert.deepEqual((await state()).appearance, original.appearance);
    await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill("Hornhead");
    await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill("Warrior");
    assert.equal(await flail.isDisabled(), true);
    await page.locator("[data-gallery-cancel]").click();
    assert.deepEqual((await state()).preview, original.appearance);
    await flail.click(); await page.locator("[data-gallery-save]").click(); await page.reload();
    await page.waitForSelector("[data-hunter-official-parts-v181]");
    assert.equal((await state()).appearance.producedArsenalSelections["heavy-melee"], "warrior-flail-neca");
    assert.deepEqual((await state()).inventory, original.inventory);
    results.push("Archive filters reset pagination and remove former previews; draft selection survives filtering, cancel restores saved appearance, confirmation survives durable reload without changing inventory");
    await closeBrowser();

    await startBrowser("current", "arsenal-interactions");
    enter(`${activeRun.id}: inspect, filter and equip`);
    await nextArsenal().click();
    await page.getByRole("combobox", { name: /^Famille/ }).selectOption("rifle");
    assert.equal(await page.locator("[data-produced-gallery-v252]").getAttribute("data-gallery-page"), "1");
    await page.getByLabel("Rechercher un modèle", { exact: true }).fill("Emissary");
    const card = page.locator('[data-produced-arsenal="emissary-neca-rifle"]');
    await card.getByRole("button", { name: "Autre face" }).click();
    await decode("[data-produced-asset]", 12);
    const inspected = await card.locator("img").getAttribute("data-produced-asset");
    await page.getByLabel("Rechercher un modèle", { exact: true }).fill("absent-v252");
    assert.equal(await page.locator("[data-produced-arsenal]").count(), 0);
    assert.equal(await page.locator("[data-produced-gallery-v252] img").count(), 0);
    await page.getByLabel("Rechercher un modèle", { exact: true }).fill("Emissary");
    assert.equal(await card.locator("img").getAttribute("data-produced-asset"), inspected);
    await card.getByRole("button", { name: /^Équiper / }).click();
    assert.equal((await state()).appearance.producedArsenalSelections.rifle, "emissary-neca-rifle");
    await page.reload(); await page.waitForSelector("[data-produced-arsenal]");
    assert.equal((await state()).appearance.producedArsenalSelections.rifle, "emissary-neca-rifle");
    results.push("Family/search reset pagination, empty results remove source nodes, inspected views survive filtering, equip survives durable reload");
    enter(`${activeRun.id}: mobile and keyboard`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByLabel("Rechercher un modèle", { exact: true }).fill("Ahab");
    await decode("[data-produced-asset]", 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: resolve(out, "arsenal-mobile.png") });
    results.push("390 px mobile page retains filters and cards without horizontal overflow");
    await page.getByLabel("Rechercher un modèle", { exact: true }).fill("");
    const mobileNext = nextArsenal();
    await mobileNext.focus(); await mobileNext.press("Enter");
    assert.equal(await page.locator("[data-produced-gallery-v252]").getAttribute("data-gallery-page"), "2");
    assert.equal(await page.locator("[data-gallery-range-v252]").evaluate(element => document.activeElement === element), true);
    results.push("Keyboard navigation focuses the announced result range while keeping the page bounded");
    await closeBrowser();
  }

  if (scope === "all" || scope === "profile") {
    const expected = await startBrowser("current", "archive-profile-switch");
    enter(`${activeRun.id}: Feral page 2 to Assassin and back`);
    const original = await state();
    const feral = "feral-prey-screen", assassin = "assassin-upgrade-screen";
    assert.ok(expected.profiles[feral].length > 12 && expected.profiles[assassin].length <= 12);
    const chooseProfile = id => page.locator(`[data-gallery-profile-v252="${id}"]`).click();
    const visibleIds = () => page.locator("[data-official-reference-v251]").evaluateAll(cards => cards.map(card => card.dataset.officialReferenceV251));
    const pageNumber = () => page.locator("[data-hunter-official-parts-v181]").getAttribute("data-gallery-page");
    const profileFilter = () => page.getByRole("checkbox", { name: /^Pièces du profil/ });
    await chooseProfile(feral); await profileFilter().check(); await nextArchive().click();
    assert.equal(await pageNumber(), "2");
    assert.deepEqual(await visibleIds(), expected.profiles[feral].slice(12, 24));
    await chooseProfile(assassin);
    assert.equal(await pageNumber(), "1");
    assert.deepEqual(await visibleIds(), expected.profiles[assassin]);
    await chooseProfile(feral);
    assert.equal(await pageNumber(), "1", "returning to Feral must not revive its hidden second page");
    assert.deepEqual(await visibleIds(), expected.profiles[feral].slice(0, 12));
    assert.equal(await profileFilter().isChecked(), true);
    await page.getByLabel("Partie du Yautja").selectOption("biomask");
    await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill("Feral");
    const filteredFeral = await visibleIds();
    assert.ok(filteredFeral.length > 0);
    await chooseProfile(assassin); await chooseProfile(feral);
    assert.equal(await page.getByLabel("Partie du Yautja").inputValue(), "biomask");
    assert.equal(await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).inputValue(), "Feral");
    assert.deepEqual(await visibleIds(), filteredFeral);
    await page.getByLabel("Partie du Yautja").selectOption("all");
    await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill("");
    await profileFilter().uncheck(); await nextArchive().click();
    const unfilteredPage = await visibleIds();
    await chooseProfile(assassin);
    assert.equal(await pageNumber(), "2", "an inactive profile filter must not reset unrelated pages");
    assert.deepEqual(await visibleIds(), unfilteredPage);
    assert.deepEqual((await state()).appearance, original.appearance);
    results.push(`Profile-filter regression: Feral (${expected.profiles[feral].length}) page 2 -> Assassin (${expected.profiles[assassin].length}) -> Feral returns to page 1; other filters and saved appearance survive, and inactive profile filters do not reset unrelated pages`);
    await closeBrowser();
  }

  if (scope === "all" || scope === "inventory") {
    const expected = await startBrowser("current", "arsenal-family-index");
    await closeBrowser();
    const seen = new Set(), families = [...new Set(expected.arsenal.map(entry => entry.family))];
    for (const family of families) {
      await startBrowser("current", `arsenal-family-${family}`);
      enter(`${activeRun.id}: bounded source traversal`);
      await page.getByRole("combobox", { name: /^Famille/ }).selectOption(family);
      const visited = [];
      while (true) {
        await decode("[data-produced-asset]", 12);
        const cards = await page.locator("[data-produced-arsenal]").evaluateAll(cards => cards.map(card => {
          const image = card.querySelector("img");
          return { id: card.dataset.producedArsenal, asset: image.dataset.producedAsset,
            width: image.naturalWidth, height: image.naturalHeight,
            declaredWidth: Number(image.getAttribute("width")), declaredHeight: Number(image.getAttribute("height")) };
        }));
        assert.ok(cards.length > 0 && cards.length <= 12);
        for (const card of cards) {
          assert.ok(!seen.has(card.id), card.id); seen.add(card.id); visited.push(card.id);
          assert.equal(card.asset, expected.arsenal.find(entry => entry.id === card.id).asset);
          assert.equal(card.width, card.declaredWidth); assert.equal(card.height, card.declaredHeight);
        }
        await sample(`${family}-page-${Math.ceil(visited.length / 12)}`);
        const next = nextArsenal();
        if (!await next.count() || await next.isDisabled()) break;
        await next.click(); await settle();
        assert.equal(await page.locator(`[data-produced-arsenal="${cards[0].id}"]`).count(), 0);
      }
      assert.deepEqual(visited, expected.arsenal.filter(entry => entry.family === family).map(entry => entry.id));
      activeRun.visitedIds = visited;
      await closeBrowser();
    }
    assert.deepEqual([...seen].sort(), expected.arsenal.map(entry => entry.id).sort());
    results.push(`${seen.size} arsenal identities reached exactly once through ${families.length} real family filters and bounded pages; every default source decoded at native declared dimensions; a fresh browser per family limits this test's cache lifetime`);
  }
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
  stage = "completed"; completed = true;
} catch (error) {
  failure = error.stack ?? String(error); process.exitCode = 1;
} finally {
  checkpoint();
  try { await closeBrowser(); } catch (error) { cleanupErrors.push(String(error)); failure ??= `Browser cleanup: ${error}`; process.exitCode = 1; }
  await new Promise(done => server.close(done));
  checkpoint();
  console.log(JSON.stringify({ status: failure ? "FAIL" : "PASS", scope, stage, report: resolve(out, timestampedReport),
    browserRuns: runs.length, allBrowsersClosed: runs.every(run => run.closed), results, failure }, null, 2));
}
