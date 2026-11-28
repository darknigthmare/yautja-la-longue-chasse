#!/usr/bin/env node
/** The Isles V1 · air corridors of the planes and helicopters (app/game/data/islesLivingWorldV1.json, key `airRoutes`).
 * A line flies at the cruise altitude of its type; between two stops it keeps `clearance` metres above the ground of the
 * real streamed world, buildings included. Where the straight line crosses higher ground (a helicopter at 400 m and the
 * ridges of Grayhaven or Calder, a bush plane at 1 900 m and Hollowpine), the corridor goes round it: A* on a grid of
 * `grid` metres around the leg, then shortened where the straight line stays clear.
 * Run it again after changing the islands, the relief or the lines; `--check` fails if the stored corridors are stale. */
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
const bundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesArchipelagoGenV1"; export * from "./app/game/isles/islesTransportV1";', resolveDir: root, loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const {createArchipelagoWorldV1, createIslesTransportNetworkV1} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const world = createArchipelagoWorldV1(source, 4000, living);
const TILE = source.tileMeters;
const ground = (x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
const network = createIslesTransportNetworkV1(living, source, ground);
const RULES = living.airCorridors;
const GRID = RULES.grid, CLEARANCE = RULES.clearance, SAMPLE = RULES.sampleMeters, MARGINS = RULES.margins;

/** Highest ground (m) under a point: the tile and the eight around it, so a corridor keeps a tile clear of a cliff. */
const highest = (x, z) => {
  let top = 0;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) top = Math.max(top, ground(x + dx * TILE, z + dz * TILE).height);
  return top;
};
/** The straight line between two points keeps the ground under `ceiling` at every sample, except within `stopMeters` of
 * the two stops of the leg, where the aircraft is climbing or landing anyway (a heliport on a ridge, a runway in a valley). */
let ends = [];
const nearStop = (x, z) => ends.some(([ex, ez]) => Math.hypot(x - ex, z - ez) <= RULES.stopMeters);
const clear = (a, b, ceiling) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SAMPLE));
  for (let k = 0; k <= n; k++) {
    const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
    if (!nearStop(x, z) && highest(x, z) > ceiling) return false;
  }
  return true;
};

/** Corridor from one stop to the next under `ceiling`, or null when none is found within the margin. */
function fly(from, to, ceiling, margin) {
  if (clear(from, to, ceiling)) return [from, to];
  const x0 = Math.min(from[0], to[0]) - margin, z0 = Math.min(from[1], to[1]) - margin;
  const w = Math.ceil((Math.max(from[0], to[0]) + margin - x0) / GRID) + 1, h = Math.ceil((Math.max(from[1], to[1]) + margin - z0) / GRID) + 1;
  const centre = (i, j) => [x0 + i * GRID, z0 + j * GRID], cellOf = ([x, z]) => [Math.round((x - x0) / GRID), Math.round((z - z0) / GRID)];
  const free = new Int8Array(w * h).fill(-1);
  const open = (i, j) => { const k = j * w + i; if (free[k] < 0) { const [x, z] = centre(i, j); free[k] = nearStop(x, z) || highest(x, z) <= ceiling ? 1 : 0; } return free[k] === 1; };
  const [si, sj] = cellOf(from), [ti, tj] = cellOf(to), start = sj * w + si, goal = tj * w + ti;
  free[start] = 1; free[goal] = 1;
  const at = k => k === start ? from : k === goal ? to : centre(k % w, (k - (k % w)) / w);
  const cost = new Float64Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h);
  const heap = [[0, start]]; cost[start] = 0;
  const push = item => { heap.push(item); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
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
      if (c < cost[nk] && clear(at(k), at(nk), ceiling)) { cost[nk] = c; back[nk] = k; push([c + Math.hypot(ti - ni, tj - nj), nk]); }
    }
  }
  if (!done[goal]) return null;
  const cells = [];
  for (let k = goal; k >= 0; k = back[k]) cells.push(k);
  cells.reverse();
  const raw = cells.map(at), kept = [from];
  // Shortened: from each kept point, straight to the furthest point still clear.
  for (let i = 0; i < raw.length - 1;) {
    let j = raw.length - 1;
    while (j > i + 1 && !clear(raw[i], raw[j], ceiling)) j--;
    kept.push(raw[j]); i = j;
  }
  return kept.map(([x, z]) => [Math.round(x), Math.round(z)]);
}

const routes = {}, stopPoints = {};
for (const line of living.lines) {
  const spec = living.transports[line.kind];
  if (spec?.class !== 'air') continue;
  const ceiling = spec.cruiseAltitude - CLEARANCE;
  const stops = line.stops.map(id => { const stop = network.stops.find(item => item.id === id); if (!stop) throw new Error('Arrêt inconnu : ' + id); return [Math.round(stop.x), Math.round(stop.z)]; });
  const legs = line.loop ? stops.length : stops.length - 1, points = [];
  let detours = 0;
  for (let i = 0; i < legs; i++) {
    const from = stops[i], to = stops[(i + 1) % stops.length];
    let way = null;
    ends = [from, to];
    for (const margin of MARGINS) { way = fly(from, to, ceiling, margin); if (way) break; }
    if (!way) throw new Error('Aucun couloir sous ' + ceiling + ' m : ligne ' + line.id + ', de ' + line.stops[i] + ' à ' + line.stops[(i + 1) % stops.length]);
    if (way.length > 2) detours++;
    points.push(...(points.length ? way.slice(1) : way));
  }
  if (line.loop) points.pop();
  routes[line.id] = points; stopPoints[line.id] = stops;
  process.stdout.write(line.id + ' · ' + points.length + ' points, ' + detours + ' détour(s), plafond du sol ' + ceiling + ' m\n');
}

const stored = JSON.stringify([living.airRoutes?.lines ?? null, living.airRoutes?.stops ?? null]);
if (check) {
  if (stored !== JSON.stringify([routes, stopPoints])) { process.stderr.write('Les couloirs aériens ne correspondent plus au monde : relancer scripts/build-isles-air-routes-v1.mjs\n'); process.exit(1); }
  process.stdout.write('couloirs aériens à jour\n');
} else {
  const value = JSON.stringify({note: 'couloirs des avions et des hélicoptères, en mètres : ils gardent airCorridors.clearance mètres au-dessus du sol à leur altitude de croisière ; calculés sur le monde par scripts/build-isles-air-routes-v1.mjs ; `stops` : les arrêts de chaque ligne', lines: routes, stops: stopPoints});
  const line = ' "airRoutes": ' + value + ',\n';
  const out = /\n "airRoutes": .*,\n/.test(livingText) ? livingText.replace(/\n "airRoutes": .*,\n/, '\n' + line) : livingText.replace(/\n "seaRoutes": /, '\n' + line + ' "seaRoutes": ');
  JSON.parse(out);
  await writeFile(livingPath, out);
  process.stdout.write('écrit : ' + path.relative(root, livingPath) + '\n');
}
