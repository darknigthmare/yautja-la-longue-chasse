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
// Only the largest canvas (the world) stays: the panels that hold a small canvas (the minimap) used to leave their dark
// box on the capture, empty, since their text was hidden but not their background.
const cleanShot = async name => {
  await page.evaluate(() => {
    const world = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const keep = new Set(); for (let node = world; node; node = node.parentElement) keep.add(node);
    for (const node of document.body.querySelectorAll('*')) {
      if (keep.has(node)) { if (node !== world) { node.dataset.qaVeil = node.style.cssText; node.style.background = 'transparent'; node.style.boxShadow = 'none'; node.style.borderColor = 'transparent'; } }
      else if (!node.closest('[data-qa-hidden]') && node.parentElement && keep.has(node.parentElement)) { node.dataset.qaHidden = node.style.visibility; node.style.visibility = 'hidden'; }
    }
  });
  await shot(name);
  await page.evaluate(() => {
    for (const node of document.querySelectorAll('[data-qa-veil]')) { node.style.cssText = node.dataset.qaVeil; delete node.dataset.qaVeil; }
    for (const node of document.querySelectorAll('[data-qa-hidden]')) { node.style.visibility = node.dataset.qaHidden; delete node.dataset.qaHidden; }
  });
};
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
  if (!hunting) {
    // Rare to meet: the chase is started by the QA hook beside the hunter, then seen from afar.
    for (const island of islands) {
      for (const spot of sitesOf(island).slice(0, 3)) {
        await travel(spot.x, spot.z, 2500);
        await hook(isles => { isles.setHour(10); isles.calm(); isles.advance(5); });
        const forced = await hook(isles => isles.forceChase(220));
        if (!forced) continue;
        await hook(isles => isles.advance(0.5));
        await besideAnimal(forced.predator, -12, 12);
        await page.waitForTimeout(400);
        const now = await hook((isles, id) => isles.vie().animals.find(a => a.id === id), forced.predator);
        hunting = {island, ...forced, prey: now?.prey ?? null, forced: true};
        await cleanShot('faune-chasse-' + island.toLowerCase().replace(/\W+/g, '-') + '-' + forced.species);
        step('un prédateur en chasse (forcée par crochet QA)', hunting);
        break;
      }
      if (hunting) break;
    }
    if (!hunting) step('aucun prédateur en chasse, même forcée');
  }
  const vie = await hook(isles => isles.vie());
  report.metrics.tracks = {count: vie.tracks, days: vie.days};
  step('pistes laissées par les animaux', {tracks: vie.tracks});
}

/** Ville : les voitures de Calder roulent à droite (vérifié sur l'écran), les feux, les habitants nommés, les bateaux. */
async function town() {
  // Une petite ville aux immeubles bas (Calder 4.1 a des tours qui cachent la rue), puis Calder pour les chiffres.
  const small = size.sites.find(item => item.stamp === 'town') ?? site('4.1');
  await travel(small.x, small.z, 4000);
  await hook(isles => isles.setHour(17));
  await hook(isles => { isles.calm(); isles.advance(25); });
  await page.waitForTimeout(800);
  let road = await hook(isles => isles.road());
  step('fenêtre de rues lue autour du chasseur', {site: small.id, segments: road.segments, oblique: road.oblique, vehicles: road.vehicles.length, signals: road.signals.length});
  assert.ok(road.segments > 0 && road.vehicles.length > 0, 'des voitures en ville');
  // Sur l'écran : pour deux voitures qui se croisent dans la même rue, celle d'en face passe à gauche de chacune.
  let pairs = 0, right = 0, best = null;
  for (let attempt = 0; attempt < 12 && pairs < 3; attempt++) {
    const moving = road.vehicles.filter(v => v.speed > 1 && !v.parked);
    for (const a of moving) for (const b of moving) {
      if (a.id >= b.id || Math.cos(a.yaw - b.yaw) > -0.95) continue;
      const ax = Math.sin(a.yaw), az = Math.cos(a.yaw), along = (b.x - a.x) * ax + (b.z - a.z) * az, across = Math.abs((b.x - a.x) * az - (b.z - a.z) * ax);
      if (across > 9 || across < 1.5 || Math.abs(along) > 30) continue;
      // Le chasseur se pose sur le trottoir, à côté de la paire, pour qu'elle soit dans le champ.
      await hook((isles, v) => { isles.place(v.x - Math.cos(v.yaw) * 5, v.z + Math.sin(v.yaw) * 5); isles.calm(); }, a);
      await page.waitForTimeout(250);
      const screen = await hook((isles, arg) => [isles.project(arg.a.x, arg.a.y + 0.8, arg.a.z), isles.project(arg.a.x + Math.sin(arg.a.yaw) * 3, arg.a.y + 0.8, arg.a.z + Math.cos(arg.a.yaw) * 3),
        isles.project(arg.b.x, arg.b.y + 0.8, arg.b.z)], {a, b});
      if (!screen.every(point => point.visible)) continue;
      const fx = screen[1].x - screen[0].x, fy = screen[1].y - screen[0].y, ox = screen[2].x - screen[0].x, oy = screen[2].y - screen[0].y;
      pairs++; if (ox * -fy + oy * fx < 0) right++; // l'autre à gauche à l'écran (y vers le bas) : on roule à droite
      if (!best) { best = {a, b}; await cleanShot('ville-01-' + small.id + '-circulation'); }
      break;
    }
    if (pairs >= 3) break;
    await hook(isles => isles.advance(4));
    road = await hook(isles => isles.road());
  }
  if (!best) { const v = road.vehicles[0]; await hook((isles, at) => { isles.place(at.x - Math.cos(at.yaw) * 5, at.z + Math.sin(at.yaw) * 5); isles.calm(); }, v); await page.waitForTimeout(600); await cleanShot('ville-01-' + small.id + '-circulation'); }
  // What stands in the frame: the grounds and props around the hunter, and the vehicles near (parked or driving).
  const frame = await hook(isles => { const a = isles.actor(), kinds = {}, props = {};
    for (let dz = -40; dz <= 40; dz += 2) for (let dx = -40; dx <= 40; dx += 2) { const g = isles.ground(a.x + dx, a.z + dz); if (!g) continue; kinds[g.kind] = (kinds[g.kind] ?? 0) + 1; if (g.prop) props[g.prop] = (props[g.prop] ?? 0) + 1; }
    const near = isles.road().vehicles.filter(v => Math.hypot(v.x - a.x, v.z - a.z) < 40).map(v => ({id: v.id, kind: v.kind, parked: v.parked, speed: Math.round(v.speed), dx: Math.round(v.x - a.x), dz: Math.round(v.z - a.z)}));
    return {x: a.x, z: a.z, kinds, props, near}; });
  report.metrics.townFrame = frame;
  // The open yard of the town is a marked car park (mark 5): the hunter beside the widest one in reach.
  const yard = await hook(isles => { const a = isles.actor(); let best = null;
    for (let dz = -80; dz <= 80; dz += 4) for (let dx = -80; dx <= 80; dx += 4) { const g = isles.ground(a.x + dx, a.z + dz); if (g?.mark !== 5) continue;
      let n = 0; for (let k = -8; k <= 8; k += 2) for (let m = -8; m <= 8; m += 2) if (isles.ground(a.x + dx + k, a.z + dz + m)?.mark === 5) n++;
      if (!best || n > best.n) best = {x: a.x + dx, z: a.z + dz, n}; }
    return best; });
  assert.ok(yard, 'un parking marqué dans la ville');
  await hook((isles, at) => { isles.place(at.x, at.z); isles.calm(); }, yard);
  await page.waitForTimeout(1500);
  await cleanShot('ville-03-' + small.id + '-parking');
  report.metrics.carPark = yard;
  step('parking marqué de la ville', yard);
  report.metrics.road = {pairs, keepRight: right, segments: road.segments, oblique: road.oblique, vehicles: road.vehicles.length, signals: road.signals.length,
    lights: road.signals.reduce((count, head) => ({...count, [head.light]: (count[head.light] ?? 0) + 1}), {})};
  step('sens de circulation à l’écran', {paires: pairs, adroite: right});
  if (pairs) assert.equal(right, pairs, 'chaque voiture croise l’autre sur sa gauche');
  // Calder : la grande grille, ses feux et ses routes en biais, le soir.
  const downtown = site('4.1');
  await travel(downtown.x, downtown.z, 4000);
  await hook(isles => { isles.calm(); isles.advance(25); });
  road = await hook(isles => isles.road());
  report.metrics.calder = {segments: road.segments, oblique: road.oblique, vehicles: road.vehicles.length, signals: road.signals.length,
    lights: road.signals.reduce((count, head) => ({...count, [head.light]: (count[head.light] ?? 0) + 1}), {}), bound: road.residents, lines: road.lines};
  step('Calder', report.metrics.calder);
  await hook(isles => isles.calm());
  await page.waitForTimeout(400);
  await shot('ville-02-calder-hud-habitants');
  report.metrics.calderLog = await hook(isles => isles.living().log);
}

/** Port : les bateaux du port de Calder (4.2) à l'heure de la pêche. */
async function harbour() {
  const port = site('4.2');
  await travel(port.x, port.z, 4000);
  await hook(isles => { isles.setHour(9); isles.calm(); isles.advance(5); });
  await page.waitForTimeout(600);
  const road = await hook(isles => isles.road());
  report.metrics.boats = road.boats.length;
  step('bateaux à moins de 6 km du port', {boats: road.boats.length, ids: road.boats.map(boat => boat.id)});
  assert.ok(road.boats.length > 0, 'des bateaux autour du port de Calder');
  // Le chasseur va au quai, à côté du premier bateau.
  const boat = road.boats[0];
  await travel(boat.x + 18, boat.z + 18, 3000);
  await hook((isles, b) => { isles.place(b.x + 6, b.z + 6); isles.calm(); }, boat);
  await page.waitForTimeout(1500);
  const seen = await hook((isles, b) => ({actor: isles.actor(), boat: b, screen: isles.project(b.x, 0.5, b.z), stats: isles.stats()}), boat);
  step('bateau à l’écran', {boat: boat.id, kind: boat.kind, x: Math.round(boat.x), z: Math.round(boat.z), screen: seen.screen});
  await cleanShot('port-01-calder-old-harbor');
}

/** Dedans : on entre par la porte d'un bâtiment ou par une plaque d'égout (G), on regarde, on ressort. */
async function inside() {
  const doors = await hook(isles => isles.entrances());
  const wanted = option('--places', 'interieur-lycee-hollowpine,interieur-maison-richou,interieur-commissariat-downtown,interieur-marche-old-harbor,egouts-downtown').split(',');
  const seen = [];
  for (const id of wanted) {
    const door = doors.find(item => item.place === id);
    assert.ok(door, 'entrée de ' + id);
    await travel(door.x + 3, door.z + 3, 3000);
    await hook((isles, d) => { isles.place(d.x, d.z); isles.calm(); }, door);
    const passed = await hook(isles => isles.doorway());
    await page.waitForTimeout(2500);
    const where = await hook(isles => ({inside: isles.inside(), actor: isles.actor()}));
    assert.ok(passed && where.inside?.placeId === id, 'entré dans ' + id);
    // A few steps in from the door (the front wall hides the doorstep from the camera), then back to the door to go out.
    const spawn = where.actor;
    if (!id.startsWith('egouts')) await hook((isles, at) => isles.place(at.x, at.z - 8, at.y), spawn);
    await hook(isles => { isles.setHour(11); isles.calm(); });
    await page.waitForTimeout(1200);
    await cleanShot('dedans-' + id);
    await hook((isles, at) => isles.place(at.x, at.z, at.y), spawn);
    // The way out is where one arrived.
    const out = await hook(isles => isles.doorway());
    await page.waitForTimeout(1500);
    const back = await hook(isles => isles.inside());
    assert.ok(out && !back, 'ressorti de ' + id);
    seen.push({place: id, label: door.label});
  }
  report.metrics.inside = seen;
  step('entré et ressorti', {places: seen.length});
}

/** Terrain : la forêt de Verdant, et une côte à marée basse puis à marée haute (la mer descend le long du talus). */
async function terrain() {
  // A shore: the nearest land tile beside the sea, searched around a site.
  const shoreNear = (x, z) => hook((isles, at) => {
    for (let r = 4; r < 900; r += 4) for (let a = 0; a < 64; a++) {
      // Land on one side (three tiles of it), open sea on the other (two tiles): a true shore, not a sand bar.
      const px = at.x + r * Math.cos(a / 64 * 2 * Math.PI), pz = at.z + r * Math.sin(a / 64 * 2 * Math.PI);
      for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const land = [0, -10, -20].map(d => isles.ground(px + d * ux, pz + d * uz)), sea = [8, 18].map(d => isles.ground(px + d * ux, pz + d * uz));
        if (land.every(t => t && !['water', 'building', 'roof', 'wall'].includes(t.kind)) && sea.every(t => t?.kind === 'water')) return {x: px, z: pz, kind: land[0].kind, seaward: [ux, uz]};
      }
    }
    return null;
  }, {x, z});
  // The sawmill of Hollowpine stands in its pine forest: the hunter goes into the trees beside it.
  const wood = site(option('--forest', '2.1'));
  const trees = await hook((isles, at) => {
    const tree = (x, z) => ['pine', 'tree', 'forest'].includes(isles.ground(x, z)?.kind);
    for (let r = 20; r < 1500; r += 10) for (let a = 0; a < 48; a++) {
      const px = at.x + r * Math.cos(a / 48 * 2 * Math.PI), pz = at.z + r * Math.sin(a / 48 * 2 * Math.PI);
      let count = 0;
      for (let dz = -16; dz <= 16; dz += 4) for (let dx = -16; dx <= 16; dx += 4) if (tree(px + dx, pz + dz)) count++;
      if (count >= 28 && !tree(px, pz)) return {x: px, z: pz, trees: count};
    }
    return null;
  }, {x: wood.x, z: wood.z});
  assert.ok(trees, 'des arbres près de ' + wood.id);
  await travel(trees.x, trees.z, 4000);
  await hook((isles, at) => { isles.place(at.x, at.z); isles.setHour(10); isles.calm(); }, trees);
  await page.waitForTimeout(2500);
  await page.waitForTimeout(1200);
  await cleanShot('terrain-01-foret-' + wood.id);
  step('forêt', {site: wood.id, label: wood.label, trees});
  const coast = site(option('--coast', '4.13'));
  const shore = await shoreNear(coast.x, coast.z);
  assert.ok(shore, 'une côte près de ' + coast.id);
  await travel(shore.x, shore.z, 4000);
  const tides = [];
  for (const want of ['low', 'high']) {
    // Steps the clock to the phase wanted (at most a day).
    // ... by day, so that the shore can be seen: half an hour at a time, for a few days at most.
    for (let i = 0; i < 400; i++) { const now = await hook(isles => ({...isles.tide(), hour: isles.living().hour % 24})); if (now.phase === want && now.hour >= 9 && now.hour <= 16) break; await hook(isles => isles.setHour((isles.living().hour + 0.5) % 24)); }
    await hook((isles, at) => { isles.place(at.x, at.z); isles.calm(); }, shore);
    await page.waitForTimeout(1500);
    const tide = await hook(isles => isles.tide());
    tides.push({phase: tide.phase, level: Math.round(tide.level * 100) / 100, island: tide.island});
    await cleanShot('terrain-0' + (want === 'low' ? 2 : 3) + '-cote-maree-' + (want === 'low' ? 'basse' : 'haute'));
  }
  // With the interface: the line of the hour shows the tide.
  await shot('terrain-04-cote-hud-maree');
  const line = await page.locator('[data-isles-weather]').first().textContent().catch(() => '');
  assert.ok(/mer|marée/.test(line ?? ''), 'la marée sur la ligne de l’heure : ' + line);
  report.metrics.tides = tides;
  step('marées sur la côte', {site: coast.id, shore, tides});
}

/** Nature (point 4) : la flore par étages de Hollowpine, le parcellaire de Harvest Flats, la plongée au large de Calder. */
async function nature() {
  // Two slopes of Hollowpine: the hill belt of broadleaves, then the pines of the subalpine belt.
  const wood = site('2.1');
  const slope = (from, to) => hook((isles, at) => {
    for (let r = 100; r < 9000; r += 40) for (let a = 0; a < 48; a++) {
      const px = at.x + r * Math.cos(a / 48 * 2 * Math.PI), pz = at.z + r * Math.sin(a / 48 * 2 * Math.PI), here = isles.ground(px, pz);
      if (!here || here.height < at.from || here.height > at.to || ['pine', 'tree'].includes(here.kind)) continue;
      const count = {tree: 0, pine: 0};
      for (let dz = -20; dz <= 20; dz += 4) for (let dx = -20; dx <= 20; dx += 4) { const k = isles.ground(px + dx, pz + dz)?.kind; if (k in count) count[k]++; }
      if (count.tree + count.pine >= 14) return {x: px, z: pz, height: here.height, ...count};
    }
    return null;
  }, {x: wood.x, z: wood.z, from, to});
  const belts = {};
  for (const [name, from, to] of [['collineen', 60, 240], ['subalpin', 700, 950]]) {
    const spot = await slope(from, to);
    assert.ok(spot, 'une pente boisée entre ' + from + ' et ' + to + ' m');
    await travel(spot.x, spot.z, 4000);
    await hook((isles, at) => { isles.place(at.x, at.z); isles.setHour(11); isles.calm(); }, spot);
    await page.waitForTimeout(2500);
    await cleanShot('nature-01-flore-' + name);
    belts[name] = spot;
  }
  assert.ok(belts.collineen.tree > belts.collineen.pine && belts.subalpin.pine > belts.subalpin.tree, 'feuillus en bas, pins en haut : ' + JSON.stringify(belts));
  step('flore par étages', belts);
  // Field systems: the fences of the paddocks (posts and rails), the hedges and crop rows of the bocage, the dry-stone walls of the terraces.
  const fieldNear = (id, need) => hook((isles, at) => {
    let best = null;
    for (let r = 0; r < 1400; r += 24) for (let a = 0; a < 24; a++) {
      const px = at.x + r * Math.cos(a / 24 * 2 * Math.PI), pz = at.z + r * Math.sin(a / 24 * 2 * Math.PI), kinds = {};
      for (let dz = -24; dz <= 24; dz += 3) for (let dx = -24; dx <= 24; dx += 3) {
        const g = isles.ground(px + dx, pz + dz); if (!g) continue;
        kinds[g.kind] = (kinds[g.kind] ?? 0) + 1; if (g.prop === 'fence') kinds.fence = (kinds.fence ?? 0) + 1;
      }
      if (!Object.entries(at.need).every(([k, n]) => (kinds[k] ?? 0) >= n)) continue;
      // The richest view: every wanted kind counts, up to four times what is needed.
      const score = Object.entries(at.need).reduce((sum, [k, n]) => sum + Math.min(kinds[k], n * 4) / n, 0);
      if (!best || score > best.score) best = {x: px, z: pz, kinds, score};
    }
    return best;
  }, {...site(id), need});
  const parcels = {};
  for (const [name, id, need] of [['clotures-enclos', '14.3', {fence: 4, grass: 30, savanna: 10}], ['haies-bocage', '1N.5', {bush: 12, crop: 30, mud: 10}], ['murets-terrasses', '11.2', {wall: 8, mud: 10, crop: 3}]]) {
    const field = await fieldNear(id, need);
    assert.ok(field, 'un parcellaire près de ' + id + ' : ' + JSON.stringify(need));
    await travel(field.x, field.z, 4000);
    await hook((isles, at) => { isles.place(at.x, at.z); isles.setHour(11); isles.calm(); }, field);
    await page.waitForTimeout(2500);
    await cleanShot('nature-02-parcelles-' + name);
    parcels[name] = field;
  }
  step('cultures et parcelles', parcels);
  // A dive onto the wreck of the trawler of the Brisants (14 m, the deepest a breath reaches): Space held down to the bed.
  const wrecks = await hook(isles => isles.wrecks()), wreck = wrecks.find(item => item.id === 'chalutier-des-brisants');
  assert.ok(wreck && wreck.drawn > 0, 'l’épave du chalutier des Brisants : ' + JSON.stringify(wrecks));
  const sea = await hook((isles, at) => {
    for (let r = 6; r < 120; r += 2) for (let a = 0; a < 32; a++) {
      const px = at.x + r * Math.cos(a / 32 * 2 * Math.PI), pz = at.z + r * Math.sin(a / 32 * 2 * Math.PI), bed = isles.seabed(px, pz);
      if (bed?.kind === 'water' && bed.depth > 6) return {x: px, z: pz, ...bed};
    }
    return null;
  }, wreck);
  assert.ok(sea, 'une eau de plus de 6 m près du chalutier');
  await travel(sea.x, sea.z, 4000);
  await hook((isles, at) => { isles.place(at.x, at.z, 0); isles.setHour(12); isles.calm(); }, sea);
  await page.waitForTimeout(1500);
  await cleanShot('nature-03-nage-surface');
  await page.keyboard.down('Space');
  await page.waitForTimeout(7000);
  const dive = await hook(isles => isles.dive());
  await shot('nature-04-plongee-hud');
  await cleanShot('nature-05-plongee-epave-midi');
  await hook(isles => isles.setHour(18.6));
  await page.waitForTimeout(800);
  await cleanShot('nature-06-plongee-epave-soir');
  const dusk = await hook(isles => isles.dive());
  await hook(isles => isles.setHour(12));
  await page.keyboard.up('Space');
  assert.ok(dive.swimming && dive.depth > 2 && dive.reading, 'en plongée : ' + JSON.stringify(dive));
  assert.ok(dusk.reading.light < dive.reading.light, 'moins de lumière le soir : ' + dusk.reading.light + ' / ' + dive.reading.light);
  const line = await page.locator('[data-isles-dive]').first().textContent().catch(() => '');
  assert.ok(/Plongée/.test(line ?? ''), 'la plongée sur l’interface : ' + line);
  await page.waitForTimeout(5000);
  const back = await hook(isles => isles.dive());
  assert.ok(back.depth < 0.3, 'remonté : ' + JSON.stringify(back));
  // Far out: the bed read keeps descending past 192 m from the shore, and the dive stops at the drawn depth.
  const far = await hook((isles, at) => {
    const out = [];
    for (let r = 200; r < 3000 && out.length < 4; r += 50) { const bed = isles.seabed(at.x - r, at.z); if (bed?.kind === 'water') out.push({r, depth: bed.depth}); }
    return out;
  }, sea);
  report.metrics.dive = {wreck, sea, dive, dusk, back, line, far};
  step('plongée', {bed: sea.depth, floor: sea.floor, depth: dive.depth, line});
}

/** Colour of a sign, to find the camera turn that shows it: red cross of a hospital, blue of a police station, stone of a station clock tower. */
const SIGN_TINTS = {'interieur-hopital-uptown': 'red', 'interieur-commissariat-downtown': 'blue', 'interieur-gare-centrale': 'beige'};
/** Share of the screen in that colour (screenshot decoded in the page). */
async function tintShare(tint) {
  const data = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({data, tint}) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data; let hit = 0;
    for (let i = 0; i < px.length; i += 16) { const r = px[i], gr = px[i + 1], b = px[i + 2];
      if (tint === 'red' ? r > 140 && gr < 90 && b < 90 : tint === 'beige' ? r > 150 && r - b > 45 && gr - b > 25 && r - gr < 40 : b > 90 && b > gr * 1.5 && b > r * 2) hit++; }
    return hit / (px.length / 16);
  }, {data, tint});
}

/** Façades : les six lieux de la Bible et leurs signes à la porte (croix, horloge, cheminée…), vus de la rue. */
async function facades() {
  const doors = await hook(isles => isles.entrances());
  const roofs = {}, signTints = {};
  const wanted = option('--facades', 'interieur-hopital-uptown,interieur-commissariat-downtown,interieur-caserne-maple,interieur-gare-centrale,interieur-marche-old-harbor,interieur-usine-steelwater').split(',');
  for (const id of wanted) {
    const door = doors.find(item => item.place === id);
    assert.ok(door, 'porte de ' + id);
    // The wall the door stands against, then the hunter a few steps back in the street.
    const face = (await hook(isles => isles.facades())).find(part => part.id.startsWith('facade:' + id + ':'));
    assert.ok(face, 'façade de ' + id);
    const wall = [Math.round(Math.sin(face.yaw) * 2), Math.round(Math.cos(face.yaw) * 2)];
    // The camera turned to the street side (islesCameraV1: toCamera (sin yaw, cos yaw), yaw = 45° + a quarter per R).
    const best = [0, 1, 2, 3].map(k => { const yaw = (45 + 90 * k) * Math.PI / 180; return {k, dot: -(Math.sin(yaw) * wall[0] + Math.cos(yaw) * wall[1])}; }).sort((a, b) => b.dot - a.dot)[0].k;
    for (let turn = 0; turn < 4 && (await hook(isles => isles.rotation())) !== best; turn++) await page.keyboard.press('KeyR');
    await travel(door.x - wall[0] * 4, door.z - wall[1] * 4, 3500);
    await hook((isles, at) => { isles.place(at.x, at.z); isles.setHour(11); isles.calm(); }, {x: door.x - wall[0] * 4, z: door.z - wall[1] * 4});
    await page.waitForTimeout(1800);
    await cleanShot('facade-' + id.replace('interieur-', ''));
    // Its roof sign, seen from the high camera: the hunter on its roof.
    const signs = (await hook(isles => isles.facades())).filter(part => part.id.startsWith('toit:' + id + ':'));
    assert.ok(signs.length > 0, 'signe sur le toit de ' + id);
    roofs[id] = signs.length;
    const sign = signs[0];
    // A roof tile of the same height 7 to 13 m from the sign: the hunter stands on it, and the cut-away around him leaves the sign whole.
    const stand = await hook((isles, s) => { for (const r of [9, 11, 7, 13]) for (let a = 0; a < 16; a++) { const x = s.x + Math.cos(a * Math.PI / 8) * r, z = s.z + Math.sin(a * Math.PI / 8) * r, g = isles.ground(x, z);
      if (g && ['building', 'roof'].includes(g.kind) && Math.abs(g.height - s.roof) < 0.5) return {x, z, y: g.height}; }
      return {x: s.x + s.wall[1] * 2.5, z: s.z - s.wall[0] * 2.5, y: s.roof}; }, {...sign, wall});
    await hook((isles, at) => { isles.place(at.x, at.z, at.y); isles.calm(); }, stand);
    await page.waitForTimeout(1500);
    // Among the towers of Downtown and Uptown: the quarter turn of the camera that shows most of the sign's colour.
    const tint = SIGN_TINTS[id];
    if (tint) {
      const seen = [];
      for (let k = 0; k < 4; k++) {
        seen.push(await tintShare(tint));
        await page.keyboard.press('KeyR'); await page.waitForTimeout(700);
      }
      const best = seen.indexOf(Math.max(...seen));
      for (let k = 0; k < best; k++) { await page.keyboard.press('KeyR'); await page.waitForTimeout(300); }
      await page.waitForTimeout(900);
      signTints[id] = {perTurn: seen.map(v => Math.round(v * 10000) / 100), chosen: best};
    }
    await cleanShot('toit-' + id.replace('interieur-', ''));
  }
  report.metrics.signTints = signTints;
  step('façades des lieux', {places: wanted.length, roofs, signTints});
  // Back to the first view for the next recipes.
  for (let turn = 0; turn < 4 && (await hook(isles => isles.rotation())) !== 0; turn++) await page.keyboard.press('KeyR');
}

try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 60000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.waitForTimeout(2500);
  // The army of the cordon of ARGOS stays quiet: the recipe looks at the world, not at a dead hunter.
  await hook(isles => isles.quietCordon(true));
  size = await hook(isles => isles.archipelago());
  step('archipel ouvert', {sites: size.sites.length});
  if (wants('faune')) await fauna();
  if (wants('ville')) await town();
  if (wants('port')) await harbour();
  if (wants('dedans')) await inside();
  if (wants('terrain')) await terrain();
  if (wants('facades')) await facades();
  if (wants('nature')) await nature();
  report.errors = errors;
  assert.deepEqual(errors, [], 'aucune erreur de page');
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
