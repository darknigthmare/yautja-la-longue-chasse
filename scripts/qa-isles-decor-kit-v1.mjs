#!/usr/bin/env node
/** The Isles · the props modelled in Blender (islesDecorKitV1) in the real Three scene, in Chromium: a street, a camp, a yard, a
 * room, the tall structures. `--flotte`: trains, aircraft, ships, lorries, lights and signs. `--volumes`: the same views with the simple volumes, for comparison. WebGL runs on SwiftShader.
 * Usage: node scripts/qa-isles-decor-kit-v1.mjs --output dir [--flotte] [--volumes] [--only name,name] [--chromium path] */
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url)), argv = process.argv.slice(2), fleet = argv.includes('--flotte');
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/modeles-blender-20261226'));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ['tests/browser/isles-decor-kit-v1.fixture.tsx'], bundle: true, write: false, format: 'esm',
  platform: 'browser', jsx: 'automatic', outfile: 'look.js', logLevel: 'silent', external: ['/game/*'], define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}});
const js = bundle.outputFiles[0].contents, publicRoot = path.join(root, 'public');
const missing = [];
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>The Isles · décor</title><body><script type="module" src="/look.js"></script>'); return; }
  if (url.pathname === '/look.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { missing.push(url.pathname); }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const report = {schema: 1, renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', captures: [], errors: [], missing};
try {
  const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage();
  page.on('pageerror', error => report.errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error' && /shader|program/i.test(message.text())) report.errors.push(message.text().slice(0, 900)); });
  await page.goto('http://127.0.0.1:' + server.address().port + '/' + '?' + (argv.includes('--volumes') ? 'volumes&' : '') + (fleet ? 'flotte' : ''));
  await page.waitForFunction(() => window.__islesDecor?.stats().zones > 0, null, {timeout: 60000});
  const only = option('--only', ''), views = fleet ? {
    porte: {stand: [{x: 60, z: 90, yaw: 2.6, y: 3, fov: 80, pitch: 0.12}]}, navires: {stand: [{x: 110, z: 96, yaw: Math.PI, y: 6, fov: 80}]}, bateaux: {stand: [{x: 40, z: 90, yaw: 2.9, y: 1, fov: 75}]}, 'bateaux-2': {stand: [{x: 160, z: 92, yaw: 3.0, y: 2, fov: 75}]},
    trains: {stand: [{x: 235, z: 98, yaw: -1.35, y: 4, fov: 70}]}, metro: {stand: [{x: 214, z: 93, yaw: -0.9, fov: 70}]}, fret: {stand: [{x: 120, z: 124, yaw: 2.3, y: 1, fov: 80}]}, route: {stand: [{x: 60, z: 132, yaw: 2.85, fov: 80}]}, signaux: {stand: [{x: 90, z: 132, yaw: Math.PI, fov: 75, pitch: 0.15}]},
    helicopteres: {stand: [{x: 62, z: 164, yaw: Math.PI, fov: 75}]}, avions: {stand: [{x: 150, z: 186, yaw: 2.75, fov: 80, pitch: 0.1}]}, vol: {stand: [{x: 200, z: 214, yaw: 2.9, fov: 70, pitch: 0.7}]}, 'dessus-flotte': {look: [70, 130, 34]}, 'dessus-mer': {look: [110, 40, 46]}
  } : {
    rue: {stand: [{x: 27, z: 43, yaw: 2.05}]}, voitures: {stand: [{x: 22, z: 39.4, yaw: 2.6, fov: 60}]}, trottoir: {stand: [{x: 40, z: 45, yaw: 2.4}]}, marche: {stand: [{x: 86, z: 44, yaw: -0.6, fov: 60}]}, circulation: {stand: [{x: 58, z: 46, yaw: 2.5, fov: 60}]}, parc: {stand: [{x: 30, z: 31, yaw: 2.7}]},
    camp: {stand: [{x: 20, z: 83, yaw: 2.9}]}, campagne: {stand: [{x: 30, z: 91, yaw: 2.9}]}, chantier: {stand: [{x: 26, z: 120, yaw: 2.6}]}, piece: {stand: [{x: 24, z: 138, yaw: 2.7}]}, salle: {stand: [{x: 26, z: 146, yaw: 2.8}]},
    'chateau-eau': {stand: [{x: 26, z: 214, yaw: 2.7, pitch: 0.4}]}, structures: {stand: [{x: 80, z: 226, yaw: 2.9, pitch: 0.2, fov: 80}]}, grue: {stand: [{x: 180, z: 226, yaw: 2.8, pitch: 0.35, fov: 80}]}, ville: {stand: [{x: 60, z: 236, yaw: Math.PI, fov: 75, pitch: 0.12}]}, facades: {stand: [{x: 26, z: 233, yaw: Math.PI, fov: 60, pitch: 0.12}]}, pres: {stand: [{x: 48, z: 230, yaw: 2.6, fov: 60, pitch: 0.05}]}, tours: {stand: [{x: 112, z: 246, yaw: Math.PI, fov: 80, pitch: 0.35}]}, 'dessus-ville': {look: [50, 228, 16]}, dessus: {look: [40, 40, 11]}, 'dessus-camp': {look: [30, 82, 10]}};
  for (const [name, view] of Object.entries(views)) {
    if (only && !only.split(',').includes(name)) continue;
    await page.evaluate(view => { for (const [call, args] of Object.entries(view)) window.__islesDecor[call](...args); }, view);
    // The sheets of the zones around are asked for by the first frame, then replace the volumes.
    await page.waitForTimeout(argv.includes('--volumes') ? 2500 : 6000);
    await writeFile(path.join(out, name + '.png'), await page.screenshot()); report.captures.push(name + '.png'); report.stats = await page.evaluate(() => window.__islesDecor.stats());
  }
  assert.deepEqual(report.errors, []);
  report.status = 'CAPTURED_VISUAL_REVIEW_SEPARATE';
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); server.close();
}
console.log(JSON.stringify({status: report.status, captures: report.captures, triangles: report.stats?.triangles, missing: missing.length}));
