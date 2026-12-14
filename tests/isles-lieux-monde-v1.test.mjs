// ISLES-LIEUX-MONDE : place centrale des bourgs, routes rurales à leur vraie largeur, lisières par paire de zones,
// dunes entre plage et forêt, et lieux qui étaient vides. Mesures prises sur le monde généré comme le jeu le génère
// (Bible, Nihon, vie, mobilier, perchoirs et monde superposés).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPropsV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesLieuxMondeV1";
export * from "./app/game/isles/islesVerticaliteV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesBibleWorldLifeV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {ISLES_FEATURE_RADIUS_V1} from "./app/game/isles/islesArchipelagoFeaturesV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const data = await json('islesLieuxMondeV1'), nihon = await json('islesBibleWorldNihonV1'), nature = await json('islesTerrainNatureV1');
const source = A.islesBibleSourceWithNihonV1(await json('islesArchipelagoV1'), nihon);
const before = A.islesVerticaliteLivingV1(A.islesLieuxLivingV1(A.islesBibleLivingWithLifeV1(A.islesBibleLivingWithNihonV1(await json('islesLivingWorldV1'), nihon),
  await json('islesBibleWorldLifeV1')), await json('islesLieuxMobilierV1')), await json('islesVerticaliteV1'));
const living = A.islesLieuxMondeLivingV1(before, data);
const bibleWorld = A.islesBibleWorldWithNihonV1(await json('islesBibleWorldV1'), nihon);
const worldOf = rules => A.createArchipelagoWorldV1(source, 900, {...rules, floraBelts: nature.flora, farmland: nature.farmland}, A.islesUndergroundPlacesV1(),
  A.islesBibleGeneratorV1(bibleWorld, source.seed, source.tileMeters));
const world = worldOf(living);
const KNOWN = new Set(A.ISLES_STORED_PROP_KINDS_V1);
const VEHICLES = new Set(['car', 'wreck-car', 'van', 'truck', 'bus', 'school-bus', 'taxi', 'motorbike', 'tractor', 'forklift', 'snowmobile']);
const T = source.tileMeters;
const siteTile = (w, id) => { const site = w.sites.find(item => item.id === id); return A.tileAtV1(w.map, site.x, site.z); };
const PER_KM = source.scale * 1000 / source.tileMeters;
/** Exact anchor of a zone in tiles (as the generator places it), and the tile whose rounded offset from it is `k`. */
const anchorOf = id => { const zone = [...source.islands.flatMap(i => i.zones), ...source.chain.zones, ...source.islets.flatMap(i => i.zones ?? [])].find(item => item.id === id); return [zone.at[0] * PER_KM, zone.at[1] * PER_KM]; };
const tileOff = (a, k) => Math.ceil(a + k - 0.5);
const inBounds = (name, value) => { const b = data.mesures[name]; assert.ok(value >= b.min && value <= b.max, name + ' = ' + value + ' hors [' + b.min + ', ' + b.max + ']'); };

test('données : bornes réelles, objets connus, classes et styles cohérents', () => {
  for (const [name, b] of Object.entries(data.mesures)) assert.ok(b.min > 0 && b.min < b.max && b.why, name);
  const L = data.lisieres, classes = new Set([...Object.keys(L.classes), 'foret', 'ouvert', 'plage', '*']);
  for (const [pair, rule] of Object.entries(L.paires)) {
    const [a, b] = pair.split('>');
    assert.ok(classes.has(a) && classes.has(b), pair);
    assert.ok(rule.why, pair + ' a sa raison');
    if (rule.ligne) assert.ok(KNOWN.has(rule.ligne) && !VEHICLES.has(rule.ligne) && rule.ligneA >= 1 && rule.ligneA <= L.bandeTuiles, pair);
    if (rule.arbresA) assert.ok(rule.arbresA <= L.bandeTuiles && rule.arbresDensite > 0 && rule.arbresDensite <= 1, pair);
  }
  // Une classe n'est donnée qu'une fois à un type de zone.
  const seen = Object.values(L.classes).flat();
  assert.equal(new Set(seen).size, seen.length);
  for (const style of Object.values(data.places.styles)) for (const kind of [style.centre, style.kiosque, ...style.bordureProps, ...style.alleeProps, ...style.pelouseProps]) assert.ok(KNOWN.has(kind), kind);
  for (const set of Object.values(data.iles)) for (const kind of [...set.zone, ...set.road ?? [], ...set.wild ?? []]) assert.ok(KNOWN.has(kind), kind);
  // Chaque bourg du monde a sa place, ou la raison de son absence.
  const towns = world.sites.filter(site => site.stamp === 'town').map(site => site.id);
  assert.ok(towns.length >= 4);
  for (const id of towns) assert.ok(data.places.zones[id] || data.places.sansPlace[id], id + ' sans place ni raison');
  // La source n'est pas modifiée en place, une île déjà listée garde sa liste.
  assert.equal(before.props.islands.nihon, undefined);
  assert.equal(living.props.islands.calder, before.props.islands.calder);
});

test('paires de lisière : la règle de la paire, puis les jokers ; ligne, arbres et accotement par anneau', () => {
  const L = data.lisieres;
  assert.equal(A.islesLieuxMondeClasseV1(L, 'town'), 'urbain');
  assert.equal(A.islesLieuxMondeClasseV1(L, 'suburb'), 'residentiel');
  assert.equal(A.islesLieuxMondePaireV1(L, 'industriel', 'residentiel'), L.paires['industriel>residentiel']);
  assert.equal(A.islesLieuxMondePaireV1(L, 'industriel', 'plage'), L.paires['industriel>*']);
  assert.equal(A.islesLieuxMondePaireV1(L, 'inconnu', 'foret'), L.paires['*>*']);
  const rule = L.paires['urbain>foret'];
  const at = ring => A.islesLieuxMondeLisiereV1(L, 'town', 'foret', ring - 0.5, 10, 7, 3);
  assert.equal(at(rule.ligneA).prop, rule.ligne);
  for (let ring = 1; ring <= rule.solTuiles; ring++) if (ring !== rule.ligneA) assert.deepEqual(at(ring), {sol: rule.sol});
  let trees = 0;
  for (let x = 0; x < 400; x++) if (A.islesLieuxMondeLisiereV1(L, 'town', 'foret', rule.arbresA - 0.5, x, 3, 3)?.arbre) trees++;
  assert.ok(Math.abs(trees / 400 - rule.arbresDensite) < 0.08, 'densité des arbres ' + trees / 400);
  assert.equal(A.islesLieuxMondeLisiereV1(L, 'town', 'foret', L.bandeTuiles + 0.5, 1, 1, 3), null, 'rien hors de la bande');
  assert.equal(A.islesLieuxMondeLisiereV1(L, 'town', 'foret', 0, 1, 1, 3), null, 'rien dans la zone');
});

/** Width across the roads of the network, from their middle third: contiguous run of carriageway through the centre line,
 * sampled every quarter of a tile across, and the shoulder of gravel beside it. */
const REACH = {none: 0, camp: 60, village: 120, town: 190, industrial: 170, ruins: 130, city: 560};
const ZONES = [...source.islands.flatMap(i => i.zones), ...source.chain.zones, ...source.islets.flatMap(i => i.zones ?? [])]
  .map(zone => ({x: zone.at[0] * PER_KM, z: zone.at[1] * PER_KM, r: REACH[zone.stamp] ?? A.ISLES_FEATURE_RADIUS_V1[zone.stamp] ?? 0})).filter(zone => zone.r > 0);
/** Out of every zone: there the road keeps its whole platform as a street. */
const wild = (x, z) => ZONES.every(zone => Math.hypot(x - zone.x, z - zone.z) > zone.r + 4);
function roadWidths(w, type) {
  const widths = [], shoulders = [];
  for (const road of w.roads()) {
    if (road.type !== type) continue;
    const n = road.points.length;
    for (let k = Math.max(1, Math.floor(n * 0.33)); k < n * 0.67 && k + 1 < n; k += 6) {
      const [x, z] = road.points[k], [x0, z0] = road.points[k - 1], [x1, z1] = road.points[k + 1];
      const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
      // Out of the zones, out of the marshes where the road stays a causeway on its whole platform, and off Grayhaven.
      const at = w.placeAt((x + 0.5) * T, (z + 0.5) * T);
      if (!wild(x, z) || data.chaussees[type].biomesSans?.includes(at?.biome) || data.lisieres.ilesSans?.[at?.islandId]) continue;
      const tileAt = s => w.tileAt(Math.floor(x + nx * s), Math.floor(z + nz * s));
      const on = s => { const t = tileAt(s); return type === 'road' ? t.kind === 'road' && t.mark === 4 : t.kind === 'mud'; };
      // A way over a strait keeps its whole platform above the water, as a bridge does.
      if (!on(0) || tileAt(8).kind === 'water' || tileAt(-8).kind === 'water') continue;
      let a = 0, b = 0;
      while (a < 12 && on(a + 0.25)) a += 0.25;
      while (b < 12 && on(-b - 0.25)) b += 0.25;
      if (a >= 12 || b >= 12) continue;
      widths.push((a + b + 0.25) * T);
      if (type === 'road') { let c = 0; while (c < 4 && ['mud', 'snow', 'sand'].includes(tileAt(a + 0.25 + c).kind)) c += 0.25; if (c < 4) shoulders.push(c * T); }
    }
  }
  return {widths, shoulders};
}
const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];
const mean = list => list.reduce((s, v) => s + v, 0) / list.length;

test('routes rurales mesurées : chaussée de 6 à 7,5 m, piste de 3 à 5 m, accotements de 2 m (avant : 14 m et 8 m)', () => {
  const road = roadWidths(world, 'road'), track = roadWidths(world, 'track');
  assert.ok(road.widths.length > 300 && track.widths.length > 300, road.widths.length + ' ' + track.widths.length);
  inBounds('routeRurale', median(road.widths)); inBounds('routeRurale', mean(road.widths));
  inBounds('piste', median(track.widths)); inBounds('piste', mean(track.widths));
  inBounds('accotement', median(road.shoulders));
  // La grille de 2 m arrondit chaque coupe à une tuile près ; seules les coupes qui tombent sur un croisement (deux routes
  // qui se recouvrent) en sortent, moins d'une sur vingt.
  const within = (list, b) => list.filter(w => w >= b.min - T && w <= b.max + T).length / list.length;
  assert.ok(within(road.widths, data.mesures.routeRurale) > 0.95, 'coupes de route ' + within(road.widths, data.mesures.routeRurale));
  assert.ok(within(track.widths, data.mesures.piste) > 0.95, 'coupes de piste ' + within(track.widths, data.mesures.piste));
  // Les demi-largeurs des données donnent les mêmes ordres de grandeur ; la plateforme de la route (roadTypes) ne bouge pas.
  inBounds('routeRurale', data.chaussees.road.demiLargeur * 2 * T);
  inBounds('piste', data.chaussees.track.demiLargeur * 2 * T);
  inBounds('accotement', data.chaussees.road.accotement * T);
  assert.equal(living.roadTypes.road.halfWidth, before.roadTypes.road.halfWidth);
  // Avant : la chaussée peinte occupait toute la plateforme.
  const old = roadWidths(worldOf(before), 'road');
  assert.ok(median(old.widths) >= 12, 'avant : ' + median(old.widths));
  console.log('# routes', JSON.stringify({route: {mediane: median(road.widths), moyenne: +mean(road.widths).toFixed(2), coupes: road.widths.length},
    piste: {mediane: median(track.widths), moyenne: +mean(track.widths).toFixed(2)}, accotement: median(road.shoulders), avant: median(old.widths),
    dansLaTolerance: [+within(road.widths, data.mesures.routeRurale).toFixed(3), +within(track.widths, data.mesures.piste).toFixed(3)]}));
});

test('place centrale des bourgs : 60 à 120 m de côté, fontaine, monument, pelouses, aucune chaussée dedans', () => {
  const cell = 18, sides = {};
  for (const [id, square] of Object.entries(data.places.zones)) {
    const [ax, az] = anchorOf(id), across = square.cellules ?? data.places.cellules, side = across * cell - 2, style = data.places.styles[square.style];
    const x0 = tileOff(ax, square.cellule[0] * cell + 2), z0 = tileOff(az, square.cellule[1] * cell + 2);
    const mid = Math.floor((side - 1) / 2), centre = world.tileAt(x0 + mid, z0 + mid);
    assert.equal(centre.prop, style.centre, id + ' : pièce centrale');
    // Côté mesuré : du centre jusqu'à la chaussée des rues qui bordent la place (marque 3), sur les deux axes.
    const run = (dx, dz) => { let k = 0; while (k < 80) { const t = world.tileAt(x0 + mid + dx * (k + 1), z0 + mid + dz * (k + 1)); if (t.kind === 'road' && t.mark === 3) break; k++; } return k; };
    const ew = (run(1, 0) + run(-1, 0) + 1) * T, ns = (run(0, 1) + run(0, -1) + 1) * T;
    inBounds('placeCentrale', ew); inBounds('placeCentrale', ns);
    sides[id] = [ew, ns];
    const kinds = {}; let kiosk = 0, carriageway = 0;
    for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) {
      const t = world.tileAt(x0 + x, z0 + z);
      kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
      if (t.prop === style.kiosque) kiosk++;
      if (t.kind === 'road' && (t.mark === 3 || t.mark === 4 || t.mark === 5)) carriageway++;
      assert.ok(!['building', 'wall', 'roof', 'water'].includes(t.kind), id + ' : ' + t.kind + ' dans la place');
    }
    // Le monument (ou la fontaine) d'une pelouse est à sa place ; le mobilier tiré du bourg peut en ajouter un autre.
    const quarter = Math.floor((style.bordure + mid - style.allee / 2) / 2);
    assert.equal(world.tileAt(x0 + quarter, z0 + quarter).prop, style.kiosque, id + ' : pièce de la pelouse');
    assert.ok(kiosk >= 1);
    // Tout ce qui s'y tient appartient au bourg et à son île (la règle des objets d'ISLES-VIE-B).
    const island = world.placeAt((x0 + mid) * T, (z0 + mid) * T).islandId, allowed = A.islesPropsAllowedV1(living.props, island, 'town');
    for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) { const p = world.tileAt(x0 + x, z0 + z).prop; if (p) assert.ok(allowed.has(p), id + ' : ' + p + ' hors des listes de ' + island); }
    assert.equal(carriageway, 0, id + ' : pas de chaussée ni de parking dans la place');
    assert.ok((kinds[style.pelouse] ?? 0) + (kinds.bush ?? 0) > side * side * 0.4, id + ' : pelouses ' + JSON.stringify(kinds));
    if (style.arbresPas) assert.ok(kinds.tree >= 8, id + ' : arbres ' + kinds.tree);
  }
  console.log('# places (m)', JSON.stringify(sides));
  // Avant : la grille du bourg n'avait aucune place ; le plus grand espace ouvert était un parking d'une cellule (32 m).
  const old = worldOf(before), [ax, az] = anchorOf('2.4'), sq = data.places.zones['2.4'];
  const t = old.tileAt(tileOff(ax, sq.cellule[0] * cell + 2 + 16), tileOff(az, sq.cellule[1] * cell + 2 + 16));
  assert.notEqual(t.prop, data.places.styles.bourg.centre);
});

test('lisières dans le monde généré : haie, clôture ou bornes sur l’anneau de la paire, accotement sans arbre', () => {
  const L = data.lisieres, radius = {town: 190, village: 120, industrial: 170, camp: 60, ruins: 130}, pairs = new Map(), oldWorld = worldOf(before);
  let oldLines = 0;
  for (const site of world.sites) {
    const r = radius[site.stamp] ?? A.ISLES_FEATURE_RADIUS_V1[site.stamp];
    if (!r || site.stamp === 'city') continue;
    const [cx, cz] = anchorOf(site.id), cls = A.islesLieuxMondeClasseV1(L, site.stamp);
    for (let k = 0; k < 96; k++) {
      const a = k / 96 * Math.PI * 2;
      for (let ring = 1; ring <= L.bandeTuiles; ring++) {
        const x = Math.round(cx + Math.cos(a) * (r + ring - 0.5)), z = Math.round(cz + Math.sin(a) * (r + ring - 0.5));
        const t = world.tileAt(x, z);
        if (t.prop && Object.values(L.paires).some(rule => rule.ligne === t.prop) && Object.values(L.paires).some(rule => rule.ligne === t.prop && rule.ligneA === ring)) {
          const key = cls + ':' + t.prop; pairs.set(key, (pairs.get(key) ?? 0) + 1);
          const o = oldWorld.tileAt(x, z); if (o.prop === t.prop) oldLines++;
        }
      }
    }
  }
  console.log('# lignes de lisière', JSON.stringify(Object.fromEntries(pairs)));
  for (const key of ['urbain:hedge', 'residentiel:fence', 'industriel:fence', 'quai:bollard', 'parc:hedge']) assert.ok((pairs.get(key) ?? 0) >= 10, key + ' ' + (pairs.get(key) ?? 0));
  const total = [...pairs.values()].reduce((s, v) => s + v, 0);
  assert.ok(oldLines < total * 0.1, 'avant le chantier ces lignes n’existaient pas (' + oldLines + ' / ' + total + ')');
  // Maple Hollow (2.4) côté est : haie continue sur l'anneau 1, herbe sans arbre jusqu'à l'anneau 3, arbres sur le 4.
  const [cx, cz] = anchorOf('2.4'), rule = L.paires['urbain>foret'];
  let ringTiles = 0, hedges = 0, verge = 0, trees = 0;
  for (let z = Math.floor(cz) - 60; z < cz + 60; z++) for (let x = Math.floor(cx) + 150; x < cx + 210; x++) {
    const beyond = Math.hypot(x - cx, z - cz) - radius.town, ring = Math.ceil(beyond);
    const t = world.tileAt(x, z);
    if (ring < 1 || ring > L.bandeTuiles || t.kind === 'road' || t.kind === 'water') continue;
    if (ring === rule.ligneA) { ringTiles++; if (t.prop === rule.ligne) hedges++; }
    if (ring <= rule.solTuiles && ['tree', 'pine', 'palm'].includes(t.kind)) verge++;
    if (ring === rule.arbresA && ['tree', 'pine', 'palm'].includes(t.kind)) trees++;
  }
  assert.ok(ringTiles > 20 && hedges / ringTiles > 0.6, 'haie ' + hedges + ' / ' + ringTiles);
  assert.equal(verge, 0, 'accotement sans arbre');
  assert.ok(trees > 10, 'lisière d’arbres ' + trees);
});

test('rivage : un cordon de dunes sans arbre entre la plage et la forêt', () => {
  const rule = data.rivages.foret;
  // Rayons de Hollowpine (forêt de pins) vers la mer : la dernière bande avant la plage est du sable sans arbre.
  const island = source.islands.find(item => item.id === 'hollowpine'), perKm = source.scale * 1000 / T;
  const [ox, oz] = [island.outline.reduce((s, p) => s + p[0], 0) / island.outline.length * perKm, island.outline.reduce((s, p) => s + p[1], 0) / island.outline.length * perKm];
  let dunes = 0, rays = 0;
  for (let k = 0; k < 48; k++) {
    const a = k / 48 * Math.PI * 2, line = [];
    for (let s = 0; s < 6000; s++) {
      const t = world.tileAt(Math.floor(ox + Math.cos(a) * s), Math.floor(oz + Math.sin(a) * s));
      if (t.kind === 'water' || t.kind === 'ford') break;
      line.push(t);
    }
    if (line.length < 60) continue;
    const band = line.slice(-(rule.plageTuiles + rule.dunesTuiles), -rule.plageTuiles);
    if (!band.every(t => t.ground === 'sand' || t.kind === 'sand')) continue;
    rays++;
    if (band.every(t => !['tree', 'pine', 'palm'].includes(t.kind)) && band.some(t => t.kind === 'bush' || t.kind === 'sand')) dunes++;
  }
  assert.ok(rays >= 3, 'rayons sur plage de sable ' + rays);
  assert.equal(dunes, rays, 'cordon dunaire sur chaque plage boisée');
});

test('lieux vides : Minato (Nihon) a son mobilier, la cour de Bayview devient un parking', () => {
  const oldWorld = worldOf(before), count = (w, id, R) => {
    const [cx, cz] = siteTile(w, id); let props = 0, bays = 0, cars = 0;
    for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const t = w.tileAt(cx + x, cz + z); if (t.prop) props++; if (t.kind === 'road' && t.mark === 5) { bays++; if (t.prop && VEHICLES.has(t.prop)) cars++; } }
    return {props, bays, cars};
  };
  const minato = [count(oldWorld, '15.1', 70), count(world, '15.1', 70)], mall = [count(oldWorld, '6.1', 120), count(world, '6.1', 120)];
  console.log('# lieux vides', JSON.stringify({minato, mall}));
  assert.equal(minato[0].props, 0, 'Minato était vide');
  assert.ok(minato[1].props > 150, 'Minato meublé : ' + minato[1].props);
  for (const kind of ['boat', 'net-rack', 'drying-rack']) assert.ok(living.props.islands.nihon.zone.includes(kind));
  assert.ok(mall[1].bays > mall[0].bays + 3000 && mall[1].cars > 500, JSON.stringify(mall));
});
