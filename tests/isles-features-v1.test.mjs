import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

// Only the module of the named places: each place is a pure function of local tile coordinates.
const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesArchipelagoFeaturesV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

const SEED = 4242;
const KINDS = Object.keys(F.ISLES_FEATURE_RADIUS_V1);
const NEW_KINDS = ['quarantine-wall', 'argos-camp', 'motel', 'mine', 'military-base', 'school', 'fire-tower', 'farm', 'sawmill', 'observatory', 'geothermal',
  'harbor', 'church', 'croft', 'manor', 'dig', 'pyramid', 'amphitheatre', 'stilt-village', 'polar-station', 'lodge', 'ranch', 'wreck'];
const TILE_KINDS = new Set(['water', 'ford', 'sand', 'grass', 'jungle', 'mud', 'road', 'bush', 'crate', 'rock', 'tree', 'wall', 'roof', 'pillar', 'ruin', 'snow', 'lava',
  'savanna', 'pine', 'palm', 'building', 'rail', 'cactus', 'deadtree', 'reed', 'crop']);
const BUILT = new Set(['building', 'roof', 'pillar', 'wall', 'ruin', 'crate']);
const WALKABLE = new Set(['road', 'mud', 'grass', 'sand', 'jungle', 'savanna', 'ford', 'crop', 'bush', 'reed', 'rail', 'snow']);
/** Places whose tiers are climbed: a rise of 3 m is a step there. */
const CLIMBED = new Set(['pyramid', 'amphitheatre']);
/** Built heights other than multiples of 3 m that the places may use (roofs, decks, cars, boats, graves, low walls, ruins, tiers). */
const ODD_HEIGHTS = new Set([0.5, 1, 1.2, 1.5, 2.6, 3.5, 4, 4.5, 6.5, 7.5]);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Tiles of a place on the square grid u, v ∈ [-R, R], row by row. */
function raster(kind, onLand = true, seed = SEED) {
  const R = F.ISLES_FEATURE_RADIUS_V1[kind], n = 2 * R + 1, tiles = new Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) tiles[j * n + i] = F.islesFeatureTileV1(kind, i - R, j - R, seed, onLand);
  return {R, n, tiles, at: (u, v) => tiles[(v + R) * n + u + R]};
}

function passable(tile, climb) {
  if (tile === null) return true;
  if (WALKABLE.has(tile.kind) || (tile.kind === 'rock' && tile.height <= 0.6)) return true;
  return climb && (tile.kind === 'rock' || tile.kind === 'ruin');
}

/** Breadth-first walk from every passable tile of the grid border. */
function reach({n, tiles}, climb) {
  const seen = new Uint8Array(n * n), queue = new Int32Array(n * n), height = k => tiles[k]?.height ?? 0;
  let head = 0, tail = 0;
  for (let i = 0; i < n; i++) for (const k of [i, (n - 1) * n + i, i * n, i * n + n - 1]) if (!seen[k] && passable(tiles[k], climb)) { seen[k] = 1; queue[tail++] = k; }
  while (head < tail) {
    const k = queue[head++], x = k % n, y = (k - x) / n;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const m = ny * n + nx;
      if (seen[m] || !passable(tiles[m], climb)) continue;
      if (climb && Math.abs(height(m) - height(k)) > 3.001) continue;
      seen[m] = 1; queue[tail++] = m;
    }
  }
  return seen;
}

/** Built tiles joined to the built tile nearest the anchor (the core of a solid place), or an empty set. */
function core({R, n, tiles}) {
  let start = -1, best = Infinity;
  for (let v = -20; v <= 20; v++) for (let u = -20; u <= 20; u++) {
    const k = (v + R) * n + u + R, t = tiles[k];
    if (t && BUILT.has(t.kind) && Math.hypot(u, v) < best) { best = Math.hypot(u, v); start = k; }
  }
  const inside = new Uint8Array(n * n);
  if (start < 0) return inside;
  const stack = [start];
  inside[start] = 1;
  while (stack.length) {
    const k = stack.pop(), x = k % n, y = (k - x) / n;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, m = ny * n + nx;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || inside[m] || !tiles[m] || !BUILT.has(tiles[m].kind)) continue;
      inside[m] = 1; stack.push(m);
    }
  }
  return inside;
}

test('every place of the plan is declared: 20 first ones and 23 new ones, with a radius and a sane hold', () => {
  assert.equal(KINDS.length, 43);
  for (const kind of NEW_KINDS) {
    assert.ok(F.isIslesFeatureV1(kind), kind);
    assert.ok(F.ISLES_FEATURE_RADIUS_V1[kind] >= 60 && F.ISLES_FEATURE_RADIUS_V1[kind] <= 420, kind);
    const hold = F.ISLES_FEATURE_HOLD_V1[kind];
    assert.ok(hold > 0 && hold <= 0.95, kind + ' hold ' + hold);
  }
  for (const kind of ['harbor', 'stilt-village', 'wreck']) assert.ok(F.ISLES_FEATURE_OVER_WATER_V1.has(kind), kind);
  assert.equal(F.ISLES_FEATURE_HOLD_V1.harbor, 0.3);
  assert.equal(F.ISLES_FEATURE_HOLD_V1['stilt-village'], 0.3);
  assert.equal(F.ISLES_FEATURE_HOLD_V1.wreck, 0.2);
});

for (const kind of KINDS) {
  test(kind + ': deterministic, inside its radius, sane heights, built, and reachable on foot', () => {
    const grid = raster(kind), {R, n, tiles} = grid, fresh = NEW_KINDS.includes(kind);
    let built = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i - R, v = j - R, t = tiles[j * n + i], at = () => ' en ' + u + ',' + v;
      if (Math.hypot(u, v) > R) { if (t !== null) assert.fail(kind + ' hors du rayon' + at()); continue; }
      if (t === null) continue;
      if (!TILE_KINDS.has(t.kind)) assert.fail(kind + ' : genre de tuile ' + t.kind + at());
      if (!Number.isFinite(t.height) || !Number.isFinite(t.base)) assert.fail(kind + ' : hauteur non finie' + at());
      if (t.height < -1.2 || t.height > 60) assert.fail(kind + ' : hauteur ' + t.height + at());
      if (BUILT.has(t.kind) || (kind === 'park' && t.kind === 'tree')) built++;
      if (fresh && BUILT.has(t.kind) && t.height % 3 !== 0 && !ODD_HEIGHTS.has(t.height)) assert.fail(kind + ' : hauteur bâtie ' + t.height + ' (' + t.kind + ')' + at());
    }
    // The park is built of its trees; every other place has at least 40 built tiles.
    assert.ok(built >= 40, kind + ' : ' + built + ' tuiles bâties');
    // Same tiles on a second pass, sampled.
    for (let k = 0; k < tiles.length; k += 97) {
      const i = k % n, j = (k - i) / n;
      assert.deepEqual(F.islesFeatureTileV1(kind, i - R, j - R, SEED, true), tiles[k], kind + ' déterministe en ' + (i - R) + ',' + (j - R));
    }
    // On foot from outside: a tile near the anchor, or a tile against the built core of a solid place.
    const seen = reach(grid, CLIMBED.has(kind)), inside = core(grid);
    let ok = false;
    for (let k = 0; k < tiles.length && !ok; k++) {
      if (!seen[k]) continue;
      const i = k % n, j = (k - i) / n;
      if (Math.hypot(i - R, j - R) < 20) { ok = true; break; }
      for (const [dx, dy] of DIRS) {
        const nx = i + dx, ny = j + dy;
        if (nx >= 0 && ny >= 0 && nx < n && ny < n && inside[ny * n + nx]) { ok = true; break; }
      }
    }
    assert.ok(ok, kind + ' : le cœur du lieu est accessible à pied depuis l’extérieur');
  });
}

test('quarantine-wall: the guarded gate is the only opening of the wall along its whole length', () => {
  const grid = raster('quarantine-wall'), {R} = grid;
  let far = 0;
  for (const v of [-1, 0]) {
    for (let u = -R; u <= R; u++) {
      if (Math.hypot(u, v) > R) continue;
      const t = grid.at(u, v);
      if (u >= -3 && u < 3) assert.equal(t?.kind, 'road', 'porte en ' + u + ',' + v);
      else assert.ok(t && (t.kind === 'wall' || t.kind === 'pillar'), 'mur continu en ' + u + ',' + v + ' : ' + t?.kind);
      if (Math.abs(u) > 400 && t?.kind === 'wall') far++;
    }
  }
  assert.ok(far > 20, 'le mur court sur toute la longueur');
  assert.ok([-5, -4, 3, 4].every(u => grid.at(u, 2)?.kind === 'pillar'), 'deux piliers encadrent la porte');
  assert.ok(grid.at(0, 30)?.kind === 'road' && grid.at(0, -30)?.kind === 'road', 'la route passe la porte');
  assert.equal(grid.at(100, 3)?.kind, 'bush', 'barbelés côté v > 0');
  assert.equal(grid.at(100, -6)?.kind, 'road', 'route de patrouille côté v < 0');
});

/** Tiles on the perimeter of the rectangle |u| = A, |v| = B, in order round it. */
function loop(A, B) {
  const out = [];
  for (let u = -A; u <= A; u++) out.push([u, B]);
  for (let v = B - 1; v >= -B; v--) out.push([A, v]);
  for (let u = A - 1; u >= -A; u--) out.push([u, -B]);
  for (let v = -B + 1; v < B; v++) out.push([-A, v]);
  return out;
}

test('military-base and prison: a single guarded door in the enclosure', () => {
  for (const [kind, loops] of [['military-base', [[238, 158], [239, 159], [240, 160]]], ['prison', [[88, 68], [89, 69], [90, 70]]]]) {
    const grid = raster(kind);
    for (const [A, B] of loops) {
      const open = loop(A, B).map(([u, v]) => { const t = grid.at(u, v); return !(t && (t.kind === 'wall' || t.kind === 'pillar')); });
      const runs = open.filter((o, i) => o && !open[(i - 1 + open.length) % open.length]).length, width = open.filter(Boolean).length;
      assert.equal(runs, 1, kind + ' : une seule ouverture sur le tour ' + A + '×' + B);
      assert.ok(width >= 2 && width <= 10, kind + ' : porte de ' + width + ' tuiles');
    }
  }
});

test('harbor, stilt-village and wreck build over the sea; land places do not', () => {
  for (const kind of KINDS) {
    let wet = 0;
    for (let v = -30; v <= 30; v++) for (let u = -30; u <= 30; u++) if (Math.hypot(u, v) < 30 && F.islesFeatureTileV1(kind, u, v, SEED, false) !== null) wet++;
    if (['harbor', 'stilt-village', 'wreck'].includes(kind)) assert.ok(wet > 50, kind + ' sur l’eau : ' + wet);
    else if (!F.ISLES_FEATURE_OVER_WATER_V1.has(kind)) assert.equal(wet, 0, kind + ' ne construit pas sur l’eau');
  }
  // The decks over the water stand 0.5 m above it, boats ride at the berths.
  const harbor = raster('harbor', false);
  assert.equal(harbor.at(0, 5)?.height, 0.5);
  assert.ok(harbor.tiles.some(t => t?.kind === 'crate' && t.height === 1.2), 'bateaux à quai');
  assert.ok(harbor.tiles.every(t => t === null || t.kind !== 'building'), 'pas d’entrepôt sur l’eau');
});
