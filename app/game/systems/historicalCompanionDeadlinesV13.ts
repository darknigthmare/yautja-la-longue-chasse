import type { MissionId, SaveGame } from "../types";
import { galacticChronologyV1, GALACTIC_CHRONOLOGY_STAGES_V1,
  HISTORICAL_FILM_FATES_V1 } from "./galacticChronologyV1";
import { inspectCompanionResidence } from "./companionResidence";
import { inspectExpeditionRoster } from "./planetInsertion";
import { companionLoyaltyContractV1, LOYALTY_CHAPTERS_COUNT_V1 } from "./companionLoyaltyContractsV1";
import { historicalFarewellScriptV1, historicalFarewellWindowV1 } from "./historicalFarewellsV1";

/**
 * V13: a read-only, source-aware preparation board for historical companions.
 * No grant, recruitment, year change, quest completion, or receipt is written.
 * The only real clock is the existing V159 completed-arrival chronology.
 */
export type HistoricalCompanionDeadlineStateV13 =
  "active" | "contact" | "suspended" | "pending-reconciliation" | "archived" | "deceased";
export interface HistoricalCompanionDeadlineV13 {
  id: string;
  name: string;
  film: string;
  fateYear: number;
  successorId: string;
  state: HistoricalCompanionDeadlineStateV13;
  /** Number of actual mainline V159 arrivals before the proposed film threshold. */
  arrivalsRemaining: number;
  nextArrivalCrossesThreshold: boolean;
  /** Caution level for player planning, without changing the film's fate. */
  priority:"imminent"|"nearby"|"later"|"past-due";
  inFieldRoster:boolean;
  paidBerth:boolean;
  nextAction:string;
  loyaltyCompleted: number;
  loyaltyTotal: number;
  loyaltyPendingDebrief: boolean;
  loyaltyEnding: "pledged" | "independent" | null;
  farewellCompleted: number;
  farewellTotal: number;
  farewellAvailable: boolean;
  nextHunt: {
    questId: string;
    missionId: MissionId;
    title: string;
    requiredScore: number;
    requiredScans: number;
  } | null;
}

export type HistoricalCompanionDeadlinesV13 = {
  status: "ready" | "pre-space" | "invalid-save";
  currentYear: number | null;
  /** Empty is meaningful only when status is ready. */
  entries: HistoricalCompanionDeadlineV13[];
};

type HistoryReadV13 = Pick<SaveGame,
  "createdAt" | "spaceRoutesV159" | "companionResidence" | "expeditionRoster">;

/**
 * Do not treat a film name in the codex as an owned or recruited NPC.
 * The result shows ONLY accepted contacts, real recruits or service archives.
 * Suspended persons are visible but never advertised as active fighters.
 */
export function historicalCompanionDeadlinesV13(save: HistoryReadV13):
  HistoricalCompanionDeadlinesV13 {
  const clock = galacticChronologyV1(save);
  if (clock.status === "invalid-route")
    return { status: "invalid-save", currentYear: null, entries: [] };
  if (clock.status !== "mainline" || clock.year === null)
    return { status: "pre-space", currentYear: null, entries: [] };

  const residents = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
  if (["future-version", "invalid-save"].includes(residents.status) ||
      ["future-version", "invalid-save"].includes(roster.status))
    return { status: "invalid-save", currentYear: clock.year, entries: [] };

  const entries: HistoricalCompanionDeadlineV13[] = [];
  for (const fate of HISTORICAL_FILM_FATES_V1) {
    const member = residents.state?.members.find(entry => entry.id === fate.id);
    const partner = roster.state?.members.find(entry => entry.id === fate.id);
    const contact = residents.state?.contacts.find(entry => entry.id === fate.id);
    if (!member && !partner && contact?.stage !== "accepted" &&
        contact?.stage !== "recruited") continue;

    // Old imported campaigns can have crossed the year without ever
    // applying the atomic departure patch; do not claim they are archived.
    const pendingDeparture = !!partner || !!(member &&
      (member.relation !== "suspended" || member.assignment || member.installation ||
       member.refit || member.deployment)) || contact?.stage === "accepted";
    const state: HistoricalCompanionDeadlineStateV13 =
      partner?.availability === "dead" ? "deceased" :
      clock.year >= fate.fateYear ? pendingDeparture ? "pending-reconciliation" : "archived" :
      (member?.relation === "active" || !!partner) ? "active" :
      contact?.stage === "accepted" ? "contact" : "suspended";
    const threshold = GALACTIC_CHRONOLOGY_STAGES_V1.find(stage =>
      stage.year >= fate.fateYear);
    // The stage is authored in the same proposed chronology as the warning.
    const arrivalsRemaining = state === "deceased" || state === "archived" || state === "pending-reconciliation" ? 0 :
      Math.max(0, (threshold?.minArrivalSequence ?? clock.completedVoyageSequence) -
        clock.completedVoyageSequence);
    const story = residents.state?.loyalty?.find(arc => arc.id === fate.id);
    const contract = companionLoyaltyContractV1(fate.id);
    const complete = story?.chapterIndex ?? 0;
    const ending = story?.status === "pledged" || story?.status === "independent"
      ? story.status : null;
    const farewellScript=historicalFarewellScriptV1(fate.id);
    const farewell=residents.state?.historicalFarewellsV1?.find(item=>item.id===fate.id);
    const farewellCompleted=farewell?.choiceIds.length??0;
    const farewellTotal=farewellScript?.steps.length??0;
    const farewellAvailable=state!=="deceased" && !!farewellScript &&
      historicalFarewellWindowV1(save,farewellScript.id).available;
    const step = state === "active" && !ending ?
      contract?.chapters[complete] : undefined;
    const priority:HistoricalCompanionDeadlineV13["priority"]=
      state==="pending-reconciliation"?"past-due":
      state==="deceased"||state==="archived"||state==="suspended"?"later":
      arrivalsRemaining===1?"imminent":arrivalsRemaining<=3?"nearby":"later";
    const nextAction=state==="deceased"
      ? "Mort consignée dans cette campagne. Ses rapports et ses engagements restent conservés ; aucun nouveau départ n'est attendu."
      : state==="pending-reconciliation"
      ? "Dossier ancien à réconcilier : aucun nouveau chapitre n'est jouable."
      : state==="archived"
        ? "Rapports et serments conservés dans les archives."
      : state==="suspended"
        ? "Allié indisponible : vérifie son poste et ses obligations avant une nouvelle chasse."
      : state==="contact"
        ? "Terminer la reconnaissance et les décisions personnelles avant le départ historique."
      : story?.status==="awaiting-debrief"
        ? "Revenir aux archives pour conclure le chapitre déjà accompli."
      : ending==="pledged"
        ? farewellAvailable && farewellCompleted<farewellTotal
          ? "Serment terminé : rejoindre les archives pour les adieux personnels avant le prochain seuil."
          : "Serment terminé. Préparer son départ sans emprunter ses armes historiques."
      : ending==="independent"
        ? "Respecter son autonomie et conserver le dossier de loyauté."
      : step
        ? "Chasse personnelle suivante : "+step.title+" — "+step.missionId
        : "Commencer l'histoire de loyauté aux archives du clan.";
    entries.push({
      id: fate.id, name: fate.sourceCharacter, film: fate.film,
      fateYear: fate.fateYear, successorId: fate.successorId,
      state, arrivalsRemaining,priority, nextAction,
      inFieldRoster:!!partner && state!=="deceased",
      paidBerth:!!(member?.installation||member?.refit?.stage==="funded"),
      nextArrivalCrossesThreshold:
        (state === "active" || state === "contact") && arrivalsRemaining === 1,
      loyaltyCompleted: complete,
      loyaltyTotal: contract ? LOYALTY_CHAPTERS_COUNT_V1 : 0,
      loyaltyPendingDebrief: state === "active" && story?.status === "awaiting-debrief",
      loyaltyEnding: ending,
      farewellCompleted, farewellTotal, farewellAvailable,
      nextHunt: step ? {
        questId: step.questId, missionId: step.missionId, title: step.title,
        requiredScore: step.requiredScore, requiredScans: step.requiredScans,
      } : null,
    });
  }
  return { status: "ready", currentYear: clock.year, entries };
}
