#!/usr/bin/env node
/** The Isles V1 · recette ISLES-FINITIONS-MONDE (15 December 2026) in Chromium: the car park of Bayview (6.1) at 28 m² a
 * bay, Mère-Bayou (season legendary) beside an ordinary alligator, and a low road of Saltmarsh cut by the flood of the
 * hurricane behind its barrier. The targets are found in Node on the same generated world as the game; served like
 * scripts/qa-isles-bible-suite2-v1.mjs (esbuild bundle, node http server, NEXT_PUBLIC_ISLES_V1_QA=1). Captures in JPEG
 * (quality 80) in production/qa/evidence/isles-finitions-monde-20261215; no Playwright trace. WebGL runs in software:
 * no frame time is measured here. Nothing leaves the machine. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';

const {chromium} = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-finitions-monde-20261215'));
const stages = new Set(option('--stages', 'parking,legendaire,crue').split(','));
await mkdir(out, {recursive: true});

// --- Targets on the generated world (Node) ---
const gen = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesLieuxMondeV1";
export * from "./app/game/isles/islesVerticaliteV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesBibleWorldLifeV1";
export * from "./app/game/isles/islesBibleSuite2V1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";`, resolveDir: root, loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const G = await import('data:text/javascript;base64,' + Buffer.from(gen.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile(path.join(root, 'app/game/data', name + '.json'), 'utf8'));
const nihon = await json('islesBibleWorldNihonV1'), monde = await json('islesLieuxMondeV1'), nature = await json('islesTerrainNatureV1');
const source = G.islesBibleSourceWithNihonV1(await json('islesArchipelagoV1'), nihon);
const living = G.islesLieuxMondeLivingV1(G.islesVerticaliteLivingV1(G.islesLieuxLivingV1(G.islesBibleLivingWithLifeV1(G.islesBibleLivingWithNihonV1(await json('islesLivingWorldV1'), nihon),
  await json('islesBibleWorldLifeV1')), await json('islesLieuxMobilierV1')), await json('islesVerticaliteV1')), monde);
const world = G.createArchipelagoWorldV1(source, 900, {...living, floraBelts: nature.flora, farmland: nature.farmland}, G.islesUndergroundPlacesV1(),
  G.islesBibleGeneratorV1(G.islesBibleWorldWithNihonV1(await json('islesBibleWorldV1'), nihon), source.seed, source.tileMeters));
const T = source.tileMeters, metres = ([x, z]) => ({x: (x + 0.5) * T, z: (z + 0.5) * T});
const targets = {};
{ // The car park of Bayview: the tile nearest its anchor whose 9 × 9 tiles around are all car park.
  const site = world.sites.find(item => item.id === '6.1'), [cx, cz] = G.tileAtV1(world.map, site.x, site.z);
  const park = (x, z) => { const t = world.tileAt(x, z); return t.kind === 'road' && t.mark === 5; };
  let best = null, bestD = Infinity;
  for (let dz = -120; dz <= 120; dz++) for (let dx = -120; dx <= 120; dx++) {
    const d = Math.hypot(dx, dz); if (d >= bestD) continue;
    let ok = true;
    for (let j = -4; j <= 4 && ok; j++) for (let i = -4; i <= 4 && ok; i++) ok = park(cx + dx + i, cz + dz + j);
    if (ok) { best = [cx + dx, cz + dz]; bestD = d; }
  }
  assert.ok(best, 'parking de Bayview introuvable');
  targets.parking = {...metres(best), what: 'parking de Bayview (6.1) : places de 2 × 4 m peintes, allée de 7 m, bande plantée, 28 m² par place'};
}
{ // The flood of the hurricane (its standing state): the barrier of the track 12.1 → 12.4 on the side of 12.1.
  const R = G.ISLES_SUITE2_RULES_V1, events = await json('islesSeasonEventsV1');
  const got = G.islesSuite2SeasonEventsV1(R, events, 'ouragan', 10, 1234);
  const zones = G.islesSuite2FloodZonesV1(R, got.flood, world.sites, id => world.siteAltitude(id));
  const {barriers} = G.islesSuite2FloodCutsV1(R, zones, world.roads(), T, (tx, tz) => world.tileAt(tx, tz).height);
  const barrier = barriers.find(item => item.zone === '12.1') ?? barriers[0];
  assert.ok(barrier, 'aucune route coupée par la crue');
  // The hunter stands on the dry road, 12 m back from the barrier, looking at the water beyond it.
  const back = {x: barrier.x - Math.sin(barrier.facing) * 5, z: barrier.z - Math.cos(barrier.facing) * 5};
  targets.crue = {...back, barrier, what: 'route basse ' + barrier.id + ' (chasseur 5 m avant la barrière) coupée par la crue de ' + barrier.depth + ' m (zone ' + barrier.zone + ')'};
}
for (const [name, t] of Object.entries(targets)) process.stdout.write('cible ' + name + ' ' + Math.round(t.x) + ',' + Math.round(t.z) + ' · ' + t.what + '\n');

// --- The game in Chromium ---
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
const report = {schema: 1, date: '2026-12-15', story: 'ISLES-FINITIONS-MONDE', viewport: '1280x720', renderer: 'Chromium headless (playwright, launch sans options)',
  targets, steps: [], failures: [], captures: []};
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}})).newPage();
const errors = [];
page.on('pageerror', error => errors.push('pageerror: ' + String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push('console: ' + message.text()); });
const shot = async (name, clip) => { const buffer = await page.screenshot({type: 'jpeg', quality: 80, ...(clip ? {clip} : {})}); await writeFile(path.join(out, name + '.jpg'), buffer);
  report.captures.push({file: name + '.jpg', sha256: createHash('sha256').update(buffer).digest('hex'), ...(clip ? {clip} : {})}); };
const hook = (body, arg) => page.evaluate(([src, value]) => new Function('isles', 'arg', 'return (' + src + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const camera = () => page.locator('[data-isles-camera]').textContent().catch(() => '');
const stage = async (id, label, body) => {
  if (!stages.has(id)) return;
  const t0 = Date.now();
  try { const data = await body(); report.steps.push({id, label, ok: true, seconds: (Date.now() - t0) / 1000, ...(data ?? {})}); process.stdout.write('✓ ' + label + '\n'); }
  catch (error) { report.steps.push({id, label, ok: false, seconds: (Date.now() - t0) / 1000, error: String(error?.message ?? error).slice(0, 800)});
    report.failures.push(id); process.stdout.write('✗ ' + label + ' : ' + String(error?.message ?? error).slice(0, 300) + '\n');
    await shot('echec-' + id).catch(() => {}); }
};
const goTo = async (at, wait = 2500) => {
  await hook((isles, p) => { isles.calm?.(); isles.travel(p.x, p.z); }, at);
  await page.waitForTimeout(1200);
  await hook((isles, p) => isles.place(p.x, p.z, isles.mapTileAt(p.x, p.z).height), at);
  await page.waitForTimeout(wait);
};
const photo = async () => { await page.locator('button[aria-label="Mode photo"]').click(); await page.waitForTimeout(1800); };
const back = () => page.getByRole('button', {name: 'Revenir à la chasse'}).click();

try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor({timeout: 60000});
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world' && window.__islesV1.suite2?.(), null, {timeout: 120000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.waitForTimeout(3000);

  await stage('parking', '1. Parking de Bayview : places, allées et bande plantée', async () => {
    await hook(isles => { isles.setHour(13); isles.forceWeather('clair'); });
    await goTo(targets.parking, 4000);
    await photo();
    await shot('01-parking-bayview');
    await back();
    // The widest zoom shows the rows over some 100 m.
    for (let i = 0; i < 3 && !/repérage/.test(await camera()); i++) { await page.keyboard.press('KeyV'); await page.waitForTimeout(400); }
    await page.waitForTimeout(1500);
    await photo();
    await shot('01b-parking-bayview-large');
    await back();
    for (let i = 0; i < 3 && /repérage/.test(await camera()); i++) { await page.keyboard.press('KeyV'); await page.waitForTimeout(400); }
    return {camera: await camera(), actor: await hook(isles => ({x: Math.round(isles.actor().x), z: Math.round(isles.actor().z)}))};
  });

  await stage('legendaire', '2. Mère-Bayou à côté d’un alligator ordinaire', async () => {
    await hook(isles => isles.suite2Season('ouragan'));
    const legend = (await hook(isles => isles.suite2().legends.map(l => ({id: l.id, at: l.at})))).find(l => l.id === 'mere-bayou-enragee');
    assert.ok(legend?.at, 'Mère-Bayou listée');
    let animal = null, days = 0;
    for (; days < 14 && !animal; days++) {
      await goTo(legend.at, 1500);
      animal = await hook(isles => isles.fauna().find(a => a.id === 'leg:mere-bayou-enragee') ?? null);
      if (!animal) { const h = await hook(isles => isles.living().hour); await hook((isles, hh) => isles.setHour(hh), (h + 23.9) % 24); await page.waitForTimeout(600); }
    }
    assert.ok(animal, 'Mère-Bayou posée dans le monde');
    await hook(isles => { isles.forceWeather('clair'); isles.setHour(13); });
    // An ordinary alligator of Saltmarsh brought beside it; the hunter 10 m south, zoomed in, in photo mode (the hunt paused).
    await page.mouse.move(640, 300);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -240); await page.waitForTimeout(120); }
    let other = null, now = null, ordinary = null, screen = null;
    for (let tries = 0; tries < 6; tries++) {
      other = await hook(isles => isles.suite2Beside('leg:mere-bayou-enragee', 'alligator', 6));
      now = await hook(isles => isles.fauna().find(a => a.id === 'leg:mere-bayou-enragee') ?? null);
      await hook((isles, a) => { isles.calm?.(); isles.place(a.x + 3, a.z + 11, isles.mapTileAt(a.x + 3, a.z + 11).height); }, now);
      await page.waitForTimeout(300);
      other = await hook(isles => isles.suite2Beside('leg:mere-bayou-enragee', 'alligator', 6)) ?? other;
      await photo();
      now = await hook(isles => isles.fauna().find(a => a.id === 'leg:mere-bayou-enragee') ?? null);
      ordinary = other ? await hook((isles, id) => isles.fauna().find(a => a.id === id) ?? null, other.id) : null;
      screen = await hook((isles, a) => isles.project?.(a.x + 3, 0.4, a.z) ?? null, now);
      if (other && ordinary && Math.hypot(ordinary.x - now.x, ordinary.z - now.z) < 9 && screen?.visible) break;
      await back();
      if (!other) { await hook(isles => isles.advance?.(2)); await page.waitForTimeout(1500); }
    }
    assert.ok(other, 'un alligator ordinaire près de Mère-Bayou');
    await shot('02-mere-bayou-et-alligator');
    const w = 560, h = 320, x = Math.max(0, Math.min(1280 - w, Math.round(screen.x - w / 2))), y = Math.max(0, Math.min(720 - h, Math.round(screen.y - h / 2)));
    await shot('02b-mere-bayou-et-alligator-gros-plan', {x, y, width: w, height: h});
    await back();
    return {days, legendary: {x: Math.round(now.x), z: Math.round(now.z), species: now.species}, ordinaryOfTheWorld: other?.ordinaryOfTheWorld ?? null, ordinary: ordinary && {id: ordinary.id, x: Math.round(ordinary.x), z: Math.round(ordinary.z), species: ordinary.species},
      gap: ordinary ? Math.round(Math.hypot(ordinary.x - now.x, ordinary.z - now.z) * 10) / 10 : null, screen};
  });

  await stage('crue', '3. Ouragan : la crue coupe une route basse de Saltmarsh, barrière', async () => {
    await hook(isles => { isles.suite2Season('ouragan'); isles.forceWeather('clair'); isles.setHour(13); });
    await goTo(targets.crue, 3500);
    const s = await hook(isles => { const s = isles.suite2(); return {flood: s.flood, log: isles.living()?.log ?? []}; });
    assert.ok(s.flood.zones.length >= 3, 'zones inondées : ' + s.flood.zones.length);
    assert.ok(s.flood.barriers.some(b => b.id === targets.crue.barrier.id), 'la barrière de la cible est posée en jeu');
    // Walk to the barrier: the line of the log comes once.
    await hook((isles, b) => isles.place(b.x - Math.sin(b.facing) * 4, b.z - Math.cos(b.facing) * 4, isles.mapTileAt(b.x, b.z).height), targets.crue.barrier);
    await page.waitForTimeout(1500);
    const log = await hook(isles => isles.living()?.log ?? []);
    await hook((isles, p) => isles.place(p.x, p.z, isles.mapTileAt(p.x, p.z).height), targets.crue);
    await page.waitForTimeout(1500);
    await photo();
    await shot('03-crue-route-coupee');
    await back();
    for (let i = 0; i < 3 && !/repérage/.test(await camera()); i++) { await page.keyboard.press('KeyV'); await page.waitForTimeout(400); }
    await page.waitForTimeout(1500);
    await photo();
    await shot('03b-crue-route-coupee-large');
    await back();
    return {zones: s.flood.zones.map(z => [z.zone, z.depth]), cutRoads: s.flood.cutRoads, barriers: s.flood.barriers.length, log};
  });
} catch (error) { report.failures.push('fatal'); report.steps.push({id: 'fatal', ok: false, error: String(error?.stack ?? error).slice(0, 800)}); }
report.errors = errors.slice(0, 20);
await writeFile(path.join(out, 'report-qa.json'), JSON.stringify(report, null, 1));
await browser.close(); server.close();
process.stdout.write((report.failures.length ? 'ÉCHECS : ' + report.failures.join(', ') : 'Tout est vert') + ' · ' + report.captures.length + ' captures · ' + errors.length + ' erreurs\n');
process.exit(report.failures.length ? 1 : 0);
