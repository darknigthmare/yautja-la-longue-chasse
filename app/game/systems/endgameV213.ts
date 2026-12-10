/**
 * V213 — Fin de jeu de la bible : réserve du Clan Leader (captifs, relâche, intrus), Warlord (3 territoires
 * tenus, arène des captifs), Adjudicator (5 ruches écrites + Reine Mère en trois phases) et Philosopher
 * (épreuve de la longue mémoire R2-M055 + successeur formé R2-M054).
 *
 * Créations de campagne : la réserve et les arènes prennent pour repères les lieux de *Predators*
 * et *Killer of Killers*. Leur gestion, leurs conditions et la succession des titres appartiennent à
 * ce clan ; elles ne définissent pas une loi commune à tous les Yautja. La Reine Mère reprend le
 * repère de l’arcade AVP 1994 et la descente écrite dans notre bible. Le Shaman NECA est une
 * référence individuelle, pas la preuve du parcours Philosopher/Ancient proposé ici.
 */
import { advanceEarthHunt, createEarthHunt, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from "./earthFieldHunts";
import { advanceQueenDescent, emptyQueenDescent, parseQueenDescent, QUEEN_DESCENT_QUEEN_INTERVAL, type QueenDescentAction, type QueenDescentState } from "./queenDescent";
import { ENDGAME_CAPTURE_MAX_ACTIONS_V1, ENDGAME_CAPTURE_MAX_REVISION_V1, ENDGAME_CAPTURE_MAX_SEQUENCE_V1,
  endgameCaptureIdV1, normalizeEndgameCaptureIntakeV2, normalizeEndgameCaptureReceiptV1, normalizeEndgameCaptureReceiptV2,
  readEndgameCaptureReserveCommandV1, readEndgameCaptureSourceCommandV2, replayEndgameCaptureActionsV1,
  type EndgameCaptureAttempt, type EndgameCaptureIntake, type EndgameCaptureReceipt, type EndgameCaptureReceiptV1,
  type EndgameCaptureReserveCommandV1 } from "./endgameCaptureIntakeV1";
import { ENDGAME_MISSION_CAPTURE_SOURCES_V2, endgameCaptureEligibleSourceV2, endgameCaptureSourceV2,
  endgameMissionCaptureSourceV2, type EndgameCaptureEligibleIdV2 } from "./endgameCaptureSourcesV2";
export type { EndgameCaptureReceipt, EndgameCaptureReceiptV1, EndgameCaptureReceiptV2 } from "./endgameCaptureIntakeV1";

const cue = (kind: "charge" | "guard" | "danger" | "escape", line: string) => ({ kind, line });
const live = (target: string, rule: string, l: [string, string, string], vitality = 3): EarthFieldHunt => ({
  sourceId: "RESERVE", target, rule, vitality, captureMethod: "net", cues: [cue("charge", l[0]), cue("guard", l[1]), cue("escape", l[2])],
  duel: { yield: "Le filet se referme sur " + target + ". La cible reste vivante. Assure le transport ou laisse-la repartir.",
    spareLabel: "Assurer le filet et embarquer vivant",
    spare: "Capture confirmée : " + target + ". La cible est embarquée vivante.", defeat: target + " t’échappe." },
});

/** Captifs possibles (worthy = proie digne : armée ou dangereuse). */
export const RESERVE_CAPTIVES_V213 = Object.freeze({
  cryostalker: { worthy: true, origin: "Nivalis-K", hunt: live("Cryostalker", "Capture au filet, sans plasma.", ["Le cryostalker bondit hors de la glace.", "Il se plaque sous son givre.", "Il fuit vers la crevasse."], 4) },
  "dune-burrower": { worthy: true, origin: "Serekh-9", hunt: live("Fouisseur des dunes", "Capture vivante, sans tir.", ["Le fouisseur jaillit du sable.", "Il s’enroule dans sa carapace.", "Il replonge sous la dune."]) },
  mercenary: { worthy: true, origin: "Terre", hunt: live("Mercenaire armé", "Le clan admet ce combattant armé dans sa réserve. La capture exige de le ramener vivant.", ["Le mercenaire ouvre le feu en avançant.", "Il se retranche derrière une souche.", "Il décroche vers la jungle."]) },
  // V221 : proies endémiques des huit chasses planétaires (noms et comportements proposés), prises vivantes
  // après une chasse réellement réussie sur leur monde : la capture reste à jouer (HUNT_CAPTIVES_V221).
  "canopy-prowler": { worthy: true, origin: "Oseris-IV", hunt: live("Rôdeur de canopée", "Traque au filet sur Oseris-IV : ramener la proie vivante.", ["Le rôdeur fond depuis les branches.", "Il se fond dans le feuillage.", "Il remonte vers la canopée."]) },
  "ash-salamander": { worthy: true, origin: "Cinder-12", hunt: live("Salamandre des cendres", "Traque au filet sur Cinder-12 : ramener la proie vivante.", ["La salamandre crache une gerbe de braises.", "Elle s’enfouit dans la cendre chaude.", "Elle file vers une coulée."]) },
  "mire-hydra-young": { worthy: true, origin: "Naraka-Delta", hunt: live("Jeune hydre de vase", "Traque au filet sur Naraka-Delta : ramener la proie vivante.", ["Trois têtes jaillissent de la vase.", "Elle se love sous l’eau trouble.", "Elle glisse vers le chenal."], 4) },
  "reef-stalker": { worthy: true, origin: "Pelagos-M", hunt: live("Traqueur récifal", "Traque au filet sur Pelagos-M : ramener la proie vivante.", ["Le traqueur bondit du récif.", "Il se colle au corail.", "Il plonge vers le large."]) },
  "spore-bearer": { worthy: true, origin: "Mycora-V", hunt: live("Porteur de spores", "Traque au filet sur Mycora-V : ramener la proie vivante.", ["Le porteur libère un nuage de spores.", "Il se terre sous les chapeaux géants.", "Il fuit vers le mycélium."]) },
  "obsidian-sentry": { worthy: true, origin: "Acheron-Sigma", hunt: live("Sentinelle d’obsidienne", "Traque au filet sur Acheron-Sigma : ramener la proie vivante.", ["La sentinelle frappe de ses lames de verre.", "Elle se fige contre la paroi noire.", "Elle recule vers les ruines."], 4) },
  civilian: { worthy: false, origin: "Terre", hunt: live("Civil désarmé", "Ce civil ne porte aucune arme. Le code de ce clan refuse d’en faire une proie de prestige.", ["Il trébuche vers toi, terrifié.", "Il se cache en tremblant.", "Il court sans arme."], 3) },
} as const);
export type CaptiveIdV213 = keyof typeof RESERVE_CAPTIVES_V213;
/** V221 : chasse planétaire → proie endémique qui peut y être prise vivante (une par chasse réussie). */
export const HUNT_CAPTIVES_V221: Readonly<Record<string, CaptiveIdV213>> = ENDGAME_MISSION_CAPTURE_SOURCES_V2;

export const RESERVE_TERRITORIES_V213 = Object.freeze([
  { id: "roche-voilee", name: "Roche-Voilée" }, { id: "dorsale", name: "Dorsale d’ardoise" }, { id: "moraine", name: "Moraine du silence" },
] as const);
export type TerritoryIdV213 = (typeof RESERVE_TERRITORIES_V213)[number]["id"];
/** Proposé : un territoire est tenu après trois intrusions repoussées. */
export const TERRITORY_HOLD_V213 = 3;
export const INTRUDERS_V213 = Object.freeze([
  live("Braconniers humains", "Des intrus armés chassent dans ta réserve.", ["Un tir de fusil part du couvert.", "Ils tiennent la clairière.", "Ils fuient vers leur navette."]),
  live("Bad Blood", "Un renégat armé attaque les gardiens de ta réserve.", ["Le Bad Blood charge, lames sorties.", "Il se camoufle derrière les rochers.", "Il décroche dans le brouillard."], 4),
  live("Clan rival", "Un clan rival conteste ta réserve.", ["Le champion rival charge au combistick.", "Il garde sa ligne derrière ses fidèles.", "Il rappelle les siens vers leur navire."], 4),
].map(h => ({ ...h, captureMethod: undefined, duel: { yield: h.target + " cède. Épargne-le ou conclus.", spare: h.target + " repart vaincu.", defeat: "La défense de la réserve cède." } })));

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
].map(h => ({ ...h, captureMethod: undefined, duel: { yield: h.target + " cède : le front tient.", spare: "Le front est tenu.", defeat: "Le front recule ; reprends la percée." } })));

export interface EndgameV213 {
  version: 1; owner: string;
  capture: { captive: CaptiveIdV213; view: EarthFieldHuntView; missionId?: string } | null;
  hold: CaptiveIdV213[];           // captifs embarqués, pas encore lâchés
  reserve: CaptiveIdV213[];        // captifs lâchés dans la réserve
  dishonor: number;                // actes envers des proies sans défense ; aucun verdict automatique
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
  /** Explicitly opted-in captures only; old hold/reserve counters are unchanged. */
  captureIntakeV1?: EndgameCaptureIntake;
}

export interface EndgameContextV213 {
  owner: string; clanLeader: boolean; reserveCeded: boolean; honor: number;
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

/** Thresholds of this campaign's clan; an acquired title is never revoked here. */
export const ADJUDICATOR_HONOR_V213 = 18_000;
export const PHILOSOPHER_HONOR_V213 = 25_000;
export function endgameTrialAccessV213(state: EndgameV213 | null | undefined, ctx: EndgameContextV213) {
  const honor = Number.isFinite(ctx.honor) ? Math.max(0, ctx.honor) : 0;
  const adjudicatorReasons = honor >= ADJUDICATOR_HONOR_V213 ? [] : [`Honneur : ${honor} / ${ADJUDICATOR_HONOR_V213}.`];
  const philosopherReasons = [
    !state?.adjudicator && "Le titre de Philosopher suit celui d’Adjudicator.",
    honor < PHILOSOPHER_HONOR_V213 && `Honneur : ${honor} / ${PHILOSOPHER_HONOR_V213}.`,
    !ctx.longMemory && "Achève la transmission de la longue mémoire (R2-M055).",
    !ctx.successor && "Achève l’épreuve du successeur (R2-M054).",
  ].filter(Boolean) as string[];
  return { adjudicator: adjudicatorReasons.length === 0, adjudicatorReasons,
    philosopher: philosopherReasons.length === 0, philosopherReasons };
}

/** V221 : pistes connues permettant une capture jouée (une par réussite non déjà utilisée). */
export function huntCapturesLeftV221(state: EndgameV213 | null | undefined, ctx: Pick<EndgameContextV213, "huntCompletions">, missionId: string): number {
  if (!(missionId in HUNT_CAPTIVES_V221)) return 0;
  return Math.max(0, (ctx.huntCompletions?.[missionId] ?? 0) - (state?.huntCaptures?.[missionId] ?? 0));
}

/** V218 : la proie peut-elle être capturée, compte tenu des mondes réellement chassés ? */
export function captiveAvailableV218(captive: CaptiveIdV213, ctx: Pick<EndgameContextV213, "huntedOrigins">): boolean {
  return !ctx.huntedOrigins || ctx.huntedOrigins.includes(RESERVE_CAPTIVES_V213[captive].origin);
}

export type EndgameCommandV213 =
  | { type: "capture-start"; captive: CaptiveIdV213; intakeRules?: "reserve-v1" | "reserve-v2" } | { type: "capture"; action: EarthHuntAction }
  | { type: "capture-release" }
  | { type: "release"; captive: CaptiveIdV213 }
  | { type: "hunt-capture"; missionId: string; intakeRules?: "reserve-v1" | "reserve-v2" }
  | { type: "defend-start"; territory: TerritoryIdV213 } | { type: "defend"; action: EarthHuntAction }
  | { type: "arena-start"; captive: CaptiveIdV213 } | { type: "arena"; action: EarthHuntAction }
  | { type: "hive"; hiveId: AdjudicatorHiveIdV213; action: QueenDescentAction; revision: number }
  | { type: "qm-landing"; allocation: number[] } | { type: "qm-front"; action: EarthHuntAction }
  | { type: "qm-descent"; action: QueenDescentAction; revision: number }
  | { type: "philosopher-vision" };

export const emptyEndgameV213 = (owner: string): EndgameV213 => ({ version: 1, owner, capture: null, hold: [], reserve: [], dishonor: 0,
  intrusion: null, held: {}, warlord: false, arena: null, arenaHunts: 0, hives: {},
  queenMother: { phase: "landing", landing: null, front: 0, view: null, descent: null }, adjudicator: false, philosopher: false });

/** Resume an unfinished old civilian encounter without continuing its fictitious armed combat.
 * Existing player injuries and historical outcomes remain intact. This is a view, not a save rewrite. */
export function endgameEncounterViewV213(captive: CaptiveIdV213, view: EarthFieldHuntView): EarthFieldHuntView {
  return RESERVE_CAPTIVES_V213[captive].worthy || !["duel", "decision"].includes(view.phase) ? view : {
    ...view, phase: "decision", targetHealth: 0, opening: false,
    lastEvent: "Le civil est sans arme et ne t’attaque pas. Tu peux le laisser repartir ; aucun combat de chasse n’est reconnu.",
  };
}

/** A completed planetary hunt locates a new capture attempt; it never creates a living captive. */
function startCapture(captive: CaptiveIdV213): EarthFieldHuntView {
  return endgameEncounterViewV213(captive, createEarthHunt(RESERVE_CAPTIVES_V213[captive].hunt));
}

export function arenaHuntV213(captive: CaptiveIdV213): EarthFieldHunt {
  const h = RESERVE_CAPTIVES_V213[captive].hunt;
  return { ...h, captureMethod: undefined, duel: RESERVE_CAPTIVES_V213[captive].worthy ? undefined : {
    unarmedAtDecision: true,
    yield: "Le civil est sans arme. Aucun affrontement n’a eu lieu.",
    spareLabel: "Ouvrir la sortie et le laisser repartir",
    spare: "Tu ouvres la sortie. Le civil quitte l’arène vivant ; aucune victoire de chasse n’est inscrite.",
    defeat: "Le civil s’éloigne.",
  } };
}

const ended = (v: EarthFieldHuntView) => ["honored", "down", "identified", "secured", "escaped"].includes(v.phase);
const heldCount = (s: EndgameV213) => RESERVE_TERRITORIES_V213.filter(t => (s.held[t.id] ?? 0) >= TERRITORY_HOLD_V213).length;
export const endgameTitlesV213 = (s: EndgameV213 | null | undefined) =>
  [s?.warlord && "Warlord", s?.adjudicator && "Adjudicator", s?.philosopher && "Philosopher"].filter(Boolean) as string[];
const captureHuntV2 = (captive: EndgameCaptureEligibleIdV2) => RESERVE_CAPTIVES_V213[captive].hunt;

export function actEndgameV213(raw: EndgameV213 | null | undefined, cmd: EndgameCommandV213, ctx: EndgameContextV213):
  { ok: true; state: EndgameV213; message: string } | { ok: false; message: string } {
  const state = raw ?? emptyEndgameV213(ctx.owner);
  const no = (message: string) => ({ ok: false as const, message });
  const ledger = state.captureIntakeV1 === undefined ? null : readAttachedCaptureIntakeV1(state);
  if (state.captureIntakeV1 !== undefined && !ledger) return no("La provenance de cette prise ne peut pas être reprise.");
  if ("intakeRules" in cmd && cmd.intakeRules !== undefined && cmd.type !== "capture-start" && cmd.type !== "hunt-capture")
    return no("Cette rencontre ne permet pas de capture individuelle vers la stase. Une prise vivante doit être jouée sur une piste admissible.");
  const optedStart = (cmd.type === "capture-start" || cmd.type === "hunt-capture") && cmd.intakeRules !== undefined;
  if (optedStart) {
    const command = readEndgameCaptureSourceCommandV2(cmd);
    if (!command || command.type !== "capture-start" && command.type !== "hunt-capture") {
      const source = cmd.type === "capture-start" ? endgameCaptureSourceV2(cmd.captive) : null;
      return no(source && !source.admissible ? source.reason : "Cette piste ne permet pas de transfert individuel vers la stase.");
    }
    const source = command.type === "capture-start" ? endgameCaptureEligibleSourceV2(command.captive) : endgameMissionCaptureSourceV2(command.missionId);
    if (!source) return no("Cette rencontre ne constitue pas une source de capture admissible.");
    if (ledger?.pending) return no("Transfère d’abord la prise déjà embarquée avant de reprendre une nouvelle capture.");
    // Reserve room for every bounded gesture and the closing admission before
    // issuing another identity; reaching a counter limit cannot strand a take.
    if (ledger && (ledger.revision >= ENDGAME_CAPTURE_MAX_REVISION_V1 - ENDGAME_CAPTURE_MAX_ACTIONS_V1 - 2 ||
        ledger.issuedSequence >= ENDGAME_CAPTURE_MAX_SEQUENCE_V1))
      return no("Le registre des prises a atteint sa limite.");
    if (command.type === "capture-start" && !ctx.huntedOrigins?.includes(source.origin))
      return no("Chasse d’abord sur " + source.origin + " avant d’y préparer une capture destinée à la stase.");
    const ordinal = command.type === "hunt-capture" ? (state.huntCaptures?.[command.missionId] ?? 0) + 1 : undefined;
    const completions = command.type === "hunt-capture" ? ctx.huntCompletions?.[command.missionId] : undefined;
    if (ordinal !== undefined && (!Number.isSafeInteger(ordinal) || ordinal < 1 ||
        !Number.isSafeInteger(completions) || completions! < ordinal)) return no("Aucune piste de capture jouée n’est disponible sur " + source.origin + ".");
    const result = actEndgameCoreV213(raw, cmd, ctx);
    if (!result.ok) return result;
    const sequence = (ledger?.issuedSequence ?? 0) + 1;
    const identity = { ownerCreatedAt: ctx.owner, captureId: endgameCaptureIdV1(ctx.owner, sequence), sequence,
      method: "net" as const, ...(ordinal !== undefined ? { missionOrdinal: ordinal } : {}), actions: [] };
    const active: EndgameCaptureAttempt = command.intakeRules === "reserve-v1"
      ? { ...identity, version: 1, captive: "cryostalker", origin: "Nivalis-K", startCommand: command }
      : { ...identity, version: 2, captive: source.captive, origin: source.origin, species: source.species,
        reserveDefinitionId: source.reserveDefinitionId, startCommand: command };
    const captureIntakeV1 = normalizeEndgameCaptureIntakeV2({ version: ledger?.version === 2 || active.version === 2 ? 2 : 1,
      ownerCreatedAt: ctx.owner, revision: (ledger?.revision ?? 0) + 1,
      issuedSequence: sequence, closedThrough: ledger?.closedThrough ?? 0, active, pending: null,
      lastCommand: { type: "source", expectedRevision: ledger?.revision ?? 0, command } }, ctx.owner, captureHuntV2);
    if (!captureIntakeV1) return no("Cette piste ne peut pas être inscrite au registre des prises.");
    return { ...result, state: { ...result.state, captureIntakeV1 },
      ...(command.intakeRules === "reserve-v2" && command.type === "hunt-capture" ? {
        message: "La chasse réussie a révélé une nouvelle rencontre avec " + source.label + " sur " + source.origin +
          ". Immobilise cette proie au filet, puis assure son embarquement vivant.",
      } : {}) };
  }
  if (!ledger?.active || cmd.type !== "capture" && cmd.type !== "capture-release") return actEndgameCoreV213(raw, cmd, ctx);
  if (state.owner !== ctx.owner) return no("Cette prise appartient à une autre campagne.");
  if (!ctx.clanLeader) return no("La fin de jeu s’ouvre au Clan Leader.");
  if (ledger.revision >= ENDGAME_CAPTURE_MAX_REVISION_V1) return no("Le registre des prises a atteint sa limite.");
  const command = readEndgameCaptureSourceCommandV2(cmd);
  if (!command || command.type !== "capture" && command.type !== "capture-release") return no("Geste de capture inconnu.");
  const lastCommand = { type: "source" as const, expectedRevision: ledger.revision, command };
  if (command.type === "capture-release") {
    // Abandoning a versioned approach also frees a full gesture log. The old
    // release command still requires an immobilized target in the core reducer.
    const result = state.capture?.view.phase === "decision" ? actEndgameCoreV213(raw, cmd, ctx) : {
      ok: true as const, state: { ...state, capture: null },
      message: "Tu interromps l’approche. " + RESERVE_CAPTIVES_V213[ledger.active.captive].hunt.target + " repart libre ; aucun captif ni trophée n’est ajouté.",
    };
    if (!result.ok) return result;
    return { ...result, state: { ...result.state, captureIntakeV1: { ...ledger, revision: ledger.revision + 1,
      closedThrough: ledger.issuedSequence, active: null, pending: null, lastCommand } } };
  }
  if (ledger.revision >= ENDGAME_CAPTURE_MAX_REVISION_V1 - 1 || ledger.active.actions.length >= ENDGAME_CAPTURE_MAX_ACTIONS_V1)
    return no("Cette approche ne peut plus être poursuivie. Abandonne la capture pour reprendre une nouvelle piste.");
  const attempt = { ...ledger.active, actions: [...ledger.active.actions, command.action] };
  const played = replayEndgameCaptureActionsV1(captureHuntV2(attempt.captive), attempt.actions);
  if (!played) return no("Ce geste ne poursuit pas la capture en cours.");
  if (played.phase === "honored" && attempt.startCommand.type === "hunt-capture" && attempt.missionOrdinal !== undefined) {
    const completions = ctx.huntCompletions?.[attempt.startCommand.missionId];
    if (!Number.isSafeInteger(completions) || completions! < attempt.missionOrdinal)
      return no("Cette piste de capture ne correspond plus à une chasse disponible.");
  }
  const result = actEndgameCoreV213(raw, cmd, ctx);
  if (!result.ok) return result;
  const captured = played.phase === "honored";
  const failed = played.phase === "defeated" || played.phase === "escaped";
  const captureIntakeV1 = normalizeEndgameCaptureIntakeV2({ ...ledger, revision: ledger.revision + 1,
    closedThrough: failed ? ledger.issuedSequence : ledger.closedThrough,
    active: captured || failed ? null : attempt,
    pending: captured ? { ...attempt, outcome: "captured" } : null, lastCommand }, ctx.owner, captureHuntV2);
  if (!captureIntakeV1) return no("Ce geste ne peut pas être inscrit au registre des prises.");
  return { ...result, state: { ...result.state, hold: captured ? state.hold : result.state.hold, captureIntakeV1 },
    ...(captured ? { message: result.message + " La prise attend son transfert en stase." } : {}) };
}

/** Compatibility path: no ledger is introduced by an old command or save. */
function actEndgameCoreV213(raw: EndgameV213 | null | undefined, cmd: EndgameCommandV213, ctx: EndgameContextV213):
  { ok: true; state: EndgameV213; message: string } | { ok: false; message: string } {
  const s: EndgameV213 = raw ?? emptyEndgameV213(ctx.owner);
  const no = (message: string) => ({ ok: false as const, message });
  const ok = (state: EndgameV213, message: string) => ({ ok: true as const, state, message });
  if (s.owner !== ctx.owner) return no("Cette réserve appartient à une autre campagne.");
  if (!ctx.clanLeader) return no("La fin de jeu s’ouvre au Clan Leader.");
  const trials = endgameTrialAccessV213(s, ctx);
  if (["hive", "qm-landing", "qm-front", "qm-descent"].includes(cmd.type) && !trials.adjudicator)
    return no(trials.adjudicatorReasons.join(" "));
  switch (cmd.type) {
    case "capture-start":
      if (!ctx.reserveCeded) return no("Reçois d’abord la Roche-Voilée comme réserve.");
      if (s.capture || s.intrusion || s.arena) return no("Une traque est déjà en cours.");
      if (!(cmd.captive in RESERVE_CAPTIVES_V213)) return no("Proie inconnue.");
      if (!captiveAvailableV218(cmd.captive, ctx))
        return no("Chasse d’abord sur " + RESERVE_CAPTIVES_V213[cmd.captive].origin + " : la réserve ne reçoit que des proies de mondes déjà chassés.");
      return ok({ ...s, capture: { captive: cmd.captive, view: startCapture(cmd.captive) } }, RESERVE_CAPTIVES_V213[cmd.captive].worthy
        ? "Traque de capture engagée. Immobilise la proie au filet, puis assure son transport vivant."
        : "Le civil est sans arme. Le capturer ne rapporte aucun mérite de chasse.");
    case "capture": {
      if (!s.capture) return no("Aucune capture en cours.");
      if (cmd.action === "finish") return no("Une proie achevée ne peut pas rejoindre la réserve : capture-la vivante.");
      const v = advanceEarthHunt(RESERVE_CAPTIVES_V213[s.capture.captive].hunt, endgameEncounterViewV213(s.capture.captive, s.capture.view), cmd.action);
      if (!v) return no("Geste impossible.");
      if (v.phase === "honored") {
        const missionId = s.capture.missionId;
        if (missionId && (HUNT_CAPTIVES_V221[missionId] !== s.capture.captive || huntCapturesLeftV221(s, ctx, missionId) <= 0))
          return no("Cette piste de capture ne correspond plus à une chasse disponible.");
        const huntCaptures = missionId ? { ...(s.huntCaptures ?? {}), [missionId]: (s.huntCaptures?.[missionId] ?? 0) + 1 } : s.huntCaptures;
        return ok({ ...s, capture: null, hold: [...s.hold, s.capture.captive], ...(huntCaptures ? { huntCaptures } : {}) }, v.lastEvent);
      }
      if (v.phase === "defeated" || v.phase === "escaped") return ok({ ...s, capture: null }, v.lastEvent);
      return ok({ ...s, capture: { ...s.capture, view: v } }, v.lastEvent);
    }
    case "capture-release": {
      if (!s.capture || endgameEncounterViewV213(s.capture.captive, s.capture.view).phase !== "decision") return no("Aucune cible immobilisée à libérer.");
      return ok({ ...s, capture: null }, RESERVE_CAPTIVES_V213[s.capture.captive].hunt.target + " repart vivant. Aucun captif ni trophée n’est ajouté.");
    }
    case "hunt-capture": {
      if (!ctx.reserveCeded) return no("Reçois d’abord la Roche-Voilée comme réserve.");
      if (s.capture || s.intrusion || s.arena) return no("Une traque est déjà en cours.");
      const captive = HUNT_CAPTIVES_V221[cmd.missionId];
      if (!captive) return no("Chasse inconnue.");
      if (huntCapturesLeftV221(s, ctx, cmd.missionId) <= 0) return no("Aucune piste de capture disponible : réussis de nouveau cette chasse.");
      return ok({ ...s, capture: { captive, missionId: cmd.missionId, view: startCapture(captive) } },
        "La chasse a ouvert cette piste. Reprends l’approche et immobilise " + RESERVE_CAPTIVES_V213[captive].hunt.target + " au filet avant son embarquement.");
    }
    case "release": {
      const i = s.hold.indexOf(cmd.captive);
      if (i < 0) return no("Ce captif n’est pas à bord.");
      const unworthy = !RESERVE_CAPTIVES_V213[cmd.captive].worthy;
      return ok({ ...s, hold: s.hold.filter((_, j) => j !== i), reserve: [...s.reserve, cmd.captive], dishonor: s.dishonor + Number(unworthy) },
        unworthy ? "Le civil est lâché sans arme. Le code de ce clan ne reconnaît aucun prestige à cette prise." : "Le captif est lâché dans la Roche-Voilée.");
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
      if (v.phase === "defeated" || v.phase === "escaped") {
        const lostCaptive = s.reserve.length > 0;
        const lostNative = !lostCaptive && (s.wildReserve?.length ?? 0) > 0;
        return ok({ ...s, intrusion: null, reserve: lostCaptive ? s.reserve.slice(1) : s.reserve,
          ...(lostNative ? { wildReserve: s.wildReserve!.slice(1) } : {}) },
          v.lastEvent + (lostCaptive || lostNative ? " Un captif s’échappe de la réserve." : ""));
      }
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
      const h = arenaHuntV213(cmd.captive), view = createEarthHunt(h);
      const worthy = RESERVE_CAPTIVES_V213[cmd.captive].worthy;
      return ok({ ...s, arena: { captive: cmd.captive, view: endgameEncounterViewV213(cmd.captive, view) } }, worthy ? "Le captif est lâché dans l’arène." : h.duel!.yield);
    }
    case "arena": {
      if (!s.arena) return no("Aucune chasse d’arène en cours.");
      const h = arenaHuntV213(s.arena.captive);
      const v = advanceEarthHunt(h, endgameEncounterViewV213(s.arena.captive, s.arena.view), cmd.action);
      if (!v) return no("Geste impossible.");
      if (!ended(v) && v.phase !== "defeated") return ok({ ...s, arena: { ...s.arena, view: v } }, v.lastEvent);
      const killed = v.phase === "down" || v.phase === "identified" || v.phase === "secured";
      const freed = v.phase === "honored", escaped = v.phase === "escaped", worthy = RESERVE_CAPTIVES_V213[s.arena.captive].worthy;
      const i = s.reserve.indexOf(s.arena.captive);
      return ok({ ...s, arena: null, arenaHunts: s.arenaHunts + Number(killed && worthy), reserve: killed || freed || escaped ? s.reserve.filter((_, j) => j !== i) : s.reserve,
        dishonor: s.dishonor + Number(killed && !worthy) }, escaped ? h.target + " s’échappe de la réserve. Repli sans prise." : v.lastEvent);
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
      if (s.philosopher) return no("La vision est déjà reçue.");
      if (!trials.philosopher) return no(trials.philosopherReasons.join(" "));
      return ok({ ...s, philosopher: true }, "La vision vient : une planète qui pense à travers la ruche. Le clan te reconnaît Philosopher, et l’âge d’Ancient.");
  }
}

/** A Reserve provenance carries this complete proof after the source register
 * closes. Replaying it does not depend on a retained Endgame report. */
export function readEndgameCaptureReceiptV1(raw: unknown, owner: string): EndgameCaptureReceiptV1 | null {
  return normalizeEndgameCaptureReceiptV1(raw, owner, RESERVE_CAPTIVES_V213.cryostalker.hunt);
}

export function readEndgameCaptureReceiptV2(raw: unknown, owner: string): EndgameCaptureReceipt | null {
  return normalizeEndgameCaptureReceiptV2(raw, owner, captureHuntV2);
}

function readAttachedCaptureIntakeV1(state: EndgameV213): EndgameCaptureIntake | null {
  const ledger = normalizeEndgameCaptureIntakeV2(state.captureIntakeV1, state.owner, captureHuntV2);
  if (!ledger) return null;
  const active = ledger.active;
  if (active) {
    const capture = state.capture;
    const played = replayEndgameCaptureActionsV1(captureHuntV2(active.captive), active.actions);
    if (!capture || typeof capture !== "object" || Array.isArray(capture) || !played ||
        capture.captive !== active.captive ||
        Object.keys(capture).some(key => !["captive", "missionId", "view"].includes(key)) ||
        capture.missionId !== (active.startCommand.type === "hunt-capture" ? active.startCommand.missionId : undefined) ||
        !capture.view || typeof capture.view !== "object" || Array.isArray(capture.view)) return null;
    const keys: (keyof EarthFieldHuntView)[] = ["phase", "playerHealth", "targetHealth", "exchange", "opening", "lastEvent"];
    if (Object.keys(capture.view).some(key => !keys.includes(key as keyof EarthFieldHuntView)) ||
        keys.some(key => capture.view[key] !== played[key])) return null;
    if (active.startCommand.type === "hunt-capture" && active.missionOrdinal !== undefined) {
      const taken = state.huntCaptures?.[active.startCommand.missionId] ?? 0;
      if (!Number.isSafeInteger(taken) || taken < 0 || taken + 1 !== active.missionOrdinal) return null;
    }
  }
  if (ledger.pending?.startCommand.type === "hunt-capture" && ledger.pending.missionOrdinal !== undefined) {
    const taken = state.huntCaptures?.[ledger.pending.startCommand.missionId] ?? 0;
    if (!Number.isSafeInteger(taken) || taken < ledger.pending.missionOrdinal) return null;
  }
  return ledger;
}

/** Close the held identity as one half of the same campaign transaction which
 * admits it into Reserve. A consumed attempt cannot be consumed again. */
export function consumeEndgameCaptureIntakeV1(state: EndgameV213, captureId: string, expectedRevision: number,
  reserveCommand: EndgameCaptureReserveCommandV1): EndgameV213 | null {
  const before = normalizeEndgameV213(state, state.owner);
  const ledger = before?.captureIntakeV1;
  const command = readEndgameCaptureReserveCommandV1(reserveCommand);
  if (!before || !ledger?.pending || ledger.active || ledger.pending.captureId !== captureId ||
      !Number.isSafeInteger(expectedRevision) || ledger.revision !== expectedRevision || ledger.revision >= ENDGAME_CAPTURE_MAX_REVISION_V1 ||
      !command || command.ownerCreatedAt !== before.owner || command.captureId !== captureId || command.expectedSourceRevision !== expectedRevision) return null;
  return { ...before, captureIntakeV1: { ...ledger, revision: ledger.revision + 1,
    closedThrough: ledger.issuedSequence, pending: null,
    lastCommand: { type: "admit-reserve", captureId, expectedRevision, reserveCommand: command } } };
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
  if (v.capture?.missionId !== undefined && (typeof v.capture.missionId !== "string" ||
    HUNT_CAPTIVES_V221[v.capture.missionId] !== v.capture.captive)) return undefined;
  const base = { ...emptyEndgameV213(owner), ...v, hold, reserve, hives } as EndgameV213;
  if (v.captureIntakeV1 !== undefined) {
    const ledger = readAttachedCaptureIntakeV1(base);
    if (!ledger) return undefined;
    base.captureIntakeV1 = ledger;
  }
  if (base.warlord && heldCount(base) < RESERVE_TERRITORIES_V213.length) return undefined;
  const qmDescent = base.queenMother?.descent ? parseQueenDescent(base.queenMother.descent) : null;
  if (base.adjudicator && (!base.warlord || !qmDescent || qmDescent.bestExtracted < QUEEN_MOTHER_FLOOR_V213)) return undefined;
  if (base.philosopher && !base.adjudicator) return undefined;
  return base;
}
