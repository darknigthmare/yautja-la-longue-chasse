import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

/** Component/browser regression for the real developer catalogue and its real
 * Ahab and regional watch exercises. This fixture does not qualify Next routing or production CSS
 * chunking. No catalogue, React component, event handler or scene is replaced. */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "outputs/qa-dev-catalogue-completion-20261210");
const bundle = path.join(output, "bundle");
const publicRoot = path.resolve(process.env.DEV_CATALOGUE_PUBLIC_ROOT || path.join(root, "public"));
await fs.mkdir(bundle, { recursive: true });
const entry = path.join(output, "fixture.tsx");
await fs.writeFile(entry, `import { createRoot } from "react-dom/client";
import DevTravelClient from "../../app/dev/client";
createRoot(document.getElementById("root")!).render(<DevTravelClient />);
`);
const compilation = await build({ absWorkingDir: root, entryPoints: [entry], outdir: bundle,
  bundle: true, format: "esm", splitting: true, platform: "browser", jsx: "automatic",
  minify: true, metafile: true, logLevel: "silent", loader: { ".module.css": "local-css" },
  external: ["/game/*", "/assets/*"],
  define: { "process.env.NODE_ENV": JSON.stringify("production"), "process.env": "{}" },
  plugins: [{ name: "case-sensitive-biomask-modules", setup(builder) {
    // The existing game has both a TS catalogue and a TSX component whose
    // names differ by case. Resolve the authored module without substituting it.
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: path.resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});

const metadataBundle = await build({ absWorkingDir: root, stdin: {
  contents: 'export { DEV_RECENT_ADDITIONS } from "./app/dev/recent-additions"; export { DEV_WORKSTREAM_REVIEW } from "./app/dev/development-workstreams";',
  resolveDir: root, loader: "ts",
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const { DEV_RECENT_ADDITIONS: expectedEntries, DEV_WORKSTREAM_REVIEW: review } =
  await import("data:text/javascript;base64," + Buffer.from(metadataBundle.outputFiles[0].contents).toString("base64"));
const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
assert.match(sourceCommit, /^[a-f0-9]{40}$/);
assert.match(review.catalogueCommit, /^[a-f0-9]{40}$/);
if (process.env.DEV_CATALOGUE_SOURCE_COMMIT)
  assert.equal(sourceCommit, process.env.DEV_CATALOGUE_SOURCE_COMMIT, "Recipe must exercise the exact announced Git head");

const report = { sourceCommit, catalogueCommit: review.catalogueCommit, scope: "Actual DevTravelClient, CSS modules, Ahab and regional watch exercises in an esbuild component fixture; not a Next production or gameplay qualification.",
  checks: [], errors: [], missingAssets: [], httpErrors: [], storageWrites: [], captures: [],
  bundleBytes: Object.values(compilation.metafile.outputs).reduce((sum, item) => sum + item.bytes, 0),
  sources: [],
};
for (const name of ["app/dev/client.tsx", "app/dev/recent-additions.ts", "app/dev/recent-additions-panel.tsx",
  "app/dev/recent-additions.module.css", "app/dev/development-workstreams.ts", "app/dev/search.ts",
  "app/dev/updates.ts", "app/dev/exercise.tsx", "app/dev/regional-watch-exercise.tsx", "app/dev/regional-watch-exercise.module.css",
  "app/game/HomeworldRegionalWatchV86.tsx", "app/game/data/homeworldRegionalWatchArtV86.json",
  "app/game/systems/homeworldRegionalWatchArtV86.ts", "app/game/systems/homeworldRegionsV68.ts",
  "scripts/qa-dev-catalogue-browser-20261210.mjs"]) {
  const bytes = await fs.readFile(path.join(root, name));
  report.sources.push({ path: name, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
}

try {
  // Each added access retains the exact commit where its own document exists.
  // Fetch only missing commit/tree metadata; never materialize document bodies.
  const documents = [...new Set(expectedEntries.map(item => item.source))].sort();
  assert.equal(expectedEntries.length, 50);
  assert.equal(documents.length, 50, "Every access keeps its distinct production document");
  const byCommit = new Map();
  for (const item of expectedEntries) {
    const commit = item.sourceCommit ?? review.catalogueCommit;
    assert.match(commit, /^[a-f0-9]{40}$/);
    if (!byCommit.has(commit)) byCommit.set(commit, []);
    byCommit.get(commit).push(item.source);
  }
  const commits = [], entries = [];
  for (const [commit, sourcePaths] of byCommit) {
    let metadataFetched = false;
    try { execFileSync("git", ["cat-file", "-e", commit + "^{commit}"],
      { cwd: root, stdio: "ignore", env: { ...process.env, GIT_NO_LAZY_FETCH: "1" } }); }
    catch {
      execFileSync("git", ["fetch", "--no-tags", "--filter=blob:none", "--depth=1", "origin", commit],
        { cwd: root, stdio: "pipe", maxBuffer: 16 * 1024 * 1024, timeout: 60_000 });
      metadataFetched = true;
    }
    const pinned = [...sourcePaths].sort();
    const raw = execFileSync("git", ["ls-tree", "--full-tree", "-r", "-z", commit, "--", ...pinned],
      { cwd: root, encoding: "utf8", maxBuffer: 1024 * 1024 });
    const tree = new Map(raw.split("\0").filter(Boolean).map(line => {
      const tab = line.indexOf("\t"), [mode, type, blob] = line.slice(0, tab).split(" ");
      return [line.slice(tab + 1), { mode, type, blob }];
    }));
    for (const file of pinned) {
      const row = tree.get(file);
      assert.ok(row && row.type === "blob" && ["100644", "100755"].includes(row.mode),
        "Pinned source document missing or not regular: " + commit + ":" + file);
      entries.push({ path: file, commit, gitBlob: row.blob });
    }
    commits.push({ commit, files: pinned.length, metadataFetched });
  }
  report.sourceDocuments = { files: documents.length, commits,
    contentsRead: false, entries: entries.sort((a, b) => a.path.localeCompare(b.path)) };
} catch (error) {
  report.passed = false; report.failure = error.stack || String(error);
  await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  throw error;
}

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#10150f;font-family:Arial,sans-serif}*{box-sizing:border-box}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`;
const mime = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".wav": "audio/wav", ".mp3": "audio/mpeg" };
const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (["/dev", "/setup"].includes(pathname)) {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(pathname === "/dev" ? html : "<!doctype html><title>Storage setup</title>"); return;
  }
  const base = pathname.startsWith("/game/") || pathname.startsWith("/assets/") ? publicRoot : bundle;
  const file = path.resolve(base, "." + pathname);
  if (!file.startsWith(base + path.sep)) { response.writeHead(403); response.end(); return; }
  try { const bytes = await fs.readFile(file); response.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" }); response.end(bytes); }
  catch { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  await context.exposeBinding("__catalogueStorageWrite", (_source, event) => report.storageWrites.push(event));
  await context.addInitScript(() => {
    for (const method of ["setItem", "removeItem", "clear"]) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        if (location.pathname === "/dev") void window.__catalogueStorageWrite({ method, area: this === localStorage ? "local" : "session" });
        return Reflect.apply(original, this, args);
      };
    }
    const original = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      if (location.pathname === "/dev") void window.__catalogueStorageWrite({ method: "indexedDB.open" });
      return Reflect.apply(original, this, args);
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("response", response => {
    if (response.status() < 400) return;
    const path = new URL(response.url()).pathname;
    report.httpErrors.push({ path, status: response.status() });
    if (path.startsWith("/game/") || path.startsWith("/assets/")) report.missingAssets.push(path);
  });
  await page.goto(baseUrl + "/setup");
  await page.evaluate(() => { localStorage.setItem("catalogue-proof", "campaign-kept"); sessionStorage.setItem("catalogue-proof", "session-kept"); });
  await page.goto(baseUrl + "/dev");
  await page.locator('[data-dev-travel][data-dev-interactive="true"]').waitFor();
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 50);
  assert.equal(await page.locator("[data-dev-workstream]").count(), 23);
  report.checks.push("50 available entries and 23 dated source or composed checkpoints");
  for (const id of ["amengi-campaigns", "arsenal-articulated", "companion-departure", "predator-1987", "planetary-reconnaissance", "planetary-encounters-v4",
    "planetary-medicomp", "pack-justice", "pit-career", "village-duties-v87", "life-saal", "trophy-conservation", "canopy-guidance", "ocular-relay", "prosthetics"]) {
    const card = page.locator(`[data-dev-recent-card="${id}"]`);
    assert.equal(await card.locator('[data-access="campaign"]').count(), 1);
    assert.equal(await card.locator('a[href="/"]').count(), 1);
    assert.equal(await card.locator("[data-dev-recent-launch]").count(), 0);
  }
  const support = page.locator('[data-dev-recent-card="hunt-support-facilities"]');
  assert.equal(await support.locator('a[href="/"]').count(), 1);
  assert.equal(await support.locator('[data-dev-recent-launch="clan-voliere"]').count(), 1);
  const post = page.locator('[data-dev-recent-card="regional-watch"]');
  const compare = post.locator('[data-dev-recent-launch="dev-regional-watch"]');
  assert.equal(await post.locator('a[href="/"]').count(), 1);
  assert.equal(await compare.count(), 1);
  report.checks.push("Fifteen campaign guides and two dual-access guides keep a distinct campaign menu link");

  const cycleLab = page.locator('[data-dev-recent-card="biomask-cycle-lab"]');
  assert.equal(await cycleLab.locator('[data-access="lab"]').count(), 1);
  assert.equal(await cycleLab.locator('a[href="/dev/biomask-lifecycle"]').count(), 1);
  assert.equal(await cycleLab.locator("[data-dev-recent-launch]").count(), 0);
  await cycleLab.locator("summary").click();
  assert.equal(await cycleLab.locator('a').first().getAttribute("href"), `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${review.catalogueCommit}/docs/gameplay/biomask-lifecycle-v1.md`);
  report.checks.push("Existing cycle lab remains a separate workshop with a pinned source document");
  for (const id of ["residence-forge-visible", "tribunal-adjournment"]) {
    const card = page.locator('[data-dev-recent-card="' + id + '"]');
    assert.equal(await card.locator('[data-access="campaign"]').count(), 1);
    assert.equal(await card.locator('a[href="/"]').count(), 1);
    const checkpoint = page.locator('[data-dev-workstream="' + id + '"]');
    assert.match(await checkpoint.locator('[data-access="development"]').innerText(), /Présent dans ce candidat/);
    assert.equal(await checkpoint.locator("[data-dev-workstream-pr]").count(), 0);
  }
  const exactReferences = page.locator('[data-dev-recent-card="arsenal-reference-links-v263"]');
  assert.equal(await exactReferences.locator('[data-dev-recent-launch="dev-hunter-appearance"]').count(), 1);
  report.checks.push("Three composed lots expose real campaign or appearance access without invented PR links");

  const sourceLinks = await page.locator('[data-dev-recent-card] a[href^="https://github.com/darknigthmare/yautja-la-longue-chasse/blob/"]')
    .evaluateAll(elements => elements.map(element => element.getAttribute("href")).sort());
  assert.deepEqual(sourceLinks, expectedEntries.map(item =>
    `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${item.sourceCommit ?? review.catalogueCommit}/${item.source}`).sort());
  report.checks.push("All 50 rendered source links resolve at their exact source commit");
  for (const id of ["contact-radio-v1", "field-tool-service-v1"]) {
    const card = page.locator('[data-dev-recent-card="' + id + '"]');
    assert.equal(await card.locator('[data-access="campaign"]').count(), 1);
    assert.equal(await card.locator('a[href="/"]').count(), 1);
    assert.equal(await card.locator("[data-dev-recent-launch]").count(), 0);
    const checkpoint = page.locator('[data-dev-workstream="' + id + '"]');
    assert.match(await checkpoint.locator('[data-access="development"]').innerText(), /Présent dans ce candidat/);
  }
  const continuedReferences = page.locator('[data-dev-recent-card="arsenal-reference-links-v264"]');
  assert.equal(await continuedReferences.locator('[data-access="session"]').count(), 1);
  assert.equal(await continuedReferences.locator('[data-dev-recent-launch="dev-hunter-appearance"]').count(), 1);
  await continuedReferences.locator("summary").click();
  assert.match(await continuedReferences.locator("details").innerText(), /Exalted reste une référence seule/);
  assert.equal(await continuedReferences.locator('a[href$="/docs/clan-leader-right-wrist-v266.md"]').getAttribute("href"),
    `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${review.catalogueCommit}/docs/clan-leader-right-wrist-v266.md`);
  const continuedCheckpoint = page.locator('[data-dev-workstream="arsenal-reference-links-v264"]');
  assert.equal(await continuedCheckpoint.locator("[data-dev-workstream-link]").getAttribute("href"),
    "https://github.com/darknigthmare/yautja-la-longue-chasse/commit/67a26f2a5497ce3f5a810d02876358d5f003a810");
  assert.equal(await continuedCheckpoint.locator("[data-dev-workstream-pr]").getAttribute("href"),
    "https://github.com/darknigthmare/yautja-la-longue-chasse/pull/327");
  for (const query of ["V265 Witch", "V265 Lasershot", "V265 Viper droit", "V265 Viper gauche",
    "V265 Kwei", "V265 Cleopatra", "V265 Clan Leader"]) {
    await page.locator("[data-dev-recent-search]").fill(query);
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    assert.equal(await page.locator("[data-dev-workstream]").count(), 1);
    assert.equal(await continuedReferences.locator('[data-dev-recent-launch="dev-hunter-appearance"]').count(), 1);
  }
  await page.locator("[data-dev-recent-search]").fill("");
  for (const [query, access, id, source] of [
    ["Flaying poste V2", "campaign", "field-tool-service-v1", "docs/gameplay/field-tool-post-v2.md"],
    ["V266 poignet droit", "session", "arsenal-reference-links-v264", "docs/clan-leader-right-wrist-v266.md"],
  ]) {
    await page.locator("[data-dev-recent-search]").fill(query);
    await page.locator("[data-dev-recent-access]").selectOption(access);
    const card = page.locator('[data-dev-recent-card="' + id + '"]');
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    assert.equal(await page.locator("[data-dev-workstream]").count(), 0);
    assert.equal(await card.locator('[data-access="' + access + '"]').count(), 1);
    assert.equal(await card.locator('a[href$="/' + source + '"]').getAttribute("href"),
      `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${review.catalogueCommit}/${source}`);
    await page.locator("[data-dev-recent-access]").selectOption(access === "campaign" ? "session" : "campaign");
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
    assert.equal(await page.locator("[data-dev-workstream]").count(), 0);
    await page.locator("[data-dev-recent-access]").selectOption("all");
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    assert.equal(await page.locator("[data-dev-workstream]").count(), 1);
  }
  for (const query of ["Flaying V266", "V266 vaisseau personnel"]) {
    await page.locator("[data-dev-recent-search]").fill(query);
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
    assert.equal(await page.locator("[data-dev-workstream]").count(), 0);
  }
  await page.locator("[data-dev-recent-search]").fill("");
  report.checks.push("V2 posts and V266 wrist preserve their campaign and temporary scopes, reference guides and negative filters");

  await page.locator("[data-dev-recent-additions] h2").scrollIntoViewIfNeeded();
  await page.locator('[data-dev-recent-card="contact-radio-v1"]').evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(output, "catalogue-overview-desktop.png") });
  report.captures.push("catalogue-overview-desktop.png");

  for (const [query, id, instruction] of [
    ["carriere inscription disponibilite", "pit-career", "confirmation"],
    ["V87 escorte tri", "village-duties-v87", "coffret scellé"],
    ["SYS06-R1-03 accuse", "pack-justice", "Comparaître sur accusé"],
    ["SYS17 secteurs liaison", "contact-radio-v1", "retour de liaison"],
  ]) {
    await page.locator("[data-dev-recent-access]").selectOption("campaign");
    await page.locator("[data-dev-recent-search]").fill(query);
    const card = page.locator('[data-dev-recent-card="' + id + '"]');
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    await card.locator("summary").click();
    assert.ok((await card.locator("details").innerText()).includes(instruction), query);
    assert.equal(await card.locator('a[href="/"]').count(), 1);
    assert.equal(await card.locator("[data-dev-recent-launch]").count(), 0);
    await page.locator("[data-dev-recent-access]").selectOption("session");
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
  }
  await page.locator("[data-dev-recent-access]").selectOption("all");
  await page.locator("[data-dev-recent-search]").fill("");
  report.checks.push("The Pit registration, village duties, hearing receipts and radio sectors expose distinct campaign instructions");

  // Three Vey cards target the same scene. Hold its actual lazy bundle during the
  // first launch to test an immediate return without preparing a hunt fixture.
  const sceneBundle = Object.entries(compilation.metafile.outputs).find(([, info]) => info.entryPoint === "app/dev/session.tsx");
  assert.ok(sceneBundle);
  const sceneUrl = baseUrl + "/" + path.basename(sceneBundle[0]);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route(sceneUrl, async route => { await gate; await route.continue(); }, { times: 1 });
  try {
    await page.locator("[data-dev-recent-search]").fill("Vey");
    await page.locator("[data-dev-recent-access]").selectOption("session");
    assert.deepEqual(await page.locator('[data-dev-recent-launch="mission-jungle-vey"]').evaluateAll(buttons =>
      buttons.map(button => button.closest("[data-dev-recent-card]").dataset.devRecentCard)),
      ["fps-native", "wristcomp-sector-survey", "biomask-ground"]);
    const origin = page.locator('[data-dev-recent-card="biomask-ground"] button[data-dev-recent-launch]');
    await Promise.all([page.waitForRequest(sceneUrl), origin.click()]);
    assert.equal(new URL(page.url()).searchParams.get("lieu"), "mission-jungle-vey");
    await page.locator("[data-dev-back]").click();
    await page.waitForFunction(() => document.activeElement?.closest("[data-dev-recent-card]")?.getAttribute("data-dev-recent-card") === "biomask-ground");
    assert.equal(await origin.evaluate(button => button === document.activeElement), true);
    assert.equal(await page.locator("[data-dev-recent-search]").inputValue(), "Vey");
    assert.equal(await page.locator("[data-dev-recent-access]").inputValue(), "session");
    assert.equal(new URL(page.url()).searchParams.has("lieu"), false);
    report.checks.push("Returning during a scene load focuses the exact initiating card among duplicate destinations");

    await page.locator("[data-dev-recent-search]").fill("Wristcomp epingle secteur");
    const survey = page.locator('[data-dev-recent-card="wristcomp-sector-survey"]');
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    await survey.locator("summary").click();
    assert.match(await survey.locator("details").innerText(), /aucun transfert/);
    const surveyLaunch = survey.locator('[data-dev-recent-launch="mission-jungle-vey"]');
    await surveyLaunch.click();
    await page.locator("[data-dev-back]").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("lieu"), "mission-jungle-vey");
    await page.keyboard.press("F8");
    await page.waitForFunction(() => document.activeElement?.closest("[data-dev-recent-card]")?.dataset.devRecentCard === "wristcomp-sector-survey");
    assert.equal(await surveyLaunch.evaluate(button => button === document.activeElement), true);
    assert.equal(await page.locator("[data-dev-recent-search]").inputValue(), "Wristcomp epingle secteur");
    report.checks.push("The Wristcomp guide keeps its own focus and filters when returning from the shared Vey launch");

    // Keep the real lazy scene pending while testing both controls of one card.
    // These checks exercise navigation, not a loaded FPS simulation.
    const fps = page.locator('[data-dev-recent-card="fps-native"]');
    for (const query of ["FPS relief sprites", "FPS sol zoom", "FPS 39 poses", "FPS 72 poses", "FPS Burner", "FPS portrait repos",
      "FPS gantelet Jungle", "FPS bouclier Feral", "FPS mains Classic", "FPS mains AvP", "FPS mains Feral"]) {
      await page.locator("[data-dev-recent-search]").fill(query);
      assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
      assert.equal(await fps.locator("[data-dev-recent-launch]").count(), 2);
    }
    const fpsDetails = fps.locator("details");
    await fpsDetails.locator("summary").click();
    const fpsGuide = await fpsDetails.innerText();
    assert.match(fpsGuide, /72 poses, soit 24 par famille/);
    assert.match(fpsGuide, /rendu par couches/);
    assert.match(fpsGuide, /81 cases/);
    assert.equal(await fpsDetails.locator("a").getAttribute("href"),
      "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/38b2e13e6138b776a868da8ac096cc787ea41d33/docs/MODE_FPS_YAUTJA.md");
    await fpsDetails.locator("summary").click();
    for (const id of ["mission-jungle-vey", "dev-hunter-appearance"]) {
      const button = fps.locator('[data-dev-recent-launch="' + id + '"]');
      await button.click();
      await page.locator("[data-dev-back]").waitFor();
      assert.equal(new URL(page.url()).searchParams.get("lieu"), id);
      await page.locator("[data-dev-back]").click();
      await page.waitForFunction(value => document.activeElement?.getAttribute("data-dev-recent-launch") === value, id);
      assert.equal(await button.evaluate(element => element === document.activeElement), true);
      assert.equal(await page.locator("[data-dev-recent-search]").inputValue(), "FPS mains Feral");
      assert.equal(new URL(page.url()).searchParams.has("lieu"), false);
    }
    report.checks.push("FPS family filters and both session launches return to the exact originating button");
  } finally { release(); }

  await page.locator("[data-dev-recent-search]").fill("Ahab photographies");
  await page.locator("[data-dev-recent-access]").selectOption("session");
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
  const launch = page.locator('[data-dev-recent-launch="dev-reference-parts"]');
  for (const exit of ["F8", "button"]) {
    await launch.click();
    await page.locator("[data-dev-reference-parts-v215]").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("lieu"), "dev-reference-parts");
    if (exit === "F8") await page.keyboard.press("F8"); else await page.locator("[data-dev-back]").click();
    await page.locator("[data-dev-recent-search]").waitFor();
    assert.equal(await page.locator("[data-dev-recent-search]").inputValue(), "Ahab photographies");
    assert.equal(await page.locator("[data-dev-recent-access]").inputValue(), "session");
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    assert.equal(await launch.evaluate(element => element === document.activeElement), true);
    assert.equal(new URL(page.url()).searchParams.has("lieu"), false);
    report.checks.push(`Ahab native exercise and return by ${exit}: filters, focus and URL preserved`);
  }

  const accessFilter = page.locator("[data-dev-recent-access]");
  const searchFilter = page.locator("[data-dev-recent-search]");
  await searchFilter.fill("voliere drone");
  assert.equal(await support.locator('a[href="/"]').count(), 0);
  for (const id of ["clan-voliere", "clan-reconnaissance"]) {
    assert.equal(await support.locator(`[data-dev-recent-launch="${id}"]`).count(), 1);
  }
  await accessFilter.selectOption("campaign");
  assert.equal(await support.locator('a[href="/"]').count(), 1);
  assert.equal(await support.locator("[data-dev-recent-launch]").count(), 0);
  await searchFilter.fill("guetteur pisteur");
  await accessFilter.selectOption("campaign");
  assert.equal(await post.locator('a[href="/"]').count(), 1);
  assert.equal(await compare.count(), 0);
  await accessFilter.selectOption("session");
  assert.equal(await post.locator('a[href="/"]').count(), 0);
  await compare.click();
  const scene = page.locator("[data-dev-watch]");
  const selector = scene.locator("[data-watch-clan]");
  await selector.waitFor();
  assert.equal(new URL(page.url()).searchParams.get("lieu"), "dev-regional-watch");
  const source = JSON.parse(await fs.readFile(path.join(root, "app/game/data/homeworldRegionalWatchArtV86.json"), "utf8"));
  assert.equal(source.bindings.length, 10);
  assert.equal(await selector.locator("option").count(), 10);
  const posts = scene.locator("[data-watch-post]");
  const mark = scene.locator("[data-watch-mark]");
  const count = scene.locator("[data-watch-count]");
  assert.equal(await posts.count(), source.bindings.length);
  assert.equal(await count.getAttribute("data-watch-count"), "0");
  assert.equal(await scene.locator('[data-watch-post][tabindex="0"]').count(), 1);
  await scene.locator("[data-watch-next]").focus();
  await page.keyboard.press("Tab");
  assert.equal(await posts.first().evaluate(button => document.activeElement === button), true);
  for (const [key, index] of [["ArrowLeft", 9], ["ArrowRight", 0], ["ArrowDown", 1], ["ArrowUp", 0], ["End", 9], ["Home", 0]]) {
    await page.keyboard.press(key);
    const selected = posts.nth(index);
    assert.equal(await selected.evaluate(button => document.activeElement === button), true);
    assert.equal(await selected.getAttribute("aria-checked"), "true");
    assert.equal(await selector.inputValue(), source.bindings[index].regionId);
  }
  assert.equal(await count.getAttribute("data-watch-count"), "0", "Navigation alone never marks a post");
  await page.keyboard.press("Tab");
  assert.equal(await scene.locator("[data-watch-toggle]").evaluate(button => document.activeElement === button), true);
  report.regionalWatch = [];
  for (const [index, binding] of source.bindings.entries()) {
    await selector.selectOption(binding.regionId);
    await page.locator('[data-dev-watch="' + binding.regionId + '"]').waitFor();
    assert.equal(await scene.locator("[data-watch-phase]").count(), 2);
    for (const [phase, role] of [["pending", "sentinelle"], ["received", "guetteur"]]) {
      const expected = source.profiles.find(p => p.clanId === binding.clanId && p.sourceRole === role);
      const bytes = await fs.readFile(path.join(publicRoot, expected.src));
      assert.equal(createHash("sha256").update(bytes).digest("hex"), expected.sha256);
      const image = scene.locator('[data-watch-phase="' + phase + '"] img[data-homeworld-regional-watch-v86="watcher-b"]');
      const observed = await image.evaluate(async (element, pivot) => {
        await element.decode();
        const rect = element.getBoundingClientRect();
        const origin = element.closest("[data-watch-origin]").getBoundingClientRect();
        const scale = rect.width / element.naturalWidth;
        return { width: element.naturalWidth, height: element.naturalHeight, src: element.getAttribute("src"),
          role: element.getAttribute("data-source-role-v86"), clan: element.getAttribute("data-source-clan-v86"),
          dx: rect.left + pivot.x * scale - origin.left, dy: rect.top + pivot.y * scale - origin.top };
      }, expected.pivotPixels);
      assert.equal(observed.width, expected.width);
      assert.equal(observed.height, expected.height);
      assert.equal(observed.src, expected.src);
      assert.equal(observed.role, role);
      assert.equal(observed.clan, binding.clanId);
      assert.ok(Math.max(Math.abs(observed.dx), Math.abs(observed.dy)) < 0.25, expected.label);
      report.regionalWatch.push({ ...observed, sha256: expected.sha256, regionId: binding.regionId });
    }
    if (index === 0) {
      await scene.screenshot({ path: path.join(output, "watch-desktop.png") });
      report.captures.push("watch-desktop.png");
      await scene.locator("[data-watch-toggle]").click();
      assert.equal(await scene.locator('[data-watch-phase="pending"] img[data-source-role-v86="sentinelle"]').count(), 2);
      assert.equal(await mark.isDisabled(), true);
      await scene.locator("[data-watch-toggle]").click();
      await scene.locator('[data-watch-phase="received"] img[data-source-role-v86="guetteur"]').waitFor();
    }
    await scene.locator('[data-watch-readiness="ready"]').waitFor();
    assert.equal(await mark.getAttribute("aria-pressed"), "false");
    assert.equal(await count.getAttribute("data-watch-count"), String(index));
    await mark.press("Space");
    assert.equal(await mark.getAttribute("aria-pressed"), "true");
    assert.equal(await posts.nth(index).getAttribute("data-watch-marked"), "true");
    assert.equal(await count.getAttribute("data-watch-count"), String(index + 1));
  }
  assert.equal(await scene.locator('[data-watch-marked="true"]').count(), 10);
  assert.match(await count.innerText(), /Tous les postes comparés/);
  await mark.click();
  assert.equal(await count.getAttribute("data-watch-count"), "9");
  await mark.click();
  assert.equal(await count.getAttribute("data-watch-count"), "10");
  assert.equal(new Set(report.regionalWatch.map(image => image.src)).size, 20);
  await scene.locator("[data-watch-next]").click();
  assert.equal(await mark.getAttribute("aria-pressed"), "true");
  assert.equal(await selector.inputValue(), source.bindings[0].regionId);
  await scene.locator("[data-watch-prev]").click();
  assert.equal(await selector.inputValue(), source.bindings.at(-1).regionId);
  await page.setViewportSize({ width: 390, height: 844 });
  await scene.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  assert.ok(await scene.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  await posts.nth(4).click();
  assert.equal(await selector.inputValue(), source.bindings[4].regionId);
  assert.equal(await count.getAttribute("data-watch-count"), "10");
  await scene.locator('[data-watch-readiness="ready"]').waitFor();
  await scene.screenshot({ path: path.join(output, "watch-mobile.png") });
  report.captures.push("watch-mobile.png");
  await scene.locator("[data-watch-close]").click();
  await page.waitForFunction(() => document.activeElement?.getAttribute("data-dev-recent-launch") === "dev-regional-watch");
  assert.equal(await accessFilter.inputValue(), "session");
  assert.equal(await searchFilter.inputValue(), "guetteur pisteur");
  assert.equal(new URL(page.url()).searchParams.has("lieu"), false);
  await compare.click();
  await selector.waitFor();
  assert.equal(await count.getAttribute("data-watch-count"), "0");
  await posts.first().focus();
  await page.keyboard.press("F8");
  await page.waitForFunction(() => document.activeElement?.getAttribute("data-dev-recent-launch") === "dev-regional-watch");
  await page.setViewportSize({ width: 1440, height: 1000 });
  report.checks.push("Ten clans, twenty decoded images, sole alignment, pending/acknowledged switch, keyboard navigation and manual marks cleared on exit");

  await page.locator("[data-dev-recent-access]").selectOption("development");
  await page.locator("[data-dev-recent-search]").fill("Trophées V282");
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
  assert.equal(await page.locator("[data-dev-workstream]").count(), 1);
  assert.match(await page.locator("[data-dev-workstream-link]").getAttribute("href"), /\/commit\/4c31caa92b05a2168562d6d2577de329d94585b1$/);
  report.checks.push("Branch filter offers a pinned GitHub link and no game launch");

  await page.locator("[data-dev-recent-search]").fill("PR #319");
  assert.equal(await page.locator("[data-dev-workstream]").count(), 2);
  assert.match(await page.locator('[data-dev-workstream="biomask-followup"] [data-access="development"]').innerText(), /PR ouverte/);
  const lifecycle = page.locator('[data-dev-workstream="biomask-lifecycle"]');
  assert.equal(await lifecycle.count(), 1);
  assert.match(await lifecycle.locator('[data-access="development"]').innerText(), /Présent dans ce candidat/);
  await lifecycle.locator("summary").click();
  assert.match(await lifecycle.locator("[data-dev-workstream-pr]").getAttribute("href"), /\/pull\/319$/);
  await page.locator("[data-dev-recent-search]").fill("integration clinique");
  const integration = page.locator('[data-dev-workstream="clinical-integration"]');
  assert.equal(await integration.count(), 1);
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
  assert.match(await integration.locator('[data-access="development"]').innerText(), /Présent dans ce candidat/);
  await integration.locator("summary").click();
  assert.match(await integration.locator("[data-dev-workstream-pr]").getAttribute("href"), /\/pull\/328$/);
  assert.match(await integration.locator("[data-dev-workstream-link]").getAttribute("href"), /\/commit\/b4d823e22afa80134b1e4e5758f94f4acac0135e$/);
  report.checks.push("Searching by PR separates the composed biomask checkpoint from its later branch and keeps the clinical source linked");
  await page.locator("[data-dev-recent-additions] h2").scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(output, "catalogue-desktop.png") });
  report.captures.push("catalogue-desktop.png");

  await page.locator("[data-dev-search]").fill("RTS guerre");
  assert.equal(await page.locator('[data-dev-card="dev-war-operations"]').count(), 1);
  report.checks.push("Destination search matches independent words in reverse order");

  await page.locator("[data-dev-recent-search]").fill("");
  await page.locator("[data-dev-recent-access]").selectOption("all");
  await page.locator("[data-dev-search]").fill("");
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 50);
  assert.equal(await page.locator("[data-dev-workstream]").count(), 23);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("[data-dev-recent-additions] h2").scrollIntoViewIfNeeded();
  const width = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(width.document <= width.viewport + 1, JSON.stringify(width));
  await page.locator('[data-dev-recent-card="contact-radio-v1"]').evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(output, "catalogue-mobile.png") });
  report.captures.push("catalogue-mobile.png");
  report.checks.push("390px full catalogue (50 entries and 23 checkpoints) has no horizontal overflow");

  const storage = await page.evaluate(() => ({ local: localStorage.getItem("catalogue-proof"), session: sessionStorage.getItem("catalogue-proof") }));
  assert.deepEqual(storage, { local: "campaign-kept", session: "session-kept" });
  assert.deepEqual(report.storageWrites, []);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.missingAssets, []);
  assert.deepEqual(report.httpErrors, []);
  report.checks.push("Persistent storage untouched and no uncaught browser errors");
  report.passed = true;
  console.log(JSON.stringify({ passed: true, sourceCommit, catalogueCommit: review.catalogueCommit, sourceDocuments: report.sourceDocuments.files, checks: report.checks.length, bundleBytes: report.bundleBytes, missingAssets: report.missingAssets.length, output }));
} catch (error) {
  report.passed = false; report.failure = error.stack || String(error); throw error;
} finally {
  await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
