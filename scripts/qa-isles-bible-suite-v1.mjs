#!/usr/bin/env node
/** The Isles V1 · the Bible suite in Chromium (recette 2026-12-13): HUD strip, the « Bible » panel and its five tabs,
 * graphics quality and world draw counts, accessibility (text size, flashes), a timed trial with G and its medal, the
 * siege of Ironhook (stage 1, a searchlight cut by holding G), the save round trip, and frame times at low vs high.
 * Served like scripts/qa-isles-bible-v1.mjs (esbuild bundle, node http server, NEXT_PUBLIC_ISLES_V1_QA=1).
 * WebGL runs on SwiftShader (software): frame times here are not a player's. `--stages a,b` runs some stages only. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';

const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-bible-suite-20261213'));
const stages = new Set(option('--stages', 'load,panel,a11y,quality,trial,siege,sets,k1,shake,palette,save').split(','));
const perfSeconds = Number(option('--perf-seconds', '10'));
await mkdir(out, {recursive: true});
const entry = `import {createRoot} from "react-dom/client";import CampaignFrontEnd from "./app/game/CampaignFrontEnd";import "./app/globals.css";
createRoot(document.getElementById("root")).render(<CampaignFrontEnd SessionComponent={() => null}/>);`;
const bundle = await build({stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm',
  platform: 'browser', jsx: 'automatic', outfile: 'isles.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
  define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}, plugins: [{name: 'globals', setup(builder) {
    builder.onLoad({filter: /\/app\/globals\.css$/}, async args => ({loader: 'css', resolveDir: path.dirname(args.path),
      contents: (await postcss([tailwind({base: root})]).process(await readFile(args.path, 'utf8'), {from: args.path})).css}));
  }}]});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const publicRoot = path.join(root, 'public');
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/isles.css"><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* 404 */ }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const scale = Number(option('--scale', '1'));
const report = {schema: 1, date: '2026-12-13', story: 'ISLES-BIBLE-SUITE', viewport: '1280x720', deviceScaleFactor: scale,
  renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], failures: [], captures: [], perf: null};
const executablePath = option('--chromium', null);
const browser = await chromium.launch({...(executablePath ? {executablePath} : {}),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: scale})).newPage();
const errors = [];
page.on('pageerror', error => errors.push('pageerror: ' + String(error) + (process.env.QA_STACK ? ' ' + error.stack : '')));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push('console: ' + message.text()); });
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
/** Runs one stage; a failed assertion is recorded and the recipe goes on with the next stage. */
const stage = async (id, label, body) => {
  if (!stages.has(id)) return;
  const t0 = Date.now();
  try { const data = await body(); report.steps.push({id, label, ok: true, seconds: (Date.now() - t0) / 1000, ...(data ?? {})}); process.stdout.write('✓ ' + label + '\n'); }
  catch (error) { report.steps.push({id, label, ok: false, seconds: (Date.now() - t0) / 1000, error: String(error?.message ?? error).slice(0, 800)});
    report.failures.push(id); process.stdout.write('✗ ' + label + ' : ' + String(error?.message ?? error).slice(0, 300) + '\n');
    await shot('echec-' + id).catch(() => {}); }
};
const openWorld = async () => {
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor({timeout: 60000});
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world' && window.__islesV1.suite?.(), null, {timeout: 90000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.waitForTimeout(3000);
};
// Every spawn the suite asks for (one frame each), read on every animation frame; paused while frame times are measured.
const installSpawnWatch = () => page.evaluate(() => {
  window.__qaSuite = {spawns: [], on: true};
  const tick = () => { const s = window.__islesV1?.suite?.(); if (window.__qaSuite.on && s?.out?.spawns?.length)
    for (const spawn of s.out.spawns) window.__qaSuite.spawns.push({id: spawn.id, kind: spawn.kind, type: spawn.type, targetable: spawn.targetable, source: spawn.source});
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
let size = null;
/** What the recipe sees when a G does nothing: the hunter, his ride, the log, the suite's hint and run. */
const diag = () => hook(isles => { const a = isles.actor(), l = isles.living(), s = isles.suite();
  return JSON.stringify({actor: {x: Math.round(a.x), y: Math.round(a.y * 10) / 10, z: Math.round(a.z), grounded: a.grounded}, place: isles.placeAt(a.x, a.z), riding: l?.riding ?? null,
    inside: isles.inside(), log: l?.log?.slice(-4), hint: s.out?.hud?.hint ?? null, notes: s.out?.notes, run: s.state.run, health: l?.health, paused: isles.paused?.(), i1: isles.siege().zones['I.1'], siegeHook: (({step, status}) => ({step, status}))(isles.siege()), siege: s.state.siege && {stage: s.state.siege.stage, holds: s.state.siege.holds, lightsCut: s.state.siege.lightsCut}}); });
const go = async (id, offset = [0, 0], wait = 3000) => {
  const site = size.sites.find(item => item.id === id);
  assert.ok(site, 'zone ' + id);
  await hook((isles, at) => { isles.calm?.(); isles.travel(at.x, at.z); }, {x: site.x, z: site.z});
  if (offset[0] || offset[1]) { await page.waitForTimeout(1500);
    await hook((isles, at) => isles.place(at.x, at.z, isles.mapTileAt(at.x, at.z).height), {x: site.x + offset[0], z: site.z + offset[1]}); }
  await page.waitForTimeout(wait);
  return site;
};
const summary = () => hook(isles => { const s = isles.suite(); const d = s.out?.render?.world?.draw;
  return {quality: s.quality, draw: d ? {lamps: d.lamps.length, lights: d.lights.length, stacks: d.stacks.length} : null, world: s.world,
    hud: {objective: s.hud?.objective ?? null, hint: s.hud?.hint ?? null, subtitle: s.hud?.subtitle ?? null, radio: s.hud?.radio ?? null, textScale: s.hud?.textScale, effects: s.hud?.effects, trial: s.hud?.trial ?? null},
    trials: s.state.trials, run: s.state.run, siege: s.state.siege && {status: s.state.siege.status, stage: s.state.siege.stage, lightsCut: s.state.siege.lightsCut, holds: s.state.siege.holds, spotted: s.state.siege.spotted},
    settings: s.state.settings?.accessibility, island: isles.placeAt?.(isles.actor().x, isles.actor().z)?.island ?? null}; });
const openPanel = async () => {
  if (!(await page.locator('[data-isles-suite-panel]').count())) await hook(isles => isles.suitePanel(true));
  await page.locator('[data-isles-suite-panel]').waitFor({timeout: 10000});
};
const tab = async id => {
  await page.locator(`[data-isles-suite-tab=${id}]`).click();
  await page.waitForFunction(expected => document.querySelector('[data-isles-suite-panel]')?.getAttribute('data-isles-suite-panel') === expected, id, {timeout: 5000});
  await page.waitForTimeout(400);
  return (await page.locator('[data-isles-suite-panel] [role=tabpanel]').innerText().catch(() => '')).slice(0, 400);
};
/** Recette R2: the suite's column (radio, chrono, boss, objective, subtitle) against every other painted HUD box (status panel,
 * scene caption, biomask bar, right-hand cards, buttons…), outermost box only: overlaps of more than 2 × 2 px are returned. */
const overlaps = () => page.evaluate(() => {
  const mine = [...document.querySelectorAll('[data-isles-suite-subtitle], [data-isles-suite-objective], [data-isles-suite-radio], [data-isles-suite-trial], [data-isles-suite-boss]')];
  const column = mine[0]?.parentElement ?? null, vw = innerWidth, vh = innerHeight;
  const name = el => (el.getAttributeNames().find(a => a.startsWith('data-')) ?? '') + '.' + String(el.className).split(' ')[0] + ':' + (el.textContent ?? '').trim().slice(0, 30);
  const visible = el => { const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && r.width > 8 && r.height > 8 && r.width * r.height < vw * vh * 0.5; };
  // Painted HUD boxes (a background or a border), outermost first: transparent layout wrappers (the top bar row) do not count.
  const painted = el => { const cs = getComputedStyle(el); return cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent' || parseFloat(cs.borderTopWidth) > 0; };
  const others = [...document.querySelectorAll('body *')].filter(el => !(column && (column.contains(el) || el.contains(column))) && el.tagName !== 'CANVAS'
    && visible(el) && painted(el) && !el.closest('[aria-hidden=true]') && (el.textContent ?? '').trim().length > 0);
  const boxes = others.filter(el => !others.some(o => o !== el && o.contains(el)));
  const hits = [];
  for (const a of mine) { const ra = a.getBoundingClientRect();
    if (ra.left < -1 || ra.top < -1 || ra.right > vw + 1 || ra.bottom > vh + 1) hits.push({mine: name(a), other: 'hors écran', area: 0});
    for (const b of boxes) { if (b.contains(a)) continue; const rb = b.getBoundingClientRect();
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w > 2 && h > 2) hits.push({mine: name(a), other: name(b), area: Math.round(w * h)}); } }
  // Keep only the outermost box of each overlapped HUD card.
  return {present: mine.map(name), hits: hits.filter((h, i) => hits.findIndex(o => o.mine === h.mine && o.other === h.other) === i).slice(0, 20),
    rects: Object.fromEntries(mine.map(el => { const r = el.getBoundingClientRect(); return [name(el).split(':')[0], [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]]; }))};
});
/** rAF deltas over `seconds`: median and p95 in milliseconds. */
const frameTimes = seconds => page.evaluate(duration => new Promise(resolve => {
  const deltas = []; let last = null; const end = performance.now() + duration * 1000;
  const tick = now => { if (last !== null) deltas.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else {
    deltas.sort((a, b) => a - b); const q = p => deltas[Math.min(deltas.length - 1, Math.floor(p * deltas.length))];
    resolve({frames: deltas.length, medianMs: Math.round(q(0.5) * 10) / 10, p95Ms: Math.round(q(0.95) * 10) / 10, fps: Math.round(1000 / q(0.5) * 10) / 10}); } };
  requestAnimationFrame(tick);
}), seconds);

try {
  await page.goto(base + '/');
  await page.evaluate(() => { try { window.localStorage.removeItem('islesV1.suiteQuality'); } catch { /* none */ } });
  await openWorld();
  size = await hook(isles => isles.archipelago());
  await installSpawnWatch();

  await stage('load', '1. Suite présente au chargement, bande HUD', async () => {
    const s = await summary();
    assert.ok(s.world && s.world.routes > 0, 'monde de la suite préparé (routes)');
    assert.equal(s.quality, 'medium', 'qualité par défaut');
    await page.locator('[data-isles-suite-toggle]').waitFor({timeout: 10000});
    // The strip shows something of its own on a first hunt (the guided hunt's objective); a radio line is forced if not.
    if (!(await page.locator('[data-isles-suite-objective], [data-isles-suite-subtitle], [data-isles-suite-radio]').count()))
      await hook(isles => isles.suiteOnboarding({type: 'radioHeard'}));
    await page.waitForFunction(() => document.querySelector('[data-isles-suite-objective], [data-isles-suite-subtitle], [data-isles-suite-radio]'), null, {timeout: 15000});
    const strip = await page.evaluate(() => ({objective: document.querySelector('[data-isles-suite-objective]')?.textContent ?? null,
      subtitle: document.querySelector('[data-isles-suite-subtitle]')?.textContent ?? null, radio: document.querySelector('[data-isles-suite-radio]')?.textContent ?? null}));
    await shot('01-chargement-bande-hud');
    return {world: s.world, strip};
  });

  await stage('panel', '2. Panneau Bible : les cinq onglets', async () => {
    await page.locator('[data-isles-suite-toggle]').click();
    await page.locator('[data-isles-suite-panel]').waitFor({timeout: 10000});
    const texts = {};
    texts.repaires = await tab('repaires'); await shot('02-panneau-repaires');
    texts.epreuves = await tab('epreuves');
    assert.ok(await page.locator('[data-isles-suite-trial-row]').count() >= 10, 'liste des épreuves');
    await shot('03-panneau-epreuves');
    texts.missions = await tab('missions'); await shot('04-panneau-missions-des-iles');
    texts.reglages = await tab('reglages');
    assert.ok(await page.locator('[data-isles-suite-quality]').count(), 'réglage de qualité');
    await shot('05-panneau-reglages');
    // Mara's stall (1N.4, [76, -186]): G opens the panel there, and the market trades.
    await hook(isles => isles.suitePanel(false));
    await go('1N.4', [76, -186], 4000);
    await page.keyboard.press('KeyG');
    await page.waitForTimeout(800);
    const openedByG = (await page.locator('[data-isles-suite-panel]').count()) > 0;
    const maraDiag = openedByG ? null : JSON.parse(await diag());
    await openPanel();
    texts.marche = await tab('marche');
    await shot('06-panneau-marche-de-mara-a-l-etal');
    assert.ok(texts.marche.length > 0, 'onglet marché rendu');
    for (const [id, text] of Object.entries(texts)) assert.ok(text.trim().length > 0, 'onglet vide : ' + id);
    await hook(isles => isles.suitePanel(false));
    return {openedByGAtMara: openedByG, maraDiag, tabs: texts};
  });

  await stage('a11y', '4. Accessibilité : taille du texte grand, flashs', async () => {
    const fontOf = () => page.evaluate(() => { const el = document.querySelector('[data-isles-suite-objective]') ?? document.querySelector('[data-isles-suite-subtitle]') ?? document.querySelector('[data-isles-suite-radio]');
      return el ? {which: el.hasAttribute('data-isles-suite-subtitle') ? 'subtitle' : el.hasAttribute('data-isles-suite-objective') ? 'objective' : 'radio', px: parseFloat(getComputedStyle(el).fontSize)} : null; });
    const ensureText = async () => { await hook(isles => isles.suiteOnboarding({type: 'radioHeard'}));
      await page.waitForFunction(() => document.querySelector('[data-isles-suite-subtitle], [data-isles-suite-objective], [data-isles-suite-radio]'), null, {timeout: 15000}); };
    await go('4.1', [0, 0], 2000);
    await hook(isles => { isles.setHour(22); isles.forceWeather?.('clair'); });
    await page.waitForTimeout(1200);
    const start = await hook(isles => isles.suite().out.render.trialRings.find(item => item.trialId === 'toits-de-calder' && item.start)?.rings[0] ?? null);
    if (start) await hook((isles, at) => { isles.calm?.(); isles.place(at.x, at.z, isles.mapTileAt(at.x, at.z).height); }, start);
    await page.waitForTimeout(1200);
    await ensureText();
    const before = await fontOf();
    await hook(isles => isles.suiteCommand({type: 'accessibility', patch: {textSize: 'grand', subtitles: true, effects: {shake: 0, flashes: 0.25, blur: 0}}}));
    await page.waitForTimeout(800);
    await ensureText();
    const after = await fontOf();
    const s = await summary();
    assert.ok(before && after, 'texte de la bande visible');
    assert.equal(s.hud.textScale, 1.25, 'échelle de texte grand');
    assert.ok(after.px > before.px * 1.15, `taille de police ${before.px} → ${after.px} px (${before.which}/${after.which})`);
    const flash = await page.evaluate(() => document.querySelector('[data-weather]')?.style.getPropertyValue('--isles-flash') ?? null);
    assert.equal(s.hud.effects?.flashes, 0.25, 'flashs dans le HUD');
    assert.equal(flash, '0.25', 'variable --isles-flash appliquée au voile météo');
    // R2 at the largest text: the column overlaps nothing at 1280 × 720, then at a phone size (390 × 844).
    const layoutDesktop = await overlaps();
    await shot('07-accessibilite-texte-grand');
    await page.setViewportSize({width: 390, height: 844}); await page.waitForTimeout(1500); await ensureText();
    const layoutPhone = await overlaps();
    await shot('14-mise-en-page-390x844-texte-grand');
    await page.setViewportSize({width: 1280, height: 720}); await page.waitForTimeout(1500);
    report.layout = {desktop: layoutDesktop, phone: layoutPhone};
    // Back to normal text for the other captures; flashes kept low.
    await hook(isles => isles.suiteCommand({type: 'accessibility', patch: {textSize: 'normal'}}));
    assert.deepEqual(layoutDesktop.hits, [], 'chevauchements 1280×720');
    // 390 × 844 is recorded, not asserted: the mode's own phone grid already stacks its cards on one another (scene caption
    // over the top bar, contracts over the season card), so no free band exists there; the column only has to stay on top, readable.
    return {layout: {desktop: layoutDesktop.rects, phone: layoutPhone.rects}, before, after, textScale: s.hud.textScale, flashes: s.hud.effects?.flashes, cssFlash: flash, subtitlesSetting: s.settings?.subtitles};
  });

  await stage('quality', '3. Qualité basse / moyenne / haute : comptes du monde, temps de frame', async () => {
    await go('4.1', [0, 0], 4000);
    await hook(isles => { isles.setHour(22); isles.forceWeather?.('clair'); });
    await page.waitForTimeout(1500);
    const counts = {};
    for (const quality of ['low', 'medium', 'high']) {
      await hook((isles, q) => isles.suiteCommand({type: 'quality', quality: q}), quality);
      await page.waitForTimeout(1500);
      const s = await summary();
      assert.equal(s.quality, quality);
      counts[quality] = s.draw;
    }
    assert.ok(counts.low && counts.high, 'cadre du monde de la suite');
    const total = d => d.lamps + d.lights + d.stacks;
    assert.ok(total(counts.low) < total(counts.high), `comptes bas ${JSON.stringify(counts.low)} < haut ${JSON.stringify(counts.high)}`);
    assert.ok(total(counts.low) <= total(counts.medium) && total(counts.medium) <= total(counts.high), 'ordre bas ≤ moyen ≤ haut');
    await shot('08-qualite-haute-calder-nuit');
    // Frame times, same place and hour, spawn watcher off.
    await page.evaluate(() => { window.__qaSuite.on = false; });
    const perf = {};
    for (const quality of ['low', 'high']) {
      await hook((isles, q) => { isles.calm?.(); isles.suiteCommand({type: 'quality', quality: q}); }, quality);
      await page.waitForTimeout(2000);
      perf[quality] = await frameTimes(perfSeconds);
    }
    await shot('09-qualite-basse-calder-nuit');
    await page.evaluate(() => { window.__qaSuite.on = true; });
    await hook(isles => isles.suiteCommand({type: 'quality', quality: 'medium'}));
    report.perf = {place: 'Calder 4.1, 22 h, temps clair', seconds: perfSeconds, ...perf,
      caveat: 'Chromium headless, WebGL via SwiftShader (logiciel), CPU partagé du conteneur : ordres de grandeur relatifs seulement, pas des fps de joueur.'};
    return {counts, perf};
  });

  /** One timed course: travel, night, G at the start ring, the hunter carried ring to ring. Returns what was seen. */
  const runTrial = async (id, zone, hour, shotName) => {
    await go(zone, [0, 0], 3000);
    await hook((isles, h) => { isles.setHour(h); isles.forceWeather?.('clair'); }, hour);
    await page.waitForTimeout(1500);
    const startRing = await hook((isles, t) => isles.suite().out.render.trialRings.find(item => item.trialId === t && item.start)?.rings[0] ?? null, id);
    if (!startRing) throw new Error('départ de ' + id + ' absent : ' + await diag());
    const ground = await hook((isles, at) => isles.mapTileAt(at.x, at.z).height, startRing);
    await hook((isles, at) => { isles.calm?.(); isles.place(at.x, at.z, at.y); }, {x: startRing.x, z: startRing.z, y: ground});
    await page.waitForTimeout(400);
    const hint = (await summary()).hud.hint;
    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => window.__islesV1.suite().state.run.phase === 'running', null, {timeout: 5000}).catch(async () => { throw new Error('G sans départ : ' + await diag()); });
    const rings = await hook(isles => isles.suite().state.runRings);
    // Ring 0 starts the clock: the chrono strip shows from there.
    await hook((isles, at) => isles.place(at.x, at.z, at.y + 0.5), rings[0]);
    const ring0 = await page.waitForFunction(() => window.__islesV1.suite().state.run.next >= 1, null, {timeout: 4000, polling: 16}).then(() => true, () => false);
    // Held at ring 0's height (no roof under it on Calder) while the strip renders, so the capture shows the running chrono.
    if (ring0) await hook((isles, at) => isles.place(at.x, at.z, at.y + 0.5), rings[0]);
    await page.locator('[data-isles-suite-trial]').waitFor({timeout: 1500}).catch(() => {});
    const chrono = await page.locator('[data-isles-suite-trial]').count() ? await page.locator('[data-isles-suite-trial]').innerText() : null;
    if (chrono && shotName) await shot(shotName);
    // The ground under each ring (roofs included): a ring below the roof it stands in cannot be reached.
    const under = [];
    for (const ring of rings) { await hook((isles, at) => isles.place(at.x, at.z, at.y + 0.5), ring); await page.waitForTimeout(300);
      under.push(await hook((isles, at) => ({ground: Math.round(isles.mapTileAt(at.x, at.z).height * 10) / 10, kind: isles.mapTileAt(at.x, at.z).kind}), ring)); }
    const blocked = rings.map((ring, i) => ({i, ringY: ring.y, ...under[i]})).filter(item => item.ground > item.ringY + 4);
    // Restart from the start ring, then ring to ring (the walk above may have passed some rings already: the run is abandoned and restarted).
    const reached = [];
    for (let i = (await hook(isles => isles.suite().state.run.next)); i < rings.length; i++) {
      await hook((isles, at) => isles.place(at.x, at.z, at.y + 0.5), rings[i]);
      const ok = await page.waitForFunction(n => { const run = window.__islesV1.suite().state.run; return run.next > n || run.phase !== 'running'; }, i, {timeout: 3000, polling: 16}).then(() => true, () => false);
      reached.push({i, ok, actorY: (await hook(isles => Math.round(isles.actor().y * 10) / 10))});
      if (!ok) break;
      await page.waitForTimeout(250);
    }
    const s = await summary();
    return {id, startRing, hint, ring0, chrono, ringsUnder: rings.map((ring, i) => ({y: ring.y, ...under[i]})), blocked, reached, run: s.run, trials: s.trials};
  };

  await stage('trial', '5. Épreuve : G au départ, chrono, anneaux, médaille', async () => {
    const calder = await runTrial('toits-de-calder', '4.1', 22, '10-epreuve-chrono-toits-de-calder');
    report.trialCalder = calder;
    let used = calder;
    if (calder.run.phase !== 'finished') {
      // Les toits de Calder could not be finished (see trialCalder.blocked): the mechanism is checked on Les ruines antiques (Solana).
      await hook(isles => isles.suiteCommand({type: 'quality', quality: 'medium'}));
      used = await runTrial('ruines-de-solana', '11.4', 22, null);
      report.trialSolana = used;
    }
    assert.ok(calder.chrono, 'chrono affiché après le premier anneau');
    assert.equal(used.run.phase, 'finished', 'aucune course finissable : anneaux à hauteur absolue sous le sol ou dans les tours — Calder ' + JSON.stringify(calder.blocked) + ' ; Solana ' + JSON.stringify(used.blocked));
    assert.ok(used.run.medal, 'médaille');
    assert.ok(used.trials.medals[used.id]?.includes(used.run.medal), 'médaille enregistrée dans la sauvegarde');
    await openPanel(); await tab('epreuves');
    await shot('11-epreuves-medaille-enregistree');
    await hook(isles => isles.suitePanel(false));
    if (calder.run.phase !== 'finished') throw new Error('mécanisme validé sur ' + used.id + ' (' + used.run.medal + '), mais « Les toits de Calder » infranchissable : anneaux sous le toit ' + JSON.stringify(calder.blocked));
    return {used: used.id, run: used.run};
  });

  await stage('siege', '6. Siège d’Ironhook : étape 1 à la digue, G maintenu coupe un projecteur', async () => {
    const status = await hook(isles => isles.suiteStartSiege());
    assert.equal(status, 'running');
    const zones = (await hook(isles => isles.siege())).zones;
    const i1 = zones['I.1'];
    assert.ok(i1, 'zone I.1');
    // The travel hook lands at the zone's anchor; the recipe then walks the hunter to the causeway point (I.1 offset -260, 0).
    await hook((isles, at) => { isles.calm?.(); isles.travel(at.x, at.z); }, {x: i1.x - 260, z: i1.z});
    await page.waitForTimeout(3000);
    const digue = await hook((isles, at) => { const tile = isles.mapTileAt(at.x, at.z); isles.calm?.(); isles.place(at.x, at.z, tile.height); return tile; }, {x: i1.x - 260, z: i1.z});
    await page.waitForTimeout(1500);
    const before = (await summary()).siege;
    assert.equal(before.stage, 0, 'étape 1 (digue)');
    // R4: arriving under the cordon's alert is not a detection; only a report or a shot at the hunter would set it.
    const alertOnArrival = await hook(isles => isles.living()?.people?.alert ?? null);
    assert.equal(before.spotted, false, 'siège non repéré à l’arrivée (alerte ambiante ' + JSON.stringify(alertOnArrival) + ')');
    await page.keyboard.down('KeyG');
    try {
      await page.waitForFunction(n => window.__islesV1.suite().state.siege.lightsCut.length > n, before.lightsCut.length, {timeout: 20000, polling: 100})
        .catch(async () => { throw new Error('G maintenu sans effet : ' + await diag()); });
    } finally { await page.keyboard.up('KeyG'); }
    await page.waitForTimeout(500);
    const after = await summary();
    await shot('12-siege-digue-projecteur-coupe');
    assert.ok(after.siege.lightsCut.length > before.lightsCut.length, 'projecteur coupé');
    return {digueTile: digue, before, after: after.siege, island: after.island, hud: after.hud, actor: JSON.parse(await diag()).actor};
  });

  // ISLES-BIBLE-SUITE-2: the three sets given back their relief, the shake under its setting, the colour-blind thermal ramp.
  await stage('sets', '9. Décors des épreuves : grande roue, téléphérique, stade', async () => {
    const seen = {};
    // Zoomed out (V) so that a 40 m wheel and a 48 m mast fit in the isometric view.
    const zoom = async () => { await page.locator('[data-isles-play-v1] canvas').first().focus(); for (let i = 0; i < 3; i++) { await page.keyboard.press('KeyV'); await page.waitForTimeout(300); } };
    for (const [name, zone, at] of [['grande-roue', '1N.4', [-184, -118]], ['telepherique', '2.2', [-100, 52]], ['stade', '4.17', [-300, -84]]]) {
      const site = await go(zone, at, 3500);
      const s = await hook(isles => { const x = isles.suite(); return {sets: x.sets}; });
      assert.ok(s.sets > 50, 'pièces de décor préparées');
      const probe = {'grande-roue': [-190, -131], telepherique: [-91, 1], stade: [-312, -94]}[name];
      const tile = await hook((isles, at) => isles.mapTileAt(at.x, at.z), {x: site.x + probe[0], z: site.z + probe[1]});
      seen[name] = {kind: tile.kind, height: tile.height};
      if (name === 'grande-roue') await zoom();
      await page.waitForTimeout(800);
      assert.equal(tile.kind, 'pillar', name + ' : colonne générée');
      await shot('09-decor-' + name);
    }
    return {seen};
  });
  await stage('k1', '9b. Téléphérique K1 posé sur le relief : pylônes, cabine en portée', async () => {
    const k1 = await hook(isles => { const b = isles.bible(); return b && {pylons: b.cablePylons, line: b.cableLine}; });
    assert.ok(k1 && k1.pylons.length >= 10, 'pylônes de K1');
    // The recipe's framing (this capture only, the game camera is untouched): a short portal pylon whose next span is long, so
    // that the whole portal, the sagging cable and the cabin under way fit in the widest zoom (repérage, ±24 m).
    const lineStops = [k1.line.from, ...k1.line.via, k1.line.to];
    // The first pylon on level ground (legs within 3 m: no slope in front to hide it) whose span is gentle (the cabin 18 m on
    // stays near the height of the pylon) keeps the portal and the cabin in the same frame.
    const pick = k1.pylons.map((p, i) => ({p, i, q: lineStops[i + 2], tall: p.top - Math.min(...p.legs.map(leg => leg.ground))}))
      .map(item => ({...item, rise: item.q ? Math.abs(item.q.y - lineStops[item.i + 1].y) / Math.max(1, Math.hypot(item.q.x - item.p.x, item.q.z - item.p.z)) * 18 : 99}))
      .filter(item => item.i > 0 && item.q && Math.hypot(item.q.x - item.p.x, item.q.z - item.p.z) > 120 && item.tall > 14 && item.tall < 30 && item.rise < 8
        && Math.abs(item.p.legs[0].ground - item.p.legs[1].ground) < 3)[0];
    assert.ok(pick, 'un pylône de taille moyenne suivi d’une longue portée');
    const {p, q} = pick, legs = [];
    await hook((isles, at) => { isles.calm?.(); isles.travel(at.x, at.z); }, {x: p.x + 30, z: p.z});
    await page.waitForTimeout(2500);
    for (const leg of p.legs) legs.push(await hook((isles, at) => isles.mapTileAt(at.x, at.z), leg));
    assert.ok(legs.every(tile => tile.kind === 'pillar' && Math.abs(tile.height - p.top) < 0.01), 'jambes du pylône en colonnes jusqu’au sommet');
    // The cabin 18 m past the pylon, under way on the span (its share of the whole line).
    const total = (() => { let s = 0; for (let i = 1; i < lineStops.length; i++) s += Math.hypot(lineStops[i].x - lineStops[i - 1].x, lineStops[i].z - lineStops[i - 1].z); return s; })();
    let along = 0; for (let i = 1; i <= pick.i + 1; i++) along += Math.hypot(lineStops[i].x - lineStops[i - 1].x, lineStops[i].z - lineStops[i - 1].z);
    await hook((isles, t) => isles.cableAt(t), (along + 18) / total);
    // The quarter turn that shows the cable at about 45° on screen (portal legs apart, sag visible), then the widest zoom.
    const dir = {x: (q.x - p.x), z: (q.z - p.z)}, dl = Math.hypot(dir.x, dir.z);
    const turnOf = k => { const yaw = (45 + 90 * k) * Math.PI / 180; return Math.abs(Math.abs((dir.x * Math.cos(yaw) - dir.z * Math.sin(yaw)) / dl) - 0.6); };
    const want = [0, 1, 2, 3].sort((a, b) => turnOf(a) - turnOf(b) || a - b)[0];
    const canvas = page.locator('[data-isles-play-v1] canvas').first();
    await canvas.focus();
    for (let i = 0; i < 4 && (await hook(isles => isles.rotation())) !== want; i++) { await page.keyboard.press('KeyR'); await page.waitForTimeout(250); }
    await page.mouse.move(640, 360);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(200); }
    const rotation = await hook(isles => isles.rotation());
    // The hunter stands where the camera, aimed at him, puts the set in the middle of the screen: solved on the view basis, then corrected twice from the projected points.
    const yaw = (45 + 90 * rotation) * Math.PI / 180, pitch = 35 * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const set = async () => { const pose = await hook(isles => isles.bible().cablePose);
      return [...p.legs.map(leg => ({x: leg.x, y: leg.ground, z: leg.z})), ...p.legs.map(leg => ({x: leg.x, y: p.top, z: leg.z})), {x: pose.x, y: pose.y, z: pose.z}, {x: pose.x, y: pose.y + 3, z: pose.z}]; };
    const points = await set();
    const focus = {x: points.reduce((a, b) => a + b.x, 0) / points.length, z: points.reduce((a, b) => a + b.z, 0) / points.length,
      y: (Math.min(...points.map(b => b.y)) + Math.max(...points.map(b => b.y))) / 2};
    const ox = -10, oy = 0;
    let target = {x: focus.x, z: focus.z, y: focus.y};
    for (let i = 0; i < 6; i++) {
      const ground = await hook((isles, at) => isles.mapTileAt(at.x, at.z), target);
      const qy = ((focus.y - ground.height) * cp - oy) / sp, u = ox * c + qy * s, w = -ox * s + qy * c;
      target = {x: focus.x - u, z: focus.z - w, y: ground.height};
    }
    await hook((isles, at) => isles.place(at.x, at.z, isles.mapTileAt(at.x, at.z).height), target);
    await page.waitForTimeout(1500);
    let box = null; const trace = [];
    for (let pass = 0; pass < 6; pass++) {
      // The cabin rolls on while the hunter is moved: it is put back 18 m past the pylon before every measure.
      await hook((isles, t) => isles.cableAt(t), (along + 18) / total);
      await page.waitForTimeout(150);
      const shown = await hook((isles, list) => list.map(b => isles.project(b.x, b.y, b.z)), await set());
      box = {left: Math.min(...shown.map(b => b.x)), right: Math.max(...shown.map(b => b.x)), top: Math.min(...shown.map(b => b.y)), bottom: Math.max(...shown.map(b => b.y))};
      const size = {w: 1280, h: 720};
      const ex = size.w * 0.5 - (box.left + box.right) / 2, ey = size.h * 0.52 - (box.top + box.bottom) / 2;
      if (Math.abs(ex) < 20 && Math.abs(ey) < 20) break;
      // The set moves on screen opposite to the target: the two ground directions of the view (right, away from the camera) are
      // measured as screen shifts, and the move of the hunter that brings the set to its place is solved from them.
      const [o, r, f] = await hook((isles, list) => list.map(b => isles.project(b.x, b.y, b.z)),
        [target, {x: target.x + 10 * c, y: target.y, z: target.z - 10 * s}, {x: target.x - 10 * s, y: target.y, z: target.z - 10 * c}]);
      trace.push({o: [Math.round(o.x), Math.round(o.y)], r: [Math.round(r.x), Math.round(r.y)], f: [Math.round(f.x), Math.round(f.y)], ex: Math.round(ex), ey: Math.round(ey), actor: await hook(isles => { const a = isles.actor(); return [Math.round(a.x), Math.round(a.y), Math.round(a.z)]; }), target: [Math.round(target.x), Math.round(target.y), Math.round(target.z)]});
      const a11 = r.x - o.x, a21 = r.y - o.y, a12 = f.x - o.x, a22 = f.y - o.y, det = a11 * a22 - a12 * a21;
      // Moving the target by (mr, mf) × 10 m shifts the set by −(mr·R + mf·F) on screen.
      const mr = (-ex * a22 + ey * a12) / det, mf = (-ey * a11 + ex * a21) / det;
      const ground = await hook((isles, at) => isles.mapTileAt(at.x, at.z), target);
      target = {x: target.x + 10 * (mr * c - mf * s), z: target.z + 10 * (-mr * s - mf * c), y: ground.height};
      await hook((isles, at) => isles.place(at.x, at.z, isles.mapTileAt(at.x, at.z).height), target);
      await page.waitForTimeout(1200);
    }
    await hook((isles, t) => isles.cableAt(t), (along + 18) / total);
    await page.waitForTimeout(150);
    const pose = await hook(isles => isles.bible().cablePose);
    assert.ok(!pose.docked && pose.y > 0, 'cabine en route');
    const shown = await hook((isles, list) => list.map(b => isles.project(b.x, b.y, b.z)), await set());
    const inside = shown.every(b => b.x > 0 && b.x < 1280 && b.y > 0 && b.y < 720);
    assert.ok(inside, 'portique entier et cabine dans le cadre : ' + JSON.stringify(shown.map(b => [Math.round(b.x), Math.round(b.y)])) + JSON.stringify(trace));
    await shot('09b-k1-cabine-en-portee');
    await hook((isles, t) => isles.cableAt(t), (along + 18) / total);
    await page.waitForTimeout(150);
    // The same frame without the HUD panels, for the art review of the set (the canvas only; the HUD comes back right after).
    const bare = await page.addStyleTag({content: '[data-isles-play-v1] * {visibility: hidden !important} [data-isles-play-v1] canvas {visibility: visible !important}'});
    await page.waitForTimeout(200);
    await shot('09c-k1-portique-sans-hud');
    await bare.evaluate(node => node.remove());
    return {pylons: k1.pylons.length, pylon: {id: p.id, top: p.top, tall: pick.tall, rise: pick.rise, legs}, rotation, hunter: target, pose, frame: shown.map(b => [Math.round(b.x), Math.round(b.y)])};
  });
  await stage('shake', '10. Secousse : 0 % sans effet, 100 % sur un coup reçu', async () => {
    const hit = async setting => {
      await hook((isles, v) => isles.suiteCommand({type: 'accessibility', patch: {effects: {shake: v, flashes: 1, blur: 1}}}), setting);
      await page.waitForTimeout(400);
      // The trauma is read on every animation frame for a second after the blow: its peak is kept.
      return page.evaluate(() => new Promise(resolve => { let peak = 0; const end = performance.now() + 1000;
        window.__islesV1.hurtHunter(25);
        const tick = () => { peak = Math.max(peak, window.__islesV1.suite().shake); if (performance.now() < end) requestAnimationFrame(tick); else resolve(peak); };
        requestAnimationFrame(tick); }));
    };
    const off = await hit(0), on = await hit(1);
    assert.equal(off, 0, 'secousse à 0 %');
    assert.ok(on > 0, 'secousse à 100 %');
    return {off, on};
  });
  await stage('palette', '11. Palette daltonienne : vision thermique seulement', async () => {
    await hook(isles => isles.suiteCommand({type: 'accessibility', patch: {colorMode: 'protanopie'}}));
    await page.waitForTimeout(500);
    await shot('11a-protanopie-vision-normale');
    const normal = await page.evaluate(() => ({filter: getComputedStyle(document.querySelector('[data-isles-play-v1] canvas')).filter,
      ramp: document.querySelector('[data-isles-play-v1] canvas')?.getAttribute('data-isles-thermal-ramp')}));
    assert.equal(normal.ramp, 'standard', 'pas de rampe hors vision thermique');
    const canvas = page.locator('[data-isles-play-v1] canvas').first();
    await canvas.focus();
    if ((await page.locator('[data-isles-biomask-online=true]').count()) === 0) { await page.keyboard.press('KeyO'); await page.waitForTimeout(1500); }
    for (let i = 0; i < 5 && (await page.locator('[data-isles-vision=thermal]').count()) === 0; i++) { await page.keyboard.press('KeyX'); await page.waitForTimeout(700); }
    const thermal = await page.evaluate(() => ({vision: document.querySelector('[data-isles-vision]')?.getAttribute('data-isles-vision'),
      filter: getComputedStyle(document.querySelector('[data-isles-play-v1] canvas')).filter, ramp: document.querySelector('[data-isles-play-v1] canvas')?.getAttribute('data-isles-thermal-ramp')}));
    await shot('11b-protanopie-vision-thermique');
    assert.equal(thermal.vision, 'thermal', 'vision thermique atteinte');
    assert.equal(thermal.ramp, 'protanopie', 'rampe protanopie en vision thermique');
    assert.equal(thermal.filter, 'none', 'aucun filtre sur tout le canvas');
    for (let i = 0; i < 5 && (await page.locator('[data-isles-vision=normal]').count()) === 0; i++) { await page.keyboard.press('KeyX'); await page.waitForTimeout(500); }
    await hook(isles => isles.suiteCommand({type: 'accessibility', patch: {colorMode: 'standard'}}));
    return {normal, thermal};
  });
  await stage('save', '7. Sauvegarde : persister, recharger, bibleSuiteV1 restauré', async () => {
    const saved = await hook(isles => { isles.calm?.(); const ok = isles.save(); return {ok, suite: isles.profile().bibleSuiteV1}; });
    assert.equal(saved.ok, true, 'persist()');
    assert.ok(saved.suite, 'bibleSuiteV1 dans le profil');
    await page.reload();
    await openWorld();
    await installSpawnWatch();
    const restored = await hook(isles => ({save: isles.suite().save, profile: isles.profile().bibleSuiteV1}));
    if (saved.suite.trials?.medals) assert.deepEqual(restored.save.trials?.medals, saved.suite.trials.medals, 'médailles conservées');
    assert.deepEqual(restored.save.settings ?? null, saved.suite.settings ?? null, 'réglages conservés');
    if (saved.suite.siege) assert.deepEqual(restored.save.siege, saved.suite.siege, 'siège conservé');
    await openPanel(); await tab('epreuves');
    await shot('13-apres-rechargement-epreuves');
    await hook(isles => isles.suitePanel(false));
    return {saved: saved.suite, restored: restored.save};
  });

  // 8. Children and high-school pupils never spawn targetable; none is among the targets.
  const spawns = await page.evaluate(() => window.__qaSuite?.spawns ?? []);
  const childSpawns = spawns.filter(spawn => ['enfant', 'lyceen'].includes(spawn.type));
  const targetableChildren = childSpawns.filter(spawn => spawn.targetable);
  const childTargets = await hook(isles => { const ids = new Set(isles.people().filter(p => p.type === 'enfant' || p.type === 'lyceen').map(p => p.id));
    return isles.subjects().filter(item => ids.has(item.id)).map(item => item.id); });
  report.steps.push({id: 'children', label: '8b. Enfants jamais ciblables', ok: targetableChildren.length === 0 && childTargets.length === 0,
    spawnsSeen: spawns.length, childSpawns: childSpawns.length, targetableChildren, childTargetsInSubjects: childTargets});
  if (targetableChildren.length || childTargets.length) report.failures.push('children');
} finally {
  report.errors = errors;
  report.steps.push({id: 'errors', label: '8a. Aucune erreur de page ni de console', ok: errors.length === 0, count: errors.length});
  if (errors.length) report.failures.push('errors');
  await writeFile(path.join(out, 'report-qa.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
process.stdout.write((report.failures.length ? 'ÉCHECS : ' + report.failures.join(', ') : 'Tout passe') + '\n');
process.exitCode = report.failures.length ? 1 : 0;
