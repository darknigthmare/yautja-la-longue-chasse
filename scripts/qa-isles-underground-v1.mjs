#!/usr/bin/env node
/** The Isles V1 · recette of 6 December 2026, second part: Hale's parked helicopter by the heat source of the glacier 13.3
 * (islesBossesV1 heat.sources[].model), then the places below (one entrance per kind: lava tunnels, caves, the Calder
 * metro…): G at the doorway, the place inside, and back out. Interaction at DPR 1, captures at 2 (CDP override), in
 * production/qa/evidence/isles-sous-terre-v1-20261206; report.json written as it goes. Nothing leaves the machine. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-sous-terre-v1-20261206'));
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
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) { try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* 404 */ } }
  response.writeHead(404); response.end();
});
server.listen(Number(option('--port', '3315')), '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-06', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: []};
const save = () => writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const errors = [], started = Date.now(), capMs = Number(option('--cap', '270000'));
const step = async (name, data = {}) => { report.steps.push({step: name, s: Math.round((Date.now() - started) / 1000), ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 400) + '\n'); await save(); };
const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
const page = await context.newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
const cdp = await context.newCDPSession(page);
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async name => {
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 2, mobile: false});
  await page.waitForTimeout(1500);
  const buffer = await page.screenshot();
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); await save();
};
const hud = () => page.evaluate(() => ({place: document.querySelector('[data-isles-place]')?.textContent ?? null}));
async function open() {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 90000});
  await page.locator('[data-isles-place]').waitFor({timeout: 90000});
}
async function goTo(x, z) { await hook((isles, p) => isles.travel(p.x, p.z), {x, z}); await page.waitForTimeout(2500); await hook(isles => { isles.calm(); isles.advance(0.3); }); }
try {
  await open();
  const only = option('--only', 'all');
  if (only === 'all' || only === 'heli') {
    // Hale's helicopter: the heat source of 13.3 at offset [60, 40]; the hunter 14 m south-west of it.
    const zone = await hook(isles => isles.archipelago().sites.find(site => site.id === '13.3'));
    await hook(isles => { isles.setHour(12); isles.forceWeather('clear'); });
    const src = {x: zone.x + 60, z: zone.z + 40};
    await goTo(src.x - 10, src.z - 10);
    await hook((isles, p) => { isles.place(p.x - 10, p.z - 10, isles.actor().y); isles.advance(1); isles.calm(); }, src);
    await step('hélicoptère de Hale : près de la source de chaleur 13.3', {zone: {x: zone.x, z: zone.z}, source: src, actor: await hook(isles => { const a = isles.actor(); return {x: a.x, y: a.y, z: a.z}; }),
      heat: await hook(isles => isles.heat()), hud: await hud(), stats: await hook(isles => isles.stats())});
    await shot('01-helicoptere-hale-glacier-13-3');
    await hook(isles => isles.forceWeather(null));
  }
  if (only === 'all' || only === 'below') {
    const entrances = await hook(isles => isles.entrances());
    const kinds = [...new Set(entrances.map(e => e.kind))];
    await step('entrées', {count: entrances.length, kinds, list: entrances.map(e => e.kind + ':' + e.place + ':' + e.label)});
    const wanted = kinds.map(kind => entrances.find(e => e.kind === kind && /Calder|lave|lava/i.test(e.label + e.place)) ?? entrances.find(e => e.kind === kind));
    let n = 2;
    for (const entrance of wanted) {
      if (Date.now() - started > capMs) { await step('arrêt : temps écoulé', {left: entrance.place}); break; }
      const tag = String(n++).padStart(2, '0') + '-' + entrance.kind + '-' + entrance.place.replace(/[^a-z0-9-]/gi, '-');
      await goTo(entrance.x + 3, entrance.z + 3);
      await hook((isles, e) => { isles.place(e.x, e.z, isles.actor().y); isles.advance(0.3); }, entrance);
      await shot(tag + '-a-entree');
      const went = await hook(isles => isles.doorway());
      await hook(isles => { isles.advance(1); isles.calm(); });
      const inside = await hook(isles => ({inside: isles.inside(), actor: (({x, y, z}) => ({x, y, z}))(isles.actor())}));
      await step('entrée ' + entrance.label, {went, ...inside, hud: await hud()});
      await page.waitForTimeout(1500);
      await shot(tag + '-b-dedans');
      // Back out: G at the spawn (the inner doorway); otherwise reload.
      const back = await hook((isles, a) => { isles.place(a.x, a.z, a.y); isles.advance(0.2); const ok = isles.doorway(); isles.advance(0.3); return {ok, inside: isles.inside()}; }, inside.actor);
      await step('sortie', back);
      if (back.inside) { await open(); await step('rechargé pour sortir'); }
    }
  }
} catch (error) { errors.push(String(error?.stack ?? error)); } finally {
  report.errors = errors; report.seconds = Math.round((Date.now() - started) / 1000);
  await save(); await browser.close(); server.close();
  process.stdout.write('errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n') + '\n');
}
