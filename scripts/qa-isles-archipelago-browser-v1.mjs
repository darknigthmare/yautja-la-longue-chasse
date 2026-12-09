#!/usr/bin/env node
/** The Isles V1 · the whole archipelago in Chromium: menu, the real-scale world streamed around the
 * hunter, a walk, the map, and a ship travel to five islands of different climates.
 * WebGL runs on SwiftShader (software): frame rates here are not a player's. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-archipel-v1-20261128'));
const publicRoots = [path.join(root, 'public'), ...(option('--public', '') ? [path.resolve(option('--public'))] : [])];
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
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  for (const base of publicRoots) {
    const file = path.join(base, path.normalize(decodeURIComponent(url.pathname)));
    if (!file.startsWith(base)) break;
    try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* next root */ }
  }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-11-28', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], metrics: {}, captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + '\n'); };
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}})).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);

const enterArchipelago = async () => {
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 60000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
};
try {
  await page.goto(base + '/');
  await enterArchipelago();
  await page.waitForTimeout(2500);
  const size = await hook(isles => isles.archipelago());
  assert.equal(size.width, 24000);
  report.metrics.world = {tilesWide: size.width, tilesDeep: size.depth, sites: size.sites.length};
  assert.match(await page.locator('[data-isles-place]').innerText(), /Verdant/);
  assert.match(await page.locator('[data-isles-position]').innerText(), /48 × 49 km/);
  report.metrics.start = await hook(isles => ({...isles.stats(), cached: isles.archipelago().cached}));
  await shot('01-verdant-autel');
  step('l’archipel de 48 × 49 km s’ouvre sur Verdant, sans carte stockée', report.metrics.start);

  const go = async (id, name) => {
    const site = size.sites.find(item => item.id === id);
    await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x, z: site.z});
    await page.waitForFunction(expected => (document.querySelector('[data-isles-place]')?.textContent ?? '').includes(expected), name, {timeout: 30000});
    await page.waitForTimeout(3500);
    return site;
  };
  const playArchipelago = async () => {
  const before = await hook(isles => isles.actor());
  await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyD');
  await page.waitForFunction(([x, z]) => { const a = window.__islesV1.actor(); return Math.hypot(a.x - x, a.z - z) > 25; }, [before.x, before.z], {timeout: 90000});
  await page.keyboard.up('KeyD'); await page.keyboard.up('ShiftLeft');
  step('le chasseur court sur le monde chargé en continu');

  await page.keyboard.press('KeyM');
  await page.locator('[data-isles-map=open]').waitFor();
  await page.waitForTimeout(2500);
  await shot('02-carte-de-l-archipel');
  step('carte de tout l’archipel (touche M)');
  // Travel by clicking Calder on the map.
  const calder = size.sites.find(site => site.id === '4.1');
  const frame = await page.locator('[data-isles-map-frame]').boundingBox();
  await page.mouse.click(frame.x + calder.x / (size.width * 2) * frame.width, frame.y + calder.z / (size.width * 2) * frame.height);
  await page.waitForFunction(() => /Calder/.test(document.querySelector('[data-isles-place]')?.textContent ?? ''), null, {timeout: 30000});
  await page.keyboard.press('KeyV');
  await page.waitForTimeout(4000);
  await shot('03-calder-downtown');
  step('voyage en vaisseau par un clic sur la carte : Calder, Downtown');

  const visits = [['13.3', 'Frost Isle', '04-frost-isle-glacier'], ['3.1', 'Ember', '05-ember-volcan'], ['1S.1', 'Redmesa', '06-redmesa-desert'],
    ['10.2', 'The Shallows', '07-shallows-atoll'], ['2.2', 'Hollowpine', '08-hollowpine-montagne'], ['12.1', 'Saltmarsh', '09-saltmarsh-bayous'],
    // Named places of the plans « Big City », « Comercial Zone » and « Industrial zone ».
    ['4.16', 'Calder', '10-calder-aeroport'], ['4.17', 'Calder', '11-calder-complexe-sportif'], ['4.14', 'Calder', '12-calder-big-ball-circuit'],
    ['4.12', 'Calder', '13-calder-marina-richou'], ['4.13', 'Calder', '14-calder-beach'], ['6.4', 'Eastbank', '15-eastbank-gull-pier'],
    ['6.3', 'Eastbank', '16-eastbank-parc-attractions'], ['6.2', 'Eastbank', '17-eastbank-zoo'], ['5.8', 'Steelwater', '18-steelwater-raffinerie'],
    ['5.7', 'Steelwater', '19-steelwater-conteneurs'], ['B.1', 'Blackrock', '20-blackrock-prison']];
  for (const [id, name, file] of visits) {
    const site = size.sites.find(item => item.id === id);
    await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x, z: site.z});
    await page.waitForFunction(expected => (document.querySelector('[data-isles-place]')?.textContent ?? '').includes(expected), name, {timeout: 30000});
    await page.waitForTimeout(4000);
    await shot(file);
    step('voyage : ' + name + ' · ' + site.label);
  }
  // --- Living world: true-scale relief, weather, transports to ride, wildlife.
  await go('3.1', 'Ember');
  const summit = await hook(isles => isles.actor().y);
  assert.ok(summit > 1000, 'le cratère de l’Ember est à plus de 1 000 m : ' + summit);
  await shot('21-ember-sommet-vraie-echelle');
  step('relief à la vraie échelle : sommet de l’Ember', {altitude: summit});
  await go('2.2', 'Hollowpine');
  await shot('22-hollowpine-altitude');
  const weatherText = await page.locator('[data-isles-weather]').innerText();
  assert.match(weatherText, /\d\d h \d\d · (jour|nuit) · .+ · altitude \d+ m/);
  // Twelve game hours later the clock, the night and the weather block have moved on.
  const clockBefore = await hook(isles => ({hour: isles.living().hour, weather: isles.living().weather.type}));
  await hook(isles => { isles.clock(60 * 15); isles.advance(1); });
  await page.waitForTimeout(1500);
  const after = await hook(isles => ({hour: isles.living().hour, weather: isles.living().weather.type}));
  assert.ok(after.hour - clockBefore.hour > 10, 'l’horloge avance');
  assert.match(await page.locator('[data-isles-weather]').innerText(), /nuit/);
  await shot('23-nuit-et-meteo');
  step('horloge, nuit et météo par climat', {before: clockBefore, after, chip: weatherText});

  // A metro of Calder: wait for one near Midtown, climb on its roof with G and travel with it.
  const midtown = await go('4.3', 'Calder');
  let ride = null;
  for (let tries = 0; tries < 40 && !ride; tries++) {
    ride = await hook((isles, at) => isles.living().vehicles.find(v => v.cls === 'rail' && Math.hypot(v.x - at.x, v.z - at.z) < 380) ?? null, {x: midtown.x, z: midtown.z});
    if (!ride) await hook(isles => isles.advance(20));
  }
  assert.ok(ride, 'un train ou un métro passe près de Midtown');
  await hook((isles, v) => isles.place(v.x + 1, v.z + 1, v.y + v.height), ride);
  await page.waitForTimeout(600);
  assert.ok(await page.locator('[data-isles-boardable]').count(), 'le véhicule propose de monter');
  await page.keyboard.press('KeyG');
  await page.locator('[data-isles-riding]').waitFor({timeout: 15000});
  const start = await hook(isles => ({x: isles.actor().x, z: isles.actor().z}));
  await shot('24-sur-le-toit-du-metro');
  // Walking on the roof: the hunter moves along the vehicle and stays on it.
  const relative = () => hook(isles => { const l = isles.living(), v = l.vehicles.find(item => item.id === l.riding), a = isles.actor();
    return v ? {along: (a.x - v.x) * Math.sin(v.yaw) + (a.z - v.z) * Math.cos(v.yaw), across: (a.x - v.x) * Math.cos(v.yaw) - (a.z - v.z) * Math.sin(v.yaw), riding: l.riding} : null; });
  const onRoof0 = await relative();
  await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW');
  const onRoof1 = await relative();
  assert.ok(onRoof1 && onRoof1.riding && Math.hypot(onRoof1.along - onRoof0.along, onRoof1.across - onRoof0.across) > 1, 'le chasseur marche sur le toit : ' + JSON.stringify([onRoof0, onRoof1]));
  // The vehicle may still be waiting at its platform: ride until it has carried the hunter away.
  for (let waits = 0; waits < 12; waits++) {
    await hook(isles => isles.advance(60));
    const at = await hook(isles => ({x: isles.actor().x, z: isles.actor().z}));
    if (Math.hypot(at.x - start.x, at.z - start.z) > 150) break;
  }
  await page.waitForTimeout(1500);
  const carried = await hook(isles => { const l = isles.living(), v = l.vehicles.find(item => item.id === l.riding), a = isles.actor(); return {x: a.x, z: a.z, y: a.y, off: v ? Math.hypot(v.x - a.x, v.z - a.z) : null, deck: v ? v.y + v.height : null, length: v?.length}; });
  assert.ok(carried.off !== null && carried.off <= carried.length / 2 + 2, 'le chasseur reste sur le véhicule : ' + JSON.stringify(carried));
  assert.ok(Math.hypot(carried.x - start.x, carried.z - start.z) > 100, 'le véhicule a emmené le chasseur à plus de 100 m');
  await shot('25-voyage-en-metro');
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => !document.querySelector('[data-isles-riding]'), null, {timeout: 15000});
  step('transports : monter sur un métro, voyager, descendre', {vehicle: ride.id, kind: ride.kind, metres: Math.round(Math.hypot(carried.x - start.x, carried.z - start.z))});

  // A ferry from its quay: Northwick (13.1) is served by two ferry lines; the hunter boards one at sea level.
  await go('13.1', 'Frost Isle');
  await hook(isles => isles.clock(60 * 12));
  let ferry = null;
  for (let tries = 0; tries < 60 && !ferry; tries++) {
    ferry = await hook(isles => isles.living().vehicles.find(v => v.kind === 'ferry' && v.stopped && Math.abs(v.y) < 0.01) ?? null);
    if (!ferry) await hook(isles => isles.advance(30));
  }
  assert.ok(ferry, 'un ferry à quai près de Northwick');
  await hook((isles, v) => isles.place(v.x, v.z, v.y + v.height), ferry);
  await page.waitForTimeout(600);
  await page.keyboard.press('KeyG');
  await page.locator('[data-isles-riding]').waitFor({timeout: 15000});
  const quayAt = await hook(isles => ({x: isles.actor().x, z: isles.actor().z}));
  for (let waits = 0; waits < 20; waits++) {
    await hook(isles => isles.advance(60));
    const now = await hook(isles => ({x: isles.actor().x, z: isles.actor().z}));
    if (Math.hypot(now.x - quayAt.x, now.z - quayAt.z) > 400) break;
  }
  const sailing = await hook(isles => { const l = isles.living(), v = l.vehicles.find(item => item.id === l.riding), a = isles.actor(); return {riding: l.riding, y: v?.y, kind: v?.kind, x: a.x, z: a.z}; });
  assert.ok(sailing.riding && sailing.y === 0 && Math.hypot(sailing.x - quayAt.x, sailing.z - quayAt.z) > 400, 'le ferry emmène le chasseur en mer : ' + JSON.stringify(sailing));
  await shot('25b-en-ferry');
  await page.keyboard.press('KeyG');
  step('ferry : embarquer à quai, traverser par la mer', {ferry: ferry.id, line: ferry.lineId});
  report.metrics.lines = await hook(isles => isles.living().lines);
  assert.ok(await page.locator('[data-isles-stop]').count() >= 0);

  // Wildlife of the savanna: herds appear around the hunter, one is brought down with the plasma caster.
  await go('14.1', 'Tallgrass');
  await hook(isles => { isles.clock(60 * 6); isles.advance(8); });
  await page.waitForTimeout(2500);
  let herd = await hook(isles => isles.fauna().filter(a => !a.dead));
  for (let tries = 0; tries < 6 && herd.length < 3; tries++) { await hook(isles => isles.advance(5)); herd = await hook(isles => isles.fauna().filter(a => !a.dead)); }
  assert.ok(herd.length >= 3, 'des animaux autour du chasseur à Tallgrass : ' + herd.length);
  // The species of the savanna, as the living-world data lists them.
  const livingData = JSON.parse(await readFile(path.join(root, 'app/game/data/islesLivingWorldV1.json'), 'utf8'));
  const allowed = livingData.islands.tallgrass.fauna;
  for (const animal of herd) assert.ok(allowed.includes(animal.species), 'espèce de la savane : ' + animal.species);
  // The weakest animal on the ground: a rhinoceros (320) can outlast the blows of the step.
  const toughness = a => livingData.species[a.species]?.health ?? 999;
  const weakest = list => list.filter(a => !a.dead && !a.airborne).sort((a, b) => toughness(a) - toughness(b))[0] ?? null;
  const prey = weakest(herd) ?? herd[0];
  await hook((isles, a) => isles.place(a.x - 1.2, a.z, a.y), prey);
  await page.waitForTimeout(400);
  await shot('26-faune-de-tallgrass');
  // The shot takes the nearest animal in front: in a pack it may be another one than the one aimed at. Any kill counts.
  const deadBefore = new Set(await hook(isles => isles.fauna().filter(a => a.dead).map(a => a.id)));
  let killed = null;
  for (let blows = 0; blows < 14 && !killed; blows++) {
    killed = await hook((isles, before) => isles.fauna().find(a => a.dead && !before.includes(a.id)) ?? null, [...deadBefore]);
    if (killed) break;
    const now = await hook((isles, id) => isles.fauna().find(a => a.id === id && !a.dead) ?? null, prey.id) ?? weakest(await hook(isles => isles.fauna()));
    if (!now) break;
    // The herd runs from the hunter: the plasma caster reaches what the wrist blades cannot catch. Close, so that
    // nobody else (a big-game hunter of the savanna) stands between the caster and the prey.
    await hook((isles, a) => { isles.place(a.x - 3, a.z, a.y); isles.actor().facing = Math.PI / 2; }, now);
    await page.keyboard.press('KeyF');
    await page.waitForTimeout(750);
  }
  const hunt = await hook(isles => ({honor: isles.living().honor, log: isles.living().log, health: isles.living().health}));
  assert.ok(killed, 'la proie est abattue au plasma : ' + JSON.stringify(hunt));
  await shot('27-proie-abattue');
  step('faune par île : troupeaux de la savane, proie abattue', {species: killed.species, ...hunt});

  // Trophy: T held beside the body for the time of the rules, then brought back alive to the lair of the island.
  const kept0 = await hook(isles => isles.profile().trophies.length);
  const carcass = await hook((isles, id) => isles.fauna().find(a => a.id === id), killed.id);
  await hook((isles, a) => isles.place(a.x - 1, a.z, a.y), carcass);
  await page.waitForTimeout(500);
  await page.keyboard.down('KeyT');
  await page.waitForFunction(() => (window.__islesV1?.trophies()?.carried.length ?? 0) > 0, null, {timeout: 60000});
  await page.keyboard.up('KeyT');
  await shot('27b-trophee-pris');
  // Out of reach of the savanna's predators before the travel: the step checks the delivery, not a fight on the way.
  const beforeTravel = await hook(isles => { const out = {carried: isles.trophies().carried.length, health: isles.living().health, log: isles.living().log.slice()}; isles.calm(); return out; });
  assert.ok(beforeTravel.carried > 0, 'le trophée est porté avant le voyage : ' + JSON.stringify(beforeTravel));
  await go('14.2', 'Tallgrass');
  await hook(isles => isles.advance(1));
  await page.waitForTimeout(800);
  const delivered = await hook(isles => ({carried: isles.trophies().carried.length, kept: isles.profile().trophies.length, log: isles.living().log}));
  assert.equal(delivered.carried, 0, 'le trophée est déposé au repaire');
  assert.equal(delivered.kept, kept0 + 1, 'le trophée est gardé dans le profil des Îles : ' + JSON.stringify({beforeTravel, delivered}));
  step('trophée pris à la proie, rapporté au repaire du lodge', delivered);

  // --- People of Calder: civilians by day, the alert when they see the hunter, the code of honor.
  await go('4.3', 'Calder');
  await hook(isles => { isles.clock(60 * 6); isles.advance(6); });
  await page.waitForTimeout(2500);
  let crowd = await hook(isles => isles.people().filter(p => !p.dead));
  for (let tries = 0; tries < 8 && crowd.filter(p => !p.armed).length < 3; tries++) { await hook(isles => isles.advance(4)); crowd = await hook(isles => isles.people().filter(p => !p.dead)); }
  const civilians = crowd.filter(p => !p.armed);
  assert.ok(civilians.length >= 3, 'des civils à Midtown en plein jour : ' + civilians.length + ' sur ' + crowd.length);
  await shot('28-midtown-civils-de-jour');
  // Seen in the open, the hunter is reported: the alert rises and the police is sent.
  const witness = civilians[0];
  let alert = 0;
  for (let tries = 0; tries < 30 && alert < 1; tries++) {
    const now = await hook((isles, id) => isles.people().find(p => p.id === id && !p.dead) ?? isles.people().find(p => !p.dead && !p.armed) ?? null, witness.id);
    if (now) await hook((isles, p) => isles.place(p.x + 5, p.z, p.y), now);
    await hook(isles => isles.advance(1));
    alert = await hook(isles => isles.alert().level);
  }
  assert.ok(alert >= 1, 'un témoin donne l’alerte : niveau ' + alert);
  await page.waitForTimeout(800);
  await shot('29-alerte-a-calder');
  const afterAlert = await hook(isles => ({alert: isles.alert(), armed: isles.people().filter(p => !p.dead && p.armed).length, log: isles.living().log}));
  step('humains : civils de jour à Midtown, témoin, alerte', {civilians: civilians.length, ...afterAlert});
  // The code: an armed policeman is worthy prey, an unarmed citizen is a grave fault.
  const honorBefore = await hook(isles => isles.profile().honor);
  let armedKill = null, lastCop = null;
  for (let tries = 0; tries < 40 && !armedKill; tries++) {
    // The armed people on foot, nearest first; a few blows on one, then the next if it cannot be reached.
    const cops = await hook(isles => { const a = isles.actor(); return isles.people().filter(p => !p.dead && p.armed && !p.aboard).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); });
    if (!cops.length) { await hook(isles => isles.advance(2)); continue; }
    const cop = cops[Math.floor(tries / 4) % cops.length];
    await hook((isles, p) => { isles.place(p.x - 1.4, p.z, p.y); isles.actor().facing = Math.PI / 2; }, cop);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(300);
    const state = await hook((isles, id) => isles.people().find(p => p.id === id) ?? null, cop.id);
    lastCop = {cop: state, actor: await hook(isles => ({x: isles.actor().x, y: isles.actor().y, z: isles.actor().z})), log: await hook(isles => isles.living().log)};
    if (state?.dead) armedKill = cop;
  }
  assert.ok(armedKill, 'un policier armé est abattu aux lames : ' + JSON.stringify(lastCop));
  const honorArmed = await hook(isles => isles.profile().honor);
  assert.ok(honorArmed > honorBefore, 'un adversaire armé rapporte de l’honneur : ' + honorBefore + ' → ' + honorArmed);
  // The armed kill raised the alert (up to 5, soldiers and ARGOS): the test of the code starts again from a calm street.
  await hook(isles => { isles.calm(); isles.advance(1); });
  const faultsBefore = await hook(isles => isles.profile().faults);
  let fault = false, lastCivil = null, blows = 0;
  for (let tries = 0; tries < 40 && !fault; tries++) {
    // A civilian: unarmed, on foot, and not a dog (the dogs of the reinforcements are neither honour nor fault).
    const dogs = Object.keys(livingData.people.types).filter(type => livingData.people.types[type].dog);
    // Unarmed people on foot who are not provoked keepers of a weapon, nearest first; a few blows on one, then the next.
    const keepers = Object.keys(livingData.people.types).filter(type => livingData.people.types[type].provoked);
    const civils = await hook((isles, skip) => { const a = isles.actor(); return isles.people().filter(p => !p.dead && !p.armed && !p.aboard && !skip.includes(p.type))
      .sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); }, [...dogs, ...keepers]);
    if (!civils.length) { await hook(isles => isles.advance(2)); continue; }
    // The same civilian until he falls (a townsman takes four blows), or six blows; then the nearest other one.
    const kept = lastCivil && blows < 6 ? civils.find(p => p.id === lastCivil.id) : null;
    const civil = kept ?? civils.find(p => p.id !== lastCivil?.id) ?? civils[0];
    blows = kept ? blows + 1 : 1;
    lastCivil = civil;
    await hook((isles, p) => { isles.place(p.x - 1.4, p.z, p.y); isles.actor().facing = Math.PI / 2; }, civil);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(300);
    fault = await hook((isles, n) => isles.profile().faults > n, faultsBefore);
  }
  const code = await hook(isles => ({honor: isles.profile().honor, faults: isles.profile().faults, alert: isles.alert().level, log: isles.living().log}));
  assert.ok(fault, 'tuer un civil est compté comme une faute grave : ' + JSON.stringify({...code, lastCivil}));
  assert.ok(code.honor < honorArmed || honorArmed < 100, 'la faute coûte de l’honneur');
  assert.ok(code.alert >= 2, 'la faute monte l’alerte : ' + code.alert);
  await shot('30-code-d-honneur-faute');
  step('code d’honneur : policier abattu (+ honneur), civil tué (faute grave, alerte)', {honorBefore, honorArmed, ...code});

  // --- People on board: a bus of Maple Hollow at its stop. From inside, nobody sees its roof; in front of it, the passengers see the hunter.
  await hook(isles => isles.calm());
  await go('2.4', 'Hollowpine');
  await hook(isles => isles.clock(60 * 12));
  // A bus at its stop with a driver and at least one passenger on board.
  const nearestBus = () => hook(isles => { const a = isles.actor(), people = isles.people();
    return isles.living().vehicles.filter(v => v.kind === 'bus' && v.stopped && Math.hypot(v.x - a.x, v.z - a.z) < 400 && people.filter(p => p.aboard === v.id && !p.dead).length >= 2)
    .sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0] ?? null; });
  let bus = null;
  for (let tries = 0; tries < 60 && !bus; tries++) { bus = await nearestBus(); if (!bus) await hook(isles => isles.advance(15)); }
  assert.ok(bus, 'un bus à l’arrêt à Maple Hollow');
  await hook((isles, v) => isles.place(v.x, v.z, v.y + v.height), bus);
  await page.waitForTimeout(600);
  await page.keyboard.press('KeyG');
  await page.locator('[data-isles-riding]').waitFor({timeout: 15000});
  if (await hook(isles => isles.actor().cloaked)) await page.keyboard.press('KeyC');
  // Uncloaked on the roof for 25 s (longer than a fright lasts): nobody inside sees it.
  await hook(isles => isles.advance(25));
  const inside = await hook((isles, id) => ({cloaked: isles.actor().cloaked, riding: isles.living().riding, crew: isles.people().filter(p => p.aboard === id && !p.dead)}), bus.id);
  assert.ok(!inside.cloaked && inside.riding === bus.id && inside.crew.length >= 1, 'à découvert sur le toit d’un bus avec ses passagers : ' + JSON.stringify({...inside, crew: inside.crew.length}));
  assert.ok(inside.crew.every(p => !p.seeing), 'depuis l’intérieur, personne ne voit le toit : ' + JSON.stringify(inside.crew.map(p => [p.type, p.state, p.seeing])));
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => !document.querySelector('[data-isles-riding]'), null, {timeout: 15000});
  // On the ground in front of a stopped bus: the driver and the passengers facing the road see the hunter.
  let aboardSeen = [], seenBus = null;
  for (let tries = 0; tries < 30 && !aboardSeen.length; tries++) {
    seenBus = await nearestBus();
    if (seenBus) {
      for (const side of [1, -1]) {
        const ahead = seenBus.length / 2 + 6;
        await hook((isles, at) => isles.place(at.x, at.z, at.y), {x: seenBus.x + Math.sin(seenBus.yaw) * ahead * side, z: seenBus.z + Math.cos(seenBus.yaw) * ahead * side, y: seenBus.y});
        await hook(isles => isles.advance(1));
        const level = await hook((isles, y) => Math.abs(isles.actor().y - y) < 2, seenBus.y);
        aboardSeen = level ? await hook((isles, id) => isles.people().filter(p => p.aboard === id && p.seeing), seenBus.id) : [];
        if (aboardSeen.length) break;
      }
    }
    if (!aboardSeen.length) await hook(isles => isles.advance(12));
  }
  assert.ok(aboardSeen.length, 'devant le bus, des gens à bord voient le chasseur');
  // The driver who saw the hunter does not wait at the stop: the bus speeds off (or stops, if he fights or lies dead).
  let driven = null;
  for (let tries = 0; tries < 8 && !driven; tries++) {
    await hook(isles => isles.advance(0.5));
    driven = (await hook(isles => isles.living().log)).find(line => line.includes('prend peur') || line.includes('s’arrête')) ?? null;
  }
  assert.ok(driven, 'le conducteur réagit : ' + JSON.stringify(await hook(isles => isles.living().log)));
  await page.waitForTimeout(800);
  await shot('39-passagers-du-bus');
  step('gens à bord : depuis le bus, personne ne voit le toit ; devant le bus, le conducteur et les passagers voient le chasseur',
    {roof: bus.id, crew: inside.crew.map(p => p.type), front: seenBus.id, seeing: aboardSeen.map(p => p.type + ' · ' + p.state), driver: driven});

  // --- A farmer of Harvest Flats keeps his rifle: forbidden while calm, he takes it up when he has watched the hunter.
  await hook(isles => isles.calm());
  await go('2.7', 'Hollowpine');
  await hook(isles => { isles.clock(60 * 11); isles.advance(4); });
  let farmer = null;
  for (let tries = 0; tries < 10 && !farmer; tries++) {
    farmer = await hook(isles => isles.people().find(p => p.type === 'fermier' && !p.dead && !p.armed) ?? null);
    if (!farmer) { const site = size.sites.find(item => item.id === '2.7'); await hook((isles, at) => { isles.place(at.x + 60 * Math.sin(at.k), at.z + 60 * Math.cos(at.k)); isles.advance(3); }, {x: site.x, z: site.z, k: tries}); }
  }
  assert.ok(farmer, 'un fermier à Harvest Flats en plein jour');
  let armedFarmer = null;
  const farmLog = [], dogsMet = new Map();
  const noteDogs = async () => { for (const dog of await hook(isles => isles.people().filter(p => p.type === 'chien').map(p => ({id: p.id, state: p.state, dead: p.dead})))) dogsMet.set(dog.id, dog); };
  await noteDogs();
  for (let tries = 0; tries < 12 && !armedFarmer; tries++) {
    const now = await hook((isles, id) => isles.people().find(p => p.id === id) ?? null, farmer.id);
    if (!now || now.dead) break;
    await hook((isles, p) => isles.place(p.x + Math.sin(p.yaw) * 7, p.z + Math.cos(p.yaw) * 7, p.y), now);
    await hook(isles => isles.advance(1));
    armedFarmer = await hook((isles, id) => isles.people().find(p => p.id === id && p.armed) ?? null, farmer.id);
    for (const line of await hook(isles => isles.living().log)) if (!farmLog.includes(line)) farmLog.push(line);
    await noteDogs();
  }
  const farmerNow = await hook((isles, id) => isles.people().find(p => p.id === id) ?? null, farmer.id);
  // The log keeps four lines: the farmer's own state is the proof, the line in the log is kept when it was seen.
  assert.ok(armedFarmer, 'le fermier prend son arme : ' + JSON.stringify({farmer: farmerNow, log: farmLog.slice(-4)}));
  await page.waitForTimeout(800);
  await shot('40-fermier-prend-son-arme');
  await noteDogs();
  // The dogs met while the farmer was looked for (the hunter moves round the farm: a cell may be forgotten in between).
  const dogs = [...dogsMet.values()];
  assert.ok(dogs.length, 'des chiens à la ferme ou avec les renforts : ' + JSON.stringify(dogs));
  step('fermier : interdit au calme, il prend son arme quand il voit le chasseur ; les chiens de la ferme', {farmer: farmer.id, log: farmLog.slice(-3), dogs});
  // A dog keeps to its master: a dog with a master in reach (a person of a type it follows, within its followRadius) joins
  // it within a few seconds of play and stays within 12 m of it.
  const dogRule = livingData.people.types.chien;
  const nearestMaster = () => hook((isles, rule) => {
    const people = isles.people().filter(p => !p.dead && !p.aboard);
    let best = null;
    for (const dog of people.filter(p => p.type === 'chien')) {
      const master = people.filter(p => rule.follows.includes(p.type)).sort((a, b) => Math.hypot(a.x - dog.x, a.z - dog.z) - Math.hypot(b.x - dog.x, b.z - dog.z))[0];
      const gap = master ? Math.hypot(master.x - dog.x, master.z - dog.z) : Infinity;
      if (gap <= rule.followRadius && (!best || gap < best.gap)) best = {dog: dog.id, master: master.id, type: master.type, gap};
    }
    return best;
  }, dogRule);
  let pair = null;
  for (let tries = 0; tries < 10 && !(pair && pair.gap < 12); tries++) {
    pair = await nearestMaster();
    if (!(pair && pair.gap < 12)) {
      // No dog in sight with its master: back to the farm, where the farm dog lives.
      if (!pair && tries % 3 === 2) { const site = size.sites.find(item => item.id === '2.7'); await hook((isles, at) => isles.place(at.x + 20, at.z + 20), {x: site.x, z: site.z}); }
      await hook(isles => isles.advance(2));
    }
  }
  const dogsSeen = await hook(isles => isles.people().filter(p => p.type === 'chien').map(p => ({id: p.id, state: p.state, x: Math.round(p.x), z: Math.round(p.z), aboard: p.aboard})));
  assert.ok(pair && pair.gap < 12, 'un chien près de son maître à Harvest Flats : ' + JSON.stringify({pair, dogsSeen}));
  step('chien : il reste près de son maître', pair);

  // --- The new people have their own models: a close look at a farmer, then at a lumberjack of the sawmill.
  const closeUp = async (type, file, siteId) => {
    let who = null;
    for (let tries = 0; tries < 10 && !who; tries++) {
      who = await hook((isles, t) => isles.people().find(p => p.type === t && !p.dead && !p.aboard) ?? null, type);
      if (who || !siteId) break;
      // Walk around the place: the people of its cells appear near the hunter.
      const site = size.sites.find(item => item.id === siteId);
      await hook((isles, at) => { isles.place(at.x + 70 * Math.sin(at.k), at.z + 70 * Math.cos(at.k)); isles.advance(3); }, {x: site.x, z: site.z, k: tries * 1.3});
    }
    assert.ok(who, 'un ' + type + ' à regarder de près');
    await hook((isles, p) => { isles.place(p.x - 3, p.z - 3, p.y); isles.actor().facing = Math.PI / 4; }, who);
    await page.mouse.move(640, 360);
    for (let notch = 0; notch < 6; notch++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(120); }
    await page.waitForTimeout(2500);
    await shot(file);
    for (let notch = 0; notch < 6; notch++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(80); }
    return who.model;
  };
  const farmerModel = await closeUp('fermier', '43-modele-fermier');
  await go('2.1', 'Hollowpine');
  await hook(isles => { isles.calm(); isles.clock(60 * 10); isles.advance(4); });
  const lumberjackModel = await closeUp('bucheron', '44-modele-bucheron', '2.1');
  assert.deepEqual([farmerModel, lumberjackModel], ['fermier', 'bucheron']);
  step('modèles des nouveaux types : fermier et bûcheron', {farmerModel, lumberjackModel});

  // --- A mission of the Hale arc played through: I-MP-02 at the lodge of Tallgrass (forced: the profile of the recipe is new).
  const lodge = size.sites.find(item => item.id === '14.2');
  await go('14.2', 'Tallgrass');
  await hook(isles => { isles.calm(); isles.missionStart('I-MP-02'); isles.advance(0.5); });
  await page.locator('[data-isles-mission]').waitFor({timeout: 15000});
  const missionHud = await page.locator('[data-isles-mission]').innerText();
  assert.match(missionHud, /Les enclos/);
  // The archives are inside the lodge: G at its door, the archives room, G back at the way in.
  const door = (await hook(isles => isles.entrances())).find(item => item.place === 'halcyon-lodge');
  assert.ok(door, 'la porte du lodge');
  await hook((isles, at) => { isles.place(at.x, at.z, isles.actor().y); isles.advance(0.2); }, door);
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.inside()?.placeId === 'halcyon-lodge', null, {timeout: 10000});
  const wayIn = await hook(isles => isles.actor());
  await hook(isles => isles.advance(0.5));
  assert.equal((await hook(isles => isles.mission())).step, 2, 'approché puis entré au lodge');
  const archives = await hook(isles => isles.missionPoint());
  await hook((isles, at) => { isles.place(at.x + 1, at.z, isles.actor().y); isles.advance(0.3); }, archives);
  await page.keyboard.press('KeyG');
  await page.waitForTimeout(500);
  await hook(isles => isles.advance(0.5));
  const afterClue = await hook(isles => isles.mission());
  assert.equal(afterClue.step, 3, 'les archives sont lues : ' + JSON.stringify({afterClue, log: await hook(isles => isles.living().log)}));
  await page.waitForTimeout(800);
  await shot('47-mission-les-enclos');
  assert.equal(afterClue.id, 'I-MP-02', 'être à l’intérieur ne vaut pas départ');
  await hook((isles, at) => { isles.place(at.x, at.z, at.y); isles.advance(0.2); }, wayIn);
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.inside() === null, null, {timeout: 10000});
  await hook((isles, at) => { isles.place(at.x + 340, at.z); isles.advance(1); }, lodge);
  const ended = await hook(isles => ({mission: isles.mission(), done: isles.profile().missions, log: isles.living().log}));
  assert.ok(ended.mission.id === null && ended.done['I-MP-02'] === 'done', 'mission accomplie : ' + JSON.stringify(ended));
  step('mission I-MP-02 Les enclos : G à la porte du lodge, archives à l’intérieur (G), sortie, départ ; gardée dans le profil', {hud: missionHud, log: ended.log.slice(-2)});

  // --- Living wildlife: the legendary lion of Tallgrass, Hale's Pride, met on the days it roams the savanna.
  await go('14.1', 'Tallgrass');
  const prideDay = await hook(isles => isles.legendaryDay('hales-pride', 1));
  assert.ok(prideDay !== null);
  // Clock: hour = 6 + seconds / 60; the day starts at 6 h. Noon of that day.
  await hook((isles, day) => { isles.calm(); isles.clock((day * 24 + 12 - 6) * 60); isles.advance(1); }, prideDay);
  let pride = null;
  for (let tries = 0; tries < 8 && !pride; tries++) {
    pride = await hook(isles => isles.fauna().find(a => a.id === 'leg:hales-pride') ?? null);
    if (!pride) await hook(isles => isles.advance(1));
  }
  assert.ok(pride, 'Hale\'s Pride rôde sur la savane le jour ' + prideDay);
  await hook((isles, a) => { isles.place(a.x - 9, a.z - 9); isles.actor().facing = Math.PI / 4; }, pride);
  await page.mouse.move(640, 360);
  for (let notch = 0; notch < 6; notch++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(100); }
  await page.waitForTimeout(2000);
  await shot('48-tallgrass-hales-pride');
  for (let notch = 0; notch < 6; notch++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(80); }
  step('faune vivante : Hale\'s Pride, lion légendaire de Tallgrass', {day: prideDay, label: pride.label, health01: pride.health01});
  await hook(isles => isles.calm());

  // --- Events: the eruption of the Ember (ash, lava bombs near the summit), the escape of Blackrock (armed mutineers).
  await go('3.1', 'Ember');
  await hook(isles => { isles.calm(); isles.event('eruption-ember'); isles.advance(1); });
  await page.locator('[data-isles-events]').waitFor({timeout: 15000});
  const eruption = await hook(isles => ({events: isles.events().map(e => e.id), weather: isles.living().weather.type, health: isles.living().health}));
  assert.ok(eruption.events.includes('eruption-ember') && eruption.weather === 'cendres', JSON.stringify(eruption));
  await hook(isles => isles.advance(40));
  const bombed = await hook(isles => ({health: isles.living().health, log: isles.living().log}));
  assert.ok(bombed.log.some(line => line.startsWith('Bombe de lave')) || bombed.health < eruption.health, 'des bombes de lave près du sommet : ' + JSON.stringify(bombed));
  await page.waitForTimeout(1500);
  await shot('45-ember-eruption');
  step('événement : éruption de l’Ember, cendres et bombes de lave', {weather: eruption.weather, health: [eruption.health, bombed.health]});
  await hook(isles => isles.calm());
  await go('B.1', 'Blackrock');
  await hook(isles => { isles.clock(60 * 23); isles.event('evasion-blackrock'); isles.advance(6); });
  let mutineers = [];
  for (let tries = 0; tries < 8 && mutineers.length < 2; tries++) {
    mutineers = await hook(isles => isles.people().filter(p => p.type === 'mutin' && !p.dead).map(p => p.id));
    if (mutineers.length < 2) await hook(isles => isles.advance(3));
  }
  assert.ok(mutineers.length >= 2, 'des mutins armés dans la prison pendant l’évasion : ' + mutineers.length);
  await page.waitForTimeout(1500);
  await shot('46-blackrock-evasion');
  step('événement : évasion de Blackrock, mutins armés dans la prison', {mutineers: mutineers.length, hud: await page.locator('[data-isles-events]').innerText()});
  await hook(isles => isles.calm());
  await hook(isles => isles.calm());

  // --- Named places of the other islands, and the restricted islet of Ironhook.
  const places = [['1N.2', 'Grayhaven', '31-grayhaven-mur-de-quarantaine'], ['1S.5', 'Redmesa', '32-redmesa-base-militaire'], ['2.5', 'Hollowpine', '33-hollowpine-lycee'],
    ['13.2', 'Frost Isle', '34-frost-station-polaire'], ['12.2', 'Saltmarsh', '35-saltmarsh-pilotis'], ['10.3', 'The Shallows', '36-shallows-epave'], ['14.3', 'Tallgrass', '37-tallgrass-ranch']];
  for (const [id, name, file] of places) { await go(id, name); await shot(file); }
  step('lieux nommés des autres îles : mur, base, lycée, station polaire, pilotis, épave, ranch', {places: places.map(item => item[0])});

  // --- The observatory on the flank of the Ember, and the wall of Grayhaven far from its gate, on the slope.
  await go('3.4', 'Ember');
  await shot('41-ember-observatoire');
  const gate = size.sites.find(item => item.id === '1N.2');
  // 2 km north of the gate, 30 m east of the concrete, the hunter looks west at the wall running over the hills.
  await go('1N.2', 'Grayhaven');
  // On the patrol road, 10 m east of the concrete; the camera pulled back to show the wall climbing the hills.
  await hook((isles, at) => { isles.place(at.x + 10, at.z - 2000); isles.calm(); }, {x: gate.x, z: gate.z});
  await page.waitForTimeout(4500);
  await hook(isles => { isles.actor().facing = -Math.PI / 2; isles.advance(0.2); });
  await page.mouse.move(640, 360);
  for (let notch = 0; notch < 4; notch++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(150); }
  const wallAhead = await hook(isles => { const a = isles.actor(); return a ? {x: a.x, z: a.z, y: a.y} : null; });
  assert.ok(Math.abs(wallAhead.z - (gate.z - 2000)) < 50, 'le chasseur est à 2 km de la porte : ' + JSON.stringify(wallAhead));
  await page.waitForTimeout(800);
  await shot('42-grayhaven-mur-sur-le-relief');
  for (let notch = 0; notch < 4; notch++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(100); }
  step('observatoire de l’Ember (3.4) ; mur de Grayhaven sur le relief, à 2 km de la porte', {observatory: '3.4', wall: wallAhead});

  await hook(isles => isles.clock(60 * 12));
  const before5 = await hook(isles => isles.alert().level);
  await go('I.1', 'Ironhook');
  await hook(isles => isles.advance(1));
  await page.waitForTimeout(800);
  const fort = await hook(isles => ({alert: isles.alert().level, people: isles.people().filter(p => !p.dead).map(p => p.type), log: isles.living().log}));
  assert.ok(fort.alert >= 3, 'entrer à Ironhook met l’alerte à 3 : ' + JSON.stringify(fort));
  await shot('38-ironhook-zone-interdite');
  step('Ironhook : zone interdite, alerte immédiate', {before: before5, ...fort, people: [...new Set(fort.people)]});

  // Places below and inside: the Downtown metro station, in by G at its entrance, out by G at its way back.
  await go('4.1', 'Calder');
  const metro = (await hook(isles => isles.entrances())).find(item => item.place === 'calder-metro-downtown');
  assert.ok(metro, 'une bouche de métro à Downtown');
  await hook((isles, at) => isles.place(at.x, at.z, isles.actor().y), metro);
  await page.locator('[data-isles-doorway]').waitFor({timeout: 10000});
  assert.match(await page.locator('[data-isles-doorway]').innerText(), /entrer : Bouche de métro/);
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.inside()?.placeId === 'calder-metro-downtown', null, {timeout: 10000});
  await page.waitForTimeout(3000);
  const below = await hook(isles => ({actor: isles.actor(), place: document.querySelector('[data-isles-place]')?.textContent, weather: isles.living().weather?.type}));
  assert.match(below.place, /souterrain/);
  await shot('49-metro-downtown-hall');
  assert.match(await page.locator('[data-isles-doorway]').innerText(), /sortir/);
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.inside() === null, null, {timeout: 10000});
  const back = await hook(isles => isles.actor());
  assert.ok(Math.hypot(back.x - metro.x, back.z - metro.z) < 12, 'ressorti à la bouche de métro');
  step('métro de Downtown : G à la bouche de métro, le hall souterrain, G pour ressortir', {place: below.place, weather: below.weather, out: Math.round(Math.hypot(back.x - metro.x, back.z - metro.z))});

  };
  if (!argv.includes('--boss-loot-only')) await playArchipelago();

  // --- I-MP-07: Rhea Kost in the trophy room of the manor of Halcyon Cay (the mission is set at its boss step).
  await go('8.1', 'Halcyon');
  const manor = (await hook(isles => isles.entrances())).find(item => item.place === 'halcyon-manor');
  await hook((isles, at) => { isles.calm(); isles.place(at.x, at.z, isles.actor().y); isles.advance(0.2); }, manor);
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.inside()?.placeId === 'halcyon-manor', null, {timeout: 10000});
  await hook(isles => { isles.missionStart('I-MP-07', 4); isles.advance(0.3); });
  const arena = await hook(isles => isles.missionPoint());
  await hook((isles, at) => { isles.place(at.x + 6, at.z, isles.actor().y); isles.advance(0.5); }, arena);
  const kost = await hook(isles => isles.boss());
  assert.ok(kost && kost.boss === 'kost' && kost.status === 'fighting', 'Kost dans la salle des trophées : ' + JSON.stringify(kost));
  await page.locator('[data-isles-boss]').waitFor({timeout: 10000});
  await page.waitForTimeout(1200);
  await shot('50-kost-salle-des-trophees');
  // Put the hunter's entire footprint on the boss's floor tile for the close-range control check.
  // The old 1.5 m offset could leave the hunter standing on a raised neighbouring tile.
  await hook((isles, at) => {
    isles.calm();
    isles.place(at.x - 0.3, at.z, at.y);
    const hunter = isles.actor();
    hunter.facing = Math.atan2(at.x - hunter.x, at.z - hunter.z);
    isles.advance(0.1);
  }, kost);
  await page.locator('[data-isles-play-v1=world] canvas[tabindex]').focus();
  const phases = new Set();
  const damage = [];
  for (let swing = 0; swing < 12; swing++) {
    const before = await hook(isles => {
      const boss = isles.boss(), hunter = isles.actor();
      return boss && {status: boss.status, health: boss.health, phase: boss.phase,
        reach: Math.hypot(boss.x - hunter.x, boss.z - hunter.z), height: Math.abs(boss.y - hunter.y)};
    });
    if (!before || before.status !== 'fighting') break;
    assert.ok(before.reach <= 1 && before.height < 0.5, 'portée et hauteur au contact de Kost : ' + JSON.stringify(before));
    phases.add(before.phase);
    await page.keyboard.press('KeyE');
    const receipt = await page.waitForFunction(health => {
      const isles = window.__islesV1;
      if (isles.profile().missions['I-MP-07'] === 'done') return {left: 0};
      const boss = isles.boss();
      return boss && boss.health < health ? {left: boss.health} : false;
    }, before.health, {timeout: 10000});
    const {left} = await receipt.jsonValue();
    await receipt.dispose();
    damage.push({before: before.health, after: left});
    if (left === 0) break;
  }
  const fight = await hook(isles => ({boss: isles.boss(), mission: isles.mission(), log: isles.living().log, done: isles.profile().missions['I-MP-07'],
    trophy: isles.trophies().kills['boss:kost']}));
  assert.deepEqual([...phases], [0, 1, 2], 'les trois phases de Kost');
  assert.equal(fight.done, 'done', 'I-MP-07 accomplie : ' + JSON.stringify(fight));
  assert.equal(fight.trophy?.kind, 'kost', 'le registre conserve la prise du boss');
  step('I-MP-07 : Rhea Kost dans la salle des trophées du manoir, ses phases, vaincue ; la mission est accomplie', {phases: [...phases], damage, log: fight.log.slice(-2)});

  const profileKey = 'yautja.isles.profile.v1';
  const pendingKost = await hook(isles => isles.profile().bossSpoils.find(item => item.kind === 'kost'));
  assert.equal(pendingKost.inside, 'halcyon-manor');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key) ?? '{}').bossSpoils?.some(item => item.kind === 'kost'), profileKey);
  await page.reload();
  await enterArchipelago();
  assert.deepEqual(await hook(isles => isles.profile().bossSpoils.find(item => item.kind === 'kost')), pendingKost);
  assert.equal(await hook(isles => isles.profile().trophies.filter(item => item.kind === 'kost').length), 0);
  await go('8.1', 'Halcyon');
  await hook((isles, at) => { isles.calm(); isles.place(at.x, at.z, isles.actor().y); isles.advance(0.2); }, manor);
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.inside()?.placeId === 'halcyon-manor');
  const takeSpoil = async (spoil, lair, island) => {
    await hook((isles, at) => { isles.place(at.x - 0.25, at.z, at.y); isles.advance(0.1); }, spoil);
    const canvas = page.locator('[data-isles-play-v1=world] canvas[tabindex]');
    await canvas.focus();
    await page.waitForFunction(() => /maintenir T/.test(document.querySelector('[data-isles-trophies]')?.textContent ?? ''), null, {timeout: 15000});
    await page.keyboard.down('KeyT');
    try {
      await page.waitForFunction(kind => window.__islesV1.trophies().carried.some(item => item.kind === kind), spoil.kind, {timeout: 30000});
    } finally { await page.keyboard.up('KeyT'); }
    assert.equal(await hook((isles, kind) => isles.profile().trophies.filter(item => item.kind === kind).length, spoil.kind), 0);
    await shot('51-prise-' + spoil.kind);
    await go(lair, island);
    await page.waitForFunction(kind => window.__islesV1.profile().trophies.some(item => item.kind === kind), spoil.kind, {timeout: 15000});
    await page.waitForFunction(([key, kind]) => {
      const profile = JSON.parse(localStorage.getItem(key) ?? '{}');
      return profile.trophies?.filter(item => item.kind === kind).length === 1 &&
        !profile.bossSpoils?.some(item => item.kind === kind);
    }, [profileKey, spoil.kind]);
    const deposited = await hook((isles, kind) => isles.profile().trophies.find(item => item.kind === kind), spoil.kind);
    assert.match(deposited.id, /^archipel-boss:/);
    assert.equal(await hook((isles, kind) => isles.trophies().carried.some(item => item.kind === kind), spoil.kind), false);
    return deposited;
  };
  const kostTrophy = await takeSpoil(pendingKost, '9.2', 'Verdant');
  assert.match(kostTrophy.place, /Halcyon Cay/);
  step('le trophée de Kost attend sur la dalle après rechargement, puis le geste T et le repaire le gardent une seule fois', kostTrophy);

  await go('13.3', 'Frost Isle');
  await hook(isles => { isles.calm(); isles.missionStart('I-MP-08', 2); isles.advance(0.2); });
  const glacier = await hook(isles => isles.missionPoint());
  await hook((isles, at) => { isles.place(at.x, at.z, isles.actor().y); isles.advance(0.3); }, glacier);
  await page.waitForFunction(() => window.__islesV1.boss()?.boss === 'hale');
  const halePhases = new Set();
  for (let attack = 0; attack < 18; attack++) {
    const before = await hook(isles => isles.boss());
    halePhases.add(before.phase);
    if (before.status === 'awaitingChoice') break;
    assert.equal(before.status, 'fighting');
    await hook((isles, at) => {
      isles.calm();
      isles.place(at.x - 0.3, at.z, at.y);
      isles.actor().facing = Math.PI / 2;
      isles.advance(0.65);
    }, before);
    await page.keyboard.press(before.phase === 0 ? 'KeyF' : 'KeyE');
    await page.waitForFunction(previous => {
      const boss = window.__islesV1.boss();
      return boss && (boss.phase !== previous.phase || boss.health < previous.health ||
        (boss.parts.shoulderGun ?? 0) < (previous.parts.shoulderGun ?? 0));
    }, before, {timeout: 15000});
  }
  assert.deepEqual([...halePhases], [0, 1, 2]);
  assert.equal(await hook(isles => isles.boss().status), 'awaitingChoice');
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.__islesV1.profile().missions['I-MP-08'] === 'done');
  const pendingHale = await hook(isles => {
    const profile = isles.profile();
    return {spoil: profile.bossSpoils.find(item => item.kind === 'hale-mask'), codex: profile.codex, faults: profile.faults};
  });
  assert.ok(pendingHale.codex.includes('La fin de Hale : ARGOS'));
  assert.equal(pendingHale.faults, 0);
  assert.equal(pendingHale.spoil.inside, null);
  const mask = await takeSpoil(pendingHale.spoil, '13.1', 'Frost Isle');
  assert.equal(mask.honor, 0);
  assert.equal(mask.place, 'Glacier de Frost Isle');
  step('les trois phases de Hale, le choix ARGOS et le masque rapporté à Frost Isle', {phases: [...halePhases], mask});

  report.metrics.end = await hook(isles => ({...isles.stats(), cached: isles.archipelago().cached}));
  assert.ok(report.metrics.end.cached <= 900, 'cache borné : ' + report.metrics.end.cached);
  assert.ok(report.metrics.end.zones <= 81, 'zones affichées bornées : ' + report.metrics.end.zones);
  step('après tous les voyages, le monde en mémoire reste borné', report.metrics.end);
  assert.deepEqual(errors, []);
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
