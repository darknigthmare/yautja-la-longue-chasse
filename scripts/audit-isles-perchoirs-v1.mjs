#!/usr/bin/env node
/**
 * The Isles V1 · audit mesuré des perchoirs, traversées et sorties de la grille de level design sur le monde généré
 * (story ISLES-LOT-AJ, docs/campagne/ISLES_LOT_AJ_LISIBILITE_PERCHOIRS_20261220.md).
 *
 * Pour chaque perchoir de la grille (les quinze îles, plus les cinq îlots que la grille lit du monde) :
 *  - « tenable » : il existe dans son emprise une tuile où le chasseur, posé, satisfait la règle en jeu du lot AE
 *    (`islesLevelDesignPlayHeightV1` ≥ `islesLevelDesignPlayPerchNeedV1` : pieds au-dessus du sol le plus bas à 24 m d’au
 *    moins la moitié de la hauteur écrite, jamais moins de 3,5 m) ;
 *  - « accès » : le moyen le plus doux pour y arriver depuis le bord d’une fenêtre autour de l’emprise, avec les règles de
 *    `islesMovementV1` lues dans islesTuningV1.json : à pied (marche ≤ `stepHeight`), au saut (≤ hauteur d’un saut plus une
 *    marche), à l’escalade (genre de tuile de `climbable`, face ≤ `climbMaxHeight`), ou aucun.
 * Traversées écrites sur deux zones ou plus : leurs ancres sont-elles reliées dans un couloir autour de la ligne, et par
 * quel moyen (à pied, saut, escalade, nage). Sorties : une tuile où se tenir dans le rayon, et le moyen d’y arriver.
 *
 * Lot AL (docs/campagne/ISLES_LOT_AL_ACCES_PERCHOIRS_20261220.md) : chaque perchoir tenable qui ne s’atteint pas à pied porte son
 * « obstacle », le ressaut le plus bas qu’il faut franchir sur le meilleur chemin (hauteur, genre de tuile, gravissable ou non) et la
 * « cause » qui en découle ; chaque traversée non reliée porte son « blocage » : jusqu’où l’on va le long de sa ligne, et ce qui ferme.
 *
 * Le script ne fait que lire ; il rend des observations, jamais un verdict de fusion.
 * Usage : node scripts/audit-isles-perchoirs-v1.mjs [--json sortie.json] [--ref HEAD] [--iles ember,PE.1] [--tout]
 *   --ref  lit islesBibleWorldV1.json, islesLevelDesignV1.json et islesArchipelagoV1.json dans cette révision git (état d’avant).
 *   --tout affiche chaque ligne (sinon : le résumé et les perchoirs non tenables ou sans accès).
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

/** Moyens d’accès, du plus doux au plus dur ; `aucun` : pas de chemin. */
export const ISLES_PERCH_AUDIT_MEANS_V1 = ['à pied', 'saut', 'escalade', 'nage', 'aucun'];

let MODULES;
/** Les modules du jeu, empaquetés une fois (comme les tests). */
async function modules() {
  if (MODULES) return MODULES;
  const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldZonesV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesLevelDesignPlayV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return MODULES = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
}

/** Un fichier de données du jeu ; avec `ref`, tel qu’il est dans cette révision git. */
export function islesPerchAuditJsonV1(name, ref) {
  const path = 'app/game/data/' + name + '.json';
  return JSON.parse(ref ? execFileSync('git', ['show', ref + ':' + path], {maxBuffer: 1 << 28, encoding: 'utf8'}) : readFileSync(path, 'utf8'));
}

/** Les données que lit l’audit. `ref` : révision git pour les trois fichiers que le lot modifie (les autres : fichiers présents). */
export function islesPerchAuditDataV1(ref) {
  const json = islesPerchAuditJsonV1;
  return {source: json('islesArchipelagoV1', ref), bible: json('islesBibleWorldV1', ref), grid: json('islesLevelDesignV1', ref), play: json('islesLevelDesignPlayV1'),
    travel: json('islesHunterTravelV1'), living: json('islesLivingWorldV1'), nature: json('islesTerrainNatureV1'), verticalite: json('islesVerticaliteV1'),
    traversee: json('islesTraverseeV1'), tuning: json('islesTuningV1'), missions: [json('islesMissionsV1'), json('islesMissionsIlesV1')],
    underground: ['islesUndergroundInteriorsV1', 'islesUndergroundCavesV1', 'islesUndergroundMetroV1'].map(name => json(name))};
}

/**
 * Lance l’audit. `data` : `islesPerchAuditDataV1()` ; `only` : identifiants d’îles ou d’îlots à garder (tous sinon) ;
 * `parts` : rubriques à mesurer (toutes sinon). Rend `{perchoirs, traversees, extraction, resume}` ; chaque ligne porte ses mesures.
 */
export async function islesPerchAuditV1(data, {only = null, parts = ['perchoirs', 'traversees', 'extraction'], margeMetres = 60, couloirMetres = 150} = {}) {
  const F = await modules(), {source, bible, grid, play, tuning} = data, T = source.tileMeters, M = tuning.movement;
  const inputs = {source, bible, travel: data.travel, living: data.living, nature: data.nature, verticalite: data.verticalite, traversee: data.traversee,
    missions: data.missions, underground: data.underground};
  // Le monde du jeu : ceintures de végétation et cultures comme IslesModeV1, lieux de la bible posés.
  const world = F.createArchipelagoWorldV1(source, 600, {...data.living, floraBelts: data.nature.flora, farmland: data.nature.farmland}, undefined,
    F.islesBibleGeneratorV1(bible, source.seed, T));
  const sites = world.sites.map(site => ({id: site.id, x: site.x, z: site.z}));
  const worldOf = {sites, places: bible.zones, travel: data.travel};
  const islands = F.islesLevelDesignIslandsV1(source).map(island => island.id);
  const islets = [...new Set(Object.values(bible.zones).filter(zone => zone.role === 'islet').map(zone => zone.island))];
  const wanted = id => !only || only.includes(id);
  // Lot AN : « en jeu » se lit dans la grille en jeu elle-même (les îlots de `ilots.roles` de islesLevelDesignPlayV1.json en sont).
  const enJeu = new Set(F.islesLevelDesignPlayLandsV1(play, inputs));
  const points = [...islands, ...islets].filter(wanted).flatMap(id => F.islesLevelDesignPlayIslandPointsV1(play, grid, inputs, worldOf, F.islesLevelDesignIslandV1(grid, inputs, id))
    .map(point => ({...point, enJeu: enJeu.has(id)})));

  const tiles = new Map();
  /** Tuile du monde, gardée (les fenêtres se recouvrent peu : la mémoire est vidée entre deux mesures). */
  const tileAt = (tx, tz) => { const key = tz * 65536 + tx; let tile = tiles.get(key); if (!tile) { tile = world.tileAt(tx, tz); tiles.set(key, tile); } return tile; };
  const heightAt = (tx, tz) => tileAt(tx, tz).height;
  const wet = tile => tile.kind === 'water';
  /** Hauteur où le chasseur se tient sur une tuile : son sommet ; à la nage, le niveau de l’eau. */
  const stand = tile => wet(tile) ? M.waterLevel : tile.height;
  const jump = M.jumpSpeed * M.jumpSpeed / (2 * M.gravity) + M.stepHeight;
  /** Moyen qu’il faut pour passer de la tuile `a` à sa voisine `b` (indice de ISLES_PERCH_AUDIT_MEANS_V1). `swim` : rang de la nage. */
  const step = (a, b, swim) => {
    if (wet(b)) return swim;
    const rise = stand(b) - stand(a);
    if (rise <= M.stepHeight) return wet(a) ? swim : 0;
    // On ne saute ni ne grimpe depuis l’eau (islesMovementV1 : `!a.swimming`).
    if (wet(a)) return 4;
    if (rise <= jump) return 1;
    // Prises naturelles de la verticalité (arbres, parois de roche) : gravies d’un seul tenant jusqu’à leur `maxMetres`.
    return M.climbable.includes(b.kind) && rise <= Math.max(M.climbMaxHeight, ...Object.values(data.verticalite.prises ?? {}).filter(prise => prise.kinds.includes(b.kind)).map(prise => prise.maxMetres)) ? 2 : 4;
  };
  /** Parcours en largeur par moyen croissant : pour chaque tuile de la fenêtre, le moyen le plus doux qui la relie aux départs. */
  const flood = (x0, z0, x1, z1, starts, swim, inside = () => true) => {
    const w = x1 - x0 + 1, d = z1 - z0 + 1, best = new Uint8Array(w * d).fill(9);
    let frontier = [];
    for (const [tx, tz] of starts) if (tx >= x0 && tz >= z0 && tx <= x1 && tz <= z1) { const i = (tz - z0) * w + tx - x0; if (best[i] === 9) { best[i] = 0; frontier.push(i); } }
    for (let level = 0; level <= 3; level++) {
      // Tout ce qui est déjà atteint repart : un moyen plus dur ouvre des voisins restés fermés.
      let queue = [];
      for (let i = 0; i < best.length; i++) if (best[i] <= level) queue.push(i);
      while (queue.length) {
        const next = [];
        for (const i of queue) {
          const tx = x0 + i % w, tz = z0 + Math.floor(i / w), a = tileAt(tx, tz);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = tx + dx, nz = tz + dz;
            if (nx < x0 || nz < z0 || nx > x1 || nz > z1 || !inside(nx, nz)) continue;
            const j = (nz - z0) * w + nx - x0;
            if (best[j] <= level) continue;
            if (step(a, tileAt(nx, nz), swim) <= level) { best[j] = level; next.push(j); }
          }
        }
        queue = next;
      }
    }
    frontier = null;
    return (tx, tz) => { const v = best[(tz - z0) * w + tx - x0]; return v === 9 ? 4 : v; };
  };
  /** Portée de l’escalade sur une tuile de ce genre : la prise ordinaire, ou la prise naturelle de la verticalité. */
  const climbReach = kind => M.climbable.includes(kind) ? Math.max(M.climbMaxHeight, ...Object.values(data.verticalite.prises ?? {}).filter(prise => prise.kinds.includes(kind)).map(prise => prise.maxMetres)) : 0;
  /**
   * Le ressaut qui ferme (lot AL) : parmi tous les chemins des départs à une tuile `isTarget`, celui dont le plus haut ressaut
   * infranchissable est le plus bas ; rend ce ressaut `{ressaut, genre, grimpable, portee}`, ou null si un chemin passe sans lui.
   */
  const bottleneck = (win, isTarget) => {
    const {x0, z0, x1, z1} = win, w = x1 - x0 + 1, d = z1 - z0 + 1, cost = new Float32Array(w * d).fill(Infinity), via = new Array(w * d).fill(null);
    const heap = [];
    const push = (c, i) => { heap.push([c, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const head = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return head; };
    for (const [tx, tz] of win.starts) { const i = (tz - z0) * w + tx - x0; if (cost[i] !== 0) { cost[i] = 0; push(0, i); } }
    let best = Infinity, found = null, any = false;
    while (heap.length) {
      const [c, i] = pop();
      if (c > cost[i]) continue;
      const tx = x0 + i % w, tz = z0 + Math.floor(i / w), a = tileAt(tx, tz);
      if (isTarget(tx, tz)) { any = true; if (c < best) { best = c; found = via[i]; } if (c === 0) break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = tx + dx, nz = tz + dz;
        if (nx < x0 || nz < z0 || nx > x1 || nz > z1) continue;
        const j = (nz - z0) * w + nx - x0, b = tileAt(nx, nz), rise = step(a, b, 0) <= 2 ? 0 : Math.max(0.1, stand(b) - stand(a)), next = Math.max(c, rise);
        if (next < cost[j]) { cost[j] = next; via[j] = rise > c ? {ressaut: round(rise), genre: b.kind, grimpable: M.climbable.includes(b.kind), portee: climbReach(b.kind)} : via[i]; push(next, j); }
      }
    }
    return any ? found : null;
  };
  /** La cause en clair d’un ressaut qui ferme. */
  const causeOf = wall => !wall ? null : wall.grimpable ? `face de ${wall.ressaut} m (${wall.genre}) sans palier : plus que la prise de ${wall.portee} m`
    : `genre « ${wall.genre} » non gravissable : ressaut de ${wall.ressaut} m, plus qu’un saut (${round(jump)} m)`;
  const OPEN = new Set(['sand', 'grass', 'jungle', 'mud', 'road', 'rock', 'snow', 'savanna', 'rail', 'ford', 'water', 'bush', 'reed', 'crop']);
  /** Fenêtre de tuiles autour d’une forme, et ses tuiles de bord où l’on arrive du dehors (sol ouvert ou eau, jamais un toit). */
  const windowOf = (shape, marge) => {
    const r = shape.forme === 'rectangle' ? Math.max(shape.demi[0], shape.demi[1]) : shape.rayon;
    const x0 = Math.max(0, Math.floor((shape.x - r - marge) / T)), z0 = Math.max(0, Math.floor((shape.z - r - marge) / T));
    const x1 = Math.min(world.map.width - 1, Math.floor((shape.x + r + marge) / T)), z1 = Math.min(world.surfaceDepth - 1, Math.floor((shape.z + r + marge) / T));
    const starts = [];
    for (let tx = x0; tx <= x1; tx++) for (const tz of [z0, z1]) if (OPEN.has(tileAt(tx, tz).kind)) starts.push([tx, tz]);
    for (let tz = z0; tz <= z1; tz++) for (const tx of [x0, x1]) if (OPEN.has(tileAt(tx, tz).kind)) starts.push([tx, tz]);
    return {x0, z0, x1, z1, starts};
  };
  const round = value => Math.round(value * 10) / 10;

  const out = {perchoirs: [], traversees: [], extraction: []};
  if (parts.includes('perchoirs')) for (const point of points.filter(item => item.rubrique === 'perchoirs')) {
    const base = {id: point.id, ile: point.island, zone: point.zone ?? null, label: point.label, origine: point.origine, enJeu: point.enJeu, precis: point.precis,
      ecrit: point.hauteurMetres ?? null, besoin: F.islesLevelDesignPlayPerchNeedV1(play, grid, point.hauteurMetres)};
    if (point.procedural) { out.perchoirs.push({...base, procedural: true, tenable: null, acces: null, mesure: null, par: null}); continue; }
    tiles.clear();
    const win = windowOf(point, margeMetres), reach = flood(win.x0, win.z0, win.x1, win.z1, win.starts, 0);
    let top = 0, topKind = null, holds = 0, access = 4, bestReach = 0;
    for (let tz = win.z0; tz <= win.z1; tz++) for (let tx = win.x0; tx <= win.x1; tx++) {
      const x = (tx + 0.5) * T, z = (tz + 0.5) * T, tile = tileAt(tx, tz);
      if (wet(tile) || F.islesLevelDesignPlayDistanceV1(point, x, z) > 0) continue;
      const high = F.islesLevelDesignPlayHeightV1(play, {x, y: tile.height, z, heightAt});
      if (high > top) { top = high; topKind = tile.kind; }
      const means = reach(tx, tz);
      if (means < 4 && high > bestReach) bestReach = high;
      if (high >= base.besoin) { holds++; if (means < access) access = means; }
    }
    // Lot AL : ce qui ferme le chemin d’un perchoir tenable que l’on n’atteint pas.
    const wall = holds > 0 && access === 4 ? bottleneck(win, (tx, tz) => { const x = (tx + 0.5) * T, z = (tz + 0.5) * T, tile = tileAt(tx, tz);
      return !wet(tile) && F.islesLevelDesignPlayDistanceV1(point, x, z) <= 0 && F.islesLevelDesignPlayHeightV1(play, {x, y: tile.height, z, heightAt}) >= base.besoin; }) : null;
    out.perchoirs.push({...base, procedural: false, tenable: holds > 0, tuiles: holds, mesure: round(top), par: topKind, atteint: round(bestReach), acces: holds > 0 ? ISLES_PERCH_AUDIT_MEANS_V1[access] : null,
      obstacle: wall, cause: causeOf(wall)});
  }

  if (parts.includes('traversees')) for (const point of points.filter(item => item.rubrique === 'traversees' && item.origine !== 'archipel')) {
    const base = {id: point.id, ile: point.island, label: point.label, type: point.type ?? null, joue: point.joue, enJeu: point.enJeu};
    if (point.forme !== 'ligne' || !point.ligne || point.ligne.length < 2) { out.traversees.push({...base, zones: 1, relie: null, longueur: null}); continue; }
    tiles.clear();
    const line = point.ligne, xs = line.map(p => p.x), zs = line.map(p => p.z);
    const x0 = Math.max(0, Math.floor((Math.min(...xs) - couloirMetres) / T)), z0 = Math.max(0, Math.floor((Math.min(...zs) - couloirMetres) / T));
    const x1 = Math.min(world.map.width - 1, Math.floor((Math.max(...xs) + couloirMetres) / T)), z1 = Math.min(world.surfaceDepth - 1, Math.floor((Math.max(...zs) + couloirMetres) / T));
    // Le couloir : à `couloirMetres` de la ligne brisée des ancres (un sentier ne suit pas la ligne droite).
    const corridor = {...point, rayon: couloirMetres};
    const inside = (tx, tz) => F.islesLevelDesignPlayDistanceV1(corridor, (tx + 0.5) * T, (tz + 0.5) * T) <= 0;
    const around = p => { const list = []; for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) list.push([Math.floor(p.x / T) + dx, Math.floor(p.z / T) + dz]); return list; };
    const reach = flood(x0, z0, x1, z1, around(line[0]), 3, inside);
    // Chaque ancre suivante : le moyen le plus doux qui la relie à la première.
    let worst = 0;
    for (const p of line.slice(1)) worst = Math.max(worst, Math.min(...around(p).filter(([tx, tz]) => tx >= x0 && tz >= z0 && tx <= x1 && tz <= z1).map(([tx, tz]) => reach(tx, tz))));
    let length = 0; for (let i = 0; i + 1 < line.length; i++) length += Math.hypot(line[i + 1].x - line[i].x, line[i + 1].z - line[i].z);
    // Lot AL : une traversée non reliée dit jusqu’où l’on va le long de sa ligne depuis la première ancre, et ce qui ferme autour.
    let blocage = null;
    if (worst === 4) {
      let far = -1, at = null;
      const alongLine = (x, z) => { let best = Infinity, s = 0, run = 0; for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        const t = len > 0 ? Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (len * len))) : 0, gap = Math.hypot(x - a.x - t * dx, z - a.z - t * dz); if (gap < best) { best = gap; s = run + t * len; } run += len; } return s; };
      for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) if (reach(tx, tz) < 4) { const s = alongLine((tx + 0.5) * T, (tz + 0.5) * T); if (s > far) { far = s; at = [tx, tz]; } }
      const autour = {};
      if (at) for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) { const tx = at[0] + dx, tz = at[1] + dz; if (tx < x0 || tz < z0 || tx > x1 || tz > z1) continue;
        const tile = tileAt(tx, tz), key = (!inside(tx, tz) ? 'hors couloir' : reach(tx, tz) < 4 ? 'atteint' : 'fermé') + ' · ' + tile.kind; autour[key] = (autour[key] ?? 0) + 1; }
      blocage = at ? {x: (at[0] + 0.5) * T, z: (at[1] + 0.5) * T, aMetres: Math.round(far), hauteur: round(heightAt(at[0], at[1])), autour} : {aMetres: 0, autour};
    }
    out.traversees.push({...base, zones: line.length, relie: ISLES_PERCH_AUDIT_MEANS_V1[worst], longueur: Math.round(length), blocage});
  }

  if (parts.includes('extraction')) for (const point of points.filter(item => item.rubrique === 'extraction')) {
    tiles.clear();
    const win = windowOf(point, margeMetres), reach = flood(win.x0, win.z0, win.x1, win.z1, win.starts, 0);
    let land = 0, access = 4;
    for (let tz = win.z0; tz <= win.z1; tz++) for (let tx = win.x0; tx <= win.x1; tx++) {
      const tile = tileAt(tx, tz);
      if (wet(tile) || !OPEN.has(tile.kind) || F.islesLevelDesignPlayDistanceV1(point, (tx + 0.5) * T, (tz + 0.5) * T) > 0) continue;
      land++; access = Math.min(access, reach(tx, tz));
    }
    out.extraction.push({id: point.id, ile: point.island, label: point.label, origine: point.origine, enJeu: point.enJeu, precis: point.precis, cible: point.cible?.genre ?? null,
      centre: tileAt(Math.floor(point.x / T), Math.floor(point.z / T)).kind, tuiles: land, acces: land ? ISLES_PERCH_AUDIT_MEANS_V1[access] : 'aucun'});
  }
  tiles.clear();

  const fixed = out.perchoirs.filter(item => !item.procedural), count = (list, test) => list.filter(test).length;
  const by = (list, key) => { const tally = {}; for (const item of list) tally[String(item[key])] = (tally[String(item[key])] ?? 0) + 1; return tally; };
  const resume = {
    perchoirs: {total: out.perchoirs.length, proceduraux: out.perchoirs.length - fixed.length, mesures: fixed.length, tenables: count(fixed, item => item.tenable),
      nonTenables: fixed.filter(item => !item.tenable).map(item => item.id), acces: by(fixed.filter(item => item.tenable), 'acces'),
      tenusParUnArbre: fixed.filter(item => item.tenable && ['tree', 'pine', 'palm', 'cactus', 'deadtree'].includes(item.par)).map(item => item.id)},
    traversees: {total: out.traversees.length, surUneZone: count(out.traversees, item => item.relie === null), relie: by(out.traversees.filter(item => item.relie !== null), 'relie')},
    extraction: {total: out.extraction.length, acces: by(out.extraction, 'acces'), sansSol: out.extraction.filter(item => !item.tuiles).map(item => item.id)},
  };
  return {...out, resume};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const option = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
  const ref = option('--ref', ''), only = option('--iles', '') ? option('--iles', '').split(',') : null, all = process.argv.includes('--tout');
  const started = Date.now(), result = await islesPerchAuditV1(islesPerchAuditDataV1(ref || undefined), {only});
  console.log('Audit des perchoirs, traversées et sorties de la grille' + (ref ? ' (données de ' + ref + ')' : '') + ' — observations, pas un verdict.');
  console.log(JSON.stringify(result.resume, null, 1));
  console.log('\nPerchoirs (écrit / besoin / mesuré / par / accès) :');
  for (const item of result.perchoirs) if (all || (!item.procedural && (!item.tenable || item.acces === 'aucun')))
    console.log(`  ${item.tenable === null ? '·' : item.tenable ? 'tenable ' : 'INTENABLE'} ${item.ile} ${item.id} « ${item.label} » ${item.ecrit ?? '?'} m / ${item.besoin} m / ${item.mesure ?? 'procédural'} m / ${item.par ?? '-'} / ${item.acces ?? '-'}${item.precis ? '' : ' (à l’ancre)'}${item.enJeu ? '' : ' (îlot, hors des points en jeu)'}${item.cause ? ' — ' + item.cause : ''}`);
  console.log('\nTraversées non reliées à pied :');
  for (const item of result.traversees) if (all || (item.relie !== null && item.relie !== 'à pied')) console.log(`  ${item.ile} ${item.id} [${item.type}] « ${item.label} » ${item.relie ?? 'une seule zone'}${item.longueur ? ' · ' + item.longueur + ' m' : ''}${item.blocage ? ' — fermé à ' + item.blocage.aMetres + ' m de la première ancre : ' + JSON.stringify(item.blocage.autour) : ''}`);
  console.log('\nSorties sans accès à pied :');
  for (const item of result.extraction) if (all || item.acces !== 'à pied') console.log(`  ${item.ile} ${item.id} « ${item.label} » centre ${item.centre}, ${item.tuiles} tuiles de sol, ${item.acces}`);
  console.log(`\n${Math.round((Date.now() - started) / 1000)} s`);
  const file = option('--json', '');
  if (file) writeFileSync(file, JSON.stringify(result, null, 1));
}
