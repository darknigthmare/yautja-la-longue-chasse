import type { MissionId } from "../types";
import { isAcolyteCandidateV1, type AcolyteCandidateIdV1 } from "./acolyteProfilesV1";
import { validCompanionMasteryReceiptV22, type CompanionMasteryReceiptV22 } from "./companionMasteryV22";

/**
 * V23 — ACTUAL workshop station and authoring bridge for the TWO original cadets.
 * These are interactive tactical drills at the existing physical training room,
 * not fabricated animation sprites, standalone sparring maps or social promotions.
 * A completed original-Yautja field extraction funds ONE drill, never a Marks
 * purchase or a duplicated XP payout.
 */
export const CADET_DRILL_V23_LIMIT = 128;
export const CADET_DRILL_V23_FATIGUE_CAP = 60;
export const CADET_DRILL_V23_FATIGUE_GAIN = 30;
export const CADET_DRILL_V23_RECOVERY_PER_HUNT = 15;

export type CadetDrillSpecialtyV23 = "tracking" | "rear-guard";
export interface CadetDrillChoiceV23 {
  id: string;
  label: string;
  accepted: boolean;
  response: string;
}
export interface CadetDrillStageV23 {
  id: string;
  title: string;
  description: string;
  choices: readonly CadetDrillChoiceV23[];
}
export interface CadetDrillProgramV23 {
  id: AcolyteCandidateIdV1;
  title: string;
  specialty: CadetDrillSpecialtyV23;
  mentorRole: string;
  stages: readonly CadetDrillStageV23[];
}

export const CADET_DRILL_PROGRAMS_V23: readonly CadetDrillProgramV23[] = [
  {
    id: "cadet-sable",
    title: "Saar-Kesh · La piste et le vivant",
    specialty: "tracking",
    mentorRole: "Pisteur Blooded, mentor joueur",
    stages: [
      { id: "false-trail", title: "Éviter la fausse piste",
        description: "Le simulateur montre deux empreintes et une silhouette blessée. La seconde piste croise une zone dangereuse.",
        choices: [
          { id: "scan-and-mark", label: "Relever les traces et marquer le passage dangereux", accepted: true,
            response: "La marque évite de conduire les alliés dans le piège ; la poursuite peut continuer." },
          { id: "rush-unknown", label: "Courir vers la silhouette sans vérifier", accepted: false,
            response: "Le jeune chasseur perd le passage et déclenche l'alarme. Recommencer le relevé." },
        ] },
      { id: "blind-approach", title: "Rejoindre sans trahir la position",
        description: "Une proie artificielle s'éloigne près d'un écran opaque. Un allié est dans la ligne de tir.",
        choices: [
          { id: "reposition", label: "Changer d'angle, garder l'allié hors de la trajectoire", accepted: true,
            response: "L'angle devient sûr et le groupe reste dissimulé." },
          { id: "blind-fire", label: "Tirer sans visibilité à travers l'écran", accepted: false,
            response: "Tir interdit : cible non identifiée et allié exposé." },
        ] },
      { id: "return-path", title: "Préparer l'extraction",
        description: "La cible virtuelle échappe au capteur, mais la route de repli se referme.",
        choices: [
          { id: "secure-return", label: "Signaler un chemin sûr et ramener les chasseurs", accepted: true,
            response: "Saar-Kesh conclut l'exercice par un retour contrôlé. La discipline du pisteur progresse." },
          { id: "abandon-team", label: "Poursuivre la proie en laissant l'équipe", accepted: false,
            response: "L'exercice s'arrête : la proie ne justifie pas l'abandon gratuit du clan." },
        ] },
    ],
  },
  {
    id: "cadet-cendre",
    title: "Vrakh-Sen · Tenir la dernière porte",
    specialty: "rear-guard",
    mentorRole: "Garde Blooded, mentor joueur",
    stages: [
      { id: "guard-sector", title: "Couloir et champs de tir",
        description: "Deux silhouettes traversent l'arc du simulateur : l'une est un partenaire, l'autre une menace identifiée.",
        choices: [
          { id: "confirm-hostile", label: "Identifier la menace avant d'ouvrir l'arc défensif", accepted: true,
            response: "Vrakh-Sen choisit une défense contrôlée et ne vise pas le partenaire." },
          { id: "shoot-both", label: "Tirer indistinctement dans le couloir", accepted: false,
            response: "Refus : le code n'autorise pas de sacrifier l'allié pour un score." },
        ] },
      { id: "wounded-retreat", title: "Protéger l'allié à terre",
        description: "Un cadet simulé tombe devant une porte. La menace progresse et le sas est proche.",
        choices: [
          { id: "hold-while-evac", label: "Maintenir la couverture pendant la récupération du blessé", accepted: true,
            response: "Le passage est contenu et le blessé peut être évacué." },
          { id: "trophy-first", label: "Déserter le couloir pour achever le trophée", accepted: false,
            response: "La défense échoue : le clan perd son couloir." },
        ] },
      { id: "pressure-seal", title: "La fermeture du sas",
        description: "Un exercice de pression signale une cloison prête à céder ; le groupe franchit l'ouverture.",
        choices: [
          { id: "count-and-seal", label: "Compter les alliés puis verrouiller après leur passage", accepted: true,
            response: "Les trois silhouettes sont à l'abri. Vrakh-Sen termine son rite d'arrière-garde." },
          { id: "seal-early", label: "Fermer immédiatement en laissant le troisième chasseur dehors", accepted: false,
            response: "Fermeture prématurée refusée : la cohésion de l'escouade prime." },
        ] },
    ],
  },
];

export const cadetDrillProgramV23 = (id: unknown) =>
  CADET_DRILL_PROGRAMS_V23.find(program => program.id === id);
export const isCadetDrillV23 = (id: unknown): id is AcolyteCandidateIdV1 =>
  isAcolyteCandidateV1(id) && !!cadetDrillProgramV23(id);

export interface CadetDrillProofV23 {
  missionId: MissionId;
  encounterRun: number;
  runId: string;
}
export interface CadetDrillReceiptV23 {
  proof: CadetDrillProofV23;
  choiceIds: string[];
  mentorId: "player";
  completedAt: string;
}
export interface CadetDrillSessionV23 {
  proof: CadetDrillProofV23;
  site: "personal" | "clan";
  shipId: string;
  choiceIds: string[];
  mentorId: "player";
}
export interface CadetTrainingRecordV23 {
  id: AcolyteCandidateIdV1;
  completed: CadetDrillReceiptV23[];
  active: CadetDrillSessionV23 | null;
  fatigue: number;
  /** No arbitrary earned XP: a completed drill conveys a specific bounded
   * discipline technique; the V22 hunt XP is separately earned in the field. */
}

const plain = (obj: unknown): obj is Record<string, unknown> =>
  !!obj && typeof obj === "object" && !Array.isArray(obj) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(obj)) &&
  Reflect.ownKeys(obj).every(k => typeof k === "string" &&
    Object.getOwnPropertyDescriptor(obj, k)?.enumerable &&
    "value" in Object.getOwnPropertyDescriptor(obj, k)!);
const exact = (obj: Record<string, unknown>, fields: readonly string[]) =>
  Reflect.ownKeys(obj).length === fields.length && fields.every(field => Object.hasOwn(obj, field));
const safeCount = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
const safeText = (t: unknown) => typeof t === "string" && t.length >= 1 && t.length <= 160 &&
  t.trim() === t && !/[\x00-\x1f\x7f]/.test(t);
const validProof = (proof: unknown): proof is CadetDrillProofV23 =>
  plain(proof) && exact(proof, ["missionId", "encounterRun", "runId"]) &&
  safeText(proof.missionId) && safeCount(proof.encounterRun) && safeText(proof.runId);
const sameProof = (a: CadetDrillProofV23, b: CadetDrillProofV23) =>
  a.missionId === b.missionId && a.encounterRun === b.encounterRun && a.runId === b.runId;

export function cadetTrainingProofAvailableV23(
  earnedField: readonly CompanionMasteryReceiptV22[], training: CadetTrainingRecordV23 | null | undefined,
): CadetDrillProofV23 | null {
  for (const receipt of earnedField) {
    if (!validCompanionMasteryReceiptV22(receipt)) continue;
    const proof = { missionId: receipt.missionId, encounterRun: receipt.encounterRun, runId: receipt.runId };
    if ((training?.completed ?? []).some(row => sameProof(row.proof, proof)) ||
        training?.active && sameProof(training.active.proof, proof)) continue;
    return proof;
  }
  return null;
}

function acceptedChoices(program: CadetDrillProgramV23, choices: readonly string[]) {
  return choices.every((choice, index) =>
    !!program.stages[index]?.choices.find(item => item.id === choice && item.accepted));
}

export function validCadetTrainingRecordV23(raw: unknown): raw is CadetTrainingRecordV23 {
  if (!plain(raw) || !exact(raw, ["id", "completed", "active", "fatigue"]) ||
      !isCadetDrillV23(raw.id) || !Array.isArray(raw.completed) ||
      raw.completed.length > CADET_DRILL_V23_LIMIT || !safeCount(raw.fatigue) ||
      Number(raw.fatigue) > CADET_DRILL_V23_FATIGUE_CAP) return false;
  const program = cadetDrillProgramV23(raw.id)!;
  const used = new Set<string>();
  for (const receipt of raw.completed) {
    if (!plain(receipt) || !exact(receipt, ["proof", "choiceIds", "mentorId", "completedAt"]) ||
        !validProof(receipt.proof) || receipt.mentorId !== "player" ||
        !safeText(receipt.completedAt) || Number.isNaN(Date.parse(receipt.completedAt as string)) ||
        !Array.isArray(receipt.choiceIds) || receipt.choiceIds.length !== program.stages.length ||
        !receipt.choiceIds.every(safeText) || !acceptedChoices(program, receipt.choiceIds))
      return false;
    const key = receipt.proof.missionId + ":" + receipt.proof.encounterRun;
    if (used.has(key)) return false;
    used.add(key);
  }
  if (raw.active !== null) {
    const active = raw.active;
    if (!plain(active) || !exact(active, ["proof", "site", "shipId", "choiceIds", "mentorId"]) ||
        !validProof(active.proof) || !["personal", "clan"].includes(String(active.site)) ||
        !safeText(active.shipId) || active.mentorId !== "player" ||
        !Array.isArray(active.choiceIds) || active.choiceIds.length >= program.stages.length ||
        !active.choiceIds.every(safeText) || !acceptedChoices(program, active.choiceIds) ||
        used.has(active.proof.missionId + ":" + active.proof.encounterRun)) return false;
  }
  return true;
}

export const cadetTrainingRecordForV23 = (
  state: { trainingV23?: readonly CadetTrainingRecordV23[] } | null | undefined, id: string,
) => state?.trainingV23?.find(record => record.id === id) ?? null;

/** Training does NOT confer an Elder rank, a new weapon or a second attack
 * tree. One 3-stage completion unlocks a specific EXISTING escort behavior. */
export function cadetTrainingDoctrineV23(
  record: CadetTrainingRecordV23 | null | undefined,
): CadetDrillSpecialtyV23 | null {
  if (!record || !validCadetTrainingRecordV23(record) || record.completed.length === 0)
    return null;
  return cadetDrillProgramV23(record.id)?.specialty ?? null;
}

export function cadetTrainingRecoverAfterHuntV23(record: CadetTrainingRecordV23) {
  return { ...record, fatigue: Math.max(0, record.fatigue - CADET_DRILL_V23_RECOVERY_PER_HUNT) };
}
