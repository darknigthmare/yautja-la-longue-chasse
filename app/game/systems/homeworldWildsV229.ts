/**
 * V229 · Registre des terres sauvages du monde natal : honneur, matériaux, trophées, captures, lieux.
 *
 * Toute récompense vient d'une traversée REJOUÉE (replayOpenTravelV227) : rien n'est cru sur parole.
 * Fidélité au code yautja (bible, « Honneur, Bad Blood et Enforcer » ; « Chiens de chasse » : une mise à
 * mort faite par le chien compte comme faite par le joueur) :
 * - seule une proie capable de se défendre est listée (aucun honneur pour une bête inoffensive) ;
 * - le trophée (crâne, crête…) revient à celui qui a tué : joueur ou son chien ; une bête abattue par une
 *   recrue ou une patrouille ne donne ni honneur ni trophée au joueur, seulement les matériaux du partage ;
 * - les élites et les bêtes nommées donnent un trophée ; une bête nommée ne compte qu'une fois au registre ;
 * - abattre un Bad Blood qui pille est un acte d'Enforcer : honneur ;
 * - honorer un sanctuaire (première fois) : honneur ; fouiller une cache (une fois) : matériaux ;
 * - capture au filet : la bête rejoint la réserve si la Roche-Voilée est cédée (Clan Leader), sinon elle est
 *   relâchée sur place (rien n'est gagné).
 * Barème, plafonds et matériaux : « proposé ».
 */
import type { OpenWorldStateV225, TakeV229 } from "./homeworldOpenWorldV225";
import { LIFE_POIS_V227 } from "./openWorldLifeV227";
import { explorationCacheLootV232, explorationSiteV232 } from "./homeworldExplorationV232";
import type { HomeworldRegionIdV68 } from "./homeworldRegionsV68";

export interface WildTrophyV229 { id: string; label: string; region: HomeworldRegionIdV68 | null; tier: string; by: "player" | "hound"; runId: string }
export interface HomeworldWildsV229 {
  version: 1; owner: string;
  settledRuns: string[]; discovered: string[]; looted: string[]; prayed: string[];
  materials: Record<string, number>;
  trophies: WildTrophyV229[];
  captives: { species: string; label: string; runId: string }[];
  tally: { worthy: number; shared: number; badBloods: number; captures: number; released: number };
  honorEarned: number;
}
export const emptyWildsV229 = (owner: string): HomeworldWildsV229 => ({ version: 1, owner, settledRuns: [], discovered: [], looted: [], prayed: [],
  materials: {}, trophies: [], captives: [], tally: { worthy: 0, shared: 0, badBloods: 0, captures: 0, released: 0 }, honorEarned: 0 });

/** Proposé : barème d'honneur par prise du joueur ou de son chien. */
export const WILD_HONOR_V229 = { commun: 1, meute: 1, élite: 4, nommé: 10, badBlood: 15, sanctuaire: 5, perSpeciesPerRun: 3 } as const;
const CACHE_LOOT_V229: Record<string, Record<string, number>> = {
  "verre-epave": { "métal récupéré": 3, "verre fondu": 2 }, "rivage-arches": { "cordages": 2, "fanons": 1 }, "thermes-forges": { "lingots": 3 },
};
const MAX_STACK = 999;

export interface WildsSettlementV229 {
  state: HomeworldWildsV229; honorDelta: number; capturedForReserve: string[]; houndBond: number; houndWounded: boolean; lines: string[];
}
/** Règle une traversée rejouée (idempotent par runId). */
export function settleWildsV229(prev: HomeworldWildsV229 | null | undefined, owner: string, runId: string, end: OpenWorldStateV225,
  ctx: { reserveCeded: boolean }): WildsSettlementV229 | null {
  const s: HomeworldWildsV229 = structuredClone(prev && prev.owner === owner ? prev : emptyWildsV229(owner));
  if (!/^[\w-]{8,64}$/.test(runId) || s.settledRuns.includes(runId)) return null;
  s.settledRuns = [...s.settledRuns, runId].slice(-200);
  const lines: string[] = [];
  let honor = 0;
  const add = (m: string, n = 1) => { s.materials[m] = Math.min(MAX_STACK, (s.materials[m] ?? 0) + n); };
  const perSpecies: Record<string, number> = {};
  const species = (t: TakeV229) => t.enemy.split("#")[0];
  for (const t of end.takes) {
    for (const m of t.materials) add(m);
    if (t.by === "recruit" || t.by === "patrol") { s.tally.shared++; continue; }
    if (t.raider || t.label.includes("Bad Blood") || t.label.includes("renégat")) {
      s.tally.badBloods++; honor += WILD_HONOR_V229.badBlood; continue;
    }
    s.tally.worthy++;
    const k = species(t); perSpecies[k] = (perSpecies[k] ?? 0) + 1;
    if (perSpecies[k] <= WILD_HONOR_V229.perSpeciesPerRun) honor += (WILD_HONOR_V229[t.tier as "commun"] ?? 1) * Math.max(1, t.level);
    if ((t.tier === "élite" || t.tier === "nommé") && !(t.tier === "nommé" && s.trophies.some(x => x.id === k))) {
      s.trophies.push({ id: k, label: "Crâne · " + t.label, region: t.region, tier: t.tier, by: t.by === "hound" ? "hound" : "player", runId });
      lines.push("Trophée : crâne de " + t.label + (t.by === "hound" ? " (abattu par ton chien)" : "") + ".");
    }
  }
  for (const id of end.discovered) if (!s.discovered.includes(id)) s.discovered.push(id);
  for (const id of end.prayed) if (!s.prayed.includes(id)) { s.prayed.push(id); honor += WILD_HONOR_V229.sanctuaire; }
  for (const id of end.looted) if (!s.looted.includes(id)) {
    s.looted.push(id);
    for (const [m, n] of Object.entries(CACHE_LOOT_V229[id] ?? explorationCacheLootV232(id) ?? { "matériaux de cache": 2 })) add(m, n);
    lines.push((LIFE_POIS_V227.find(p => p.id === id)?.label ?? explorationSiteV232(id)?.label ?? id) + " : butin rapporté.");
  }
  const capturedForReserve: string[] = [];
  for (const c of end.captured) {
    if (ctx.reserveCeded) { s.captives.push({ species: c, label: c, runId }); s.tally.captures++; capturedForReserve.push(c); }
    else s.tally.released++;
  }
  if (end.captured.length) lines.push(ctx.reserveCeded ? end.captured.length + " capture(s) embarquée(s) pour la Roche-Voilée."
    : "Sans réserve cédée, les bêtes capturées sont relâchées sur place.");
  s.honorEarned += honor;
  const houndTakes = end.takes.filter(t => t.by === "hound").length;
  return { state: s, honorDelta: honor, capturedForReserve, houndBond: Math.min(5, 1 + houndTakes + (end.hound?.down.length ?? 0)),
    houndWounded: end.houndWounded, lines: [(honor ? "Honneur +" + honor + "." : "Aucun honneur gagné.") + " Prises : " + end.takes.length + ".", ...lines] };
}

const rec = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export function normalizeWildsV229(v: unknown, owner: string): HomeworldWildsV229 | undefined {
  if (!rec(v) || v.version !== 1 || v.owner !== owner) return undefined;
  const strs = (x: unknown) => Array.isArray(x) && x.every(i => typeof i === "string");
  if (!strs(v.settledRuns) || !strs(v.discovered) || !strs(v.looted) || !strs(v.prayed) || !rec(v.materials) ||
    !Object.values(v.materials).every(n => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX_STACK) ||
    !Array.isArray(v.trophies) || !Array.isArray(v.captives) || !rec(v.tally) || !Number.isInteger(v.honorEarned)) return undefined;
  return v as unknown as HomeworldWildsV229;
}
