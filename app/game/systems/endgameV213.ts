/**
 * V213 — Fin de jeu de la bible : réserve du Clan Leader (captifs, relâche, intrus), Warlord (3 territoires
 * tenus, arène des captifs), Adjudicator (5 ruches écrites + Reine Mère en trois phases) et Philosopher
 * (épreuve de la longue mémoire R2-M055 + successeur formé R2-M054).
 *
 * Fidélité : la réserve suit la planète-réserve des Super Predators (*Predators*, 2010) — on y lâche des proies
 * capturées vivantes, guerriers et bêtes dignes ; Warlord suit *Killer of Killers* (arènes, chasse de captifs,
 * risque d'honneur si captifs indignes) ; la Reine Mère suit la « San Drad Queen Mother » (*Alien vs. Predator*,
 * arcade 1994) et la décision de la bible (débarquement, percée en surface, descente) ; Philosopher suit le Shaman
 * de la Lost Tribe (NECA). Les valeurs chiffrées non données par la bible sont marquées « proposé ».
 */
import { advanceEarthHunt, createEarthHunt, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from "./earthFieldHunts";
import { advanceQueenDescent, emptyQueenDescent, parseQueenDescent, QUEEN_DESCENT_QUEEN_INTERVAL, type QueenDescentAction, type QueenDescentState } from "./queenDescent";

const cue = (kind: "charge" | "guard" | "danger" | "escape", line: string) => ({ kind, line });
const live = (target: string, rule: string, l: [string, string, string], vitality = 3): EarthFieldHunt => ({
  sourceId: "RESERVE", target, rule, vitality, cues: [cue("charge", l[0]), cue("guard", l[1]), cue("escape", l[2])],
  duel: { yield: target + " est à terre, pris au filet. Capture-le vivant ou achève-le.", spare: target + " est capturé vivant et embarqué.", defeat: target + " t’échappe." },
});

/** Captifs possibles (worthy = proie digne : armée ou dangereuse). */
export const RESERVE_CAPTIVES_V213 = Object.freeze({
  cryostalker: { worthy: true, origin: "Nivalis-K", hunt: live("Cryostalker", "Capture au filet, sans plasma.", ["Le cryostalker bondit hors de la glace.", "Il se plaque sous son givre.", "Il fuit vers la crevasse."], 4) },
  "dune-burrower": { worthy: true, origin: "Serekh-9", hunt: live("Fouisseur des dunes", "Capture vivante, sans tir.", ["Le fouisseur jaillit du sable.", "Il s’enroule dans sa carapace.", "Il replonge sous la dune."]) },
  mercenary: { worthy: true, origin: "Terre", hunt: live("Mercenaire armé", "Un guerrier armé, digne de la réserve (Predators, 2010).", ["Le mercenaire ouvre le feu en avançant.", "Il se retranche derrière une souche.", "Il décroche vers la jungle."]) },
  // V221 : proies endémiques des huit chasses planétaires (noms et comportements proposés), prises vivantes
  // pendant une chasse réellement réussie sur leur monde (voir HUNT_CAPTIVES_V221).
  "canopy-prowler": { worthy: true, origin: "Oseris-IV", hunt: live("Rôdeur de canopée", "Pris vivant pendant la chasse d’Oseris-IV.", ["Le rôdeur fond depuis les branches.", "Il se fond dans le feuillage.", "Il remonte vers la canopée."]) },
  "ash-salamander": { worthy: true, origin: "Cinder-12", hunt: live("Salamandre des cendres", "Prise vivante pendant la chasse de Cinder-12.", ["La salamandre crache une gerbe de braises.", "Elle s’enfouit dans la cendre chaude.", "Elle file vers une coulée."]) },
  "mire-hydra-young": { worthy: true, origin: "Naraka-Delta", hunt: live("Jeune hydre de vase", "Prise vivante pendant la chasse de Naraka-Delta.", ["Trois têtes jaillissent de la vase.", "Elle se love sous l’eau trouble.", "Elle glisse vers le chenal."], 4) },
  "reef-stalker": { worthy: true, origin: "Pelagos-M", hunt: live("Traqueur récifal", "Pris vivant pendant la chasse de Pelagos-M.", ["Le traqueur bondit du récif.", "Il se colle au corail.", "Il plonge vers le large."]) },
  "spore-bearer": { worthy: true, origin: "Mycora-V", hunt: live("Porteur de spores", "Pris vivant pendant la chasse de Mycora-V.", ["Le porteur libère un nuage de spores.", "Il se terre sous les chapeaux géants.", "Il fuit vers le mycélium."]) },
  "obsidian-sentry": { worthy: true, origin: "Acheron-Sigma", hunt: live("Sentinelle d’obsidienne", "Prise vivante pendant la chasse d’Acheron-Sigma.", ["La sentinelle frappe de ses lames de verre.", "Elle se fige contre la paroi noire.", "Elle recule vers les ruines."], 4) },
  civilian: { worthy: false, origin: "Terre", hunt: live("Civil désarmé", "Proie indigne : sa capture coûte de l’honneur.", ["Il trébuche vers toi, terrifié.", "Il se cache en tremblant.", "Il court sans arme."], 3) },
} as const);
export type CaptiveIdV213 = keyof typeof RESERVE_CAPTIVES_V213;
/** V221 : chasse planétaire → proie endémique qui peut y être prise vivante (une par chasse réussie). */
export const HUNT_CAPTIVES_V221: Readonly<Record<string, CaptiveIdV213>> = Object.freeze({
  "jungle-vey": "canopy-prowler", "ice-cryostalker": "cryostalker", "volcano-bad-blood": "ash-salamander", "swamp-hydra": "mire-hydra-young",
  "desert-sandmaw": "dune-burrower", "ocean-leviathan": "reef-stalker", "fungal-hivemind": "spore-bearer", "ruins-ancient-guardian": "obsidian-sentry",
});

export const RESERVE_TERRITORIES_V213 = Object.freeze([
  { id: "roche-voilee", name: "Roche-Voilée" }, { id: "dorsale", name: "Dorsale d’ardoise" }, { id: "moraine", name: "Moraine du silence" },
] as const);
export type TerritoryIdV213 = (typeof RESERVE_TERRITORIES_V213)[number]["id"];
/** Proposé : un territoire est tenu après trois intrusions repoussées. */
export const TERRITORY_HOLD_V213 = 3;
export const INTRUDERS_V213 = Object.freeze([
  live("Braconniers humains", "Des intrus armés chassent dans ta réserve.", ["Un tir de fusil part du couvert.", "Ils tiennent la clairière.", "Ils fuient vers leur navette."]),
  live("Bad Blood", "Un renégat yautja chasse sans honneur sur tes terres.", ["Le Bad Blood charge, lames sorties.", "Il se camoufle derrière les rochers.", "Il décroche dans le brouillard."], 4),
  live("Clan rival", "Un clan rival conteste ta réserve.", ["Le champion rival charge au combistick.", "Il garde sa ligne derrière ses fidèles.", "Il rappelle les siens vers leur navire."], 4),
].map(h => ({ ...h, duel: { yield: h.target + " cède. Épargne-le ou conclus.", spare: h.target + " repart vaincu.", defeat: h.target + " te repousse : un captif s’échappe." } })));

/** Adjudicator : deux ruches écrites de plus (5 au total avec les trois du Clan Leader) puis la Reine Mère. */
export const ADJUDICATOR_HIVES_V213 = Object.freeze([
  { id: "xp-z11-voute", name: "Ruche de la Voûte", zone: "XP-Z11" },
  { id: "xp-z12-coeur", name: "Ruche du Cœur", zone: "XP-Z12" },
] as const);
export type AdjudicatorHiveIdV213 = (typeof ADJUDICATOR_HIVES_V213)[number]["id"];
/** Reine Mère : la descente va jusqu'au 10e palier (une reine au 5e, la Reine Mère au 10e). */
export const QUEEN_MOTHER_FLOOR_V213 = 2 * QUEEN_DESCENT_QUEEN_INTERVAL;
export const QUEEN_MOTHER_FRONTS_V213 = Object.freeze([
  live("Front des drones", "Les clans alliés tiennent ce front pendant ta percée.", ["Une vague de drones déferle.", "Ils se massent dans les fissures.", "Ils refluent vers la ruche."]),
  live("Front des praetoriens", "Le second front tient la tête de pont.", ["Un praetorien charge la ligne.", "Il garde l’entrée du tunnel.", "Il se replie vers le cœur."], 4),
].map(h => ({ ...h, duel: { yield: h.target + " cède : le front tient.", spare: "Le front est tenu.", defeat: "Le front recule ; reprends la percée." } })));

export interface EndgameV213 {
  version: 1; owner: string;
  capture: { captive: CaptiveIdV213; view: EarthFieldHuntView } | null;
  hold: CaptiveIdV213[];           // captifs embarqués, pas encore lâchés
  reserve: CaptiveIdV213[];        // captifs lâchés dans la réserve
  dishonor: number;                // captifs indignes lâchés
  intrusion: { territory: TerritoryIdV213; index: number; view: EarthFieldHuntView } | null;
  held: Partial<Record<TerritoryIdV213, number>>;
  warlord: boolean;
  arena: { captive: CaptiveIdV213; view: EarthFieldHuntView } | null;
  arenaHunts: number;
  hives: Partial<Record<AdjudicatorHiveIdV213, { descent: QueenDescentState; crest: boolean }>>;
  queenMother: { phase: "landing" | "fronts" | "descent" | "done"; landing: number[] | null; front: number; view: EarthFieldHuntView | null; descent: QueenDescentState | null };
  adjudicator: boolean;
  philosopher: boolean;
  /** V221 : proies prises vivantes pendant les chasses planétaires, par chasse (≤ réussites de la chasse). */
  huntCaptures?: Partial<Record<string, number>>;
  /** V229 : bêtes du monde natal capturées au filet et lâchées dans la réserve. */
  wildReserve?: string[];
}

export interface EndgameContextV213 {
  owner: string; clanLeader: boolean; reserveCeded: boolean;
  /** R2-M055 (longue mémoire) et R2-M054 (successeur formé) achevés. */
  longMemory: boolean; successor: boolean;
  /**
   * V218 : planètes où le joueur a réellement chassé (missions terminées ; « Terre » après l'arrivée sur
   * Terre). Une proie n'entre dans la réserve que depuis un monde déjà chassé (bible, Roche-Voilée :
   * « transfert ou relâche de proies »). Absent = pas de restriction (anciens appels).
   */
  huntedOrigins?: readonly string[];
  /** V221 : réussites réelles de chaque chasse planétaire (missionProgress.completions). */
  huntCompletions?: Readonly<Record<string, number>>;
}

/** V221 : prises vivantes encore disponibles pour une chasse (une par réussite réelle). */
export function huntCapturesLeftV221(state: EndgameV213 | null | undefined, ctx: Pick<EndgameContextV213, "huntCompletions">, missionId: string): number {
  if (!(missionId in HUNT_CAPTIVES_V221)) return 0;
  return Math.max(0, (ctx.huntCompletions?.[missionId] ?? 0) - (state?.huntCaptures?.[missionId] ?? 0));
}

/** V218 : la proie peut-elle être capturée, compte tenu des mondes réellement chassés ? */
export function captiveAvailableV218(captive: CaptiveIdV213, ctx: Pick<EndgameContextV213, "huntedOrigins">): boolean {
  return !ctx.huntedOrigins || ctx.huntedOrigins.includes(RESERVE_CAPTIVES_V213[captive].origin);
}

export type EndgameCommandV213 =
  | { type: "capture-start"; captive: CaptiveIdV213 } | { type: "capture"; action: EarthHuntAction }
  | { type: "release"; captive: CaptiveIdV213 }
  | { type: "hunt-capture"; missionId: string }
  | { type: "defend-start"; territory: TerritoryIdV213 } | { type: "defend"; action: EarthHuntAction }
  | { type: "arena-start"; captive: CaptiveIdV213 } | { type: "arena"; action: EarthHuntAction }
  | { type: "hive"; hiveId: AdjudicatorHiveIdV213; action: QueenDescentAction; revision: number }
  | { type: "qm-landing"; allocation: number[] } | { type: "qm-front"; action: EarthHuntAction }
  | { type: "qm-descent"; action: QueenDescentAction; revision: number }
  | { type: "philosopher-vision" };

export const emptyEndgameV213 = (owner: string): EndgameV213 => ({ version: 1, owner, capture: null, hold: [], reserve: [], dishonor: 0,
  intrusion: null, held: {}, warlord: false, arena: null, arenaHunts: 0, hives: {},
  queenMother: { phase: "landing", landing: null, front: 0, view: null, descent: null }, adjudicator: false, philosopher: false });

const ended = (v: EarthFieldHuntView) => ["honored", "down", "identified", "secured", "escaped"].includes(v.phase);
const heldCount = (s: EndgameV213) => RESERVE_TERRITORIES_V213.filter(t => (s.held[t.id] ?? 0) >= TERRITORY_HOLD_V213).length;
export const endgameTitlesV213 = (s: EndgameV213 | null | undefined) =>
  [s?.warlord && "Warlord", s?.adjudicator && "Adjudicator", s?.philosopher && "Philosopher"].filter(Boolean) as string[];

export function actEndgameV213(raw: EndgameV213 | null | undefined, cmd: EndgameCommandV213, ctx: EndgameContextV213):
  { ok: true; state: EndgameV213; message: string } | { ok: false; message: string } {
  const s: EndgameV213 = raw ?? emptyEndgameV213(ctx.owner);
  const no = (message: string) => ({ ok: false as const, message });
  const ok = (state: EndgameV213, message: string) => ({ ok: true as const, state, message });
  if (!ctx.clanLeader) return no("La fin de jeu s’ouvre au Clan Leader.");
  switch (cmd.type) {
    case "capture-start":
      if (!ctx.reserveCeded) return no("Reçois d’abord la Roche-Voilée comme réserve.");
      if (s.capture || s.intrusion || s.arena) return no("Une traque est déjà en cours.");
      if (!(cmd.captive in RESERVE_CAPTIVES_V213)) return no("Proie inconnue.");
      if (!captiveAvailableV218(cmd.captive, ctx))
        return no("Chasse d’abord sur " + RESERVE_CAPTIVES_V213[cmd.captive].origin + " : la réserve ne reçoit que des proies de mondes déjà chassés.");
      return ok({ ...s, capture: { captive: cmd.captive, view: createEarthHunt(RESERVE_CAPTIVES_V213[cmd.captive].hunt) } }, "Traque de capture engagée. Le filet seulement.");
    case "capture": {
      if (!s.capture) return no("Aucune capture en cours.");
      if (cmd.action === "finish") return no("Une proie achevée ne peut pas rejoindre la réserve : capture-la vivante.");
      const v = advanceEarthHunt(RESERVE_CAPTIVES_V213[s.capture.captive].hunt, s.capture.view, cmd.action);
      if (!v) return no("Geste impossible.");
      if (v.phase === "honored") return ok({ ...s, capture: null, hold: [...s.hold, s.capture.captive] }, v.lastEvent);
      if (v.phase === "defeated" || v.phase === "escaped") return ok({ ...s, capture: null }, v.lastEvent);
      return ok({ ...s, capture: { ...s.capture, view: v } }, v.lastEvent);
    }
    case "hunt-capture": {
      if (!ctx.reserveCeded) return no("Reçois d’abord la Roche-Voilée comme réserve.");
      const captive = HUNT_CAPTIVES_V221[cmd.missionId];
      if (!captive) return no("Chasse inconnue.");
      if (huntCapturesLeftV221(s, ctx, cmd.missionId) <= 0) return no("Aucune prise vivante disponible : réussis de nouveau cette chasse.");
      const captures = { ...(s.huntCaptures ?? {}), [cmd.missionId]: (s.huntCaptures?.[cmd.missionId] ?? 0) + 1 };
      return ok({ ...s, huntCaptures: captures, hold: [...s.hold, captive] }, RESERVE_CAPTIVES_V213[captive].hunt.target + " est embarqué vivant depuis ta chasse.");
    }
    case "release": {
      const i = s.hold.indexOf(cmd.captive);
      if (i < 0) return no("Ce captif n’est pas à bord.");
      const unworthy = !RESERVE_CAPTIVES_V213[cmd.captive].worthy;
      return ok({ ...s, hold: s.hold.filter((_, j) => j !== i), reserve: [...s.reserve, cmd.captive], dishonor: s.dishonor + Number(unworthy) },
        unworthy ? "Le captif est lâché, mais les Anciens jugent cette proie indigne de la réserve." : "Le captif est lâché dans la Roche-Voilée.");
    }
    case "defend-start": {
      if (!ctx.reserveCeded || s.reserve.length + (s.wildReserve?.length ?? 0) === 0) return no("Il faut une réserve peuplée pour attirer les intrus.");
      if (s.capture || s.intrusion || s.arena) return no("Une traque est déjà en cours.");
      if (!RESERVE_TERRITORIES_V213.some(t => t.id === cmd.territory)) return no("Territoire inconnu.");
      const index = (s.held[cmd.territory] ?? 0) % INTRUDERS_V213.length;
      return ok({ ...s, intrusion: { territory: cmd.territory, index, view: createEarthHunt(INTRUDERS_V213[index]) } }, INTRUDERS_V213[index].rule);
    }
    case "defend": {
      if (!s.intrusion) return no("Aucune intrusion en cours.");
      const v = advanceEarthHunt(INTRUDERS_V213[s.intrusion.index], s.intrusion.view, cmd.action);
      if (!v) return no("Geste impossible.");
      if (v.phase === "defeated" || v.phase === "escaped") return ok({ ...s, intrusion: null, reserve: s.reserve.slice(1) }, v.lastEvent + " Un captif s’échappe de la réserve.");
      if (!ended(v) && v.phase !== "decision") return ok({ ...s, intrusion: { ...s.intrusion, view: v } }, v.lastEvent);
      if (v.phase === "decision") return ok({ ...s, intrusion: { ...s.intrusion, view: v } }, v.lastEvent);
      const held = { ...s.held, [s.intrusion.territory]: (s.held[s.intrusion.territory] ?? 0) + 1 };
      const next = { ...s, intrusion: null, held };
      const warlord = heldCount(next) >= RESERVE_TERRITORIES_V213.length;
      return ok({ ...next, warlord }, v.lastEvent + (warlord && !s.warlord ? " Trois territoires tenus : tu es Warlord." : ""));
    }
    case "arena-start": {
      if (!s.warlord) return no("L’arène des captifs appartient au Warlord.");
      if (s.capture || s.intrusion || s.arena) return no("Une traque est déjà en cours.");
      if (!s.reserve.includes(cmd.captive)) return no("Ce captif n’est pas dans la réserve.");
      const h = RESERVE_CAPTIVES_V213[cmd.captive].hunt;
      return ok({ ...s, arena: { captive: cmd.captive, view: createEarthHunt({ ...h, duel: undefined }) } }, "Le captif est lâché dans l’arène.");
    }
    case "arena": {
      if (!s.arena) return no("Aucune chasse d’arène en cours.");
      const h = RESERVE_CAPTIVES_V213[s.arena.captive].hunt;
      const v = advanceEarthHunt({ ...h, duel: undefined }, s.arena.view, cmd.action);
      if (!v) return no("Geste impossible.");
      if (!ended(v) && v.phase !== "defeated") return ok({ ...s, arena: { ...s.arena, view: v } }, v.lastEvent);
      const won = v.phase !== "defeated" && v.phase !== "escaped";
      const i = s.reserve.indexOf(s.arena.captive);
      return ok({ ...s, arena: null, arenaHunts: s.arenaHunts + Number(won), reserve: won ? s.reserve.filter((_, j) => j !== i) : s.reserve,
        dishonor: s.dishonor + Number(won && !RESERVE_CAPTIVES_V213[s.arena.captive].worthy) }, v.lastEvent);
    }
    case "hive": {
      if (!s.warlord) return no("Les ruches d’Adjudicator viennent après le titre de Warlord (proposé).");
      const idx = ADJUDICATOR_HIVES_V213.findIndex(h => h.id === cmd.hiveId);
      if (idx < 0 || ADJUDICATOR_HIVES_V213.slice(0, idx).some(h => !s.hives[h.id]?.crest)) return no("Nettoie les ruches dans l’ordre.");
      const cur = s.hives[cmd.hiveId] ?? { descent: emptyQueenDescent(), crest: false };
      if (cur.crest) return no("Crête déjà rapportée.");
      const r = cur.descent.run;
      if (cmd.action === "advance" && r && r.enemyHealth === 0 && r.floor >= QUEEN_DESCENT_QUEEN_INTERVAL) return no("La reine est tombée. Remonte.");
      const out = advanceQueenDescent(cur.descent, cmd.action, cmd.revision);
      if (!out.changed) return no(out.message);
      const crest = cmd.action === "extract" && out.state.last?.outcome === "extracted" && out.state.last.cleared >= QUEEN_DESCENT_QUEEN_INTERVAL;
      return ok({ ...s, hives: { ...s.hives, [cmd.hiveId]: { descent: out.state, crest } } }, crest ? "Crête rapportée." : out.message);
    }
    case "qm-landing": {
      if (ADJUDICATOR_HIVES_V213.some(h => !s.hives[h.id]?.crest)) return no("Cinq ruches écrites sont requises avant la Reine Mère.");
      if (s.queenMother.phase !== "landing") return no("Le débarquement est fait.");
      const a = cmd.allocation;
      if (a.length !== 3 || a.some(n => !Number.isInteger(n) || n < 1) || a.reduce((x, y) => x + y, 0) !== 6) return no("Répartis six équipes de clan sur la tête de pont, le front des drones et le front des praetoriens (au moins une par poste).");
      return ok({ ...s, queenMother: { ...s.queenMother, phase: "fronts", landing: a, front: 0, view: createEarthHunt(QUEEN_MOTHER_FRONTS_V213[0]) } }, "Les clans posent leurs vaisseaux. La tête de pont tient ; ouvre la percée.");
    }
    case "qm-front": {
      const q = s.queenMother;
      if (q.phase !== "fronts" || !q.view) return no("Aucun front à percer.");
      const v = advanceEarthHunt(QUEEN_MOTHER_FRONTS_V213[q.front], q.view, cmd.action);
      if (!v) return no("Geste impossible.");
      if (v.phase === "defeated" || v.phase === "escaped") return ok({ ...s, queenMother: { ...q, view: createEarthHunt(QUEEN_MOTHER_FRONTS_V213[q.front]) } }, v.lastEvent);
      if (!ended(v)) return ok({ ...s, queenMother: { ...q, view: v } }, v.lastEvent);
      const front = q.front + 1;
      return front < QUEEN_MOTHER_FRONTS_V213.length
        ? ok({ ...s, queenMother: { ...q, front, view: createEarthHunt(QUEEN_MOTHER_FRONTS_V213[front]) } }, "Front tenu. Le suivant cède sous la poussée.")
        : ok({ ...s, queenMother: { ...q, phase: "descent", view: null, descent: emptyQueenDescent() } }, "Les fronts tiennent. Descends vers la Reine Mère.");
    }
    case "qm-descent": {
      const q = s.queenMother;
      if (q.phase !== "descent" || !q.descent) return no("La descente n’est pas ouverte.");
      const r = q.descent.run;
      if (cmd.action === "advance" && r && r.enemyHealth === 0 && r.floor >= QUEEN_MOTHER_FLOOR_V213) return no("La Reine Mère est tombée. Remonte.");
      const out = advanceQueenDescent(q.descent, cmd.action, cmd.revision);
      if (!out.changed) return no(out.message);
      const done = cmd.action === "extract" && out.state.last?.outcome === "extracted" && out.state.last.cleared >= QUEEN_MOTHER_FLOOR_V213;
      return ok({ ...s, queenMother: { ...q, phase: done ? "done" : "descent", descent: out.state }, adjudicator: s.adjudicator || done },
        done ? "La Reine Mère est morte. Les clans te reconnaissent Adjudicator : juge entre les clans." : out.message);
    }
    case "philosopher-vision":
      if (!s.adjudicator) return no("Le titre de Philosopher suit celui d’Adjudicator.");
      if (!ctx.longMemory || !ctx.successor) return no("Il faut l’épreuve de la longue mémoire (R2-M055) et un successeur formé (R2-M054).");
      if (s.philosopher) return no("La vision est déjà reçue.");
      return ok({ ...s, philosopher: true }, "La vision vient : une planète qui pense à travers la ruche. Le clan te reconnaît Philosopher, et l’âge d’Ancient.");
  }
}

/** Lecture prudente : un titre sans ses preuves est écarté. */
export function normalizeEndgameV213(value: unknown, owner: string): EndgameV213 | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const v = value as Partial<EndgameV213>;
  if (v.version !== 1 || v.owner !== owner) return undefined;
  const ids = Object.keys(RESERVE_CAPTIVES_V213);
  const list = (x: unknown) => Array.isArray(x) && x.every(i => ids.includes(i as string)) ? x as CaptiveIdV213[] : null;
  const hold = list(v.hold), reserve = list(v.reserve);
  if (!hold || !reserve || !Number.isInteger(v.dishonor) || !Number.isInteger(v.arenaHunts) || typeof v.held !== "object" || v.held === null) return undefined;
  const hives: EndgameV213["hives"] = {};
  for (const h of ADJUDICATOR_HIVES_V213) {
    const e = (v.hives as Record<string, { descent: unknown; crest: unknown }> | undefined)?.[h.id];
    if (!e) continue;
    const d = parseQueenDescent(e.descent);
    if (!d || typeof e.crest !== "boolean" || (e.crest && d.bestExtracted < QUEEN_DESCENT_QUEEN_INTERVAL)) return undefined;
    hives[h.id] = { descent: d, crest: e.crest };
  }
  if (v.huntCaptures !== undefined && (typeof v.huntCaptures !== "object" || v.huntCaptures === null ||
    Object.entries(v.huntCaptures).some(([k, n]) => !(k in HUNT_CAPTIVES_V221) || !Number.isInteger(n) || (n as number) < 0))) return undefined;
  const base = { ...emptyEndgameV213(owner), ...v, hold, reserve, hives } as EndgameV213;
  if (base.warlord && heldCount(base) < RESERVE_TERRITORIES_V213.length) return undefined;
  const qmDescent = base.queenMother?.descent ? parseQueenDescent(base.queenMother.descent) : null;
  if (base.adjudicator && (!base.warlord || !qmDescent || qmDescent.bestExtracted < QUEEN_MOTHER_FLOOR_V213)) return undefined;
  if (base.philosopher && !base.adjudicator) return undefined;
  return base;
}
