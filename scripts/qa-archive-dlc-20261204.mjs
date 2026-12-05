// Real Mausoleum, original prepared players and desktop CSP; synthetic entry rank only.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { APP_ORIGIN, documentPolicy } from "../desktop/protocol.mjs";

const output = process.env.ARCHIVE_DLC_QA_OUTPUT || "outputs/qa-archive-dlc-20261204";
await mkdir(output, { recursive: true });
await mkdir("work-local", { recursive: true });
const work = await mkdtemp(path.resolve("work-local/archive-dlc-"));
const publicRoot = path.resolve("public");
const packs = JSON.parse(await readFile("app/game/data/archiveDlcCatalogue.json", "utf8"));
const checks = [], errors = [], httpErrors = [], inputs = [];
const report = { schema: "yautja.archive-dlc.browser.v1", status: "FAIL", checks, errors, httpErrors, inputs,
  scope: "Real Mausoleum component and seven original prepared campaign players under the desktop document CSP. Synthetic Ancient rank prerequisites only. Launch, real start controls, keyboard input including a held Hopper direction during pause, owner-scoped adapter storage, host pause/resume, return and persisted return ticket. Does not certify full campaign completion, canonical/artistic fidelity, full Next build or Windows executable." };
const digest = value => createHash("sha256").update(value).digest("hex");
async function pin(file) { const data = await readFile(file); inputs.push({ path: file, bytes: data.length, sha256: digest(data) }); }
async function pinTree(dir) { for (const entry of await readdir(dir, { withFileTypes: true })) {
  const file = path.join(dir, entry.name);
  if (entry.isDirectory()) await pinTree(file); else if (entry.isFile()) await pin(file);
} }
for (const file of ["app/game/Mausoleum.tsx", "app/game/systems/mausoleum.ts", "app/game/systems/archiveDlcMausoleum.ts",
  "app/game/data/archiveDlcCatalogue.json", "scripts/prepare-archive-dlc-runtime.mjs", "desktop/protocol.mjs",
  "tests/browser/mausoleum-v94.fixture.tsx"]) await pin(file);
for (const pack of packs) await pinTree("public/game/dlc/" + pack.id);
await build({ entryPoints: ["tests/browser/mausoleum-v94.fixture.tsx"], outfile: path.join(work, "host.js"),
  bundle: true, format: "iife", jsx: "automatic", external: ["/game/*"],
  define: { "process.env.NODE_ENV": JSON.stringify("production") }, logLevel: "silent" });
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/host.css"><body><div id="root"></div><script src="/host.js"></script></body></html>';
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".wav": "audio/wav", ".ogg": "audio/ogg" };
let origin;
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    if (pathname === "/" || pathname.endsWith(".html")) res.setHeader("Content-Security-Policy", documentPolicy(APP_ORIGIN + pathname).replaceAll(APP_ORIGIN, origin));
    if (pathname === "/") { res.setHeader("Content-Type", mime[".html"]); res.end(html); return; }
    const root = ["/host.js", "/host.css"].includes(pathname) ? work : publicRoot;
    const file = path.resolve(root, "." + pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    const bytes = await readFile(file);
    res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream"); res.end(bytes);
  } catch { res.writeHead(404); res.end("missing"); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true });
let page;
const mark = (name, details = {}) => { checks.push({ name, ...details }); console.log(JSON.stringify({ passed: true, name, ...details })); };
const allStorage = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
async function frameFor() { return (await page.locator("dialog[open] iframe").elementHandle()).contentFrame(); }
async function approach(id) {
  const index = await page.locator("[data-mausoleum-pedestal]").evaluateAll((nodes, name) => nodes.findIndex(node => node.dataset.mausoleumPedestal === name), id);
  assert.ok(index >= 0, "Visible pedestal " + id);
  const x = 180 + index * 270;
  await page.locator(`[data-mausoleum-pedestal="${id}"]`).click();
  await page.waitForFunction(value => Number(document.querySelector("[data-mausoleum-x]").dataset.mausoleumX) === value, x);
  await page.getByRole("button", { name: /· Examiner / }).click();
  return x;
}
async function startPlayer(frame, id) {
  if (id === "predator-1987") { await frame.locator('[data-campaign="human"]').click(); await frame.locator(".chapterPick").first().click(); }
  if (id === "predator-2-1990") { await frame.locator('[data-archive-action="start-human"]').click(); await frame.locator('[data-archive-action="begin"]').click(); }
  if (id === "avp-2004-predator") await frame.locator("#menu-new").click();
  if (id === "avpr-wolf") { await frame.locator("#startUnrated").click(); await frame.locator("#saveBtn").click(); }
  if (id === "the-predator-2018") { await frame.locator('[data-campaign="human"]').click(); await frame.locator("#startnew").click(); }
  if (id === "jim-hopper") await frame.locator("#startHuman").click();
  if (id === "killer-of-killers") { await frame.locator("#startBtn").click(); if (await frame.locator("#sceneContinue").isVisible()) await frame.locator("#sceneContinue").click(); }
}
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => { if (response.status() >= 400) httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
  await page.goto(origin);
  await page.waitForFunction(() => !!window.__mausoleumAuditV94);
  await page.evaluate(() => window.__mausoleumAuditV94.reset(true));
  await approach("predator");
  const previewStorage = await allStorage();
  assert.ok(await page.getByRole("button", { name: /^Lancer la chronique/ }).isDisabled());
  await page.keyboard.press("Escape");
  assert.deepEqual(await allStorage(), previewStorage);
  mark("preview-never-launches-or-writes-progress");
  for (const pack of packs) {
    await page.evaluate(() => window.__mausoleumAuditV94.reset(false, true));
    if (!["predator-1987", "predator-2-1990", "jim-hopper"].includes(pack.id)) await page.getByRole("button", { name: "Grandes Chasses", exact: true }).click();
    if (["jim-hopper", "killer-of-killers"].includes(pack.id)) await page.getByRole("button", { name: "Alcôves →", exact: true }).click();
    await page.waitForFunction(id => document.querySelector(`[data-mausoleum-pedestal="${id}"]`)?.dataset.dlcState === "ready", pack.chronicleId);
    const x = await approach(pack.chronicleId);
    await page.getByRole("button", { name: "Lancer la chronique", exact: true }).click();
    const frame = await frameFor();
    await frame.waitForFunction(() => window.YautjaArchiveHost?.ready);
    assert.ok(await page.locator("dialog").evaluate(node => node.matches(":modal")));
    const ticket = await page.evaluate(() => JSON.parse(localStorage.getItem("mausoleum-archive-playwright")).homeworld.mausoleum.lastCampaignReturn);
    assert.equal(ticket.chronicleId, pack.chronicleId); assert.equal(ticket.actorX, x);
    assert.equal(new URL(frame.url()).searchParams.get("owner"), ticket.ownerCreatedAt);
    await startPlayer(frame, pack.id);
    await page.locator("dialog[open] iframe").focus();
    const hopperStartX = pack.id === "jim-hopper" ? await frame.evaluate(() => window.__HOPPER_DLC__.getState().x) : null;
    await page.keyboard.down("ArrowRight"); await page.waitForTimeout(150);
    if (hopperStartX === null) await page.keyboard.up("ArrowRight");
    else await frame.waitForFunction(x => window.__HOPPER_DLC__.getState().x > x + 2, hopperStartX);
    const originalSaveKeys = await frame.evaluate(() => Array.from({ length: window.YautjaArchiveHost.storage.length }, (_, i) => window.YautjaArchiveHost.storage.key(i)));
    await frame.evaluate(() => window.YautjaArchiveHost.storage.setItem("qa-owner-sentinel", "owner-A"));
    await page.screenshot({ path: path.join(output, pack.id + ".png"), fullPage: true });
    await page.evaluate(() => window.__mausoleumAuditV94.suspend(true));
    await frame.waitForFunction(() => window.YautjaArchiveHost.paused && document.body.inert);
    const hopperPausedX = hopperStartX === null ? null : await frame.evaluate(() => window.__HOPPER_DLC__.getState().x);
    // The physical release occurs while the iframe is hidden/frozen, as when a player pauses mid-move.
    if (hopperPausedX !== null) await page.keyboard.up("ArrowRight");
    const frozen = await frame.evaluate(() => ({ time: window.YautjaArchiveHost.now(), canvases: [...document.querySelectorAll("canvas")].map(canvas => canvas.toDataURL()) }));
    await page.waitForTimeout(180);
    assert.deepEqual(await frame.evaluate(() => ({ time: window.YautjaArchiveHost.now(), canvases: [...document.querySelectorAll("canvas")].map(canvas => canvas.toDataURL()) })), frozen);
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.evaluate(() => window.__mausoleumAuditV94.suspend(false));
    await frame.waitForFunction(() => !window.YautjaArchiveHost.paused && !document.body.inert);
    assert.equal(await frameFor(), frame);
    if (hopperPausedX !== null) {
      await page.waitForTimeout(200);
      const resumedX = await frame.evaluate(() => window.__HOPPER_DLC__.getState().x);
      assert.equal(resumedX, hopperPausedX, "Hopper's document keyup listener releases the held direction before pause");
      await page.locator("dialog[open] iframe").focus(); await page.keyboard.down("ArrowRight");
      await frame.waitForFunction(x => window.__HOPPER_DLC__.getState().x > x + 2, resumedX);
      await page.keyboard.up("ArrowRight");
      mark("held-hopper-direction-released-before-pause-and-fresh-press-works", { pausedX: hopperPausedX, resumedX });
    }
    assert.equal(await frame.evaluate(() => window.YautjaArchiveHost.storage.getItem("qa-owner-sentinel")), "owner-A");
    const beforeOtherOwner = await allStorage();
    const other = await context.newPage();
    await other.goto(origin + `/game/dlc/${pack.id}/index.html?owner=qa-other-owner`);
    await other.waitForFunction(() => window.YautjaArchiveHost?.ready);
    assert.equal(await other.evaluate(() => window.YautjaArchiveHost.storage.getItem("qa-owner-sentinel")), null);
    await other.evaluate(() => { window.YautjaArchiveHost.storage.setItem("qa-owner-sentinel", "owner-B"); window.YautjaArchiveHost.storage.clear(); });
    await other.close(); await page.bringToFront();
    const afterOtherOwner = await allStorage();
    for (const [key, value] of Object.entries(beforeOtherOwner)) assert.equal(afterOtherOwner[key], value, "Other owner's access changed " + key);
    await frame.evaluate(() => window.YautjaArchiveHost.storage.removeItem("qa-owner-sentinel"));
    await page.getByRole("button", { name: "Revenir au piédestal", exact: true }).click();
    await page.waitForFunction(() => !document.querySelector("iframe"));
    assert.equal(await page.locator("[data-mausoleum-x]").getAttribute("data-mausoleum-x"), String(x));
    await page.reload();
    await page.waitForFunction(value => Number(document.querySelector("[data-mausoleum-x]")?.dataset.mausoleumX) === value, x);
    mark("launch-start-pause-resume-owner-isolation-return-reload", { id: pack.id, originalSaveKeys, returnX: x });
  }
  for (const input of inputs) assert.equal(digest(await readFile(input.path)), input.sha256, "Input changed during QA: " + input.path);
  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []);
  report.status = "PASS";
} catch (error) {
  report.failure = String(error.stack || error);
  if (page) await page.screenshot({ path: path.join(output, "failure.png"), fullPage: true }).catch(() => {});
  throw error;
} finally {
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve));
  await rm(work, { recursive: true, force: true });
}
