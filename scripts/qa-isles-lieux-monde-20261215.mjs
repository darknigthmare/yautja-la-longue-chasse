#!/usr/bin/env node
/** The Isles V1 · recette ISLES-LIEUX-MONDE (15 December 2026): the central square of Maple Hollow (2.4), a rural road
 * with its shoulders, and the edges of three zones (town to forest, village to forest, sawmill fence), plus the dunes of
 * Hollowpine, in Chromium (software WebGL, SwiftShader), isometric view at the widest zoom. The targets are found in Node
 * on the same generated world as the game (Bible, Nihon, life, furniture, perches, places and world laid over it); the
 * captures are JPEG in production/qa/evidence/isles-lieux-monde-20261215. Nothing leaves the machine. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-lieux-monde-20261215'));
await mkdir(out, {recursive: true});

// --- Targets on the generated world (Node) ---
const gen = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesLieuxMondeV1";
export * from "./app/game/isles/islesVerticaliteV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesBibleWorldLifeV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {ISLES_FEATURE_RADIUS_V1} from "./app/game/isles/islesArchipelagoFeaturesV1";`, resolveDir: root, loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const G = await import('data:text/javascript;base64,' + Buffer.from(gen.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile(path.join(root, 'app/game/data', name + '.json'), 'utf8'));
const nihon = await json('islesBibleWorldNihonV1'), monde = await json('islesLieuxMondeV1'), nature = await json('islesTerrainNatureV1');
const source = G.islesBibleSourceWithNihonV1(await json('islesArchipelagoV1'), nihon);
const living = G.islesLieuxMondeLivingV1(G.islesVerticaliteLivingV1(G.islesLieuxLivingV1(G.islesBibleLivingWithLifeV1(G.islesBibleLivingWithNihonV1(await json('islesLivingWorldV1'), nihon),
  await json('islesBibleWorldLifeV1')), await json('islesLieuxMobilierV1')), await json('islesVerticaliteV1')), monde);
const world = G.createArchipelagoWorldV1(source, 900, {...living, floraBelts: nature.flora, farmland: nature.farmland}, G.islesUndergroundPlacesV1(),
  G.islesBibleGeneratorV1(G.islesBibleWorldWithNihonV1(await json('islesBibleWorldV1'), nihon), source.seed, source.tileMeters));
const T = source.tileMeters, perKm = source.scale * 1000 / T;
const anchorOf = id => { const zone = [...source.islands.flatMap(i => i.zones), ...source.chain.zones, ...source.islets.flatMap(i => i.zones ?? [])].find(item => item.id === id); return [zone.at[0] * perKm, zone.at[1] * perKm]; };
const metres = ([x, z]) => ({x: (x + 0.5) * T, z: (z + 0.5) * T});
const targets = [];
{ // The square of Maple Hollow: its middle.
  const [ax, az] = anchorOf('2.4'), sq = monde.places.zones['2.4'], side = (sq.cellules ?? monde.places.cellules) * 18 - 2;
  targets.push({name: '01-place-centrale-maple-hollow', what: 'place centrale de Maple Hollow (2.4), 68 m de côté', ...metres([Math.ceil(ax + sq.cellule[0] * 18 + 2 + side / 2 - 0.5), Math.ceil(az + sq.cellule[1] * 18 + 2 + side / 2 - 0.5)])});
}
{ // A rural road: the middle of the longest road whose middle stands in the wild, on open ground, with a shoulder.
  let best = null;
  for (const road of world.roads()) {
    if (road.type !== 'road' || road.points.length < 40) continue;
    const [x, z] = road.points[road.points.length >> 1], t = world.tileAt(Math.floor(x), Math.floor(z));
    if (t.kind !== 'road' || t.mark !== 4) continue;
    const len = road.points.length;
    if (!best || len > best.len) best = {len, x, z, from: road.from, to: road.to};
  }
  targets.push({name: '02-route-rurale-accotements', what: 'route rurale ' + best.from + ' → ' + best.to + ' (7 m, accotements de 2 m)', ...metres([Math.floor(best.x) + 6, Math.floor(best.z)])});
}
{ // Edges: Maple Hollow to forest (hedge, verge, tree line), the houses of Maple Hollow (2.3) and the sawmill (2.1).
  const edge = (id, r, angle) => { const [ax, az] = anchorOf(id); return metres([Math.round(ax + Math.cos(angle) * (r + 2)), Math.round(az + Math.sin(angle) * (r + 2))]); };
  targets.push({name: '03-lisiere-bourg-foret', what: 'lisière bourg → forêt de Maple Hollow : haie, accotement en herbe, rideau d’arbres', ...edge('2.4', 190, 0.3)});
  targets.push({name: '04-lisiere-village-foret', what: 'lisière pavillons → forêt (2.3) : clôtures de fond de jardin puis arbres', ...edge('2.3', 120, Math.PI * 0.75)});
  targets.push({name: '05-lisiere-scierie-grillage', what: 'scierie (2.1) : aire gravillonnée et grillage d’enceinte', ...edge('2.1', G.ISLES_FEATURE_RADIUS_V1.sawmill, Math.PI * 1.5)});
}
for (const t of targets) process.stdout.write('cible ' + t.name + ' ' + Math.round(t.x) + ',' + Math.round(t.z) + ' · ' + t.what + '\n');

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
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) { try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* 404 */ } }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-15', story: 'ISLES-LIEUX-MONDE', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', targets, steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const errors = [], started = Date.now();
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1})).newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
const hook = (body, arg) => page.evaluate(([src, value]) => new Function('isles', 'arg', 'return (' + src + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const camera = () => page.locator('[data-isles-camera]').textContent();
try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 120000});
  await page.locator('[data-isles-place]').waitFor({timeout: 120000});
  // The widest zoom (« repérage ») shows the edge and its rings around the hunter.
  for (let i = 0; i < 3 && !/repérage/.test(await camera()); i++) { await page.keyboard.press('KeyV'); await page.waitForTimeout(300); }
  report.steps.push({step: 'caméra', camera: await camera()});
  for (const target of targets) {
    await hook((isles, p) => { isles.setHour(13); isles.forceWeather('clear'); isles.travel(p.x, p.z); }, target);
    await page.waitForTimeout(3500);
    await hook((isles, p) => { isles.calm(); isles.place(p.x, p.z, isles.actor().y); isles.advance(0.4); }, target);
    await page.waitForTimeout(2500);
    const at = await hook(isles => ({x: Math.round(isles.actor().x), z: Math.round(isles.actor().z), place: isles.placeAt?.(isles.actor().x, isles.actor().z)?.zone ?? null}));
    const buffer = await page.screenshot({type: 'jpeg', quality: 78});
    await writeFile(path.join(out, target.name + '.jpg'), buffer);
    report.captures.push({file: target.name + '.jpg', what: target.what, actor: at, place: await page.locator('[data-isles-place]').textContent(), sha256: createHash('sha256').update(buffer).digest('hex')});
    process.stdout.write('  capture ' + target.name + ' ' + JSON.stringify(at) + '\n');
  }
} catch (error) { errors.push(String(error?.stack ?? error)); } finally {
  report.errors = errors; report.seconds = Math.round((Date.now() - started) / 1000);
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await browser.close(); server.close();
  process.stdout.write('errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n') + '\n');
}
