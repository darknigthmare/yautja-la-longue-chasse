#!/usr/bin/env node
/** The Isles V1 · mode « Infestation » in Chromium (story ISLES-INFESTATION-B): the menu card, a game on Halcyon Cay,
 * the seeder dropped and laying, an egg opening, the forms born of hosts, the hive and its resin, the HUD with the tracker,
 * and the end of a game. The game is run fast through the QA hook (`__islesV1.infestation.fast`), as the other recipes do.
 * WebGL runs on SwiftShader (software): frame rates here are not a player's.
 * Usage: node scripts/qa-isles-infestation-v1.mjs [--output dir] [--chromium path] [--island halcyon-cay] */
import assert from 'node:assert/strict';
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-infestation-20261213'));
const ISLAND = option('--island', 'halcyon-cay');
await mkdir(out, {recursive: true});
const entry = `import {createRoot} from "react-dom/client";import IslesModeV1 from "./app/game/IslesModeV1";
createRoot(document.getElementById("root")).render(<IslesModeV1 onExit={() => {}} initialSeed={1213}/>);`;
const bundle = await build({stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm',
  platform: 'browser', jsx: 'automatic', outfile: 'isles.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
  define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = path.join(root, 'public');
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><style>body{margin:0;font-family:system-ui,sans-serif;background:#0b100d}</style><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) { try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* missing */ } }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-13', story: 'ISLES-INFESTATION-B', island: ISLAND, renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: []};
const launch = {args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']};
if (option('--chromium')) launch.executablePath = option('--chromium');
const browser = await chromium.launch(launch);
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 220) + (errors.length ? ' · erreurs : ' + errors.slice(-2).join(' | ').slice(0, 300) : '') + '\n');
  if (process.env.QA_STOP && report.steps.length >= Number(process.env.QA_STOP)) throw new Error('arrêt demandé'); };
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1})).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const settle = ms => page.waitForTimeout(ms);
/** Puts the hunter at a point and lets the scene draw it. */
const goTo = async (x, z, ms = 2500) => { await hook((isles, p) => isles.infestation.goto(p.x, p.z), {x, z}); await settle(ms); };

try {
  await page.goto(base + '/');
  const card = page.locator('[data-isles-infestation-card]');
  await card.waitFor({timeout: 60000});
  await page.locator('[data-isles-infestation-island]').selectOption(ISLAND);
  await page.locator('[data-isles-infestation-difficulty]').selectOption('apprenti');
  await page.locator('[data-isles-infestation-pace]').selectOption('rapide');
  await page.locator('[data-isles-infestation-hour]').fill(option('--hour', '13'));
  await card.scrollIntoViewIfNeeded();
  await shot('01-menu-infestation');
  step('carte du menu : île, difficulté, rythme, population, heure, météo, saison');

  await page.locator('[data-isles-start=infestation]').click();
  await page.waitForFunction(() => !!window.__islesV1?.infestation, null, {timeout: 120000});
  await page.locator('[data-isles-infestation-hud]').waitFor({timeout: 60000});
  await settle(3000);
  const start = await hook(isles => ({actor: isles.actor(), state: isles.infestation.state(), place: isles.placeAt(isles.actor().x, isles.actor().z)}));
  assert.equal(start.place?.islandId, ISLAND, 'le chasseur part sur l’île choisie');
  assert.ok(start.state.exits > 0, 'l’île a des sorties d’évacuation');
  await shot('02-depart-hud');
  step('partie lancée sur l’île choisie', {place: start.place, exits: start.state.exits, seeder: start.state.seeder.phase});

  // Le largage : la capsule tombe, l'engin roule et pond.
  let state = start.state;
  for (let i = 0; i < 40 && !['rolling', 'laying'].includes(state.seeder.phase); i++) { await hook(isles => isles.infestation.fast(5)); state = await hook(isles => isles.infestation.state()); }
  assert.ok(['rolling', 'laying'].includes(state.seeder.phase), 'le Semeur roule : ' + state.seeder.phase);
  for (let i = 0; i < 60 && state.eggs.length === 0; i++) { await hook(isles => isles.infestation.fast(5)); state = await hook(isles => isles.infestation.state()); }
  assert.ok(state.eggs.length > 0, 'le Semeur a pondu');
  const seeder = state.seeder;
  await goTo(seeder.x + 7, seeder.z + 7, 3500);
  await shot('03-largage-semeur-oeufs');
  step('le Semeur a atterri et pondu', {phase: seeder.phase, eggs: state.eggs.length, time: state.time});

  // Un œuf s'ouvre devant le chasseur.
  const egg = state.eggs.find(item => item.state === 'dormant') ?? state.eggs[0];
  await goTo(egg.x + 5, egg.z + 5, 300);
  await hook(isles => isles.advance(1.2));
  await settle(700);
  state = await hook(isles => isles.infestation.state());
  const opened = state.eggs.find(item => item.id === egg.id);
  await shot('04-oeuf-ouvert');
  step('œuf ouvert près du chasseur', {egg: egg.id, state: opened?.state ?? 'éclos', parasites: state.parasites.length});
  await settle(1500);
  await shot('04b-parasite-agrippe');
  await hook(isles => isles.infestation.clearNear(25));

  // Le temps passe : gestation, naissances, ruche. Le chasseur reste loin (les êtres comptés deviennent des hôtes).
  await goTo(start.actor.x, start.actor.z, 500);
  let minutes = 0;
  for (; minutes < 90; minutes += 2) {
    await hook(isles => isles.infestation.fast(120, 1, true));
    state = await hook(isles => isles.infestation.state());
    if (state.outcome || state.hives.some(hive => hive.alive) && minutes >= 20) break;
  }
  const hive = state.hives.find(item => item.alive);
  step('simulation longue', {minutes, hives: state.hives.length, creatures: state.creatures.length, outcome: state.outcome, hud: (await hook(isles => isles.infestation.hud())).count});
  assert.ok(hive, 'une ruche s’est formée');
  // Le chasseur se pose sur une cellule de résine au sol, près de la ruche.
  const cells = await hook((isles, p) => { isles.infestation.goto(p.x, p.z); return isles.infestation.view().resin; }, {x: hive.x, z: hive.z});
  // Halcyon Cay est bâtie : on garde la cellule proche de la ruche dont le point d’atterrissage est le plus bas (la rue, pas un toit).
  const near = cells.sort((a, b) => Math.hypot(a.x - hive.x, a.z - hive.z) - Math.hypot(b.x - hive.x, b.z - hive.z)).slice(0, 24);
  const heights = await hook((isles, p) => p.cells.map(item => isles.infestation.goto(item.x, item.z).y), {cells: near});
  const cell = near.length ? near[heights.indexOf(Math.min(...heights))] : hive;
  await goTo(cell.x, cell.z, 600);
  await hook(isles => isles.infestation.fast(4, 0.5, true));
  await settle(3500);
  state = await hook(isles => isles.infestation.state());
  const view = await hook(isles => isles.infestation.view());
  await shot('05-ruche-resine');
  step('ruche et résine', {hive: hive.id, resin: view.resin.length, bodies: view.bodies.length, dna: view.bodies.filter(body => body.dna).length});
  assert.ok(view.resin.length > 0, 'de la résine autour de la ruche');

  const form = state.creatures.find(item => item.form && item.stage === 'adulte') ?? state.creatures.find(item => item.stage === 'adulte');
  if (form) { await goTo(form.x + 4, form.z + 4, 300); await settle(2500); }
  await shot('06-forme-adn');
  step('forme ADN près du chasseur', {creature: form ?? null});

  // Le pisteur du masque et le HUD.
  await page.keyboard.press('Comma');
  await settle(3000);
  const hud = await hook(isles => isles.infestation.hud());
  await shot('07-hud-pisteur');
  step('HUD et pisteur', {tracker: hud.tracker, count: hud.count, seeder: hud.seeder.label, audio: await hook(isles => isles.infestation.audio())});

  // Fin de partie : tout ce qui vit de l'infestation est purgé et le Semeur repart.
  let left = 1;
  for (let i = 0; i < 12 && left > 0; i++) { left = await hook(isles => isles.infestation.purge()); await hook(isles => isles.infestation.fast(2, 0.5)); }
  await hook(isles => isles.advance(0.5));
  await page.locator('[data-isles-infestation-outcome]').waitFor({timeout: 30000}).catch(() => {});
  await settle(1500);
  const end = await hook(isles => isles.infestation.state());
  await shot('08-fin-de-partie');
  step('fin de partie', {outcome: end.outcome, left});
  report.errors = errors;
  if (errors.length) step('erreurs de la page', {errors: errors.slice(0, 5)});
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
}
