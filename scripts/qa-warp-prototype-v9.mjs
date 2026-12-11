/** Plays the production prototype enquiry scene with keyboard and touch.
 * Admission: ranks and hull are fixture prerequisites; this is not GameClient
 * navigation or the real campaign transaction service. The scene, reducer,
 * rig, CSS and image bytes are the production sources. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { build } from "esbuild";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const root = process.cwd(), out = resolve(process.env.WARP_PROTOTYPE_QA_OUTPUT || "outputs/life-paths-v9/prototype-browser");
await mkdir(out, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const gitOid = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const source = homeworldSceneSsrV78(), save = source.load("app/game/save.ts").defaultSave();
const identity = { appearance: save.appearance, loadout: save.loadout };
const html = source.render("app/game/HunterRigPreview.tsx", { appearance: identity.appearance,
  armorId: identity.loadout.armorId, weaponIds: identity.loadout.weaponIds, gearIds: identity.loadout.gearIds,
  size: 64, facing: 1 }).replaceAll("&quot;", '"').replaceAll("&#x27;", "'");
const selected = new Set(["public/game/warp-universe/20261109/200_module_salle_avatar_fond.png"]);
for (const match of html.matchAll(/\/game\/[^\s"'<>);]+/g)) selected.add("public" + match[0]);
const tracked = execFileSync("git", ["ls-tree", "-r", "HEAD", "--", ...selected], { encoding: "utf8" }).trim()
  .split("\n").filter(Boolean).map(line => { const [meta, path] = line.split("\t"); return { path, gitBlob: meta.split(/\s+/)[2] }; });
assert.equal(tracked.length, selected.size, "all selected production images are tracked");
assert.ok(tracked.length < 100, "bounded default hunter resources");
let materializedBytes = 0;
const assets = [];
for (const row of tracked) {
  if (!existsSync(row.path) && process.env.WARP_PROTOTYPE_QA_FETCH_ASSETS === "1") {
    const bytes = execFileSync("git", ["show", "HEAD:" + row.path], {
      maxBuffer: 12 * 1024 * 1024, timeout: 15000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
    materializedBytes += bytes.length;
    assert.ok(materializedBytes < 32 * 1024 * 1024, "bounded native asset materialization");
    assert.equal(gitOid(bytes), row.gitBlob);
    await mkdir(dirname(row.path), { recursive: true }); await writeFile(row.path, bytes);
  }
  assert.ok(existsSync(row.path), "Missing production image " + row.path + "; materialize the tracked asset before qualification.");
  const bytes = await readFile(row.path);
  assert.equal(gitOid(bytes), row.gitBlob, "unchanged production image " + row.path);
  assets.push({ ...row, bytes: bytes.length, sha256: sha(bytes) });
}
await writeFile(resolve(out, "assets.json"), JSON.stringify(assets, null, 2) + "\n");
const bundle = await build({ entryPoints: ["tests/browser/warp-prototype-v9.fixture.tsx"], bundle: true,
  minify: true, write: false, format: "esm", platform: "browser", jsx: "automatic", metafile: true,
  loader: { ".css": "local-css" }, define: { "process.env.NODE_ENV": '"production"' },
  outdir: "/tmp/warp-prototype-v9-browser", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith(".css")).contents;
const globals = (await postcss([tailwindcss()]).process(await readFile("app/globals.css", "utf8"), { from: resolve("app/globals.css") })).css;
const inputs = [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "scripts/qa-warp-prototype-v9.mjs", "app/globals.css", "app/game/save.ts"])];
const hashes = async () => Object.fromEntries(await Promise.all(inputs.map(async path => [path, sha(await readFile(path))])));
const sourceHashes = await hashes(), checks = [], captures = [], missingRequests = [], pageErrors = [], loadedImages = new Set();
const report = { status: "running",
  scope: "Production WarpPrototypeLeadSceneV9 played through its real controls and reducer on the authored walkway bounded from 0 to 16. The fixture admits Blooded, Adjutant, a hull and the default hunter. It persists only its own test journal in localStorage. GameClient navigation, campaign transactions, the prototype arc and BB-E2 are not exercised by this browser recipe.",
  sourceHashes, identitySha256: sha(JSON.stringify(identity)), bundleSha256: sha(js), globalCssSha256: sha(globals),
  checks, captures, missingRequests, pageErrors, assets };
const shell = '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Le relevé du prototype · recette V9</title><link rel="stylesheet" href="/global.css"><link rel="stylesheet" href="/app.css"><style>body{margin:0;padding:16px;background:#071317;color:#e3eeee;font-family:Arial,sans-serif}.qa-prototype-page{max-width:1000px;margin:auto}.qa-prototype-page header{display:grid;gap:12px;margin-bottom:20px}.qa-prototype-page h1{font-size:clamp(24px,4vw,36px)}.qa-prototype-page p{line-height:1.55}.qa-prototype-page button{border:1px solid #799c99;background:#193438;color:#e7f2eb;padding:10px 12px;border-radius:4px;font:inherit}.qa-prototype-page button:disabled{opacity:.5}.qa-prototype-page button:focus-visible{outline:3px solid #e6ce93;outline-offset:3px}.qa-controls{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:24px;padding-bottom:12px;border-bottom:1px dashed #496765}.qa-controls button{font-size:12px}output{display:block;margin:20px 0;font-size:10px;overflow-wrap:anywhere;color:#8da7a9}@media(max-width:480px){body{padding:10px}}</style><div id="root"></div><script type="module" src="/app.js"></script></html>';
const publicRoot = resolve(root, "public");
const mime = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".json": "application/json" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const payload = path === "/" ? ["text/html", shell] : path === "/app.js" ? ["application/javascript", js]
    : path === "/app.css" ? ["text/css", css] : path === "/global.css" ? ["text/css", globals]
    : path === "/identity.json" ? ["application/json", JSON.stringify(identity)] : null;
  if (payload) { response.writeHead(200, { "content-type": payload[0] }); response.end(payload[1]); return; }
  if (path === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(path));
  if (file.startsWith(publicRoot + "/") && existsSync(file)) {
    const bytes = await readFile(file); response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" }); response.end(bytes);
    if (/\.(png|webp|svg|jpg)$/.test(file)) loadedImages.add("public" + path);
    return;
  }
  missingRequests.push(path); response.writeHead(404); response.end();
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const check = (name, value, detail) => { assert.ok(value, name); checks.push({ name, passed: true, ...(detail === undefined ? {} : { detail }) }); };
let browser;
async function capture(page, name) {
  const filename = name + ".png";
  await page.locator("[data-warp-prototype-v9]").screenshot({ path: resolve(out, filename) });
  const bytes = await readFile(resolve(out, filename)); captures.push({ path: filename, bytes: bytes.length, sha256: sha(bytes) });
}
async function position(page) { return Number(await page.locator("[data-warp-prototype-v9]").getAttribute("data-warp-prototype-position")); }
async function waitPosition(page, expected) {
  await page.locator('[data-warp-prototype-position="' + expected + '"]').waitFor();
}
async function walk(page, target, touch = false) {
  while (await position(page) !== target) {
    const before = await position(page), right = before < target;
    if (touch) await page.locator('[data-warp-prototype-walk="' + (right ? "right" : "left") + '"]').tap();
    else { await page.locator("[data-warp-prototype-walkway]").focus(); await page.keyboard.press(right ? "ArrowRight" : "ArrowLeft"); }
    await waitPosition(page, before + (right ? 1 : -1));
  }
}
async function observe(page, id, touch = false) {
  if (touch) await page.locator('[data-warp-prototype-observe="' + id + '"]').tap();
  else { await page.locator("[data-warp-prototype-walkway]").focus(); await page.keyboard.press("e"); }
  const count = { signal: 1, register: 2, relay: 3 }[id];
  await page.waitForFunction(count => document.querySelectorAll("[data-warp-prototype-observations] li").length === count, count);
}
async function validateArt(page, name) {
  await page.waitForFunction(() => {
    const images = [...document.querySelectorAll("[data-warp-prototype-walkway] img")];
    return images.length > 0 && images.every(image => image.complete && image.naturalWidth > 0);
  });
  const detail = await page.locator("[data-warp-prototype-walkway]").evaluate(async element => {
    const match = getComputedStyle(element).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
    const backdrop = new Image(); backdrop.src = match?.[1] ?? ""; await backdrop.decode();
    return { imageCount: element.querySelectorAll("img").length, backdrop: { width: backdrop.naturalWidth, height: backdrop.naturalHeight },
      visible: element.getBoundingClientRect().width > 0 && element.getBoundingClientRect().height > 0 };
  });
  check(name + ": original backdrop and rig decoded", detail.visible && detail.imageCount > 0 && detail.backdrop.width > 0, detail);
}
try {
  browser = await chromium.launch({ executablePath: process.env.WARP_PROTOTYPE_QA_BROWSER || (existsSync("/tmp/chromium") ? "/tmp/chromium" : chromium.executablePath()),
    headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const url = "http://127.0.0.1:" + server.address().port + "/";
  for (const viewport of [{ name: "desktop", width: 1280, height: 980, touch: false }, { name: "mobile", width: 390, height: 844, touch: true }]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.touch, hasTouch: viewport.touch, reducedMotion: "reduce" });
    const page = await context.newPage(); page.on("pageerror", error => pageErrors.push(String(error)));
    await page.goto(url); await page.locator("[data-warp-prototype-start]").waitFor();
    check(viewport.name + ": unread clues remain absent", await page.locator("[data-warp-prototype-observations] li").count() === 0);
    const click = async selector => viewport.touch ? page.locator(selector).tap() : page.locator(selector).click();
    await click("[data-warp-prototype-start]"); await page.locator("[data-warp-prototype-walkway]").waitFor();
    check(viewport.name + ": opening starts at the entrance", await position(page) === 0);
    if (viewport.touch) {
      await click("[data-qa-refuse-next]"); await click('[data-warp-prototype-walk="right"]');
      await page.locator("[data-warp-prototype-retry]").waitFor();
      check("mobile: refused write retains position", await position(page) === 0);
      check("mobile: pending write freezes new movement", await page.locator('[data-warp-prototype-walk="right"]').isDisabled());
      await click("[data-warp-prototype-retry]"); await waitPosition(page, 1);
      check("mobile: exact retry advances only once", await position(page) === 1);
      await page.reload(); await click("[data-warp-prototype-resume]"); await waitPosition(page, 1);
      check("mobile: confirmed retry survives reload", await position(page) === 1);
      await click("[data-qa-refuse-next]"); await click('[data-warp-prototype-walk="right"]');
      await page.locator("[data-warp-prototype-retry]").waitFor();
      await click("[data-qa-advance-elsewhere]"); await waitPosition(page, 3);
      await page.locator("[data-warp-prototype-reconcile]").waitFor();
      await click("[data-warp-prototype-reconcile]");
      check("mobile: stale pending order is discarded without replay", await position(page) === 3 && await page.locator("[data-warp-prototype-retry]").count() === 0);
      await click("[data-qa-refuse-next]"); await click('[data-warp-prototype-walk="right"]');
      await page.locator("[data-warp-prototype-retry]").waitFor();
      await click("[data-qa-restore-first]"); await waitPosition(page, 0);
      await click("[data-warp-prototype-reconcile]");
      check("mobile: an older confirmed revision discards the pending order", await position(page) === 0 && await page.locator("[data-warp-prototype-retry]").count() === 0);
      await click("[data-qa-refuse-next]"); await click('[data-warp-prototype-walk="right"]');
      await page.locator("[data-warp-prototype-retry]").waitFor();
      await click("[data-qa-remove-record]"); await page.locator('[data-warp-prototype-v9="absent"]').waitFor();
      await click("[data-warp-prototype-reconcile]");
      check("mobile: an absent restored record does not trap the former command", await page.locator("[data-qa-record]").innerText() === "none" && await page.locator("[data-warp-prototype-start]").isEnabled());
      await click("[data-warp-prototype-start]"); await page.locator("[data-warp-prototype-walkway]").waitFor();
      await click("[data-qa-refuse-next]"); await click('[data-warp-prototype-walk="right"]');
      await page.locator("[data-warp-prototype-retry]").waitFor();
      await click("[data-qa-switch-owner]"); await page.locator('[data-warp-prototype-v9="absent"]').waitFor();
      check("mobile: owner change does not replay the former pending order", await page.locator("[data-qa-record]").innerText() === "none");
      await click("[data-warp-prototype-reconcile]"); await click("[data-warp-prototype-start]");
      await page.locator("[data-warp-prototype-walkway]").waitFor();
      check("mobile: new enquiry starts explicitly for the new owner", await position(page) === 0);
    } else {
      await page.locator("[data-warp-prototype-walkway]").focus(); await page.keyboard.press("e");
      check("desktop: remote reading is refused", await page.locator("[data-warp-prototype-observations] li").count() === 0 && await position(page) === 0);
    }
    await walk(page, 3, viewport.touch); await observe(page, "signal", viewport.touch);
    check(viewport.name + ": first observation follows the real approach", await page.locator("[data-warp-prototype-observations] li").count() === 1);
    await validateArt(page, viewport.name);
    if (!viewport.touch) await capture(page, "desktop-first-observation");
    await click("[data-warp-prototype-pause]");
    await page.locator("[data-warp-prototype-walkway]").focus(); await page.keyboard.press("ArrowRight");
    check(viewport.name + ": pause keeps the confirmed position", await position(page) === 3);
    check(viewport.name + ": pause disables touch movement", await page.locator('[data-warp-prototype-walk="right"]').isDisabled());
    await click("[data-warp-prototype-pause]");
    await walk(page, 8, viewport.touch); await observe(page, "register", viewport.touch);
    await click("[data-warp-prototype-dossier]"); await page.locator("[data-warp-prototype-resume]").waitFor();
    check(viewport.name + ": dossier retains both clues", await page.locator("[data-warp-prototype-observations] li").count() === 2);
    await page.reload(); await page.locator("[data-warp-prototype-resume]").waitFor(); await click("[data-warp-prototype-resume]");
    check(viewport.name + ": reload preserves exact position and observations", await position(page) === 8 && await page.locator("[data-warp-prototype-observations] li").count() === 2);
    await walk(page, 13, viewport.touch); await observe(page, "relay", viewport.touch);
    check(viewport.name + ": conclusion waits for physical return", await page.locator("[data-warp-prototype-report]").count() === 0);
    if (viewport.touch) await capture(page, "mobile-third-observation");
    await walk(page, 0, viewport.touch);
    await click('[data-warp-prototype-report="identity-confirmed"]');
    check(viewport.name + ": unsupported accusation is refused", await page.locator('[data-warp-prototype-v9="field"]').count() === 1 &&
      (await page.locator("[data-warp-prototype-v9]").innerText()).includes("ne montre le pilote"));
    check(viewport.name + ": a dialogue refusal is not treated as a failed write", await page.locator("[data-warp-prototype-retry]").count() === 0);
    await click('[data-warp-prototype-report="module-recovered"]');
    check(viewport.name + ": uncollected module is not credited", await page.locator('[data-warp-prototype-v9="field"]').count() === 1 &&
      (await page.locator("[data-warp-prototype-v9]").innerText()).includes("Aucune pièce"));
    await click('[data-warp-prototype-report="trace-prototype"]'); await page.locator('[data-warp-prototype-v9="reported"]').waitFor();
    const recorded = JSON.parse(await page.locator("[data-qa-record]").innerText());
    check(viewport.name + ": report retains a complete walked return", recorded.walked === 26 && recorded.position === 0 && recorded.observations.length === 3);
    check(viewport.name + ": report does not restart the enquiry", await page.locator("[data-warp-prototype-start]").count() === 0 &&
      await page.locator("[data-warp-prototype-walkway]").count() === 0);
    await page.reload(); await page.locator('[data-warp-prototype-v9="reported"]').waitFor();
    check(viewport.name + ": reported conclusion survives reload", await page.locator("[data-warp-prototype-conclusion]").count() === 1);
    check(viewport.name + ": no horizontal page overflow", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await capture(page, viewport.name + "-reported-dossier");
    await context.close();
  }
  check("no browser exception", pageErrors.length === 0, pageErrors);
  check("no missing resource", missingRequests.length === 0, missingRequests);
  check("original backdrop requested", loadedImages.has("public/game/warp-universe/20261109/200_module_salle_avatar_fond.png"));
  assert.deepEqual(await hashes(), sourceHashes, "source identity retained through qualification");
  report.status = "passed";
} catch (error) {
  report.status = "failed"; report.failure = String(error?.stack ?? error); throw error;
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
  report.loadedImages = [...loadedImages].sort();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: checks.length, captures: captures.length, output: out }));
}
