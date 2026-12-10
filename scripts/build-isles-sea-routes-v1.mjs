#!/usr/bin/env node
/** The Isles V1 · sea routes of the boats, ferries and the cargo ship (app/game/data/islesLivingWorldV1.json, key `seaRoutes`).
 * For each sea line: a quay on the water beside each stop (stops are zone anchors, on land), then a way over the water
 * from quay to quay, found on a 50 m grid of the real streamed world and shortened where the straight line stays at sea.
 * Run it again after changing the islands or the lines; `--check` fails if the stored routes are not those the world gives. */
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const livingPath = path.join(root, 'app/game/data/islesLivingWorldV1.json');
const source = JSON.parse(await readFile(path.join(root, 'app/game/data/islesArchipelagoV1.json'), 'utf8'));
const livingText = await readFile(livingPath, 'utf8');
const living = JSON.parse(livingText);
const bundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesArchipelagoGenV1";', resolveDir: root, loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const {createArchipelagoWorldV1} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const world = createArchipelagoWorldV1(source, 4000, living);
const TILE = source.tileMeters, metres = source.scale * 1000;
const GRID = 50, QUAY_REACH = 6000;
/** Search windows around the two quays, widened when a way must go round a large island. */
const MARGINS = [3000, 12000, 30000];

/** Water a hull floats on: open sea, and under the decks of bridges and piers. */
const floats = (x, z, shallow) => {
  const t = world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
  // An airboat of the bayous glides over channels, mud, reeds and the walkways of Bayou Cross as well.
  return t.kind === 'water' || (t.kind === 'road' && t.height === 0.5) || (shallow && (['ford', 'mud', 'reed'].includes(t.kind) || (t.kind === 'road' && t.height <= 0.5)));
};
const places = new Map();
for (const zone of [...source.islands.flatMap(i => i.zones), ...source.chain.zones, ...source.islets.flatMap(i => i.zones ?? [])]) places.set(zone.id, zone.at);
for (const rig of source.seaZone.rigs) places.set('sea:' + rig.id, rig.center);

/** Floating points around a stop, nearest first and in different directions: the possible quays of the line there
 * (the nearest water may be a lake or a lagoon cut from the sea). */
/** Open water around a point: three quarters of a 150 m circle afloat (a bayou channel is not a ferry quay). */
function openWater(x, z, shallow) {
  if (shallow) return true;
  let wet = 0;
  for (let k = 0; k < 16; k++) if (floats(x + Math.cos(k / 16 * Math.PI * 2) * 150, z + Math.sin(k / 16 * Math.PI * 2) * 150, false)) wet++;
  return wet >= 12;
}

function quays(id, shallow) {
  const [px, pz] = places.get(id), x = px * metres, z = pz * metres, found = [];
  if (floats(x, z, shallow) && openWater(x, z, shallow)) found.push([Math.round(x), Math.round(z)]);
  for (let r = 10; r <= QUAY_REACH && found.length < 12; r += 10) {
    const steps = Math.max(16, Math.round(r / 5));
    for (let k = 0; k < steps; k++) {
      const a = k / steps * Math.PI * 2, qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r;
      if (floats(qx, qz, shallow) && found.every(([fx, fz]) => Math.hypot(fx - qx, fz - qz) > 150) && openWater(qx, qz, shallow)) found.push([Math.round(qx), Math.round(qz)]);
    }
  }
  if (!found.length) throw new Error('Pas d’eau à moins de ' + QUAY_REACH + ' m de l’arrêt ' + id);
  return found;
}

/** The straight line between two points stays afloat (sampled every tile, 2 m: a skerry is a few metres wide). */
function clear(a, b, shallow) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
  for (let k = 0; k <= n; k++) if (!floats(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, shallow)) return false;
  return true;
}

/** Way over the water from one quay to the next: A* on a 50 m grid around the two, then shortened; null if none. */
function sail(from, to, shallow, MARGIN) {
  if (clear(from, to, shallow)) return [from, to];
  const x0 = Math.min(from[0], to[0]) - MARGIN, z0 = Math.min(from[1], to[1]) - MARGIN;
  const w = Math.ceil((Math.max(from[0], to[0]) + MARGIN - x0) / GRID) + 1, h = Math.ceil((Math.max(from[1], to[1]) + MARGIN - z0) / GRID) + 1;
  const cell = ([x, z]) => [Math.round((x - x0) / GRID), Math.round((z - z0) / GRID)], centre = (i, j) => [x0 + i * GRID, z0 + j * GRID];
  const wet = new Int8Array(w * h).fill(-1);
  const open = (i, j) => { const k = j * w + i; if (wet[k] < 0) { const [x, z] = centre(i, j); wet[k] = floats(x, z, shallow) ? 1 : 0; } return wet[k] === 1; };
  const [si, sj] = cell(from), [ti, tj] = cell(to);
  wet[sj * w + si] = 1; wet[tj * w + ti] = 1;
  const cost = new Float64Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h);
  const heap = [[0, sj * w + si]]; cost[sj * w + si] = 0;
  const push = item => { heap.push(item); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const goal = tj * w + ti, start = sj * w + si;
  // The two quays stand for their cells; every step must stay afloat on its whole length.
  const at = k => k === start ? from : k === goal ? to : centre(k % w, (k - (k % w)) / w);
  while (heap.length) {
    const [, k] = pop();
    if (done[k]) continue;
    done[k] = 1;
    if (k === goal) break;
    const i = k % w, j = (k - i) / w;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ni = i + di, nj = j + dj;
      if ((!di && !dj) || ni < 0 || nj < 0 || ni >= w || nj >= h || !open(ni, nj)) continue;
      const nk = nj * w + ni, c = cost[k] + Math.hypot(di, dj);
      if (c >= cost[nk] || !clear(at(k), at(nk), shallow)) continue;
      if (c < cost[nk]) { cost[nk] = c; back[nk] = k; push([c + Math.hypot(ti - ni, tj - nj), nk]); }
    }
  }
  if (!done[goal]) return null;
  const cells = [];
  for (let k = goal; k >= 0; k = back[k]) cells.push(k);
  cells.reverse();
  const raw = cells.map(at);
  // Shortened: from each kept point, jump to the furthest point still reached in a straight line at sea.
  const kept = [from];
  for (let i = 0; i < raw.length - 1;) {
    let j = raw.length - 1;
    while (j > i + 1 && !clear(raw[i], raw[j], shallow)) j--;
    kept.push(raw[j]); i = j;
  }
  return kept.map(([x, z]) => [Math.round(x), Math.round(z)]);
}

const routes = {};
for (const line of living.lines) {
  if (living.transports[line.kind]?.class !== 'mer') continue;
  const shallow = line.kind === 'barge';
  const options = line.stops.map(id => quays(id, shallow));
  // The quays are chosen stop after stop: the first one from which the next stop can be reached by sea.
  const legs = line.loop ? options.length : options.length - 1, chosen = [], points = [];
  for (let i = 0; i < legs; i++) {
    const next = (i + 1) % options.length, starts = chosen[i] ? [chosen[i]] : options[i];
    let way = null;
    for (const from of starts) {
      for (const margin of MARGINS) {
        for (const to of next === 0 && chosen[0] ? [chosen[0]] : options[next]) { way = sail(from, to, shallow, margin); if (way) { chosen[i] = from; chosen[next] = to; break; } }
        if (way) break;
      }
      if (way) break;
    }
    if (!way) throw new Error('Aucun passage par la mer : ligne ' + line.id + ', de ' + line.stops[i] + ' à ' + line.stops[next]);
    points.push(...(points.length ? way.slice(1) : way));
  }
  routes[line.id] = points;
  process.stdout.write(line.id + ' · ' + points.length + ' points\n');
}

const stored = JSON.stringify(living.seaRoutes?.lines ?? null);
if (check) {
  if (stored !== JSON.stringify(routes)) { process.stderr.write('Les routes maritimes ne correspondent plus au monde : relancer scripts/build-isles-sea-routes-v1.mjs\n'); process.exit(1); }
  process.stdout.write('routes maritimes à jour\n');
} else {
  living.seaRoutes = {note: 'quais et trajets par la mer des lignes de bateaux, de ferries et du porte-conteneurs, en mètres ; calculés sur le monde par scripts/build-isles-sea-routes-v1.mjs', lines: routes};
  const out = livingText.replace(/,\s*"seaRoutes": \{[\s\S]*\}\s*\}\s*$/, '\n}\n').replace(/\n\}\s*$/, ',\n "seaRoutes": ' + JSON.stringify(living.seaRoutes) + '\n}\n');
  JSON.parse(out);
  await writeFile(livingPath, out);
  process.stdout.write('écrit : ' + path.relative(root, livingPath) + '\n');
}
