#!/usr/bin/env node
/** The Isles V1 · writes the prototype maps as data (app/game/data/islesMap*.json): the test island, and the maps of
 * the Chasse inversée on Verdant, Tallgrass, Saltmarsh and Hollowpine, and the two city maps of Calder (the docks) and Dustwater.
 * Deterministic: the same seed always gives the same rows. `--check` fails when the
 * committed JSON differs from what this script would write. */
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

/** Tile legend of the test island and of Verdant. Height is the top of the column in metres. */
const LEGEND = {
  '~': {kind: 'water', height: -1.2},
  'f': {kind: 'ford', height: -0.35},
  '.': {kind: 'sand', height: 0},
  ',': {kind: 'grass', height: 0},
  'j': {kind: 'jungle', height: 0},
  'm': {kind: 'mud', height: 0},
  '=': {kind: 'road', height: 0},
  'b': {kind: 'bush', height: 0},
  'c': {kind: 'crate', height: 1},
  'r': {kind: 'rock', height: 3},
  'R': {kind: 'rock', height: 6},
  'T': {kind: 'tree', height: 7},
  '#': {kind: 'wall', height: 5},
  'H': {kind: 'roof', height: 3.5},
  'P': {kind: 'pillar', height: 10},
  'p': {kind: 'ruin', height: 2},
  'q': {kind: 'ruin', height: 4},
  '^': {kind: 'ruin', height: 6.5},
};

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

function grid(width, depth, fill) {
  return Array.from({length: depth}, () => Array.from({length: width}, () => fill));
}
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
function island(g, cx, cz, radius, random, wobble) {
  const phases = [random() * 6.28, random() * 6.28, random() * 6.28];
  for (let z = 0; z < g.length; z++) {
    for (let x = 0; x < g[0].length; x++) {
      const angle = Math.atan2(z - cz, x - cx), d = Math.hypot(x - cx, z - cz);
      const edge = radius + wobble * (Math.sin(3 * angle + phases[0]) * .5 + Math.sin(5 * angle + phases[1]) * .3 + Math.sin(8 * angle + phases[2]) * .2);
      if (d < edge - 2) g[z][x] = ','; else if (d < edge) g[z][x] = '.';
    }
  }
}
function line(g, points, width, char, only) {
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
    for (let s = 0; s <= steps; s++) {
      const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
      ellipse(g, x, z, width / 2, width / 2, char, only);
    }
  }
}
function scatter(g, random, count, char, only, box = [0, 0, g[0].length - 1, g.length - 1]) {
  for (let i = 0; i < count; i++) {
    const x = box[0] + Math.floor(random() * (box[2] - box[0] + 1)), z = box[1] + Math.floor(random() * (box[3] - box[1] + 1));
    if (inside(g, x, z) && only.includes(g[z][x])) g[z][x] = char;
  }
}
const rows = g => g.map(row => row.join(''));

/** Small test island for the view prototype and the network test (step 1 and 2). */
function testIsland() {
  const random = rng(1121);
  const g = grid(48, 48, '~');
  island(g, 24, 24, 21, random, 1.6);
  ellipse(g, 35, 14, 6.5, 5, 'r', [',', '.']);
  ellipse(g, 36, 13, 3.2, 2.6, 'R', ['r']);
  for (const [x, z] of [[12, 29], [15, 31], [13, 33], [17, 28], [10, 32], [16, 34], [19, 31], [11, 27]]) ellipse(g, x, z, 1.2, 1.2, 'T', [',', '.']);
  scatter(g, random, 40, 'b', [','], [6, 22, 22, 40]);
  rect(g, 20, 34, 28, 40, '#');
  rect(g, 21, 35, 27, 39, ',');
  paint(g, 24, 34, ','); paint(g, 28, 37, ',');
  rect(g, 9, 12, 13, 15, 'H');
  for (const [x, z] of [[22, 36], [26, 38], [30, 30], [31, 30], [31, 31], [18, 18]]) paint(g, x, z, 'c');
  rect(g, 27, 25, 27, 26, 'P');
  line(g, [[6, 24], [24, 24], [24, 33]], 1, '=', [',', '.']);
  return {
    id: 'isles-test-island-v1', name: 'Île de test', seed: 1121, legend: LEGEND, rows: rows(g),
    markers: {
      spawn: [[24, 27]],
      prey: [[18, 21]],
      netSpawns: [[22, 27], [26, 27], [22, 29], [26, 29], [20, 25], [28, 23], [18, 26], [24, 30]],
    },
  };
}

/** Verdant map for the reverse hunt: river, falls, poacher camp, airstrip, coastal village, pyramid. */
function verdant() {
  const random = rng(7);
  const g = grid(96, 96, '~');
  island(g, 48, 47, 44, random, 2.4);
  for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) if (g[z][x] === ',') g[z][x] = 'j';
  // Jungle canopy, dense but with understorey corridors.
  scatter(g, random, 2300, 'T', ['j']);
  scatter(g, random, 900, 'b', ['j']);
  // Falls and the cliff line on the north-west, the river down to the east coast.
  line(g, [[14, 18], [30, 12], [44, 10]], 3, 'R', ['j', 'T', 'b', '.']);
  line(g, [[12, 22], [30, 16], [44, 14]], 2, 'r', ['j', 'T', 'b']);
  const river = [[30, 13], [33, 24], [42, 34], [55, 40], [68, 42], [80, 48], [93, 50]];
  line(g, river, 4, '~', ['j', 'T', 'b', 'r', 'R', '.']);
  line(g, [[62, 41], [72, 44]], 7, '~', ['j', 'T', 'b', '.']); // pool of the seaplane
  for (const [x, z] of [[37, 29], [50, 39]]) ellipse(g, x, z, 2.6, 2.6, 'f', ['~']); // two fords
  // Pyramid of the altar above the canopy, north-east.
  ellipse(g, 70, 18, 6, 6, 'p', ['j', 'T', 'b']);
  ellipse(g, 70, 18, 4, 4, 'q', ['p']);
  ellipse(g, 70, 18, 2, 2, '^', ['q']);
  // Poacher camp clearing, west of the river.
  ellipse(g, 20, 46, 8, 7, 'm', ['j', 'T', 'b']);
  rect(g, 16, 42, 19, 44, 'H'); rect(g, 23, 48, 26, 50, 'H'); rect(g, 14, 50, 16, 52, 'H');
  for (const [x, z] of [[21, 44], [22, 44], [18, 49], [25, 45]]) paint(g, x, z, 'c');
  // Hidden airstrip with the generator shed, north of the river.
  rect(g, 44, 24, 62, 26, '=');
  for (let z = 22; z <= 28; z++) for (let x = 42; x <= 64; x++) if (['T', 'b'].includes(g[z][x])) g[z][x] = 'j';
  rect(g, 58, 21, 60, 22, 'H');
  // Coastal village on the south shore, where the humans land.
  ellipse(g, 46, 82, 11, 6, ',', ['j', 'T', 'b', '.']);
  rect(g, 40, 80, 42, 82, 'H'); rect(g, 48, 79, 50, 81, 'H'); rect(g, 52, 83, 54, 85, 'H');
  // Trails that the human team can follow.
  line(g, [[46, 88], [46, 70], [38, 58], [24, 50]], 2, 'm', ['j', 'T', 'b']);
  line(g, [[46, 70], [52, 52], [50, 40]], 2, 'm', ['j', 'T', 'b']);
  line(g, [[50, 38], [52, 27]], 2, 'm', ['j', 'T', 'b']);
  line(g, [[56, 54], [66, 46]], 2, 'm', ['j', 'T', 'b']);
  line(g, [[60, 26], [68, 24]], 2, 'm', ['j', 'T', 'b']);
  const keep = [[46, 88], [21, 45], [17, 47], [24, 43], [59, 23], [47, 25], [56, 27], [44, 81], [51, 82], [47, 85], [66, 46], [70, 25], [24, 52]];
  for (const [x, z] of keep) if (['T', 'b', 'H', 'c', '~'].includes(g[z][x])) g[z][x] = 'm';
  return {
    id: 'isles-verdant-reverse-v1', name: 'Verdant · Chasse inversée', seed: 7, legend: LEGEND, rows: rows(g),
    markers: {
      humanArrival: [[46, 88]],
      yautjaDrop: [[70, 25]],
      'piece:radio': [[21, 45], [17, 47], [24, 43]],
      'piece:battery': [[59, 23], [47, 25], [56, 27]],
      'piece:flares': [[44, 81], [51, 82], [47, 85]],
      extraction: [[66, 46]],
      radioMast: [[24, 52]],
    },
  };
}

/** Legend of the three islands of step 5 (Chasse inversée on Tallgrass, Saltmarsh and Hollowpine). `base` and `ground`
 * say what a tree, a shrub or a building stands on (islesMapV1). Hollowpine has three ground levels: 0, 3 and 6 m. */
const LEGEND_ISLANDS = {
  ...LEGEND,
  // Tallgrass: open savanna, tall grass that hides a body, a few acacias, kopjes.
  's': {kind: 'savanna', height: 0},
  'g': {kind: 'crop', height: 0, ground: 'savanna'},
  'a': {kind: 'tree', height: 5, ground: 'savanna'},
  'k': {kind: 'rock', height: 2},
  'C': {kind: 'crate', height: 1, ground: 'savanna'},
  // Saltmarsh: reeds and cypresses on the mud, boardwalks on stilts half a metre above the water.
  'e': {kind: 'reed', height: 0, ground: 'mud'},
  'Y': {kind: 'tree', height: 7, ground: 'mud'},
  'W': {kind: 'road', height: 0.5},
  'K': {kind: 'crate', height: 1, ground: 'ford'},
  // Hollowpine: ground at 3 m and 6 m, snow of the pass, trail ramps of half a metre per tile, pines of 9 m on each level.
  'u': {kind: 'grass', height: 3},
  'U': {kind: 'grass', height: 6},
  'n': {kind: 'snow', height: 6},
  'v': {kind: 'road', height: 3},
  'V': {kind: 'road', height: 6},
  '1': {kind: 'road', height: 0.5}, '2': {kind: 'road', height: 1}, '3': {kind: 'road', height: 1.5}, '4': {kind: 'road', height: 2}, '5': {kind: 'road', height: 2.5},
  '6': {kind: 'road', height: 3.5}, '7': {kind: 'road', height: 4}, '8': {kind: 'road', height: 4.5}, '9': {kind: 'road', height: 5}, '0': {kind: 'road', height: 5.5},
  'i': {kind: 'pine', height: 9, base: 0, ground: 'grass'},
  'I': {kind: 'pine', height: 12, base: 3, ground: 'grass'},
  'J': {kind: 'pine', height: 15, base: 6, ground: 'grass'},
  'h': {kind: 'roof', height: 6.5, base: 3, ground: 'road'},
  'G': {kind: 'roof', height: 9.5, base: 6, ground: 'road'},
  'L': {kind: 'pillar', height: 13, base: 3, ground: 'road'},
  'M': {kind: 'pillar', height: 16, base: 6, ground: 'road'},
  'o': {kind: 'rock', height: 5},
  'O': {kind: 'rock', height: 8},
};
const usedLegend = (g, legend) => Object.fromEntries(Object.entries(legend).filter(([char]) => g.some(row => row.includes(char))));
/** Smooth field in -1.6..1.6 from three phases, for grass belts and channels. */
const field = (phases, a, b, c) => (x, z) => Math.sin(x / a + phases[0]) + Math.sin(z / b + phases[1]) * 0.9 + Math.sin((x - z) / c + phases[2]) * 0.7;
/** Makes the tile under each point open ground of the given character. */
function clear(g, points, char, blocked) { for (const [x, z] of points) if (blocked.includes(g[z][x])) g[z][x] = char; }

/** Tallgrass · L'aérodrome (ISLES_FICHES_MISSIONS §5): open savanna, tall grass as the only cover, ranch, lodge, waterhole, airstrip. */
function tallgrass() {
  const random = rng(1403);
  const g = grid(96, 96, '~');
  island(g, 48, 47, 44, random, 2.4);
  const belts = field([random() * 6.28, random() * 6.28, random() * 6.28], 4.2, 5.1, 6.3);
  for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) if (g[z][x] === ',') g[z][x] = belts(x, z) > -0.35 ? 'g' : 's';
  // Kopjes: rock piles the hunter can stand on, the only heights of the plain.
  for (const [x, z] of [[62, 44], [30, 46], [70, 72]]) { ellipse(g, x, z, 3.2, 2.6, 'k', ['s', 'g']); ellipse(g, x, z, 1.8, 1.4, 'r', ['k']); }
  paint(g, 62, 44, 'R');
  scatter(g, random, 60, 'a', ['s', 'g']);
  // Ranch in the south, where the 4×4 leaves the team.
  ellipse(g, 46, 83, 11, 5.5, 's', ['g', 'a', '.']);
  rect(g, 41, 80, 44, 82, 'H'); rect(g, 50, 83, 52, 85, 'H');
  for (let x = 34; x <= 39; x++) { paint(g, x, 81, '#'); paint(g, x, 86, '#'); }
  for (let z = 82; z <= 85; z++) paint(g, 34, z, '#');
  // Halcyon lodge in the north-west, in a ring of rocks, and its wrecked enclosures.
  ellipse(g, 24, 23, 8, 6.5, 's', ['g', 'a', '.']);
  for (let i = 0; i < 40; i++) { const angle = i / 40 * 6.283, x = Math.round(24 + Math.cos(angle) * 8.5), z = Math.round(23 + Math.sin(angle) * 7); if (i % 8 > 2) paint(g, x, z, 'k'); }
  rect(g, 20, 19, 24, 21, 'H'); rect(g, 27, 18, 29, 19, 'H');
  ellipse(g, 37, 32, 6, 5, 's', ['g', 'a']);
  for (let x = 33; x <= 41; x++) { if (x % 4) paint(g, x, 29, '#'); if (x % 3) paint(g, x, 35, '#'); }
  for (let z = 30; z <= 34; z++) { if (z !== 32) paint(g, 33, z, '#'); if (z % 2) paint(g, 41, z, '#'); }
  // Bush airstrip in the north-east: runway, hangar, fuel tank.
  ellipse(g, 66, 23, 15, 5.5, 's', ['g', 'a', '.']);
  rect(g, 54, 24, 78, 26, '=');
  rect(g, 57, 18, 60, 20, 'H');
  paint(g, 66, 20, 'C'); paint(g, 67, 20, 'C'); paint(g, 66, 19, 'C');
  // Waterhole in the middle of the plain.
  ellipse(g, 48, 54, 7, 6.5, 'm', ['s', 'g', 'a']); ellipse(g, 48, 54, 5, 4.5, 'f', ['m']); ellipse(g, 48, 54, 3.2, 2.8, '~', ['f']);
  // Watchtower and the wreck of a jeep.
  ellipse(g, 70, 58, 2.5, 2.5, 's', ['g', 'a']); paint(g, 70, 58, 'P');
  ellipse(g, 24, 62, 2.5, 2.5, 's', ['g', 'a']); paint(g, 24, 61, 'C'); paint(g, 25, 61, 'C');
  // Dirt tracks: on them a human is in the open.
  const open = ['s', 'g', 'a'];
  line(g, [[46, 84], [47, 70], [52, 61], [58, 44], [62, 27]], 2, '=', open);
  line(g, [[44, 60], [36, 46], [38, 36], [28, 27]], 2, '=', open);
  line(g, [[46, 76], [34, 68], [26, 63]], 2, '=', open);
  line(g, [[54, 58], [68, 59]], 2, '=', open);
  const markers = {
    humanArrival: [[46, 85]],
    yautjaDrop: [[14, 50]],
    'piece:keys': [[23, 24], [45, 84], [59, 22]],
    'piece:fuel': [[66, 22], [48, 61], [37, 32]],
    'piece:chart': [[27, 21], [71, 59], [24, 63]],
    extraction: [[74, 25]],
    radioMast: [[63, 22]],
  };
  clear(g, Object.values(markers).flat(), 's', ['g', 'a', 'k', 'r', 'H', 'C', '#', '~', 'P', '.']);
  return {id: 'isles-tallgrass-reverse-v1', name: 'Tallgrass · Chasse inversée', seed: 1403, legend: usedLegend(g, LEGEND_ISLANDS), rows: rows(g), markers};
}

/** Saltmarsh · Le bayou (ISLES_FICHES_MISSIONS §5): flooded marsh, channels to wade, a deep bayou, stilt village, refinery, airboat. */
function saltmarsh() {
  const random = rng(1512);
  const g = grid(96, 96, '~');
  island(g, 48, 47, 44, random, 2.4);
  const channels = field([random() * 6.28, random() * 6.28, random() * 6.28], 6, 7, 9);
  const pools = field([random() * 6.28, random() * 6.28, random() * 6.28], 11, 10, 13);
  for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) {
    if (g[z][x] === '.') g[z][x] = 'f';
    else if (g[z][x] === ',') g[z][x] = Math.abs(channels(x, z)) < 0.5 || pools(x, z) > 1.5 ? 'f' : 'm';
  }
  scatter(g, random, 1100, 'e', ['m']);
  scatter(g, random, 520, 'Y', ['m']);
  // The deep bayou from the north-west to the sea in the east; two boardwalk bridges and two fords cross it.
  const bayou = [[8, 32], [26, 38], [42, 46], [60, 50], [78, 47], [93, 46]];
  line(g, bayou, 3.4, '~', ['m', 'f', 'e', 'Y']);
  for (const [x, z] of [[20, 36], [69, 49]]) ellipse(g, x, z, 2.6, 3.4, 'f', ['~']);
  rect(g, 34, 38, 34, 46, 'W'); rect(g, 52, 44, 52, 53, 'W');
  // Bayou Cross, the village on stilts in the south, where the team arrives.
  ellipse(g, 46, 80, 11, 6.5, 'f', ['m', 'e', 'Y']);
  rect(g, 37, 78, 56, 78, 'W'); rect(g, 37, 82, 56, 82, 'W'); rect(g, 42, 75, 42, 86, 'W'); rect(g, 50, 75, 50, 86, 'W'); rect(g, 46, 82, 46, 70, 'W');
  rect(g, 38, 75, 40, 77, 'H'); rect(g, 44, 79, 48, 81, 'H'); rect(g, 52, 79, 54, 81, 'H'); rect(g, 44, 84, 47, 85, 'H'); rect(g, 52, 84, 54, 85, 'H');
  rect(g, 46, 70, 46, 81, 'W');
  // Hunting cabin on stilts, west.
  ellipse(g, 20, 44, 5, 4, 'f', ['m', 'e', 'Y']);
  rect(g, 17, 43, 23, 46, 'W'); rect(g, 19, 44, 21, 45, 'H');
  // The abandoned refinery in the north-east: walls, columns, the flare stack.
  ellipse(g, 70, 22, 10, 7.5, '=', ['m', 'f', 'e', 'Y']);
  for (let x = 63; x <= 77; x++) { if (x !== 70 && x !== 71) paint(g, x, 16, '#'); if (x < 68 || x > 72) paint(g, x, 28, '#'); }
  for (let z = 17; z <= 27; z++) { if (z !== 22 && z !== 23) paint(g, 63, z, '#'); if (z < 20 || z > 24) paint(g, 77, z, '#'); }
  for (const [x, z] of [[66, 19], [69, 19], [72, 19], [74, 25]]) paint(g, x, z, 'P');
  rect(g, 65, 23, 67, 25, 'H');
  // Jetty, wreck, watchtower, shrimp boat.
  ellipse(g, 30, 65, 4, 5, 'f', ['m', 'e', 'Y']); rect(g, 30, 59, 30, 68, 'W');
  ellipse(g, 61, 62, 4, 3.5, 'f', ['m', 'e', 'Y']); paint(g, 60, 61, 'K'); paint(g, 61, 61, 'K'); paint(g, 62, 62, 'K');
  paint(g, 54, 34, 'P');
  ellipse(g, 78, 63, 5, 4, 'f', ['m', 'e', 'Y']); rect(g, 76, 62, 80, 63, 'H'); rect(g, 75, 64, 81, 64, 'W');
  // The airboat dock at the mouth of the bayou, east.
  ellipse(g, 85, 53, 4, 3.5, 'f', ['m', 'e', 'Y']); rect(g, 81, 52, 87, 53, 'W'); rect(g, 86, 53, 86, 55, 'W');
  const markers = {
    humanArrival: [[46, 83]],
    yautjaDrop: [[24, 20]],
    'piece:propeller': [[22, 46], [70, 21], [30, 67]],
    'piece:fuel': [[69, 25], [51, 78], [61, 63]],
    'piece:radio': [[18, 43], [55, 35], [78, 64]],
    extraction: [[86, 55]],
    radioMast: [[84, 53]],
  };
  clear(g, Object.values(markers).flat(), 'm', ['e', 'Y', 'H', 'K', '#', '~', 'P']);
  return {id: 'isles-saltmarsh-reverse-v1', name: 'Saltmarsh · Chasse inversée', seed: 1512, legend: usedLegend(g, LEGEND_ISLANDS), rows: rows(g), markers};
}

/** Hollowpine · Le col (ISLES_FICHES_MISSIONS §5): a valley with the lake and the dam, a slope at 3 m, the pass at 6 m.
 * Humans change level by four trail ramps only; the hunter climbs the cliffs. */
function hollowpine() {
  const random = rng(1620);
  const g = grid(96, 96, '~');
  island(g, 48, 47, 44, random, 2.4);
  const mid = x => 46 + 3 * Math.sin(x / 9), high = x => 24 + 2.5 * Math.sin(x / 7 + 1);
  const ground = ['=', 'v', 'V'], grass = [',', 'u', 'U'], pine = ['i', 'I', 'J'];
  const level = (x, z) => z < high(x) ? 2 : z < mid(x) ? 1 : 0;
  for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) if (g[z][x] === ',' || g[z][x] === '.') { if (level(x, z) || g[z][x] === ',') g[z][x] = grass[level(x, z)]; }
  for (let z = 0; z < 13; z++) for (let x = 0; x < 96; x++) if (g[z][x] === 'U') g[z][x] = 'n';
  // Lake, dam and its machine room in the valley; the stream runs to the south coast.
  ellipse(g, 30, 62, 9, 6, '~', [',']);
  rect(g, 40, 58, 40, 66, '#');
  line(g, [[41, 64], [40, 76], [36, 90]], 1.6, 'f', [',', '.']);
  rect(g, 44, 60, 46, 62, 'H');
  // Chalets where the team arrives, and the sawmill with its log piles.
  rect(g, 44, 80, 46, 82, 'H'); rect(g, 55, 81, 57, 83, 'H'); rect(g, 49, 78, 51, 79, 'H');
  rect(g, 19, 73, 23, 75, 'H'); for (const [x, z] of [[25, 73], [26, 73], [25, 74], [20, 78], [21, 78]]) paint(g, x, z, 'c');
  // Lower station, power station and pylon on the slope; upper station and cave at the pass.
  rect(g, 47, 31, 50, 33, 'h'); paint(g, 53, 28, 'L'); rect(g, 70, 35, 71, 36, 'h');
  rect(g, 45, 8, 48, 10, 'G'); paint(g, 51, 18, 'M');
  for (const [x, z] of [[25, 16], [26, 16], [27, 16], [25, 17], [27, 17], [24, 17], [28, 17]]) paint(g, x, z, 'O');
  const caveMouth = [26, 17];
  for (const [x, z] of [[30, 38], [86, 36], [18, 34]]) ellipse(g, x, z, 1.6, 1.3, 'o', ['u']);
  for (const [x, z] of [[64, 60], [18, 60], [72, 76]]) ellipse(g, x, z, 1.6, 1.3, 'r', [',']);
  // Forest, then the trails cut through it on each level.
  for (let i = 0; i < 3; i++) scatter(g, random, [3300, 3300, 1800][i], pine[i], [grass[i]]);
  scatter(g, random, 260, 'b', [',']);
  const trail = points => {
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1], steps = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
      for (let s = 0; s <= steps; s++) for (let dz = 0; dz <= 1; dz++) for (let dx = 0; dx <= 1; dx++) {
        const x = Math.round(ax + (bx - ax) * s / steps) + dx, z = Math.round(az + (bz - az) * s / steps) + dz;
        if (!inside(g, x, z)) continue;
        const at = grass.concat(pine, ['b', 'n']).indexOf(g[z][x]);
        if (at >= 0) g[z][x] = ground[g[z][x] === 'b' ? 0 : g[z][x] === 'n' ? 2 : at % 3];
      }
    }
  };
  /** Ramp of three tiles wide going north from row `z0`: five tiles of half a metre, a landing below and one above. */
  const ramp = (x0, z0, lower) => {
    for (let x = x0; x <= x0 + 2; x++) {
      for (let z = z0 + 1; z <= z0 + 3; z++) g[z][x] = ground[lower];
      for (let i = 0; i < 5; i++) g[z0 - i][x] = (lower ? '67890' : '12345')[i];
      for (let z = z0 - 7; z <= z0 - 5; z++) g[z][x] = ground[lower + 1];
    }
  };
  // The lower ramps are at the two ends of the valley and the upper ramps in the middle: the way up zigzags.
  ramp(78, 50, 0); ramp(14, 52, 0); ramp(34, 27, 1); ramp(62, 27, 1);
  trail([[52, 84], [52, 70], [66, 60], [79, 54]]); trail([[52, 84], [47, 82]]); trail([[52, 76], [44, 66], [44, 63]]); trail([[44, 66], [26, 71], [24, 77]]);
  trail([[24, 70], [15, 55]]); trail([[79, 43], [68, 38], [52, 38], [48, 35]]); trail([[15, 45], [34, 34], [48, 35]]); trail([[52, 38], [63, 30]]);
  trail([[35, 30], [42, 34]]); trail([[35, 20], [27, 19]]); trail([[35, 20], [46, 12]]); trail([[63, 20], [48, 12]]); trail([[63, 20], [66, 14]]);
  const markers = {
    humanArrival: [[52, 84]],
    yautjaDrop: [[66, 14]],
    'piece:power': [[42, 59], [45, 63], [69, 38]],
    'piece:cabinKey': [[48, 35], [24, 77], [47, 83]],
    'piece:radio': [[26, 70], [46, 12], [26, 18]],
    extraction: [[54, 35]],
    radioMast: [[52, 37]],
    upperStation: [[46, 12]],
  };
  for (const [x, z] of [...Object.values(markers).flat(), caveMouth]) {
    const at = grass.concat(pine).indexOf(g[z][x]);
    if (at >= 3) g[z][x] = grass[at % 3]; else if (['b', 'c', 'H', 'r', '#', '~', 'f'].includes(g[z][x])) g[z][x] = ',';
  }
  return {id: 'isles-hollowpine-reverse-v1', name: 'Hollowpine · Chasse inversée', seed: 1620, relief: true, legend: usedLegend(g, LEGEND_ISLANDS), rows: rows(g), markers};
}

/** Tiles of the two city maps (step 6). Streets and quays are open ground; the buildings are columns the humans walk around and
 * the hunter climbs, of the heights of the zone in the archipelago (Calder, Old Harbor; Dustwater, low and flat).
 * Containers are stacked one or two high. */
const LEGEND_CITY = {
  '~': {kind: 'water', height: -1.2},
  '=': {kind: 'road', height: 0},
  '.': {kind: 'sand', height: 0},
  ',': {kind: 'grass', height: 0},
  'D': {kind: 'road', height: 0.5},
  'R': {kind: 'rail', height: 0},
  'c': {kind: 'crate', height: 1, ground: 'road'},
  'k': {kind: 'building', height: 2.6},
  'K': {kind: 'building', height: 5.2},
  'S': {kind: 'wall', height: 4},
  'B': {kind: 'building', height: 9},
  'h': {kind: 'roof', height: 12},
  'H': {kind: 'roof', height: 16},
  'T': {kind: 'roof', height: 22},
  'w': {kind: 'wall', height: 4.5},
  'W': {kind: 'wall', height: 6},
  'x': {kind: 'roof', height: 3.5},
  'X': {kind: 'roof', height: 8},
  'g': {kind: 'building', height: 2.6},
  'P': {kind: 'pillar', height: 20},
  'p': {kind: 'pillar', height: 10},
  'q': {kind: 'pillar', height: 13},
  'r': {kind: 'rock', height: 6},
  'b': {kind: 'bush', height: 0, ground: 'sand'},
  'y': {kind: 'cactus', height: 2.5, ground: 'sand'},
};

/** Calder · Les docks (ISLES_FICHES_MISSIONS §5; Old Harbor, zone 4.2 of ISLES_ARCHIPEL_ZONES §7): the harbour basin to the north
 * with the pier of the launch and a moored ship, the quay and its cranes, a labyrinth of containers, brick warehouses, the
 * harbour master's office, the port office, the guard post at the gate of the yard, a bar, and the fish market to the south. */
function calder() {
  const random = rng(4020);
  const g = grid(96, 96, '=');
  // The harbour basin and the east channel; the pier of the launch and the moored ship.
  rect(g, 0, 0, 95, 12, '~'); rect(g, 88, 0, 95, 40, '~');
  rect(g, 41, 1, 44, 12, '=');
  rect(g, 60, 3, 80, 10, 'S'); rect(g, 61, 4, 79, 9, 'D'); rect(g, 74, 5, 78, 8, 'B'); rect(g, 69, 10, 70, 12, 'D');
  // The quay (rows 13 to 18) with two gantry cranes whose legs stand on it.
  for (const x of [20, 25, 30, 35]) { paint(g, x, 13, 'P'); paint(g, x, 18, 'P'); }
  // The container yard: rows of containers in a brick pattern, one or two high, lanes of two tiles; some lanes are closed.
  for (let row = 0; row < 7; row++) {
    const z0 = 21 + row * 5;
    for (let x0 = 3 + (row % 2) * 4; x0 + 4 <= 37; x0 += 8) rect(g, x0, z0, x0 + 5, z0 + 2, random() < 0.45 ? 'K' : 'k');
    if (row < 6) for (let x0 = 7 + (row % 2) * 4; x0 + 1 <= 37; x0 += 16) if (random() < 0.6) rect(g, x0, z0 + 3, x0 + 1, z0 + 4, 'k');
  }
  // The fence of the yard with its gate, and the guard post.
  for (let x = 1; x <= 39; x++) if (x < 30 || x > 34) paint(g, x, 57, 'S');
  for (let z = 20; z <= 57; z++) paint(g, 39, z, z < 40 || z > 44 ? 'S' : '=');
  rect(g, 35, 59, 37, 61, 'x');
  // The harbour master's office and its tower, the port office, the brick warehouses.
  rect(g, 47, 20, 52, 24, 'h'); paint(g, 52, 20, 'q');
  rect(g, 55, 47, 60, 52, 'H');
  rect(g, 56, 21, 68, 31, 'B'); rect(g, 72, 21, 85, 31, 'B'); rect(g, 72, 35, 85, 43, 'h');
  // Brick blocks of Old Harbor around the market, with alleys.
  rect(g, 64, 47, 74, 56, 'H'); rect(g, 78, 47, 94, 56, 'T'); rect(g, 77, 49, 77, 53, '=');
  rect(g, 64, 70, 72, 80, 'h'); rect(g, 76, 70, 94, 80, 'H'); rect(g, 64, 84, 94, 94, 'h'); rect(g, 79, 84, 80, 94, '=');
  rect(g, 1, 62, 16, 72, 'h'); rect(g, 1, 76, 16, 94, 'H'); rect(g, 8, 76, 9, 94, '=');
  rect(g, 20, 62, 40, 66, 'B'); rect(g, 48, 62, 58, 66, 'B');
  // The bar on the corner of the market street.
  rect(g, 66, 60, 72, 64, 'X');
  // The fish market: rows of stalls, open lanes between them.
  for (let z = 72; z <= 90; z += 4) for (let x = 22; x <= 56; x += 5) { paint(g, x, z, 'c'); paint(g, x + 1, z, 'c'); }
  // Bollards and coils along the quay.
  scatter(g, random, 18, 'c', ['='], [4, 14, 86, 17]);
  const markers = {
    humanArrival: [[40, 92], [6, 23]],
    yautjaDrop: [[91, 66]],
    'piece:badge': [[57, 54], [38, 62], [20, 39]],
    'piece:launchKey': [[49, 26], [69, 66], [70, 33]],
    'piece:radio': [[22, 15], [55, 15], [65, 6]],
    extraction: [[42, 2]],
    radioMast: [[44, 15]],
  };
  clear(g, Object.values(markers).flat(), '=', ['c', 'k', 'K', 'S', 'P', 'B', 'h', 'H', 'T', 'x', 'X', 'q']);
  return {id: 'isles-calder-docks-reverse-v1', name: 'Calder · Les docks · Chasse inversée', seed: 4020, legend: usedLegend(g, LEGEND_CITY), rows: rows(g), markers};
}

/** Dustwater · Le train (ISLES_FICHES_MISSIONS §5; Redmesa, zone 1S.3): the low mining town of the desert. The main street and
 * its flat roofs joined over narrow alleys, the saloon, the bank, the sheriff's office, the church, the ore station with its
 * water tower and switch cabin on the railway, the workers' town, the motel on the road east. */
function dustwater() {
  const random = rng(1830);
  const g = grid(96, 96, '.');
  // Mesas and scrub at the edges of the town.
  for (const [x, z, rx, rz] of [[6, 6, 7, 5], [90, 90, 6, 7], [5, 92, 5, 4], [92, 70, 4, 6]]) ellipse(g, x, z, rx, rz, 'r', ['.']);
  scatter(g, random, 120, 'b', ['.']); scatter(g, random, 70, 'y', ['.']);
  // The railway (two tracks) and the ore station: platform, station, water tower, a string of empty wagons on the siding, switch cabin.
  rect(g, 0, 13, 95, 14, 'R'); rect(g, 8, 10, 30, 10, 'R'); line(g, [[30, 10], [36, 13]], 1, 'R', ['.']);
  rect(g, 10, 9, 28, 11, 'g'); for (let x = 13; x <= 28; x += 5) paint(g, x, 10, 'R');
  rect(g, 30, 16, 62, 18, '=');
  rect(g, 36, 19, 44, 24, 'W');
  paint(g, 52, 21, 'p');
  rect(g, 70, 9, 72, 11, 'x');
  // The main street east-west, the road to the motel, the side streets.
  rect(g, 4, 45, 95, 49, '='); rect(g, 46, 19, 49, 44, '='); rect(g, 46, 50, 49, 70, '=');
  // North side of the main street: flat roofs side by side, narrow alleys between the lots.
  const north = [[8, 13, 'w'], [16, 21, 'w'], [24, 33, 'w'], [36, 44, 'W'], [51, 56, 'w'], [58, 66, 'w'], [69, 75, 'w']];
  for (const [a, b, c] of north) rect(g, a, 35, b, 43, c);
  // South side: the bank, the store, the church and its steeple.
  const south = [[8, 14, 'w'], [17, 22, 'w'], [25, 33, 'W'], [36, 44, 'w'], [51, 57, 'w'], [60, 64, 'w']];
  for (const [a, b, c] of south) rect(g, a, 51, b, 59, c);
  rect(g, 67, 51, 73, 60, 'X'); paint(g, 70, 51, 'q');
  // The sheriff's car parked in front of the office.
  rect(g, 60, 46, 62, 46, 'g');
  // The workers' town: rows of barracks and the canteen.
  for (let z = 68; z <= 84; z += 6) for (let x = 10; x <= 40; x += 8) rect(g, x, z, x + 5, z + 2, 'x');
  rect(g, 56, 74, 64, 80, 'w');
  // The motel, in an L along the road east.
  rect(g, 80, 52, 92, 54, 'x'); rect(g, 90, 55, 92, 62, 'x');
  const markers = {
    humanArrival: [[10, 47], [86, 50]],
    yautjaDrop: [[90, 5]],
    'piece:switch': [[40, 25], [80, 13], [71, 12]],
    'piece:locoKey': [[62, 44], [40, 44], [29, 50]],
    'piece:radio': [[65, 44], [61, 47], [53, 22]],
    extraction: [[34, 13]],
    radioMast: [[40, 17]],
  };
  clear(g, Object.values(markers).flat(), '=', ['r', 'b', 'y', 'g', 'w', 'W', 'x', 'X', 'p', 'q']);
  return {id: 'isles-dustwater-reverse-v1', name: 'Dustwater · Le train · Chasse inversée', seed: 1830, legend: usedLegend(g, LEGEND_CITY), rows: rows(g), markers};
}
const outputs = [['app/game/data/islesMapTestV1.json', testIsland()], ['app/game/data/islesMapVerdantV1.json', verdant()],
  ['app/game/data/islesMapTallgrassV1.json', tallgrass()], ['app/game/data/islesMapSaltmarshV1.json', saltmarsh()], ['app/game/data/islesMapHollowpineV1.json', hollowpine()],
  ['app/game/data/islesMapCalderDocksV1.json', calder()], ['app/game/data/islesMapDustwaterV1.json', dustwater()]];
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
