// Real Mausoleum component and original DLC documents; synthetic rank prerequisites only.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const nextUrl = process.env.MAUSOLEUM_DLC_QA_URL || null;
const output = process.env.MAUSOLEUM_DLC_QA_OUTPUT || "outputs/qa-mausoleum-dlc-20261203";
await mkdir(output, { recursive: true });
await mkdir("work-local", { recursive: true });
const work = await mkdtemp(path.resolve("work-local/mausoleum-dlc-"));
const publicRoot = path.resolve("public");
const checks = [], captures = [], errors = [], httpErrors = [], inputs = [];
const report = { schema: "yautja.mausoleum-dlc.browser.v1", status: "FAIL", checks, captures, errors, httpErrors, inputs,
  environment: nextUrl ? "Actual compiled Next local guarded QA route" : "Component-only static harness",
  scope: "Real Mausoleum and real original iframe players; existing synthetic Ancient/preview prerequisites. Actual keyboard, native modal, host suspension, original campaign writers and reload. Next mode uses the real compiled route with server-only local flags. No full campaign victory, GameClient entry journey, physical device, Windows executable or artistic/canonical certification.",
  sourceCommit: process.env.QUALIFICATION_SOURCE_SHA || process.env.GITHUB_SHA || null };
const check = (name, details = {}) => { checks.push({ name, ...details }); console.log(JSON.stringify({ passed: true, name })); };
const hash = data => createHash("sha256").update(data).digest("hex");
async function pin(file) { const data = await readFile(file); inputs.push({ path: file, bytes: data.length, sha256: hash(data) }); }
async function pinTree(dir) { for (const item of await readdir(dir, { withFileTypes: true })) {
  const name = path.join(dir, item.name); if (item.isDirectory()) await pinTree(name); else if (item.isFile()) await pin(name);
} }
for (const file of ["app/game/Mausoleum.tsx", "app/game/Mausoleum.module.css", "app/game/systems/mausoleum.ts",
  "app/game/systems/preyMausoleum.ts", "tests/browser/mausoleum-v94.fixture.tsx",
  "app/visual-qa-v90/MausoleumDlcQa20261203.tsx", "app/visual-qa-v90/page.tsx",
  "public/game/dlc/predator-badlands/index.html"]) await pin(file);
await pinTree("public/game/dlc/prey-1719");
if (!nextUrl) await build({ entryPoints: ["tests/browser/mausoleum-v94.fixture.tsx"], outfile: path.join(work, "host.js"),
  bundle: true, format: "iife", jsx: "automatic", external: ["/game/*"],
  define: { "process.env.NODE_ENV": JSON.stringify("production") }, logLevel: "silent" });
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/host.css"><body><div id="root"></div><script src="/host.js"></script></body></html>';
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    if (pathname === "/") { res.writeHead(200, { "Content-Type": mime[".html"] }); res.end(html); return; }
    const root = ["/host.js", "/host.css"].includes(pathname) ? work : publicRoot;
    const file = path.resolve(root, "." + pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    const bytes = await readFile(file);
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" }); res.end(bytes);
  } catch { res.writeHead(404); res.end("missing"); }
});
if (!nextUrl) await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = nextUrl || "http://127.0.0.1:" + server.address().port;
const scripts = [], pendingScripts = [];
report.servedNextScripts = scripts;
const nextDist = process.env.YAUTJA_NEXT_DIST_DIR || ".next";
if (nextUrl) report.nextBuildBefore = (await readFile(path.join(nextDist, "BUILD_ID"), "utf8")).trim();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true });
let context, page;
async function capture(name) { const file = name + ".png"; await page.screenshot({ path: path.join(output, file), fullPage: true }); captures.push(file); }
async function approach(id) {
  await page.locator("[data-mausoleum-pedestal=" + id + "]").click();
  await page.waitForFunction(() => Number(document.querySelector("[data-mausoleum-x]").getAttribute("data-mausoleum-x")) === 180);
  await page.getByRole("button", { name: /· Examiner / }).click();
}
const storage = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
const frameFor = async () => {
  const frame = await page.locator("dialog[open] iframe").elementHandle();
  return frame.contentFrame();
};
async function movePrey(frame) {
  const x = await frame.evaluate(() => window.__PREY_QA__.get().x);
  await page.locator("dialog[open] iframe").focus();
  await page.keyboard.down("d");
  try { await frame.waitForFunction(before => window.__PREY_QA__.get().x > before + 8, x); }
  finally { await page.keyboard.up("d"); }
}
try {
  context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() });
    const pathname = new URL(response.url()).pathname;
    if (nextUrl && pathname.startsWith("/_next/static/") && pathname.endsWith(".js")) pendingScripts.push((async () => {
      const bytes = await response.body(), file = path.join(nextDist, pathname.slice("/_next/".length));
      const source = await readFile(file);
      scripts.push({ url: pathname, file, bytes: bytes.length, sha256: hash(bytes), matchesBuiltFile: hash(bytes) === hash(source) });
    })());
  });
  const hostResponse = await page.goto(origin);
  const hostHeaders = hostResponse.headers();
  report.hostHeaders = Object.fromEntries(["content-security-policy", "x-frame-options", "content-type"].filter(k => k in hostHeaders).map(k => [k, hostHeaders[k]]));
  await page.waitForFunction(() => !!window.__mausoleumAuditV94);
  await page.evaluate(() => window.__mausoleumAuditV94.reset(true));
  await approach("prey");
  const original = await storage();
  assert.equal(await page.getByRole("button", { name: /^Lancer la chronique/ }).isDisabled(), true);
  await page.keyboard.press("Escape");
  assert.deepEqual(await storage(), original);
  check("preview-does-not-launch-or-change-any-storage");

  await page.evaluate(() => window.__mausoleumAuditV94.reset(false, true));
  await page.waitForFunction(() => document.querySelector("[data-mausoleum-pedestal=prey]")?.getAttribute("data-dlc-state") === "ready");
  await approach("prey");
  await page.evaluate(() => { window.__mausoleumAuditV94.failWrites = true; });
  await page.getByRole("button", { name: "Lancer la chronique", exact: true }).click();
  await page.getByRole("status").filter({ hasText: /non enregistrée|non sauvegardé/ }).waitFor();
  assert.equal(await page.locator("iframe").count(), 0);
  check("refused-return-save-prevents-real-player-launch");
  await page.evaluate(() => { window.__mausoleumAuditV94.failWrites = false; });
  await page.getByRole("button", { name: "Lancer la chronique", exact: true }).click();
  let frame = await frameFor();
  await frame.locator("[data-start=human]").click();
  await movePrey(frame);
  await capture("01-prey-real-player");
  const ticket = await page.evaluate(() => JSON.parse(localStorage.getItem("mausoleum-archive-playwright")).homeworld.mausoleum.lastCampaignReturn);
  assert.equal(ticket.chronicleId, "prey"); assert.equal(ticket.actorX, 180);
  assert.equal(new URL(frame.url()).hash, "#slot=" + encodeURIComponent(ticket.ownerCreatedAt));
  assert.equal(await page.locator("dialog").evaluate(node => node.matches(":modal")), true);
  check("prey-physical-pedestal-durable-owner-slot-and-native-modal");

  await page.evaluate(() => window.__mausoleumAuditV94.suspend(true));
  await frame.waitForFunction(() => window.PreyInput.paused() && document.body.inert, null, { polling: 25 });
  const frozen = await frame.evaluate(() => JSON.stringify(window.__PREY_QA__.get()));
  await page.waitForTimeout(300);
  assert.equal(await frame.evaluate(() => JSON.stringify(window.__PREY_QA__.get())), frozen);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.evaluate(() => window.__mausoleumAuditV94.suspend(false));
  await frame.waitForFunction(() => !window.PreyInput.paused() && !document.body.inert);
  assert.equal(await frameFor(), frame);
  await movePrey(frame);
  check("prey-host-suspension-freezes-real-player-and-reopens-same-iframe");

  await frame.locator("#btnMenu").click();
  await frame.locator("[data-start=feral]").click();
  await movePrey(frame);
  await page.getByRole("button", { name: "Revenir au piédestal", exact: true }).click();
  await page.waitForFunction(() => !document.querySelector("iframe"));
  assert.equal(await page.locator("[data-mausoleum-x]").getAttribute("data-mausoleum-x"), "180");
  const slots = Object.keys(await storage()).filter(key => key.startsWith("yautja.prey.2022.dlc.v06:"));
  assert.deepEqual(slots, ["yautja.prey.2022.dlc.v06:" + encodeURIComponent(ticket.ownerCreatedAt)]);
  await page.reload();
  await page.waitForFunction(() => document.querySelector("[data-mausoleum-x]")?.getAttribute("data-mausoleum-x") === "180");
  check("prey-both-real-campaigns-return-and-reload-owner-specific-progress");

  await page.getByRole("button", { name: "Grandes Chasses", exact: true }).click();
  await page.getByRole("button", { name: "Alcôves →", exact: true }).click();
  await approach("badlands");
  await page.getByRole("button", { name: "Lancer la chronique", exact: true }).click();
  frame = await frameFor();
  await frame.locator('body[data-runtime="ready"]').waitFor();
  await frame.locator('[data-new="weyland"]').click();
  await frame.locator("#confirm").click();
  await page.locator("dialog[open] iframe").focus();
  await page.keyboard.down("d"); await page.waitForTimeout(180); await page.keyboard.up("d");
  await frame.locator("#save").click();
  const key = "badlands.v2.owner." + encodeURIComponent(ticket.ownerCreatedAt) + ".weyland.manual";
  const saved = await page.evaluate(name => JSON.parse(localStorage.getItem(name)), key);
  assert.equal(saved.campaign, "weyland");
  assert.equal(new URL(frame.url()).searchParams.get("owner"), ticket.ownerCreatedAt);
  await capture("02-badlands-real-player");
  await page.evaluate(() => window.__mausoleumAuditV94.suspend(true));
  await frame.waitForFunction(() => document.querySelector("#eventTitle").textContent === "Partie en pause", null, { polling: 25 });
  const canvas = await frame.evaluate(() => document.querySelector("#game").toDataURL());
  await page.waitForTimeout(300);
  assert.equal(await frame.evaluate(() => document.querySelector("#game").toDataURL()), canvas);
  await page.evaluate(() => window.__mausoleumAuditV94.suspend(false));
  assert.equal(await frame.locator("#eventTitle").textContent(), "Partie en pause");
  await frame.locator("#confirm").click();
  await frame.locator("#save").click();
  assert.equal((await page.evaluate(name => JSON.parse(localStorage.getItem(name)), key)).player.x, saved.player.x);
  await page.getByRole("button", { name: "Revenir au piédestal", exact: true }).click();
  await page.waitForFunction(() => !document.querySelector("iframe"));
  await page.reload();
  await page.waitForFunction(() => document.querySelector("[data-mausoleum-pedestal=badlands]") !== null);
  assert.equal(await page.locator("[data-mausoleum-x]").getAttribute("data-mausoleum-x"), "180");
  assert.equal(await page.locator("[data-mausoleum-pedestal=badlands]").getAttribute("data-dlc-state"), "ready");
  check("badlands-real-public-player-owner-save-host-pause-explicit-resume-and-reload");

  await page.setViewportSize({ width: 390, height: 844 });
  await approach("badlands");
  await page.getByRole("button", { name: "Lancer la chronique", exact: true }).click();
  frame = await frameFor();
  await frame.locator('body[data-runtime="ready"]').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.ok(await page.locator("dialog[open]").evaluate(node => { const r = node.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.height <= innerHeight + 1; }));
  await capture("03-badlands-mobile-player");
  const returnButton = page.getByRole("button", { name: "Revenir au piédestal", exact: true });
  const playerControls = frame.locator('button:visible:enabled, canvas[tabindex="0"]:visible');
  assert.ok(await playerControls.count() > 0, "The original player exposes real keyboard controls");
  await returnButton.focus();
  await page.keyboard.press("Shift+Tab");
  assert.equal(await page.evaluate(() => { const dialog = document.querySelector("dialog[open]"); return document.activeElement === dialog || dialog.contains(document.activeElement); }), true);
  assert.equal(await playerControls.last().evaluate(node => node.ownerDocument.activeElement === node), true, "Reverse Tab enters the player's last visible control");
  await page.keyboard.press("Tab");
  assert.equal(await returnButton.evaluate(node => document.activeElement === node), true, "Forward Tab returns from the player's last control");
  await page.keyboard.press("Tab");
  assert.equal(await playerControls.first().evaluate(node => node.ownerDocument.activeElement === node), true, "Forward Tab enters the player's first visible control");
  await page.keyboard.press("Shift+Tab");
  assert.equal(await returnButton.evaluate(node => document.activeElement === node), true, "Reverse Tab returns from the player's first control");
  await returnButton.focus();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("iframe"));
  check("mobile-native-modal-focus-and-escape-return-without-overflow");
  await Promise.all(pendingScripts);
  if (nextUrl) {
    assert.ok(scripts.length > 0);
    assert.ok(scripts.every(script => script.matchesBuiltFile));
    report.nextBuildAfter = (await readFile(path.join(nextDist, "BUILD_ID"), "utf8")).trim();
    assert.equal(report.nextBuildAfter, report.nextBuildBefore);
    check("actual-next-served-scripts-and-build-id-match-the-compiled-tree", { scripts: scripts.length });
  }
  for (const input of inputs) assert.equal(hash(await readFile(input.path)), input.sha256, "Runtime input changed: " + input.path);
  check("all-declared-runtime-and-generated-source-inputs-remain-unchanged");
  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []);
  report.status = "PASS";
} catch (error) {
  report.failure = String(error.stack || error);
  if (page) await capture("failure").catch(() => {});
  throw error;
} finally {
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close();
  if (server.listening) await new Promise(resolve => server.close(resolve));
  await rm(work, { recursive: true, force: true });
}
