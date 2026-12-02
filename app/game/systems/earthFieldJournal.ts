import {
  advanceEarthField, createEarthFieldView, readEarthFieldCommand,
  type EarthFieldCommand, type EarthFieldContract, type EarthFieldRank, type EarthFieldView,
} from "./earthFieldContracts";
import {
  advanceEarthArgos, createEarthArgosJournal, EARTH_ARGOS_CONTRACT_ID, earthArgosRemainingGear,
  readEarthArgosAction, startEarthArgosEscape, type EarthArgosJournal, type EarthArgosOrder,
} from "./earthArgosEscape";
import { ADJUTANT_FIELD_CONTRACTS } from "./earthFieldAdjutant";
import { BLOODED_FIELD_CONTRACTS } from "./earthFieldBlooded";
import { EARTH_FIELD_ARGOS_DUEL, ELDER_FIELD_CONTRACTS } from "./earthFieldElder";
import { ELITE_FIELD_CONTRACTS } from "./earthFieldElite";
import { THAR_KESH_SIGHTING } from "./earthFieldTharKesh";
import { EARTH_FIELD_HUNT_CONTRACTS } from "./earthFieldHunts";
import { EARTH_FICHE_HUNT_CONTRACTS_V208 } from "./earthFieldHuntsFichesV208";

export const EARTH_FIELD_CONTRACTS: readonly EarthFieldContract[] = [
  ...BLOODED_FIELD_CONTRACTS, ...ADJUTANT_FIELD_CONTRACTS, ...ELITE_FIELD_CONTRACTS, THAR_KESH_SIGHTING, ...ELDER_FIELD_CONTRACTS,
];
const contracts = new Map([...EARTH_FIELD_CONTRACTS, ...EARTH_FIELD_HUNT_CONTRACTS, ...EARTH_FICHE_HUNT_CONTRACTS_V208].map(contract => [contract.id, contract]));
export const EARTH_FIELD_ROUTES = Array.from(contracts.values(), contract =>
  contract.id === EARTH_ARGOS_CONTRACT_ID ? EARTH_FIELD_ARGOS_DUEL : contract);
export const earthFieldContract = (id: string, argosDuel = false) =>
  id === EARTH_ARGOS_CONTRACT_ID && argosDuel ? EARTH_FIELD_ARGOS_DUEL : contracts.get(id) ?? null;
type FieldVisit = { contractId: string; view: EarthFieldView; currentHuntRules?: true };
export type EarthFieldJournal = {
  active: FieldVisit | null;
  last: FieldVisit | null;
  archives: Record<string, EarthFieldView>;
  indice: number;
  argos: EarthArgosJournal;
};
export type EarthFieldOrder =
  | { kind: "field-prepare"; contractId: string; argosCapture?: true; argosDuel?: true; currentHuntRules?: true }
  | EarthArgosOrder
  | { kind: "field-act"; command: EarthFieldCommand };
export type EarthFieldAdmission = {
  rank: EarthFieldRank;
  era: "E1" | "E3" | "E4";
};
export const BLOODED_FIELD_ADMISSION: EarthFieldAdmission = { rank: "blooded", era: "E1" };
const rankSequence: readonly EarthFieldRank[] = ["blooded", "adjutant", "elite", "elder"];
const eraSequence: readonly EarthFieldAdmission["era"][] = ["E1", "E3", "E4"];
const rankLabels: Record<EarthFieldRank, string> = { blooded: "Blooded", adjutant: "Adjutant", elite: "Elite", elder: "Elder" };

export const createEarthFieldJournal = (): EarthFieldJournal => ({ active: null, last: null, archives: {}, indice: 0, argos: createEarthArgosJournal() });
export const isEarthFieldOrder = (order: { kind: string }): order is EarthFieldOrder =>
  order.kind === "field-prepare" || order.kind === "field-act" || order.kind === "field-argos";

export function usesCurrentEarthHuntRules(contractId: string): boolean {
  return contractId === "T-CT-04A-chasse" || contractId === "T-CT-17C" || contractId === "T-CT-20B";
}

export function stampEarthFieldHuntRules<T extends { kind: string; contractId?: string } | null>(order: T): T {
  if (order?.kind !== "field-prepare" || !order.contractId || !usesCurrentEarthHuntRules(order.contractId)) return order;
  return { ...order, currentHuntRules: true };
}

export function readEarthFieldOrder(raw: Record<string, unknown>): EarthFieldOrder | null {
  if (raw.kind === "field-prepare" && typeof raw.contractId === "string" && earthFieldContract(raw.contractId)) {
    if (raw.argosCapture !== undefined && (raw.argosCapture !== true || raw.contractId !== EARTH_ARGOS_CONTRACT_ID)) return null;
    if (raw.argosDuel !== undefined && (raw.argosDuel !== true || raw.argosCapture !== true)) return null;
    if (raw.currentHuntRules !== undefined && (raw.currentHuntRules !== true || !usesCurrentEarthHuntRules(raw.contractId))) return null;
    return {
      kind: "field-prepare", contractId: raw.contractId,
      ...(raw.argosCapture === true ? { argosCapture: true as const } : {}),
      ...(raw.argosDuel === true ? { argosDuel: true as const } : {}),
      ...(raw.currentHuntRules === true ? { currentHuntRules: true as const } : {}),
    };
  }
  if (raw.kind === "field-argos") {
    const action = readEarthArgosAction(raw.action);
    return action ? { kind: "field-argos", action } : null;
  }
  if (raw.kind === "field-act") {
    const command = readEarthFieldCommand(raw.command);
    return command ? { kind: "field-act", command } : null;
  }
  return null;
}

export function earthFieldAdmissionBlocker(contract: EarthFieldContract, admission: EarthFieldAdmission): string | null {
  if (rankSequence.indexOf(admission.rank) < rankSequence.indexOf(contract.rank)) return "Rang requis · " + rankLabels[contract.rank];
  if (contract.era && eraSequence.indexOf(admission.era) < eraSequence.indexOf(contract.era)) {
    return "La chronique doit attester l’ellipse " + contract.era + ".";
  }
  return null;
}

export function earthFieldProgressBlocker(
  journal: EarthFieldJournal, contract: EarthFieldContract, priorSurveys: readonly string[], legacyStrandAdmission = false,
): string | null {
  if (journal.active || journal.argos.operation) return "Une autre sortie est déjà engagée.";
  if (contract.id === EARTH_ARGOS_CONTRACT_ID && earthArgosRemainingGear(journal.argos.report).length) {
    return "Récupère d’abord la technologie retenue dans la base ARGOS.";
  }
  if (journal.archives[contract.id]) return "Le débrief a déjà été consigné.";
  if (contract.prerequisite && !journal.archives[contract.prerequisite] && !priorSurveys.includes(contract.prerequisite)) {
    return "Archive d’abord " + contract.prerequisite + ".";
  }
  if (contract.requiresChoice) {
    const { contractId, goalId, choiceIds } = contract.requiresChoice;
    let choice = journal.archives[contractId]?.choices[goalId];
    if (!legacyStrandAdmission && contractId === "T-CT-17A" && goalId === "strand") {
      const duel = journal.archives["T-CT-17A-chasse"]?.hunt?.phase;
      if (duel === "honored") choice = "honore";
      if (duel === "secured") return "Le crâne de Strand figure au débrief de la chasse.";
    }
    if (!choice || !choiceIds.includes(choice)) return "Le débrief de " + contractId + " doit porter l’issue requise.";
  }
  if (contract.requiresDiscretion === "counter-hunt" && journal.indice < 80) {
    return "Les transmissions enregistrées n’ont pas déclenché de contre-chasse (Indice 80).";
  }
  if (contract.requiresDiscretion === "never-exposed" && journal.indice >= 40) {
    return "Cette piste exige que l’Indice soit toujours resté inférieur à 40.";
  }
  return null;
}

export function advanceEarthFieldJournal(
  journal: EarthFieldJournal, order: EarthFieldOrder, priorSurveys: readonly string[], replay = false,
): EarthFieldJournal | null {
  if (order.kind === "field-argos") {
    if (journal.active) return null;
    const argos = advanceEarthArgos(journal.argos, order.action);
    return argos ? { ...journal, argos } : null;
  }
  if (journal.argos.operation) return null;
  if (order.kind === "field-prepare") {
    const contract = earthFieldContract(order.contractId, order.argosDuel);
    if (!contract || earthFieldProgressBlocker(journal, contract, priorSurveys, replay && !order.currentHuntRules)) return null;
    const active: FieldVisit = { contractId: contract.id, view: createEarthFieldView(contract, order.argosCapture) };
    if (order.currentHuntRules && contract.id === "T-CT-04A-chasse") active.currentHuntRules = true;
    return { ...journal, active };
  }
  if (!journal.active) return null;
  const { contractId, view } = journal.active;
  let contract = earthFieldContract(contractId, view.argosDuel);
  if (!contract) return null;
  // Earlier Carver journals could close the duel after his surrender.
  if (replay && !journal.active.currentHuntRules && contract.hunt?.duel?.surrenderRequired &&
      order.command.kind === "hunt-act" && order.command.action === "finish") {
    contract = { ...contract, hunt: { ...contract.hunt, duel: { ...contract.hunt.duel, surrenderRequired: false } } };
  }
  const next = advanceEarthField(contract, view, order.command);
  if (!next) return null;
  const indice = Math.min(100, journal.indice + (next.exposure - view.exposure) * 8);
  const visit = { ...journal.active, view: next };
  if (next.stage === "captured") {
    return { ...journal, active: null, last: visit, indice, argos: startEarthArgosEscape(journal.argos, next.turn) };
  }
  if (next.stage === "archived") {
    return { ...journal, active: null, last: visit, indice, archives: { ...journal.archives, [contractId]: next } };
  }
  if (next.stage === "withdrawn") return { ...journal, active: null, last: visit, indice };
  return { ...journal, active: visit, indice };
}
