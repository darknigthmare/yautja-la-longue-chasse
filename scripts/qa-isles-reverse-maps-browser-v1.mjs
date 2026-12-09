#!/usr/bin/env node
/** The Isles V1 browser proof of step 5: the map chooser of the Chasse inversée, then Tallgrass, Saltmarsh and Hollowpine
 * in play. Same technique as scripts/qa-isles-browser-v1.mjs: CampaignFrontEnd through esbuild, a local static server,
 * Chromium with WebGL2 on SwiftShader (software: frame rates here are not those of a player's machine).
 * Scenes are prepared with the QA hooks of the mode (place the hunter, advance the clock); nothing is installed.
 * At most 8 captures, no video, no trace. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-reverse-hunt-maps-20261205'));
const publicRoot = path.join(root, 'public');
await mkdir(out, {recursive: true});
const entry = `import {createRoot} from "react-dom/client";import CampaignFrontEnd from "./app/game/CampaignFrontEnd";import "./app/globals.css";
createRoot(document.getElementById("root")).render(<CampaignFrontEnd SessionComponent={() => null}/>);`;
const bundle = await build({stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm', splitting: false,
  platform: 'browser', jsx: 'automatic', outfile: 'isles.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
  define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}, plugins: [{name: 'globals', setup(builder) {
    builder.onLoad({filter: /\/app\/globals\.css$/}, async args => ({loader: 'css', resolveDir: path.dirname(args.path),
      contents: (await postcss([tailwind({base: root})]).process(await readFile(args.path, 'utf8'), {from: args.path})).css}));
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
  scope: 'CampaignFrontEnd and IslesModeV1 through esbuild; scenes prepared with the QA hooks place() and advance().', steps: [], captures: []};
const browser = await chromium.launch({args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data) + '\n'); };
const hook = (page, body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);

try {
  const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  const shot = async (name, note) => { await page.screenshot({path: path.join(out, name + '.png')}); report.captures.push({file: name + '.png', note}); };
  /** From the hub: choose a map, set the seed, start, wait for the first frames. */
  const start = async (id, seed) => {
    await page.locator('[data-isles-hub-v1]').waitFor();
    await page.locator(`[data-isles-reverse-choice=${id}]`).click();
    await page.getByLabel('Graine de la partie').fill(String(seed));
    await page.locator('[data-isles-start=reverse]').click();
    await page.waitForFunction(() => window.__islesV1?.kind === 'reverse' && window.__islesV1.match());
    await page.locator(`[data-isles-reverse-map=${id}]`).waitFor();
    await page.waitForTimeout(2500);
    return hook(page, isles => { const m = isles.match(); return {night: m.night, rain: m.rain, fog: m.fog, roles: m.humans.map(h => h.role), pieces: m.pieces.map(p => p.name),
      wildlife: m.wildlife.map(b => b.id), herds: m.herds.length, log: m.log.map(l => l.text)}; });
  };
  const quit = async () => { await page.getByRole('button', {name: 'Quitter'}).click(); await page.locator('[data-isles-hub-v1]').waitFor(); };
  const facts = () => hook(page, isles => { const m = isles.match(), a = m.yautja.actor; return {time: Math.round(m.time), fog: m.fog, hunter: [Math.round(a.x), Math.round(a.y * 10) / 10, Math.round(a.z)],
    health: Math.round(m.yautja.health), humans: m.humans.map(h => h.status + '@' + Math.round(h.x) + ',' + Math.round(h.z)), found: m.pieces.filter(p => p.found).length,
    extraction: m.extraction.phase, outcome: m.outcome?.kind ?? null, log: m.log.slice(-4).map(l => l.text)}; });

  // 1. Menu → Modes de jeu → The Isles → the chooser.
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor();
  const choices = await page.locator('[data-isles-reverse-choice]').evaluateAll(nodes => nodes.map(node => [node.dataset.islesReverseChoice, node.textContent, node.getAttribute('aria-checked')]));
  assert.deepEqual(choices.map(c => c[0]), ['verdant', 'tallgrass', 'saltmarsh', 'hollowpine']);
  assert.equal(choices[0][2], 'true', 'Verdant choisie par défaut');
  await page.locator('[data-isles-reverse-choice=hollowpine]').click();
  assert.equal(await page.locator('[data-isles-reverse-choice=hollowpine]').getAttribute('aria-checked'), 'true');
  assert.match(await page.locator('[data-isles-start=reverse]').textContent(), /Hollowpine/);
  await page.locator('[data-isles-reverse-maps]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot('01-chooser-hollowpine-selected', 'Hub of The Isles: the Chasse inversée card with the four maps, Hollowpine chosen.');
  step('le choix de carte liste les quatre îles', {choices: choices.map(c => c[1])});

  // 2. Tallgrass: the team walks up the track from the ranch; the hunter stands in the tall grass beside it.
  step('Tallgrass démarre', await start('tallgrass', 7));
  await hook(page, isles => { isles.advance(40); const m = isles.match(); const lead = m.humans.filter(h => h.status === 'active').sort((p, q) => p.z - q.z)[0]; isles.place(lead.x + 9, lead.z - 5, 0); });
  await page.waitForTimeout(1500);
  await shot('02-tallgrass-grass-and-track', 'Tallgrass, seed 7, about 40 s: savanna, tall grass, the dirt track, the team; normal view (humans standing in tall grass beyond 5 m are not drawn).');
  const tallgrassNormal = await facts();
  const hiddenInGrass = await page.evaluate(() => document.querySelectorAll('[class*=labels] span:not([hidden])').length);
  await page.keyboard.press('KeyX'); await page.waitForTimeout(900);
  const shownThermal = await page.evaluate(() => document.querySelectorAll('[class*=labels] span:not([hidden])').length);
  await shot('03-tallgrass-thermal', 'Same moment with the thermal view (X): every human of the team is drawn, including those in the grass.');
  await page.keyboard.press('KeyX');
  step('Tallgrass : herbes hautes, vue normale puis thermique', {...tallgrassNormal, labelsNormal: hiddenInGrass, labelsThermal: shownThermal});
  await quit();

  // 3. Saltmarsh: morning fog on the stilt village at the start, then an alligator in a channel.
  const salt = await start('saltmarsh', 7);
  assert.equal(salt.fog, true, 'graine 7 : brouillard du matin');
  step('Saltmarsh démarre', salt);
  await hook(page, isles => { isles.advance(12); const m = isles.match(); isles.place(m.humans[0].x + 8, m.humans[0].z - 9, 0.5); });
  await page.waitForTimeout(1500);
  assert.equal(await page.locator('[data-isles-reverse-fog]').count(), 1, 'voile de brouillard affiché');
  await shot('04-saltmarsh-village-fog', 'Saltmarsh, seed 7, about 12 s: the stilt village (boardwalks, roofs) in the morning fog, the team leaving it.');
  step('Saltmarsh : village sur pilotis dans le brouillard', await facts());
  await hook(page, isles => { const m = isles.match(); const beast = m.wildlife.find(b => b.health > 0); isles.place(beast.x + 5, beast.z + 4, 0); });
  await page.keyboard.press('KeyV'); await page.keyboard.press('KeyV'); await page.waitForTimeout(1800);
  await shot('05-saltmarsh-channel-alligator', 'Saltmarsh: the hunter 6 m from an alligator, in the flooded marsh (fords, mud, reeds, cypresses).');
  step('Saltmarsh : alligator dans son milieu', {...await facts(), status: await page.locator('aside[aria-label="État du chasseur"]').innerText()});
  await quit();

  // 4. Hollowpine: the hunter on the middle level above the eastern ramp while the team is in the valley; then the cabin at the lower station.
  step('Hollowpine démarre', await start('hollowpine', 4));
  await hook(page, isles => { isles.advance(50); isles.place(159, 87, 3); });
  await page.waitForTimeout(1500);
  await shot('06-hollowpine-ramp-and-cliff', 'Hollowpine, seed 4, about 50 s: the hunter at 3 m on the slope, above the eastern trail ramp and the cliff down to the valley.');
  step('Hollowpine : rampe et falaise', await facts());
  // The hunter waits at the pass until the cabin is 2 s away. The team already stands at the platform and would board at once:
  // for the capture only, it is set back to the top of the eastern ramp (about 50 m), so the cabin is seen before the match ends.
  await hook(page, isles => {
    const m = isles.match(); isles.place(m.yautja.actor.x, 20, 6);
    for (let i = 0; i < 900 && !(m.extraction.phase === 'inbound' && m.extraction.eta < 2) && !m.outcome; i++) { isles.advance(1); m.yautja.health = 320; }
    m.humans.filter(h => h.status === 'active').forEach((h, i) => { h.x = 159 - i * 2; h.z = 87; h.path = []; h.pathTarget = ''; });
    isles.advance(2.2);
    isles.place(m.extraction.x + 6, m.extraction.z + 6, 3);
  });
  const landed = await facts();
  assert.equal(landed.extraction, 'landed', JSON.stringify(landed));
  await page.waitForTimeout(2500);
  await shot('07-hollowpine-cabin-at-station', 'Hollowpine: the cable-car cabin at the lower station after the call; the team (set back about 50 m for the capture) is on its way to it.');
  step('Hollowpine : la cabine arrive à la gare basse', {...landed, extractionLine: await page.locator('[data-isles-extraction]').innerText()});
  // The team boards within seconds: the match ends on its outcome screen.
  await page.locator('[data-isles-outcome]').waitFor({timeout: 60000});
  step('Hollowpine : issue de la partie', {outcome: await page.locator('[data-isles-outcome]').getAttribute('data-isles-outcome')});
  await page.getByRole('button', {name: 'Retour aux Îles'}).click();
  await page.locator('[data-isles-hub-v1]').waitFor();

  report.errors = errors;
  assert.deepEqual(errors, []);
  step('aucune erreur de page ou de console');
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1) + '\n');
  await browser.close();
  server.close();
}
