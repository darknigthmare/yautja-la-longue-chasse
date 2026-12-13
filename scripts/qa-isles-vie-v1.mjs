#!/usr/bin/env node
/** The Isles V1 · recette du monde vivant (story ISLES-VIE-B) dans Chromium : faune de l'écosystème (espèces nouvelles,
 * familles, prédateurs en chasse), et captures par zone. `--zones faune,ville,...` choisit les zones (toutes par défaut).
 * WebGL tourne sur SwiftShader (logiciel) : les images par seconde mesurées ici ne sont pas celles d'un joueur.
 * Usage : node scripts/qa-isles-vie-v1.mjs [--output dir] [--zones a,b] [--chromium path] */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-vie-20261213'));
const zones = option('--zones', '').split(',').filter(Boolean);
const wants = zone => !zones.length || zones.includes(zone);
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
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* absent */ }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, story: 'ISLES-VIE-B', renderer: 'Chromium headless, WebGL2 via SwiftShader (logiciel)', steps: [], captures: [], metrics: {}};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + (Object.keys(data).length ? ' ' + JSON.stringify(data) : '') + '\n'); };
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1})).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error) + ' @ ' + String(error.stack ?? '').split('\n').slice(1, 6).join(' | ')));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
let size = null;
/** Travels to a site and waits for the streamed world around it. */
const travel = async (x, z, wait = 4000) => { await hook((isles, at) => isles.travel(at.x, at.z), {x, z}); await page.waitForTimeout(wait); };
const site = id => { const found = size.sites.find(item => item.id === id); assert.ok(found, 'site ' + id); return found; };
/** Sites of an island by its name ("Frost Isle"). */
/** A capture of the world alone: the interface is hidden for the shot. */
const cleanShot = async name => { const veil = await page.addStyleTag({content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'}); await shot(name); await veil.evaluate(node => node.remove()); };
/** Sets the hunter down beside an animal (by id), calm, and returns where the animal is. */
const besideAnimal = (id, dx = -4, dz = 5) => hook((isles, arg) => { const a = isles.fauna().find(item => item.id === arg.id);
  if (a) { isles.place(a.x + arg.dx, a.z + arg.dz); isles.calm(); } return a ?? null; }, {id, dx, dz});
const BIG = ['elephant', 'girafe', 'hippopotame', 'autruche', 'babouin', 'antilocapre', 'cheval', 'cerf-de-virginie', 'capybara', 'castor', 'loutre', 'lamantin', 'cochon', 'pecari', 'orque', 'baleine-a-bosse', 'otarie'];
const sitesOf = name => size.sites.filter(item => item.island === name);

/** Faune : les espèces de l'écosystème, leurs familles et un prédateur en chasse. */
async function fauna() {
  const islands = option('--islands', '') ? option('--islands', '').split(',') : ['Tallgrass', 'Verdant', 'Redmesa', 'Hollowpine', 'Saltmarsh', 'Frost Isle', 'The Shallows', 'Highland', 'Halcyon Cay'];
  const seen = new Map(), roles = {adulte: 0, 'mère': 0, jeune: 0};
  let hunting = null, shown = 0;
  const captured = new Set();
  for (const island of islands) {
    for (const spot of sitesOf(island).slice(0, 3)) {
      await travel(spot.x, spot.z, 3000);
      await hook(isles => isles.setHour(10));
      await hook(isles => isles.advance(20));
      await page.waitForTimeout(800);
      const vie = await hook(isles => isles.vie());
      for (const animal of vie.animals) { if (!animal.dead) { roles[animal.role]++; if (animal.form && !seen.has(animal.species)) seen.set(animal.species, {island, ...animal}); } }
      const chaser = vie.animals.find(animal => animal.prey && !animal.dead);
      if (chaser && !hunting) {
        // Seen from afar, so that the hunter does not break the chase: the predator and its prey in one frame.
        hunting = {island, ...chaser};
        await besideAnimal(chaser.id, -10, 10);
        await page.waitForTimeout(300);
        await cleanShot('faune-chasse-' + island.toLowerCase().replace(/\W+/g, '-') + '-' + chaser.species);
        step('un prédateur en chasse', {species: chaser.species, prey: chaser.prey, island});
      }
      const fresh = vie.animals.filter(animal => animal.form && !animal.dead).sort((p, q) => (BIG.indexOf(p.species) + 1 || 99) - (BIG.indexOf(q.species) + 1 || 99))[0];
      if (fresh && shown < 4 && !captured.has(fresh.species)) {
        captured.add(fresh.species);
        await besideAnimal(fresh.id);
        await page.waitForTimeout(500);
        await cleanShot('faune-' + String(++shown).padStart(2, '0') + '-' + island.toLowerCase().replace(/\W+/g, '-') + '-' + fresh.species);
      }
    }
  }
  report.metrics.fauna = {newSpeciesSeen: [...seen.keys()], roles};
  step('espèces nouvelles rencontrées', {count: seen.size, roles});
  assert.ok(seen.size >= 8, 'au moins huit espèces nouvelles à l’écran : ' + seen.size);
  if (!hunting) step('aucun prédateur en chasse rencontré pendant la tournée');
  const vie = await hook(isles => isles.vie());
  report.metrics.tracks = {count: vie.tracks, days: vie.days};
  step('pistes laissées par les animaux', {tracks: vie.tracks});
}

try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 60000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.waitForTimeout(2500);
  size = await hook(isles => isles.archipelago());
  step('archipel ouvert', {sites: size.sites.length});
  if (wants('faune')) await fauna();
  report.errors = errors;
  assert.deepEqual(errors, [], 'aucune erreur de page');
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
