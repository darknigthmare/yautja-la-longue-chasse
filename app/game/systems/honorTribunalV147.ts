/**
 * V147 — Tribunal et sanctions (bible de campagne : « Honneur, Bad Blood et
 * Enforcer » et « Tribunal et sanctions »).
 *
 * - Les infractions du code du clan jouable sont enregistrées avec leurs témoins et leurs
 *   traces (JUST-19 : le statut dépend d'actes établis et d'un jugement, pas
 *   d'une jauge cachée). Ce module ne crée jamais d'infraction à partir de
 *   l'honneur, des échecs de chasse ou de THE PIT : un système de jeu doit
 *   appeler `recordInfractionV147` avec l'acte réellement commis.
 * - Le procès est joué : accusation, preuves de la défense, témoins, verdict.
 * - Peines : blâme, épreuve de réparation, gel du rang, exil. La déclaration
 *   Bad Blood est une conséquence distincte des fautes graves désignées par ce clan.
 *   Le gel bloque la montée de rang jusqu'à l'épreuve de réparation ; le rang
 *   acquis reste, même si l'honneur repasse sous le seuil.
 * - Rédemption : se rendre (JUST-09), subir l'épreuve imposée et revenir ; une
 *   seule seconde chance, une seconde faute rend l'exil définitif.
 *
 * Articulation avec l'audience C-37 (`clanShipTrophyHearing.ts`,
 * `clanShipTrophyCase.ts`) : cette audience règle l'attribution d'un trophée
 * exposé entre deux membres d'équipage ; elle n'a ni accusé, ni peine, ni perte
 * d'honneur. Ce module ne la lit pas, ne l'écrit pas et n'en tire aucune
 * infraction ; les deux registres sont deux champs distincts de la sauvegarde.
 * Seul lien : l'exil ferme le navire de clan, donc l'audience y reste en l'état
 * jusqu'au retour.
 *
 * Les valeurs marquées « (proposé) » le sont dans la bible. Les choix marqués
 * « interprétation » comblent une formulation ambiguë de la bible ; ils sont
 * isolés ici pour être revus.
 */
import type { JusticeDeclaration } from "./justice";
import type { RankId, SaveGame } from "../types";
import type { ClanShipDockingStatus } from "./clanShipDocking";
import { CHRONICLE_RANK_IDS, type ChronicleRankId } from "./clanChronicle";
import { parseTribunalReparationHuntV147, reparationReturnReadyV147, type TribunalReparationHuntV147 } from "./tribunalReparationHuntV147";

import {
  readTribunalSourceV147, sameTribunalEventV147, tribunalEvidenceBalanceV147,
  validTribunalLinksV147, type TribunalSourceV147,
} from "./tribunalEvidenceV147";

import {
  competentReceiptV147, readTribunalRelayV147, relayStepV147,
  type TribunalRelayActionV147, type TribunalRelayV147,
} from "./tribunalRelayV147";

export const HONOR_TRIBUNAL_VERSION_V147 = 5 as const;

// ---------------------------------------------------------------------------
// Infractions du clan jouable — tableau de la bible, sans loi universelle
// ---------------------------------------------------------------------------

/** blâme < jugement < exil immédiat. */
export type TribunalGravityV147 = "blame" | "judgment" | "exile";
const GRAVITY_ORDER: readonly TribunalGravityV147[] = ["blame", "judgment", "exile"];

export const INFRACTION_KINDS_V147 = [
  "kill-pregnant-or-child",
  "kill-yautja-outside-duel",
  "forbidden-hybrid-or-tech",
  "unblooded-hunts-humans",
  "kill-defenseless-or-unworthy",
  "leave-tech-or-fallen",
  "self-destruct-inhabited",
  "steal-merit-or-trophy",
] as const;
export type InfractionKindV147 = (typeof INFRACTION_KINDS_V147)[number];

export interface InfractionDefinitionV147 {
  readonly id: InfractionKindV147;
  readonly label: string;
  /** Historical field name; records a precedent or a campaign choice, not a universal canon law. */
  readonly canonSource: string;
  /** Gravité proposée par la bible. `repeatGravity` : « blâme, puis jugement si répété ». */
  readonly gravity: TribunalGravityV147;
  readonly repeatGravity?: TribunalGravityV147;
  /** Campaign clan rule, not a universal Yautja law; only an established exile verdict applies it. */
  readonly declaresBadBlood?: true;
}

export const INFRACTIONS_V147: readonly InfractionDefinitionV147[] = Object.freeze([
  { id: "kill-pregnant-or-child", label: "Tuer une femme enceinte ou un enfant", canonSource: "Interdit et peine du clan jouable ; Leona et l'enfant au jouet dans Predator 2", gravity: "exile", declaresBadBlood: true },
  { id: "kill-yautja-outside-duel", label: "Tuer un Yautja hors duel sanctionné ou hors traque d'un Bad Blood", canonSource: "Interdit du clan jouable ; d'autres autorités règlent les conflits de Predators et Badlands", gravity: "exile", declaresBadBlood: true },
  { id: "forbidden-hybrid-or-tech", label: "Hybridation ou technologie interdite", canonSource: "Interdit du clan jouable ; augmentation dans The Predator, matériel volé des bios Rogue Space Tribe (NECA). Une prothèse réparatrice ne constitue pas cette infraction.", gravity: "exile", declaresBadBlood: true },
  { id: "unblooded-hunts-humans", label: "Unblooded qui chasse des humains", canonSource: "Interdit des novices dans le roman Aliens vs. Predator: Prey (1994, Steve Perry & Stephani Perry), repris par le clan jouable", gravity: "judgment" },
  { id: "kill-defenseless-or-unworthy", label: "Tuer une proie sans défense ou indigne", canonSource: "Code du clan jouable ; interprétation de Dutch pour Anna (Predator), Naru captive laissée par Feral (Prey)", gravity: "judgment" },
  { id: "leave-tech-or-fallen", label: "Laisser sa technologie ou un frère tombé à l'ennemi", canonSource: "Devoir du clan jouable ; technologie perdue dans Concrete Jungle, corps de Scar emporté dans AVP", gravity: "blame", repeatGravity: "judgment" },
  { id: "self-destruct-inhabited", label: "Autodestruction dans une zone habitée", canonSource: "Règle du clan jouable ; l'exil de Scarface (Predator: Concrete Jungle, 2005) tient à sa technologie tombée aux mains des humains, sans durée ni autodestruction attestées", gravity: "judgment" },
  { id: "steal-merit-or-trophy", label: "Voler un mérite ou un trophée", canonSource: "Interdit du clan jouable ; précédent de Two-Stripes conservé par la bible de campagne", gravity: "judgment" },
]);
const INFRACTION_BY_ID = Object.fromEntries(INFRACTIONS_V147.map(d => [d.id, d])) as Record<InfractionKindV147, InfractionDefinitionV147>;

export const GRAVITY_LABELS_V147: Readonly<Record<TribunalGravityV147, string>> = {
  blame: "Blâme", judgment: "Jugement", exile: "Exil immédiat",
};

// ---------------------------------------------------------------------------
// Barème — « Tribunal et sanctions »
// ---------------------------------------------------------------------------

/** (proposé) Perte d'honneur du blâme. */
export const BLAME_HONOR_LOSS_V147 = 100;
/** (proposé) Fourchette de perte d'honneur d'un jugement. */
export const JUDGMENT_HONOR_LOSS_RANGE_V147 = { min: 500, max: 1_500 } as const;
/**
 * (proposé, répartition) La bible donne la fourchette 500 à 1 500 sans dire
 * comment le juge la parcourt. Ici : 500 par élément présenté par l'accusation
 * (trace de l'acte ou témoin à charge), borné à la fourchette. « Le juge
 * tranche selon le barème et ce qui a été montré. »
 */
export const JUDGMENT_LOSS_PER_ACCUSATION_ITEM_V147 = 500;

// ---------------------------------------------------------------------------
// Dossiers, procès, verdicts
// ---------------------------------------------------------------------------

/** Affaire interne : un Elder du clan juge. Affaire entre clans : l'Adjudicator. */
export type TribunalJurisdictionV147 = "internal" | "inter-clan";
export type TribunalJudgeV147 = "clan-elder" | "adjudicator";
export const JUDGE_LABELS_V147: Readonly<Record<TribunalJudgeV147, string>> = {
  "clan-elder": "Un Elder du clan", adjudicator: "L'Adjudicator",
};
export const judgeForJurisdictionV147 = (j: TribunalJurisdictionV147): TribunalJudgeV147 =>
  j === "inter-clan" ? "adjudicator" : "clan-elder";

/** Preuves citées par la bible : trophées et leur provenance, traces, enregistrements du masque. */
export type TribunalTraceKindV147 = "trophy-provenance" | "trace" | "mask-recording";
export const TRACE_KIND_LABELS_V147: Readonly<Record<TribunalTraceKindV147, string>> = {
  "trophy-provenance": "Trophée et provenance", trace: "Trace", "mask-recording": "Enregistrement du masque",
};
/** Ce que la pièce établit : l'acte (pièce à charge), une contrainte, ou le contraire de l'accusation. */
export type TribunalTraceShowsV147 = "act" | "constraint" | "contrary";
export interface TribunalTraceV147 {
  id: string; kind: TribunalTraceKindV147; label: string; shows: TribunalTraceShowsV147;
  /** A duplicate is not an independent observation. The link stays within this case. */
  copyOf?: string;
  /** A targeted contradiction concerns a single original act, never another affair. */
  refutes?: string;
}
/** Témoins appelables par le joueur : compagnons et membres du pack. L'accusateur est le témoin de l'accusation. */
export type TribunalWitnessRoleV147 = "companion" | "pack" | "accuser";
export interface TribunalWitnessV147 {
  id: string; name: string; role: TribunalWitnessRoleV147;
  account: "confirms-player" | "confirms-accusation";
}

export interface InfractionRecordV147 {
  source?: TribunalSourceV147;
  id: string; kind: InfractionKindV147; jurisdiction: TribunalJurisdictionV147;
  recordedAt: string; witnesses: TribunalWitnessV147[]; traces: TribunalTraceV147[];
  /** Id du verdict rendu, ou null tant que l'affaire attend son procès. */
  verdictId: string | null;
}

export type TribunalTrialStepV147 = "accusation" | "defense" | "witnesses" | "deliberation";
export interface TribunalTrialV147 {
  infractionId: string; judge: TribunalJudgeV147; step: TribunalTrialStepV147;
  presentedTraceIds: string[]; calledWitnessIds: string[]; openedAt: string;
  /** Optional receipt invoked at appearance. Local hearings have no such reference. */
  summonsReceipt?: number;
  /** Adjournment pauses this same hearing without erasing what was heard. */
  adjournedAt?: string;
  /** Monotone receipt retained after resumption; stale pre-pause writes cannot resume it. */
  adjournmentRevision?: number;
}

export type TribunalOutcomeV147 = "acquitted" | "blame" | "judgment" | "exile";
export interface TribunalVerdictV147 {
  id: string; infractionId: string; judge: TribunalJudgeV147;
  baseGravity: TribunalGravityV147; outcome: TribunalOutcomeV147;
  /** Peine descendue d'un cran par un procès bien mené. */
  reduced: boolean;
  /** Seconde faute après la seconde chance : l'exil est définitif. */
  definitive: boolean;
  honorLost: number; deliveredAt: string;
}

export interface TribunalReparationV147 {
  verdictId: string;
  /** "reparation" : peine d'un jugement ; "imposed" : épreuve imposée après reddition d'un exilé. */
  kind: "reparation" | "imposed";
  /** Historical count, retained for archive compatibility; never proves the trial. */
  missionsCompletedAtSentence: number;
  orderedAt: string;
  hunt: TribunalReparationHuntV147 | null;
}

export interface HonorTribunalV147 {
  version: typeof HONOR_TRIBUNAL_VERSION_V147;
  nextId: number;
  infractions: InfractionRecordV147[];
  relay?: TribunalRelayV147;
  trial: TribunalTrialV147 | null;
  verdicts: TribunalVerdictV147[];
  /** Rang le plus haut acquis au moment d'une peine : « le rang acquis reste ». */
  rankFloor: RankId | null;
  /** Gel du rang : le rang affiché reste celui-ci tant que la réparation n'est pas faite. */
  freeze: { verdictId: string; rankId: RankId } | null;
  reparation: TribunalReparationV147 | null;
  exile: {
    verdictId: string; definitive: boolean; surrendered: boolean;
    /** Absent in historical V147 archives, where every exile explicitly declared Bad Blood. */
    sanctionDeclaration?: "exiled" | "bad-blood";
    /** Déclaration de justice d'avant l'exil, rendue au retour. */
    previousDeclaration: JusticeDeclaration;
  } | null;
  /** Une seule seconde chance après une punition sévère. */
  secondChanceUsed: boolean;
}

export const RANK_ORDER_V147: readonly RankId[] = ["young-blood", "blooded", "elite", "elder"];
const rankIndex = (r: RankId) => RANK_ORDER_V147.indexOf(r);
const maxRank = (a: RankId, b: RankId) => (rankIndex(a) >= rankIndex(b) ? a : b);

const MAX_INFRACTIONS = 32, MAX_VERDICTS = 32, MAX_WITNESSES = 8, MAX_TRACES = 8;
const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const idOk = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 64 && !/[\u0000-\u001f]/.test(v);
const textOk = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= 120 && !/[\u0000-\u001f]/.test(v);
const isoOk = (v: unknown): v is string => typeof v === "string" && Number.isFinite(Date.parse(v));
const oneOf = <T extends string>(v: unknown, values: readonly T[]): v is T => values.includes(v as T);
const DECLARATIONS: readonly JusticeDeclaration[] = ["recognized", "exiled", "accused", "bad-blood", "conditional"];

export function emptyHonorTribunalV147(): HonorTribunalV147 {
  return { version: HONOR_TRIBUNAL_VERSION_V147, nextId: 1, infractions: [], trial: null, verdicts: [], rankFloor: null,
    freeze: null, reparation: null, exile: null, secondChanceUsed: false };
}

function normalizeWitness(v: unknown): TribunalWitnessV147 | null {
  if (!record(v) || !idOk(v.id) || !textOk(v.name) || !oneOf(v.role, ["companion", "pack", "accuser"] as const) ||
      !oneOf(v.account, ["confirms-player", "confirms-accusation"] as const)) return null;
  return { id: v.id, name: v.name.trim(), role: v.role, account: v.account };
}
function normalizeTrace(v: unknown): TribunalTraceV147 | null {
  if (!record(v) || !idOk(v.id) || !textOk(v.label) || !oneOf(v.kind, ["trophy-provenance", "trace", "mask-recording"] as const) ||
      !oneOf(v.shows, ["act", "constraint", "contrary"] as const)) return null;
  if ((v.copyOf !== undefined && !idOk(v.copyOf)) || (v.refutes !== undefined && !idOk(v.refutes))) return null;
  return { id: v.id, kind: v.kind, label: v.label.trim(), shows: v.shows,
    ...(v.copyOf === undefined ? {} : { copyOf: v.copyOf }),
    ...(v.refutes === undefined ? {} : { refutes: v.refutes }) };
}
function uniqueById<T extends { id: string }>(items: (T | null)[], max: number): T[] {
  const out: T[] = [];
  for (const item of items) if (item && !out.some(o => o.id === item.id) && out.length < max) out.push(item);
  return out;
}

/** Lecture tolérante : les éléments invalides sont écartés, une version inconnue donne null. */
export function normalizeHonorTribunalV147(value: unknown): HonorTribunalV147 | null {
  if (!record(value) || (value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== 4 && value.version !== HONOR_TRIBUNAL_VERSION_V147)) return null;
  // v1 stores only a count. Keep old verdicts, including completed repairs, but
  // never infer an unrecorded hunt's conduct for a still-pending sentence.
  if (value.version !== 1 && value.reparation != null && (!record(value.reparation) ||
      !isoOk(value.reparation.orderedAt) || (value.reparation.hunt !== null &&
        !parseTribunalReparationHuntV147(value.reparation.hunt)))) return null;
  const t = emptyHonorTribunalV147();
  const rawVerdicts = Array.isArray(value.verdicts) ? value.verdicts.slice(0, MAX_VERDICTS) : [];
  const strict = value.version === 4 || value.version === HONOR_TRIBUNAL_VERSION_V147;
  if (strict && (!Array.isArray(value.infractions) || value.infractions.length > MAX_INFRACTIONS)) return null;
  if (Array.isArray(value.infractions)) for (const raw of value.infractions.slice(0, MAX_INFRACTIONS)) {
    if (!record(raw) || !idOk(raw.id) || !oneOf(raw.kind, INFRACTION_KINDS_V147) || !oneOf(raw.jurisdiction, ["internal", "inter-clan"] as const) ||
        !isoOk(raw.recordedAt) || t.infractions.some(i => i.id === raw.id)) {
      if (strict) return null;
      continue;
    }
    const infraction: InfractionRecordV147 = {
      id: raw.id, kind: raw.kind, jurisdiction: raw.jurisdiction, recordedAt: raw.recordedAt,
      witnesses: uniqueById(Array.isArray(raw.witnesses) ? raw.witnesses.map(normalizeWitness) : [], MAX_WITNESSES),
      traces: uniqueById(Array.isArray(raw.traces) ? raw.traces.map(normalizeTrace) : [], MAX_TRACES),
      verdictId: null,
    };
    if (strict && (!Array.isArray(raw.traces) || infraction.traces.length !== raw.traces.length ||
        !Array.isArray(raw.witnesses) || infraction.witnesses.length !== raw.witnesses.length)) return null;
    if (!validTribunalLinksV147(infraction.traces)) return null;
    if (!strict && infraction.traces.some(tr => tr.copyOf || tr.refutes)) return null;
    if (raw.source !== undefined) {
      const source = readTribunalSourceV147(raw.source, infraction);
      if (!strict || !source) return null;
      infraction.source = source;
      if (t.infractions.some(other => sameTribunalEventV147(other, infraction))) return null;
    }
    t.infractions.push(infraction);
  }
  if (value.relay !== undefined) {
    if (value.version !== HONOR_TRIBUNAL_VERSION_V147) return null;
    const relay = readTribunalRelayV147(value.relay, t.infractions);
    if (!relay) return null;
    t.relay = relay;
  }
  for (const raw of rawVerdicts) {
    if (!record(raw) || !idOk(raw.id) || t.verdicts.some(v => v.id === raw.id)) continue;
    const infraction = t.infractions.find(i => i.id === raw.infractionId);
    if (!infraction || infraction.verdictId || !oneOf(raw.judge, ["clan-elder", "adjudicator"] as const) ||
        !oneOf(raw.baseGravity, GRAVITY_ORDER) || !oneOf(raw.outcome, ["acquitted", "blame", "judgment", "exile"] as const) ||
        !isoOk(raw.deliveredAt) || typeof raw.honorLost !== "number" || !Number.isInteger(raw.honorLost) || raw.honorLost < 0) continue;
    const verdict: TribunalVerdictV147 = { id: raw.id, infractionId: infraction.id, judge: raw.judge, baseGravity: raw.baseGravity,
      outcome: raw.outcome, reduced: raw.reduced === true, definitive: raw.definitive === true && raw.outcome === "exile",
      honorLost: raw.honorLost, deliveredAt: raw.deliveredAt };
    infraction.verdictId = verdict.id;
    t.verdicts.push(verdict);
  }
  const counter = typeof value.nextId === "number" && Number.isInteger(value.nextId) && value.nextId > 0 ? value.nextId : 1;
  t.nextId = Math.max(counter, t.infractions.length + t.verdicts.length + 1);
  if (oneOf(value.rankFloor, RANK_ORDER_V147)) t.rankFloor = value.rankFloor;
  const verdictOf = (id: unknown) => t.verdicts.find(v => v.id === id);
  const freezing = verdictOf(record(value.freeze) ? value.freeze.verdictId : null);
  if (record(value.freeze) && oneOf(value.freeze.rankId, RANK_ORDER_V147) && (freezing?.outcome === "judgment" || freezing?.outcome === "exile"))
    t.freeze = { verdictId: value.freeze.verdictId as string, rankId: value.freeze.rankId };
  if (record(value.exile)) {
    const v = verdictOf(value.exile.verdictId);
    if (value.exile.sanctionDeclaration !== undefined &&
        !oneOf(value.exile.sanctionDeclaration, ["exiled", "bad-blood"] as const)) return null;
    const cause = t.infractions.find(i => i.id === v?.infractionId);
    // A corrupted field cannot turn a specifically declared grave offence into a civil exile.
    if (value.exile.sanctionDeclaration === "exiled" && cause && INFRACTION_BY_ID[cause.kind].declaresBadBlood) return null;
    if (v?.outcome === "exile") t.exile = {
      verdictId: v.id, definitive: v.definitive || value.exile.definitive === true,
      surrendered: value.exile.surrendered === true && !v.definitive,
      previousDeclaration: oneOf(value.exile.previousDeclaration, DECLARATIONS)
        ? value.exile.previousDeclaration : "recognized",
      ...(value.exile.sanctionDeclaration === undefined ? {} : { sanctionDeclaration: value.exile.sanctionDeclaration }),
    };
  }
  if (record(value.reparation) && oneOf(value.reparation.kind, ["reparation", "imposed"] as const) &&
      typeof value.reparation.missionsCompletedAtSentence === "number" && Number.isInteger(value.reparation.missionsCompletedAtSentence) &&
      value.reparation.missionsCompletedAtSentence >= 0) {
    const v = verdictOf(value.reparation.verdictId);
    const consistent = value.reparation.kind === "imposed"
      ? t.exile?.verdictId === v?.id && t.exile?.surrendered === true
      : v?.outcome === "judgment";
    if (v && consistent) {
      const hunt = value.version === 1 ? null : parseTribunalReparationHuntV147(value.reparation.hunt);
      const orderedAt = value.version === 1 ? v.deliveredAt : value.reparation.orderedAt as string;
      if (Date.parse(orderedAt) < Date.parse(v.deliveredAt) ||
          (hunt && Date.parse(hunt.startedAt) < Date.parse(orderedAt))) return null;
      t.reparation = { verdictId: v.id, kind: value.reparation.kind,
        missionsCompletedAtSentence: value.reparation.missionsCompletedAtSentence, orderedAt, hunt };
    }
  }
  // v2 carries a bound trial. Never drop a damaged sentence and then clear its
  // freeze as if it had been performed. v1 retains its historical tolerance.
  if (value.version !== 1 && ((value.reparation != null && !t.reparation) ||
      (value.freeze != null && !t.freeze) || (value.exile != null && !t.exile) ||
      (t.reparation && (!t.freeze || t.freeze.verdictId !== t.reparation.verdictId)) ||
      (t.freeze && !t.exile && t.reparation?.verdictId !== t.freeze.verdictId) ||
      (t.exile?.surrendered && t.reparation?.kind !== "imposed"))) return null;
  // A surrendered exile always carries its imposed trial.
  if (t.exile?.surrendered && t.reparation?.kind !== "imposed") t.exile.surrendered = false;
  // A freeze without its pending reparation or exile could never be lifted.
  if (t.freeze && !t.exile && t.reparation?.verdictId !== t.freeze.verdictId) t.freeze = null;
  t.secondChanceUsed = value.secondChanceUsed === true;
  if (record(value.trial)) {
    const raw = value.trial;
    // An odd receipt denotes pause; an even one denotes its explicit resumption.
    const revision = raw.adjournmentRevision;
    if (revision !== undefined && (typeof revision !== "number" || !Number.isSafeInteger(revision) ||
        revision <= 0 || revision >= Number.MAX_SAFE_INTEGER ||
        revision % 2 !== (raw.adjournedAt === undefined ? 0 : 1))) return null;
    if (raw.adjournedAt !== undefined && revision === undefined) return null;
    // Never silently resume a damaged or future-dated adjournment.
    if (raw.adjournedAt !== undefined && (!isoOk(raw.adjournedAt) || !isoOk(raw.openedAt) ||
        Date.parse(raw.adjournedAt) < Date.parse(raw.openedAt))) return null;
    const infraction = t.infractions.find(i => i.id === raw.infractionId);
    if (infraction && !infraction.verdictId && oneOf(raw.step, ["accusation", "defense", "witnesses", "deliberation"] as const) && isoOk(raw.openedAt)) {
      const defense = defenseTraces(infraction).map(tr => tr.id), callable = callableWitnesses(infraction).map(w => w.id);
      t.trial = { infractionId: infraction.id, judge: judgeForJurisdictionV147(infraction.jurisdiction), step: raw.step, openedAt: raw.openedAt,
        presentedTraceIds: Array.isArray(raw.presentedTraceIds) ? defense.filter(id => (raw.presentedTraceIds as unknown[]).includes(id)) : [],
        calledWitnessIds: Array.isArray(raw.calledWitnessIds) ? callable.filter(id => (raw.calledWitnessIds as unknown[]).includes(id)) : [],
        ...(typeof raw.summonsReceipt === "number" ? { summonsReceipt: raw.summonsReceipt } : {}),
        ...(revision === undefined ? {} : { adjournmentRevision: revision as number }),
        ...(raw.adjournedAt === undefined ? {} : { adjournedAt: raw.adjournedAt as string }) };
      if (raw.summonsReceipt !== undefined) {
        if (typeof raw.summonsReceipt !== "number" ||
            !competentReceiptV147(t.relay, raw.summonsReceipt, infraction.id, t.trial.judge, raw.openedAt)) return null;
      }
    } else if (raw.adjournedAt !== undefined || revision !== undefined || raw.summonsReceipt !== undefined) return null;
  }
  return t;
}

/** Une sauvegarde ne peut pas réécrire un tribunal d'une version future. */
export function tribunalVersionStatusV147(value: unknown): "absent" | "ok" | "future-version" | "invalid" {
  if (value === undefined || value === null) return "absent";
  if (!record(value)) return "invalid";
  if (typeof value.version === "number" && value.version > HONOR_TRIBUNAL_VERSION_V147) return "future-version";
  return normalizeHonorTribunalV147(value) ? "ok" : "invalid";
}

// ---------------------------------------------------------------------------
// Lecture du dossier
// ---------------------------------------------------------------------------

/** Pièces de l'accusation : traces de l'acte et témoins à charge. */
export function accusationCaseV147(i: InfractionRecordV147) {
  return {
    traces: i.traces.filter(t => t.shows === "act"),
    witnesses: i.witnesses.filter(w => w.role === "accuser" && w.account === "confirms-accusation"),
  };
}
/** Pièces que le joueur peut présenter : toutes celles que l'accusation n'utilise pas. */
export function defenseTraces(i: InfractionRecordV147): TribunalTraceV147[] {
  return i.traces.filter(t => t.shows !== "act");
}
/** Companions, pack members, and an initial accuser who now supports the player. */
export function callableWitnesses(i: InfractionRecordV147): TribunalWitnessV147[] {
  return i.witnesses.filter(w => w.role === "companion" || w.role === "pack" || w.account === "confirms-player");
}

function priorEstablishedCount(t: HonorTribunalV147, i: InfractionRecordV147): number {
  const index = t.infractions.findIndex(x => x.id === i.id);
  if (index < 0) return 0;
  return t.infractions.slice(0, index).filter(x => {
    if (x.kind !== i.kind || !x.verdictId) return false;
    const verdict = t.verdicts.find(v => v.id === x.verdictId && v.infractionId === x.id);
    return !!verdict && verdict.outcome !== "acquitted";
  }).length;
}

/** Gravité du barème pour ce dossier, répétition comprise. */
export function baseGravityV147(t: HonorTribunalV147, i: InfractionRecordV147): TribunalGravityV147 {
  const d = INFRACTION_BY_ID[i.kind];
  return d.repeatGravity && priorEstablishedCount(t, i) > 0 ? d.repeatGravity : d.gravity;
}

export interface TribunalDeliberationV147 {
  baseGravity: TribunalGravityV147;
  contraryShown: boolean; constraintShown: boolean; witnessConfirms: boolean;
  wellConducted: boolean; outcome: TribunalOutcomeV147; reduced: boolean; definitive: boolean;
  accusationItems: number;
  dismissed: number;
  autonomous: boolean;
}

/** Ce que le juge retient de ce qui a été montré. Pur : ne modifie rien. */
export function deliberateV147(t: HonorTribunalV147, trial: TribunalTrialV147): TribunalDeliberationV147 | null {
  const i = t.infractions.find(x => x.id === trial.infractionId);
  if (!i || trial.adjournedAt !== undefined) return null;
  const presented = i.traces.filter(tr => trial.presentedTraceIds.includes(tr.id));
  const called = i.witnesses.filter(w => trial.calledWitnessIds.includes(w.id));
  const baseGravity = baseGravityV147(t, i);
  const balance = tribunalEvidenceBalanceV147(i, presented);
  const contraryShown = balance.whole || balance.dismissed > 0;
  const autonomous = i.source?.owner === "earth-pack";
  const constraintShown = presented.some(tr => tr.shows === "constraint");
  const witnessConfirms = called.some(w => w.account === "confirms-player");
  // Interprétation : « Un procès bien mené (preuve d'une contrainte, témoin qui
  // confirme) » demande ici les deux éléments réunis.
  const wellConducted = constraintShown && witnessConfirms;
  const accusation = accusationCaseV147(i);
  // A companion's adverse account counts only after that witness actually spoke.
  // A young hunter's autonomous act does not establish an order from the Adjutant.
  // A focused denial removes only that observation and its copies.
  const accusationItems = autonomous || balance.whole ? 0 : balance.remaining.length + accusation.witnesses.length +
    called.filter(w => w.role !== "accuser" && w.account === "confirms-accusation").length;
  let outcome: TribunalOutcomeV147; let reduced = false;
  if (accusationItems === 0) {
    outcome = "acquitted";
  } else {
    let index = GRAVITY_ORDER.indexOf(baseGravity);
    // « peut faire descendre la peine d'un cran » ; le blâme est la peine la plus basse.
    if (wellConducted && index > 0) { index -= 1; reduced = true; }
    outcome = GRAVITY_ORDER[index];
  }
  // « une seconde faute rend l'exil définitif » (après la seule seconde chance).
  // Interprétation : une faute jugée au-delà du blâme.
  let definitive = false;
  if (t.secondChanceUsed && (outcome === "judgment" || outcome === "exile")) { outcome = "exile"; definitive = true; }
  return { baseGravity, contraryShown, constraintShown, witnessConfirms, wellConducted, outcome, reduced, definitive, accusationItems, dismissed: balance.dismissed, autonomous };
}

// ---------------------------------------------------------------------------
// Rang : gel et rang acquis
// ---------------------------------------------------------------------------

/** Rang affiché : gelé tant que la peine dure, jamais sous le rang acquis. */
export function effectiveRankV147(honorRank: RankId, t: HonorTribunalV147 | null | undefined): RankId {
  if (!t) return honorRank;
  if (t.freeze) return t.freeze.rankId;
  return t.rankFloor ? maxRank(honorRank, t.rankFloor) : honorRank;
}
/** Le gel (ou l'exil) bloque les épreuves de rang. */
export function rankTrialsBlockedV147(t: HonorTribunalV147 | null | undefined): boolean {
  return !!t && (t.freeze !== null || t.exile !== null);
}
/** Un gel judiciaire bloque les nouveaux rangs de la chronique et conserve les rangs acquis. */
export function tribunalBlocksChroniclePromotionV147(
  tribunal: HonorTribunalV147 | null | undefined,
  current: ChronicleRankId | null,
  next: ChronicleRankId | null,
): boolean {
  if (!rankTrialsBlockedV147(tribunal) || next === null) return false;
  return current === null || CHRONICLE_RANK_IDS.indexOf(next) > CHRONICLE_RANK_IDS.indexOf(current);
}

/** Un chasseur exilé déjà engagé dans l'amarrage doit pouvoir quitter le vaisseau. */
export function tribunalClanShipDepartureV147(status: ClanShipDockingStatus | undefined) {
  switch (status) {
    case "approach": return "cancel-approach";
    case "docked": return "undock";
    case "aboard": return "return-to-personal";
    default: return null;
  }
}

/** Exil : perte de l'accès à la cité et au navire de clan. */
export function tribunalAccessV147(t: HonorTribunalV147 | null | undefined): { city: boolean; clanShip: boolean } {
  const exiled = !!t?.exile;
  return { city: !exiled, clanShip: !exiled };
}

/** Preserve historical declarations without interpreting every new exile as Bad Blood. */
export function tribunalExileDeclarationV147(t: HonorTribunalV147 | null | undefined): "exiled" | "bad-blood" | null {
  return t?.exile ? t.exile.sanctionDeclaration ?? "bad-blood" : null;
}

export interface TribunalStatusV147 {
  pendingCount: number; trialOpen: boolean; trialAdjourned: boolean; frozen: boolean; exiled: boolean; definitiveExile: boolean;
  reparationPending: boolean; canSurrender: boolean; label: string;
}
export function tribunalStatusV147(t: HonorTribunalV147 | null | undefined): TribunalStatusV147 {
  const s = t ?? emptyHonorTribunalV147();
  const pendingCount = s.infractions.filter(i => !i.verdictId).length;
  const trialAdjourned = s.trial?.adjournedAt !== undefined;
  const exiled = !!s.exile, definitiveExile = !!s.exile?.definitive;
  const canSurrender = exiled && !definitiveExile && !s.exile!.surrendered && !s.secondChanceUsed;
  const exileLabel = tribunalExileDeclarationV147(s) === "bad-blood" ? "Exilé · déclaré Bad Blood" : "Exilé du clan";
  const label = definitiveExile ? `${exileLabel} · définitif` : exiled ? (s.exile!.surrendered ? `${exileLabel} · épreuve imposée en cours` : exileLabel)
    : s.freeze ? "Rang gelé · épreuve de réparation due" : trialAdjourned ? "Audience ajournée" : s.trial ? "Procès en cours" : pendingCount ? "Affaire en attente de procès" : "Aucune affaire";
  return { pendingCount, trialOpen: !!s.trial && !trialAdjourned, trialAdjourned, frozen: !!s.freeze, exiled, definitiveExile,
    reparationPending: !!s.reparation, canSurrender, label };
}

// ---------------------------------------------------------------------------
// Enregistrement d'une infraction
// ---------------------------------------------------------------------------

export interface RecordInfractionInputV147 {
  source?: TribunalSourceV147;
  kind: InfractionKindV147; jurisdiction: TribunalJurisdictionV147;
  witnesses: readonly TribunalWitnessV147[]; traces: readonly TribunalTraceV147[];
  recordedAt: string;
}

/** Ordinary campaign writes cannot erase or rewrite already recorded acts or verdicts. */
export function keepsTribunalDossierV147(
  previous: HonorTribunalV147 | null | undefined, requested: HonorTribunalV147 | null | undefined,
): boolean {
  if (!previous) return true;
  return previous.infractions.every(before => {
    const after = requested?.infractions.find(item => item.id === before.id);
    return !!after && (before.verdictId === null || after.verdictId === before.verdictId) &&
      JSON.stringify({ ...before, verdictId: null }) === JSON.stringify({ ...after, verdictId: null });
  }) && previous.verdicts.every(before => {
    const after = requested?.verdicts.find(item => item.id === before.id);
    return !!after && JSON.stringify(before) === JSON.stringify(after);
  });
}

/** Enregistre un acte réellement commis. Retourne null si l'entrée est invalide ou le registre plein. */
export function recordInfractionV147(value: HonorTribunalV147 | null | undefined, input: RecordInfractionInputV147):
    { tribunal: HonorTribunalV147; infractionId: string } | null {
  const t = clone(value ?? emptyHonorTribunalV147());
  if (!oneOf(input.kind, INFRACTION_KINDS_V147) || !oneOf(input.jurisdiction, ["internal", "inter-clan"] as const) || !isoOk(input.recordedAt)) return null;
  if (t.infractions.length >= MAX_INFRACTIONS) return null;
  const witnesses = input.witnesses.map(normalizeWitness), traces = input.traces.map(normalizeTrace);
  if (witnesses.some(w => !w) || traces.some(tr => !tr)) return null;
  const w = uniqueById(witnesses, MAX_WITNESSES), tr = uniqueById(traces, MAX_TRACES);
  if (w.length !== input.witnesses.length || tr.length !== input.traces.length) return null;
  // « Chaque infraction est enregistrée avec ses témoins et ses traces. »
  if (!w.length && !tr.length) return null;
  if (!validTribunalLinksV147(tr)) return null;
  const id = "inf-" + t.nextId++;
  const infraction: InfractionRecordV147 = {
    id, kind: input.kind, jurisdiction: input.jurisdiction, recordedAt: input.recordedAt, witnesses: w, traces: tr, verdictId: null,
  };
  if (input.source !== undefined) {
    const source = readTribunalSourceV147(input.source, infraction);
    if (!source) return null;
    infraction.source = source;
    if (t.infractions.some(other => sameTribunalEventV147(other, infraction))) return null;
  }
  t.infractions.push(infraction);
  return { tribunal: t, infractionId: id };
}

// ---------------------------------------------------------------------------
// Actions jouées
// ---------------------------------------------------------------------------

export type TribunalActionV147 =
  | TribunalRelayActionV147
  | { type: "open-received-trial"; infractionId: string; receipt: number }
  | { type: "open-trial"; infractionId: string }
  | { type: "hear-accusation" }
  | { type: "adjourn-trial" }
  | { type: "resume-trial" }
  | { type: "present-evidence"; traceId: string }
  | { type: "close-evidence" }
  | { type: "call-witness"; witnessId: string }
  | { type: "close-witnesses" }
  | { type: "hear-verdict" }
  | { type: "complete-reparation" }
  | { type: "surrender" };

/** Ce que l'action lit et écrit de la campagne, sans dépendre de save.ts. */
export interface TribunalContextV147 {
  ownerCreatedAt: string;
  missionProgress: SaveGame["missionProgress"];
  honor: number;
  /** Rang affiché au moment de l'action (déjà effectif). */
  rankId: RankId;
  /** Seuil d'honneur du rang en cours : l'exil retire « tout l'honneur du rang en cours ». */
  currentRankThreshold: number;
  missionsCompleted: number;
  declaration: JusticeDeclaration;
  now: string;
}
export interface TribunalActionResultV147 {
  tribunal: HonorTribunalV147; honor: number; declaration: JusticeDeclaration;
  ok: boolean; changed: boolean; message: string; verdict: TribunalVerdictV147 | null;
}

function clone(t: HonorTribunalV147): HonorTribunalV147 {
  return JSON.parse(JSON.stringify(t)) as HonorTribunalV147;
}

/**
 * Honneur retiré par une peine. Les montants sont ceux du barème (proposé) de la
 * bible. Interprétation : « tout l'honneur du rang en cours » = l'honneur
 * accumulé au-dessus du seuil du rang en cours ; l'exilé retombe à ce seuil.
 */
export function honorLossV147(outcome: TribunalOutcomeV147, accusationItems: number, honor: number, currentRankThreshold: number): number {
  const raw = outcome === "blame" ? BLAME_HONOR_LOSS_V147
    : outcome === "judgment" ? Math.min(JUDGMENT_HONOR_LOSS_RANGE_V147.max, Math.max(JUDGMENT_HONOR_LOSS_RANGE_V147.min, accusationItems * JUDGMENT_LOSS_PER_ACCUSATION_ITEM_V147))
    : outcome === "exile" ? Math.max(0, honor - Math.max(0, currentRankThreshold))
    : 0;
  return Math.max(0, Math.min(honor, raw));
}

export function applyTribunalActionV147(value: HonorTribunalV147 | null | undefined, action: TribunalActionV147, context: TribunalContextV147): TribunalActionResultV147 {
  const before = value ?? emptyHonorTribunalV147();
  const t = clone(before);
  let honor = Math.max(0, Math.trunc(context.honor));
  let declaration = context.declaration;
  let verdict: TribunalVerdictV147 | null = null;
  const reply = (ok: boolean, message: string): TribunalActionResultV147 => ({
    tribunal: ok ? t : before, honor: ok ? honor : context.honor, declaration: ok ? declaration : context.declaration,
    ok, changed: ok && (JSON.stringify(t) !== JSON.stringify(before) || honor !== context.honor || declaration !== context.declaration),
    message, verdict: ok ? verdict : null,
  });
  const trial = t.trial;
  const infraction = trial ? t.infractions.find(i => i.id === trial.infractionId) : undefined;
  if (t.relay && t.relay.ownerCreatedAt !== context.ownerCreatedAt)
    return reply(false, "Ce registre de remise appartient à une autre campagne.");
  if (trial?.adjournedAt !== undefined && action.type !== "resume-trial" && action.type !== "adjourn-trial" &&
      action.type !== "surrender" && action.type !== "complete-reparation")
    return reply(false, "L’audience est ajournée. Reprends-la avant de poursuivre le procès.");
  switch (action.type) {
    case "transmit-trace":
    case "destroy-relay": {
      if (trial) return reply(false, "Audience en cours. Les pièces ne peuvent plus être transmises pendant les débats.");
      if (t.exile?.definitive) return reply(false, "Le clan a clos le registre après ton exil définitif.");
      const relay = t.relay ?? { ownerCreatedAt: context.ownerCreatedAt, events: [] };
      const count = relay.events.length;
      const error = relayStepV147(relay, t.infractions.find(i => i.id === action.infractionId), action, context.now);
      if (error) return reply(false, error);
      if (relay.events.length === count)
        return reply(true, action.type === "destroy-relay" ? "Relais déjà détruit." : "Accusé déjà inscrit pour cet original et ce destinataire.");
      t.relay = relay;
      return reply(true, action.type === "destroy-relay"
        ? "Relais du dossier détruit. Les copies déjà reçues et les pièces locales sont conservées."
        : `Accusé n° ${relay.events.length} · ${JUDGE_LABELS_V147[action.judge]} a reçu cette pièce. Aucune autre autorité n’en reçoit copie.`);
    }
    case "open-received-trial":
    case "open-trial": {
      if (t.trial) return reply(false, "Un procès est déjà ouvert : il doit aller jusqu'au verdict.");
      if (t.exile?.definitive) return reply(false, "L'exil est définitif : le clan ne te juge plus.");
      const i = t.infractions.find(x => x.id === action.infractionId);
      if (!i || i.verdictId) return reply(false, "Aucune affaire en attente sous ce nom.");
      t.trial = { infractionId: i.id, judge: judgeForJurisdictionV147(i.jurisdiction), step: "accusation", presentedTraceIds: [], calledWitnessIds: [], openedAt: context.now };
      if (action.type === "open-received-trial") {
        if (!competentReceiptV147(t.relay, action.receipt, i.id, t.trial.judge, context.now))
          return reply(false, "Il faut un accusé de l’acte remis au juge compétent dans cette affaire.");
        t.trial.summonsReceipt = action.receipt;
      }
      return reply(true, `${JUDGE_LABELS_V147[t.trial.judge]} ouvre le procès : ${INFRACTION_BY_ID[i.kind].label}. L'accusation parle d'abord.`);
    }
    case "adjourn-trial": {
      if (!trial || !infraction) return reply(false, "Aucune audience à ajourner.");
      if (trial.adjournedAt !== undefined) return reply(true, "L’audience est déjà ajournée ; le dossier reste conservé.");
      if (!isoOk(context.now) || Date.parse(context.now) < Date.parse(trial.openedAt))
        return reply(false, "La date d’ajournement ne correspond pas à cette audience.");
      if ((trial.adjournmentRevision ?? 0) >= Number.MAX_SAFE_INTEGER - 1)
        return reply(false, "Le registre des ajournements de cette audience est plein.");
      trial.adjournmentRevision = (trial.adjournmentRevision ?? 0) + 1;
      trial.adjournedAt = context.now;
      return reply(true, "Audience ajournée. Les pièces et les témoignages déjà entendus restent conservés ; aucun verdict n’est prononcé.");
    }
    case "resume-trial": {
      if (!trial || !infraction || trial.adjournedAt === undefined) return reply(false, "Aucune audience ajournée à reprendre.");
      if (!isoOk(context.now) || Date.parse(context.now) < Date.parse(trial.adjournedAt))
        return reply(false, "La date de reprise précède l’ajournement.");
      trial.adjournmentRevision = (trial.adjournmentRevision ?? 0) + 1;
      delete trial.adjournedAt;
      return reply(true, "L’audience reprend à l’étape conservée, avec les pièces et les témoignages déjà entendus.");
    }
    case "hear-accusation": {
      if (!trial || !infraction || trial.step !== "accusation") return reply(false, "L'accusation n'a rien à présenter maintenant.");
      trial.step = "defense";
      const a = accusationCaseV147(infraction);
      return reply(true, `L'accusation présente ${a.traces.length} pièce(s) et ${a.witnesses.length} témoin(s). À toi de présenter tes preuves.`);
    }
    case "present-evidence": {
      if (!trial || !infraction || trial.step !== "defense") return reply(false, "Ce n'est pas le moment de présenter une preuve.");
      const trace = defenseTraces(infraction).find(tr => tr.id === action.traceId);
      if (!trace) return reply(false, "Cette pièce n'est pas au dossier de la défense.");
      if (trial.presentedTraceIds.includes(trace.id)) return reply(false, "Cette pièce a déjà été présentée.");
      trial.presentedTraceIds.push(trace.id);
      if (trace.refutes) {
        const target = infraction.traces.find(item => item.id === trace.refutes)!;
        return reply(true, `« ${trace.label} » réfute « ${target.label} ». Les autres éléments restent à examiner.`);
      }
      return reply(true, trace.shows === "contrary" ? `« ${trace.label} » contredit l'accusation.`
        : `« ${trace.label} » montre une contrainte au moment des faits.`);
    }
    case "close-evidence": {
      if (!trial || trial.step !== "defense") return reply(false, "Aucune présentation de preuves en cours.");
      trial.step = "witnesses";
      return reply(true, "Les preuves sont versées au dossier. Tu peux appeler tes témoins.");
    }
    case "call-witness": {
      if (!trial || !infraction || trial.step !== "witnesses") return reply(false, "Ce n'est pas le moment d'appeler un témoin.");
      const witness = callableWitnesses(infraction).find(w => w.id === action.witnessId);
      if (!witness) return reply(false, "Ce témoin ne peut pas être appelé par la défense.");
      if (trial.calledWitnessIds.includes(witness.id)) return reply(false, "Ce témoin a déjà parlé.");
      trial.calledWitnessIds.push(witness.id);
      return reply(true, witness.account === "confirms-player" ? `${witness.name} confirme ta version.` : `${witness.name} ne confirme pas ta version.`);
    }
    case "close-witnesses": {
      if (!trial || trial.step !== "witnesses") return reply(false, "Aucune audition de témoins en cours.");
      trial.step = "deliberation";
      return reply(true, `${JUDGE_LABELS_V147[trial.judge]} se retire pour trancher selon le barème et ce qui a été montré.`);
    }
    case "hear-verdict": {
      if (!trial || !infraction || trial.step !== "deliberation") return reply(false, "Le juge n'a pas encore tout entendu.");
      const d = deliberateV147(t, trial)!;
      const lost = honorLossV147(d.outcome, d.accusationItems, honor, context.currentRankThreshold);
      if (t.verdicts.length >= MAX_VERDICTS) return reply(false, "Le registre des verdicts est plein.");
      verdict = { id: "ver-" + t.nextId++, infractionId: infraction.id, judge: trial.judge, baseGravity: d.baseGravity,
        outcome: d.outcome, reduced: d.reduced, definitive: d.definitive, honorLost: lost, deliveredAt: context.now };
      t.verdicts.push(verdict); infraction.verdictId = verdict.id; t.trial = null;
      if (d.autonomous) return reply(true, "L’Unblooded a agi de sa propre initiative. Aucun ordre de frapper n’est établi contre toi. Le clan conserve le récit de cette sortie sans te sanctionner.");
      if (d.outcome === "acquitted") return reply(true, d.contraryShown
        ? "Preuve contraire présentée : l'acte n'est pas établi. Aucune peine."
        : "Aucune pièce ni aucun témoignage entendu ne soutient l'accusation. L'acte n'est pas établi : aucune peine.");
      honor -= lost;
      // A new conviction renews the pending trial. An accusation or acquittal
      // never erases a return or becomes another fault by itself.
      if (t.reparation) {
        t.reparation.orderedAt = context.now;
        t.reparation.hunt = null;
      }
      // « le rang acquis reste » : le rang du moment devient un plancher.
      t.rankFloor = t.rankFloor ? maxRank(t.rankFloor, context.rankId) : context.rankId;
      if (d.outcome === "blame") return reply(true, `Blâme : ${lost} points d'honneur perdus. Aucune autre peine.`);
      if (d.outcome === "judgment") {
        // Interprétation : un jugement rendu pendant un exil retire l'honneur mais
        // ne remplace ni le gel ni l'épreuve imposée de l'exil, déjà plus sévères.
        if (t.exile) return reply(true, `Jugement${d.reduced ? " (peine descendue d'un cran)" : ""} : ${lost} points d'honneur perdus. L'exil en cours tient déjà le rang gelé.`);
        t.freeze = { verdictId: verdict.id, rankId: context.rankId };
        t.reparation = { verdictId: verdict.id, kind: "reparation", missionsCompletedAtSentence: Math.max(0, Math.trunc(context.missionsCompleted)),
          orderedAt: context.now, hunt: null };
        return reply(true, `Jugement${d.reduced ? " (peine descendue d'un cran)" : ""} : ${lost} points d'honneur perdus, rang gelé jusqu'à l'épreuve de réparation. Le rang acquis reste.`);
      }
      // Exile and Bad Blood are separate consequences. Repeated theft, for example,
      // can end membership without inventing murder. A prior declaration stays in force.
      const previous = t.exile?.previousDeclaration ?? declaration;
      const sanctionDeclaration = tribunalExileDeclarationV147(t) === "bad-blood" || INFRACTION_BY_ID[infraction.kind].declaresBadBlood
        ? "bad-blood" : "exiled";
      t.exile = { verdictId: verdict.id, definitive: d.definitive, surrendered: false, previousDeclaration: previous, sanctionDeclaration };
      t.freeze = { verdictId: verdict.id, rankId: context.rankId };
      t.reparation = null;
      declaration = previous === "bad-blood" ? "bad-blood" : sanctionDeclaration;
      return reply(true, d.definitive
        ? `Seconde faute après la seconde chance : exil définitif. ${lost} points d'honneur perdus. Tes rangs restent écrits.${sanctionDeclaration === "bad-blood" ? " Le clan maintient la déclaration Bad Blood pour les faits établis." : " Cet exil ne déclare pas à lui seul un Bad Blood."}`
        : `Exil : ${lost} points d'honneur perdus (l'honneur du rang en cours). Tu perds l'accès à la cité et au navire de clan ; tes rangs restent écrits mais tu ne peux plus en gagner dans le clan.${sanctionDeclaration === "bad-blood" ? " Le clan te déclare Bad Blood pour cette faute grave établie au procès." : " Cet exil ne déclare pas à lui seul un Bad Blood."}`);
    }
    case "complete-reparation": {
      const r = t.reparation;
      if (!r) return reply(false, "Aucune épreuve n'est due.");
      if (!reparationReturnReadyV147(t, context.ownerCreatedAt, context.missionProgress, context.now))
        return reply(false, "Aucun retour recevable pour cette épreuve : pars en chasse après la peine, accomplis ses objectifs et ses consignes, puis reviens devant le tribunal.");
      t.reparation = null; t.freeze = null;
      if (r.kind === "imposed" && t.exile) {
        declaration = t.exile.previousDeclaration;
        t.exile = null; t.secondChanceUsed = true;
        return reply(true, "Épreuve imposée accomplie : tu reviens au clan. C'était ta seule seconde chance ; une seconde faute rendrait l'exil définitif.");
      }
      return reply(true, "Épreuve de réparation accomplie : le gel du rang est levé.");
    }
    case "surrender": {
      if (!t.exile) return reply(false, "Tu n'es pas exilé.");
      if (t.exile.definitive) return reply(false, "L'exil est définitif : aucune reddition n'est reçue.");
      if (t.secondChanceUsed) return reply(false, "La seule seconde chance a déjà été donnée.");
      if (t.exile.surrendered) return reply(false, "Ta reddition est déjà reçue ; l'épreuve imposée attend.");
      t.exile.surrendered = true;
      t.reparation = { verdictId: t.exile.verdictId, kind: "imposed", missionsCompletedAtSentence: Math.max(0, Math.trunc(context.missionsCompleted)),
        orderedAt: context.now, hunt: null };
      return reply(true, "Reddition reçue (JUST-09). Subis l'épreuve imposée pour revenir au clan.");
    }
    default: return reply(false, "Action inconnue du tribunal.");
  }
}

/**
 * Contenu de l'épreuve de réparation et de l'épreuve imposée : la bible ne le
 * fixe pas. Choix local du jeu : la prochaine chasse engagée après la peine,
 * accomplie avec ses consignes et son extraction, puis présentée au tribunal.
 */
export const REPARATION_TRIAL_RULE_V147 =
  "Engage une chasse après la peine. Accomplis ses objectifs, respecte les consignes annoncées au briefing et reviens présenter ton retour. Un échec ou un repli laisse l'épreuve ouverte.";
