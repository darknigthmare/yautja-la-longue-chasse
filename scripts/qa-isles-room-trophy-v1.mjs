#!/usr/bin/env node
/** The Isles V1 · recette of 6 December 2026: the shared honour of a room (islesRoomTrophyShareV1) between two hunters, in
 * two Chromium contexts. The Realtime socket never leaves the machine: Node answers it (routeWebSocket) as a minimal Phoenix
 * server (join, presence, broadcast to the others), like fakeHub in tests/isles-room-v1.test.mjs. Alpha kills an animal with
 * the blade, Bravo stands 8 m away; Alpha keeps killerShare of the honour, Bravo gets the rest. Interaction at DPR 1,
 * captures at 2 (CDP override), in production/qa/evidence/isles-salle-trophee-v1-20261206. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-salle-trophee-v1-20261206'));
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
const report = {schema: 1, date: '2026-12-06', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', transport: 'Phoenix hub stubbed in Node (routeWebSocket)', steps: [], captures: []};
const save = () => writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const errors = [], started = Date.now();
const step = async (name, data = {}) => { report.steps.push({step: name, s: Math.round((Date.now() - started) / 1000), ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 500) + '\n'); await save(); };

/** The stubbed hub: one presence per key and topic, broadcasts to the other sockets of the topic (self: false). */
const sockets = new Set(), presence = new Map();
const frame = (route, value) => route.send(JSON.stringify(value));
async function hunterPage(name) {
  const context = await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(name + ': ' + String(error)));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(name + ': ' + message.text()); });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await page.routeWebSocket(/\/realtime\/v1\/websocket/, route => {
    const socket = {route, topic: null, key: null};
    sockets.add(socket);
    const others = () => [...sockets].filter(s => s !== socket && s.topic === socket.topic);
    route.onMessage(data => {
      const f = JSON.parse(String(data));
      if (f.event === 'phx_join') { socket.topic = f.topic; socket.key = f.payload.config.presence.key; frame(route, {topic: f.topic, event: 'phx_reply', ref: f.ref, payload: {status: 'ok', response: {}}}); }
      else if (f.topic === 'phoenix' && f.event === 'heartbeat') frame(route, {topic: 'phoenix', event: 'phx_reply', ref: f.ref, payload: {status: 'ok', response: {}}});
      else if (f.event === 'presence') {
        presence.set(socket.key, {metas: [f.payload.payload]});
        const state = Object.fromEntries([...presence].filter(([key]) => [...sockets].some(s => s.key === key && s.topic === socket.topic)));
        frame(route, {topic: socket.topic, event: 'presence_state', payload: state});
        for (const other of others()) frame(other.route, {topic: socket.topic, event: 'presence_diff', payload: {joins: {[socket.key]: presence.get(socket.key)}, leaves: {}}});
      } else if (f.event === 'broadcast') {
        if (f.payload?.event === 'trophy') report.trophies = [...(report.trophies ?? []), f.payload.payload];
        for (const other of others()) frame(other.route, {topic: socket.topic, event: 'broadcast', payload: f.payload});
      } else if (f.event === 'phx_leave') { presence.delete(socket.key); sockets.delete(socket); }
    });
    route.onClose(() => { presence.delete(socket.key); sockets.delete(socket); });
  });
  return {page, cdp: await context.newCDPSession(page)};
}
const hook = (page, body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async ({page, cdp}, name) => {
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 2, mobile: false});
  await page.waitForTimeout(1500);
  const buffer = await page.screenshot();
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); await save();
};
async function enter(hunter, name, code) {
  const {page} = hunter;
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-room-name]').fill(name);
  if (code) { await page.locator('[data-isles-room-code]').fill(code); await page.locator('[data-isles-room-join]').click(); }
  else await page.locator('[data-isles-room-create]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world' && window.__islesV1.room()?.status === 'open', null, {timeout: 100000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
}
const logOf = (page) => hook(page, isles => ({log: isles.living().log, honor: isles.living().honor, profile: isles.profile()?.honor ?? null}));
try {
  const alpha = await hunterPage('Alpha');
  await enter(alpha, 'Alpha');
  const code = (await hook(alpha.page, isles => isles.room())).code;
  await step('Alpha crée la salle', {code});
  const bravo = await hunterPage('Bravo');
  await enter(bravo, 'Bravo', code);
  await bravo.page.waitForFunction(() => window.__islesV1.room().hunters.length === 2, null, {timeout: 30000});
  await step('Bravo rejoint', {hunters: (await hook(bravo.page, isles => isles.room())).hunters.map(h => h.name)});
  // The nearest animal on the ground, alive, from Alpha's world.
  const target = await hook(alpha.page, isles => { const a = isles.actor();
    return isles.fauna().filter(f => !f.dead && !f.airborne && !String(f.id).startsWith('leg:')).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0] ?? null; });
  await step('proie choisie', {target});
  if (!target) throw new Error('aucune proie');
  for (const [hunter, dx] of [[alpha, -0.8], [bravo, -8]]) await hook(hunter.page, (isles, t) => { isles.calm(); isles.place(t.x + t.dx, t.z, t.y); isles.actor().facing = Math.PI / 2; }, {...target, dx});
  await alpha.page.waitForFunction(() => window.__islesV1.room().remotes.some(r => r.name === 'Bravo'), null, {timeout: 30000});
  const before = {alpha: await logOf(alpha.page), bravo: await logOf(bravo.page)};
  await step('Bravo à 8 m, vu par Alpha', {remote: (await hook(alpha.page, isles => isles.room().remotes.map(r => ({name: r.name, x: Math.round(r.state.x), z: Math.round(r.state.z)})))), before});
  await shot(alpha, '01-alpha-bravo-a-8-m-de-la-proie');
  let dead = false;
  for (let i = 0; i < 20 && !dead && Date.now() - started < 230000; i++) {
    const t = await hook(alpha.page, (isles, id) => isles.fauna().find(f => f.id === id), target.id);
    if (!t || t.dead) { dead = true; break; }
    await hook(alpha.page, a => { a.calm(); }, null);
    await hook(alpha.page, (isles, t2) => { isles.place(t2.x - 0.8, t2.z, t2.y); isles.actor().facing = Math.PI / 2; }, t);
    await hook(bravo.page, (isles, t2) => isles.place(t2.x - 8, t2.z, t2.y), t);
    await alpha.page.keyboard.press('KeyE');
    await alpha.page.waitForTimeout(900);
  }
  await step('coup de lame', {dead, alpha: await logOf(alpha.page)});
  await bravo.page.waitForFunction(() => window.__islesV1.living().log.some(l => /Part d’une chasse commune/.test(l)), null, {timeout: 30000}).catch(() => errors.push('Bravo: pas de part reçue'));
  const after = {alpha: await logOf(alpha.page), bravo: await logOf(bravo.page)};
  await step('partage de l’honneur', {after, trophies: report.trophies});
  await shot(alpha, '02-alpha-tueur-part-du-tueur');
  await shot(bravo, '03-bravo-compagnon-part-commune');
} catch (error) { errors.push(String(error?.stack ?? error)); } finally {
  report.errors = errors; report.seconds = Math.round((Date.now() - started) / 1000);
  await save(); await browser.close(); server.close();
  process.stdout.write('errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n') + '\n');
}
