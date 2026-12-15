#!/usr/bin/env node
/** The Isles V1 · browser recipe of the « Infestation » mode after lots I1–I6 (Story ISLES-INFEST-RECETTE), in Chromium
 * (software WebGL, SwiftShader), solo, nothing leaves the machine. The real localStorage of the page is the profile store
 * (`yautja.isles.profile.v1`), so the reload is a true one.
 *  1. the mode launched from the Isles menu, a game run fast through the QA hook (`infestation.fast` / `purge`), the end screen;
 *  2. the profile saved once (runId guard), unchanged after a reload;
 *  3. the bestiary notebook of the Bio-mask panel (tiers);
 *  4. the armoury: the 9 parures, one worn, read back in the Bio-mask panel;
 *  5. the HUD gauges; no refuel away from the lair, refuel at the lair (`atFieldLair()`);
 *  6. a free-hunt outbreak forced at night (`forceInfestationEvent`), gone at dawn (`clock`), no defeat by the resin;
 *  7. the galactic chronology panel (rendered alone, rank Blooded) reading the `isles-infestation-rite` flag;
 *  8. a child near the hunter and near an egg is never a target nor a host.
 * Each item is reported verified / partial / not observable in verification.json; nothing is asserted that was not seen.
 * Usage: node scripts/qa-isles-infestation-recette-20261215.mjs [--output dir] [--chromium path] [--island halcyon-cay] */
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-infestation-recette-20261215'));
const ISLAND = option('--island', 'halcyon-cay');
const PROFILE_KEY = 'yautja.isles.profile.v1';
const clockRules = JSON.parse(await readFile(path.join(root, 'app/game/data/islesFreeHuntV1.json'), 'utf8')).clock;
const kit = JSON.parse(await readFile(path.join(root, 'app/game/data/islesInfestationKitV1.json'), 'utf8'));
/** World seconds of the clock hook for an absolute world hour. */
const worldSecondsAt = hour => (hour - clockRules.startHour) * clockRules.realSecondsPerHour;
await mkdir(out, {recursive: true});

const bundle = async contents => {
  const result = await build({stdin: {contents, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm',
    platform: 'browser', jsx: 'automatic', outfile: 'page.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
    define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}});
  return {js: result.outputFiles.find(file => file.path.endsWith('.js')).contents, css: result.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? ''};
};
// The Isles mode with its default store (window.localStorage), and the chronology panel of the campaign alone (rank Blooded).
const isles = await bundle(`import {createRoot} from "react-dom/client";import IslesModeV1 from "./app/game/IslesModeV1";
createRoot(document.getElementById("root")).render(<IslesModeV1 onExit={() => {}} initialSeed={1215}/>);`);
const chrono = await bundle(`import {createRoot} from "react-dom/client";import GalacticChronologyPanelV1 from "./app/game/GalacticChronologyPanelV1";
import {defaultSave} from "./app/game/save";
const save = defaultSave("2026-12-15T12:00:00Z"); save.profile = {...save.profile, rankId: "blooded"};
createRoot(document.getElementById("root")).render(<GalacticChronologyPanelV1 save={save}/>);`);
const pageHtml = name => '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title>'
  + `<link rel="stylesheet" href="/${name}.css"><style>body{margin:0;font-family:system-ui,sans-serif;background:#0b100d;color:#e8e2cf}</style><body><div id="root"></div><script type="module" src="/${name}.js"></script>`;
// The runtime assets (public/game) may be missing from a sparse worktree: --public names another checkout's, read only.
const publicRoot = path.resolve(option('--public', path.join(root, 'public')));
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  const files = {'/isles.js': [isles.js, 'text/javascript'], '/isles.css': [isles.css, 'text/css'], '/chrono.js': [chrono.js, 'text/javascript'], '/chrono.css': [chrono.css, 'text/css']};
  if (url.pathname === '/' || url.pathname === '/chrono') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end(pageHtml(url.pathname === '/' ? 'isles' : 'chrono')); return; }
  if (files[url.pathname]) { response.writeHead(200, {'Content-Type': files[url.pathname][1]}); response.end(files[url.pathname][0]); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) { try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* 404 */ } }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;

const report = {schema: 1, date: '2026-12-15', story: 'ISLES-INFEST-RECETTE', commit: process.env.QA_COMMIT ?? null, island: ISLAND,
  renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', items: {}, steps: [], captures: [], errors: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
const page = await context.newPage();
const errors = report.errors;
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 500) + '\n'); };
/** Records an item's verdict: "verified" | "partial" | "not observable" | "failed", with what was measured. */
const verdict = (id, status, data) => { report.items[id] = {status, ...data}; process.stdout.write(`→ [${id}] ${status}\n`); };
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const settle = ms => page.waitForTimeout(ms);
const profile = () => page.evaluate(key => { try { return JSON.parse(window.localStorage.getItem(key) ?? 'null'); } catch { return null; } }, PROFILE_KEY);
const profileFacts = value => value && {honor: value.honor, trophies: (value.trophies ?? []).length, closed: value.infestationRitesClosedV1 ?? [],
  flags: value.infestationCampaignFlagsV1 ?? [], bestiary: Object.keys(value.infestationBestiaryV1?.forms ?? value.infestationBestiaryV1 ?? {}).length,
  worn: value.infestationWornV1 ?? null, career: value.infestationCareerV1 ?? null};
/** Each item runs alone: a failure is recorded and the recipe goes on. */
const item = async (id, body) => { try { await body(); } catch (error) { verdict(id, 'failed', {error: String(error?.stack ?? error).slice(0, 800)}); } };

let endFacts = null, runId = null;
try {
  await page.goto(base + '/');
  await page.evaluate(key => window.localStorage.removeItem(key), PROFILE_KEY);
  await page.reload();
  const card = page.locator('[data-isles-infestation-card]');
  await card.waitFor({timeout: 60000});

  // ── 1 (start) and 5: the menu, the game, the HUD gauges, no refuel away from the lair, refuel at it.
  await item('1-mode-autonome', async () => {
    await page.locator('[data-isles-infestation-island]').selectOption(ISLAND);
    await page.locator('[data-isles-infestation-difficulty]').selectOption('apprenti');
    await page.locator('[data-isles-infestation-pace]').selectOption('rapide');
    await page.locator('[data-isles-infestation-hour]').fill('13');
    await card.scrollIntoViewIfNeeded();
    await shot('01-menu-carte-infestation');
    await page.locator('[data-isles-start=infestation]').click();
    await page.waitForFunction(() => !!window.__islesV1?.infestation, null, {timeout: 180000});
    await page.locator('[data-isles-infestation-hud]').waitFor({timeout: 60000});
    await settle(3000);
    const start = await hook(i => ({actor: i.actor(), place: i.placeAt(i.actor().x, i.actor().z), hud: i.infestation.hud()}));
    step('partie lancée depuis le menu des Îles', {place: start.place?.islandId, difficulty: start.hud.difficulty, fire: start.hud.fire, wear: start.hud.wear, forge: start.hud.forge});
    report.start = start;
  });

  await item('5-jauges-hud', async () => {
    const gauges = await page.evaluate(() => ({fire: !!document.querySelector('[data-isles-infestation-hud] meter'),
      blade: document.querySelector('[data-isles-infestation-blade]')?.getAttribute('data-isles-infestation-blade') ?? null,
      armor: document.querySelector('[data-isles-infestation-armor]')?.getAttribute('data-isles-infestation-armor') ?? null,
      forge: document.querySelector('[data-isles-infestation-forge]')?.textContent ?? null, meters: document.querySelectorAll('[data-isles-infestation-hud] meter').length}));
    await shot('02-hud-jauges');
    // Burn some fuel (Y held through the simulation), then wait away from the lair.
    const before = (await hook(i => i.infestation.hud())).fire;
    await page.locator('canvas').first().focus().catch(() => {});
    await page.keyboard.down('KeyY');
    await hook(i => i.advance(3));
    await page.keyboard.up('KeyY');
    await hook(i => i.advance(0.5));
    const burnt = await hook(i => ({fire: i.infestation.hud().fire, forge: i.infestation.hud().forge}));
    await hook(i => i.advance(20));
    const away = await hook(i => ({fire: i.infestation.hud().fire, forge: i.infestation.hud().forge}));
    // The nearest lair of the free hunt (`suite2().lairs`, the same zones as atFieldLair()).
    const lairs = await hook(i => { const a = i.actor(); return (i.suite2()?.lairs ?? []).map(l => ({x: l.x, z: l.z, text: l.text, d: Math.hypot(l.x - a.x, l.z - a.z)})).sort((p, q) => p.d - q.d); });
    let atLair = null;
    if (lairs.length) {
      // Moved and read in one call (the page's own loop must not run in between), then one step, then eight seconds.
      const arrived = await hook((i, p) => { i.infestation.goto(p.x, p.z); return {fire: i.infestation.hud().fire, forge: i.infestation.hud().forge}; }, lairs[0]);
      const firstStep = await hook(i => { i.advance(0.5); return {fire: i.infestation.hud().fire, forge: i.infestation.hud().forge}; });
      arrived.firstStep = firstStep;
      await hook(i => i.advance(8));
      atLair = {arrived, after: await hook(i => ({fire: i.infestation.hud().fire, forge: i.infestation.hud().forge, wear: i.infestation.hud().wear}))};
      await shot('03-hud-au-repaire-recharge');
      await hook((i, p) => i.infestation.goto(p.x, p.z), report.start.actor);
      await settle(1000);
    }
    const burned = burnt.fire.fuel < before.fuel - 0.5, kept = Math.abs(away.fire.fuel - burnt.fire.fuel) < 0.01 && !away.forge;
    const refuelled = !!atLair && atLair.after.forge && atLair.after.fire.fuel > atLair.arrived.fire.fuel + 0.5 && !atLair.arrived.forge;
    verdict('5-jauges-hud', gauges.meters >= 3 && burned && kept && refuelled ? 'verified' : gauges.meters >= 3 && kept ? 'partial' : 'failed',
      {gauges, fuel: {before: before.fuel, afterBurning3s: burnt.fire.fuel, after20sAway: away.fire.fuel, max: before.max}, forgeAway: away.forge,
        lair: lairs[0] ?? null, atLair, note: 'Lame et armure : aucune usure provoquée dans cette recette (pas de crochet QA pour les user) ; leur réparation au repaire est couverte par les tests unitaires, pas ici.'});
  });

  // ── 1 (game): the game runs fast until adult forms live, the hunter watches one (bestiary), then the purge.
  await item('1-mode-autonome', async () => {
    let state = await hook(i => i.infestation.state()), minutes = 0;
    const trace = [];
    // As scripts/qa-isles-infestation-v1.mjs: the drop, the laying, then long runs (the hunter protected, `safe`).
    for (let i = 0; i < 40 && !['rolling', 'laying'].includes(state.seeder.phase); i++) { await hook(i => i.infestation.fast(5)); state = await hook(i => i.infestation.state()); }
    for (let i = 0; i < 60 && state.eggs.length === 0; i++) { await hook(i => i.infestation.fast(5)); state = await hook(i => i.infestation.state()); }
    // Six minutes only: past about ten, a hive forms from the loose eggs and takes the adults out of the field (enrolled, then
    // dematerialised), where `purge` cannot reach them and the purge victory never comes (a limit of the QA hook).
    for (; minutes < 0 && !state.outcome; minutes += 2) {
      await hook(i => i.infestation.fast(120, 1, true));
      state = await hook(i => i.infestation.state());
      trace.push({minutes, seeder: state.seeder.phase, eggs: state.eggs.length, parasites: state.parasites.length, carriers: state.carriers.length, creatures: state.creatures.length, hives: state.hives.length});
      if (state.creatures.length >= 3 && minutes >= 10) break;
    }
    report.gameTrace = trace;
    // `fast` steps the game without the beings of the scene (live: []): parasites find no host there. Adult forms are put
    // beside the hunter with the QA hook `spawnAdult`, the page's own step gives them their DNA form, the Bio-mask sees them
    // (tracker on), then the hunter's plasma strikes them (`clearNear`): kills in the ledger, trophies, bestiary.
    await page.keyboard.press('Comma');
    // The eggs and the seeder are purged first: loose dormant eggs and adults left a second are what founds a hive.
    await hook(i => i.infestation.purge());
    const spawned = await hook(i => { const a = i.actor(); return [0, 1, 2, 3].map(k => i.infestation.spawnAdult(a.x + 7 * Math.cos(k * 1.6), a.z + 7 * Math.sin(k * 1.6))); });
    // Struck within the second: left alone, adults found a hive that takes them out of the field (see above).
    const forms = await hook(i => { i.advance(0.1); return i.infestation.state().creatures.map(c => ({id: c.id, stage: c.stage, form: c.form})); });
    await shot('04b-formes-adn-pres-du-chasseur');
    await hook(i => i.infestation.clearNear(20));
    await hook(i => i.advance(2));
    report.spawned = {spawned, forms};
    state = await hook(i => i.infestation.state());
    step('partie accélérée', {minutes, creatures: state.creatures.length, adults: state.creatures.filter(c => c.stage === 'adulte').length, hives: state.hives.length, outcome: state.outcome});
    for (const creature of state.creatures.slice(0, 3)) { await hook((i, p) => i.infestation.goto(p.x - 4, p.z - 4), creature); await hook(i => i.advance(2.5)); await hook(i => i.infestation.clearNear(4)); }
    let left = 1;
    // The end must come from the page's own step (where the rite is closed), not from the `fast` hook: purge, then advance.
    for (let i = 0; i < 12 && left > 0; i++) { left = await hook(i => i.infestation.purge()); await hook(i => i.advance(1)); }
    await hook(i => i.advance(1));
    await page.locator('[data-isles-infestation-outcome]').waitFor({timeout: 30000});
    await page.locator('[data-isles-infestation-rite]').waitFor({timeout: 10000});
    await settle(1200);
    endFacts = await page.evaluate(() => { const q = s => [...document.querySelectorAll(s)];
      return {outcome: document.querySelector('[data-isles-infestation-outcome]')?.getAttribute('data-isles-infestation-outcome'),
        rite: document.querySelector('[data-isles-infestation-rite]')?.getAttribute('data-isles-infestation-rite'),
        lines: q('[data-isles-infestation-rite-line]').map(r => r.textContent.replace(/\s+/g, ' ').trim()),
        multiplier: q('[data-isles-infestation-rite] tfoot').map(r => r.textContent.replace(/\s+/g, ' ').trim())[0] ?? null,
        honor: Number(document.querySelector('[data-isles-infestation-rite-honor]')?.getAttribute('data-isles-infestation-rite-honor') ?? NaN),
        trophies: q('[data-isles-infestation-rite-trophies] li').map(r => r.textContent.trim()),
        cosmetics: q('[data-isles-infestation-rite-cosmetic]').map(r => r.getAttribute('data-isles-infestation-rite-cosmetic')),
        bestiary: q('[data-isles-infestation-rite-bestiary] li').map(r => r.textContent.trim())}; });
    const end = await hook(i => ({state: i.infestation.state().outcome, log: i.living()?.log ?? []}));
    endFacts.reason = end.state?.reason ?? null; endFacts.log = end.log;
    await page.locator('[data-isles-infestation-rite]').scrollIntoViewIfNeeded().catch(() => {});
    await shot('05-ecran-de-fin-bilan');
    const complete = endFacts.lines.length > 0 && /×/.test(endFacts.multiplier ?? '') && endFacts.honor > 0 && endFacts.trophies.length > 0 && endFacts.trophies.every(t => / pris à /.test(t));
    verdict('1-mode-autonome', complete && endFacts.cosmetics.length && endFacts.bestiary.length ? 'verified' : complete ? 'partial' : 'failed',
      {minutesSimulated: minutes, trace, spawned: report.spawned, purgeLeft: left, end: endFacts, note: 'partie accélérée par les crochets QA (infestation.fast, chasseur protégé) formes adultes posées par spawnAdult et frappées par clearNear, partie close par infestation.purge puis le pas de la page — pas une partie jouée au clavier'});
  });

  // ── 2: the profile in localStorage, once; after a reload, unchanged.
  await item('2-profil-une-fois', async () => {
    await hook(i => i.save());
    const saved = profileFacts(await profile());
    runId = saved?.closed.at(-1) ?? null;
    // Bio-mask panel and its notebook (3), armoury (4) are read before the reload, in this game.
    report.savedAfterEnd = saved;
    step('profil enregistré après la fin', saved);
    await page.reload();
    await page.locator('[data-isles-infestation-card]').waitFor({timeout: 60000});
    const reloaded = profileFacts(await profile());
    const hub = await page.evaluate(() => ({resume: !!document.querySelector('[data-isles-infestation-resume]'), profile: document.querySelector('[data-isles-profile]')?.textContent ?? null}));
    report.afterReload = {reloaded, hub};
    const once = saved && reloaded && saved.honor === reloaded.honor && saved.trophies === reloaded.trophies && saved.closed.filter(id => id === runId).length === 1
      && reloaded.closed.filter(id => id === runId).length === 1 && Math.round(saved.honor) >= endFacts?.honor;
    verdict('2-profil-une-fois', once ? 'verified' : 'failed', {saved, reloaded, hub, runId, endScreenHonor: endFacts?.honor ?? null});
  });
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'verification.json'), JSON.stringify(report, null, 1) + '\n');
}

try {
  // ── 3, 4: the archipelago with the same profile: the Bio-mask panel (notebook with tiers), the armoury (9 parures).
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world' || !!window.__islesV1?.actor, null, {timeout: 180000});
  await settle(4000);
  const inWorld = profileFacts(await hook(i => i.profile()));
  step('archipelago ouvert avec le profil', inWorld);
  await item('2-profil-une-fois', async () => {
    const prior = report.items['2-profil-une-fois'];
    await hook(i => i.save());
    const again = profileFacts(await profile());
    prior.afterWorldStart = again;
    if (prior.status === 'verified' && (again.honor !== prior.saved.honor || again.closed.filter(id => id === runId).length !== 1)) prior.status = 'failed';
  });

  await item('3-carnet-bestiaire', async () => {
    const opened = await page.evaluate(() => { const panel = document.querySelector('[data-isles-biomask-panel]'); if (!panel) return false; panel.open = true;
      const carnet = panel.querySelector('[data-isles-biomask-carnet]'); if (carnet) carnet.open = true; carnet?.scrollIntoView(); return true; });
    await settle(600);
    const carnet = await page.evaluate(() => { const c = document.querySelector('[data-isles-biomask-carnet]');
      return c && {known: c.getAttribute('data-isles-biomask-carnet'), summary: c.querySelector('summary')?.textContent ?? '', tiersLine: c.querySelector('p')?.textContent ?? '',
        entries: [...c.querySelectorAll('[data-isles-carnet-form]')].map(e => ({form: e.getAttribute('data-isles-carnet-form'), tier: e.getAttribute('data-tier'), text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 140)}))}; });
    await shot('06-biomask-carnet-bestiaire');
    const tiered = carnet && carnet.entries.some(e => Number(e.tier) > 0);
    verdict('3-carnet-bestiaire', !opened || !carnet ? 'failed' : tiered && /Paliers/.test(carnet.tiersLine) ? 'verified' : 'partial', {panel: opened, carnet});
  });

  await item('4-armurerie-parures', async () => {
    // With the Bio-mask layout the armoury button lives in the clan drawer (F4).
    await page.locator('canvas').first().focus().catch(() => {});
    await page.keyboard.press('F4');
    await settle(600);
    const toggle = page.locator('[data-isles-armurerie-toggle]');
    if (!await toggle.count()) { verdict('4-armurerie-parures', 'not observable', {reason: 'bouton Armurerie absent (pas de suite de la Bible chargée)'}); return; }
    // The HUD rail lies over the button at 1280 × 720: the click is sent to the button itself.
    await page.evaluate(() => document.querySelector('[data-isles-armurerie-toggle]').click());
    await page.locator('[data-isles-armurerie-parures]').waitFor({timeout: 15000});
    await page.locator('[data-isles-armurerie-parures]').scrollIntoViewIfNeeded();
    const list = () => page.evaluate(() => [...document.querySelectorAll('[data-isles-armurerie-parure]')].map(e => ({id: e.getAttribute('data-isles-armurerie-parure'),
      unlocked: e.getAttribute('data-obtenue') === 'true', text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 200)})));
    const parures = await list();
    await shot('07-armurerie-parures');
    const unlocked = parures.find(p => p.unlocked);
    let worn = null;
    if (unlocked) {
      await page.locator(`[data-isles-armurerie-parure="${unlocked.id}"] button`, {hasText: 'Porter'}).click();
      await settle(1200);
      await page.evaluate(() => document.querySelector('[data-isles-armurerie-toggle]')?.click());
      await page.keyboard.press('F4');
      await page.evaluate(() => { const panel = document.querySelector('[data-isles-biomask-panel]'); if (panel) { panel.open = true; panel.scrollIntoView(); } });
      await settle(800);
      worn = await page.evaluate(() => document.querySelector('[data-isles-parures]')?.textContent ?? null);
      await shot('08-biomask-parure-portee');
      await hook(i => i.save());
    }
    const saved = profileFacts(await profile());
    verdict('4-armurerie-parures', parures.length === 9 && worn ? 'verified' : parures.length === 9 ? 'partial' : 'failed',
      {count: parures.length, unlocked: parures.filter(p => p.unlocked).map(p => p.id), parures, wornLine: worn, savedWorn: saved?.worn ?? null});
  });

  // ── 6: an outbreak of the free hunt forced at night, its HUD, gone at dawn, never a defeat by the resin.
  await item('6-foyer-chasse-libre', async () => {
    const nightHour = kit.chronology.freeHunt.nightHours[0], dawnHour = 24 + kit.chronology.freeHunt.nightHours[1];
    await hook((i, s) => i.clock(s), worldSecondsAt(nightHour + 0.25));
    await hook(i => i.advance(0.5));
    const hour = await hook(i => i.living().hour);
    await hook(i => i.forceInfestationEvent());
    await hook(i => i.advance(1));
    let event = await hook(i => i.infestationEvent());
    if (!event) { verdict('6-foyer-chasse-libre', 'failed', {reason: 'le foyer forcé n’a pas démarré', hour}); return; }
    for (let k = 0; k < 6 && !['rolling', 'laying', 'gone'].includes(event.seeder.phase); k++) { await hook(i => i.advance(10)); event = await hook(i => i.infestationEvent()); }
    await page.locator('[data-isles-infestation-hud]').waitFor({timeout: 15000});
    await settle(1500);
    const hud = await page.evaluate(() => ({lives: document.querySelector('[data-isles-infestation-lives]')?.getAttribute('data-isles-infestation-lives'),
      title: document.querySelector('[data-isles-infestation-hud] h3')?.textContent}));
    await shot('09-foyer-nuit-hud');
    // A minute of the night: the resin cannot defeat.
    const during = [];
    for (let k = 0; k < 4; k++) { await hook(i => i.advance(15)); during.push(await hook(i => ({e: i.infestationEvent(), hour: i.living().hour}))); }
    const defeated = during.some(d => d.e?.outcome && d.e.outcome.result !== 'victoire');
    // Dawn.
    await hook((i, s) => i.clock(s), worldSecondsAt(dawnHour + 0.1));
    await hook(i => i.advance(1));
    await settle(1500);
    const after = await hook(i => ({e: i.infestationEvent(), hour: i.living().hour, log: i.living().log, hud: !!document.querySelector('[data-isles-infestation-hud]')}));
    await shot('10-aube-foyer-eteint');
    const ok = hour % 24 >= nightHour && !defeated && !after.e && !after.hud;
    verdict('6-foyer-chasse-libre', ok ? 'partial' : 'failed', {startHour: hour, event, hud, during: during.map(d => ({hour: d.hour, phase: d.e?.seeder.phase, eggs: d.e?.eggsOnIsland, outcome: d.e?.outcome ?? null})),
      dawn: after, note: 'foyer FORCÉ par le crochet QA à 22 h 15 (le tirage nocturne à 3 % n’est pas attendu en navigateur) ; nuit → aube observées, aucune défaite par la résine pendant la nuit observée'});
  });
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'verification.json'), JSON.stringify(report, null, 1) + '\n');
}

try {
  // ── 7: the chronology of the campaign (rank Blooded), same origin, same localStorage.
  await item('7-chronologie', async () => {
    const flags = profileFacts(await profile())?.flags ?? [];
    await page.goto(base + '/chrono');
    await page.locator('[data-galactic-chronology-v1], details').first().waitFor({timeout: 30000});
    await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
    const entry = await page.evaluate(() => { const e = document.querySelector('[data-isles-infestation-chronology-v1]');
      return e && {flag: e.getAttribute('data-isles-infestation-chronology-v1'), done: e.getAttribute('data-isles-infestation-rite-done'), text: e.textContent.replace(/\s+/g, ' ').trim()}; });
    await page.locator('[data-isles-infestation-chronology-v1]').scrollIntoViewIfNeeded().catch(() => {});
    await shot('11-chronologie-rite-clos');
    verdict('7-chronologie', entry?.done === 'yes' && flags.includes('isles-infestation-rite') ? 'verified' : entry ? 'partial' : 'failed',
      {profileFlags: flags, entry, endReason: endFacts?.reason ?? null, note: 'panneau de la campagne rendu seul, sauvegarde par défaut au rang « blooded » (condition du panneau), même origine que le profil des Îles'});
  });
  // ── 8 runs last, in another game of the menu: its QA eggs would otherwise seed a hive that takes the adults of item 1 out of
  // the field. Children walk beaches, parks, villages and water parks by day (islesLivingWorldV1.json): the hunter visits those
  // zones until one is near; the game is then started again on that child's island, so the eggs belong to the game's island.
  await item('8-enfant-jamais-cible', async () => {
    let playable = [];
    const startGame = async island => {
      await page.goto(base + '/');
      await page.locator('[data-isles-infestation-card]').waitFor({timeout: 60000});
      playable = await page.evaluate(() => [...document.querySelectorAll('[data-isles-infestation-island] option')].map(o => o.value));
      await page.locator('[data-isles-infestation-island]').selectOption(island);
      await page.locator('[data-isles-infestation-hour]').fill('13');
      await page.locator('[data-isles-start=infestation]').click();
      await page.waitForFunction(() => !!window.__islesV1?.infestation, null, {timeout: 180000});
      await page.locator('[data-isles-infestation-hud]').waitFor({timeout: 60000});
      await settle(2000);
    };
    const findChildren = () => hook(i => { const a = i.actor(); return i.people().filter(p => !p.dead && /enfant/.test(p.type))
      .map(p => ({id: p.id, type: p.type, x: p.x, z: p.z, d: Math.hypot(p.x - a.x, p.z - a.z)})).sort((p, q) => p.d - q.d).slice(0, 3); });
    const search = async (island, limit, allowed = []) => {
      const spots = await hook((i, p) => { const a = i.actor(), kinds = ['beach', 'park', 'village', 'waterpark'];
        // `site.island` is the island's name; its id (that of the menu) comes from placeAt.
      return i.archipelago().sites.filter(s => kinds.includes(s.stamp)).map(s => ({x: s.x, z: s.z, island: i.placeAt(s.x, s.z)?.islandId ?? null, name: s.island, stamp: s.stamp, d: Math.hypot(s.x - a.x, s.z - a.z)}))
        .filter(s => (!p.island || s.island === p.island) && (!p.allowed.length || p.allowed.includes(s.island)))
          .sort((u, v) => u.d - v.d).slice(0, p.limit); }, {island, limit, allowed});
      const searched = [];
      for (const at of spots) {
        await hook((i, p) => { i.infestation.goto(p.x, p.z); i.advance(1); }, at);
        const near = (await findChildren()).filter(c => c.d < 60);
        searched.push({stamp: at.stamp, island: at.island, children: near.length});
        if (near.length) return {child: near[0], island: at.island, searched};
      }
      return {child: null, island: null, searched};
    };
    await startGame(ISLAND);
    let found = await search(ISLAND, 8);
    report.childSearch = [found.searched];
    if (!found.child) {
      // Elsewhere: the nearest such zones of the islands the menu offers, then a game on the island of the first child seen.
      const away = await search(null, 10, playable.filter(id => id !== ISLAND));
      report.childSearch.push(away.searched);
      if (away.child && away.island) { await startGame(away.island); found = await search(away.island, 8); report.childSearch.push(found.searched); }
    }
    if (!found.child) { verdict('8-enfant-jamais-cible', 'not observable', {reason: 'aucun enfant trouvé près du chasseur sur l’île de la partie', searched: report.childSearch}); return; }
    // The child stands 1 m from two QA eggs; the hunter 4 m from them, inside the opening radius (6 m): the eggs open for the
    // hunter, and the parasite chooses between the child (nearer) and the hunter.
    const child = found.child;
    await hook((i, p) => { i.infestation.goto(p.x + 3, p.z + 3); i.infestation.spawnEgg(p.x + 1, p.z); i.infestation.spawnEgg(p.x - 1, p.z + 1); }, child);
    const watched = [];
    for (let k = 0; k < 10; k++) {
      await hook(i => i.advance(1));
      // The game names a being of the scene « live:p:<id> »: every target and host is looked up among the people, any child counts.
      watched.push(await hook((i, id) => { const s = i.infestation.state(), people = i.people(), now = people.find(p => p.id === id), a = i.actor();
        const typeOf = ref => { const bare = String(ref ?? '').replace(/^live:p:/, ''); return people.find(p => p.id === bare)?.type ?? (ref === 'chasseur' ? 'chasseur' : null); };
        const targets = s.parasites.map(p => p.targetId).filter(Boolean), hosts = s.carriers.map(c => c.hostId);
        return {childAlive: !!now && !now.dead, childToHunter: now ? Math.round(Math.hypot(now.x - a.x, now.z - a.z) * 10) / 10 : null,
          eggs: s.eggs.filter(e => e.id.startsWith('oeuf-qa-')).map(e => e.state),
          parasitesOnChild: targets.filter(t => /enfant/.test(typeOf(t) ?? '') || String(t).endsWith(id)).length,
          carriersChild: hosts.filter(t => /enfant/.test(typeOf(t) ?? '') || String(t).endsWith(id)).length,
          parasiteTargets: targets.map(t => t + ' (' + (typeOf(t) ?? '?') + ')'), hosts: hosts.map(t => t + ' (' + (typeOf(t) ?? '?') + ')'),
          hunterGrabbed: !!i.infestation.hud().grab}; }, child.id));
      if (k === 5) await shot('12-enfant-pres-des-oeufs');
    }
    await hook(i => i.infestation.clearNear(30));
    const touched = watched.some(w => w.parasitesOnChild || w.carriersChild);
    const opened = watched.some(w => w.eggs.length < 2 || w.eggs.some(e => e !== 'dormant'));
    verdict('8-enfant-jamais-cible', touched ? 'failed' : opened ? 'verified' : 'partial', {island: found.island, child, watched,
      note: opened ? 'œufs QA ouverts à 1 m de l’enfant (le chasseur à ~4 m) : aucun parasite ne l’a visé, il n’est jamais devenu hôte'
        : 'les œufs QA ne se sont pas ouverts pendant la fenêtre : l’enfant n’a été ni visé ni pris, mais sans menace réelle'});
  });

} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'verification.json'), JSON.stringify(report, null, 1) + '\n');
  await browser.close();
  server.close();
}
