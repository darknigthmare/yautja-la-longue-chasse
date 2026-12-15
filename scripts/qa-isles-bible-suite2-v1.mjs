#!/usr/bin/env node
/** The Isles V1 · Bible suite 2 in Chromium (ISLES-BIBLE-SUITE2, docs/isles/bible-couverture-suite2.md): the world event
 * of the season (the hurricane, its storm wall), a legendary of the season met in its zone, and the rise at the last lair
 * visited after a death. Served like scripts/qa-isles-bible-suite-v1.mjs (esbuild bundle, node http server,
 * NEXT_PUBLIC_ISLES_V1_QA=1). Captures in JPEG (quality 80). WebGL runs in software: no frame time is measured here. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-bible-suite2-20261215'));
const stages = new Set(option('--stages', 'saison,legendaire,repaire').split(','));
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
const report = {schema: 1, date: '2026-12-15', story: 'ISLES-BIBLE-SUITE2', viewport: '1280x720', renderer: 'Chromium headless (playwright, launch sans options)',
  steps: [], failures: [], captures: []};
const browser = await chromium.launch();
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}})).newPage();
const errors = [];
page.on('pageerror', error => errors.push('pageerror: ' + String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push('console: ' + message.text()); });
const shot = async name => { const buffer = await page.screenshot({type: 'jpeg', quality: 80}); await writeFile(path.join(out, name + '.jpg'), buffer);
  report.captures.push({file: name + '.jpg', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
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
  await page.waitForFunction(() => window.__islesV1?.kind === 'world' && window.__islesV1.suite2?.(), null, {timeout: 120000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.waitForTimeout(3000);
};
/** Fast travel to the site nearest a point, then the hunter put on the ground at the point itself. */
const goTo = async (at, wait = 2500) => {
  await hook((isles, p) => { isles.calm?.(); isles.travel(p.x, p.z); }, at);
  await page.waitForTimeout(1200);
  await hook((isles, p) => isles.place(p.x, p.z, isles.mapTileAt(p.x, p.z).height), at);
  await page.waitForTimeout(wait);
};
const state = () => hook(isles => { const s = isles.suite2(), a = isles.actor(), l = isles.living();
  return {...s, legends: s.legends.map(l => ({id: l.id, name: l.name, species: l.species, island: l.island, zone: l.zone, at: l.at})),
    actor: {x: Math.round(a.x), z: Math.round(a.z)}, island: isles.placeAt(a.x, a.z)?.island ?? null, log: l?.log ?? [], weather: l?.weather?.type ?? null,
    hour: Math.round((l?.hour ?? 0) * 100) / 100, health: l?.health ?? null}; });

try {
  await page.goto(base + '/');
  await openWorld();

  await stage('saison', '1. Événement de saison : l’ouragan, puis son mur forcé sur Saltmarsh', async () => {
    const first = await state();
    assert.equal(first.season, 'ouragan', 'saison de la date réelle');
    assert.ok(first.events.some(e => e.id === 'ouragan' && e.standing), 'état permanent de l’ouragan');
    const legend = first.legends.find(l => l.island === 'saltmarsh');
    assert.ok(legend?.at, 'zone de Saltmarsh connue');
    await goTo(legend.at);
    // The strong time forced now; the storm wall is its second phase: the clock is moved on to it.
    await hook(isles => isles.suite2Season('ouragan', 'ouragan'));
    await page.waitForTimeout(800);
    const hours = await hook(isles => isles.living().hour);
    await hook((isles, h) => isles.setHour(h), (hours + 2.2) % 24);
    await page.waitForTimeout(2500);
    const s = await state();
    const hurricane = s.events.find(e => e.id === 'ouragan');
    assert.equal(hurricane?.phase, 'mur', 'phase du mur de l’ouragan');
    assert.ok(s.stops.includes('ferry'), 'ferries à quai');
    assert.ok(s.facets.some(id => id.startsWith('ouragan:saltmarsh')), 'facette de Saltmarsh');
    // The storm wall throws debris and Mère-Bayou may be near: the hunter is healed just before the capture, the fall is in the report.
    const fell = s.log.some(line => line.startsWith('Le chasseur tombe'));
    await hook(isles => isles.calm?.()); await page.waitForTimeout(700);
    await shot('01-ouragan-mur-saltmarsh');
    return {fell, island: s.island, weather: s.weather, phase: hurricane.phase, stops: s.stops, facets: s.facets, log: s.log};
  });

  await stage('legendaire', '2. Légendaire de saison : Mère-Bayou enragée dans les bayous de Saltmarsh', async () => {
    await hook(isles => isles.suite2Season('ouragan'));
    const first = await state();
    const legend = first.legends.find(l => l.id === 'mere-bayou-enragee');
    assert.ok(legend?.at, 'légendaire de la saison listé');
    let animal = null, days = 0;
    for (; days < 12 && !animal; days++) {
      await goTo(legend.at, 1500);
      animal = await hook(isles => isles.fauna().find(a => a.id === 'leg:mere-bayou-enragee') ?? null);
      if (!animal) { const h = await hook(isles => isles.living().hour); await hook((isles, hh) => isles.setHour(hh), (h + 23.9) % 24); await page.waitForTimeout(600); }
    }
    assert.ok(animal, 'Mère-Bayou posée dans le monde');
    // The hunter 9 m south of it (+z): in the N-E view a (+x, +z) offset runs along the depth and would hide it behind the hunter,
    // a pure +z offset puts it up and to the right of him on the screen, clear of the HUD. Zoomed in:
    // the capture is taken at once, before the beast closes in, and only once no HUD element covers its projected point.
    await hook(isles => isles.forceWeather('clair'));
    await page.mouse.move(640, 300);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -240); await page.waitForTimeout(120); }
    let now = null, screen = null, cover = null, gap = null;
    for (let tries = 0; tries < 6; tries++) {
      const here = await hook(isles => isles.fauna().find(a => a.id === 'leg:mere-bayou-enragee') ?? null);
      await hook((isles, a) => { isles.calm?.(); isles.place(a.x, a.z + 9, isles.mapTileAt(a.x, a.z + 9).height); }, here);
      // Photo mode of the game (button « Mode photo »): the hunt pauses at once and the HUD steps aside; the camera settles on the hunter.
      await page.locator('button[aria-label="Mode photo"]').click();
      await page.waitForTimeout(1800);
      now = await hook(isles => isles.fauna().find(a => a.id === 'leg:mere-bayou-enragee') ?? null);
      const hunter = await hook(isles => isles.actor());
      gap = Math.hypot(now.x - hunter.x, now.z - hunter.z);
      screen = await hook((isles, a) => isles.project?.(a.x, 0.4, a.z) ?? null, now);
      cover = screen ? await page.evaluate(([x, y]) => [-24, 0, 24].flatMap(dx => [-16, 0, 16].map(dy => document.elementsFromPoint(x + dx, y + dy)
        .filter(el => el.tagName !== 'CANVAS' && el.id !== 'root' && !['HTML', 'BODY'].includes(el.tagName) && getComputedStyle(el).pointerEvents !== 'none'
          && el.getBoundingClientRect().width < innerWidth * 0.9).map(el => el.tagName + '.' + String(el.className).split(' ')[0]))).flat(), [screen.x, screen.y]) : null;
      if (screen?.visible && gap >= 8 && gap <= 12 && cover && !cover.length) break;
      await page.getByRole('button', {name: 'Revenir à la chasse'}).click();
    }
    assert.ok(gap >= 8 && gap <= 12, 'chasseur à 8–12 m de Mère-Bayou (' + gap?.toFixed(1) + ' m)');
    assert.ok(screen?.visible, 'Mère-Bayou dans le champ');
    assert.deepEqual(cover, [], 'aucun élément d’interface sur Mère-Bayou');
    await shot('02-legendaire-mere-bayou');
    const w = 360, h = 240, x = Math.max(0, Math.min(1280 - w, Math.round(screen.x - w / 2))), y = Math.max(0, Math.min(720 - h, Math.round(screen.y - h / 2)));
    const crop = await page.screenshot({type: 'jpeg', quality: 80, clip: {x, y, width: w, height: h}});
    await writeFile(path.join(out, '02b-legendaire-mere-bayou-gros-plan.jpg'), crop);
    report.captures.push({file: '02b-legendaire-mere-bayou-gros-plan.jpg', sha256: createHash('sha256').update(crop).digest('hex'), clip: {x, y, width: w, height: h}});
    await page.getByRole('button', {name: 'Revenir à la chasse'}).click();
    await hook(isles => isles.forceWeather(null));
    return {days, gapMeters: Math.round(gap * 10) / 10, animal: now && {id: now.id, species: now.species, state: now.state, x: Math.round(now.x), z: Math.round(now.z)}, screen, log: (await state()).log};
  });

  await stage('repaire', '3. Mort loin du repaire : réapparition au dernier repaire visité', async () => {
    await hook(isles => isles.suite2Season(null));
    const first = await state();
    const lair = first.lairs[0];
    assert.ok(lair, 'repaire de surface');
    await goTo(lair, 2500);
    const visited = await state();
    assert.equal(visited.respawn.lastLair?.text, lair.text, 'repaire noté comme dernier visité');
    // A point some 400 m from this lair and far from every other one, so that the lair visited last stays this one.
    const far = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({x: lair.x + 400 * Math.cos(k * Math.PI / 4), z: lair.z + 400 * Math.sin(k * Math.PI / 4)}))
      .find(p => first.lairs.every(other => Math.hypot(other.x - p.x, other.z - p.z) > 80));
    assert.ok(far, 'point loin de tout repaire');
    await goTo(far, 2000);
    const before = await state();
    await hook(isles => isles.suite2Fall());
    await page.waitForFunction(() => (window.__islesV1.living()?.health ?? 0) > 0 && window.__islesV1.suite2().respawn.grace, null, {timeout: 20000});
    await page.waitForTimeout(2500);
    const after = await state();
    const distance = Math.hypot(after.actor.x - lair.x, after.actor.z - lair.z);
    assert.ok(distance < 30, 'relevé au repaire (' + Math.round(distance) + ' m) ' + JSON.stringify({lair, before: before.actor, beforeRespawn: before.respawn, after: after.actor, respawn: after.respawn, log: after.log}));
    assert.ok(after.log.some(line => line.includes(lair.text)), 'ligne du journal');
    await shot('03-releve-au-repaire');
    return {lair, deathAt: before.actor, roseAt: after.actor, distance: Math.round(distance), grace: after.respawn.grace, log: after.log};
  });
} catch (error) { report.failures.push('fatal'); report.steps.push({id: 'fatal', ok: false, error: String(error?.stack ?? error).slice(0, 800)}); }
report.errors = errors.slice(0, 20);
await writeFile(path.join(out, 'report-qa.json'), JSON.stringify(report, null, 1));
await browser.close(); server.close();
process.stdout.write((report.failures.length ? 'ÉCHECS : ' + report.failures.join(', ') : 'Tout est vert') + ' · ' + report.captures.length + ' captures · ' + errors.length + ' erreurs\n');
process.exit(report.failures.length ? 1 : 0);
