/** L-03 browser QA: the real QuatzaMaskCeremonyL03 scene + rules + SaveGame parser/writer.
 * The ceremony-ready save is played (V68 -> V69 -> V90 -> Quatza-Rij triad -> presentations)
 * through the real save code, as tests/quatza-mask-ceremony-l03.test.mjs does. Not GameClient
 * navigation: Escape routing of the chronicle screen (GameClient menuBack) is out of scope.
 * Usage: node scripts/qa-quatza-mask-ceremony-l03.mjs  (cwd = repo root)
 * Env: L03_OUTPUT (default production/qa/evidence/quatza-mask-ceremony-l03-20261205),
 *      AUDIT_CHROME_EXECUTABLE (default /opt/pw-browsers/chromium-1243/chrome-linux64/chrome). */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const publicRoot = resolve(root, "public");
const output = resolve(root, process.env.L03_OUTPUT || "production/qa/evidence/quatza-mask-ceremony-l03-20261205");
const SAVE_KEY = "yautja-long-hunt.save";
const RITE = "quatza-rij-mask-ceremony";

// ---- 1. Ceremony-ready save, played through the real save code -------------------------
const { homeworldSceneSsrV78 } = await import("../tests/helpers/homeworld-scene-ssr-v78.mjs");
const { cohortCampaignRoute } = await import("../tests/helpers/solo-v68-played-route.mjs");
const { thresholdsCampaignRoute } = await import("../tests/helpers/solo-v69-played-route.mjs");
const { formationCampaignRoute } = await import("../tests/helpers/solo-v90-played-route.mjs");
const { playQuatzaHunt } = await import("../tests/helpers/quatza-triage-route.mjs");
const qa = homeworldSceneSsrV78(root);
const engine = qa.load("app/game/systems/quatzaRij.ts");
const ceremony = qa.load("app/game/systems/quatzaMaskCeremonyL03.ts");
const chronicles = qa.load("app/game/systems/clanChronicle.ts");
const saves = qa.load("app/game/save.ts");

function commit(save, command) {
  const result = engine.commitQuatzaRij(save, command);
  assert(result.ok, result.message);
  return { ...save, quatzaRij: result.state };
}
function roundTrip(save, stage) {
  const loaded = saves.parseSaveImport(saves.exportSave(save));
  assert(loaded.save, stage + ": " + loaded.failure);
  return loaded.save;
}
function presentedTrio() {
  const cohort = cohortCampaignRoute({ riteOrder: "bible" }).save;
  const thresholds = thresholdsCampaignRoute({ origin: cohort }).save;
  const formation = formationCampaignRoute({ origin: thresholds }).save;
  let save = commit(roundTrip(formation, "formation"), { type: "begin", mode: "triad", expectedAttempts: 0 });
  const played = playQuatzaHunt(engine, "triad");
  played.prepare(); played.fight(); played.gatherAndReturn();
  for (let offset = 0; offset < played.input.length; offset += 64) {
    save = commit(save, { type: "advance", mode: "triad", expectedAttempts: 1, expectedTick: offset, input: played.input.slice(offset, offset + 64) });
  }
  for (const [index, subject] of ["companions", "trophy"].entries()) {
    save = commit(save, { type: "present-return", mode: "triad", expectedAttempts: 1, expectedPresentations: index, subject });
  }
  return roundTrip(save, "presented trio");
}
const readySave = presentedTrio();
assert.equal(ceremony.quatzaMaskCeremonyReadyL03(readySave), true, "save must be ceremony-ready");
assert.equal(chronicles.getChronicleRank(readySave.prologue.chronicle), "unblooded");
const readyJson = saves.exportSave(readySave);

// ---- 2. Bundle + static server ----------------------------------------------------------
const bundle = await build({
  absWorkingDir: root, entryPoints: ["tests/browser/quatza-mask-ceremony-l03.fixture.tsx"],
  bundle: true, platform: "browser", format: "iife", jsx: "automatic",
  outfile: "l03.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  external: ["/game/*"],
  plugins: [{ name: "static-next-image-for-local-qa", setup(compilation) {
    compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-image", namespace: "qa-image" }));
    compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root,
      contents: `import React from "react"; export default function QaImage({src,alt,width,height,loading,style}){
        return <img src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
  } }],
});
const js = bundle.outputFiles.find(x => x.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find(x => x.path.endsWith(".css"))?.contents;
assert.ok(js && css, "bundle must emit js and css");
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>L-03 mask ceremony QA</title><style>body{margin:0;background:#0d0906;color:#f7ead8;font:16px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/l03.css"></head><body><div id="root"></div><script src="/l03.js"></script></body></html>`;
const MIME = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json" };
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (p === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (p === "/l03.js") { res.writeHead(200, { "content-type": "application/javascript;charset=utf-8" }); res.end(js); return; }
  if (p === "/l03.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  if (p === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  const full = resolve(publicRoot, p.slice(1));
  if (!full.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(full); res.writeHead(200, { "content-type": MIME[extname(full)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end(); }
});

// ---- 3. Browser checks ------------------------------------------------------------------
const checks = [];
const record = (id, name, ok, detail) => checks.push({ id, name, status: ok ? "PASS" : "FAIL", detail });
const shots = [];
let browser, started = false;
const executablePath = process.env.AUDIT_CHROME_EXECUTABLE || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";

async function openScene(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: "fr-FR" });
  await ctx.addInitScript(json => {
    window.__QA_SAVE_JSON__ = json;
    window.__QA_SAVE_WRITES__ = 0; window.__QA_BACKUP_WRITES__ = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      // One writeSaveWithStatus() = the save key + its backup key (save.ts saveBackupKey): count them apart.
      if (String(key) === "yautja-long-hunt.save") window.__QA_SAVE_WRITES__++;
      else if (String(key).startsWith("yautja-long-hunt.save")) window.__QA_BACKUP_WRITES__++;
      return original.call(this, key, value);
    };
  }, readyJson);
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const log = { badResponses: [], failedRequests: [], consoleErrors: [], pageErrors: [], images: 0 };
  page.on("response", r => { if (r.status() >= 400) log.badResponses.push(r.status() + " " + r.url()); });
  page.on("requestfailed", r => log.failedRequests.push(r.url() + " " + r.failure()?.errorText));
  page.on("console", m => { if (m.type() === "error") log.consoleErrors.push(m.text()); });
  page.on("pageerror", e => log.pageErrors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "networkidle" });
  await page.locator("[data-quatza-mask-ceremony]").waitFor();
  return { ctx, page, log };
}
const imagesState = page => page.evaluate(() => [...document.images].map(i => ({ src: i.getAttribute("src"), ok: i.complete && i.naturalWidth > 0 })));
async function waitImages(page) {
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
  return imagesState(page);
}
async function shot(page, name, opts = {}) {
  const path = resolve(output, name); await page.screenshot({ path, ...opts }); shots.push(path);
}
const scene = page => page.locator("[data-quatza-mask-ceremony]");
const viewportEl = page => page.locator('[role="group"][aria-label^="Salle des Anciens"]');
const statusText = page => page.locator('[data-quatza-mask-ceremony] [role="status"]').innerText();
const hunterX = async page => Number(await viewportEl(page).getAttribute("data-hunter-x"));
async function walkTo(page, x) {
  for (let guard = 0; guard < 60; guard++) {
    const at = await hunterX(page);
    if (Math.abs(at - x) <= 15) return at;
    await page.keyboard.press(at < x ? "ArrowRight" : "ArrowLeft");
  }
  throw Error("could not reach x=" + x);
}
async function layoutAudit(page, label) {
  return page.evaluate(label => {
    const vw = document.documentElement.clientWidth;
    const sceneEl = document.querySelector("[data-quatza-mask-ceremony]");
    const world = sceneEl.querySelector('[role="group"]');
    const overflow = [];
    for (const el of sceneEl.querySelectorAll("*")) {
      if (world.contains(el) && el !== world) continue; // the hall scrolls by design
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > vw + 0.5 || r.left < -0.5)) overflow.push(el.tagName + "." + el.className + " " + Math.round(r.left) + "→" + Math.round(r.right));
    }
    const small = [];
    const walker = document.createTreeWalker(sceneEl, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement, size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 12) small.push(el.tagName + " " + size + "px: " + n.textContent.trim().slice(0, 30));
    }
    const vr = world.getBoundingClientRect();
    const hunter = world.querySelector("[data-ceremony-hunter] > div").getBoundingClientRect();
    return { label, viewportWidth: vw, docScrollWidth: document.documentElement.scrollWidth,
      pageHorizontalOverflow: document.documentElement.scrollWidth > vw, overflow, small,
      hallScroll: { clientWidth: world.clientWidth, scrollWidth: world.scrollWidth, scrollLeft: world.scrollLeft },
      hunterVisibleInHall: hunter.right > vr.left && hunter.left < vr.right };
  }, label);
}

try {
  await mkdir(output, { recursive: true });
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  started = true;
  browser = await chromium.launch({ headless: true, ...(existsSync(executablePath) ? { executablePath } : {}) });

  // ===== Desktop 1440×900 =====
  {
    const { ctx, page, log } = await openScene({ width: 1440, height: 900 });
    const images = await waitImages(page);
    const broken = images.filter(i => !i.ok);
    await shot(page, "01-initial-1440.png");
    const mountState = await scene(page).getAttribute("data-quatza-mask-ceremony");
    record(1, "Scène montée, images chargées, aucune 404 ni erreur console",
      mountState === "open" && broken.length === 0 && !log.badResponses.length && !log.failedRequests.length && !log.consoleErrors.length && !log.pageErrors.length,
      { mountState, imageCount: images.length, broken, ...log });

    // ---- Check 2: refused gesture out of order / out of reach
    const vp = viewportEl(page);
    await vp.focus();
    const before = await statusText(page);
    await page.keyboard.press("Enter"); // next = present-skull, hunter at entry (out of reach)
    await page.keyboard.press(" ");
    const actBtn = page.locator("[data-ceremony-act]");
    const actDisabled = await actBtn.isDisabled();
    await actBtn.click({ force: true }).catch(() => {});
    // Walk to the brazier (post of the LAST gesture) and try to act there: out of order.
    await vp.focus();
    await walkTo(page, ceremony.QUATZA_MASK_CEREMONY_POSTS.brazier);
    await vp.focus();
    await page.keyboard.press("Enter");
    const refusalStatus = await statusText(page);
    const stepAfterRefusal = await scene(page).getAttribute("data-ceremony-step");
    await shot(page, "02-refusal-out-of-order-1440.png");
    const callsAfterRefusal = await page.evaluate(() => window.__QA_COMPLETE_CALLS__ ?? 0);
    const writesAfterRefusal = await page.evaluate(() => window.__QA_SAVE_WRITES__);
    const explicitRefusal = /ne suit pas l’ordre/.test(refusalStatus);
    record(2, "Geste hors ordre : refus visible, onComplete non appelé",
      explicitRefusal && callsAfterRefusal === 0 && writesAfterRefusal === 0,
      { statusBefore: before, statusAfterEnterAtBrazier: refusalStatus, explicitRefusalMessageShown: explicitRefusal,
        actButtonDisabledOutOfReach: actDisabled, stepAfterRefusal, onCompleteCalls: callsAfterRefusal, saveWrites: writesAfterRefusal,
        note: "Entrée/Espace ne déclenchent apply() que si next && inReach ; le bouton est désactivé hors portée. Le message « Ce geste ne suit pas l’ordre » n’est donc jamais atteignable par l’UI ; seul l’indice permanent « Rejoins le poste indiqué. » s’affiche." });

    // ---- Check 3: four gestures in order, keyboard only
    const P = ceremony.QUATZA_MASK_CEREMONY_POSTS;
    const plan = [["present-skull", P.altar, "03-gesture1-skull-on-altar-1440.png"], ["kneel-before-masks", P.elders, "04-gesture2-kneel-masked-elders-1440.png"],
      ["hear-naming", P.elders, "05-gesture3-naming-1440.png"], ["receive-circles", P.brazier, "06-gesture4-three-circles-final-1440.png"]];
    const steps = [];
    for (const [action, post, file] of plan) {
      await vp.focus();
      assert.equal(await scene(page).getAttribute("data-ceremony-step"), action);
      await walkTo(page, post);
      await page.keyboard.press("Enter");
      await page.waitForFunction(a => document.querySelector("[data-quatza-mask-ceremony]").getAttribute("data-ceremony-step") !== a, action);
      await waitImages(page);
      steps.push({ action, status: await statusText(page), completeCalls: await page.evaluate(() => window.__QA_COMPLETE_CALLS__ ?? 0) });
      await shot(page, file);
    }
    await page.keyboard.press("Enter"); // extra key presses after completion must not call again
    await shot(page, "07-masks-closeup-1440.png", { clip: await page.locator("[data-ceremony-elder]").first().evaluate(() => {
      const r = [...document.querySelectorAll("[data-ceremony-elder]")].map(e => e.getBoundingClientRect());
      const left = Math.min(...r.map(x => x.left)) - 20, top = Math.min(...r.map(x => x.top)) - 20;
      return { x: Math.max(0, left), y: Math.max(0, top), width: Math.max(...r.map(x => x.right)) - left + 40, height: Math.max(...r.map(x => x.bottom)) - top + 40 };
    }) });
    const completeCalls = await page.evaluate(() => window.__QA_COMPLETE_CALLS__ ?? 0);
    const saveWrites = await page.evaluate(() => window.__QA_SAVE_WRITES__);
    const resultJson = await page.evaluate(() => window.__QA_RESULT_SAVE_JSON__ ?? null);
    const storedJson = await page.evaluate(k => localStorage.getItem(k), SAVE_KEY);
    const parsedResult = resultJson ? saves.parseSaveImport(resultJson) : { failure: "no result" };
    const parsedStored = storedJson ? saves.parseSaveImport(storedJson) : { failure: "nothing stored" };
    const named = parsedStored.save ?? parsedResult.save;
    const rites = named?.prologue?.chronicle?.rites?.map(r => r.id) ?? [];
    const rank = named ? chronicles.getChronicleRank(named.prologue.chronicle) : null;
    const heldState = await scene(page).getAttribute("data-quatza-mask-ceremony");
    record(3, "4 gestes au clavier : onComplete une seule fois, sauvegarde normalisée avec le rite et Young Blood",
      completeCalls === 1 && saveWrites === 1 && !!parsedResult.save && !!parsedStored.save && rites.includes(RITE) && rank === "young-blood" && heldState === "held",
      { steps, completeCalls, localStorageSaveWrites: saveWrites, backupKeyWrites: await page.evaluate(() => window.__QA_BACKUP_WRITES__), parsedResult: parsedResult.save ? "ok" : parsedResult.failure,
        parsedStored: parsedStored.save ? "ok" : parsedStored.failure, rites, rank, sceneState: heldState,
        evidenceFiled: !!named?.prologue?.chronicle?.evidence?.some(e => e.id === "quatza-rij-triad-hunt"),
        heldAfterReparse: named ? ceremony.quatzaMaskCeremonyHeldL03(named) : false });
    const layoutDesktop = await layoutAudit(page, "1440x900 final");
    await ctx.close();

    // ---- Check 4: keyboard reachability + close/Escape (fresh context)
    const k = await openScene({ width: 1440, height: 900 });
    const order = [];
    await k.page.locator("body").focus();
    for (let i = 0; i < 8; i++) {
      await k.page.keyboard.press("Tab");
      order.push(await k.page.evaluate(() => { const a = document.activeElement; return a?.getAttribute("aria-label") || a?.textContent?.trim().slice(0, 40) || a?.tagName; }));
    }
    const vp2 = viewportEl(k.page);
    const focusRing = await vp2.evaluate(el => { el.focus(); return getComputedStyle(el).outlineStyle + " " + getComputedStyle(el).outlineWidth; });
    // Walk button reachable by keyboard: Tab to "→" and press Enter.
    const right = k.page.getByRole("button", { name: "→" });
    await right.focus(); const x0 = await hunterX(k.page); await k.page.keyboard.press("Enter"); const x1 = await hunterX(k.page);
    // Escape inside the hall and on the scene.
    await vp2.focus(); await k.page.keyboard.press("Escape");
    const closeAfterEscape = await k.page.evaluate(() => window.__QA_CLOSE_CALLS__ ?? 0);
    const closeBtn = k.page.getByRole("button", { name: "Quitter la salle" });
    await closeBtn.focus(); await k.page.keyboard.press("Enter");
    const closeAfterButton = await k.page.evaluate(() => window.__QA_CLOSE_CALLS__ ?? 0);
    const needed = ["Quitter la salle", "Salle des Anciens", "←", "→"];
    const allReachable = needed.every(n => order.some(o => o && o.startsWith(n)));
    record(4, "Clavier : toutes les actions atteignables ; Échap / fermer appellent onClose",
      allReachable && x1 > x0 && closeAfterEscape >= 1 && closeAfterButton >= 1,
      { tabOrder: order, viewportFocusOutline: focusRing, arrowButtonByEnterMoved: { from: x0, to: x1 },
        onCloseAfterEscape: closeAfterEscape, onCloseAfterCloseButtonEnter: closeAfterButton - closeAfterEscape,
        note: "Le bouton d’action est désactivé hors portée (normal) ; il devient focusable au poste. La scène n’a aucun gestionnaire Échap ; en jeu Échap est capté par GameClient (menuBack) qui quitte tout l’écran Chronique." });
    await k.ctx.close();

    // ===== Mobile 390×844 =====
    const m = await openScene({ width: 390, height: 844 });
    await waitImages(m.page);
    await shot(m.page, "08-mobile-initial-390.png", { fullPage: true });
    const layoutMobileInitial = await layoutAudit(m.page, "390x844 initial");
    await viewportEl(m.page).focus();
    await walkTo(m.page, ceremony.QUATZA_MASK_CEREMONY_POSTS.altar);
    const layoutMobileAltar = await layoutAudit(m.page, "390x844 at altar (x=360)");
    await viewportEl(m.page).focus();
    await walkTo(m.page, ceremony.QUATZA_MASK_CEREMONY_POSTS.brazier);
    const layoutMobileBrazier = await layoutAudit(m.page, "390x844 at brazier (x=900)");
    await shot(m.page, "09-mobile-hunter-at-brazier-390.png", { fullPage: true });
    const layouts = [layoutDesktop, layoutMobileInitial, layoutMobileAltar, layoutMobileBrazier];
    const noOverflow = layouts.every(l => !l.pageHorizontalOverflow && !l.overflow.length);
    const readable = layouts.every(l => !l.small.length);
    const hunterFollowed = layouts.every(l => l.hunterVisibleInHall);
    record(5, "Mise en page 1440×900 et 390×844 : pas de débordement, texte lisible, chasseur visible",
      noOverflow && readable && hunterFollowed, { noOverflow, readable, hunterAlwaysVisibleInHall: hunterFollowed, layouts,
        mobileLog: m.log });
    await m.ctx.close();
  }

  const report = {
    scene: "app/game/QuatzaMaskCeremonyL03.tsx", date: "2026-12-05",
    scope: "Scène réelle + règles réelles + parseur/écrivain SaveGame réels, sauvegarde jouée (V68→V69→V90→Quatza-Rij→présentations). Hors GameClient (Échap global, persistSocialProgress).",
    browser: executablePath, deviceScaleFactor: 1,
    checks, passCount: checks.filter(c => c.status === "PASS").length, failCount: checks.filter(c => c.status === "FAIL").length,
    screenshots: shots,
  };
  await writeFile(resolve(output, "qa-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(checks.map(c => ({ id: c.id, status: c.status })), null, 0));
  console.log("report:", resolve(output, "qa-report.json"));
} finally {
  await browser?.close();
  if (started) await new Promise(ok => server.close(ok));
}
