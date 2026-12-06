// Real prepared film readers in a same-origin frame under their desktop CSP.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { APP_ORIGIN, documentPolicy } from "../desktop/protocol.mjs";
import { prepareArchiveDlcRuntime } from "./prepare-archive-dlc-runtime.mjs";
import { FILM_STATIC_CANDIDATES_20261205, FILM_READER_PORTRAITS } from "./lib/archive-film-visuals-20261204.mjs";
import { KOK_URSA_READER_PORTRAIT_20261205 } from "./lib/kok-ursa-profile-20261205.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output = path.resolve(process.argv[2] || path.join(root, "production/dlc-film-source-access-20261205/browser"));
const runtimeRoot = await mkdtemp(path.join(tmpdir(), "yautja-film-source-access-"));
const publicRoot = path.join(root, "public"), ids = ["killer-of-killers", "the-predator-2018"];
const inspectedPortraits = [KOK_URSA_READER_PORTRAIT_20261205, ...FILM_STATIC_CANDIDATES_20261205];
const catalogue = JSON.parse(await readFile(path.join(root, "app/game/data/archiveDlcCatalogue.json"), "utf8"));
const digest = value => createHash("sha256").update(value).digest("hex");
const checks = [], inputs = [], screenshots = [], decoded = [], errors = [], httpErrors = [], expectedFaults = [];
const served = new Map(), pinned = new Map(), denied = new Set();
const mark = (name, detail = {}) => checks.push({ name, ...detail });
async function pin(file, displayPath = file, kind = "repository") {
  if (pinned.has(displayPath)) return;
  const bytes = await readFile(file); inputs.push({ path: displayPath, kind, bytes: bytes.length, sha256: digest(bytes) }); pinned.set(displayPath, file);
}
async function pinTree(dir, displayDir, kind = "repository") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name), label = path.join(displayDir, entry.name);
    if (entry.isDirectory()) await pinTree(file, label, kind); else if (entry.isFile()) await pin(file, label, kind);
  }
}
await mkdir(output, { recursive: true });
await prepareArchiveDlcRuntime({ root, ids, outputRoot: runtimeRoot });
for (const file of [
  "scripts/qa-film-source-access-20261205.mjs", "scripts/prepare-archive-dlc-runtime.mjs",
  "scripts/lib/archive-film-visuals-20261204.mjs", "scripts/lib/avp-film-visuals-20261204.mjs",
  "scripts/lib/kok-ursa-profile-20261205.mjs", "scripts/lib/predator2-harrigan-portrait-20261205.mjs",
  "app/game/data/archiveDlcCatalogue.json", "app/game/data/kokUrsaPortraitRecovery20261205.json",
  "app/game/data/predator2018SourceRecovery20261205.json", "desktop/protocol.mjs",
  "public/game/sprites/v43/pit-arenas/arena-110-the-predator-2018-stargazer-lab/p0-depth.png",
  "public/game/sprites/v43/pit-arenas/arena-111-the-predator-2018-school-field/p0-depth.png",
  "public/game/sprites/v43/pit-arenas/arena-112-the-predator-2018-forest-crash/p0-depth.png",
]) await pin(path.join(root, file), file);
for (const portrait of FILM_READER_PORTRAITS.filter(item => ids.includes(item.packId))) {
  await pin(path.join(publicRoot, portrait.src.slice(1)), "public" + portrait.src);
}
for (const id of ids) {
  const pack = catalogue.find(pack => pack.id === id);
  await pinTree(path.join(root, pack.sourceRoot), pack.sourceRoot);
  for (const overlay of pack.assetOverlays || []) await pinTree(path.join(root, overlay.sourceRoot), overlay.sourceRoot);
  await pinTree(path.join(runtimeRoot, id), "public/game/dlc/" + id, "prepared-runtime");
}
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };
let origin;
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost"), pathname = decodeURIComponent(url.pathname);
    if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    if (pathname === "/") {
      const id = url.searchParams.get("id"), owner = url.searchParams.get("owner") || "film-source-access-A";
      if (!ids.includes(id) || !/^[a-zA-Z0-9-]+$/.test(owner)) { res.writeHead(400); res.end("Invalid fixture"); return; }
      res.setHeader("Content-Type", mime[".html"]);
      res.setHeader("Content-Security-Policy", documentPolicy(APP_ORIGIN + "/").replaceAll(APP_ORIGIN, origin));
      res.end(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Lecteur DLC · consultation graphique</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}iframe{display:block;width:100%;height:100%;border:0}</style></head><body><iframe title="Lecteur DLC" src="/game/dlc/${id}/index.html?owner=${owner}"></iframe><script src="/qa-host.js"></script></body></html>`);
      return;
    }
    if (pathname === "/qa-host.js") {
      res.setHeader("Content-Type", mime[".js"]);
      res.end("window.__filmAccessMessages=[];window.addEventListener('message',event=>{if(event.origin===location.origin)window.__filmAccessMessages.push(event.data)});");
      return;
    }
    if (denied.has(pathname)) { res.writeHead(404); res.end("Intentional missing-image QA scenario"); return; }
    const prepared = pathname.startsWith("/game/dlc/"), base = prepared ? runtimeRoot : publicRoot;
    const file = path.resolve(base, "." + (prepared ? pathname.slice("/game/dlc".length) : pathname));
    if (!file.startsWith(base + path.sep)) { res.writeHead(403); res.end(); return; }
    const bytes = await readFile(file);
    if (pathname.endsWith(".html")) res.setHeader("Content-Security-Policy", documentPolicy(APP_ORIGIN + pathname).replaceAll(APP_ORIGIN, origin));
    res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
    res.setHeader("Content-Length", bytes.length); res.setHeader("Cache-Control", "no-store");
    served.set(pathname, { path: pathname, bytes: bytes.length, sha256: digest(bytes) });
    res.end(bytes);
  } catch (error) { res.writeHead(error.code === "ENOENT" ? 404 : 500); res.end("Source unavailable"); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"], headless: true });
const browserVersion = browser.version();
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await context.addInitScript(() => {
  const observations = { draws: [], transitions: [] };
  window.__filmAccessQa = observations;
  const original = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
    if (image?.src) { const src = new URL(image.src).pathname; if (!observations.draws.includes(src)) observations.draws.push(src); }
    return original.call(this, image, ...args);
  };
  const storage = () => Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)]));
  const snapshot = () => {
    const kok = window.__KOK_TEST__, tp = window.__TP_NATIVE_API;
    if (kok) return JSON.parse(JSON.stringify({
      campaign: kok.state.campaign, chapterIndex: kok.state.chapterIndex, roomIndex: kok.state.roomIndex,
      player: kok.state.player, enemies: kok.state.enemies, companions: kok.state.companions,
      score: kok.state.score, stats: kok.state.stats, gallery: kok.state.gallery,
      unlocked: kok.state.unlocked, completed: kok.state.completed, collectibles: kok.state.collectibles,
      mastery: kok.state.mastery, activeWeapon: kok.state.activeWeapon, storage: storage(),
    }));
    if (tp) { const value = { ...tp.getSnapshot() }; delete value.screen; return { ...value, storage: storage() }; }
    return null;
  };
  observations.snapshot = snapshot;
  let pending;
  window.addEventListener("click", event => {
    const button = event.target?.closest?.("#galleryBtn,#galleryClose,#codex,#back");
    if (button && snapshot()) pending = { control: button.id, before: snapshot(), focusBefore: document.activeElement?.id || "" };
  }, true);
  window.addEventListener("click", () => {
    if (!pending) return;
    observations.transitions.push({ ...pending, after: snapshot(), focusAfter: document.activeElement?.id || "" }); pending = null;
  });
});
let page, frame, result;
async function fresh(id, owner = "film-source-access-A", viewport = { width: 1440, height: 1100 }) {
  if (page) await page.close();
  page = await context.newPage(); await page.setViewportSize(viewport); page.setDefaultTimeout(15000);
  page.on("pageerror", error => errors.push({ id, message: error.message }));
  page.on("console", message => { if (message.type() === "error") errors.push({ id, message: message.text() }); });
  page.on("response", response => { if (response.status() >= 400) httpErrors.push({ id, path: new URL(response.url()).pathname, status: response.status() }); });
  await page.goto(`${origin}/?id=${id}&owner=${owner}`, { waitUntil: "networkidle" });
  frame = page.frames().find(item => item.url().includes("/game/dlc/" + id + "/index.html"));
  assert(frame); await frame.waitForFunction(() => window.YautjaArchiveHost?.ready);
}
async function capture(name) {
  const file = path.join(output, name + ".png"); await page.screenshot({ path: file, fullPage: false });
  const bytes = await readFile(file); screenshots.push({ file: name + ".png", bytes: bytes.length, sha256: digest(bytes), viewport: page.viewportSize() });
}
async function nativeOpen(id) {
  const control = frame.locator(id === "killer-of-killers" ? "#galleryBtn" : "#codex");
  await control.focus(); await page.keyboard.press("Enter");
  await frame.locator("[data-archive-film-portraits]").waitFor({ state: "visible" });
  assert.equal(await control.evaluate(element => element === document.activeElement), true, "The new DOM content does not steal focus");
}
async function nativeClose(id) {
  await frame.locator(id === "killer-of-killers" ? "#galleryClose" : "#back").click();
  if (id === "killer-of-killers") assert.equal(await frame.locator("#galleryOverlay").evaluate(element => element.classList.contains("show")), false);
  else assert.equal(await frame.locator("[data-archive-film-portraits]").count(), 0);
}
async function portraitChecks(id) {
  const portrait = inspectedPortraits.find(item => item.packId === id);
  const figure = frame.locator(`[data-archive-film-portrait="${portrait.id}"]`), image = figure.locator(":scope > img");
  await image.scrollIntoViewIfNeeded(); await image.evaluate(image => image.decode());
  assert.deepEqual(await image.evaluate(image => [image.naturalWidth, image.naturalHeight]), [portrait.width, portrait.height]);
  assert.equal(await image.getAttribute("src"), portrait.src); assert.equal(served.get(portrait.src)?.sha256, portrait.sha256);
  if (portrait.statusLabel) {
    assert.equal(await figure.getAttribute("data-source-identity"), portrait.sourceIdentityId);
    assert.equal(await figure.getAttribute("data-source-status"), "generated-reconstruction-candidate");
    assert.match(await figure.locator("[data-archive-film-candidate-status]").innerText(), /générée.*candidat statique non validé/);
  } else {
    assert.equal(portrait.id, "ursa");
    assert((await figure.innerText()).includes(portrait.description));
    assert.match(await figure.innerText(), /validation artistique humaine ouvertes/);
  }
  const provenance = "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/" + portrait.provenanceCommit + "/" + portrait.provenancePath;
  assert.equal(await figure.getByRole("link", { name: "Provenance", exact: true }).getAttribute("href"), provenance);
  assert.equal(await figure.getByRole("link", { name: "Image source", exact: true }).getAttribute("href"), portrait.src);
  await figure.getByRole("link", { name: "Image source", exact: true }).focus();
  await page.keyboard.press("Tab");
  assert.equal(await figure.getByRole("link", { name: "Provenance", exact: true }).evaluate(element => element === document.activeElement), true);
  await page.keyboard.press("Shift+Tab");
  assert.equal(await figure.getByRole("link", { name: "Image source", exact: true }).evaluate(element => element === document.activeElement), true);
  if (id === "killer-of-killers") assert.equal(await frame.locator("#mapOverlay").evaluate(element => element.classList.contains("show")), false);
  if (portrait.limits?.length) {
    await figure.locator("summary").focus(); await page.keyboard.press("Enter");
    assert.equal(await figure.locator("details").getAttribute("open"), "");
    const limits = await figure.locator("details").innerText();
    for (const limit of portrait.limits) assert(limits.includes(limit));
  }
  for (const reference of portrait.sourceReferences) {
    const href = typeof reference === "string" ? reference : reference.src;
    const referenceScope = portrait.limits?.length ? figure.locator("details") : figure;
    assert.equal(await referenceScope.locator(`a[href="${href}"]`).count(), 1);
  }
  if (portrait.limits?.length) {
    await page.keyboard.press("Enter");
    assert.equal(await figure.locator("details").getAttribute("open"), null);
  }
  decoded.push({ id: portrait.id, src: portrait.src, width: portrait.width, height: portrait.height, sha256: portrait.sha256 });
  mark("candidate-native-source-provenance-and-keyboard-links", { id: portrait.id, limitsPanelTested: Boolean(portrait.limits?.length) });
  return figure;
}

try {
  for (const id of ids) {
    await fresh(id);
    if (id === "killer-of-killers") {
      await frame.waitForFunction(() => document.querySelector("[data-kok-ursa-profile-source]")?.dataset.loadState === "ready");
      const profileImage = frame.locator("#portrait"), profilePanel = frame.locator("[data-kok-ursa-profile-source]");
      assert.equal(await profilePanel.count(), 1);
      assert.equal(await profileImage.getAttribute("src"), KOK_URSA_READER_PORTRAIT_20261205.src);
      await profileImage.evaluate(image => image.decode());
      assert.deepEqual(await profileImage.evaluate(image => [image.naturalWidth, image.naturalHeight]), [1402, 1122]);
      for (const reference of KOK_URSA_READER_PORTRAIT_20261205.sourceReferences) assert.equal(await profilePanel.locator(`a[href="${reference.src}"]`).count(), 1);
      mark("published-ursa-profile-remains-ready-once-with-original-reference-links");
      await frame.locator("#startBtn").click();
      if (await frame.locator("#sceneContinue").isVisible()) await frame.locator("#sceneContinue").click();
      await frame.waitForFunction(() => window.__filmAccessQa.draws.some(src => /\/ursa_(idle|walk)\.png$/.test(src)));
      await frame.locator("#galleryBtn").focus(); await page.keyboard.press("Tab");
      assert.equal(await frame.locator("#mapOverlay").evaluate(element => element.classList.contains("show")), true);
      await page.keyboard.press("Escape");
      assert.equal(await frame.locator("#mapOverlay").evaluate(element => element.classList.contains("show")), false);
      mark("kok-native-tab-map-and-escape-remain-functional-outside-new-card");
    }
    for (let turn = 0; turn < 3; turn++) {
      await nativeOpen(id);
      assert.equal(await frame.locator("[data-archive-film-portraits]").count(), 1);
      assert.equal(await frame.locator("[data-archive-film-portrait]").count(), id === "killer-of-killers" ? 3 : 1);
      if (turn === 0) {
        const figure = await portraitChecks(id);
        const before = await frame.evaluate(() => window.__filmAccessQa.snapshot());
        await page.waitForTimeout(120);
        assert.deepEqual(await frame.evaluate(() => window.__filmAccessQa.snapshot()), before);
        mark("native-consultation-keeps-actors-progression-and-storage-stable", { id });
        await figure.scrollIntoViewIfNeeded(); await capture(id + "-candidate-desktop");
      }
      await nativeClose(id);
    }
    const transitions = await frame.evaluate(() => window.__filmAccessQa.transitions);
    assert.equal(transitions.length, 6);
    for (const transition of transitions) assert.deepEqual(transition.after, transition.before, id + ": " + transition.control);
    mark("three-native-open-close-cycles-preserve-state-and-no-duplicate-panel", { id, transitions });
    await frame.evaluate(() => { window.YautjaArchiveHost.storage.setItem("film-source-sentinel", "owner-A"); window.YautjaArchiveHost.setPaused(true); });
    const frozen = await frame.evaluate(() => ({ now: window.YautjaArchiveHost.now(), state: window.__filmAccessQa.snapshot(), canvas: document.querySelector("canvas").toDataURL() }));
    await page.waitForTimeout(120);
    assert.deepEqual(await frame.evaluate(() => ({ now: window.YautjaArchiveHost.now(), state: window.__filmAccessQa.snapshot(), canvas: document.querySelector("canvas").toDataURL() })), frozen);
    assert.equal(await frame.evaluate(() => document.body.inert), true);
    await frame.evaluate(() => window.YautjaArchiveHost.setPaused(false));
    assert.equal(await frame.evaluate(() => document.body.inert), false);
    mark("host-pause-resume-preserves-clock-canvas-actors-and-storage", { id });
    await nativeOpen(id);
    await frame.locator("[data-archive-film-portraits]").getByRole("link", { name: "Image source", exact: true }).first().focus();
    await page.keyboard.press("Alt+Escape");
    await page.waitForFunction(id => window.__filmAccessMessages.some(message => message.type === "yautja:archive-dlc:return" && message.id === id && message.owner === "film-source-access-A"), id);
    mark("native-alt-escape-reaches-parent-with-correct-owner", { id });
    const drawn = await frame.evaluate(() => window.__filmAccessQa.draws);
    for (const portrait of inspectedPortraits) assert.equal(drawn.includes(portrait.src), false);
    mark("candidate-stills-never-enter-native-canvas-draws", { id, observedNativeImagePaths: drawn });
    await fresh(id, "film-source-access-B");
    assert.equal(await frame.evaluate(() => window.YautjaArchiveHost.storage.getItem("film-source-sentinel")), null);
    await fresh(id);
    assert.equal(await frame.evaluate(() => window.YautjaArchiveHost.storage.getItem("film-source-sentinel")), "owner-A");
    mark("owner-scoped-storage-survives-reader-reload-and-isolation", { id });
    if (id === "killer-of-killers") {
      await frame.locator("#startBtn").click();
      if (await frame.locator("#sceneContinue").isVisible()) await frame.locator("#sceneContinue").click();
    }
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await nativeOpen(id);
      const portrait = inspectedPortraits.find(item => item.packId === id);
      const figure = frame.locator(`[data-archive-film-portrait="${portrait.id}"]`);
      await figure.locator(":scope > img").scrollIntoViewIfNeeded();
      await figure.locator(":scope > img").evaluate(image => image.decode());
      const overflow = await figure.evaluate(element => ({ width: element.clientWidth, scroll: element.scrollWidth, viewport: innerWidth, left: element.getBoundingClientRect().left, right: element.getBoundingClientRect().right }));
      assert(overflow.scroll <= overflow.width + 1 && overflow.left >= 0 && overflow.right <= width + 1, JSON.stringify(overflow));
      if ((id === "killer-of-killers" && width === 390) || (id === "the-predator-2018" && width === 320)) {
        if (id === "killer-of-killers") await figure.evaluate(element => element.scrollIntoView({ block: "start" }));
        await capture(id + "-candidate-mobile-" + width);
      }
      await nativeClose(id);
      mark("mobile-candidate-card-fits-and-native-return-works", { id, width, overflow });
    }
  }
  assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []);
  for (const input of inputs) assert.equal(digest(await readFile(pinned.get(input.path))), input.sha256, "Input changed during QA: " + input.path);
  // Explicitly inject one missing portrait in a fresh context. No substitute
  // pixels are returned, and the native Retour control must remain functional.
  const faultPortrait = FILM_STATIC_CANDIDATES_20261205.find(item => item.packId === "the-predator-2018");
  denied.add(faultPortrait.src);
  const faultContext = await browser.newContext(), faultPage = await faultContext.newPage();
  faultPage.on("response", response => { if (response.status() >= 400) expectedFaults.push({ path: new URL(response.url()).pathname, status: response.status() }); });
  await faultPage.goto(`${origin}/?id=the-predator-2018&owner=film-source-access-fault`);
  const faultFrame = faultPage.frames().find(item => item.url().includes("/game/dlc/the-predator-2018/index.html"));
  await faultFrame.waitForFunction(() => window.YautjaArchiveHost?.ready);
  await faultFrame.locator("#codex").click();
  const missingImage = faultFrame.locator(`[data-archive-film-portrait="${faultPortrait.id}"] > img`);
  await missingImage.scrollIntoViewIfNeeded();
  assert.equal(await missingImage.evaluate(async image => { try { await image.decode(); return "decoded"; } catch { return "unavailable"; } }), "unavailable");
  await faultFrame.locator("#back").click();
  assert.equal(await faultFrame.locator("[data-archive-film-portraits]").count(), 0);
  assert.equal(await faultFrame.evaluate(() => window.YautjaArchiveHost.ready), true);
  assert.deepEqual(expectedFaults, [{ path: faultPortrait.src, status: 404 }]);
  await faultContext.close(); denied.clear();
  mark("intentional-missing-image-keeps-native-return-working-without-substitute", { expectedFaults });
  result = { status: "PASS", checkedAt: new Date().toISOString(), browserVersion, checks, decoded, screenshots, errors, httpErrors, expectedFaults, inputs, served: [...served.values()],
    scope: "Actual prepared KOK V0.5 and The Predator 2018 V0.5 readers, same-origin frame, desktop CSP, native consultation controls, pause and owner storage. No full campaign, new actor art, animation or human artistic validation is inferred.",
    keyboardScope: "Tabulation entre les liens des fiches après mise au focus : Tab et Shift+Tab. Ouverture/fermeture des limites de Fugitive par Entrée sur summary. La fiche Ursa publiée et son Profil sont conservés sans ajout de volet. La gestion globale historique de Tab dans KOK demeure active hors fiche ; aucune qualification générale de son accessibilité clavier.",
    mobileScope: "Fiches candidates à 390 et 320 pixels : image décodée, absence de débordement horizontal propre à la fiche et retour natif fonctionnel. La disposition et les barres de commandes historiques des lecteurs ne sont pas modifiées ni qualifiées globalement." };
} catch (error) {
  result = { status: "FAIL", checkedAt: new Date().toISOString(), browserVersion, failure: error.stack, checks, decoded, screenshots, errors, httpErrors, expectedFaults, inputs, served: [...served.values()] };
  if (page) await capture("failure").catch(() => {});
  process.exitCode = 1;
} finally {
  await writeFile(path.join(output, "report.json"), JSON.stringify(result, null, 2) + "\n");
  await browser.close(); await new Promise(resolve => server.close(resolve)); await rm(runtimeRoot, { recursive: true, force: true });
}
console.log(JSON.stringify({ status: result.status, checks: checks.length, decoded: decoded.length, screenshots: screenshots.length, errors, httpErrors, expectedFaults, failure: result.failure }, null, 2));
