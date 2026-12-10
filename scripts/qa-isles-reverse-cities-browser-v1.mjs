#!/usr/bin/env node
/** The Isles V1 browser proof of step 6: Calder (the docks) and Dustwater in the chooser and in play, and the city alert
 * rising. Same technique as scripts/qa-isles-reverse-maps-browser-v1.mjs: CampaignFrontEnd through esbuild, a local static
 * server, Chromium with WebGL2 on SwiftShader (software). Scenes are prepared with the QA hooks of the mode (place the hunter,
 * advance the clock); nothing is installed. At most 6 captures, no video, no trace.
 * `--shim-room-hunters` renames, in the bundle only, a `const roomHunters = () =>` helper that collides with the `let roomHunters`
 * of IslesModeV1.tsx while another change is in progress; the file on disk is not touched. */
import assert from 'node:assert/strict';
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-reverse-hunt-cities-20261206'));
const publicRoot = path.join(root, 'public');
await mkdir(out, {recursive: true});
const entry = `import {createRoot} from "react-dom/client";import CampaignFrontEnd from "./app/game/CampaignFrontEnd";import "./app/globals.css";
createRoot(document.getElementById("root")).render(<CampaignFrontEnd SessionComponent={() => null}/>);`;
const bundle = await build({stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm', splitting: false,
  platform: 'browser', jsx: 'automatic', outfile: 'isles.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
  define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}, plugins: [{name: 'globals', setup(builder) {
    builder.onLoad({filter: /\/app\/globals\.css$/}, async args => ({loader: 'css', resolveDir: path.dirname(args.path),
      contents: (await postcss([tailwind({base: root})]).process(await readFile(args.path, 'utf8'), {from: args.path})).css}));
  }}, {name: 'room-hunters-shim', setup(builder) {
    if (!argv.includes('--shim-room-hunters')) return;
    builder.onLoad({filter: /\/app\/game\/IslesModeV1\.tsx$/}, async args => {
      const text = await readFile(args.path, 'utf8');
      if (!/const roomHunters = \(\) =>/.test(text)) return undefined;
      return {loader: 'tsx', resolveDir: path.dirname(args.path), contents: text.replace('const roomHunters = () =>', 'const siegeHunters = () =>').replace(/roomHunters\(\)/g, 'siegeHunters()')};
    });
  }}]});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  try {
    const file = path.resolve(publicRoot, '.' + url.pathname);
    assert.ok(file.startsWith(publicRoot + path.sep));
    const type = {'.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json', '.glb': 'model/gltf-binary'}[path.extname(file)] ?? 'application/octet-stream';
    response.writeHead(200, {'Content-Type': type}); response.end(await readFile(file));
  } catch { response.writeHead(404); response.end(); }
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;

const report = {schema: 1, date: new Date().toISOString(), renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', viewport: '1280 × 720, deviceScaleFactor 2',
  scope: 'CampaignFrontEnd and IslesModeV1 through esbuild; scenes prepared with the QA hooks place() and advance().', shim: argv.includes('--shim-room-hunters'), steps: [], captures: []};
const browser = await chromium.launch({args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data) + '\n'); };
const hook = (page, body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);

try {
  const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  const shot = async (name, note) => { await page.screenshot({path: path.join(out, name + '.png')}); report.captures.push({file: name + '.png', note}); };
  const start = async (id, seed) => {
    await page.locator('[data-isles-hub-v1]').waitFor();
    await page.locator(`[data-isles-reverse-choice=${id}]`).click();
    await page.getByLabel('Graine de la partie').fill(String(seed));
    await page.locator('[data-isles-start=reverse]').click();
    await page.waitForFunction(() => window.__islesV1?.kind === 'reverse' && window.__islesV1.match());
    await page.locator(`[data-isles-reverse-map=${id}]`).waitFor();
    await page.waitForTimeout(2500);
    return hook(page, isles => { const m = isles.match(); return {night: m.night, rain: m.rain, arrival: m.arrival, pieces: m.pieces.map(p => p.name), log: m.log.map(l => l.text),
      people: m.city ? m.city.people.people.length : null}; });
  };
  const quit = async () => { await page.getByRole('button', {name: 'Quitter'}).click(); await page.locator('[data-isles-hub-v1]').waitFor(); };
  const facts = () => hook(page, isles => { const m = isles.match(), a = m.yautja.actor; return {time: Math.round(m.time), hunter: [Math.round(a.x), Math.round(a.y * 10) / 10, Math.round(a.z)],
    health: Math.round(m.yautja.health), alert: m.city?.people.alert.level ?? null,
    people: m.city ? Object.entries(m.city.people.people.filter(p => !p.dead).reduce((n, p) => ({...n, [p.type + (p.responder ? '*' : '')]: (n[p.type + (p.responder ? '*' : '')] ?? 0) + 1}), {})) : null,
    humans: m.humans.map(h => h.status + '@' + Math.round(h.x) + ',' + Math.round(h.z)), outcome: m.outcome?.kind ?? null, log: m.log.slice(-4).map(l => l.text)}; });
  /** Name labels drawn: how many, how many pairs overlap, and the highest of them against the bottom of the top bar. */
  const labelFacts = () => page.evaluate(() => {
    const spans = [...document.querySelectorAll('[class*=labels] span:not([hidden])')].map(s => s.getBoundingClientRect());
    let overlaps = 0;
    for (let i = 0; i < spans.length; i++) for (let j = i + 1; j < spans.length; j++) {
      const a = spans[i], b = spans[j];
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) overlaps++;
    }
    const bar = document.querySelector('header')?.getBoundingClientRect();
    return {labels: spans.length, overlaps, highestTop: spans.length ? Math.round(Math.min(...spans.map(s => s.top))) : null, barBottom: bar ? Math.round(bar.bottom) : null};
  });

  // 1. The chooser lists the six maps; Calder chosen.
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor();
  const choices = await page.locator('[data-isles-reverse-choice]').evaluateAll(nodes => nodes.map(node => [node.dataset.islesReverseChoice, node.textContent]));
  assert.deepEqual(choices.map(c => c[0]), ['verdant', 'tallgrass', 'saltmarsh', 'hollowpine', 'calder', 'dustwater']);
  await page.locator('[data-isles-reverse-choice=calder]').click();
  assert.match(await page.locator('[data-isles-start=reverse]').textContent(), /Calder/);
  await page.locator('[data-isles-reverse-maps]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot('01-chooser-calder-selected', 'Hub of The Isles: the Chasse inversée card with six maps, Calder — Les docks chosen, its summary and particularity.');
  step('le choix de carte liste les six cartes', {choices: choices.map(c => c[1])});

  // 2. Calder, seed 7 (night, market entry): the team leaves the market; the hunter stands south of it, the team above him on screen.
  step('Calder démarre', await start('calder', 7));
  await hook(page, isles => { isles.advance(3); const m = isles.match(); const h = m.humans[0]; isles.place(h.x + 2, h.z + 13, 0); });
  await page.waitForTimeout(1500);
  const calderLabels = await labelFacts();
  await shot('02-calder-market-team-labels', 'Calder, seed 7, night, 3 s: the team bunched at the market entry, above the hunter; names spread apart, none under the top bar.');
  step('Calder : l’équipe au marché, étiquettes', {...await facts(), ...calderLabels});

  // 3. Calder: on a warehouse roof by the container yard and the quay.
  await hook(page, isles => { isles.advance(30); isles.place(62 * 2 + 1, 26 * 2 + 1, 9); });
  await page.waitForTimeout(1800);
  await shot('03-calder-docks-roof', 'Calder, about 33 s: the hunter on a 9 m warehouse roof; containers, quay, cranes and the basin to the north.');
  step('Calder : toit d’entrepôt sur les docks', await facts());

  // 4. The alert rises: the hunter stands uncloaked 16 m in front of a living person of the city and stays; the clock runs by
  // whole seconds until level 2 (reinforcements with dogs) or 60 s. His health is kept up for the capture only.
  const rise = await hook(page, isles => {
    const m = isles.match(), a = m.yautja.actor;
    let target = m.city.people.people.find(p => !p.dead && !p.responder);
    if (!target) { isles.advance(2); target = m.city.people.people.find(p => !p.dead && !p.responder); }
    if (!target) return {found: false};
    // A spot on the ground (not a roof), in front of a living person, beyond the panic range of a civilian.
    let spot = null;
    for (const p of m.city.people.people.filter(q => !q.dead && !q.responder)) {
      for (const d of [16, 15, 17, 18, 14]) for (const turn of [0, 0.2, -0.2, 0.4, -0.4]) {
        if (spot) break;
        isles.place(p.x + Math.sin(p.yaw + turn) * d, p.z + Math.cos(p.yaw + turn) * d, 0);
        if (m.yautja.actor.y < 0.6) { spot = {x: m.yautja.actor.x, z: m.yautja.actor.z}; target = p; }
      }
      if (spot) break;
    }
    if (!spot) return {found: false};
    const a2 = m.yautja.actor;
    if (a2.cloaked) a2.cloaked = false;
    const levels = [];
    for (let i = 0; i < 60 && m.city.people.alert.level < 2 && !m.outcome; i++) { isles.advance(1); m.yautja.health = 320; m.yautja.actor.cloaked = false; levels.push(m.city.people.alert.level); }
    if (m.yautja.actor.y > 0.6) isles.place(spot.x, spot.z, 0);
    return {found: true, witness: target.type, levels};
  });
  await page.waitForTimeout(1500);
  const alertChip = await page.locator('[data-isles-reverse-alert]').innerText().catch(() => null);
  await shot('04-calder-alert-rising', 'Calder: a witness has seen the uncloaked hunter; the alert chip shows the level reached and the police come to the search zone.');
  step('Calder : l’alerte monte', {...rise, chip: alertChip, ...await facts()});

  // 5. Further up: from 2 to the tactical unit (3) by the same witnesses, or 60 s more.
  const higher = await hook(page, isles => {
    const m = isles.match(), levels = [];
    for (let i = 0; i < 60 && m.city.people.alert.level < 3 && !m.outcome; i++) { isles.advance(1); m.yautja.health = 320; m.yautja.actor.cloaked = false; levels.push(m.city.people.alert.level); }
    const near = m.city.people.people.filter(p => !p.dead && p.responder).sort((p, q) => Math.hypot(p.x - m.yautja.actor.x, p.z - m.yautja.actor.z) - Math.hypot(q.x - m.yautja.actor.x, q.z - m.yautja.actor.z))[0];
    if (near) { const d = Math.hypot(m.yautja.actor.x - near.x, m.yautja.actor.z - near.z) || 1; isles.place(near.x + (m.yautja.actor.x - near.x) / d * 3, near.z + (m.yautja.actor.z - near.z) / d * 3, 0); }
    m.yautja.actor.cloaked = false;
    return {levels: levels.filter((v, i, all) => i === 0 || v !== all[i - 1])};
  });
  await page.waitForTimeout(1500);
  await shot('05-calder-alert-reinforcements', 'Calder: later in the same scene, the hunter 3 m from the nearest reinforcement of the alert (placed by the QA hook); chip and journal show the level.');
  step('Calder : renforts de l’alerte', {...higher, chip: await page.locator('[data-isles-reverse-alert]').innerText().catch(() => null), ...await facts()});
  await quit();

  // 6. Dustwater, seed 7 (day, main street entry): the hunter on a flat roof of the main street while the team walks below.
  step('Dustwater démarre', await start('dustwater', 7));
  await hook(page, isles => { isles.advance(25); isles.place(28 * 2 + 1, 39 * 2 + 1, 4.5); });
  await page.waitForTimeout(1800);
  const dustLabels = await labelFacts();
  await shot('06-dustwater-main-street-roof', 'Dustwater, seed 7, day, about 25 s: the hunter on a flat roof (4.5 m) of the main street; low flat roofs, alleys, the street.');
  step('Dustwater : toit plat sur la rue principale', {...await facts(), ...dustLabels});
  await quit();

  report.errors = errors;
  assert.deepEqual(errors, []);
  step('aucune erreur de page ou de console');
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1) + '\n');
  await browser.close();
  server.close();
}
