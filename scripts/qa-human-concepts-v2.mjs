import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { APP_ORIGIN, documentPolicy } from "../desktop/protocol.mjs";

const output = process.env.HUMAN_CONCEPTS_QA_OUTPUT || "outputs/qa-human-concepts-v2";
await mkdir(output, { recursive: true }); await mkdir("work-local", { recursive: true });
const work = await mkdtemp(path.resolve("work-local/human-concepts-v2-"));
const publicRoot = path.resolve("public");
await build({ entryPoints: ["tests/browser/human-concepts-v2.fixture.tsx"], outfile: path.join(work, "host.js"),
  bundle: true, format: "iife", jsx: "automatic", external: ["/game/*"],
  define: { "process.env.NODE_ENV": JSON.stringify("production"), "process.env": "{}" }, logLevel: "silent" });
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/host.css"><style>body{margin:0;background:#09120b;color:#e4e9df;font-family:system-ui,sans-serif}</style><body><div id="root"></div><script src="/host.js"></script></body></html>';
const mime = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp" };
const report = { schema: "yautja.human-concepts.browser.v2", status: "FAIL", scope: "Real ClanChroniclePanel and recovered native PNGs in a component harness with the desktop document CSP; no mock images, campaign writes, animation or artistic certification.", checks: [], errors: [], httpErrors: [], captures: [] };
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  res.setHeader("Content-Security-Policy", documentPolicy(APP_ORIGIN + pathname).replaceAll(APP_ORIGIN, origin));
  try {
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    if (pathname === "/") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(html); return; }
    const root = ["/host.js", "/host.css"].includes(pathname) ? work : publicRoot;
    const file = path.resolve(root, "." + decodeURIComponent(pathname));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    const bytes = await readFile(file); res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" }); res.end(bytes);
  } catch { res.writeHead(404); res.end("missing"); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true });
const check = name => { report.checks.push(name); console.log(JSON.stringify({ passed: true, name })); };
let page;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on("pageerror", error => report.errors.push(error.stack || error.message));
  page.on("response", response => { if (response.status() >= 400) report.httpErrors.push({ url: response.url(), status: response.status() }); });
  await page.goto(origin);
  await page.waitForFunction(() => !!window.__humanConceptQa);
  await page.evaluate(() => localStorage.setItem("human-concept-qa-sentinel", "unchanged"));
  const before = await page.evaluate(() => ({ save: window.__humanConceptQa.snapshot(), storage: JSON.stringify(Object.entries(localStorage)) }));
  await page.getByRole("button", { name: "100 proies · fiches de conception", exact: true }).click();
  assert.equal(await page.locator("[data-human-concept]").count(), 100);
  assert.equal(await page.locator("[data-human-concept] img").count(), 200);
  check("existing-clan-panel-opens-the-100-profiles-and-200-static-references");
  const search = page.getByRole("searchbox");
  for (const id of ["H001", "H004", "H076", "H095", "H100"]) {
    await search.fill(id);
    await page.waitForFunction(value => document.querySelectorAll("[data-human-concept]").length === 1 && document.querySelector("[data-human-concept]").getAttribute("data-human-concept") === value, id);
    await page.locator("[data-human-concept]").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll("[data-human-concept] img")].length === 2 && [...document.querySelectorAll("[data-human-concept] img")].every(img => img.complete && img.naturalWidth > 0));
  }
  check("new-and-reused-pixel-urls-decode-for-first-last-and-recovered-identities");
  await search.fill("etienne");
  assert.equal(await page.locator("[data-human-concept=H063]").count(), 1);
  await search.fill("H001"); await page.locator("[data-human-profile-details] summary").click();
  assert.ok(await page.locator("[data-human-profile-details]").getAttribute("open") !== null);
  assert.ok((await page.locator("[data-human-profile-details]").innerText()).includes("Ena taillait"));
  await page.locator("[data-human-concept=H001]").scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(output, "desktop.png") }); report.captures.push("desktop.png");
  check("accent-insensitive-search-and-source-biography-work-in-the-real-panel");
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("link", { name: "Portrait de Ena en taille originale", exact: true }).click();
  const popup = await popupPromise; await popup.waitForLoadState();
  assert.ok(popup.url().endsWith("/portraits/H001_portrait.png")); await popup.close();
  check("original-size-link-opens-the-native-image");
  await page.setViewportSize({ width: 390, height: 844 });
  await search.fill("H100"); await page.locator("[data-human-concept=H100]").scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.screenshot({ path: path.join(output, "mobile.png") }); report.captures.push("mobile.png");
  await search.fill("aucune-identite-correspondante"); assert.equal(await page.locator("[data-human-concept]").count(), 0);
  await page.getByRole("button", { name: "Effacer la recherche", exact: true }).click();
  assert.equal(await page.locator("[data-human-concept]").count(), 100);
  check("mobile-has-no-horizontal-overflow-and-empty-search-can-be-cleared");
  const after = await page.evaluate(() => ({ save: window.__humanConceptQa.snapshot(), storage: JSON.stringify(Object.entries(localStorage)) }));
  assert.deepEqual(after, before);
  assert.equal(await page.evaluate(() => window.__humanConceptQa.snapshot() === window.__humanConceptQa.before), true);
  check("catalogue-navigation-keeps-campaign-and-local-storage-unchanged");
  assert.deepEqual(report.errors, []); assert.deepEqual(report.httpErrors, []); report.status = "PASS";
} catch (error) {
  report.failure = String(error.stack || error);
  if (page) await page.screenshot({ path: path.join(output, "failure.png") }).catch(() => {});
  throw error;
} finally {
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve)); await rm(work, { recursive: true, force: true });
}
