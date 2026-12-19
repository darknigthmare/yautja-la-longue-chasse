// ISLES-FINITIONS-MONDE : le parking de Bayview à 25-30 m² par place (allées comprises), et les pick-up des pistes de
// 4,4 m qui serrent à droite sans mordre sur la berme. Mesures prises sur le monde généré comme le jeu le génère
// (Bible, Nihon, vie, mobilier, perchoirs et monde superposés), avant et après.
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
export * from "./app/game/isles/islesTransportV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const data = await json('islesLieuxMondeV1'), nihon = await json('islesBibleWorldNihonV1'), nature = await json('islesTerrainNatureV1');
const archipelagoJson = await json('islesArchipelagoV1'), livingJson = await json('islesLivingWorldV1');
const source = A.islesBibleSourceWithNihonV1(archipelagoJson, nihon);
const before = A.islesVerticaliteLivingV1(A.islesLieuxLivingV1(A.islesBibleLivingWithLifeV1(A.islesBibleLivingWithNihonV1(livingJson, nihon),
  await json('islesBibleWorldLifeV1')), await json('islesLieuxMobilierV1')), await json('islesVerticaliteV1'));
const living = A.islesLieuxMondeLivingV1(before, data);
// Le monde tel qu'il était avant ce lot : les mêmes données, sans le plan de parking.
const withoutPlan = A.islesLieuxMondeLivingV1(before, {...data, parkings: {stamps: data.parkings.stamps}});
const bibleWorld = A.islesBibleWorldWithNihonV1(await json('islesBibleWorldV1'), nihon);
const worldOf = rules => A.createArchipelagoWorldV1(source, 900, {...rules, floraBelts: nature.flora, farmland: nature.farmland}, A.islesUndergroundPlacesV1(),
  A.islesBibleGeneratorV1(bibleWorld, source.seed, source.tileMeters));
const T = source.tileMeters, PLAN = data.parkings.plan;
const VEHICLES = new Set(['car', 'wreck-car', 'taxi', 'van', 'motorbike']);

/** The car park of Bayview (6.1), 240 m around its anchor: tiles, bays (tiles of the row of the vehicles), what stands on it,
 * the boxes of paint the scene lays (one per bay, two per end of bay) and the milliseconds to generate it, fresh world. */
function bayview(rules, plan) {
  const w = worldOf(rules), site = w.sites.find(item => item.id === '6.1'), [cx, cz] = A.tileAtV1(w.map, site.x, site.z), R = 120;
  const t0 = performance.now(), out = {tiles: 0, bays: 0, cars: 0, lamps: 0, plants: 0, paint: 0, misplaced: []};
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
    const tz = cz + z, t = w.map.sample(cx + x, tz);
    if (t.kind !== 'road' || t.mark !== 5) continue;
    const {role} = A.islesLieuxMondeParkingRowV1(plan, tz);
    out.tiles++;
    if (role === 'voiture') { out.bays++; out.paint++; } else if (role === 'bout') out.paint += 2;
    if (!t.prop) continue;
    if (VEHICLES.has(t.prop)) { out.cars++; if (role !== 'voiture' || Math.abs(Math.sin(t.facing)) > 0.05) out.misplaced.push(t.prop + '@' + role); }
    else if (t.prop === 'lamp') { out.lamps++; if (role !== 'lampe') out.misplaced.push('lamp@' + role); }
    else { out.plants++; if (role !== 'plante' || !(plan.plantes ?? []).includes(t.prop)) out.misplaced.push(t.prop + '@' + role); }
  }
  out.ms = Math.round(performance.now() - t0);
  out.m2PerBay = +(out.tiles * T * T / out.bays).toFixed(1);
  out.instances = out.paint + out.cars + out.lamps + out.plants;
  return out;
}

test('parking : le plan des données donne 25 à 30 m² par place, allées comprises (avant : 16 m²)', () => {
  const area = A.islesLieuxMondeParkingAreaV1(PLAN, T);
  assert.ok(area >= 25 && area <= 30, 'plan ' + area);
  assert.equal(A.islesLieuxMondeParkingAreaV1(A.ISLES_LIEUX_MONDE_PARKING_LEGACY_V1, T), 16);
  assert.equal(A.ISLES_LIEUX_MONDE_PARKING_LEGACY_V1.rangees, A.ISLES_CAR_PARK_ROWS_V1);
  // Les rôles des rangs : une place de deux bouts autour du rang des voitures, l'allée, ses lampadaires, la bande plantée.
  const roles = Array.from({length: PLAN.rangees}, (_, k) => A.islesLieuxMondeParkingRowV1(PLAN, k).role);
  assert.deepEqual(roles, ['bout', 'voiture', 'bout', 'allee', 'allee', 'lampe', 'plante']);
  assert.deepEqual(A.islesLieuxMondeParkingRowV1(PLAN, -6), A.islesLieuxMondeParkingRowV1(PLAN, 1), 'rangs négatifs');
  assert.ok(PLAN.occupation > 0 && PLAN.occupation <= 1);
  // La source vivante porte le plan sous `monde` ; sans plan, le générateur garde l'ancienne disposition.
  assert.equal(living.monde.parkingPlan, PLAN);
  assert.equal(withoutPlan.monde.parkingPlan, undefined);
});

test('parking de Bayview mesuré sur le monde généré : densité, objets à leur rang, coût avant/après', () => {
  const now = bayview(living, PLAN), old = bayview(withoutPlan, A.ISLES_LIEUX_MONDE_PARKING_LEGACY_V1);
  console.log('# parking Bayview', JSON.stringify({avant: old, apres: now}));
  assert.ok(now.m2PerBay >= 25 && now.m2PerBay <= 30, 'après : ' + now.m2PerBay + ' m² par place');
  assert.ok(old.m2PerBay < 20, 'avant : ' + old.m2PerBay + ' m² par place');
  assert.equal(now.tiles, old.tiles, 'la cour garde sa surface');
  assert.deepEqual(now.misplaced, [], 'chaque objet à son rang');
  assert.ok(now.cars > 500 && now.plants > 100, JSON.stringify(now));
  // Le coût de dessin baisse : moins de places à peindre, quelques plantes en plus.
  assert.ok(now.instances < old.instances, now.instances + ' instances après, ' + old.instances + ' avant');
});

test('pick-up des pistes : décalage selon la largeur de la chaussée, flanc dans la bande roulante', () => {
  const keep = A.islesLieuxMondeKeepRightV1(data, livingJson.transports), V = data.vehicules;
  // Route de 7 m : 1,75 m, comme avant ; piste de 4,4 m : le flanc du pick-up reste à `margeBord` du bord.
  for (const kind of ['bus', 'camion']) if (keep[kind] !== undefined) assert.equal(keep[kind], 1.75, kind);
  const half = data.chaussees.track.demiLargeur * T, width = livingJson.transports.pickup.width;
  assert.ok(keep.pickup > 0 && keep.pickup + width / 2 <= half - V.margeBord + 1e-9, 'pick-up ' + keep.pickup);
  assert.ok(1.75 + width / 2 > half, 'avant : le flanc dépassait de ' + (1.75 + width / 2 - half).toFixed(2) + ' m');
  for (const [kind, spec] of Object.entries(livingJson.transports)) if (spec.class !== 'route') assert.equal(keep[kind], undefined, kind);
  // Sur le monde généré : les pick-up en marche, hors des zones, le flanc droit sur la bande roulante (boue), plus sur la berme.
  const w = worldOf(living);
  const network = rules => {
    let n = A.createIslesTransportNetworkV1(livingJson, archipelagoJson, (x, z) => w.tileAt(Math.floor(x / T), Math.floor(z / T)), rules);
    for (const [lineId, points] of Object.entries(w.linePaths)) n = A.withIslesLinePathV1(n, lineId, points.map(([x, z]) => ({x, z})));
    return n;
  };
  const flank = n => {
    let on = 0, all = 0;
    for (let s = 0; s < 3600 * 3; s += 7) for (const v of A.islesVehiclesAtV1(n, s)) {
      if (v.kind !== 'pickup' || v.stopped || !(v.speed > 0)) continue;
      const centre = A.islesVehicleLinePointV1(v, n.tuning.keepRightByKind?.pickup ?? n.tuning.keepRightMeters);
      const road = w.tileAt(Math.floor(centre.x / T), Math.floor(centre.z / T));
      if (road.kind !== 'mud') continue;
      const off = Math.hypot(v.x - centre.x, v.z - centre.z), out = off + width / 2 - 0.05;
      if (off < 0.5) continue;
      const ux = (v.x - centre.x) / off, uz = (v.z - centre.z) / off;
      const edge = w.tileAt(Math.floor((centre.x + ux * out) / T), Math.floor((centre.z + uz * out) / T));
      all++; if (edge.kind === 'mud' || edge.kind === 'road') on++;
    }
    return {on, all, share: all ? +(on / all).toFixed(3) : 0};
  };
  const now = flank(network({keepRightByKind: keep})), old = flank(network({}));
  console.log('# flanc des pick-up sur la bande roulante', JSON.stringify({avant: old, apres: now, decalage: keep.pickup}));
  assert.ok(now.all > 100, 'échantillons ' + now.all);
  // La grille de 2 m arrondit la bande de 4,4 m : même un pick-up centré n'a son flanc sur la boue que 94 % du temps.
  const centred = flank(network({keepRightMeters: 0}));
  assert.ok(now.share > 0.85 && now.share >= centred.share - 0.1, 'après : ' + now.share + ' (centré : ' + centred.share + ')');
  assert.ok(now.share > old.share + 0.2, 'avant ' + old.share + ', après ' + now.share);
});
