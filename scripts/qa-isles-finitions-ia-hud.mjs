#!/usr/bin/env node
/**
 * ISLES-FINITIONS-IA-HUD browser recipe: production IslesModeV1 (archipelago) bundled with esbuild (fixture
 * tests/browser/isles-hud-aaa.fixture.tsx), served locally, driven in Chromium. JPEG captures (quality 80) into
 * production/qa/evidence/isles-finitions-ia-hud-20261215/:
 *  - the Bio-mask HUD at 1280×720 and at 844×390 (touch) with a radio toast shown in full (no ellipsis, no clamp),
 *    then the same toast fading out once its line is over;
 *  - the 844×390 ability bar unfolded;
 *  - a drawer opened with a gamepad: a standard pad is injected into the page (navigator.getGamepads replaced by an
 *    init script) and LB + ↓ / LB + ← / Start are pressed on it;
 *  - an adult person going up the wind to look after catching the hunter's smell (people.scent).
 * Checks: no overlap between the HUD boxes of the default screen, the centre of the screen (40 % × 40 %) free of HUD
 * boxes, the radio text not truncated, no page error. Game side only QA hooks (place, travel, people, scent, suiteRadio,
 * vision). /game and /audio are served read-only from ISLES_ASSET_ROOT (default ../yautja-la-longue-chasse/public).
 * Usage: node scripts/qa-isles-finitions-ia-hud.mjs. SwiftShader: no player performance measured.
 */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const {chromium} = require("playwright");
const sharp = require("sharp");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, process.env.ISLES_QA_OUTPUT ?? "production/qa/evidence/isles-finitions-ia-hud-20261215");
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? resolve(root, "../yautja-la-longue-chasse/public"));
const only = new Set((process.env.ISLES_QA_ONLY ?? "hud,pad,people").split(","));
const PAD = {modifier: 4, next: 13, close: 14, start: 9};
/** A line of the Radio des Îles of the suite (islesBibleSuiteRadioV1), long enough to have been cut at 844×390. */
const RADIO = "Radio des Îles — Des véhicules sans plaque autour du complexe de viande d'Old Harbor. La mairie ne commente pas.";
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-finitions", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const missing = new Set();
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { missing.add(url); res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}:root{--font-display:"Arial Narrow","Roboto Condensed",sans-serif;--font-body:Inter,system-ui,sans-serif}</style><div id="root"></div><script src="/fixture.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = {story: "ISLES-FINITIONS-IA-HUD", startedAt: new Date().toISOString(), checks: [], captures: [], errors: [],
  note: "SwiftShader (logiciel) : aucune mesure de performance joueur. La manette est simulée par un état Gamepad injecté dans la page."};
let browser, failure;
const check = async (name, run) => { const evidence = await run(); report.checks.push({name, status: "PASS", evidence}); console.log("PASS " + name, JSON.stringify(evidence).slice(0, 500)); };
const capture = async (target, name) => { await target.screenshot({path: resolve(out, name + ".jpg"), type: "jpeg", quality: 80}); report.captures.push(name + ".jpg"); };
const settle = (target, ms) => target.waitForTimeout(ms);
const q = (target, body, arg) => target.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);

/** A standard gamepad the page reads through navigator.getGamepads (state in window.__qaPad). */
const PAD_SCRIPT = () => {
  window.__qaPad = {on: false, buttons: new Array(17).fill(0), axes: [0, 0, 0, 0]};
  const read = () => {
    const s = window.__qaPad;
    s.reads = (s.reads ?? 0) + 1;
    if (!s.on) return [null, null, null, null];
    return [{id: "QA standard pad", index: 0, connected: true, mapping: "standard", timestamp: performance.now(), axes: s.axes.slice(),
      buttons: s.buttons.map(v => ({pressed: !!v, touched: !!v, value: v ? 1 : 0})), vibrationActuator: null}, null, null, null];
  };
  Object.defineProperty(Navigator.prototype, "getGamepads", {configurable: true, value: read});
};
const pad = (target, buttons) => target.evaluate(list => { const s = window.__qaPad; s.on = true; s.buttons = s.buttons.map((_, i) => list.includes(i) ? 1 : 0); }, buttons);

/** HUD boxes of the screen, overlaps, centre crossings, and the radio toast (truncated or not). */
const measure = target => target.evaluate(() => {
  const pick = [
    ...document.querySelectorAll("[data-isles-play-v1] > header > *"),
    ...document.querySelectorAll("[data-isles-hud-v1] [data-group]"),
    ...document.querySelectorAll("[data-isles-hud-rail]"),
    ...document.querySelectorAll("[data-isles-hud-context-stack] > *"),
    ...document.querySelectorAll("[data-isles-fps-footer] > :not([data-isles-hud-context-stack]):not([aria-label='Commandes de chasse'])"),
    ...document.querySelectorAll("[data-isles-fps-footer] > [aria-label='Commandes de chasse'] > :not([data-isles-hud-ability-bar])"),
    ...document.querySelectorAll("[data-isles-fps-footer] [data-isles-hud-ability-bar], [data-isles-fps-footer] [data-isles-biomask-panel]"),
    ...document.querySelectorAll("[data-isles-play-v1] details[data-isles-hud-drawer-panel], [data-isles-bible], [data-isles-suite-toggle], [data-isles-suite-objective], [data-isles-suite-radio], [data-isles-suite-subtitle], [data-isles-suite-boss], [data-isles-suite-trial], [data-isles-scene], [data-isles-hud-caption], [data-isles-hud-banner], [data-isles-hud-notices] > *, [data-isles-hud-abilities-toggle]"),
  ];
  const seen = new Set(), rects = [];
  for (const el of pick) {
    if (seen.has(el)) continue; seen.add(el);
    const style = getComputedStyle(el), r = el.getBoundingClientRect();
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0 || r.width < 1 || r.height < 1) continue;
    rects.push({name: (el.getAttribute("aria-label") ?? Object.keys(el.dataset ?? {})[0] ?? el.tagName) + ":" + (el.textContent ?? "").trim().slice(0, 24),
      left: r.left, top: r.top, width: r.width, height: r.height});
  }
  const vw = innerWidth, vh = innerHeight;
  let used = 0;
  for (const r of rects) { const w = Math.min(r.left + r.width, vw) - Math.max(r.left, 0), h = Math.min(r.top + r.height, vh) - Math.max(r.top, 0); if (w > 0 && h > 0) used += w * h; }
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (a.left < b.left + b.width - 1 && b.left < a.left + a.width - 1 && a.top < b.top + b.height - 1 && b.top < a.top + a.height - 1) overlaps.push([a.name, b.name]);
  }
  const zone = {left: vw * 0.3, top: vh * 0.3, right: vw * 0.7, bottom: vh * 0.7};
  const centre = rects.filter(r => r.left < zone.right && zone.left < r.left + r.width && r.top < zone.bottom && zone.top < r.top + r.height).map(r => r.name);
  const radio = document.querySelector("[data-isles-suite-radio]");
  const rr = radio?.getBoundingClientRect(), rs = radio && getComputedStyle(radio);
  const play = document.querySelector("[data-isles-play-v1]");
  return {viewport: vw + "x" + vh, centre, clear: Math.round((1 - used / (vw * vh)) * 1000) / 10, overlaps,
    rects: rects.map(r => r.name + " @" + [r.left, r.top, r.width, r.height].map(Math.round).join(",")),
    radio: radio ? {text: radio.textContent, box: [rr.left, rr.top, rr.width, rr.height].map(Math.round), inViewport: rr.left >= 0 && rr.top >= 0 && rr.right <= vw && rr.bottom <= vh,
      truncated: radio.scrollWidth > radio.clientWidth + 1 || radio.scrollHeight > radio.clientHeight + 1, opacity: Number(rs.opacity), leaving: radio.hasAttribute("data-isles-suite-radio-leaving")} : null,
    layout: play?.dataset.islesHudLayout, drawer: play?.dataset.islesHudDrawer, paused: play?.dataset.islesPaused, abilities: play?.dataset.islesHudAbilities, device: play?.dataset.islesHudDevice};
});

async function enterWorld(target) {
  target.on("pageerror", error => report.errors.push(error.message));
  target.on("console", message => { if (message.type() === "error" && !/Failed to load resource|WebGL|GPU stall/.test(message.text())) report.errors.push(message.text()); });
  await target.goto(origin);
  await target.locator("[data-isles-start=world]").click({timeout: 60000});
  await target.waitForFunction(() => window.__islesV1?.kind === "world" && document.querySelector("[data-isles-hud-v1]") && window.__islesV1.suite?.(), null, {timeout: 120000});
  await target.locator("[data-isles-place]").waitFor({timeout: 60000});
  await settle(target, 3000);
}
/** Radio on air, the screen measured with the toast in full; then the line ends and the toast fades out. */
async function radioChecks(target, prefix) {
  await q(target, (q, text) => q.suiteRadio(text), RADIO);
  await target.locator("[data-isles-suite-radio]").waitFor({timeout: 5000});
  await settle(target, 900);
  const m = await measure(target);
  await capture(target, prefix + "-01-radio-entiere");
  assert.ok(m.radio, "radio toast shown");
  assert.equal(m.radio.text, RADIO, "the whole line in the DOM");
  assert.equal(m.radio.truncated, false, "radio toast not truncated: " + JSON.stringify(m.radio));
  assert.ok(m.radio.inViewport, "radio toast inside the screen");
  assert.deepEqual(m.overlaps, [], "no overlap with the toast");
  assert.deepEqual(m.centre, [], "centre of the screen free of HUD boxes");
  await q(target, q => q.suiteRadio(null));
  await target.locator("[data-isles-suite-radio-leaving]").waitFor({timeout: 3000});
  await settle(target, 350);
  const fading = await measure(target);
  assert.ok(fading.radio?.leaving && fading.radio.opacity > 0 && fading.radio.opacity < 1, "fading: " + JSON.stringify(fading.radio));
  await capture(target, prefix + "-02-radio-fondu");
  await target.locator("[data-isles-suite-radio]").waitFor({state: "detached", timeout: 4000});
  return {clear: m.clear, radio: m.radio, fadingOpacity: fading.radio.opacity, centre: m.centre, overlaps: m.overlaps};
}

try {
  browser = await chromium.launch();
  if (only.has("hud") || only.has("pad")) {
    const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
    await context.addInitScript(PAD_SCRIPT);
    const page = await context.newPage();
    await enterWorld(page);
    await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click({position: {x: 640, y: 400}});
    await settle(page, 1000);
    if (only.has("hud")) await check("1280×720: radio toast in full, then fading out", () => radioChecks(page, "1280"));
    if (only.has("pad")) await check("gamepad: LB + ↓ opens the drawers in turn, LB + ← and Start close them, ↓ does not toggle the vision", async () => {
      const state = () => page.evaluate(() => ({drawer: document.querySelector("[data-isles-play-v1]").dataset.islesHudDrawer, paused: document.querySelector("[data-isles-play-v1]").dataset.islesPaused}));
      // Held long enough for several frames of the software renderer (SwiftShader draws a few frames a second).
      const chord = async button => { await pad(page, [PAD.modifier]); await settle(page, 600); await pad(page, [PAD.modifier, button]); await settle(page, 900);
        await pad(page, [PAD.modifier]); await settle(page, 500); await pad(page, []); await settle(page, 900); };
      report.padRead = await page.evaluate(() => { window.__qaPad.on = true; const g = navigator.getGamepads()[0]; return g ? {id: g.id, buttons: g.buttons.length} : null; });
      report.frameRate = await page.evaluate(() => new Promise(done => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(tick); else done(n); }; requestAnimationFrame(tick); }));
      await pad(page, []); await settle(page, 500);
      const vision = await page.evaluate(() => window.__islesV1.vision?.());
      await chord(PAD.next);
      const first = await state();
      report.padReads = await page.evaluate(() => window.__qaPad.reads);
      assert.equal(first.drawer, "etat", "LB + ↓: État");
      await page.locator("aside[aria-label='État du chasseur']").waitFor({timeout: 5000});
      await settle(page, 300);
      await capture(page, "1280-03-tiroir-manette-etat");
      assert.equal(await page.evaluate(() => window.__islesV1.vision?.()), vision, "↓ held with LB does not toggle the vision");
      await chord(PAD.next);
      const second = await state();
      assert.equal(second.drawer, "contrats", "LB + ↓ again: Contrats");
      await settle(page, 300);
      await capture(page, "1280-04-tiroir-manette-contrats");
      await chord(PAD.close);
      const closed = await state();
      assert.deepEqual(closed, {drawer: "none", paused: "false"}, "LB + ←: closed");
      await chord(PAD.next);
      await pad(page, [PAD.start]); await settle(page, 900); await pad(page, []); await settle(page, 900);
      const started = await state();
      assert.deepEqual(started, {drawer: "none", paused: "false"}, "Start closes the drawer before pausing");
      await pad(page, [PAD.start]); await settle(page, 900); await pad(page, []); await settle(page, 900);
      const paused = await state();
      assert.equal(paused.paused, "true", "Start with no drawer: pause");
      await pad(page, [PAD.start]); await settle(page, 900); await pad(page, []); await settle(page, 900);
      return {first, second, closed, started, paused, device: (await measure(page)).device};
    });
    await context.close();
  }
  if (only.has("hud")) await check("844×390 touch: radio toast in full, centre free, ability bar unfolded with room", async () => {
    const touch = await browser.newContext({viewport: {width: 844, height: 390}, deviceScaleFactor: 1, hasTouch: true, isMobile: true});
    const p = await touch.newPage();
    await enterWorld(p);
    await p.locator("[data-isles-hud-rail]").waitFor();
    await settle(p, 800);
    const base = await measure(p);
    await capture(p, "844-00-defaut");
    report.measure844 = base;
    assert.deepEqual(base.overlaps, [], "no overlap at 844×390");
    assert.deepEqual(base.centre, [], "centre of the screen free of HUD boxes at 844×390");
    const radio = await radioChecks(p, "844");
    await p.locator("[data-isles-hud-abilities-toggle]").tap();
    await p.locator("[data-isles-action=KeyE]").waitFor({timeout: 3000});
    await settle(p, 300);
    const bar = await p.evaluate(() => {
      const el = document.querySelector("[data-isles-hud-ability-bar]"), r = el.getBoundingClientRect();
      const nodes = [...el.querySelectorAll("button")].filter(b => b.getClientRects().length && b.checkVisibility()), buttons = nodes.map(b => b.getBoundingClientRect());
      const shown = buttons.filter(b => b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1 && b.top >= 0 && b.bottom <= innerHeight);
      const cut = nodes.filter((b, i) => !shown.includes(buttons[i]) || b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim() + " @" + [b.getBoundingClientRect().left, b.getBoundingClientRect().top, b.getBoundingClientRect().width].map(Math.round).join(","));
      return {box: [r.left, r.top, r.width, r.height].map(Math.round), buttons: buttons.length, fullyShown: shown.length, cut, minWidth: Math.round(Math.min(...buttons.map(b => b.width))),
        minHeight: Math.round(Math.min(...buttons.map(b => b.height))), scrolls: el.scrollWidth > el.clientWidth + 1, rows: new Set(buttons.map(b => Math.round(b.top))).size};
    });
    const open = await measure(p);
    await capture(p, "844-03-aptitudes-ouvertes");
    report.bar844 = bar;
    assert.equal(bar.fullyShown, bar.buttons, "every ability button fits on screen: " + JSON.stringify(bar));
    assert.deepEqual(bar.cut, [], "no ability label cut");
    assert.deepEqual(open.overlaps, [], "the unfolded bar overlaps no other HUD box");
    assert.ok(bar.minHeight >= 34, "touch targets ≥ 34 px high");
    await touch.close();
    return {base: {clear: base.clear, centre: base.centre}, radio, bar, open: {overlaps: open.overlaps, centre: open.centre}};
  });
  if (only.has("people")) await check("people: an armed adult catches the smell on the wind and goes up the wind to look", async () => {
    const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
    const p = await context.newPage();
    await enterWorld(p);
    await p.locator('[data-isles-play-v1] > canvas[tabindex="0"]').click({position: {x: 640, y: 400}});
    const sites = await q(p, q => q.archipelago().sites.map(s => ({id: s.id, name: s.name, x: s.x, z: s.z, stamp: s.stamp})));
    const preferred = ["chasseur", "garde-forestier", "braconnier", "vigile", "policier", "garde-prive", "douanier"];
    // Thermal sights see a cloaked hunter by his heat: those types are left out, the smell alone must reach the person.
    const living = JSON.parse(await readFile(resolve(root, "app/game/data/islesLivingWorldV1.json"), "utf8"));
    const thermal = new Set(Object.entries(living.people.types).filter(([, t]) => t.thermal || t.dog).map(([id]) => id));
    /** Where to stand: upwind of the person (the wind carries the smell to it) and behind its back, `meters` away; in a light
     * wind (the smell spreads round) straight behind its back. Null when the wind blows from its face. */
    const spot = (x, air, meters) => {
      const fx = Math.sin(x.yaw), fz = Math.cos(x.yaw), len = Math.hypot(air?.x ?? 0, air?.z ?? 0);
      if (!air || len < 1e-6 || (air.speed ?? 0) < 2) return {x: x.x - fx * meters, z: x.z - fz * meters};
      const ux = -air.x / len, uz = -air.z / len;
      return fx * ux + fz * uz < -0.3 ? {x: x.x + ux * meters, z: x.z + uz * meters} : null;
    };
    let found = null;
    // Zones whose data put a big-game hunter or a forest guard there (islesLivingWorldV1 people.islands), open ground first.
    const huntingZones = ["14.3", "14.1", "13.3", "2.1", "2.2", "14.4"];
    const ordered = huntingZones.flatMap(id => sites.filter(s => String(s.id) === id)).concat(sites.filter(s => !huntingZones.includes(String(s.id))));
    for (const site of ordered.slice(0, 40)) {
      await q(p, (q, s) => q.travel(s.x, s.z), site);
      await settle(p, 3500);
      await q(p, q => q.forceWeather("clair"));
      for (let tries = 0; tries < (huntingZones.includes(String(site.id)) ? 5 : 1) && !found; tries++) {
      if (tries) await settle(p, 2000);
      const people = await q(p, q => q.people());
      const actor = await q(p, q => q.actor());
      const air = (await q(p, q => q.scent(10))).air;
      (report.peopleSites ??= []).push({site: site.id, armed: people.filter(x => x.armed && !x.dead).map(x => x.type + ":" + x.state + ":" + Math.round(Math.hypot(x.x - actor.x, x.z - actor.z)))});
      const pickOne = people.filter(x => x.armed && !x.dead && !x.aboard && x.state === "idle" && !thermal.has(x.type) && (preferred.includes(x.type) || site !== ordered[0]) && Math.hypot(x.x - actor.x, x.z - actor.z) < 120 && spot(x, air, 7))
        .sort((a, b) => (preferred.indexOf(a.type) + 99) % 99 - (preferred.indexOf(b.type) + 99) % 99);
      if (pickOne.length) found = {site, person: pickOne[0], air};
      }
      if (found) break;
    }
    assert.ok(found, "an armed adult near a zone");
    const air = found.air, person = found.person, meters = 7;
    // Cloaked (C) and still behind its back, upwind of it: its eyes do not catch him, the wind carries his smell to it.
    await p.keyboard.press("KeyC"); await settle(p, 400);
    await q(p, (q, at) => { const h = q.mapTileAt(at.x, at.z); q.place(at.x, at.z, h.height); }, spot(person, air, meters));
    let seen = null;
    const trace = [];
    report.peopleProbe = {site: found.site.name, person, air, trace};
    for (let i = 0; i < 40 && !seen; i++) {
      await settle(p, 150);
      const now = (await q(p, q => q.people())).find(x => x.id === person.id);
      const me = await q(p, q => q.actor());
      trace.push({state: now?.state, scent: now?.scent ?? null, seeing: now?.seeing, d: now ? Math.round(Math.hypot(now.x - me.x, now.z - me.z) * 10) / 10 : null, cloaked: me.cloaked});
      if (now?.scent === "investigate") seen = now;
    }
    assert.ok(seen, "the person investigates the smell");
    const after = seen;
    const screen = await q(p, (q, a) => { const s = q.project(a.x, a.y + 1, a.z); return {x: Math.round(s.x), y: Math.round(s.y), visible: s.visible}; }, after);
    await capture(p, "1280-05-pnj-enquete-odeur");
    const log = await p.evaluate(() => [...document.querySelectorAll("[data-isles-hud-notices] *, footer .log li, footer [data-isles-log] li")].map(el => el.textContent).filter(t => /odeur/.test(t)).slice(-3));
    if (screen.visible) {
      const x = Math.max(0, Math.min(1280 - 320, screen.x - 160)), y = Math.max(0, Math.min(720 - 200, screen.y - 120));
      await sharp(resolve(out, "1280-05-pnj-enquete-odeur.jpg")).extract({left: x, top: y, width: 320, height: 200}).resize(960, 600, {kernel: "nearest"}).jpeg({quality: 85})
        .toFile(resolve(out, "1280-05b-pnj-enquete-odeur-gros-plan.jpg"));
      report.captures.push("1280-05b-pnj-enquete-odeur-gros-plan.jpg");
    }
    await context.close();
    return {site: found.site.name, type: person.type, label: person.label, air, meters, start: [person.x, person.z].map(Math.round), after: [after?.x, after?.z].map(Math.round),
      state: after?.state, scent: after?.scent, seeing: after?.seeing, screen, log};
  });
  assert.deepEqual(report.errors, []);
} catch (error) { failure = error; report.failure = String(error?.stack ?? error); console.error(report.failure); }
finally {
  report.missingAssets = [...missing].slice(0, 40); report.status = failure ? "FAIL" : "PASS"; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(done => server.close(done));
}
if (failure) process.exitCode = 1;
