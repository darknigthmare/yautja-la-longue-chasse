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
 * Ahab exercise. This fixture does not qualify Next routing or production CSS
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

const report = { sourceCommit, catalogueCommit: review.catalogueCommit, scope: "Actual DevTravelClient, CSS modules and Ahab exercise in an esbuild component fixture; not a Next production or gameplay qualification.",
  checks: [], errors: [], missingAssets: [], httpErrors: [], storageWrites: [], captures: [],
  bundleBytes: Object.values(compilation.metafile.outputs).reduce((sum, item) => sum + item.bytes, 0),
  sources: [],
};
for (const name of ["app/dev/client.tsx", "app/dev/recent-additions.ts", "app/dev/recent-additions-panel.tsx",
  "app/dev/recent-additions.module.css", "app/dev/development-workstreams.ts", "app/dev/search.ts",
  "scripts/qa-dev-catalogue-browser-20261210.mjs"]) {
  const bytes = await fs.readFile(path.join(root, name));
  report.sources.push({ path: name, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
}

try {
  // A shallow CI checkout may omit this ancestor. Fetch only its Git objects;
  // ls-tree checks the pinned documents without reading or materializing them.
  let metadataFetched = false;
  try { execFileSync("git", ["cat-file", "-e", review.catalogueCommit + "^{commit}"], { cwd: root, stdio: "ignore" }); }
  catch {
    execFileSync("git", ["fetch", "--no-tags", "--filter=blob:none", "--depth=1", "origin", review.catalogueCommit],
      { cwd: root, stdio: "pipe", maxBuffer: 16 * 1024 * 1024, timeout: 60_000 });
    metadataFetched = true;
  }
  const documents = [...new Set(expectedEntries.map(item => item.source))].sort();
  assert.equal(expectedEntries.length, 34);
  assert.equal(documents.length, 34, "Every access keeps its distinct production document");
  const raw = execFileSync("git", ["ls-tree", "--full-tree", "-r", "-z", review.catalogueCommit, "--", ...documents],
    { cwd: root, encoding: "utf8", maxBuffer: 1024 * 1024 });
  const tree = new Map(raw.split("\0").filter(Boolean).map(line => {
    const tab = line.indexOf("\t"), [mode, type, blob] = line.slice(0, tab).split(" ");
    return [line.slice(tab + 1), { mode, type, blob }];
  }));
  for (const file of documents) {
    const row = tree.get(file);
    assert.ok(row && row.type === "blob" && ["100644", "100755"].includes(row.mode),
      "Pinned source document missing or not regular: " + file);
  }
  report.sourceDocuments = { commit: review.catalogueCommit, files: documents.length, metadataFetched,
    contentsRead: false, entries: documents.map(file => ({ path: file, gitBlob: tree.get(file).blob })) };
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
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 34);
  assert.equal(await page.locator("[data-dev-workstream]").count(), 16);
  report.checks.push("34 available entries and 16 dated source or composed checkpoints");
  for (const id of ["amengi-campaigns", "arsenal-articulated", "hunt-support-facilities", "companion-departure", "predator-1987"]) {
    const card = page.locator(`[data-dev-recent-card="${id}"]`);
    assert.equal(await card.locator('[data-access="campaign"]').count(), 1);
    assert.equal(await card.locator('a[href="/"]').count(), 1);
    assert.equal(await card.locator("[data-dev-recent-launch]").count(), 0);
  }
  report.checks.push("Five restored campaign guides keep their real menu access and never launch a temporary fixture");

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
    `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${review.catalogueCommit}/${item.source}`).sort());
  report.checks.push("All 34 rendered source links resolve at the distinct pinned catalogue commit");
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
    "https://github.com/darknigthmare/yautja-la-longue-chasse/commit/81031fed1b67b2c51f25f69ed5bf0413f417c9ba");
  assert.equal(await continuedCheckpoint.locator("[data-dev-workstream-pr]").getAttribute("href"),
    "https://github.com/darknigthmare/yautja-la-longue-chasse/pull/325");
  for (const query of ["V265 Witch", "V265 Lasershot", "V265 Viper droit", "V265 Viper gauche",
    "V265 Kwei", "V265 Cleopatra", "V265 Clan Leader"]) {
    await page.locator("[data-dev-recent-search]").fill(query);
    assert.equal(await page.locator("[data-dev-recent-card]").count(), 1);
    assert.equal(await page.locator("[data-dev-workstream]").count(), 1);
    assert.equal(await continuedReferences.locator('[data-dev-recent-launch="dev-hunter-appearance"]').count(), 1);
  }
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
  report.checks.push("Radio and deposited-tool routes keep campaign access; V2 posts and the exclusive V266 right wrist retain their scopes, distinct pinned guides, and historical V264/V265 checkpoints");


  await page.locator("[data-dev-recent-additions] h2").scrollIntoViewIfNeeded();
  await page.locator('[data-dev-recent-card="contact-radio-v1"]').evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(output, "catalogue-overview-desktop.png") });
  report.captures.push("catalogue-overview-desktop.png");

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

  await page.locator("[data-dev-recent-access]").selectOption("development");
  await page.locator("[data-dev-recent-search]").fill("Trophées V282");
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
  assert.equal(await page.locator("[data-dev-workstream]").count(), 1);
  assert.match(await page.locator("[data-dev-workstream-link]").getAttribute("href"), /\/commit\/f8e21b0206c604a9e4165e7f98dea7a1080e1186$/);
  report.checks.push("Branch filter offers a pinned GitHub link and no game launch");

  await page.locator("[data-dev-recent-search]").fill("biomask pose");
  const lifecycle = page.locator('[data-dev-workstream="biomask-lifecycle"]');
  assert.equal(await lifecycle.count(), 1);
  assert.match(await lifecycle.locator('[data-access="development"]').innerText(), /PR ouverte/);
  await lifecycle.locator("summary").click();
  assert.match(await lifecycle.locator("[data-dev-workstream-pr]").getAttribute("href"), /\/pull\/319$/);
  await page.locator("[data-dev-recent-search]").fill("integration clinique");
  const integration = page.locator('[data-dev-workstream="integration-resume"]');
  assert.equal(await integration.count(), 1);
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 0);
  assert.match(await integration.locator('[data-access="development"]').innerText(), /Présent dans ce candidat/);
  await integration.locator("summary").click();
  assert.match(await integration.locator("[data-dev-workstream-pr]").getAttribute("href"), /\/pull\/321$/);
  assert.match(await integration.locator("[data-dev-workstream-link]").getAttribute("href"), /\/commit\/a7fc0084ca74bf8974ec9629da40019b8034bb28$/);
  report.checks.push("Open biomask PR and composed integration checkpoint retain distinct statuses and traceable PR links");
  await page.locator("[data-dev-recent-additions] h2").scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(output, "catalogue-desktop.png") });
  report.captures.push("catalogue-desktop.png");

  await page.locator("[data-dev-search]").fill("RTS guerre");
  assert.equal(await page.locator('[data-dev-card="dev-war-operations"]').count(), 1);
  report.checks.push("Destination search matches independent words in reverse order");

  await page.locator("[data-dev-recent-search]").fill("");
  await page.locator("[data-dev-recent-access]").selectOption("all");
  await page.locator("[data-dev-search]").fill("");
  assert.equal(await page.locator("[data-dev-recent-card]").count(), 34);
  assert.equal(await page.locator("[data-dev-workstream]").count(), 16);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("[data-dev-recent-additions] h2").scrollIntoViewIfNeeded();
  const width = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(width.document <= width.viewport + 1, JSON.stringify(width));
  await page.locator('[data-dev-recent-card="contact-radio-v1"]').evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(output, "catalogue-mobile.png") });
  report.captures.push("catalogue-mobile.png");
  report.checks.push("390px full catalogue (34 entries and 16 checkpoints) has no horizontal overflow");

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
