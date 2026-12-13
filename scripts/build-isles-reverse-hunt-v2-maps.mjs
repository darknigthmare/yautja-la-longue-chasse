#!/usr/bin/env node
/** The Isles · writes the three tile maps of the Chasse inversée added on 13 December 2026 (ISLES_FICHES_MISSIONS §5):
 * Frost Isle (the station), Gull Pier (by night) and Ashgrove (the ruins), as app/game/data/islesReverseHuntV2Map*.json.
 * Same format as scripts/build-isles-maps-v1.mjs (96 × 96 tiles of 2 m, flat ground). Deterministic: the same seed always
 * gives the same rows. `--check` fails when the committed JSON differs from what this script would write. */
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const grid = (width, depth, fill) => Array.from({length: depth}, () => Array.from({length: width}, () => fill));
const inside = (g, x, z) => z >= 0 && z < g.length && x >= 0 && x < g[0].length;
function paint(g, x, z, char) { if (inside(g, x, z)) g[z][x] = char; }
function rect(g, x0, z0, x1, z1, char) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) paint(g, x, z, char); }
function ellipse(g, cx, cz, rx, rz, char, only) {
  for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1 && inside(g, x, z) && (!only || only.includes(g[z][x]))) g[z][x] = char;
    }
  }
}
function line(g, points, width, char, only) {
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
    for (let s = 0; s <= steps; s++) ellipse(g, ax + (bx - ax) * s / steps, az + (bz - az) * s / steps, width / 2, width / 2, char, only);
  }
}
function scatter(g, random, count, char, only, box = [0, 0, g[0].length - 1, g.length - 1]) {
  for (let i = 0; i < count; i++) {
    const x = box[0] + Math.floor(random() * (box[2] - box[0] + 1)), z = box[1] + Math.floor(random() * (box[3] - box[1] + 1));
    if (inside(g, x, z) && only.includes(g[z][x])) g[z][x] = char;
  }
}
const rows = g => g.map(row => row.join(''));
const usedLegend = (g, legend) => Object.fromEntries(Object.entries(legend).filter(([char]) => g.some(row => row.includes(char))));
/** Opens the tile under each point when something stands on it. */
function clear(g, points, char, blocked) { for (const [x, z] of points) if (blocked.includes(g[z][x])) g[z][x] = char; }

const LEGEND_FROST = {
  '~': {kind: 'water', height: -1.2},
  'f': {kind: 'ford', height: -0.35},
  '.': {kind: 'sand', height: 0},
  ',': {kind: 'grass', height: 0},
  'n': {kind: 'snow', height: 0},
  '=': {kind: 'road', height: 0},
  'b': {kind: 'bush', height: 0, ground: 'snow'},
  'c': {kind: 'crate', height: 1, ground: 'snow'},
  'r': {kind: 'rock', height: 3},
  'R': {kind: 'rock', height: 6},
  'H': {kind: 'roof', height: 3.5},
  'h': {kind: 'roof', height: 6},
  'P': {kind: 'pillar', height: 12},
  'p': {kind: 'ruin', height: 2},
  'q': {kind: 'ruin', height: 4},
};

/** Frost Isle · La station (ISLES_FICHES_MISSIONS §5; zones §16): the glacier to the north with its seracs and its flooded
 * crevasses, the tundra, the research station (huts, laboratory, office, mast), the hangar and the fuel tank by the snow
 * airstrip to the south, and the wreck of the whaler on the west shore. */
function frostIsle() {
  const random = rng(1326);
  const g = grid(96, 96, '~');
  const phases = [random() * 6.28, random() * 6.28, random() * 6.28];
  for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) {
    const angle = Math.atan2(z - 48, x - 48), d = Math.hypot((x - 48) / 1.05, z - 48);
    const edge = 41 + 2.6 * (Math.sin(3 * angle + phases[0]) * .5 + Math.sin(5 * angle + phases[1]) * .3 + Math.sin(8 * angle + phases[2]) * .2);
    if (d < edge - 2) g[z][x] = 'n'; else if (d < edge) g[z][x] = '.';
  }
  // Tundra shows through the snow south of the glacier.
  const patch = (x, z) => Math.sin(x / 6 + phases[0]) + Math.sin(z / 5 + phases[1]) * 0.9 + Math.sin((x - z) / 8 + phases[2]) * 0.7;
  for (let z = 34; z < 96; z++) for (let x = 0; x < 96; x++) if (g[z][x] === 'n' && patch(x, z) > 0.75) g[z][x] = ',';
  // The glacier: seracs and two flooded crevasses.
  scatter(g, random, 120, 'r', ['n'], [8, 6, 88, 30]); scatter(g, random, 45, 'R', ['n'], [8, 6, 88, 26]);
  line(g, [[28, 22], [44, 27], [58, 22]], 1.4, 'f', ['n', 'r', 'R']); line(g, [[60, 11], [74, 19]], 1.4, 'f', ['n', 'r', 'R']);
  // Erratic boulders and low shrubs on the tundra.
  scatter(g, random, 50, 'r', ['n', ','], [8, 34, 88, 64]); scatter(g, random, 220, 'b', ['n', ','], [6, 32, 90, 90]);
  // The station: two huts, the laboratory, the office, the mast.
  rect(g, 41, 65, 44, 67, 'H'); rect(g, 48, 65, 52, 67, 'H'); rect(g, 43, 73, 47, 75, 'H'); rect(g, 36, 70, 38, 72, 'H'); paint(g, 55, 70, 'P');
  // The hangar, the fuel tank and the airstrip of packed snow.
  rect(g, 60, 71, 66, 76, 'h'); rect(g, 70, 66, 71, 67, 'c'); rect(g, 26, 82, 74, 84, '=');
  // The snowmobile left on the trail to the glacier, crates of the station.
  rect(g, 34, 43, 34, 44, 'c'); for (const [x, z] of [[46, 69], [53, 73], [57, 78], [58, 78]]) paint(g, x, z, 'c');
  // The whaler: a hull lying on the west shore.
  ellipse(g, 13, 50, 5.5, 2.2, 'q'); ellipse(g, 13, 50, 3.5, 1, 'p');
  // Tracks: station to the airstrip, to the hangar, to the wreck and up to the glacier.
  const open = ['n', ',', 'b', 'r'];
  line(g, [[46, 70], [46, 82]], 1.6, '=', open); line(g, [[46, 70], [58, 73], [62, 78], [66, 82]], 1.6, '=', open);
  line(g, [[46, 70], [36, 58], [22, 52]], 1.6, '=', open); line(g, [[36, 58], [35, 46], [40, 30]], 1.6, '=', open); line(g, [[58, 73], [69, 68]], 1.6, '=', open);
  const markers = {
    humanArrival: [[46, 70], [20, 52]],
    yautjaDrop: [[70, 14]],
    'piece:fuel': [[63, 78], [35, 45], [70, 69]],
    'piece:beacon': [[46, 68], [40, 17], [45, 29]],
    'piece:chart': [[45, 77], [50, 69], [16, 54]],
    extraction: [[66, 83]],
    radioMast: [[55, 72]],
    heat: [[43, 68], [50, 68], [45, 76], [63, 77], [15, 53]],
  };
  clear(g, Object.values(markers).flat(), 'n', ['b', 'c', 'r', 'R', 'H', 'h', 'P', 'p', 'q', '~', 'f']);
  return {id: 'isles-frost-isle-reverse-v2', name: 'Frost Isle · La station · Chasse inversée', seed: 1326, legend: usedLegend(g, LEGEND_FROST), rows: rows(g), markers};
}

const LEGEND_PIER = {
  '~': {kind: 'water', height: -1.2},
  '.': {kind: 'sand', height: 0},
  '=': {kind: 'road', height: 0},
  'D': {kind: 'road', height: 0.5},
  'c': {kind: 'crate', height: 1, ground: 'road'},
  'x': {kind: 'roof', height: 3.5},
  'X': {kind: 'roof', height: 8},
  'w': {kind: 'wall', height: 4},
  'L': {kind: 'rail', height: 6},
  'l': {kind: 'rail', height: 10},
  'P': {kind: 'pillar', height: 24},
  'q': {kind: 'pillar', height: 14},
  'p': {kind: 'pillar', height: 6},
  'b': {kind: 'bush', height: 0, ground: 'sand'},
  'y': {kind: 'palm', height: 6, ground: 'sand'},
};

/** Gull Pier · De nuit (ISLES_FICHES_MISSIONS §5; extension §6): the beach of Eastbank and its boardwalk to the west, the
 * terminus of the elevated metro line to the north-west, and the pier on stilts running east with its funfair — ticket booth,
 * arcade, office, carousel, big wheel, the wooden roller coaster « The Gull », the house of mirrors, the ghost train, the
 * aquarium, the theatre — and the low landing under the pier where the boat waits. */
function gullPier() {
  const random = rng(6040);
  const g = grid(96, 96, '~');
  // Beach and boardwalk.
  for (let z = 0; z < 96; z++) for (let x = 0; x <= 20 + Math.round(1.5 * Math.sin(z / 7)); x++) g[z][x] = '.';
  rect(g, 15, 0, 18, 95, '=');
  scatter(g, random, 40, 'b', ['.'], [0, 0, 13, 95]); scatter(g, random, 14, 'y', ['.'], [1, 18, 12, 92]);
  // Terminus of the elevated line: the platform on its pillars, the stairs come down to the boardwalk.
  rect(g, 4, 5, 14, 9, 'X'); for (const x of [4, 9, 14]) { paint(g, x, 4, 'q'); paint(g, x, 10, 'q'); }
  // The pier and the low landing of the boat on its south side.
  rect(g, 19, 32, 91, 64, 'D'); rect(g, 55, 65, 61, 68, '=');
  // Entrance: ticket booth and guard hut on each side of the gate.
  rect(g, 24, 39, 26, 41, 'x'); rect(g, 24, 55, 26, 57, 'x');
  for (let z = 32; z <= 64; z++) if (z < 44 || z > 52) paint(g, 22, z, 'w');
  // North row: arcade, carousel, big wheel, roller coaster, theatre.
  rect(g, 30, 34, 38, 41, 'X');
  ellipse(g, 44, 38, 2.6, 2.6, 'x');
  for (let i = 0; i < 5; i++) paint(g, 51 + i * 2, 38, i === 2 ? 'P' : i % 2 ? 'q' : 'P');
  for (let x = 63; x <= 81; x++) { paint(g, x, 34, 'L'); paint(g, x, 43, x > 70 ? 'l' : 'L'); }
  for (let z = 34; z <= 43; z++) { paint(g, 63, z, 'L'); paint(g, 81, z, 'l'); }
  for (let x = 66; x <= 78; x += 4) { paint(g, x, 37, 'p'); paint(g, x, 40, 'p'); }
  rect(g, 85, 34, 90, 42, 'X');
  // South row: office, house of mirrors (a maze of partitions), ghost train, aquarium.
  rect(g, 30, 55, 35, 61, 'x');
  rect(g, 39, 53, 50, 62, 'w'); rect(g, 40, 54, 49, 61, 'D');
  for (let x = 42; x <= 48; x += 2) for (let z = 54; z <= 61; z++) if ((z - 54) % 4 !== ((x / 2) % 2 ? 0 : 2)) paint(g, x, z, 'w');
  paint(g, 39, 57, 'D'); paint(g, 50, 58, 'D');
  rect(g, 65, 54, 74, 61, 'X'); rect(g, 79, 53, 88, 61, 'X');
  // Stalls and benches along the promenade.
  scatter(g, random, 46, 'c', ['D'], [28, 44, 88, 52]);
  const markers = {
    humanArrival: [[6, 50], [16, 13]],
    yautjaDrop: [[90, 63]],
    'piece:token': [[34, 43], [27, 42], [36, 58]],
    'piece:fuse': [[55, 40], [72, 45], [69, 52]],
    'piece:radio': [[27, 54], [83, 51], [84, 44]],
    extraction: [[58, 66]],
    radioMast: [[52, 48]],
    'zone:mirrors': [[40, 54], [49, 61]],
  };
  const beach = [markers.humanArrival[0]];
  clear(g, Object.values(markers).flat().filter(point => !beach.includes(point)), 'D', ['c', 'x', 'X', 'w', 'L', 'l', 'P', 'q', 'p', '~']);
  paint(g, 58, 66, '='); paint(g, 16, 13, '='); paint(g, 6, 50, '.');
  // The promenade stays open from the gate to the end of the pier.
  for (let x = 20; x <= 90; x++) for (let z = 47; z <= 49; z++) if (g[z][x] === 'c') g[z][x] = 'D';
  return {id: 'isles-gull-pier-reverse-v2', name: 'Gull Pier · De nuit · Chasse inversée', seed: 6040, legend: usedLegend(g, LEGEND_PIER), rows: rows(g), markers};
}

const LEGEND_RUINS = {
  '~': {kind: 'water', height: -1.2},
  'f': {kind: 'ford', height: -0.35},
  '=': {kind: 'road', height: 0},
  ',': {kind: 'grass', height: 0},
  'm': {kind: 'mud', height: 0},
  'D': {kind: 'road', height: 0.5},
  'c': {kind: 'crate', height: 1, ground: 'road'},
  'p': {kind: 'ruin', height: 2},
  'q': {kind: 'ruin', height: 4},
  '^': {kind: 'ruin', height: 6.5},
  'B': {kind: 'building', height: 9},
  'W': {kind: 'wall', height: 6},
  'x': {kind: 'roof', height: 3.5},
  'P': {kind: 'pillar', height: 14},
  'r': {kind: 'rock', height: 2},
  'd': {kind: 'deadtree', height: 5, ground: 'mud'},
  'b': {kind: 'bush', height: 0, ground: 'mud'},
};

/** Ashgrove · Les ruines (ISLES_FICHES_MISSIONS §5; extension §10): the town burnt in 2003 inside the quarantine wall. Blocks
 * of gutted buildings on a grid of streets, the crater of ground zero in the middle, the flooded metro trench, the collapsed
 * harbour to the south-east, the hole in the west wall, and to the north the wall with its gate, its watchtower and its
 * guard post; the helicopter waits on the pad beyond it. */
function ashgrove() {
  const random = rng(2003);
  const g = grid(96, 96, '=');
  // Beyond the wall: grass and the helicopter pad. The wall, its gate, the watchtower and the guard post.
  rect(g, 0, 0, 95, 11, ','); rect(g, 63, 3, 75, 9, '='); rect(g, 67, 10, 70, 11, '=');
  rect(g, 0, 12, 95, 13, 'W'); rect(g, 67, 12, 70, 13, '=');
  paint(g, 62, 15, 'P'); rect(g, 28, 14, 31, 15, 'x');
  // West and east walls; the hole in the west wall.
  rect(g, 0, 14, 1, 95, 'W'); rect(g, 94, 14, 95, 68, 'W'); rect(g, 0, 86, 1, 88, '=');
  // Blocks: gutted buildings of several heights, some still standing; holes and rubble in each.
  const kinds = ['p', 'q', 'q', '^', '^', 'B'];
  for (let bz = 0; bz < 5; bz++) for (let bx = 0; bx < 6; bx++) {
    const x0 = 5 + bx * 14, z0 = 18 + bz * 14;
    for (let z = z0; z <= z0 + 8; z++) for (let x = x0; x <= x0 + 9; x++) paint(g, x, z, kinds[Math.floor(random() * kinds.length)]);
    const whole = random() < 0.15;
    if (whole) rect(g, x0, z0, x0 + 9, z0 + 8, 'B');
    else for (let i = 0; i < 2; i++) {
      const hx = x0 + 1 + Math.floor(random() * 6), hz = z0 + 1 + Math.floor(random() * 5);
      rect(g, hx, hz, hx + 2, hz + 2, random() < 0.5 ? '=' : 'm');
    }
  }
  // The steeple of the church and the tower of the hospital.
  paint(g, 75, 60, 'P'); paint(g, 14, 32, 'P');
  // Ash on the streets nearer the crater, then ground zero: a bowl of ash ringed with rubble.
  for (let z = 14; z < 96; z++) for (let x = 2; x < 94; x++) if (g[z][x] === '=' && Math.hypot(x - 48, z - 50) < 24 && random() < 0.5) g[z][x] = 'm';
  ellipse(g, 48, 50, 10, 10, 'm'); scatter(g, random, 40, 'r', ['m'], [37, 39, 59, 61]); ellipse(g, 48, 50, 5, 5, 'm');
  // The flooded metro trench, the collapsed harbour with its stranded hulls and its broken quay.
  rect(g, 19, 59, 41, 60, 'f');
  rect(g, 60, 87, 95, 95, '~'); rect(g, 89, 69, 95, 95, '~'); rect(g, 60, 85, 88, 86, 'D');
  ellipse(g, 72, 91, 6, 2, 'q'); ellipse(g, 92, 78, 2, 5, 'q'); for (const x of [64, 80]) paint(g, x, 88, 'P');
  // Burnt cars, overturned buses, dead trees and scrub.
  scatter(g, random, 150, 'c', ['=', 'm'], [2, 14, 93, 84]); scatter(g, random, 70, 'd', ['m', '='], [2, 14, 93, 84]); scatter(g, random, 90, 'b', ['m']);
  rect(g, 72, 28, 74, 29, 'c');
  const markers = {
    humanArrival: [[3, 87], [80, 83]],
    yautjaDrop: [[45, 24]],
    'piece:wallCode': [[61, 16], [32, 17], [73, 30]],
    'piece:battery': [[17, 31], [30, 60], [59, 73]],
    'piece:flares': [[31, 45], [73, 58], [45, 73]],
    extraction: [[69, 6]],
    radioMast: [[58, 16]],
    groundZero: [[48, 50]],
  };
  clear(g, Object.values(markers).flat(), '=', ['c', 'p', 'q', '^', 'B', 'W', 'x', 'P', 'r', 'd', '~']);
  // The streets keep a lane free of wrecks, so every place can be reached on foot.
  const lane = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (['c', 'd', 'r'].includes(g[z][x])) g[z][x] = 'm'; };
  for (let i = 0; i < 6; i++) lane(16 + i * 14, 14, 17 + i * 14, 84);
  for (let i = 0; i < 5; i++) lane(2, 28 + i * 14, 88, 29 + i * 14);
  lane(2, 15, 93, 16); lane(2, 84, 88, 84); lane(2, 86, 4, 88);
  return {id: 'isles-ashgrove-reverse-v2', name: 'Ashgrove · Les ruines · Chasse inversée', seed: 2003, legend: usedLegend(g, LEGEND_RUINS), rows: rows(g), markers};
}

const outputs = [['app/game/data/islesReverseHuntV2MapFrostIsle.json', frostIsle()], ['app/game/data/islesReverseHuntV2MapGullPier.json', gullPier()],
  ['app/game/data/islesReverseHuntV2MapAshgrove.json', ashgrove()]];
let stale = false;
for (const [file, map] of outputs) {
  const text = JSON.stringify(map, null, 1) + '\n';
  if (process.argv.includes('--check')) {
    const current = await readFile(root + file, 'utf8').catch(() => '');
    if (current !== text) { stale = true; process.stderr.write(file + ' est à régénérer.\n'); }
  } else {
    await writeFile(root + file, text);
    process.stdout.write(file + ' · ' + map.rows[0].length + ' × ' + map.rows.length + '\n');
  }
}
if (stale) process.exitCode = 1;
