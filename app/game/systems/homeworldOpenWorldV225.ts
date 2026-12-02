/**
 * V225 · Traversée du monde natal en monde ouvert (véhicules, montures, chiens et recrues).
 *
 * Source : docs/campagne/BIBLE_DE_CAMPAGNE.md
 * - « Carte du monde natal et cités de départ » : la capitale au centre relie tout ; ses portes mènent à
 *   chaque région ; régions placées par climat (froid au nord, eau à l'ouest, chaleur au sud, montagnes et
 *   Réserve à l'est) ; « un anneau de sentiers de frontière relie les régions voisines entre elles, sans
 *   repasser par la capitale (proposé : ouverts par mission) » ; schéma des dix régions (PLAN01).
 * - « Montures » : traverser le monde natal et les sentiers de frontière.
 * - « Chiens de chasse : commandes » : Revenir (0), Pister (25), Rabattre (50), Attaquer (75) ; une mise à
 *   mort faite par le chien compte comme faite par le joueur (proposé).
 * Remplace, pour la conduite libre, l'aire fermée des convois : on sort de la capitale et on roule dans les
 * vraies régions. Échelle, terrains, obstacles, dangers, hardes et convois : « proposé ». Simulation
 * déterministe à pas fixe (même physique que la cour des convois, mêmes statistiques du catalogue).
 */
import { mobilityDefinition, mobilityStats, emptyMobilityLevels, type MobilityLevels } from "./mobility/catalogue";
import type { MobilityInput } from "./mobility/course";
import { HOMEWORLD_REGION_IDS_V68, REGION_FAUNA_ART_V68, type HomeworldRegionIdV68 } from "./homeworldRegionsV68";
import { isOrderUnlockedV147, type HoundOrderIdV147 } from "./huntingHoundsV147";

export const OPEN_WORLD_V225 = { width: 12000, height: 9000, step: 1 / 60, capital: { x: 6000, y: 3900, radius: 650 }, cell: 300 } as const;
export interface Vec { x: number; y: number }

export interface OpenRegionV225 {
  id: HomeworldRegionIdV68; name: string; gate: Vec;
  /** Terrain : adhérence hors route, densité d'obstacles, glisse (glace), danger. */
  traction: number; density: number; slide: number;
  hazard: { kind: string; label: string; period: number; active: number; wear: number } | null;
  /** Mots du catalogue (champ biomes) qui donnent l'aisance d'un engin ou d'une monture sur ce terrain. */
  affinity: string[]; color: string;
}
const R = (id: HomeworldRegionIdV68, name: string, gate: Vec, traction: number, density: number, slide: number,
  hazard: OpenRegionV225["hazard"], affinity: string[], color: string): OpenRegionV225 => ({ id, name, gate, traction, density, slide, hazard, affinity, color });
/** Disposition par climat d'après le schéma de la bible (positions proposées). */
export const OPEN_REGIONS_V225: readonly OpenRegionV225[] = Object.freeze([
  R("cold-crown", "Couronne Froide", { x: 3000, y: 900 }, .8, .18, .55, { kind: "blizzard", label: "Blizzard : visibilité réduite, givre", period: 1500, active: 360, wear: .004 }, ["glacier", "toundra", "océan gelé", "grotte de glace"], "#9fb4c4"),
  R("storm-chain", "Chaîne des Orages", { x: 9000, y: 900 }, .7, .3, 0, { kind: "foudre", label: "Foudre sur les crêtes", period: 900, active: 120, wear: .03 }, ["montagne", "plaine orageuse", "montagne sacrée", "plateau"], "#5d6472"),
  R("leviathan-coast", "Côte des Léviathans", { x: 900, y: 3900 }, .85, .12, 0, null, ["côte", "fleuve", "mangrove", "océan gelé"], "#4f7d86"),
  R("forbidden-reserve", "Réserve Interdite", { x: 11100, y: 3900 }, .8, .22, 0, null, ["plaine", "forêt", "tous biomes"], "#5c6b45"),
  R("luminous-marshes", "Marais Luminescents", { x: 1200, y: 6600 }, .45, .15, 0, { kind: "tourbière", label: "Tourbière : l’engin s’enlise", period: 700, active: 240, wear: .002 }, ["marais", "marais peu profond", "mangrove", "delta toxique"], "#3f6b55"),
  R("pillar-jungle", "Jungle des Piliers", { x: 4300, y: 6800 }, .65, .42, 0, null, ["jungle", "jungle ouverte", "forêt tropicale", "canopée"], "#2f5a33"),
  R("glass-desert", "Désert de Verre", { x: 8700, y: 6800 }, .6, .1, 0, { kind: "verre", label: "Tempête de verre : la coque s’use", period: 1200, active: 300, wear: .02 }, ["désert", "désert rocheux", "désert magnétique", "sol meuble", "salines"], "#c9b37a"),
  R("thermal-caves", "Grottes Thermiques", { x: 3200, y: 8300 }, .75, .28, 0, { kind: "vapeur", label: "Geysers de vapeur", period: 600, active: 150, wear: .015 }, ["caverne", "forge naturelle", "souterrain", "mine"], "#7a4a3a"),
  R("ash-marches", "Marches de Cendre", { x: 8800, y: 8300 }, .7, .24, 0, { kind: "coulée", label: "Coulées de lave", period: 800, active: 200, wear: .05 }, ["volcan", "plaine volcanique", "mer de cendres"], "#4a3430"),
  R("first-city-ruins", "Ruines de la Première Cité", { x: 6000, y: 5600 }, .8, .35, 0, null, ["ruines", "ruines monumentales", "ruines envahies", "ruine verticale"], "#6f6a5f"),
]);
export const openRegionV225 = (id: HomeworldRegionIdV68) => OPEN_REGIONS_V225.find(r => r.id === id)!;

/** Anneau des sentiers de frontière (voisins du schéma), plus les liaisons de la Jungle des Piliers. */
export const FRONTIER_TRAILS_V225: readonly [HomeworldRegionIdV68, HomeworldRegionIdV68][] = Object.freeze([
  ["cold-crown", "storm-chain"], ["storm-chain", "forbidden-reserve"], ["forbidden-reserve", "glass-desert"], ["glass-desert", "ash-marches"],
  ["ash-marches", "thermal-caves"], ["thermal-caves", "luminous-marshes"], ["luminous-marshes", "leviathan-coast"], ["leviathan-coast", "cold-crown"],
  ["pillar-jungle", "luminous-marshes"], ["pillar-jungle", "thermal-caves"],
] as [HomeworldRegionIdV68, HomeworldRegionIdV68][]);

/** Lieux de la capitale reliés aux convois (V6 CITY-xx ; positions proposées autour de la capitale). */
export const CAPITAL_PLACES_V225 = Object.freeze({
  forges: { x: 5650, y: 4250, label: "Forges (sortie des convois)" },
  trophies: { x: 6350, y: 3550, label: "Salle des trophées" },
  kennel: { x: 5700, y: 3550, label: "Chenil des Pisteurs (CITY-28)" },
});
/** Convois de la cour reportés dans le monde ouvert : même charge, de vrais départs et de vraies arrivées. */
export const OPEN_CONVOYS_V225 = Object.freeze([
  { id: "forge-delivery", label: "Livraison des Forges aux Grottes Thermiques", from: CAPITAL_PLACES_V225.forges, to: { x: 3350, y: 8050 }, kg: 25 },
  { id: "dunes-crossing", label: "Traversée du Désert de Verre", from: CAPITAL_PLACES_V225.forges, to: { x: 8550, y: 6550 }, kg: 25 },
  { id: "trophy-convoy", label: "Convoi des Ruines à la Salle des trophées", from: { x: 6000, y: 5450 }, to: CAPITAL_PLACES_V225.trophies, kg: 75 },
] as const);
export type OpenConvoyIdV225 = typeof OPEN_CONVOYS_V225[number]["id"];

// ——— Géométrie ———
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
function segDist(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
export const openRoadsV225 = (): [Vec, Vec][] => OPEN_REGIONS_V225.map(r => [OPEN_WORLD_V225.capital, r.gate]);
export const openTrailV225 = ([a, b]: [HomeworldRegionIdV68, HomeworldRegionIdV68]): [Vec, Vec] => [openRegionV225(a).gate, openRegionV225(b).gate];
/** Un sentier est ouvert quand les deux régions ont un rapport d'expédition (proposé : « ouverts par mission »). */
export function frontierTrailOpenV225(trail: [HomeworldRegionIdV68, HomeworldRegionIdV68], expeditions: Readonly<Record<string, unknown>>): boolean {
  return !!expeditions[trail[0]] && !!expeditions[trail[1]];
}
export function onRoadV225(p: Vec, openTrails: readonly [HomeworldRegionIdV68, HomeworldRegionIdV68][]): "route" | "sentier" | null {
  if (openRoadsV225().some(([a, b]) => segDist(p, a, b) < 90)) return "route";
  if (openTrails.some(t => { const [a, b] = openTrailV225(t); return segDist(p, a, b) < 60; })) return "sentier";
  return null;
}
/** Région du point : la porte la plus proche (Voronoï) ; la capitale au centre. */
export function regionAtV225(p: Vec): OpenRegionV225 | null {
  if (dist(p, OPEN_WORLD_V225.capital) < OPEN_WORLD_V225.capital.radius) return null;
  let best = OPEN_REGIONS_V225[0], bd = Infinity;
  for (const r of OPEN_REGIONS_V225) { const d = dist(p, r.gate); if (d < bd) { bd = d; best = r; } }
  return best;
}
const hash = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Obstacles (rochers, piliers, troncs, éboulis) d'une case, déterministes, jamais sur les routes ni aux portes. */
export function obstaclesInCellV225(cx: number, cy: number): (Vec & { r: number })[] {
  const c = OPEN_WORLD_V225.cell, center = { x: cx * c + c / 2, y: cy * c + c / 2 };
  const region = regionAtV225(center);
  if (!region) return [];
  const out: (Vec & { r: number })[] = [];
  for (let k = 0; k < 3; k++) {
    if (hash(cx * 7 + k, cy * 13 - k) > region.density) continue;
    const p = { x: cx * c + 40 + hash(cx + k, cy) * (c - 80), y: cy * c + 40 + hash(cx, cy + k * 3) * (c - 80), r: 26 + hash(cx - k, cy + 5) * 40 };
    if (openRoadsV225().some(([a, b]) => segDist(p, a, b) < 140) || OPEN_REGIONS_V225.some(g => dist(p, g.gate) < 260) ||
      Object.values(CAPITAL_PLACES_V225).some(q => dist(p, q) < 200) || OPEN_CONVOYS_V225.some(v => dist(p, v.to) < 220 || dist(p, v.from) < 220)) continue;
    out.push(p);
  }
  return out;
}
export function openCollisionV225(p: Vec, radius = 20): boolean {
  const W = OPEN_WORLD_V225;
  if (p.x < radius || p.y < radius || p.x > W.width - radius || p.y > W.height - radius) return true;
  const cx = Math.floor(p.x / W.cell), cy = Math.floor(p.y / W.cell);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
    if (obstaclesInCellV225(cx + dx, cy + dy).some(o => dist(p, o) < o.r + radius)) return true;
  return false;
}
export function hazardActiveV225(region: OpenRegionV225 | null, tick: number): boolean {
  return !!region?.hazard && (tick + region.gate.x) % region.hazard.period < region.hazard.active;
}
/** Aisance de l'engin ou de la monture sur ce terrain : 1 si l'un de ses biomes y correspond. */
export function affinityV225(modelId: string, region: OpenRegionV225 | null): number {
  const d = mobilityDefinition(modelId);
  if (!d || !region) return 1;
  if (d.biomes.some(b => b.startsWith("tous biomes"))) return 1;
  return d.biomes.some(b => region.affinity.includes(b)) ? 1 : 0;
}

// ——— Hardes du monde natal (faune des régions, V68) ———
export interface HerdV225 { id: string; region: HomeworldRegionIdV68; name: string; anchor: Vec; count: number }
export const OPEN_HERDS_V225: readonly HerdV225[] = Object.freeze(OPEN_REGIONS_V225.flatMap((r, i) => {
  const fauna = REGION_FAUNA_ART_V68[r.id];
  if (!fauna) return [];
  const toward = (f: number) => ({ x: r.gate.x + (OPEN_WORLD_V225.capital.x - r.gate.x) * f, y: r.gate.y + (OPEN_WORLD_V225.capital.y - r.gate.y) * f });
  const off = (p: Vec, k: number) => ({ x: p.x + (k ? 520 : -520), y: p.y + (k ? -380 : 380) });
  return [0, 1].map(k => ({ id: r.id + "-herd-" + k, region: r.id, name: fauna.name, anchor: off(toward(.3 + .12 * k), (k + i) % 2), count: 3 + ((i + k) % 3) }));
}));
export function herdPositionV225(h: HerdV225, tick: number, driven: Vec | null): Vec {
  if (driven) return driven;
  const a = tick / 600 + h.anchor.x / 997;
  return { x: h.anchor.x + Math.cos(a) * 260, y: h.anchor.y + Math.sin(a * 1.3) * 180 };
}

// ——— État de la traversée ———
export interface OpenCompanionV225 { kind: "hound" | "recruit"; id: string; name: string; bond: number; aptitude?: Parameters<typeof isOrderUnlockedV147>[2] }
export interface OpenWorldStateV225 {
  modelId: string; isMount: boolean;
  x: number; y: number; heading: number; speed: number; tick: number;
  energy: number; heat: number; condition: number; distance: number; impacts: number; hitCooldown: number; overheated: boolean;
  convoy: { id: OpenConvoyIdV225; loaded: boolean; delivered: boolean } | null;
  visited: HomeworldRegionIdV68[];
  /** Sentiers de frontière ouverts au départ (rapports d'expédition des deux régions). */
  openTrails: [HomeworldRegionIdV68, HomeworldRegionIdV68][];
  companions: (OpenCompanionV225 & Vec)[];
  hound: { order: HoundOrderIdV147; marked: string | null; driven: Record<string, Vec>; down: string[] } | null;
  log: string;
}
export type OpenEventV225 =
  | { type: "gate"; regionId: HomeworldRegionIdV68 } | { type: "capital" } | { type: "convoy-loaded" | "convoy-delivered"; convoy: OpenConvoyIdV225 }
  | { type: "region"; regionId: HomeworldRegionIdV68 } | { type: "hazard"; label: string } | { type: "spotted"; herd: string; by: string }
  | { type: "hound"; text: string };

export function createOpenWorldV225(modelId: string, opts: { isMount?: boolean; energy?: number; condition?: number; companions?: OpenCompanionV225[]; convoy?: OpenConvoyIdV225; expeditions?: Readonly<Record<string, unknown>> } = {}): OpenWorldStateV225 {
  const start = CAPITAL_PLACES_V225.forges;
  const companions = (opts.companions ?? []).slice(0, 3).map((c, i) => ({ ...c, x: start.x - 60 - 50 * i, y: start.y + 40 }));
  return { modelId, isMount: !!opts.isMount, x: start.x, y: start.y + 120, heading: Math.PI / 2, speed: 0, tick: 0,
    energy: opts.energy ?? 100, heat: 0, condition: opts.condition ?? 100, distance: 0, impacts: 0, hitCooldown: 0, overheated: false,
    convoy: opts.convoy ? { id: opts.convoy, loaded: false, delivered: false } : null, visited: [], companions,
    openTrails: FRONTIER_TRAILS_V225.filter(t => frontierTrailOpenV225(t, opts.expeditions ?? {})).map(t => [...t] as [HomeworldRegionIdV68, HomeworldRegionIdV68]),
    hound: companions.some(c => c.kind === "hound") ? { order: "recall", marked: null, driven: {}, down: [] } : null,
    log: "Sortie par la porte des Forges. Les routes mènent aux dix régions." };
}
const towards = (n: number, t: number, d: number) => n < t ? Math.min(n + d, t) : Math.max(n - d, t);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** Ordre au chien actif ; refusé si le lien ne l'a pas débloqué. */
export function orderHoundV225(s: OpenWorldStateV225, order: HoundOrderIdV147): OpenWorldStateV225 {
  const hound = s.companions.find(c => c.kind === "hound");
  if (!hound || !s.hound) return { ...s, log: "Aucun chien ne t’accompagne." };
  if (!isOrderUnlockedV147(order, hound.bond, hound.aptitude)) return { ...s, log: hound.name + " ne connaît pas encore cet ordre (lien " + hound.bond + ")." };
  let marked = s.hound.marked;
  if (order === "track") {
    const near = OPEN_HERDS_V225.filter(h => !s.hound!.down.includes(h.id)).map(h => ({ h, d: dist(herdPositionV225(h, s.tick, s.hound!.driven[h.id] ?? null), s) }))
      .filter(x => x.d < 2600).sort((a, b) => a.d - b.d)[0];
    if (!near) return { ...s, hound: { ...s.hound, order }, log: hound.name + " flaire, mais aucune trace fraîche à portée." };
    marked = near.h.id;
  }
  if ((order === "drive" || order === "attack") && !marked) return { ...s, log: "Fais d’abord pister une harde." };
  return { ...s, hound: { ...s.hound, order, marked }, log: hound.name + " : " + ({ recall: "revient au pied", track: "piste et marque la harde", drive: "rabat la harde vers toi", attack: "attaque la bête marquée", signature: "ordre signature" } as const)[order] + "." };
}

export function stepOpenWorldV225(prev: OpenWorldStateV225, input: MobilityInput, levels: MobilityLevels = emptyMobilityLevels()):
  { state: OpenWorldStateV225; events: OpenEventV225[] } {
  const s: OpenWorldStateV225 = { ...prev, companions: prev.companions.map(c => ({ ...c })), visited: [...prev.visited], openTrails: prev.openTrails,
    hound: prev.hound ? { ...prev.hound, driven: { ...prev.hound.driven }, down: [...prev.hound.down] } : null };
  const events: OpenEventV225[] = [], dt = OPEN_WORLD_V225.step;
  const convoy = s.convoy ? OPEN_CONVOYS_V225.find(c => c.id === s.convoy!.id)! : null;
  const cargo = s.convoy?.loaded && !s.convoy.delivered ? convoy!.kg : 0;
  const stats = mobilityStats(s.modelId, levels, s.condition, cargo);
  const region = regionAtV225(s), road = onRoadV225(s, s.openTrails);
  const affinity = affinityV225(s.modelId, region);
  const traction = road ? 1 : region ? Math.min(1, region.traction + .3 * affinity) : 1;
  const powered = s.energy > 0 && s.condition > 0;
  s.overheated = s.heat >= 98 || (s.overheated && s.heat > 40);
  const boost = input.boost && input.throttle > 0 && powered && !s.overheated;
  const inHazard = hazardActiveV225(region, s.tick);
  const bog = inHazard && region?.hazard?.kind === "tourbière" && !road;
  const target = powered && !input.brake ? input.throttle * stats.speed * (input.throttle < 0 ? .35 : boost ? 1.35 : 1) * traction * (bog ? .4 : 1) : 0;
  s.speed = towards(s.speed, target, (input.brake ? 240 : input.throttle === 0 ? 45 : stats.acceleration) * dt);
  const grip = region && !road ? 1 - region.slide * (1 - affinity) : 1;
  const turn = powered ? input.steer * stats.turn * dt * grip * (Math.abs(s.speed) > 3 ? Math.sign(s.speed) : .35) : 0;
  s.heading = Math.atan2(Math.sin(s.heading + turn), Math.cos(s.heading + turn));
  const nx = s.x + Math.cos(s.heading) * s.speed * dt, ny = s.y + Math.sin(s.heading) * s.speed * dt;
  s.hitCooldown = Math.max(0, s.hitCooldown - dt);
  if (openCollisionV225({ x: nx, y: ny })) {
    if (Math.abs(s.speed) > 12 && s.hitCooldown === 0) {
      s.condition = clamp(s.condition - Math.abs(s.speed) * .12 * (1 - stats.collisionResistance), 0, 100); s.impacts++; s.hitCooldown = .7;
    }
    s.speed = 0;
  } else { s.distance += Math.hypot(nx - s.x, ny - s.y); s.x = nx; s.y = ny; }
  const effort = Math.abs(s.speed) > 1;
  // Une monture se fatigue sans consommer d'énergie de noyau ; elle récupère à l'arrêt (proposé).
  s.energy = clamp(s.energy - (effort ? stats.energyUse * (boost ? 4 : 1) * dt : s.isMount ? -.5 * dt : 0), 0, 100);
  s.heat = clamp(s.heat + (boost ? 16 : -stats.cooling) * dt, 0, 100);
  if (inHazard && region?.hazard && !road) {
    s.condition = clamp(s.condition - region.hazard.wear * (1 - .5 * affinity), 0, 100);
    if ((s.tick + region.gate.x) % region.hazard.period === 0) events.push({ type: "hazard", label: region.hazard.label });
  }
  // Régions traversées.
  const here = regionAtV225(s);
  if (here && !s.visited.includes(here.id)) { s.visited.push(here.id); events.push({ type: "region", regionId: here.id }); }
  // Compagnons : suivent en formation ; recrues et chien repèrent les hardes.
  s.companions.forEach((c, i) => {
    const back = { x: s.x - Math.cos(s.heading) * (90 + 60 * i) + Math.sin(s.heading) * (i % 2 ? 50 : -50), y: s.y - Math.sin(s.heading) * (90 + 60 * i) - Math.cos(s.heading) * (i % 2 ? 50 : -50) };
    let goal = back;
    if (c.kind === "hound" && s.hound?.marked && s.hound.order !== "recall") {
      const herd = OPEN_HERDS_V225.find(h => h.id === s.hound!.marked)!;
      const hp = herdPositionV225(herd, s.tick, s.hound.driven[herd.id] ?? null);
      goal = s.hound.order === "drive" ? { x: hp.x + (hp.x - s.x) * .1, y: hp.y + (hp.y - s.y) * .1 } : hp;
      if (s.hound.order === "drive") {
        const dp = { x: hp.x + (s.x - hp.x) * .004, y: hp.y + (s.y - hp.y) * .004 };
        s.hound.driven[herd.id] = dp;
      }
      if (s.hound.order === "attack" && dist(c, hp) < 70 && !s.hound.down.includes(herd.id)) {
        s.hound.down.push(herd.id); s.hound.order = "recall"; s.hound.marked = null;
        events.push({ type: "hound", text: c.name + " abat une bête de la harde (" + herd.name + "). Elle compte comme ta prise." });
      }
    }
    const sp = c.kind === "hound" ? 9 : 6;
    const d = dist(c, goal);
    if (d > 1) { const k = Math.min(1, sp * dt * 60 / d); c.x += (goal.x - c.x) * k; c.y += (goal.y - c.y) * k; }
    if (d > 1500) { c.x = back.x; c.y = back.y; }
    if (s.tick % 120 === 0) {
      const spot = OPEN_HERDS_V225.find(h => !s.hound?.down.includes(h.id) && dist(herdPositionV225(h, s.tick, s.hound?.driven[h.id] ?? null), c) < (c.kind === "recruit" ? 900 : 600));
      if (spot) events.push({ type: "spotted", herd: spot.id, by: c.name });
    }
  });
  // Interaction : portes, capitale, convois.
  if (input.interact && Math.abs(s.speed) < 8) {
    const gate = OPEN_REGIONS_V225.find(r => dist(s, r.gate) < 180);
    if (convoy && s.convoy && !s.convoy.loaded && dist(s, convoy.from) < 160) {
      if (stats.capacity < convoy.kg) s.log = "Charge de " + convoy.kg + " kg trop lourde pour cet engin.";
      else { s.convoy.loaded = true; s.convoy = { ...s.convoy }; events.push({ type: "convoy-loaded", convoy: convoy.id }); s.log = "Chargement arrimé : " + convoy.kg + " kg."; }
    } else if (convoy && s.convoy?.loaded && !s.convoy.delivered && dist(s, convoy.to) < 160) {
      s.convoy = { ...s.convoy, delivered: true }; events.push({ type: "convoy-delivered", convoy: convoy.id }); s.log = "Convoi livré.";
    } else if (gate) events.push({ type: "gate", regionId: gate.id });
    else if (dist(s, OPEN_WORLD_V225.capital) < OPEN_WORLD_V225.capital.radius) events.push({ type: "capital" });
  }
  s.tick++;
  return { state: s, events };
}
export const OPEN_REGION_IDS_V225 = HOMEWORLD_REGION_IDS_V68;
