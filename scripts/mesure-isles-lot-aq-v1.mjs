/**
 * Lot AQ · mesures (docs/campagne/ISLES_LOT_AQ_PHARE_CADRE_20261220.md) — observations, pas un verdict.
 *   node scripts/mesure-isles-lot-aq-v1.mjs routes [ref]     tuiles du bâti coupées par une route ou une piste, lieu par lieu (les lieux `stair` de la
 *                                                            bible et les perchoirs de la grille), dans le monde de la révision git `ref` (HEAD sinon) et dans le monde présent
 *   node scripts/mesure-isles-lot-aq-v1.mjs effet [ref]      tuiles changées entre ces deux mondes, autour de chaque ancre de zone de l’archipel
 *   node scripts/mesure-isles-lot-aq-v1.mjs cadre [ref]      cadre du « Plan de chasse » de chaque terre (marques écrites, puis masque ayant tout lu), règles de `ref` contre règles présentes
 *   node scripts/mesure-isles-lot-aq-v1.mjs perchoirs        ce qui se trouve sur place aux trois perchoirs sans accès (2.2, 6.6, 10.5)
 *
 * « Monde de la révision » : le générateur (islesArchipelagoGenV1.ts) et les données du monde (islesLivingWorldV1, islesBibleWorldV1,
 * islesArchipelagoV1) lus dans cette révision ; les autres modules sont ceux présents.
 *
 * « Tuile du bâti coupée » : une tuile de l’emprise du lieu où le gabarit (le lieu nommé du générateur, sinon le lieu de la bible) pose un
 * genre bâti (`building`, `pillar`, `wall`, `roof`, `crate`, `ruin`) plus haut que le sol, où le monde rend autre chose, et qui est sous la
 * plate-forme d’une route du réseau (`world.roads()` : même calcul que le générateur, la courbe relue entre deux points de son tracé).
 * Une emprise en ville (tampons `city`, `town`…) n’a pas de gabarit ici : ses rues sont le plan de la ville, elle compte zéro.
 */
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {islesPerchAuditDataV1, islesPerchAuditJsonV1} from './audit-isles-perchoirs-v1.mjs';

const GEN = 'app/game/isles/islesArchipelagoGenV1.ts';
const ENTRY = `export * from "./app/game/isles/islesBibleWorldZonesV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesArchipelagoFeaturesV1";
export * from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesLevelDesignPlayV1";
export * from "./app/game/isles/islesLevelDesignPlayMapV1";`;
const BUNDLES = new Map();
/** Les modules du jeu, empaquetés une fois. Avec `ref`, le générateur est lu dans cette révision git (les autres : fichiers présents). */
export async function islesLotAqModulesV1(ref = null) {
  if (BUNDLES.has(ref)) return BUNDLES.get(ref);
  const old = ref ? [{name: 'generateur-de-la-revision', setup(b) { b.onLoad({filter: /islesArchipelagoGenV1\.ts$/}, args => ({loader: 'ts', resolveDir: dirname(args.path),
    contents: execFileSync('git', ['show', ref + ':' + GEN], {maxBuffer: 1 << 28, encoding: 'utf8'})})); }}] : [];
  const bundled = await build({stdin: {contents: ENTRY, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', plugins: old});
  const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
  BUNDLES.set(ref, F); return F;
}

/** Les données de l’audit ; avec `ref`, celles du monde (archipel, bible, grille, monde vivant) telles qu’elles sont dans cette révision. */
export function islesLotAqDataV1(ref = null) {
  return ref ? {...islesPerchAuditDataV1(ref), living: islesPerchAuditJsonV1('islesLivingWorldV1', ref)} : islesPerchAuditDataV1();
}

/** Le monde du jeu, bâti comme l’audit le bâtit (ceintures de végétation, cultures, lieux de la bible). */
export function islesLotAqWorldV1(F, data, cacheZones = 600) {
  return F.createArchipelagoWorldV1(data.source, cacheZones, {...data.living, floraBelts: data.nature.flora, farmland: data.nature.farmland}, undefined,
    F.islesBibleGeneratorV1(data.bible, data.source.seed, data.source.tileMeters));
}

/** Les ancres des zones de l’archipel, en tuiles (non arrondies, comme le générateur les tient) : `{id, stamp, x, z, cos, sin, r}`. */
export function islesLotAqAnchorsV1(F, source) {
  const perKm = source.scale * 1000 / source.tileMeters, generic = {none: 24, camp: 60, village: 120, town: 190, industrial: 170, ruins: 130, city: 0};
  const lands = [...source.islands, source.chain, ...source.islets];
  return lands.flatMap(land => (land.zones ?? []).map(zone => { const angle = (zone.angle ?? 0) * Math.PI / 180;
    return {id: zone.id, stamp: zone.stamp, land: land.id, x: zone.at[0] * perKm, z: zone.at[1] * perKm, cos: Math.cos(angle), sin: Math.sin(angle), r: F.ISLES_FEATURE_RADIUS_V1[zone.stamp] ?? generic[zone.stamp] ?? 0}; }));
}

const BUILT = new Set(['building', 'pillar', 'wall', 'roof', 'crate', 'ruin']);

/**
 * Ce que mesure le lot sur un monde : `gabarit(tx, tz)` (la tuile que le lieu nommé ou la bible pose là, routes ignorées, hauteur absolue),
 * `route(tx, tz)` (la route du réseau dont la plate-forme couvre la tuile, ou null) et `coupe(tx, tz)` (la tuile bâtie du gabarit que le monde
 * ne rend pas et qu’une route couvre, ou null).
 */
export function islesLotAqProbeV1(F, data, world) {
  const {source, bible} = data, T = source.tileMeters, anchors = islesLotAqAnchorsV1(F, source);
  const named = anchors.filter(a => F.isIslesFeatureV1(a.stamp)), written = anchors.filter(a => bible.zones[a.id]).map(a => ({...a, reach: F.islesBibleZoneReachV1(bible.zones[a.id], T)}));
  const alt = new Map(); const altitude = id => { if (!alt.has(id)) alt.set(id, world.siteAltitude(id)); return alt.get(id); };
  const lifted = (tile, zone, de) => ({kind: tile.kind, height: tile.height + (tile.kind === 'water' || tile.kind === 'ford' ? 0 : altitude(zone)), zone, de});
  const gabarit = (tx, tz) => {
    for (const a of named) { const dx = tx - a.x, dz = tz - a.z; if (Math.abs(dx) > a.r || Math.abs(dz) > a.r) continue;
      const tile = F.islesFeatureTileV1(a.stamp, dx * a.cos + dz * a.sin, -dx * a.sin + dz * a.cos, source.seed + Math.round(a.x), true); if (tile) return lifted(tile, a.id, 'lieu nommé ' + a.stamp); }
    for (const a of written) { if (Math.abs(tx - a.x) > a.reach + 4 || Math.abs(tz - a.z) > a.reach + 4) continue;
      const tile = F.islesBibleWorldZoneTileV1(bible, a.id, Math.floor(tx - a.x), Math.floor(tz - a.z), source.seed, true, T); if (tile) return lifted(tile, a.id, 'bible'); }
    return null;
  };
  // Les routes : bouts, direction, demi-largeur, et l’écart de la courbe à la droite à chaque point du tracé (un point tous les 4 tuiles au plus).
  const roads = world.roads().map(road => { const [ax, az] = road.points[0], [bx, bz] = road.points.at(-1), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    const bends = road.points.map(([x, z]) => (x - ax) * dz - (z - az) * dx), pad = Math.max(...bends.map(Math.abs)) + road.half + 1;
    return {type: road.type, from: road.from, to: road.to, half: road.half, ax, az, dx, dz, len, bends, minX: Math.min(ax, bx) - pad, maxX: Math.max(ax, bx) + pad, minZ: Math.min(az, bz) - pad, maxZ: Math.max(az, bz) + pad}; });
  const route = (tx, tz) => {
    for (const road of roads) { if (tx < road.minX || tx > road.maxX || tz < road.minZ || tz > road.maxZ) continue;
      const t = ((tx - road.ax) * road.dx + (tz - road.az) * road.dz) / road.len; if (t < 0 || t > 1) continue;
      const k = t * (road.bends.length - 1), i = Math.min(road.bends.length - 2, Math.floor(k)), bend = road.bends[i] + (road.bends[i + 1] - road.bends[i]) * (k - i);
      if (Math.abs((tx - road.ax) * road.dz - (tz - road.az) * road.dx - bend) - road.half <= 0) return road; }
    return null;
  };
  const coupe = (tx, tz) => {
    const want = gabarit(tx, tz); if (!want || !BUILT.has(want.kind)) return null;
    const got = world.tileAt(tx, tz); if (got.kind === want.kind && Math.abs(got.height - want.height) < 0.01) return null;
    const road = route(tx, tz); if (!road) return null;
    return {zone: want.zone, de: want.de, voulu: want.kind, rendu: got.kind, route: road.type + ' ' + road.from + '→' + road.to};
  };
  return {anchors, gabarit, route, coupe, bati: (tx, tz) => { const want = gabarit(tx, tz); return !!want && BUILT.has(want.kind); }};
}

/**
 * Les lieux à fût ou à volée : les lieux `stair` de la bible (emprise : leur rectangle écrit) et les perchoirs de la grille en jeu que le
 * monde ne pose pas au hasard (emprise : celle que la grille lit). Chacun rend `{id, sorte, zone, tuiles: [[tx, tz]…]}`.
 */
export function islesLotAqPlacesV1(F, data, world) {
  const {source, bible, grid, play} = data, T = source.tileMeters, anchors = islesLotAqAnchorsV1(F, source), list = [];
  for (const [zoneId, zone] of Object.entries(bible.zones)) for (const place of zone.places) {
    if (place.stair === undefined) continue;
    const a = anchors.find(item => item.id === zoneId), angle = (place.angle ?? 0) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle), reach = Math.ceil(Math.hypot(place.size[0], place.size[1]) / 2 / T) + 1, tiles = [];
    const cu = Math.floor(place.at[0] / T), cv = Math.floor(place.at[1] / T);
    for (let v = cv - reach; v <= cv + reach; v++) for (let u = cu - reach; u <= cu + reach; u++) {
      const dx = (u + 0.5) * T - place.at[0], dz = (v + 0.5) * T - place.at[1];
      if (Math.abs(dx * cos + dz * sin) <= place.size[0] / 2 && Math.abs(-dx * sin + dz * cos) <= place.size[1] / 2) tiles.push([u + Math.ceil(a.x), v + Math.ceil(a.z)]);
    }
    list.push({id: place.id, sorte: 'volée', zone: zoneId, nom: place.name, tuiles: tiles});
  }
  const inputs = {source, bible, travel: data.travel, living: data.living, nature: data.nature, verticalite: data.verticalite, traversee: data.traversee, missions: data.missions, underground: data.underground};
  const worldOf = {sites: world.sites.map(site => ({id: site.id, x: site.x, z: site.z})), places: bible.zones, travel: data.travel};
  for (const land of F.islesLevelDesignPlayLandsV1(play, inputs)) for (const point of F.islesLevelDesignPlayIslandPointsV1(play, grid, inputs, worldOf, F.islesLevelDesignIslandV1(grid, inputs, land))) {
    if (point.rubrique !== 'perchoirs' || point.procedural) continue;
    const r = point.forme === 'rectangle' ? Math.hypot(point.demi[0], point.demi[1]) : point.rayon, tiles = [];
    for (let tz = Math.floor((point.z - r) / T); tz <= Math.floor((point.z + r) / T); tz++) for (let tx = Math.floor((point.x - r) / T); tx <= Math.floor((point.x + r) / T); tx++)
      if (F.islesLevelDesignPlayDistanceV1(point, (tx + 0.5) * T, (tz + 0.5) * T) <= 0) tiles.push([tx, tz]);
    list.push({id: point.id, sorte: 'perchoir', zone: point.zone ?? null, nom: point.label, tuiles: tiles});
  }
  return list;
}

/** Pour chaque lieu : tuiles de son emprise, tuiles bâties du gabarit, et celles qu’une route coupe (par genre rendu et par route). */
export function islesLotAqCutsV1(F, data, world) {
  const probe = islesLotAqProbeV1(F, data, world);
  return islesLotAqPlacesV1(F, data, world).map(place => {
    const out = {id: place.id, sorte: place.sorte, zone: place.zone, nom: place.nom, emprise: place.tuiles.length, bati: 0, coupees: 0, rendu: {}, routes: {}};
    for (const [tx, tz] of place.tuiles) { if (!probe.bati(tx, tz)) continue; out.bati++;
      const cut = probe.coupe(tx, tz); if (!cut) continue;
      out.coupees++; out.rendu[cut.rendu] = (out.rendu[cut.rendu] ?? 0) + 1; out.routes[cut.route] = (out.routes[cut.route] ?? 0) + 1; }
    return out;
  });
}

/**
 * Tuiles changées (genre, hauteur, accessoire) entre deux mondes, dans un carré de (rayon du tampon ou portée en mer de la bible, le plus
 * grand, + `marge` tuiles) autour de chaque ancre. `pas` : une tuile sur `pas` dans chaque sens pour les zones hors de `entieres`
 * (toutes en entier quand `entieres` est null). Rend `{zones, comparees, changees, parZone}`.
 */
export function islesLotAqEffectV1(F, data, before, after, {marge = 30, pas = 1, entieres = null} = {}) {
  const T = data.source.tileMeters, changed = {}; let compared = 0, zones = 0;
  for (const a of islesLotAqAnchorsV1(F, data.source)) {
    const zone = data.bible.zones[a.id], reach = Math.max(a.r || 300, zone ? F.islesBibleZoneSeaReachV1(zone, T) : 0) + marge, ax = Math.round(a.x), az = Math.round(a.z), step = !entieres || entieres.includes(a.id) ? 1 : pas; zones++;
    for (let dv = -reach; dv <= reach; dv += step) for (let du = -reach; du <= reach; du += step) {
      const p = before.tileAt(ax + du, az + dv), n = after.tileAt(ax + du, az + dv); compared++;
      if (p.kind === n.kind && p.height === n.height && p.prop === n.prop) continue;
      const c = changed[a.id] ??= {tuiles: 0, genres: {}, loin: 0}; c.tuiles++; c.loin = Math.max(c.loin, Math.ceil(Math.hypot(du, dv)));
      const k = p.kind + ' ' + p.height + '→' + n.kind + ' ' + n.height + (n.prop ? '+' + n.prop : ''); c.genres[k] = (c.genres[k] ?? 0) + 1;
    }
  }
  return {zones, comparees: compared, changees: Object.values(changed).reduce((sum, c) => sum + c.tuiles, 0), parZone: changed};
}

/** Les tuiles bâties du gabarit d’une zone qu’une route coupe, dans tout le rayon de son tampon : `{bati, coupees, voulu: {genre: n}}`. */
export function islesLotAqZoneCutsV1(F, data, world, zoneId) {
  const probe = islesLotAqProbeV1(F, data, world), a = probe.anchors.find(item => item.id === zoneId), out = {bati: 0, coupees: 0, voulu: {}};
  for (let dv = -a.r; dv <= a.r; dv++) for (let du = -a.r; du <= a.r; du++) { const tx = Math.round(a.x) + du, tz = Math.round(a.z) + dv, want = probe.gabarit(tx, tz);
    if (!want || want.zone !== zoneId || !BUILT.has(want.kind)) continue; out.bati++;
    const cut = probe.coupe(tx, tz); if (cut) { out.coupees++; out.voulu[cut.voulu] = (out.voulu[cut.voulu] ?? 0) + 1; } }
  return out;
}

/**
 * Le cadre du « Plan de chasse » de chaque terre de la grille en jeu, le chasseur posé à l’ancre de sa première zone : `{terre, x, z, cote,
 * marques, horsCadre}`. `toutes` : le masque a tout lu (alarmes et traversées comprises) ; sinon les marques écrites seules.
 */
export function islesLotAqFramesV1(F, data, world, mapRules, toutes = false) {
  const {source, bible, grid, play} = data;
  const inputs = {source, bible, travel: data.travel, living: data.living, nature: data.nature, verticalite: data.verticalite, traversee: data.traversee, missions: data.missions, underground: data.underground};
  const sites = world.sites.map(site => ({id: site.id, x: site.x, z: site.z})), points = F.islesLevelDesignPlayPointsV1(play, grid, inputs, {sites, places: bible.zones, travel: data.travel});
  return F.islesLevelDesignPlayLandsV1(play, inputs).map(land => {
    const zones = F.islesLevelDesignZonesV1(inputs, land).map(zone => zone.id), ancres = sites.filter(site => zones.includes(site.id));
    const known = F.islesLevelDesignPlayMapKnownV1(mapRules, points, land, new Set(toutes ? points.map(point => point.id) : []));
    const plan = F.islesLevelDesignPlayMapV1(mapRules, known, {island: land, ancres, chasseur: ancres[0] ?? {x: 0, z: 0}, sabotages: [], nuit: false});
    return {terre: land, x: Math.round(plan.cadre.x * 10) / 10, z: Math.round(plan.cadre.z * 10) / 10, cote: Math.round(plan.cadre.cote * 10) / 10, ancres: ancres.length, marques: plan.marques.length,
      horsCadre: plan.marques.filter(mark => mark.hors).map(mark => mark.id)};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const mode = process.argv[2], ref = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'HEAD';
  if (mode === 'routes') {
    const old = islesLotAqDataV1(ref), now = islesLotAqDataV1(), Fo = await islesLotAqModulesV1(ref), Fn = await islesLotAqModulesV1();
    const before = islesLotAqCutsV1(Fo, old, islesLotAqWorldV1(Fo, old)), after = islesLotAqCutsV1(Fn, now, islesLotAqWorldV1(Fn, now));
    const rows = after.map(a => ({...a, avant: before.find(b => b.id === a.id && b.sorte === a.sorte) ?? null}));
    for (const row of rows.filter(row => row.coupees || row.avant?.coupees || process.argv.includes('--tout')))
      console.log(JSON.stringify({id: row.id, sorte: row.sorte, zone: row.zone, emprise: row.emprise, bati: row.bati, coupeesAvant: row.avant?.coupees ?? null, coupeesApres: row.coupees, renduAvant: row.avant?.rendu ?? null, routesAvant: row.avant?.routes ?? null, renduApres: row.rendu, routesApres: row.routes}));
    const sum = (list, sorte) => list.filter(row => row.sorte === sorte).reduce((total, row) => total + row.coupees, 0), hit = (list, sorte) => list.filter(row => row.sorte === sorte && row.coupees).length;
    console.log(JSON.stringify({ref, volees: after.filter(row => row.sorte === 'volée').length, perchoirs: after.filter(row => row.sorte === 'perchoir').length,
      voleesCoupees: {avant: sum(before, 'volée'), apres: sum(after, 'volée'), lieuxAvant: hit(before, 'volée'), lieuxApres: hit(after, 'volée')},
      perchoirsCoupes: {avant: sum(before, 'perchoir'), apres: sum(after, 'perchoir'), lieuxAvant: hit(before, 'perchoir'), lieuxApres: hit(after, 'perchoir')}}));
  } else if (mode === 'effet') {
    const old = islesLotAqDataV1(ref), now = islesLotAqDataV1(), Fo = await islesLotAqModulesV1(ref), Fn = await islesLotAqModulesV1();
    const before = islesLotAqWorldV1(Fo, old), after = islesLotAqWorldV1(Fn, now);
    const same = JSON.stringify(before.roads()) === JSON.stringify(after.roads());
    console.log(JSON.stringify({ref, routesIdentiques: same, routes: after.roads().length, ...islesLotAqEffectV1(Fn, now, before, after)}, null, 1));
  } else if (mode === 'cadre') {
    const now = islesLotAqDataV1(), F = await islesLotAqModulesV1(), world = islesLotAqWorldV1(F, now);
    const before = islesLotAqFramesV1(F, now, world, islesPerchAuditJsonV1('islesLevelDesignPlayMapV1', ref)), after = islesLotAqFramesV1(F, now, world, islesPerchAuditJsonV1('islesLevelDesignPlayMapV1'));
    const allBefore = islesLotAqFramesV1(F, now, world, islesPerchAuditJsonV1('islesLevelDesignPlayMapV1', ref), true), allAfter = islesLotAqFramesV1(F, now, world, islesPerchAuditJsonV1('islesLevelDesignPlayMapV1'), true);
    const same = (p, n) => p.x === n.x && p.z === n.z && p.cote === n.cote;
    after.forEach((a, i) => { const b = before[i], fb = allBefore[i], fa = allAfter[i];
      console.log(JSON.stringify({terre: a.terre, ancres: a.ancres, marquesEcrites: a.marques, avant: [b.x, b.z, b.cote], apres: [a.x, a.z, a.cote], inchange: same(b, a), horsCadre: a.horsCadre,
        masqueAyantToutLu: {marques: fa.marques, avant: [fb.x, fb.z, fb.cote], apres: [fa.x, fa.z, fa.cote], inchange: same(fb, fa), horsCadre: fa.horsCadre}})); });
  } else if (mode === 'perchoirs') {
    const now = islesLotAqDataV1(), F = await islesLotAqModulesV1(), world = islesLotAqWorldV1(F, now), T = now.source.tileMeters, probe = islesLotAqProbeV1(F, now, world);
    const places = islesLotAqPlacesV1(F, now, world), climb = now.tuning.movement.climbMaxHeight, rise = now.bible.rules.stair.riseMeters;
    for (const id of ['hp-tour', 'eb-parking', 'sh-phare']) {
      const place = places.find(item => item.id === id), site = world.sites.find(item => item.id === place.zone), anchor = probe.anchors.find(item => item.id === place.zone), sol = world.siteAltitude(place.zone);
      // Le sujet : les tuiles du gabarit du lieu nommé les plus hautes dans l’emprise du perchoir, et le sol autour d’elles.
      const high = place.tuiles.map(([tx, tz]) => ({tx, tz, want: probe.gabarit(tx, tz), got: world.tileAt(tx, tz)})).filter(item => item.want && item.want.kind !== 'water');
      const top = Math.max(...high.map(item => item.want.height)), body = high.filter(item => item.want.height === top), kind = body[0].want.kind;
      const xs = body.map(item => item.tx), zs = body.map(item => item.tz), box = {u: [Math.min(...xs), Math.max(...xs)], v: [Math.min(...zs), Math.max(...zs)]};
      const inBody = new Set(body.map(item => item.tx + ',' + item.tz)), ring = {}, ringHeights = new Set(); let ringTiles = 0, cut = 0;
      for (const item of body) { if (probe.coupe(item.tx, item.tz)) cut++;
        for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const key = (item.tx + du) + ',' + (item.tz + dv); if (inBody.has(key) || ring[key]) continue;
          const tile = world.tileAt(item.tx + du, item.tz + dv); ring[key] = tile.kind; ringTiles++; ringHeights.add(Math.round((tile.height - sol) * 10) / 10); } }
      const around = {}; for (const kindOf of Object.values(ring)) around[kindOf] = (around[kindOf] ?? 0) + 1;
      const h = Math.round((top - sol) * 10) / 10;
      console.log(JSON.stringify({perchoir: id, zone: place.zone, tampon: site.stamp, dansLaBible: place.zone in now.bible.zones, ancreMetres: [site.x, site.z], terrasse: sol, emprisePerchoirTuiles: place.tuiles.length,
        structure: {genre: kind, hauteurAuDessusDeLaTerrasse: h, tuilesDuGabarit: body.length, tuilesCoupeesParUneRoute: cut, boiteEnTuiles: [box.u[1] - box.u[0] + 1, box.v[1] - box.v[0] + 1],
          boiteEnMetres: [(box.u[1] - box.u[0] + 1) * T, (box.v[1] - box.v[0] + 1) * T], centreDepuisLAncreMetres: [((box.u[0] + box.u[1]) / 2 - Math.round(anchor.x)) * T, ((box.v[0] + box.v[1]) / 2 - Math.round(anchor.z)) * T]},
        pourtour: {tuiles: ringTiles, genres: around, hauteursAuDessusDeLaTerrasse: [...ringHeights].sort((p, n) => p - n)},
        volee: {riseMetres: rise, priseMetres: climb, paliers: Math.max(0, Math.ceil(h / rise) - 1), faceSansPalier: h, pourtourSuffit: ringTiles >= Math.max(0, Math.ceil(h / rise) - 1)}}));
    }
  } else console.log('usage : node scripts/mesure-isles-lot-aq-v1.mjs routes|effet|cadre [ref] | perchoirs');
}
