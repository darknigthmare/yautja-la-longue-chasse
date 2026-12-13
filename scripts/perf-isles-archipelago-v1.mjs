#!/usr/bin/env node
/** The Isles V1 · performance of the archipelago in Chromium, place by place: frames per second, milliseconds per
 * part of the frame (render, people, wildlife, vehicles, the whole simulation), the cost of one simulated second,
 * triangles, draw calls, instanced objects and JavaScript memory. Writes performance.json and a summary in the
 * output folder. WebGL runs on SwiftShader (software): the render costs are those of a CPU rasteriser, not a
 * player's graphics card; the simulation costs are those of the game code itself. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-performance-v1-20261128'));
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
const report = {schema: 1, date: '2026-11-28', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', viewport: '1280 × 720', places: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}})).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);


/** Measures one place: `seconds` of real frames, then one simulated minute run as fast as the browser can. */
async function measure(id, label, setup) {
  // --only 4.3,4.1 measures those places alone.
  if (option('--only', '') && !option('--only', '').split(',').includes(id)) return;
  const site = size.sites.find(item => item.id === id);
  await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x, z: site.z});
  if (setup) await setup(site);
  await page.waitForTimeout(6000);
  await hook(isles => isles.timing(true));
  const frames = await page.evaluate(seconds => new Promise(resolve => {
    const times = []; const start = performance.now();
    const tick = now => { times.push(now); if (now - start < seconds * 1000) requestAnimationFrame(tick); else resolve(times); };
    requestAnimationFrame(tick);
  }), 10);
  const live = await hook(isles => isles.timing(true));
  const gaps = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
  const count = gaps.length || 1;
  const perFrame = part => Math.round((live[part] ?? 0) / count * 100) / 100;
  // One simulated minute without rendering: the cost of the game logic alone.
  // --profile <place id>: V8 sampling profile of the simulated minute, heaviest functions by self time.
  const profiled = option('--profile', '') === id ? await page.context().newCDPSession(page) : null;
  if (profiled) { await profiled.send('Profiler.enable'); await profiled.send('Profiler.setSamplingInterval', {interval: 200}); await profiled.send('Profiler.start'); }
  const wall = await hook(isles => { const t0 = performance.now(); isles.advance(60); return performance.now() - t0; });
  if (profiled) {
    const {profile} = await profiled.send('Profiler.stop'), self = new Map(), byId = new Map(profile.nodes.map(node => [node.id, node]));
    profile.samples.forEach((nodeId, i) => { const f = byId.get(nodeId).callFrame, key = (f.functionName || '(anonymous)') + ':' + f.lineNumber;
      self.set(key, (self.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0)); });
    // Who asks for the heaviest functions: self time split by the nearest caller with another name.
    const parent = new Map(profile.nodes.flatMap(node => (node.children ?? []).map(child => [child, node.id]))), callers = new Map();
    const frameName = node => (node.callFrame.functionName || '(anonymous)') + ':' + node.callFrame.lineNumber;
    profile.samples.forEach((nodeId, i) => { const own = frameName(byId.get(nodeId)); let up = parent.get(nodeId);
      while (up !== undefined && frameName(byId.get(up)) === own) up = parent.get(up);
      const key = own + ' ← ' + (up === undefined ? '(root)' : frameName(byId.get(up)));
      callers.set(key, (callers.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0)); });
    const total = [...self.values()].reduce((sum, value) => sum + value, 0);
    const top = [...self].sort((x, y) => y[1] - x[1]).slice(0, 25).map(([name, micros]) => ({name, ms: Math.round(micros / 100) / 10, share: Math.round(micros / total * 1000) / 10 + ' %'}));
    const edges = [...callers].sort((x, y) => y[1] - x[1]).slice(0, 25).map(([edge, micros]) => ({edge, ms: Math.round(micros / 100) / 10}));
    await writeFile(path.join(out, 'profile-' + id.replace(/[^\w.]/g, '_') + '.json'), JSON.stringify({place: label, simulatedSeconds: 60, top, edges}, null, 2) + '\n');
    console.log(JSON.stringify(edges));
  }
  const sim = await hook(isles => isles.timing(true));
  const stats = await hook(isles => isles.stats());
  const living = await hook(isles => ({people: isles.people().length, animals: isles.fauna().length, vehicles: isles.living().vehicles.length}));
  const memory = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null);
  await shot(id.replace(/[^\w.]/g, '_') + '-' + label.toLowerCase().replace(/[^a-z]+/g, '-'));
  const place = {id, label, fps: Math.round(count / 10 * 10) / 10, frameMs: {median: Math.round(gaps[Math.floor(count / 2)] ?? 0), p95: Math.round(gaps[Math.floor(count * 0.95)] ?? 0)},
    perFrameMs: {render: perFrame('render'), simulate: perFrame('simulate'), people: perFrame('people'), fauna: perFrame('fauna'), vehicles: perFrame('vehicles'), hunt: perFrame('hunt'), support: perFrame('support'), road: perFrame('road'), residents: perFrame('residents')},
    simulatedMinute: {wallMs: Math.round(wall), perStepMs: Math.round(wall / (sim.steps || 1) * 1000) / 1000,
      shares: Object.fromEntries(['people', 'fauna', 'vehicles'].map(part => [part, Math.round((sim[part] ?? 0) / (sim.simulate || 1) * 100) + ' %']))},
    scene: stats, living, heapMb: memory};
  report.places.push(place);
  process.stdout.write(label + ' · ' + JSON.stringify(place) + '\n');
}

let size = null;
try {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 60000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.waitForTimeout(2500);
  // --quiet-cordon: the army of the cordon of ARGOS does not end the hunter during the measure (QA hook).
  if (argv.includes('--quiet-cordon')) await hook(isles => isles.quietCordon?.(true));
  size = await hook(isles => isles.archipelago());
  if (argv.includes('--review')) {
    // --review [--sites 9.1,4.3] [--shift 16,24] [--zoom 1] [--person prime-le-banni] [--animal zebre,renne] [--board]: one daylight capture per site, hunter calm, interface hidden.
    // With --person, the hunter also walks up to the first person of that type standing at the site. No timing is taken.
    // --shift moves the first capture of each site by that many metres east and south (a street beside the marker, say).
    const wanted = option('--sites', '').split(',').filter(Boolean), seen = [], personType = option('--person', '');
    const [shiftX, shiftZ] = option('--shift', '0,0').split(',').map(Number);
    // --zoom N presses the zoom key N times before the captures (the three zooms cycle: one press widens the default view).
    for (let i = Number(option('--zoom', '0')); i > 0; i--) { await page.keyboard.press('KeyV'); await page.waitForTimeout(150); }
    for (const site of size.sites.filter(item => !wanted.length || wanted.includes(item.id))) {
      await hook((isles, at) => { isles.travel(at.x, at.z); isles.calm(); }, {x: site.x, z: site.z});
      // The journey lands first; the step aside comes after it, or the landing would undo it.
      await page.waitForTimeout(shiftX || shiftZ ? 2500 : 5000);
      if (shiftX || shiftZ) { await hook((isles, at) => { isles.place(at.x + at.dx, at.z + at.dz); isles.calm(); }, {x: site.x, z: site.z, dx: shiftX, dz: shiftZ}); await page.waitForTimeout(3500); }
      // Six in-game hours after the 6 h start: noon, whatever the minutes already played.
      await hook(isles => { isles.clock(360); isles.calm(); });
      await page.waitForTimeout(1500);
      const hud = await page.addStyleTag({content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});
      await shot('review-' + site.id.replace(/[^\w.]/g, '_'));
      await hud.evaluate(node => node.remove());
      const living = await hook(isles => ({people: isles.people().length, animals: isles.fauna().length, vehicles: isles.living().vehicles.length, weather: isles.living().weather}));
      if (personType) {
        const found = await hook((isles, type) => { const p = isles.people().find(item => item.type === type && !item.dead); return p ? {x: p.x, z: p.z, state: p.state, health: p.health} : null; }, personType);
        living.person = found;
        if (found) {
          await hook((isles, at) => { isles.travel(at.x - 3, at.z + 4); isles.calm(); }, found);
          await page.waitForTimeout(2500);
          // The landing may be set down some way off: step to the person where it stands now.
          await hook((isles, type) => { const p = isles.people().find(item => item.type === type && !item.dead); if (p) { isles.place(p.x - 3, p.z + 4); isles.calm(); } }, personType);
          await page.waitForTimeout(800);
          living.personNear = await hook((isles, type) => { const p = isles.people().find(item => item.type === type && !item.dead), me = isles.actor();
            return p ? {metres: Math.round(Math.hypot(p.x - me.x, p.z - me.z) * 10) / 10, state: p.state} : null; }, personType);
          const veil = await page.addStyleTag({content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});
          await shot('review-' + site.id.replace(/[^\w.]/g, '_') + '-' + personType.replace(/[^\w.-]/g, '_'));
          await veil.evaluate(node => node.remove());
        }
      }
      for (const species of option('--animal', '').split(',').filter(Boolean)) {
        // --animal zebre,renne: the hunter is set down beside the nearest living animal of each species, when one is about.
        const animal = await hook((isles, id) => { const me = isles.actor();
          const a = isles.fauna().filter(item => item.species === id && !item.dead).sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))[0];
          if (a) { isles.place(a.x - 4, a.z + 5); isles.calm(); }
          return a ? {x: Math.round(a.x), z: Math.round(a.z), state: a.state} : null; }, species);
        (living.closeUps ??= {})[species] = animal;
        if (!animal) continue;
        await page.waitForTimeout(700);
        const veil = await page.addStyleTag({content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});
        await shot('review-' + site.id.replace(/[^\w.]/g, '_') + '-' + species.replace(/[^\w.-]/g, '_'));
        await veil.evaluate(node => node.remove());
      }
      if (argv.includes('--board')) {
        // --board: at a site that holds a lair, the contracts of the day are read with G and the capture keeps the interface.
        await hook((isles, at) => { isles.place(at.x, at.z); isles.calm(); }, {x: site.x, z: site.z});
        await page.waitForTimeout(600);
        await page.keyboard.press('g');
        await page.waitForTimeout(900);
        living.board = await hook(isles => { const hunt = isles.hunt(); return hunt ? {island: hunt.board.island, accepted: hunt.board.accepted.length, contracts: hunt.contracts.map(c => c.text + ' · ' + c.reward)} : null; });
        await shot('review-' + site.id.replace(/[^\w.]/g, '_') + '-board');
      }
      seen.push({id: site.id, label: site.label, island: site.island, ...living});
      process.stdout.write(JSON.stringify(seen[seen.length - 1]) + '\n');
    }
    await writeFile(path.join(out, 'review.json'), JSON.stringify({schema: 1, renderer: report.renderer, sites: seen, captures: report.captures, errors}, null, 2) + '\n');
  } else {
  await hook(isles => isles.clock(60 * 12));
  await measure('9.1', 'Verdant');
  await measure('4.3', 'Calder Midtown');
  await measure('4.1', 'Calder Downtown');
  await measure('2.1', 'Hollowpine foret');
  await measure('14.1', 'Tallgrass savane');
  await measure('10.2', 'Shallows mer', async site => { await hook((isles, at) => isles.place(at.x + 1500, at.z + 1500, 0), site); });
  report.errors = errors;
  await writeFile(path.join(out, 'performance.json'), JSON.stringify(report, null, 2) + '\n');
  const lines = ['| Lieu | Images/s | Image médiane / 95e (ms) | Rendu (ms/image) | Simulation (ms/image) | Personnes | Faune | Véhicules | Pas simulé (ms) | Triangles | Appels | Instances | Tas JS (Mo) |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...report.places.map(p => '| ' + [p.label, p.fps, p.frameMs.median + ' / ' + p.frameMs.p95, p.perFrameMs.render, p.perFrameMs.simulate, p.perFrameMs.people, p.perFrameMs.fauna, p.perFrameMs.vehicles,
      p.simulatedMinute.perStepMs, p.scene.terrainTriangles, p.scene.drawCalls, p.scene.instances, p.heapMb].join(' | ') + ' |')];
  await writeFile(path.join(out, 'summary.md'), lines.join('\n') + '\n');
  process.stdout.write(lines.join('\n') + '\n');
  }
} finally {
  await browser.close();
  server.close();
}
