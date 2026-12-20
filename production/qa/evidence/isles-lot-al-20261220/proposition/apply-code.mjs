// Lot AL · applique les modifications de code (zones TS, audit) à une racine donnée. Usage : node apply-code.mjs <racine>
import {readFileSync, writeFileSync} from 'node:fs';
const root = process.argv[2];
function edit(file, pairs) {
  let text = readFileSync(root + '/' + file, 'utf8');
  for (const [from, to] of pairs) { if (!text.includes(from)) throw new Error(file + ' : introuvable : ' + from.slice(0, 80)); if (text.includes(to)) continue; text = text.replace(from, () => to); }
  writeFileSync(root + '/' + file, text);
}
edit('app/game/isles/islesBibleWorldZonesV1.ts', [
[`export interface IslesBibleMoundRulesV1 { rampHalfDegrees: number; craterFloorShare: number }
`, `export interface IslesBibleMoundRulesV1 { rampHalfDegrees: number; craterFloorShare: number }

/** How the option \`stair\` of a place draws a flight of landings one climbs (ISLES-LOT-AL), \`rules.stair\` of islesBibleWorldV1.json:
 * \`riseMeters\` is the height between two landings (it must stay within what the hunter climbs in one go, \`climbMaxHeight\` of
 * islesTuningV1.json), \`kind\` the tile kind of a landing (a kind the hunter climbs). */
export interface IslesBibleStairRulesV1 { riseMeters: number; kind: IslesTileKindV1 }
`],
[`  stone?: IslesTileKindV1; crown?: IslesTileKindV1; plateau?: number; tiers?: number; crater?: number; ramp?: number;
`, `  stone?: IslesTileKindV1; crown?: IslesTileKindV1; plateau?: number; tiers?: number; crater?: number; ramp?: number;
  /** Any shape with a height (ISLES-LOT-AL): a flight of landings that winds down around the core of the place, so that its top
   * is reached by climbing. \`stair\` is the side the flight starts from, at the top, in degrees (0 = +u, 90 = +v, 180, 270); from
   * there each tile of the ring is one landing lower, clockwise, down to the foot. The core is the shaft of a \`mast\`, of a
   * \`wheel\` (its top nacelle) or of a \`stack\`; for any other shape the flight is cut in the outer ring of the footprint.
   * \`rise\`: metres between two landings of this place, \`rules.stair.riseMeters\` when absent. */
  stair?: number; rise?: number;
`],
[`    mound?: IslesBibleMoundRulesV1};
`, `    mound?: IslesBibleMoundRulesV1;
    /** Option \`stair\` of a place (ISLES-LOT-AL); \`ISLES_BIBLE_STAIR_DEFAULT_V1\` when absent. */
    stair?: IslesBibleStairRulesV1};
`],
[`const TREES: readonly string[] = ["tree", "pine", "palm", "cactus", "deadtree"];
`, `/** Values of a flight of landings when the data gives none (those of islesBibleWorldV1.json \`rules.stair\`). */
export const ISLES_BIBLE_STAIR_DEFAULT_V1: IslesBibleStairRulesV1 = {riseMeters: 6, kind: "wall"};
const TREES: readonly string[] = ["tree", "pine", "palm", "cactus", "deadtree"];
`],
[`/** Tile of one place at local metres (u along its angle, v across, from its centre), or null outside its footprint. */
`, `/** Height in metres of the landing of the flight \`stair\` of a place at local metres (u, v), or null where the place has no
 * landing (ISLES-LOT-AL). The flight is a ring one tile wide around the core of the place (see \`stair\` of \`IslesBiblePlaceV1\`):
 * its first landing, on the side \`stair\`, is one \`rise\` under the top \`h\`; each next tile of the ring, clockwise, is one \`rise\`
 * lower, until the foot of the place (the base of a \`stack\`, the ground otherwise). Two landings in a row are side by side. */
export function islesBibleStairTopV1(place: IslesBiblePlaceV1, u: number, v: number, rules: IslesBibleWorldV1["rules"], tileMeters = 2): number | null {
  const S = rules.stair ?? ISLES_BIBLE_STAIR_DEFAULT_V1, T = tileMeters, h = place.h ?? 0, rise = place.rise ?? S.riseMeters;
  if (place.stair === undefined || !(h > 0) || !(rise > 0)) return null;
  const shaft = place.shape === "mast" || place.shape === "wheel" ? T : place.shape === "stack" ? rules.stackShaftMeters / 2 : -1;
  // The top nacelle of a wheel is one tile wide along u, on the +u side of the hub: the ring is drawn around that column.
  const wheel = place.shape === "wheel", cu = wheel ? T / 2 : shaft >= 0 ? shaft : Math.max(0, place.size[0] / 2 - T), cv = shaft >= 0 ? shaft : Math.max(0, place.size[1] / 2 - T);
  // The ring in tiles: \`a\` along u, \`b\` along v, its tile (i, j) counted from the corner −u, −v.
  const a = Math.max(1, Math.round(2 * (cu + T) / T)), b = Math.max(1, Math.round(2 * (cv + T) / T));
  // In the outer ring of a footprint, a footprint that is not a whole number of tiles keeps its last row in the ring.
  const last = (index: number, count: number) => shaft < 0 ? Math.min(count - 1, index) : index;
  const i = last(Math.floor((u - (wheel ? T / 2 : 0) + cu + T) / T), a), j = last(Math.floor((v + cv + T) / T), b);
  if (i < 0 || j < 0 || i >= a || j >= b || (i > 0 && j > 0 && i < a - 1 && j < b - 1)) return null;
  const n = a === 1 || b === 1 ? a * b : 2 * (a - 1) + 2 * (b - 1);
  const along = (x: number, z: number) => b === 1 ? x : a === 1 ? z : z === 0 ? x : x === a - 1 ? a - 1 + z : z === b - 1 ? a - 1 + b - 1 + (a - 1 - x) : 2 * (a - 1) + (b - 1) + (b - 1 - z);
  const side = mod(Math.round(place.stair / 90), 4);
  const start = side === 0 ? along(a - 1, b >> 1) : side === 1 ? along(a >> 1, b - 1) : side === 2 ? along(0, (b - 1) >> 1) : along((a - 1) >> 1, 0);
  const foot = place.shape === "stack" ? Math.min(h, 12) : 0, top = Math.round((h - (mod(along(i, j) - start, n) + 1) * rise) * 2) / 2;
  return top > foot ? top : null;
}

/** Tile of one place at local metres (u along its angle, v across, from its centre), or null outside its footprint. */
`],
[`  const edge = iu <= 0 || iv <= 0 || iu >= nu - 1 || iv >= nv - 1, r = hash(iu, iv, seed);
`, `  const edge = iu <= 0 || iv <= 0 || iu >= nu - 1 || iv >= nv - 1, r = hash(iu, iv, seed);
  // A flight of landings (ISLES-LOT-AL) wins over the shape: it is how one climbs it.
  const landing = place.stair === undefined ? null : islesBibleStairTopV1(place, u, v, rules, T);
  if (landing !== null) return flat((rules.stair ?? ISLES_BIBLE_STAIR_DEFAULT_V1).kind, landing);
`],
]);

edit('scripts/audit-isles-perchoirs-v1.mjs', [
[` * Le script ne fait que lire ; il rend des observations, jamais un verdict de fusion.
`, ` * Lot AL (docs/campagne/ISLES_LOT_AL_ACCES_PERCHOIRS_20261220.md) : chaque perchoir tenable qui ne s’atteint pas à pied porte son
 * « obstacle », le ressaut le plus bas qu’il faut franchir sur le meilleur chemin (hauteur, genre de tuile, gravissable ou non) et la
 * « cause » qui en découle ; chaque traversée non reliée porte son « blocage » : jusqu’où l’on va le long de sa ligne, et ce qui ferme.
 *
 * Le script ne fait que lire ; il rend des observations, jamais un verdict de fusion.
`],
[`  const OPEN = new Set([`, `  /** Portée de l’escalade sur une tuile de ce genre : la prise ordinaire, ou la prise naturelle de la verticalité. */
  const climbReach = kind => M.climbable.includes(kind) ? Math.max(M.climbMaxHeight, ...Object.values(data.verticalite.prises ?? {}).filter(prise => prise.kinds.includes(kind)).map(prise => prise.maxMetres)) : 0;
  /**
   * Le ressaut qui ferme (lot AL) : parmi tous les chemins des départs à une tuile \`isTarget\`, celui dont le plus haut ressaut
   * infranchissable est le plus bas ; rend ce ressaut \`{ressaut, genre, grimpable, portee}\`, ou null si un chemin passe sans lui.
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
  const causeOf = wall => !wall ? null : wall.grimpable ? \`face de \${wall.ressaut} m (\${wall.genre}) sans palier : plus que la prise de \${wall.portee} m\`
    : \`genre « \${wall.genre} » non gravissable : ressaut de \${wall.ressaut} m, plus qu’un saut (\${round(jump)} m)\`;
  const OPEN = new Set([`],
[`    out.perchoirs.push({...base, procedural: false, tenable: holds > 0, tuiles: holds, mesure: round(top), par: topKind, atteint: round(bestReach), acces: holds > 0 ? ISLES_PERCH_AUDIT_MEANS_V1[access] : null});
`, `    // Lot AL : ce qui ferme le chemin d’un perchoir tenable que l’on n’atteint pas.
    const wall = holds > 0 && access === 4 ? bottleneck(win, (tx, tz) => { const x = (tx + 0.5) * T, z = (tz + 0.5) * T, tile = tileAt(tx, tz);
      return !wet(tile) && F.islesLevelDesignPlayDistanceV1(point, x, z) <= 0 && F.islesLevelDesignPlayHeightV1(play, {x, y: tile.height, z, heightAt}) >= base.besoin; }) : null;
    out.perchoirs.push({...base, procedural: false, tenable: holds > 0, tuiles: holds, mesure: round(top), par: topKind, atteint: round(bestReach), acces: holds > 0 ? ISLES_PERCH_AUDIT_MEANS_V1[access] : null,
      obstacle: wall, cause: causeOf(wall)});
`],
[`    out.traversees.push({...base, zones: line.length, relie: ISLES_PERCH_AUDIT_MEANS_V1[worst], longueur: Math.round(length)});
`, `    // Lot AL : une traversée non reliée dit jusqu’où l’on va le long de sa ligne depuis la première ancre, et ce qui ferme autour.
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
`],
[`/ \${item.par ?? '-'} / \${item.acces ?? '-'}\${item.precis ? '' : ' (à l’ancre)'}\${item.enJeu ? '' : ' (îlot, hors des points en jeu)'}\`);`,
 `/ \${item.par ?? '-'} / \${item.acces ?? '-'}\${item.precis ? '' : ' (à l’ancre)'}\${item.enJeu ? '' : ' (îlot, hors des points en jeu)'}\${item.cause ? ' — ' + item.cause : ''}\`);`],
[`\${item.relie ?? 'une seule zone'}\${item.longueur ? ' · ' + item.longueur + ' m' : ''}\`);`,
 `\${item.relie ?? 'une seule zone'}\${item.longueur ? ' · ' + item.longueur + ' m' : ''}\${item.blocage ? ' — fermé à ' + item.blocage.aMetres + ' m de la première ancre : ' + JSON.stringify(item.blocage.autour) : ''}\`);`],
]);
console.log('code appliqué à', root);
