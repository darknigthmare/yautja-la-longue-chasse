/**
 * The Isles · lot AM, the plan of the island in the map (app/game/data/islesLevelDesignPlayMapV1.json).
 *
 * The map (key M) shows the whole archipelago: the marks of the level-design grid of one island (islesLevelDesignPlayV1)
 * fall within fifty pixels there and cannot be read (lots AI and AK). This module selects the marks the hunter knows on
 * the island he stands on and lays them out on a square plan of that island: one glyph per kind (perch, alarm,
 * traversal, extraction), a short legend, the nearest marks named.
 *
 * What the hunter knows is the rule the grid already plays, not a new one: perches laid on a place and extraction
 * points are written for the island (islesLevelDesignPlayMarksV1); alarms and traversals are readings of the Bio-mask
 * (islesLevelDesignPlayLineV1 shows them only when it is worn), so they enter the plan once the worn mask has read them.
 *
 * Pure and deterministic: no clock, no random, no DOM. The host (islesLevelDesignPlayHostV1) keeps the readings; the
 * component IslesLevelDesignPlayMapV1.tsx draws the plan.
 */
import type {IslesLevelDesignPlayHereV1, IslesLevelDesignPlayPointV1} from "./islesLevelDesignPlayV1";

/** The four kinds of marks of the grid. */
export type IslesLevelDesignPlayMapKindV1 = IslesLevelDesignPlayPointV1["rubrique"];

/** The data file. */
export interface IslesLevelDesignPlayMapRulesV1 {
  version: number;
  /** Title of the plan, line shown when no mark is known, label of the hunter, words for a hunter outside the frame. */
  titre: string; aucune: string; vous: string; horsCadre: string;
  /** Frame: margin around the anchors and marks, least side (metres); least gap between two glyphs (share of the side);
   * distance the hunter must move before the host lays the plan out again. */
  cadre: {margeMetres: number; /** Margin as a share of the extent, when larger than `margeMetres`. */ margePart?: number; /** Least distance of a glyph to the edge (share of the side). */ bordMin?: number; minMetres: number; ecartMin: number; pasChasseurMetres: number;
    /** ISLES-LOT-AQ: a mark further from every anchor of the land than `metres`, or than the share `partEtendue` of the extent of
     * its anchors when that is more, does not stretch the frame: it is hung on the edge, said out of the frame with its distance.
     * Absent: every known mark is inside the frame, as before the lot. */
    horsTerre?: {metres: number; partEtendue: number};
    /** ISLES-LOT-AS: the plan of a small land shows the whole land with its coast (see `IslesLevelDesignPlayMapLandRulesV1`). Absent: the
     * frame of lot AQ, and the ground copied from the map of the archipelago. */
    terre?: IslesLevelDesignPlayMapLandRulesV1};
  /** Kinds written for the island (always known), those of them kept only when laid on a place, kinds the worn Bio-mask
   * must have read, and whether a reading is remembered. */
  connaissance: {ecrites: string[]; precisSeulement: string[]; masque: string[]; memoire: boolean};
  /** Per kind: order in the legend, labels, tone (a CSS hook) and glyph (an SVG path on a 16 × 16 box). */
  rubriques: Record<string, {ordre: number; label: string; pluriel: string; ton: string; glyphe: string}>;
  /** Words for an alarm that is silenced by a sabotage, or that works only at night while it is day. */
  etats: {muette: string; nuitSeulement: string};
  /** Nearest marks named in the legend: how many, and the eight bearings from north, clockwise. */
  proches: {max: number; caps: string[]};
}

/**
 * ISLES-LOT-AS, `cadre.terre` of islesLevelDesignPlayMapV1.json: how the plan of a small land (an islet) frames the whole land and draws
 * its coast. `etendueMaxMetres`: a land whose anchors spread wider, or whose land reaches the edge of a square of that side around its
 * anchors, keeps the frame of lot AQ (the fifteen islands). `pasMetres`: step of the search of the land in the generated world.
 * `cellules`: land and sea cells per side of the drawn plan. `couleurs`: land, sea and coast of the drawing (CSS colours).
 */
export interface IslesLevelDesignPlayMapLandRulesV1 { etendueMaxMetres: number; pasMetres: number; cellules: number; couleurs: {terre: string; mer: string; cote: string} }

/** ISLES-LOT-AS: the extent of a land in metres of the world (west, north, east, south edges), read in the generated world. */
export interface IslesLevelDesignPlayMapLandV1 { minX: number; minZ: number; maxX: number; maxZ: number }

/** ISLES-LOT-AS: the land and sea of the plan: `cellules` × `cellules` cells, row by row from the north-west, `1` land, `0` sea; and the
 * colours to draw them with. */
export interface IslesLevelDesignPlayMapGroundV1 { cellules: number; masque: string; couleurs: IslesLevelDesignPlayMapLandRulesV1["couleurs"] }

/** One mark on the plan. `u`, `v`: 0 to 1 from the left and the top of the frame. */
export interface IslesLevelDesignPlayMapMarkV1 {
  id: string; rubrique: IslesLevelDesignPlayMapKindV1; label: string; ton: string; glyphe: string;
  u: number; v: number;
  /** A traversal written along several anchors: its line on the plan. */
  ligne?: {u: number; v: number}[];
  /** False for an alarm that does not ring now (`etat` says why). */
  actif: boolean; etat?: string;
  /** Metres from the hunter, and its number in the legend when it is one of the nearest. */
  metres: number; numero?: number;
  /** ISLES-LOT-AQ: true when the mark stands outside the frame (`cadre.horsTerre`): its glyph is hung on the edge of the frame,
   * on its side, and `distance` is what to write beside it (metres from the hunter, as in the legend). */
  hors?: boolean; distance?: string;
}

/** The plan of one island, ready to draw. */
export interface IslesLevelDesignPlayMapPlanV1 {
  island: string; titre: string;
  /** The frame in metres of the world: left, top, side. */
  cadre: {x: number; z: number; cote: number};
  marques: IslesLevelDesignPlayMapMarkV1[];
  /** Anchors of the zones of the island (orientation). */
  ancres: {u: number; v: number}[];
  /** The hunter, clamped to the frame; `dedans` false when he stands outside it. */
  chasseur: {u: number; v: number; dedans: boolean; label: string};
  /** One line per kind that has marks, in the order of the data. */
  legende: {rubrique: IslesLevelDesignPlayMapKindV1; label: string; ton: string; glyphe: string; nombre: number}[];
  /** The nearest marks, numbered as on the plan. */
  proches: {numero: number; id: string; ton: string; texte: string}[];
  /** Shown instead of the legend when no mark is known. */
  vide: string | null;
  /** ISLES-LOT-AS: the whole land is framed (`cadre.terre`); the host then adds its land and sea (`sol`). */
  terre?: boolean;
  sol?: IslesLevelDesignPlayMapGroundV1;
}

/**
 * ISLES-LOT-AS: the extent of the land the anchors stand on, read in the generated world. `estTerre(x, z)` says whether a point (metres)
 * is land of this land. From the cells of the anchors, the land is followed cell by cell (`cadre.terre.pasMetres`) inside a square of side
 * `etendueMaxMetres` around the anchors. Null without `cadre.terre`, without an anchor on land, when the anchors spread wider than that
 * square, or when the land reaches its edge: a large land keeps the frame of lot AQ.
 */
export function islesLevelDesignPlayMapLandV1(rules: IslesLevelDesignPlayMapRulesV1, ancres: readonly {x: number; z: number}[],
  estTerre: (x: number, z: number) => boolean): IslesLevelDesignPlayMapLandV1 | null {
  const L = rules.cadre.terre;
  if (!L || !ancres.length || !(L.pasMetres > 0) || !(L.etendueMaxMetres > L.pasMetres)) return null;
  const xs = ancres.map(a => a.x), zs = ancres.map(a => a.z);
  if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) > L.etendueMaxMetres) return null;
  const n = Math.ceil(L.etendueMaxMetres / L.pasMetres), step = L.pasMetres;
  const ox = (Math.min(...xs) + Math.max(...xs)) / 2 - n * step / 2, oz = (Math.min(...zs) + Math.max(...zs)) / 2 - n * step / 2;
  const seen = new Uint8Array(n * n), queue: number[] = [];
  const visit = (i: number, j: number) => { const k = j * n + i; if (seen[k]) return; seen[k] = estTerre(ox + (i + 0.5) * step, oz + (j + 0.5) * step) ? 1 : 2; if (seen[k] === 1) queue.push(k); };
  for (const a of ancres) { const i = Math.floor((a.x - ox) / step), j = Math.floor((a.z - oz) / step); if (i >= 0 && j >= 0 && i < n && j < n) visit(i, j); }
  if (!queue.length) return null;
  let i0 = n, j0 = n, i1 = -1, j1 = -1;
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], i = k % n, j = (k - i) / n;
    if (i === 0 || j === 0 || i === n - 1 || j === n - 1) return null;
    i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
    visit(i + 1, j); visit(i - 1, j); visit(i, j + 1); visit(i, j - 1);
  }
  return {minX: ox + i0 * step, minZ: oz + j0 * step, maxX: ox + (i1 + 1) * step, maxZ: oz + (j1 + 1) * step};
}

/** ISLES-LOT-AS: the land and sea under the frame of a plan, sampled at the centre of `cadre.terre.cellules` cells per side; `estTerre`
 * says whether a point (metres) is land (any land: a neighbour shore is drawn too). Null without `cadre.terre`. */
export function islesLevelDesignPlayMapGroundV1(rules: IslesLevelDesignPlayMapRulesV1, cadre: {x: number; z: number; cote: number},
  estTerre: (x: number, z: number) => boolean): IslesLevelDesignPlayMapGroundV1 | null {
  const L = rules.cadre.terre, n = Math.max(1, Math.round(L?.cellules ?? 0));
  if (!L || !(L.cellules >= 1)) return null;
  let masque = "";
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) masque += estTerre(cadre.x + (i + 0.5) * cadre.cote / n, cadre.z + (j + 0.5) * cadre.cote / n) ? "1" : "0";
  return {cellules: n, masque, couleurs: L.couleurs};
}

/**
 * The readings of the Bio-mask after this step: the alarm it announces and the traversal the hunter is on, when it is
 * worn. With `memoire`, they are added to what was read before; without, they replace it. Returns `lues` itself when
 * nothing changes.
 */
export function islesLevelDesignPlayMapReadV1(rules: IslesLevelDesignPlayMapRulesV1, here: IslesLevelDesignPlayHereV1, maskWorn: boolean,
  lues: ReadonlySet<string>): ReadonlySet<string> {
  const now = maskWorn ? [rules.connaissance.masque.includes("alarmes") ? here.alarme?.id : undefined, rules.connaissance.masque.includes("traversees") ? here.traversee?.id : undefined]
    .filter((id): id is string => id !== undefined) : [];
  if (rules.connaissance.memoire) return now.every(id => lues.has(id)) ? lues : new Set([...lues, ...now]);
  return now.length === lues.size && now.every(id => lues.has(id)) ? lues : new Set(now);
}

/**
 * The marks of the island the hunter knows: those the grid plays (`joue`), never a structure the world lays where its
 * stamps are (`procedural`: it has no fixed point); a written kind always (only when laid on a place for the kinds of
 * `precisSeulement`), a kind of the mask once read (`lues`).
 */
export function islesLevelDesignPlayMapKnownV1(rules: IslesLevelDesignPlayMapRulesV1, points: readonly IslesLevelDesignPlayPointV1[], island: string | null,
  lues: ReadonlySet<string>): IslesLevelDesignPlayPointV1[] {
  const K = rules.connaissance;
  return points.filter(point => point.island === island && point.joue && !point.procedural && !!rules.rubriques[point.rubrique]
    && (K.ecrites.includes(point.rubrique) ? !K.precisSeulement.includes(point.rubrique) || point.precis : K.masque.includes(point.rubrique) && lues.has(point.id)));
}

const metres = (value: number) => value >= 1000 ? (Math.round(value / 100) / 10).toString().replace(".", ",") + " km" : Math.round(value) + " m";

/** The bearing of (dx, dz) among `caps` (north first, clockwise); the top of the map is z decreasing. */
export function islesLevelDesignPlayMapBearingV1(caps: readonly string[], dx: number, dz: number): string {
  if (!caps.length || (dx === 0 && dz === 0)) return "";
  const turn = Math.atan2(dx, -dz) / (2 * Math.PI);
  return caps[((Math.round(turn * caps.length) % caps.length) + caps.length) % caps.length];
}

/**
 * Lays the known marks (islesLevelDesignPlayMapKnownV1) of one island on its plan. `ancres`: the anchors of its zones;
 * `sabotages` and `nuit`: what silences an alarm now. Two glyphs nearer than `cadre.ecartMin` are spread on a circle
 * of that radius, in a fixed order. A mark far from every anchor (`cadre.horsTerre`, ISLES-LOT-AQ) is left out of the frame and
 * hung on its edge. Null when the island is unknown.
 */
export function islesLevelDesignPlayMapV1(rules: IslesLevelDesignPlayMapRulesV1, known: readonly IslesLevelDesignPlayPointV1[],
  context: {island: string | null; ancres: readonly {x: number; z: number}[]; chasseur: {x: number; z: number}; sabotages: readonly string[]; nuit: boolean;
    /** ISLES-LOT-AS: the extent of the land (islesLevelDesignPlayMapLandV1), when it is small: the frame holds it whole. */
    terre?: IslesLevelDesignPlayMapLandV1 | null}): IslesLevelDesignPlayMapPlanV1 | null {
  if (context.island === null) return null;
  const C = rules.cadre, xs: number[] = [], zs: number[] = [], land = C.terre && context.terre ? context.terre : null;
  for (const anchor of context.ancres) { xs.push(anchor.x); zs.push(anchor.z); }
  // ISLES-LOT-AQ: the marks that do not stretch the frame, further from every anchor than the threshold of the data.
  const H = C.horsTerre, spread = xs.length ? Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) : 0;
  const reach = H && context.ancres.length ? Math.max(H.metres, H.partEtendue * spread) : Infinity;
  // ISLES-LOT-AS: with the land known, the frame holds it whole, and a mark is out when it lies further than `horsTerre.metres` off its shore box.
  const offLand = (point: IslesLevelDesignPlayPointV1) => Math.hypot(Math.max(0, land!.minX - point.x, point.x - land!.maxX), Math.max(0, land!.minZ - point.z, point.z - land!.maxZ));
  const away = (point: IslesLevelDesignPlayPointV1) => land ? !!H && offLand(point) > H.metres
    : reach < Infinity && Math.min(...context.ancres.map(anchor => Math.hypot(anchor.x - point.x, anchor.z - point.z))) > reach;
  if (land) { xs.push(land.minX, land.maxX); zs.push(land.minZ, land.maxZ); }
  for (const point of known) { if (away(point)) continue; xs.push(point.x); zs.push(point.z); for (const p of point.ligne ?? []) { xs.push(p.x); zs.push(p.z); } }
  if (!xs.length) { xs.push(context.chasseur.x); zs.push(context.chasseur.z); }
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const extent = Math.max(maxX - minX, maxZ - minZ), cote = Math.max(C.minMetres, extent + 2 * Math.max(C.margeMetres, extent * (C.margePart ?? 0)));
  const x0 = (minX + maxX) / 2 - cote / 2, z0 = (minZ + maxZ) / 2 - cote / 2;
  const clamp = (value: number) => Math.min(1, Math.max(0, value)), u = (x: number) => (x - x0) / cote, v = (z: number) => (z - z0) / cote;

  const bord = C.bordMin ?? 0, inset = (value: number) => Math.min(1 - bord, Math.max(bord, value));
  const order = (point: IslesLevelDesignPlayPointV1) => rules.rubriques[point.rubrique].ordre;
  const sorted = known.map((point, index) => ({point, index})).sort((a, b) => order(a.point) - order(b.point) || a.index - b.index).map(item => item.point);
  const placed: {u: number; v: number}[] = [];
  const free = (pu: number, pv: number) => placed.every(other => Math.hypot(other.u - pu, other.v - pv) >= C.ecartMin - 1e-9);
  const marques: IslesLevelDesignPlayMapMarkV1[] = sorted.map(point => {
    const kind = rules.rubriques[point.rubrique];
    const ru = u(point.x), rv = v(point.z), hors = ru < 0 || ru > 1 || rv < 0 || rv > 1;
    let pu = inset(ru), pv = inset(rv);
    // Spread: rings of `ecartMin`, eight directions each, the first free place wins; past three rings the glyph stays put.
    if (!free(pu, pv)) search: for (let ring = 1; ring <= 3; ring++) for (let k = 0; k < 8; k++) {
      const angle = k * Math.PI / 4, tu = inset(pu + Math.cos(angle) * C.ecartMin * ring), tv = inset(pv + Math.sin(angle) * C.ecartMin * ring);
      if (free(tu, tv)) { pu = tu; pv = tv; break search; }
    }
    placed.push({u: pu, v: pv});
    const muette = point.rubrique === "alarmes" && !!point.sabotage && context.sabotages.includes(point.sabotage);
    const jour = point.rubrique === "alarmes" && !!point.nuitSeulement && !context.nuit;
    return {id: point.id, rubrique: point.rubrique, label: point.label, ton: kind.ton, glyphe: kind.glyphe, u: pu, v: pv,
      ...(point.forme === "ligne" && point.ligne && point.ligne.length >= 2 ? {ligne: point.ligne.map(p => ({u: clamp(u(p.x)), v: clamp(v(p.z))}))} : {}),
      actif: !muette && !jour, ...(muette ? {etat: rules.etats.muette} : jour ? {etat: rules.etats.nuitSeulement} : {}),
      metres: Math.hypot(point.x - context.chasseur.x, point.z - context.chasseur.z),
      ...(hors ? {hors: true, distance: metres(Math.hypot(point.x - context.chasseur.x, point.z - context.chasseur.z))} : {})};
  });

  const byId = new Map(sorted.map(point => [point.id, point]));
  const nearest = marques.map((mark, index) => ({mark, index})).sort((a, b) => a.mark.metres - b.mark.metres || a.index - b.index).slice(0, Math.max(0, rules.proches.max));
  const proches = nearest.map(({mark}, index) => {
    mark.numero = index + 1;
    const point = byId.get(mark.id)!, cap = islesLevelDesignPlayMapBearingV1(rules.proches.caps, point.x - context.chasseur.x, point.z - context.chasseur.z);
    return {numero: index + 1, id: mark.id, ton: mark.ton, texte: rules.rubriques[mark.rubrique].label + " · " + mark.label + " · " + metres(mark.metres) + (cap ? " " + cap : "") + (mark.etat ? " · " + mark.etat : "")};
  });
  const legende = Object.entries(rules.rubriques).sort((a, b) => a[1].ordre - b[1].ordre)
    .map(([rubrique, kind]) => ({rubrique: rubrique as IslesLevelDesignPlayMapKindV1, label: kind.pluriel, ton: kind.ton, glyphe: kind.glyphe, nombre: marques.filter(mark => mark.rubrique === rubrique).length}))
    .filter(line => line.nombre > 0);
  const hu = u(context.chasseur.x), hv = v(context.chasseur.z), dedans = hu >= 0 && hu <= 1 && hv >= 0 && hv <= 1;
  return {island: context.island, titre: rules.titre, cadre: {x: x0, z: z0, cote}, marques, ancres: context.ancres.map(anchor => ({u: clamp(u(anchor.x)), v: clamp(v(anchor.z))})),
    chasseur: {u: clamp(hu), v: clamp(hv), dedans, label: dedans ? rules.vous : rules.vous + " (" + rules.horsCadre + ")"}, legende, proches, vide: marques.length ? null : rules.aucune,
    ...(land ? {terre: true} : {})};
}
