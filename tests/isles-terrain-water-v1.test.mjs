import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTerrainWaterV1";
export * from "./app/game/isles/islesTerrainTidesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const nature = JSON.parse(await readFile('app/game/data/islesTerrainNatureV1.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const W = nature.water, T = nature.tides, C = nature.coasts, KINDS = F.ISLES_TERRAIN_WATER_KINDS_V1;
const code = kind => KINDS.indexOf(kind);
const SIZE = 64, CELL = 20, MID = (SIZE - 1) / 2, TINY = 1e-9;
const ISLAND_IDS = [...source.islands.map(island => island.id), source.chain.id];

/** A round island: a cone 120 m high whose shore is 26 cells from the centre, furrowed by five gullies;
 * `dent(ix, iz)` is added to the land. */
const cone = (dent = () => 0) => F.islesTerrainFieldV1(SIZE, SIZE, CELL, (ix, iz) => {
  const d = Math.hypot(ix - MID, iz - MID), h = 120 * (1 - d / 26);
  return h > 0 ? h + 1 + 30 * (d / 26) * (1 + Math.cos(5 * Math.atan2(iz - MID, ix - MID))) + dent(ix, iz) : -5;
});
/** A valley running south to the sea: steep at the top, nearly flat at the bottom, a flat floor between two steep sides. */
const valley = () => F.islesTerrainFieldV1(41, 200, CELL, (ix, iz) => {
  const down = 199 - iz, along = down <= 10 ? -3 : down < 110 ? 0.3 + (down - 10) * CELL * 0.004 : 0.3 + 100 * CELL * 0.004 + (down - 110) * CELL * 0.25;
  return down <= 10 ? along : along + Math.max(0, Math.abs(ix - 20) - 6) * 8;
});

/** The rules every network must obey: water goes down, and what does not leave by the edge ends in the sea. */
function assertNetwork(hydro, where) {
  const {to, filled, kind, field} = hydro, sea = code('sea');
  for (let i = 0; i < to.length; i++) {
    if (kind[i] === sea) { assert.equal(to[i], -1, 'la mer ne coule nulle part : ' + where); continue; }
    const ix = i % field.width, iz = (i - ix) / field.width, edge = ix === 0 || iz === 0 || ix === field.width - 1 || iz === field.depth - 1;
    if (to[i] < 0) { assert.ok(edge, 'seule une case du bord peut sortir du champ : ' + where + ' ' + ix + ',' + iz); continue; }
    assert.ok(filled[to[i]] < filled[i], 'l’eau descend : ' + where + ' ' + ix + ',' + iz);
    assert.ok(filled[i] >= field.heights[i] - TINY, 'la surface de l’eau n’est jamais sous le sol : ' + where);
  }
  for (const river of hydro.rivers) {
    for (let k = 1; k < river.cells.length; k++) assert.ok(filled[river.cells[k]] < filled[river.cells[k - 1]], 'aucune rivière ne monte : ' + where + ' rivière ' + river.id);
    assert.ok(river.dropMeters >= 0 && river.lengthMeters >= 0, where);
    if (river.end === 'confluence') assert.ok(river.into !== null && river.into !== river.id && hydro.rivers[river.into], 'confluent connu : ' + where);
  }
}
/** Follows a river through its confluences down to where its water ends. */
function finalEnd(hydro, river) {
  for (let guard = 0; guard <= hydro.rivers.length && river.end === 'confluence'; guard++) river = hydro.rivers[river.into];
  return river.end;
}

test('l’eau d’une île en cône coule vers le bas et rejoint toujours la mer', () => {
  const hydro = F.islesTerrainHydrologyV1(cone(), W);
  assertNetwork(hydro, 'cône');
  const sea = code('sea');
  let land = 0;
  for (let i = 0; i < hydro.kind.length; i++) if (hydro.kind[i] !== sea) { land++; assert.ok(F.islesTerrainReachesSeaV1(hydro, i), 'case ' + i + ' rejoint la mer'); }
  assert.ok(land > 1500, 'l’île a de la terre');
  assert.ok(hydro.rivers.length >= 4, 'plusieurs cours d’eau : ' + hydro.rivers.length);
  for (const river of hydro.rivers) assert.equal(finalEnd(hydro, river), 'sea', 'toute rivière finit en mer');
  assert.equal(hydro.lakes.length, 0, 'un cône sans creux n’a pas de lac');
});

test('la surface drainée se conserve : toute la pluie tombée sur l’île arrive à la mer', () => {
  const hydro = F.islesTerrainHydrologyV1(cone(), W), sea = code('sea');
  let land = 0, delivered = 0;
  for (let i = 0; i < hydro.kind.length; i++) {
    if (hydro.kind[i] === sea) continue;
    land++;
    if (hydro.to[i] >= 0 && hydro.kind[hydro.to[i]] === sea) delivered += hydro.area[i];
  }
  assert.ok(Math.abs(delivered - land * CELL * CELL) < 1e-3, delivered + ' m² livrés pour ' + land * CELL * CELL);
});

test('un creux devient un lac qui se déverse et repart vers la mer', () => {
  const pit = (ix, iz) => { const d = Math.hypot(ix - 40, iz - 30); return d < 5 ? -60 * (1 - d / 5) : 0; };
  const hydro = F.islesTerrainHydrologyV1(cone(pit), W);
  assertNetwork(hydro, 'cône creusé');
  assert.equal(hydro.lakes.length, 1, 'un seul lac');
  const lake = hydro.lakes[0];
  assert.ok(lake.maxDepth >= W.lakeMinDepth && lake.cells.length * CELL * CELL >= W.lakeMinAreaM2);
  assert.ok(lake.cells.includes(30 * SIZE + 40), 'le fond du creux est dans le lac');
  for (const cell of lake.cells) {
    assert.equal(KINDS[hydro.kind[cell]], 'lake');
    assert.ok(Math.abs(hydro.filled[cell] - lake.level) < W.epsilon * lake.cells.length + TINY, 'le lac est plat');
    assert.ok(F.islesTerrainReachesSeaV1(hydro, cell), 'le lac se vide vers la mer');
  }
  assert.ok(lake.outlet >= 0 && !lake.cells.includes(lake.outlet) && hydro.filled[lake.outlet] < lake.level, 'le déversoir est plus bas que le lac');
  const at = F.islesTerrainWaterAtV1(hydro, W, 40, 30);
  assert.equal(at.kind, 'lake'); assert.equal(at.label, 'lac');
  assert.ok(at.depthMeters > 10 && !at.fordable, 'le lac est profond : ' + at.depthMeters);
});

test('une vallée a sa source, son torrent, sa rivière et son estuaire ; une plaine basse et plate est un marais', () => {
  const hydro = F.islesTerrainHydrologyV1(valley(), W), summary = F.islesTerrainWaterSummaryV1(hydro);
  assertNetwork(hydro, 'vallée');
  for (const kind of ['source', 'torrent', 'river', 'estuary', 'sea']) assert.ok(summary.counts[kind] > 0, 'il y a : ' + kind + ' ' + JSON.stringify(summary.counts));
  assert.equal(summary.counts.wadi + summary.counts.ice, 0);
  // A low plain sloping 4 mm per metre to the sea: no course gathers, the ground is soaked.
  const plain = F.islesTerrainHydrologyV1(F.islesTerrainFieldV1(30, 70, CELL, (ix, iz) => iz >= 60 ? -3 : 0.2 + (59 - iz) * CELL * 0.004), W);
  assertNetwork(plain, 'plaine');
  const wet = F.islesTerrainWaterAtV1(plain, W, 15, 55);
  assert.ok(wet.kind === 'marsh' && wet.label === 'marais' && wet.fordable, 'le bas de la plaine est un marais : ' + wet.kind);
  assert.equal(F.islesTerrainWaterAtV1(plain, W, 15, 5).kind, 'none', 'le haut de la plaine est sec');
  assert.ok(summary.riversToSea >= 1 && summary.longestMeters > 150 * CELL, 'le fleuve descend toute la vallée : ' + summary.longestMeters);
  const main = hydro.rivers.reduce((a, b) => a.lengthMeters >= b.lengthMeters ? a : b), seen = main.cells.map(cell => KINDS[hydro.kind[cell]]);
  assert.equal(seen[0], 'source'); assert.equal(seen[seen.length - 1], 'estuary'); assert.equal(main.end, 'sea');
  assert.ok(seen.indexOf('torrent') < seen.indexOf('river') && seen.indexOf('river') < seen.indexOf('estuary'), 'torrent en haut, rivière ensuite, estuaire en bas');
  // The course grows downstream: wider at the mouth than under the source, within the limits of the data.
  const cellOf = i => F.islesTerrainWaterAtV1(hydro, W, i % 41, Math.floor(i / 41)), top = cellOf(main.cells[1]), mouth = cellOf(main.cells[main.cells.length - 1]);
  assert.ok(mouth.widthMeters > top.widthMeters && mouth.widthMeters <= W.width.max && top.widthMeters >= W.width.min);
  assert.ok(Math.abs(Math.hypot(mouth.flowX, mouth.flowZ) - 1) < 1e-9 && mouth.flowZ > 0, 'le courant va au sud, vers la mer');
  for (const cell of main.cells) { const water = cellOf(cell); assert.ok(water.surface >= hydro.field.heights[cell] - TINY && water.depthMeters <= W.depth.max); }
});

test('le climat change l’eau : lits à sec en climat aride, cours gelés en climat polaire, plus d’eau sous les tropiques', () => {
  const wet = F.islesTerrainWaterSummaryV1(F.islesTerrainHydrologyV1(valley(), W, 'tropical humide'));
  const mild = F.islesTerrainWaterSummaryV1(F.islesTerrainHydrologyV1(valley(), W, 'tempéré'));
  const dry = F.islesTerrainWaterSummaryV1(F.islesTerrainHydrologyV1(valley(), W, 'aride'));
  const cold = F.islesTerrainWaterSummaryV1(F.islesTerrainHydrologyV1(valley(), W, 'polaire'));
  assert.ok(dry.counts.wadi > 0 && dry.counts.torrent + dry.counts.river + dry.counts.marsh === 0, JSON.stringify(dry.counts));
  assert.ok(cold.counts.ice > 0 && cold.counts.torrent + cold.counts.river === 0, JSON.stringify(cold.counts));
  const courses = s => s.counts.source + s.counts.torrent + s.counts.river + s.counts.estuary + s.counts.wadi + s.counts.ice;
  assert.ok(courses(wet) > courses(mild) && courses(mild) > courses(dry), 'plus il pleut, plus le réseau est dense');
  assert.deepEqual(F.islesTerrainClimateWaterV1(W, 'climat inconnu'), W.climates.default);
  for (const island of source.islands) assert.ok(F.islesTerrainClimateWaterV1(W, island.climate).runoff > 0, island.id);
  const dryHydro = F.islesTerrainHydrologyV1(valley(), W, 'aride'), bed = dryHydro.kind.indexOf(code('wadi'));
  const water = F.islesTerrainWaterAtV1(dryHydro, W, bed % 41, Math.floor(bed / 41));
  assert.ok(water.depthMeters === 0 && water.widthMeters > 0 && water.fordable && water.label === 'lit à sec');
});

test('le réseau est déterministe et chaque genre d’eau a son nom français', () => {
  const a = F.islesTerrainHydrologyV1(cone(), W), b = F.islesTerrainHydrologyV1(cone(), W);
  assert.deepEqual([...a.to], [...b.to]); assert.deepEqual([...a.kind], [...b.kind]); assert.deepEqual(a.rivers, b.rivers);
  for (const kind of KINDS) assert.ok(typeof W.labels[kind] === 'string' && W.labels[kind].length > 2, kind);
});

test('sur le vrai relief de Verdant, l’eau descend, les rivières ne montent pas et rejoignent la mer', () => {
  const world = F.createArchipelagoWorldV1(source, 900, living), island = source.islands.find(item => item.id === 'verdant');
  const perKm = source.scale * 1000, step = 32, tile = world.map.tileMeters;
  const xs = island.outline.map(p => p[0] * perKm), zs = island.outline.map(p => p[1] * perKm), x0 = Math.min(...xs) - 200, z0 = Math.min(...zs) - 200;
  const width = Math.ceil((Math.max(...xs) + 200 - x0) / step), depth = Math.ceil((Math.max(...zs) + 200 - z0) / step);
  // The generator draws the sea and its own river beds below zero: both are outlets here.
  const field = F.islesTerrainFieldV1(width, depth, step, (ix, iz) => world.tileAt(Math.floor((x0 + ix * step) / tile), Math.floor((z0 + iz * step) / tile)).base);
  const hydro = F.islesTerrainHydrologyV1(field, W, island.climate), summary = F.islesTerrainWaterSummaryV1(hydro);
  assertNetwork(hydro, 'Verdant');
  assert.ok(summary.land > 5000, 'terre échantillonnée : ' + summary.land);
  assert.ok(hydro.rivers.length >= 10 && summary.riversToSea >= 3, hydro.rivers.length + ' cours d’eau, ' + summary.riversToSea + ' jusqu’à l’eau');
  for (const river of hydro.rivers) assert.notEqual(finalEnd(hydro, river), 'edge', 'aucune rivière ne sort du champ : il est bordé par la mer');
  assert.ok(summary.counts.torrent > 0 && summary.counts.river > 0, JSON.stringify(summary.counts));
});

test('la marée reste bornée par le marnage de chaque île, à toute heure', () => {
  for (const id of [...ISLAND_IDS, 'île inconnue', null]) {
    const bounds = F.islesTerrainTideBoundsV1(T, id); let low = Infinity, high = -Infinity;
    for (let h = -200; h <= 60 * 24; h += 0.1) {
      const level = F.islesTerrainTideLevelV1(T, id, h);
      assert.ok(Number.isFinite(level) && level >= bounds.low - TINY && level <= bounds.high + TINY, id + ' à ' + h + ' h : ' + level);
      low = Math.min(low, level); high = Math.max(high, level);
    }
    assert.ok(high > bounds.high - bounds.rangeMeters * 0.02, 'la pleine mer de vive-eau est atteinte : ' + id);
    assert.ok(low < T.datumMeters - bounds.rangeMeters * 0.3, 'la mer descend : ' + id);
    assert.ok(Math.abs(bounds.high - bounds.low - bounds.rangeMeters) < TINY && bounds.rangeMeters > 0);
  }
  for (const id of ISLAND_IDS) assert.ok(T.islands[id], 'marnage écrit pour ' + id);
  assert.ok(T.islands.highland.rangeMeters > 5 * T.islands.solana.rangeMeters, 'grand marnage sur la lande, faible à Solana');
});

test('deux pleines mers par jour lunaire, vives-eaux et mortes-eaux, retard d’une île à l’autre', () => {
  const highs = [];
  for (let h = 0.05; h < 100; h += 0.05) {
    const [a, b, c] = [h - 0.05, h, h + 0.05].map(t => F.islesTerrainTideLevelV1(T, 'highland', t));
    if (b > a && b >= c) highs.push(h);
  }
  assert.ok(highs.length >= 7, highs.length + ' pleines mers en 100 h');
  for (let i = 1; i < highs.length; i++) assert.ok(Math.abs(highs[i] - highs[i - 1] - T.periodHours) < 1, 'écart ' + (highs[i] - highs[i - 1]));
  const rangeOver = from => { let lo = Infinity, hi = -Infinity; for (let h = from; h < from + 25; h += 0.1) { const l = F.islesTerrainTideLevelV1(T, 'highland', h); lo = Math.min(lo, l); hi = Math.max(hi, l); } return hi - lo; };
  const spring = rangeOver(0), neap = rangeOver(T.springCycleHours / 2 - 12);
  assert.ok(neap < spring * 0.75 && neap > spring * T.neapShare * 0.8, 'vive-eau ' + spring + ' m, morte-eau ' + neap + ' m');
  const lag = T.islands.saltmarsh.lagHours - T.islands.highland.lagHours;
  assert.ok(lag > 0);
  assert.ok(Math.abs(F.islesTerrainTideLevelV1(T, 'saltmarsh', 30 + lag) / T.islands.saltmarsh.rangeMeters - F.islesTerrainTideLevelV1(T, 'highland', 30) / T.islands.highland.rangeMeters) < 1e-9, 'même marée, plus tard');
  assert.equal(F.islesTerrainWorldHoursV1({day: 2, hour: 6.5}), 54.5);
});

test('l’état de la marée annonce la prochaine pleine mer et la prochaine basse mer', () => {
  for (const hours of [0, 2, 5, 7.3, 11, 100.4, 500]) {
    const state = F.islesTerrainTideStateV1(T, 'grayhaven', hours);
    assert.ok(state.share >= 0 && state.share <= 1 && state.spring >= 0 && state.spring <= 1);
    assert.ok(['low', 'rising', 'high', 'falling'].includes(state.phase) && state.label === T.labels[state.phase]);
    assert.ok(state.nextHighIn >= 0 && state.nextHighIn <= T.periodHours * 1.6 && state.nextLowIn >= 0 && state.nextLowIn <= T.periodHours * 1.6, JSON.stringify(state));
    const atHigh = F.islesTerrainTideLevelV1(T, 'grayhaven', hours + state.nextHighIn), atLow = F.islesTerrainTideLevelV1(T, 'grayhaven', hours + state.nextLowIn);
    assert.ok(atHigh > atLow, 'pleine mer plus haute que basse mer : ' + hours);
    for (const side of [-1, 1]) {
      assert.ok(F.islesTerrainTideLevelV1(T, 'grayhaven', hours + state.nextHighIn + side) < atHigh + 0.02, 'la pleine mer annoncée est un sommet');
      assert.ok(F.islesTerrainTideLevelV1(T, 'grayhaven', hours + state.nextLowIn + side) > atLow - 0.02, 'la basse mer annoncée est un creux');
    }
    if (state.phase === 'rising') assert.ok(state.ratePerHour > 0 && state.nextHighIn < state.nextLowIn);
    if (state.phase === 'falling') assert.ok(state.ratePerHour < 0 && state.nextLowIn < state.nextHighIn);
  }
  assert.equal(F.islesTerrainTideStateV1(T, 'grayhaven', T.islands.grayhaven.lagHours).phase, 'high');
  assert.equal(F.islesTerrainTideStateV1(T, 'grayhaven', T.islands.grayhaven.lagHours + T.periodHours / 2).phase, 'low');
});

test('l’estran se découvre à marée basse et se recouvre à marée haute', () => {
  const id = 'highland', lag = T.islands[id].lagHours, high = lag, low = lag + T.periodHours / 2, bounds = F.islesTerrainTideBoundsV1(T, id);
  const mid = T.datumMeters + 0.3;
  assert.equal(F.islesTerrainForeshoreV1(T, id, mid, high), 'covered');
  assert.equal(F.islesTerrainForeshoreV1(T, id, mid, low), 'exposed');
  assert.equal(F.islesTerrainForeshoreV1(T, id, bounds.high + 0.5, high), 'land');
  assert.equal(F.islesTerrainForeshoreV1(T, id, bounds.low - 0.5, low), 'sea');
  assert.ok(F.islesTerrainTideDepthV1(T, id, mid, high) > 1 && F.islesTerrainTideDepthV1(T, id, mid, low) === 0);
  const slope = C.types.plage.foreshoreSlope, wide = F.islesTerrainForeshoreWidthV1(T, id, slope, low), narrow = F.islesTerrainForeshoreWidthV1(T, id, slope, high);
  assert.ok(wide > 100 && narrow < 1 && narrow >= 0, 'plage découverte sur ' + wide + ' m à basse mer, ' + narrow + ' m à pleine mer');
  for (const key of ['land', 'exposed', 'covered', 'sea']) assert.ok(T.foreshoreLabels[key]);
});

test('chaque île a ses côtes : tout cap tombe sur un type connu, et les îles diffèrent', () => {
  const signatures = new Set();
  for (const id of ISLAND_IDS) {
    assert.ok(C.islands[id], 'côtes écrites pour ' + id);
    const types = F.islesTerrainCoastTypesV1(C, id);
    for (const type of types) assert.ok(C.types[type], id + ' : type ' + type);
    const seen = new Set();
    for (let bearing = 0; bearing < 360; bearing++) { const coast = F.islesTerrainCoastAtV1(C, id, bearing); assert.ok(C.types[coast.id] && coast.label, id + ' ' + bearing); seen.add(coast.id); }
    assert.deepEqual([...seen].sort(), [...types].sort(), 'chaque secteur de ' + id + ' est atteint, sans trou');
    signatures.add(types.join('+'));
  }
  assert.ok(signatures.size >= 10, signatures.size + ' façades différentes');
  assert.equal(F.islesTerrainCoastAtV1(C, 'highland', 200).id, 'falaise');
  assert.equal(F.islesTerrainCoastAtV1(C, 'highland', 350).id, 'galets');
  assert.equal(F.islesTerrainCoastAtV1(C, 'highland', 350 - 720).id, 'galets');
  assert.equal(F.islesTerrainCoastAtV1(C, 'île inconnue', 10).id, C.default);
  assert.ok(Math.abs(F.islesTerrainBearingV1(0, 0, 0, 5) - 90) < 1e-9 && Math.abs(F.islesTerrainBearingV1(0, 0, -5, 0) - 180) < 1e-9);
});

test('le profil d’une côte ne remonte jamais vers le large ; la falaise se dresse à la laisse de haute mer', () => {
  for (const [id, coast] of Object.entries(C.types)) {
    let previous = -Infinity;
    for (let inland = -800; inland <= 400; inland += 2) {
      const h = F.islesTerrainShoreProfileV1(coast, inland, 3);
      assert.ok(Number.isFinite(h) && h >= previous - TINY, id + ' à ' + inland + ' m');
      previous = h;
    }
    assert.ok(Math.abs(F.islesTerrainShoreProfileV1(coast, 0, 3)) < TINY, 'le rivage moyen est au niveau moyen : ' + id);
    assert.ok(F.islesTerrainShoreProfileV1(coast, -800, 3) < -1.5, 'le fond descend : ' + id);
    assert.ok(typeof coast.landing === 'boolean' && typeof coast.climb === 'boolean' && nature.seabed.floors[coast.floor], id);
  }
  const cliff = C.types.falaise, reach = 1.5 / cliff.foreshoreSlope;
  assert.ok(F.islesTerrainShoreProfileV1(cliff, reach + 0.01, 3) - F.islesTerrainShoreProfileV1(cliff, reach - 0.01, 3) >= cliff.cliffMeters - 0.1);
});
