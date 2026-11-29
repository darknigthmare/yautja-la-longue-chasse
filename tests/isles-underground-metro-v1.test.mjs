import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesUndergroundV1";
export * from "./app/game/isles/islesUndergroundMetroV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const metro = JSON.parse(await readFile('app/game/data/islesUndergroundMetroV1.json', 'utf8'));

const list = metro.places;
const places = {list, slotTiles: 400, perRow: 12, generators: {metro: F.islesUndergroundMetroTileV1}};
const world = F.createArchipelagoWorldV1(source, 64, living, places);
const TILE = world.map.tileMeters;
const STOPS = new Set(living.lines.filter(line => line.kind === 'metro').flatMap(line => line.stops));
const STEP = 1;
const stations = list.filter(place => place.layout?.type === 'station');
const services = list.filter(place => place.layout?.type === 'service');

/** The tiles of a place read through the world (the band), with the walkable ones. */
function scan(index) {
  const place = list[index], origin = F.islesUndergroundOriginV1(world.underground, index);
  const [w, h] = place.size, tiles = [], walk = new Uint8Array(w * h);
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const t = world.tileAt(origin.tx + u, origin.tz + v);
    tiles.push(t);
    // The solid rock of the band is not a structure for isWalkableV1, but a 40 m block no one walks: left out.
    walk[v * w + u] = t.kind !== 'rock' && F.isWalkableV1(world.map, origin.tx + u, origin.tz + v) ? 1 : 0;
  }
  return {place, origin, w, h, tiles, walk, at: (u, v) => tiles[v * w + u]};
}
const scans = list.map((_, index) => scan(index));

test('metro data: stations on the metro stops of Calder, a service tunnel between two of them, sizes within the slot', () => {
  assert.ok(stations.length >= 3 && stations.length <= 4, 'trois ou quatre stations');
  assert.equal(services.length, 1, 'un tunnel de service');
  const ids = new Set();
  for (const place of list) {
    assert.equal(place.kind, 'metro');
    assert.equal(place.island, 'calder');
    assert.ok(!ids.has(place.id), `id unique ${place.id}`); ids.add(place.id);
    assert.ok(STOPS.has(place.zone), `${place.id} : zone ${place.zone} desservie par le métro`);
    assert.ok(world.sites.some(site => site.id === place.zone), `${place.id} : zone ${place.zone} existante`);
    assert.ok(place.size[0] <= 400 && place.size[1] <= 400 && place.size[0] > 0 && place.size[1] > 0);
    assert.ok(place.spawn[0] >= 0 && place.spawn[0] < place.size[0] && place.spawn[1] >= 0 && place.spawn[1] < place.size[1]);
    assert.ok(place.entrances.length >= 1);
    for (const entrance of place.entrances) assert.ok(STOPS.has(entrance.zone), `${place.id} : entrée en ${entrance.zone}`);
  }
  assert.equal(new Set(stations.map(place => place.zone)).size, stations.length, 'une station par arrêt');
  for (const place of stations) assert.equal(place.entrances[0].zone, place.zone, `${place.id} : bouche dans la zone de l'arrêt`);
  const [service] = services, stationIds = new Set(stations.map(place => place.id));
  assert.equal(service.entrances.length, 2);
  assert.deepEqual(service.entrances.map(entrance => entrance.zone),
    service.layout.links.map(id => list.find(place => place.id === id).zone), 'les deux entrées aux deux stations reliées');
  assert.ok(service.layout.links.every(id => stationIds.has(id)));
});

test('each place: the spawn is walkable, every walkable tile is reached from it with steps of 1 m at most, walls all around', () => {
  for (const {place, w, h, tiles, walk, at} of scans) {
    const [su, sv] = place.spawn;
    assert.equal(walk[sv * w + su], 1, `${place.id} : spawn marchable`);
    const seen = new Uint8Array(w * h), queue = [sv * w + su];
    seen[queue[0]] = 1;
    while (queue.length) {
      const i = queue.pop(), u = i % w, v = (i - u) / w;
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nu = u + du, nv = v + dv;
        if (nu < 0 || nv < 0 || nu >= w || nv >= h) continue;
        const j = nv * w + nu;
        if (seen[j] || !walk[j] || Math.abs(tiles[j].height - tiles[i].height) > STEP) continue;
        seen[j] = 1; queue.push(j);
      }
    }
    let walkable = 0;
    for (let i = 0; i < w * h; i++) if (walk[i]) { walkable++; assert.equal(seen[i], 1, `${place.id} : tuile (${i % w}, ${Math.floor(i / w)}) isolée`); }
    assert.ok(walkable > 1000, `${place.id} : ${walkable} tuiles marchables`);
    // Around every walkable tile: walkable ground, or a structure higher than it (never bare rock, never the edge).
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      if (!walk[v * w + u]) continue;
      assert.ok(u > 0 && v > 0 && u < w - 1 && v < h - 1, `${place.id} : sol au bord en (${u}, ${v})`);
      for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
        const n = at(u + du, v + dv);
        if (walk[(v + dv) * w + u + du]) continue;
        assert.notEqual(n.kind, 'rock', `${place.id} : roche nue contre (${u}, ${v})`);
        assert.ok(n.height > at(u, v).height, `${place.id} : obstacle plus haut que le sol en (${u + du}, ${v + dv})`);
      }
    }
    // The outer walls are high: at least 4 m above the floor they enclose.
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      const t = at(u, v);
      if (t.kind !== 'wall') continue;
      const touchesRock = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([du, dv]) => {
        const nu = u + du, nv = v + dv;
        return nu < 0 || nv < 0 || nu >= w || nv >= h || at(nu, nv).kind === 'rock';
      });
      if (!touchesRock) continue;
      for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
        const nu = u + du, nv = v + dv;
        if (nu >= 0 && nv >= 0 && nu < w && nv < h && walk[nv * w + nu]) assert.ok(t.height - at(nu, nv).height >= 4, `${place.id} : mur bas en (${u}, ${v})`);
      }
    }
  }
});

test('the hunter appears in the zone of the place; each entrance falls on walkable ground of its zone, apart from the others', () => {
  for (const place of list) {
    const spawn = F.islesUndergroundSpawnV1(world.underground, place.id, TILE);
    const at = world.placeAt(spawn.x, spawn.z);
    assert.deepEqual([at.islandId, at.underground, at.zone.split(' ')[0]], ['calder', place.id, place.zone]);
  }
  const entrances = F.islesUndergroundEntrancesV1(world.underground, id => { const s = world.sites.find(item => item.id === id); return s ? {x: s.x, z: s.z} : null; });
  assert.equal(entrances.length, list.reduce((sum, place) => sum + place.entrances.length, 0));
  for (const entrance of entrances) {
    const tx = Math.floor(entrance.x / TILE), tz = Math.floor(entrance.z / TILE), tile = world.tileAt(tx, tz);
    const zone = entrance.place.entrances[entrance.index].zone;
    assert.ok(F.isWalkableV1(world.map, tx, tz), `${entrance.label} : sol marchable (${tile.kind})`);
    assert.ok(!['building', 'water', 'ford'].includes(tile.kind), `${entrance.label} : ${tile.kind}`);
    assert.equal(world.placeAt(entrance.x, entrance.z).zone.split(' ')[0], zone, `${entrance.label} : dans la zone ${zone}`);
    assert.ok(tz < world.surfaceDepth, 'à la surface');
  }
  for (let a = 0; a < entrances.length; a++) for (let b = a + 1; b < entrances.length; b++)
    assert.ok(Math.hypot(entrances[a].x - entrances[b].x, entrances[a].z - entrances[b].z) >= 8, `${entrances[a].label} / ${entrances[b].label} : trop proches`);
});

test('stations: hall, turnstiles, mezzanine, platform about 6 m below the hall, two tracks in a pit, tunnel on both sides', () => {
  for (const {place, w, h, walk, at} of scans.filter(item => item.place.layout.type === 'station')) {
    const hall = at(...place.spawn).height;
    const levels = new Map();
    let rails = 0, turnstiles = 0;
    const railRows = new Set();
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      const t = at(u, v);
      if (walk[v * w + u]) levels.set(t.height, (levels.get(t.height) ?? 0) + 1);
      if (t.kind === 'rail') { rails++; railRows.add(v); }
      if (t.kind === 'pillar' && t.height - hall <= 1.2 && t.height > hall) turnstiles++;
    }
    assert.ok((levels.get(hall - 3) ?? 0) > 100, `${place.id} : mezzanine`);
    assert.ok((levels.get(hall - 6) ?? 0) > 500, `${place.id} : quai à −6 m`);
    assert.ok((levels.get(hall - 7) ?? 0) > 500, `${place.id} : voies en fosse`);
    assert.ok(turnstiles >= 8, `${place.id} : tourniquets`);
    assert.ok(railRows.size >= 4 && rails > 4 * place.size[0] * 0.9, `${place.id} : deux voies`);
    // The tracks run the whole length: rails near both ends of the place, beyond the platform.
    const railCols = [...Array(w).keys()].filter(u => [...railRows].some(v => at(u, v).kind === 'rail'));
    assert.ok(railCols[0] <= 4 && railCols.at(-1) >= w - 5, `${place.id} : tunnel des deux côtés`);
    // The platform is along the tracks: a −6 m tile next to the pit.
    let edge = 0;
    for (let v = 1; v < h; v++) for (let u = 0; u < w; u++) if (walk[(v - 1) * w + u] && at(u, v - 1).height === hall - 6 && at(u, v).height === hall - 7) edge++;
    assert.ok(edge > 60, `${place.id} : bord de quai`);
  }
});

test('service tunnel: a gallery with its track, grilles, niches and shafts climbing above the access rooms', () => {
  for (const {place, w, h, walk, at} of scans.filter(item => item.place.layout.type === 'service')) {
    let low = Infinity, high = -Infinity, rails = 0, grilles = 0;
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      const t = at(u, v);
      if (walk[v * w + u]) { low = Math.min(low, t.height); high = Math.max(high, t.height); }
      if (t.kind === 'rail') rails++;
      if (t.kind === 'pillar') grilles++;
    }
    assert.ok(low <= -8, `${place.id} : galerie à −8 m`);
    assert.ok(high >= 2, `${place.id} : corniche des puits au-dessus des salles d'accès`);
    assert.ok(rails > 500, `${place.id} : voie de service`);
    assert.ok(grilles >= 18, `${place.id} : grilles`);
    // The second entrance comes from the second station: the far access room is reached at the hall level.
    assert.equal(at(w - 6, 29).height, 0);
    assert.ok(walk[29 * w + (w - 6)]);
  }
});

test('deterministic and pure: the same tiles twice, from the generator and from a second world', () => {
  const again = F.createArchipelagoWorldV1(source, 64, living, places);
  list.forEach((place, index) => {
    const origin = F.islesUndergroundOriginV1(world.underground, index);
    for (let v = 0; v < place.size[1]; v += 3) for (let u = 0; u < place.size[0]; u += 3) {
      assert.deepEqual(again.tileAt(origin.tx + u, origin.tz + v), scans[index].at(u, v));
      const direct = F.islesUndergroundMetroTileV1(place, u, v, source.seed);
      assert.deepEqual(direct, F.islesUndergroundMetroTileV1(place, u, v, source.seed));
    }
  });
});
