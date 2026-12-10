#!/usr/bin/env node
/** The Isles V1 · recette of 6 December 2026: the heat gauge of Frost Isle (clear, blizzard, empty, near a source) and the
 * fight of Hale (I-MP-08: intro, phases, the old man, the cold) in Chromium (software WebGL, SwiftShader). Interaction at
 * deviceScaleFactor 1, captures at 2 (CDP override around each capture), in production/qa/evidence/isles-recette-v1-20261206.
 * The heat source of Hale's helicopter is east of the glacier centre (BUG-A of the recette). Nothing leaves the machine;
 * no Supabase. The audio counter (init script) is kept from scripts/qa-isles-helicopter-audio-night-v1.mjs. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-recette-v1-20261206'));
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
const zoneOf = id => hook((isles, zone) => isles.archipelago().sites.find(site => site.id === zone), id);
async function goTo(x, z) { await hook((isles, p) => isles.travel(p.x, p.z), {x, z}); await page.waitForTimeout(2500); await hook(isles => isles.advance(0.3)); }
const hud = () => page.evaluate(() => ({heat: document.querySelector('[data-isles-heat]')?.textContent ?? null, boss: document.querySelector('[data-isles-boss]')?.textContent ?? null, place: document.querySelector('[data-isles-place]')?.textContent ?? null}));
const heatNow = () => hook(isles => ({...isles.heat(), weather: isles.living().weather?.type ?? null, health: isles.living().health, place: isles.placeAt(isles.actor().x, isles.actor().z)?.zone ?? null}));
try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 90000});
  await page.locator('[data-isles-place]').waitFor({timeout: 90000});
  // --- HEAT on Frost Isle 13.3 ---
  const glacierZone = await zoneOf('13.3');
  step('zone 13.3', glacierZone);
  await hook(isles => isles.setHour(12));
  await goTo(glacierZone.x + 30, glacierZone.z - 30);
  await hook(isles => { isles.calm(); isles.forceWeather(null); });
  const h0 = await heatNow();
  await hook(isles => { isles.advance(10); isles.calm(); });
  const h1 = await heatNow();
  step('chaleur : 10 s dehors, temps naturel (attendu -12 si pas blizzard, -25 si blizzard)', {h0, h1, hud: await hud()});
  await hook(isles => isles.forceWeather('blizzard')); await hook(isles => isles.advance(1));
  const h2 = await heatNow();
  await hook(isles => { isles.advance(10); isles.calm(); });
  const h3 = await heatNow();
  step('chaleur : 10 s dehors, blizzard forcé (attendu -25)', {h2, h3, hud: await hud()});
  await page.waitForTimeout(1500);
  await shot('01-frost-isle-blizzard-jauge-chaleur');
  await hook(isles => { isles.advance(60); });
  const h4 = await heatNow();
  await hook(isles => { isles.advance(5); });
  const h5 = await heatNow();
  step('chaleur vide : dégâts 4/s attendus', {h4, h5, log: await hook(isles => isles.living().log)});
  await hook(isles => isles.calm());
  const src = {x: glacierZone.x + 60, z: glacierZone.z + 40};
  await hook((isles, p) => { isles.place(p.x, p.z, isles.actor().y); isles.advance(0.5); }, src);
  const h6 = await heatNow();
  await hook(isles => { isles.advance(5); isles.calm(); });
  const h7 = await heatNow();
  step('chaleur près du moteur de l’hélicoptère (attendu +40 en 5 s)', {h6, h7, hud: await hud(), log: await hook(isles => isles.living().log)});
  await hook(isles => isles.forceWeather(null));
  // --- HALE I-MP-08 ---
  await hook(isles => { isles.calm(); isles.missionStart('I-MP-08', 2); isles.advance(0.2); });
  const glacier = await hook(isles => isles.missionPoint());
  await hook((isles, at) => { isles.place(at.x + 20, at.z, isles.actor().y); isles.advance(0.3); }, glacier);
  await page.waitForFunction(() => window.__islesV1.boss()?.boss === 'hale', null, {timeout: 20000});
  await hook(isles => isles.advance(1));
  step('Hale apparaît', {boss: await hook(isles => isles.boss()), hud: await hud(), log: await hook(isles => isles.living().log)});
  await shot('02-hale-intro-phase-chasseur');
  // Blade on the body in phase 0: health must be held at 70 % (holdHealth) and part intact.
  const b0 = await hook(isles => isles.boss());
  await hook((isles, at) => { isles.calm(); isles.place(at.x - 0.3, at.z, at.y); isles.actor().facing = Math.PI / 2; isles.advance(0.65); }, b0);
  for (let i = 0; i < 6; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(700); await hook(isles => { isles.calm(); isles.advance(0.7); }); }
  step('phase 0 : 6 coups de lame sur le corps (vie tenue à 420 attendue)', {boss: await hook(isles => { const b = isles.boss(); return {phase: b.phase, health: b.health, parts: b.parts, status: b.status}; })});
  const phases = []; let shotBroken = false;
  for (let attack = 0; attack < 30; attack++) {
    const before = await hook(isles => isles.boss());
    phases.push(before.phase);
    if (before.status === 'awaitingChoice') break;
    if (before.phase === 1 && !shotBroken) { shotBroken = true; await shot('03-hale-phase-armure-brisee'); step('phase 1', {boss: before, hud: await hud()}); }
    await hook((isles, at) => { isles.calm(); isles.place(at.x - 0.3, at.z, at.y); isles.actor().facing = Math.PI / 2; isles.advance(0.65); }, before);
    await page.keyboard.press(before.phase === 0 ? 'KeyF' : 'KeyE');
    await page.waitForFunction(previous => { const boss = window.__islesV1.boss();
      return boss && (boss.phase !== previous.phase || boss.status !== previous.status || boss.health < previous.health || (boss.parts.shoulderGun ?? 0) < (previous.parts.shoulderGun ?? 0)); }, before, {timeout: 15000}).catch(() => step('pas de progrès', {before}));
  }
  const down = await hook(isles => isles.boss());
  step('Hale à terre', {phases: [...new Set(phases)], hits: phases.length, boss: down, hud: await hud(), log: await hook(isles => isles.living().log)});
  await shot('04-hale-vieil-homme-choix');
  // Choice: leave to the cold (walk 80+ m away).
  await hook((isles, at) => { isles.calm(); isles.place(at.x + 90, at.z, isles.actor().y); isles.advance(0.5); }, down);
  await page.waitForTimeout(1500);
  const after = await hook(isles => ({boss: isles.boss(), mission: isles.mission(), done: isles.profile().missions['I-MP-08'], codex: isles.profile().codex.filter(c => /Hale/.test(c)), faults: isles.profile().faults, cordon: isles.cordon().stage, log: isles.living().log}));
  step('choix : le froid', {...after, hud: await hud()});
  await shot('05-hale-choix-froid');
} catch (error) { errors.push(String(error?.stack ?? error)); } finally {
  report.errors = errors; report.seconds = Math.round((Date.now() - started) / 1000);
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await browser.close(); server.close();
  process.stdout.write('errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n') + '\n');
}
