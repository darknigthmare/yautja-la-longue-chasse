#!/usr/bin/env node
/** Recette navigateur des quatre modes des notes en solo (ISLES-INFESTATION-B, tranche 3) : la carte du menu, une partie
 * de chaque mode lancée depuis le menu sur une île réelle, jouée au clavier puis accélérée jusqu'à sa fin.
 * Usage: node scripts/qa-isles-note-modes-v1.mjs [--output dir] [--chromium path] [--island halcyon-cay] */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-infestation-20261213/modes-des-notes'));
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
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesNoteModeV1, value), [body.toString(), arg]);
const settle = ms => page.waitForTimeout(ms);
const MODES = ['infection-control', 'xeno-invasion', 'battle-royale', 'reserve-hunt'];
try {
  for (const [index, mode] of MODES.entries()) {
    await page.goto(base + '/');
    const card = page.locator('[data-isles-note-modes]');
    await card.waitFor({timeout: 60000});
    await page.locator('[data-isles-note-mode=mode]').selectOption(mode);
    await page.locator('[data-isles-note-mode=island]').selectOption(ISLAND);
    await page.locator('[data-isles-note-mode=difficulty]').selectOption('initie');
    if (index === 0) { await card.scrollIntoViewIfNeeded(); await shot('01-menu-modes-des-notes'); step('carte du menu des modes des notes'); }
    await page.locator('[data-isles-start=note-mode]').click();
    await page.locator('[data-isles-note-hud]').waitFor({timeout: 120000});
    // Au clavier : la Bataille royale saute du vaisseau, puis on marche et on frappe.
    if (mode === 'battle-royale') { await page.keyboard.down('KeyE'); await settle(400); await page.keyboard.up('KeyE'); }
    await page.keyboard.down('KeyD'); await settle(1500); await page.keyboard.up('KeyD');
    await hook((q, m) => q.fast(m === 'reserve-hunt' ? 70 : 45, {dx: 0, dz: 0, blade: true, plasma: true, act: true}), mode);
    await settle(800);
    const hud = await hook(q => q.hud());
    await shot(String(index + 2).padStart(2, '0') + '-' + mode);
    step('partie solo : ' + mode, {title: hud.title, objective: hud.objective, lines: hud.lines, hunter: hud.hunter});
    assert.ok(hud.title.length > 0 && hud.objective.length > 0);
    for (let i = 0; i < 40; i++) { if (await hook(q => !!q.state().outcome)) break; await hook(q => q.fast(60, {dx: 0, dz: 0, blade: true, plasma: true, act: true})); }
    await page.locator('[data-isles-note-outcome]').waitFor({timeout: 10000});
    const end = await hook(q => q.hud());
    if (index === MODES.length - 1) { await settle(500); await shot('06-fin-de-partie'); }
    step('fin : ' + mode, {outcome: end.outcome});
  }
  // L'événement rare de la chasse libre, forcé par le crochet de recette : un foyer (capsule, Semeur, quelques œufs) sur l'archipel.
  const scene = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
  await page.goto(base + '/');
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => !!window.__islesV1?.forceInfestationEvent, null, {timeout: 120000});
  await settle(2000);
  await scene(isles => isles.forceInfestationEvent());
  let event = null;
  for (let i = 0; i < 40 && !(event?.capped && event.eggsOnIsland > 0); i++) { await scene(isles => isles.advance(3)); event = await scene(isles => isles.infestationEvent()); }
  await settle(1500);
  await shot('07-evenement-chasse-libre');
  const lives = await page.locator('[data-isles-infestation-lives]').getAttribute('data-isles-infestation-lives');
  step('événement de chasse libre forcé', {event, lives});
  assert.equal(lives, 'aucune', 'le HUD de l’événement ne compte pas de vies');
  assert.ok(event && event.eggsOnIsland > 0 && event.eggsOnIsland <= event.eggs, 'un foyer de quelques œufs');
  report.errors = errors;
  if (errors.length) step('erreurs de la page', {errors: errors.slice(0, 5)});
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
}
