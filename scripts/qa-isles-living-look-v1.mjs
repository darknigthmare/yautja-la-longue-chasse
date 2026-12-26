#!/usr/bin/env node
/** The Isles · looks of the people and the animals (islesLivingLookV1) in the real Three scene, in Chromium.
 * A fixed line-up on the test island: no simulation. Captures go to production/qa/evidence/isles-diversite-20261212/.
 * WebGL runs on SwiftShader (software). Usage: node scripts/qa-isles-living-look-v1.mjs [--output dir] [--chromium path] */
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url)), argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-diversite-20261212'));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ['tests/browser/isles-living-look-v1.fixture.tsx'], bundle: true, write: false, format: 'esm',
  platform: 'browser', jsx: 'automatic', outfile: 'look.js', logLevel: 'silent', external: ['/game/*'], define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}});
const js = bundle.outputFiles[0].contents, publicRoot = path.join(root, 'public');
const missing = [];
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>The Isles · looks</title><body><script type="module" src="/look.js"></script>'); return; }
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
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  await page.waitForFunction(() => window.__islesLook?.entities() > 0, null, {timeout: 60000});
  // Models load from public/game/isles/models; a sparse checkout without them keeps the simple volumes, and says so.
  await page.waitForFunction(() => window.__islesLook.stats().modelsReady >= 20, null, {timeout: 45000}).catch(() => {});
  report.stats = await page.evaluate(() => window.__islesLook.stats());
  const rows = await page.evaluate(() => window.__islesLook.rows);
  const yautjaOnly = argv.includes('--yautja');
  // Sœur-de-Pierre et les trois dissidents : au repos, en marche, lames levées, à terre ; de face, de près, de dos.
  if (yautjaOnly) for (const [name, state, at] of [['repos', 'rest', [46, 42.6, Math.PI, 50, -0.02]], ['visages', 'rest', [44.4, 40.2, Math.PI, 40, 0.09]], ['visages-2', 'rest', [47.8, 40.2, Math.PI, 40, 0.09]], ['marche', 'walk', [46, 42.6, Math.PI, 50, -0.02]], ['lames', 'strike', [46, 42.6, Math.PI, 50, -0.02]], ['dos', 'rest', [46, 33.4, 0, 50, -0.02]], ['terre', 'down', [46, 42.6, Math.PI, 50, -0.15]], ['loin', 'rest', [46, 58, Math.PI, 30, -0.02]]]) {
    await page.evaluate(([state, at]) => { window.__islesLook.hunters(state); window.__islesLook.stand(...at); }, [state, at]); await page.waitForTimeout(5000);
    await writeFile(path.join(out, 'yautja-' + name + '.png'), await page.screenshot()); report.captures.push('yautja-' + name + '.png');
  }
  if (!yautjaOnly) for (const [name, row] of Object.entries(rows)) {
    const length = (row.ids.length - 1) * row.step, parts = Math.max(1, Math.ceil(length / 16));
    for (let part = 0; part < parts; part++) {
      const x = row.from + (parts === 1 ? length / 2 : 8 + part * (length - 16) / (parts - 1));
      await page.evaluate(([cx, cz]) => window.__islesLook.look(cx, cz, 4.2), [x, row.z]);
      await page.waitForTimeout(900);
      const file = name + (parts > 1 ? '-' + (part + 1) : '') + '.png';
      await writeFile(path.join(out, file), await page.screenshot()); report.captures.push(file);
    }
  }
  // À hauteur d'homme : les personnes vues de près, puis à l'autre bout de la rangée.
  if (!yautjaOnly) for (const [name, at] of Object.entries({oeil: [28.5, 43, Math.PI, 60], 'oeil-gardes': [48.5, 42.6, Math.PI, 60], 'oeil-visage': [27, 40.7, Math.PI, 45], 'oeil-loin': [37, 52, Math.PI, 60]})) {
    await page.evaluate(at => window.__islesLook.stand(...at), at); await page.waitForTimeout(1500);
    await writeFile(path.join(out, name + '.png'), await page.screenshot()); report.captures.push(name + '.png');
  }
  // Les corps sculptés, par gabarit, à hauteur d'homme : posés, en marche, en vol.
  const data = JSON.parse(await readFile(path.join(root, 'app/game/data/animalBodiesV1.json'), 'utf8')).species, groups = [
    ['geants', 7, 'walk', ['girafe', 'elephant', 'hippopotame', 'rhinoceros']], ['sabots', 2.7, 'walk', ['cheval', 'zebre', 'vache', 'bison', 'elan', 'renne']], ['sabots-2', 2.2, 'rest', ['gnou', 'boeuf-musque', 'mouflon', 'cerf-de-virginie', 'gazelle', 'phacochere']],
    ['griffes', 1.7, 'walk', ['leopard', 'lynx', 'lycaon', 'hyene', 'ours-noir', 'renard']], ['petits', 0.7, 'walk', ['lapin', 'raton-laveur', 'castor', 'herisson', 'ecureuil', 'chat']], ['sol', 1.1, 'rest', ['aigle', 'corbeau', 'mouette', 'faisan', 'poule', 'ibis']],
    ['vol', 2.2, 'fly', ['aigle', 'corbeau', 'mouette', 'perroquet', 'chauve-souris', 'harfang']], ['reptiles', 1.6, 'walk', ['iguane', 'tortue', 'serpent-a-sonnette', 'vipere', 'salamandre']], ['mer', 4.6, 'walk', ['requin-marteau', 'thon', 'dauphin', 'phoque', 'morse', 'raie']]];
  if (argv.includes('--faune')) for (const [name, span, state, ids] of groups) {
    assert.ok(ids.every(id => data[id]), name); const width = span * ids.length;
    await page.evaluate(([ids, span, state]) => window.__islesLook.beasts(ids, span, state), [ids, span, state]);
    await page.evaluate(([z, pitch]) => window.__islesLook.stand(46, z, Math.PI, 50, pitch), [38 + width * 0.66, -Math.max(0, Math.atan(1.3 / (width * 0.66)) - 0.12)]); await page.waitForTimeout(4500);
    await writeFile(path.join(out, 'faune-' + name + '.png'), await page.screenshot()); report.captures.push('faune-' + name + '.png');
  }
  assert.deepEqual(report.errors, []);
  report.status = 'CAPTURED_VISUAL_REVIEW_SEPARATE';
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); server.close();
}
console.log(JSON.stringify({status: report.status, captures: report.captures, modelsReady: report.stats?.modelsReady, missing: missing.length}));
