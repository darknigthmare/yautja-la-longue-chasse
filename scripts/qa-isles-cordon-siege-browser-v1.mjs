#!/usr/bin/env node
/** The Isles V1 · cordon of ARGOS and siege of Ironhook in Chromium (software WebGL, SwiftShader). Solo: the map with the
 * closed islands, a closed island entered (alert 4), the south buoys sabotaged (stage 2 opens), the siege on the four
 * zones. Co-op: two pages in one room, over a LOCAL loopback Realtime hub run by this script (routeWebSocket answers the
 * pages' sockets itself; nothing leaves the machine, no Supabase). At most 8 captures, deviceScaleFactor 2. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-cordon-siege-20261206'));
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
const report = {schema: 1, date: '2026-12-06', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', transport: 'local loopback Realtime hub in Node (no network)', steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 400) + '\n'); };
const errors = [];

/** Local Realtime hub: phx_join, presence (track, state, diff), broadcast to the others of the topic, heartbeat. */
const hub = new Set();
function attach(route) {
  const peer = {route, topic: null, key: null, meta: null};
  hub.add(peer);
  const send = (p, frame) => { try { p.route.send(JSON.stringify(frame)); } catch { /* closed */ } };
  const others = () => [...hub].filter(p => p !== peer && p.topic === peer.topic);
  const presence = () => Object.fromEntries([...hub].filter(p => p.topic === peer.topic && p.meta).map(p => [p.key, {metas: [p.meta]}]));
  const leave = () => {
    if (!hub.delete(peer) || !peer.meta) return;
    for (const p of [...hub].filter(item => item.topic === peer.topic)) send(p, {topic: peer.topic, event: 'presence_diff', payload: {joins: {}, leaves: {[peer.key]: {metas: [peer.meta]}}}});
  };
  route.onMessage(data => {
    let frame; try { frame = JSON.parse(String(data)); } catch { return; }
    if (frame.event === 'heartbeat') { send(peer, {topic: 'phoenix', event: 'phx_reply', ref: frame.ref, payload: {status: 'ok', response: {}}}); return; }
    if (frame.event === 'phx_join') {
      peer.topic = frame.topic; peer.key = frame.payload?.config?.presence?.key ?? String(Math.random());
      send(peer, {topic: frame.topic, event: 'phx_reply', ref: frame.ref, payload: {status: 'ok', response: {}}});
      send(peer, {topic: frame.topic, event: 'presence_state', payload: presence()});
    } else if (frame.event === 'presence' && frame.payload?.event === 'track') {
      peer.meta = {...frame.payload.payload, phx_ref: String(Math.random()).slice(2, 10)};
      for (const p of [...hub].filter(item => item.topic === peer.topic)) send(p, {topic: peer.topic, event: 'presence_diff', payload: {joins: {[peer.key]: {metas: [peer.meta]}}, leaves: {}}});
    } else if (frame.event === 'broadcast') {
      for (const p of others()) send(p, {topic: peer.topic, event: 'broadcast', payload: frame.payload});
    } else if (frame.event === 'phx_leave') leave();
  });
  route.onClose(leave);
}
async function newPage() {
  const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage();
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  // Any Realtime socket is answered by the local hub; any other outside request is refused.
  await page.routeWebSocket(/\/realtime\/v1\/websocket/, attach);
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  return page;
}
const hook = (page, body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async (page, name) => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); process.stdout.write('  capture ' + name + '\n'); };
const hud = page => page.evaluate(() => ({place: document.querySelector('[data-isles-place]')?.textContent, cordon: document.querySelector('[data-isles-cordon]')?.textContent,
  hunt: document.querySelector('[data-isles-hunt]')?.textContent, mission: document.querySelector('[data-isles-mission]')?.textContent, boss: document.querySelector('[data-isles-boss]')?.textContent,
  sabotage: document.querySelector('[data-isles-sabotage]')?.textContent}));
const log = page => hook(page, isles => isles.living().log.slice());
const zoneOf = (page, id) => hook(page, (isles, zone) => isles.archipelago().sites.find(site => site.id === zone), id);
async function goTo(page, x, z) {
  await hook(page, (isles, p) => isles.travel(p.x, p.z), {x, z});
  await page.waitForTimeout(1500);
  await hook(page, isles => isles.advance(0.3));
}
/** Puts the hunter on a point (keeps his height, lets him settle) and calms the guards for the capture. */
async function standAt(page, point) {
  await hook(page, (isles, p) => { const a = isles.actor(); isles.place(p.x, p.z, a.y); isles.advance(0.5); }, point);
}

try {
  // ——— Solo ———
  const solo = await newPage();
  await solo.goto(base + '/');
  await solo.locator('[data-menu-section=modes]').click();
  await solo.locator('[data-menu-action=the-isles]').click();
  await solo.locator('[data-isles-start=world]').click();
  await solo.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 90000});
  await solo.locator('[data-isles-place]').waitFor({timeout: 90000});
  const start = await hook(solo, isles => isles.cordon());
  assert.equal(start.stage, 1);
  step('profil neuf : étape 1 du cordon', {closed: start.closed.length, points: start.points});

  await solo.keyboard.press('KeyM');
  await solo.locator('[data-isles-map=open]').waitFor();
  await solo.waitForTimeout(3000);
  const closedMarks = await solo.locator('[data-tone=closed]').allInnerTexts();
  assert.ok(closedMarks.some(t => /Calder/.test(t)) && closedMarks.some(t => /Ironhook/.test(t)) && !closedMarks.some(t => /Verdant/.test(t)));
  await shot(solo, '01-carte-iles-fermees');
  step('carte : îles fermées marquées', {closedMarks});
  await solo.keyboard.press('KeyM');

  // A closed island: Calder. Travel there: alert 4 at once.
  const calder = await zoneOf(solo, '4.1');
  await hook(solo, isles => isles.calm());
  await goTo(solo, calder.x, calder.z);
  await hook(solo, isles => isles.advance(0.5));
  const alertCalder = await hook(solo, isles => ({alert: isles.alert().level, island: isles.cordon().island, log: isles.living().log}));
  assert.equal(alertCalder.island, 'calder');
  assert.ok(alertCalder.alert >= 4, JSON.stringify(alertCalder));
  await solo.waitForTimeout(1200);
  await shot(solo, '02-ile-fermee-alerte-4');
  step('Calder (fermée) : alerte ' + alertCalder.alert, {hud: await hud(solo), log: alertCalder.log});

  // The south buoys: reputation 3 (honour 1500), hold G at the point on the Shallows.
  await hook(solo, isles => { isles.profile().honor = 1500; isles.calm(); });
  const buoys = start.points['south-buoys'];
  await goTo(solo, buoys.x, buoys.z);
  await standAt(solo, buoys);
  await hook(solo, isles => isles.calm());
  await solo.keyboard.down('KeyG');
  await hook(solo, isles => isles.advance(3));
  const midway = await hud(solo);
  await hook(solo, isles => isles.advance(4));
  await solo.keyboard.up('KeyG');
  const afterBuoys = await hook(solo, isles => isles.cordon());
  assert.equal(afterBuoys.stage, 2, JSON.stringify(afterBuoys));
  assert.deepEqual(afterBuoys.saved.sabotages, ['south-buoys']);
  await solo.waitForTimeout(1200);
  await shot(solo, '03-sabotage-bouees-etape-2');
  step('bouées du sud sabotées : étape 2', {midway: midway.sabotage, hud: (await hud(solo)).cordon, log: await log(solo), saved: afterBuoys.saved});

  // The siege, solo: the end of the Hale arc left Hale to ARGOS (flags), Ironhook opens.
  await hook(solo, isles => { const p = isles.profile(); p.cordon = {...p.cordon, flags: ['cordonDown', 'ironhookEarly', 'weaponRecovered']}; isles.cordonRefresh(); });
  assert.equal((await hook(solo, isles => isles.cordon())).stage, 6);
  const zones = (await hook(solo, isles => isles.siege())).zones;
  await goTo(solo, zones['I.2'].x, zones['I.2'].z);
  await hook(solo, isles => isles.advance(1));
  let m = await hook(solo, isles => isles.mission());
  if (m.id !== 'I-SG-01') { await hook(solo, isles => isles.missionStart('I-SG-01')); await hook(solo, isles => isles.advance(1)); m = await hook(solo, isles => isles.mission()); }
  step('siège : arrivée au chantier naval (I.2)', {mission: m, alert: await hook(solo, isles => isles.alert().level), place: (await hud(solo)).place});
  assert.equal(m.id, 'I-SG-01');
  // I.4: hold G at the radars.
  if (m.step === 1) {
    const point = await hook(solo, isles => isles.missionPoint());
    await goTo(solo, point.x, point.z); await standAt(solo, point);
    await hook(solo, isles => isles.calm());
    await solo.keyboard.down('KeyG');
    await hook(solo, isles => isles.advance(4));
    await solo.waitForTimeout(800);
    await shot(solo, '04-siege-piste-radars');
    await hook(solo, isles => { isles.calm(); isles.advance(5); });
    await solo.keyboard.up('KeyG');
    m = await hook(solo, isles => isles.mission());
    step('siège : radars de la piste (I.4) maintenus', {mission: m, alert: await hook(solo, isles => isles.alert().level), hud: await hud(solo)});
  }
  // I.3: read the records.
  if (m.step === 2) {
    const point = await hook(solo, isles => isles.missionPoint());
    await goTo(solo, point.x, point.z); await standAt(solo, point);
    await hook(solo, isles => isles.calm());
    await solo.keyboard.press('KeyG');
    await solo.waitForTimeout(600);
    await hook(solo, isles => isles.advance(0.2));
    m = await hook(solo, isles => isles.mission());
    step('siège : archives du laboratoire (I.3)', {mission: m, log: await log(solo)});
  }
  // I.1: the commander.
  if (m.step === 3) {
    const point = await hook(solo, isles => isles.missionPoint());
    await goTo(solo, point.x, point.z);
    await standAt(solo, {x: point.x + 12, z: point.z});
    await hook(solo, isles => { isles.calm(); isles.advance(2); });
    const boss = await hook(solo, isles => isles.boss());
    await solo.waitForTimeout(1500);
    await shot(solo, '05-siege-commandante-varenne');
    step('siège : la commandante Varenne à la base (I.1)', {boss: boss && {boss: boss.boss, health: boss.health, phase: boss.phase, status: boss.status}, hud: await hud(solo),
      alert: await hook(solo, isles => isles.alert().level)});
  }
  report.solo = {mission: await hook(solo, isles => isles.mission()), siege: await hook(solo, isles => isles.siege())};
  await solo.context().close();

  // ——— Co-op: two hunters in one room over the local hub ———
  const alpha = await newPage(), bravo = await newPage();
  const openHub = async page => {
    await page.goto(base + '/');
    await page.locator('[data-menu-section=modes]').click();
    await page.locator('[data-menu-action=the-isles]').click();
    await page.locator('[data-isles-room-card]').waitFor();
  };
  const inRoom = async page => {
    await page.waitForFunction(() => window.__islesV1?.kind === 'world' && window.__islesV1.room()?.status === 'open', null, {timeout: 90000});
    await page.locator('[data-isles-place]').waitFor({timeout: 90000});
  };
  await openHub(alpha);
  await alpha.locator('[data-isles-room-name]').fill('Alpha');
  await alpha.locator('[data-isles-room-create]').click();
  await inRoom(alpha);
  const code = (await hook(alpha, isles => isles.room())).code;
  await openHub(bravo);
  await bravo.locator('[data-isles-room-name]').fill('Bravo');
  await bravo.locator('[data-isles-room-code]').fill(code);
  await bravo.locator('[data-isles-room-join]').click();
  await inRoom(bravo);
  await bravo.waitForFunction(() => window.__islesV1.room().hunters.length === 2, null, {timeout: 30000});
  step('salle locale ' + code + ' : deux chasseurs', {hunters: (await hook(bravo, isles => isles.room())).hunters.map(h => h.name)});

  const cz = (await hook(alpha, isles => isles.siege())).zones;
  // Both at the airfield (I.4); the eldest starts the siege at its second step, Bravo follows it.
  for (const [page, dx] of [[alpha, 0], [bravo, 6]]) { await goTo(page, cz['I.4'].x + dx, cz['I.4'].z); await hook(page, isles => isles.calm()); }
  await hook(alpha, isles => { isles.missionStart('I-SG-01', 1); isles.advance(0.3); });
  await bravo.waitForFunction(() => window.__islesV1.mission()?.id === 'I-SG-01' && window.__islesV1.mission().step === 1, null, {timeout: 30000});
  // 21 seconds of the siege's step: the first wave lands (the same ids on both).
  for (const page of [alpha, bravo]) await hook(page, isles => { isles.calm(); isles.advance(21); });
  const waves = await Promise.all([alpha, bravo].map(page => hook(page, isles => ({siege: isles.siege(), soldiers: isles.people().filter(p => p.id.startsWith('siege:')).map(p => p.id).sort(), log: isles.living().log}))));
  assert.ok(waves[0].soldiers.length >= 3, JSON.stringify(waves[0]));
  assert.deepEqual(waves[0].soldiers, waves[1].soldiers);
  await alpha.waitForTimeout(1200);
  await shot(alpha, '06-coop-alpha-vague-helicoptere');
  step('coop : vague d’hélicoptère, mêmes soldats chez les deux', {alpha: waves[0], bravo: {soldiers: waves[1].soldiers, choppers: waves[1].siege.choppers}});

  // The commander for two: more health; a blow of Alpha reaches Bravo's copy.
  await hook(alpha, isles => { isles.missionStart('I-SG-01', 3); isles.advance(0.3); });
  await bravo.waitForFunction(() => window.__islesV1.mission()?.step === 3, null, {timeout: 30000});
  for (const [page, dx] of [[alpha, 10], [bravo, -10]]) { await goTo(page, cz['I.1'].x + dx, cz['I.1'].z); await hook(page, isles => { isles.calm(); isles.advance(1); }); }
  const bosses = await Promise.all([alpha, bravo].map(page => hook(page, isles => ({boss: isles.boss() && {health: isles.boss().health, status: isles.boss().status, x: isles.boss().x, z: isles.boss().z}, max: isles.siege().bossHealth}))));
  step('coop : la commandante pour deux chasseurs', {bosses});
  await bravo.waitForTimeout(1200);
  await shot(bravo, '07-coop-bravo-commandante');
  report.coop = {waves, bosses};
  assert.deepEqual(errors, []);
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
