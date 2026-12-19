#!/usr/bin/env node
/** The Isles V1 · recipe of lot E (Story ISLES-LOT-E) in Chromium (software WebGL, SwiftShader), solo, nothing leaves the
 * machine. A forbidden zone stays open but its post is in place (guards in squads, sensors and traps on the map); traps
 * tripped one after the other raise the alert to 5; ARGOS locks the island down and its hunt rises by tiers (drones, a wave).
 * Three JPEG captures in production/qa/evidence/isles-lot-e-20261215 and a report.json. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-lot-e-20261215'));
const ZONE = option('--zone', '1S.5');
await mkdir(out, {recursive: true});
const R = JSON.parse(await readFile(path.join(root, 'app/game/data/islesSquadsV1.json'), 'utf8'));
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
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) { try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* 404 */ } }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-15', story: 'ISLES-LOT-E', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 600) + '\n'); };
const errors = [];
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1})).newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async name => { const buffer = await page.screenshot({type: 'jpeg', quality: 78}); await writeFile(path.join(out, name + '.jpg'), buffer);
  report.captures.push({file: name + '.jpg', sha256: createHash('sha256').update(buffer).digest('hex')}); process.stdout.write('  capture ' + name + '\n'); };
const state = () => hook(isles => { const s = isles.squads(), a = isles.actor(), people = isles.people();
  return {alert: isles.alert(), lockdown: s.lockdown, drones: s.drones.length, squads: Object.values(s.squads).map(q => ({key: q.key, leader: q.leader, roles: q.roles})),
    posts: people.filter(p => p.id.startsWith('poste:') && !p.dead).map(p => ({id: p.id, type: p.type, m: Math.round(Math.hypot(p.x - a.x, p.z - a.z))})),
    wave: people.filter(p => p.id.startsWith('argos:') && !p.dead).map(p => ({id: p.id, type: p.type, state: p.state})),
    minorsInSquads: people.filter(p => /enfant|lyceen/.test(p.type) && Object.values(s.squads).some(q => q.members.includes(p.id))).length,
    log: isles.living().log.slice(), health: isles.living().health, island: isles.placeAt(a.x, a.z)?.islandId ?? null}; });

try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 120000});
  await page.locator('[data-isles-place]').waitFor({timeout: 120000});
  await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').hover();
  for (let i = 0; i < 2; i++) await page.mouse.wheel(0, 400);
  const site = await hook((isles, id) => isles.archipelago().sites.find(s => s.id === id), ZONE);
  assert.ok(site, 'zone ' + ZONE);

  // 1. Near the forbidden zone (inside its guard radius, outside its restricted radius): the post is in place, in squads.
  await hook(isles => isles.calm());
  await hook((isles, p) => isles.travel(p.x, p.z), {x: site.x, z: site.z + 200});
  await page.waitForTimeout(1500);
  await hook((isles, p) => { const a = isles.actor(); isles.place(p.x, p.z, a.y + 20); isles.advance(1.5); isles.calm(); isles.advance(0.5); }, {x: site.x, z: site.z + 220});
  const posted = await state();
  assert.ok(posted.posts.length >= 5, JSON.stringify(posted.posts));
  assert.ok(posted.squads.some(q => Object.keys(q.roles).some(id => id.startsWith('poste:'))), JSON.stringify(posted.squads));
  assert.equal(posted.minorsInSquads, 0);
  // Walk in: nothing bars the way (the zone is open), the guards answer. The hunter stands 45 m south of the centre, facing the post.
  await hook((isles, p) => { const a = isles.actor(); isles.place(p.x, p.z, a.y + 20); isles.advance(1.5); }, {x: site.x, z: site.z + 45});
  const inside = await state();
  const dist = await hook((isles, p) => { const a = isles.actor(); return Math.hypot(a.x - p.x, a.z - p.z); }, site);
  assert.ok(dist < 60, 'the hunter is inside the zone: ' + dist);
  await page.waitForTimeout(1500);
  await shot('01-zone-interdite-ouverte-gardee');
  step('zone interdite ouverte et gardée', {zone: ZONE, label: site.label, island: inside.island, alert: inside.alert.level, posts: inside.posts, squads: inside.squads.slice(0, 4), log: inside.log});

  // 2. The traps of the ring, one after the other, each once the alert may rise again: up to 5, then the lockdown.
  const ring = Array.from({length: R.detection.sensors.count}, (_, i) => { const angle = (i + 0.5) / R.detection.sensors.count * Math.PI * 2;
    return {kind: R.detection.sensors.kinds[i % R.detection.sensors.kinds.length], x: site.x + Math.sin(angle) * R.detection.sensors.ringMeters, z: site.z + Math.cos(angle) * R.detection.sensors.ringMeters}; });
  const traps = ring.filter(s => s.kind === 'piege');
  const climb = [];
  for (let i = 0; i < 6 && (await state()).alert.level < 5; i++) {
    const trap = traps[i % traps.length];
    await hook((isles, p) => { const a = isles.actor(); isles.place(p.x + 0.5, p.z, a.y + 20); isles.advance(1.2); }, trap);
    const now = await state();
    climb.push({alert: now.alert.level, health: Math.round(now.health)});
    if (now.alert.level < 5) await hook((isles, t) => isles.advance(t), R.detection.raiseSeconds + 0.5);
  }
  const locked = await state();
  assert.equal(locked.alert.level, 5, JSON.stringify(climb));
  assert.ok(locked.lockdown, 'lockdown');
  step('pièges : alerte jusqu’à 5, bouclage', {climb, lockdown: locked.lockdown, drones: locked.drones, log: locked.log});

  // 3. The hunt rises: 46 s later, the second tier lets ARGOS loose. The map shows the drones and the sensors.
  await hook((isles, p) => { const a = isles.actor(); isles.place(p.x, p.z + 150, a.y + 20); isles.advance(0.5); }, site);
  await hook(isles => isles.advance(46));
  const tier = await state();
  assert.ok(tier.lockdown && tier.lockdown.tier >= 1, JSON.stringify(tier));
  await page.keyboard.press('KeyM');
  await page.locator('[data-isles-map=open]').waitFor();
  await page.waitForTimeout(2500);
  const marks = {drones: (await page.locator('[data-tone=alert]').allInnerTexts()).filter(t => /Drone/.test(t)).length,
    sensors: (await page.locator('[data-tone=closed]').allInnerTexts()).filter(t => /Capteur|Piège/.test(t)).length};
  await shot('02-carte-drones-capteurs-bouclage');
  await page.keyboard.press('KeyM');
  step('palier de la traque, carte', {lockdown: tier.lockdown, drones: tier.drones, wave: tier.wave, marks, health: tier.health, log: tier.log});
  // The wave, in the scene: the hunter waits where the agents converge.
  const near = await hook(isles => { const a = isles.actor(); return isles.people().filter(p => p.id.startsWith('argos:') && !p.dead).map(p => ({x: p.x, z: p.z, d: Math.hypot(p.x - a.x, p.z - a.z)})).sort((p, q) => p.d - q.d)[0] ?? null; });
  if (near) await hook((isles, p) => { const a = isles.actor(); isles.place(p.x, p.z + 14, a.y + 20); isles.advance(1); }, near);
  await page.waitForTimeout(1500);
  const end = await state();
  await shot('03-vague-argos-et-journal');
  step('vague d’ARGOS', {wave: end.wave, alert: end.alert.level, lockdown: end.lockdown, log: end.log});
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1) + '\n');
  await browser.close();
  server.close();
}
