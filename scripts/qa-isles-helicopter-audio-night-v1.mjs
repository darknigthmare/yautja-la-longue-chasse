#!/usr/bin/env node
/** The Isles V1 · military helicopters, the mode's sounds, night, traffic and distant level of detail in Chromium
 * (software WebGL, SwiftShader; decisions of 6 December 2026). Interaction at deviceScaleFactor 1, captures at 2 (CDP
 * override around each capture); at most 6 captures in production/qa/evidence/isles-helicopter-audio-night-v1-20261206.
 * Audio cannot be heard here: an init script counts the AudioContexts and the WebAudio nodes the page creates, before
 * and after the first key press, and the mode reports what it asked of the audio (window.__islesV1.audio()).
 * Nothing leaves the machine: any outside request is refused; no Supabase. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-helicopter-audio-night-v1-20261206'));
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
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-06', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 600) + '\n'); };
const audioReport = {note: 'WebAudio cannot be heard headless: AudioContexts and nodes counted by an init script; what the mode asked of the audio from window.__islesV1.audio() (loop keys carry their stepped gain).', samples: []};
const errors = [];
const started = Date.now();

const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
// Counts every AudioContext and every node created on one (the WebAudio graph cannot be heard headless).
await context.addInitScript(() => {
  const audit = window.__audioAudit = {contexts: 0, nodes: {}, states: []};
  const Base = window.AudioContext;
  if (!Base) return;
  for (const name of Object.getOwnPropertyNames(BaseAudioContext.prototype)) {
    if (!/^create/.test(name) || typeof BaseAudioContext.prototype[name] !== 'function') continue;
    const original = BaseAudioContext.prototype[name];
    BaseAudioContext.prototype[name] = function (...args) { audit.nodes[name] = (audit.nodes[name] ?? 0) + 1; return original.apply(this, args); };
  }
  window.AudioContext = class extends Base { constructor(...args) { super(...args); audit.contexts++; audit.states.push(this.state); } };
});
const page = await context.newPage();
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
const cdp = await context.newCDPSession(page);
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async name => {
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 2, mobile: false});
  await page.waitForTimeout(1200);
  const buffer = await page.screenshot();
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); process.stdout.write('  capture ' + name + '\n');
};
const audit = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__audioAudit)));
const zoneOf = id => hook((isles, zone) => isles.archipelago().sites.find(site => site.id === zone), id);
async function goTo(x, z) { await hook((isles, p) => isles.travel(p.x, p.z), {x, z}); await page.waitForTimeout(1500); await hook(isles => isles.advance(0.3)); }
const zoomOut = async () => { await page.locator('[data-isles-play-v1] > canvas[tabindex="0"]').hover(); for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 400); await page.waitForTimeout(600); };
/** Samples the renderer over a few frames: the mean of the drawn triangles and calls, and the loaded totals. */
async function measure(label) {
  const samples = [];
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(400); samples.push(await hook(isles => isles.stats())); }
  const mean = key => Math.round(samples.reduce((sum, s) => sum + s[key], 0) / samples.length);
  const last = samples.at(-1);
  const result = {label, zones: last.zones, lodZones: last.lodZones, loadedTriangles: last.loadedTriangles, terrainTriangles: last.terrainTriangles, instances: last.instances,
    renderTriangles: mean('renderTriangles'), drawCalls: mean('drawCalls'), nightLights: last.nightLights,
    renderMs: await hook(isles => { const t = isles.timing(true); return t; })};
  step('mesure ' + label, result);
  return result;
}

try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 90000});
  await page.locator('[data-isles-place]').waitFor({timeout: 90000});
  // 1. Audio before and after the first key press in the mode (the menu clicks happened before the mode existed).
  const beforeKey = {audit: await audit(), mode: await hook(isles => isles.audio())};
  await page.keyboard.press('ShiftLeft');
  await hook(isles => isles.advance(0.5));
  await page.waitForTimeout(2500);
  const afterKey = {audit: await audit(), mode: await hook(isles => isles.audio()), alert: await hook(isles => isles.alert().level)};
  step('audio : avant et après la première touche', {beforeKey, afterKey});
  audioReport.samples.push({at: 'avant la première touche', ...beforeKey}, {at: 'après la première touche (calme)', ...afterKey});
  await zoomOut();

  // 2. Siege waves: step 1 (the army) at I.4, then step 3 (army + ARGOS) at I.1; the hunter beside the helicopter.
  await hook(isles => { const p = isles.profile(); p.cordon = {stage: 1, sabotages: [], ...(p.cordon ?? {}), flags: ['cordonDown', 'ironhookEarly', 'weaponRecovered']}; isles.cordonRefresh(); });
  const zones = (await hook(isles => isles.siege())).zones;
  for (const [stepIndex, zone, name] of [[1, 'I.4', '01-vague-armee-helicoptere-olive'], [3, 'I.1', '02-vague-argos-helicoptere-gris']]) {
    await goTo(zones[zone].x, zones[zone].z);
    await hook((isles, n) => { isles.missionStart('I-SG-01', n); isles.calm(); isles.advance(21); }, stepIndex);
    const wave = await hook(isles => ({siege: isles.siege(), soldiers: isles.people().filter(p => p.id.startsWith('siege:')).map(p => p.type)}));
    if (!wave.siege.choppers.length) { step('vague absente à l’étape ' + stepIndex, wave); continue; }
    const chopper = wave.siege.choppers.at(-1);
    await hook((isles, p) => { isles.place(p.x, p.z, 0); isles.advance(0.3); }, chopper);
    await page.waitForTimeout(4500);
    const sample = {mode: await hook(isles => isles.audio()), alert: await hook(isles => isles.alert().level), nodes: (await audit()).nodes};
    audioReport.samples.push({at: 'vague du siège, étape ' + stepIndex, ...sample});
    await shot(name);
    step('siège étape ' + stepIndex + ' : hélicoptère', {chopper, soldiers: wave.soldiers, audio: sample.mode, alert: sample.alert});
  }

  // 3. Distant level of detail in the pine forest of Hollowpine (2.2, west of the lake), widest zoom, by day: LOD off, then on.
  await hook(isles => isles.setHour(12));
  const forest = await zoneOf('2.2');
  await goTo(forest.x - 400, forest.z - 150);
  await hook(isles => isles.calm());
  await hook(isles => isles.setLod(false)); await page.waitForTimeout(7000);
  const lodOff = await measure('LOD coupé');
  await hook(isles => isles.setLod(true)); await page.waitForTimeout(7000);
  const lodOn = await measure('LOD actif');
  report.lod = {off: lodOff, on: lodOn};
  await shot('03-foret-hollowpine-jour-lod-actif');

  // 4. A town at night (Maple Hollow, 2.4): windows, lamp posts, headlights; road traffic thinned by the hour.
  const town = await zoneOf('2.4');
  await goTo(town.x, town.z);
  const hourNight = await hook(isles => isles.setHour(22.5));
  // Same weather as the reference shot (fog), so night darkness is compared like for like.
  await hook(isles => isles.forceWeather?.('brouillard'));
  await hook(isles => { isles.advance(0.5); isles.calm(); }); await page.waitForTimeout(3000);
  const night = await measure('nuit à Maple Hollow');
  const traffic = await hook(isles => { const v = isles.living().vehicles; return {hour: isles.living().hour % 24, total: v.length, kinds: v.map(x => x.kind)}; });
  audioReport.samples.push({at: 'Maple Hollow la nuit', mode: await hook(isles => isles.audio()), alert: await hook(isles => isles.alert().level)});
  await shot('04-maple-hollow-nuit-fenetres-lampadaires-phares');
  await hook(isles => isles.forceWeather?.(null));
  step('nuit : Maple Hollow', {hourNight, night, traffic});
  report.night = {hour: hourNight, stats: night, traffic};

  // 5. The lighthouse (5.9) at night.
  const phare = await zoneOf('5.9');
  // The lantern (33 m) shows at the centre with the target 24 m beyond the tower from the camera (pitch 35°, view N-E).
  await goTo(phare.x - 24, phare.z - 24);
  await hook(isles => { isles.advance(0.5); isles.calm(); }); await page.waitForTimeout(3000);
  report.lighthouse = await measure('phare la nuit');
  await shot('05-phare-faisceau-nuit');

  // 6. Hollowpine 2.2 by day: the mountain lake, its arch dam and the relay on the east abutment.
  await hook(isles => isles.setHour(11));
  const relay = (await hook(isles => isles.cordon())).points['dam-relay'];
  await goTo(relay.x, relay.z);
  // Wading in the lake 15 m above the dam: the water, the curved wall and, beyond it, the relay pad.
  await hook((isles, q) => { isles.place(q.x - 49, q.z - 27, 300); isles.advance(1.5); isles.calm(); }, relay);
  await page.waitForTimeout(3500);
  const at22 = await hook(isles => ({actor: (({x, y, z, grounded}) => ({x, y, z, grounded}))(isles.actor()), place: isles.placeAt(isles.actor().x, isles.actor().z)}));
  audioReport.samples.push({at: 'Hollowpine 2.2 (montagne, lac)', mode: await hook(isles => isles.audio())});
  await shot('06-hollowpine-2-2-lac-barrage-relais');
  step('Hollowpine 2.2', {relay, at22});
  report.dam = {relay, at22};
  audioReport.finalNodes = await audit();
} catch (error) {
  errors.push(String(error?.stack ?? error));
} finally {
  report.errors = errors;
  report.seconds = Math.round((Date.now() - started) / 1000);
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await writeFile(path.join(out, 'audio-report.json'), JSON.stringify(audioReport, null, 1));
  await browser.close();
  server.close();
  process.stdout.write('errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n') + '\n');
}
