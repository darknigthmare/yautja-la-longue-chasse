/** Campaign contracts for a physical boarding. Every returned patch is a draft:
 * the owner writes it atomically with the native checkpoint or spatial result. */
import type { MissionResult, SaveGame } from "../types";
import { prepareCampaignHuntSupportV2, readCampaignHuntSupportFlightV2,
  settleCampaignHuntSupportV2 } from "../huntSupportCampaignV2";
import { prepareCampaignFieldSupplyV3, readCampaignFieldSupplyFlightV3,
  settleCampaignFieldSupplyV3 } from "../fieldSupplyCampaignV3";
import { cloneHuntScoutV1 } from "./huntScoutV1";
import { cloneHuntSupportFlightConfigurationV2, recordHuntSupportSortieV2, restoreHuntSupportFacilitiesV2,
  type HuntSupportFlightConfigurationV2 } from "./huntSupportFacilitiesV2";
import { cloneFieldSupplyFlightV3 } from "./fieldSupplyV3";
import { createIntegratedShipBoardingV14 } from "./shipBoardingLayoutV14";
import { inspectShipBoardingNativeResumeV14, type BoardingNativeConfigurationV14,
  type ShipBoardingNativeResumeV14 } from "./shipBoardingNativeResumeV14";
import type { ShipBoardingResumeContactV4 } from "./shipBoardingResumeV4";
import type { ShipBoardingResultV1 } from "./shipBoardingV1";

export type BoardingSupportCampaignSaveV14 = Pick<SaveGame, "createdAt" | "inventory" | "loadout" | "appearance" |
  "settings" | "supportFacilitiesV2" | "fieldSupplyV3" | "spaceBoardingResumeV4">;
export type BoardingSupportPatchV14 = Partial<Pick<SaveGame, "supportFacilitiesV2" | "fieldSupplyV3">>;
export type BoardingSupportConfigurationV14 = Pick<BoardingNativeConfigurationV14, "supportSortieV2" | "fieldSupplyFlightV3">;
/** Sidecar from the live terminal MissionResult. It is not a second result or
 * a reward-bearing field in the historical spatial journal. */
export type BoardingNativeTerminalSupportsV14 = Pick<MissionResult, "supportSortieV2" | "fieldSupplyV3" | "biomaskCampaignV2" | "biomaskRuntimeV1">;
export interface BoardingSupportMutationV14 {
  ok: boolean; patch: BoardingSupportPatchV14; message: string;
}
export interface BoardingSupportDepartureV14 extends BoardingSupportMutationV14 {
  configuration: BoardingSupportConfigurationV14; legacy: boolean;
}
const reject = (message: string): BoardingSupportMutationV14 => ({ ok: false, patch: {}, message });
const sameContact = (left: ShipBoardingResumeContactV4, right: ShipBoardingResumeContactV4) =>
  left.tripId === right.tripId && left.contactId === right.contactId && left.routeId === right.routeId &&
  left.atLeg === right.atLeg && left.shipClassId === right.shipClassId && left.seed === right.seed;
const runId = (contact: ShipBoardingResumeContactV4) => `boarding-v6:${contact.tripId}:${contact.contactId}`;
const missionId = (contact: ShipBoardingResumeContactV4) => createIntegratedShipBoardingV14({
  direction: "attack", shipClassId: contact.shipClassId, seed: contact.seed, approach: "assault",
}).mission.id;
const hasContracts = (config: BoardingSupportConfigurationV14) =>
  config.supportSortieV2 !== undefined || config.fieldSupplyFlightV3 !== undefined;
function legacyResume(save: BoardingSupportCampaignSaveV14, contact: ShipBoardingResumeContactV4): boolean {
  const old = save.spaceBoardingResumeV4;
  return !!old && sameContact(old, contact) && old.ownerCreatedAt === save.createdAt &&
    (old.version !== 3 || !hasContracts(old.configuration));
}

/** Reading a briefing never reserves inventory. Keep configuration only in the
 * mounted host; commit() below recomputes and verifies the same draft at the
 * first successful native checkpoint. A cancelled briefing writes nothing. */
export function prepareBoardingSupportDepartureV14(save: BoardingSupportCampaignSaveV14,
  contact: ShipBoardingResumeContactV4): BoardingSupportDepartureV14 {
  if (legacyResume(save, contact)) return { ok: true, patch: {}, configuration: {}, legacy: true,
    message: "Cette reprise conserve sa dotation historique jusqu’à sa clôture." };
  if (save.supportFacilitiesV2 !== undefined && !restoreHuntSupportFacilitiesV2(save.supportFacilitiesV2, save.createdAt))
    return { ...reject("Le registre des soutiens est illisible."), configuration: {}, legacy: false };
  const run = runId(contact), mission = missionId(contact);
  const active = save.supportFacilitiesV2?.activeSortie;
  let supportFlight: HuntSupportFlightConfigurationV2 | null;
  let supportState = save.supportFacilitiesV2;
  if (active) {
    supportFlight = cloneHuntSupportFlightConfigurationV2({ version: 2, lease: active.lease,
      scoutsV1: active.lease.kind && active.initial ? { [active.lease.kind]: cloneHuntScoutV1(active.initial) } : {} });
    const checked = readCampaignHuntSupportFlightV2(save, { supportSortieV2: supportFlight });
    if (!checked.ok || active.lease.runId !== run || active.lease.missionId !== mission)
      return { ...reject(checked.message || "Une autre sortie possède les soutiens."), configuration: {}, legacy: false };
  } else {
    const support = prepareCampaignHuntSupportV2(save, run, mission);
    if (!support.ok || !support.state || !support.flight)
      return { ...reject(support.message), configuration: {}, legacy: false };
    supportFlight = support.flight; supportState = support.state;
  }
  const activeSupply = save.fieldSupplyV3?.activeSortie;
  const supplies = activeSupply ? { ...readCampaignFieldSupplyFlightV3(save, { fieldSupplyFlightV3: activeSupply }),
    state: save.fieldSupplyV3 } : prepareCampaignFieldSupplyV3(save, run, mission);
  if (!supplies.ok || !supplies.state || !supplies.flight || supplies.flight.lease.runId !== run || supplies.flight.lease.missionId !== mission)
    return { ...reject(supplies.message || "Une autre sortie possède ces consommables."), configuration: {}, legacy: false };
  return { ok: true, legacy: false,
    configuration: { supportSortieV2: cloneHuntSupportFlightConfigurationV2(supportFlight),
      fieldSupplyFlightV3: cloneFieldSupplyFlightV3(supplies.flight) },
    patch: { supportFacilitiesV2: supportState, fieldSupplyV3: supplies.state },
    message: "Dotation réelle préparée ; elle sera réservée avec le premier point de reprise." };
}

/** No field stock is deducted twice and no scout is re-created on an autosave.
 * The result belongs in the SAME write as `spaceBoardingResumeV4: nextResume`. */
export function commitBoardingSupportCheckpointV14(save: BoardingSupportCampaignSaveV14,
  contact: ShipBoardingResumeContactV4, configuration: BoardingNativeConfigurationV14,
  nextResume: ShipBoardingNativeResumeV14): BoardingSupportMutationV14 {
  if (!sameContact(contact, nextResume) || nextResume.ownerCreatedAt !== save.createdAt ||
    JSON.stringify(configuration) !== JSON.stringify(nextResume.configuration) ||
    inspectShipBoardingNativeResumeV14(nextResume, save.createdAt).status !== "valid")
    return reject("Le point de reprise des soutiens ne correspond pas à cet abordage.");
  if (!hasContracts(configuration)) return legacyResume(save, contact)
    ? { ok: true, patch: {}, message: "Dotation historique conservée." }
    : reject("Le nouveau départ nécessite ses contrats de soutien et de consommables.");
  const prepared = prepareBoardingSupportDepartureV14(save, contact);
  if (!prepared.ok || prepared.legacy) return reject(prepared.message);
  const draft = { ...save, ...prepared.patch };
  const support = readCampaignHuntSupportFlightV2(draft, configuration);
  const supplies = readCampaignFieldSupplyFlightV3(draft, configuration);
  if (!support.ok || !support.flight || !supplies.ok || !supplies.flight ||
      support.flight.lease.runId !== runId(contact) || supplies.flight.lease.runId !== runId(contact))
    return reject(!support.ok ? support.message : !supplies.ok ? supplies.message : "La dotation de cet abordage est absente.");
  // The frozen inspector checks checkpoint leases and reserves against these
  // exact seeds. Recording uses the actual native scout and its monotone clock.
  const checkpoint = nextResume.nativeV14.snapshot.checkpoint as unknown as {
    player: { weaponMechanics?: { scoutsV1?: HuntSupportFlightConfigurationV2["scoutsV1"] } };
  };
  const kind = support.flight.lease.kind;
  const scout = kind ? checkpoint.player.weaponMechanics?.scoutsV1?.[kind] ?? null : null;
  const recorded = recordHuntSupportSortieV2(draft.supportFacilitiesV2!, support.flight.lease, scout);
  if (!recorded.ok) return reject(recorded.message);
  return { ok: true, patch: { supportFacilitiesV2: recorded.state, fieldSupplyV3: draft.fieldSupplyV3 },
    message: "Soutiens, dotation et point de reprise prêts pour la même écriture." };
}

/** Terminal reports come directly from the live Canvas and remain available
 * for a failed-write retry. No outcome is inferred from a missing report. */
export function settleBoardingSupportV14(save: BoardingSupportCampaignSaveV14,
  contact: ShipBoardingResumeContactV4, configuration: BoardingNativeConfigurationV14,
  result: ShipBoardingResultV1, reports?: BoardingNativeTerminalSupportsV14): BoardingSupportMutationV14 {
  if (!hasContracts(configuration)) return !reports?.supportSortieV2 && !reports?.fieldSupplyV3
    ? { ok: true, patch: {}, message: "Clôture de la dotation historique." }
    : reject("Ce rapport n’appartient pas à une dotation historique.");
  if (!configuration.supportSortieV2 || !configuration.fieldSupplyFlightV3 ||
      configuration.supportSortieV2.lease.runId !== runId(contact) ||
      configuration.fieldSupplyFlightV3.lease.runId !== runId(contact)) return reject("Le contrat vise un autre abordage.");
  const previous = save.spaceBoardingResumeV4;
  if (previous?.version === 3 && sameContact(previous, contact)) {
    if (JSON.stringify(previous.configuration) !== JSON.stringify(configuration))
      return reject("La dotation finale ne correspond pas au point de reprise enregistré.");
    const slots = (previous.nativeV14.snapshot.checkpoint as unknown as {
      arsenal: { slots: { gearId: string; charges: number }[] };
    }).arsenal.slots;
    if (reports?.fieldSupplyV3?.slots.some(slot => slots[slot.slotIndex]?.gearId !== slot.gearId ||
      slot.charges > slots[slot.slotIndex].charges)) return reject("Le rapport ne peut restituer une dose déjà dépensée.");
  }
  const mission = missionId(contact);
  const outcome = result.outcome === "lost" ? "failed" : result.outcome === "withdrawn" ? "abandoned" : "success";
  const terminal = { missionId: mission, outcome, ...reports } as Pick<MissionResult,
    "missionId" | "outcome" | "supportSortieV2" | "fieldSupplyV3">;
  const support = settleCampaignHuntSupportV2(save, configuration, terminal);
  const supplies = settleCampaignFieldSupplyV3(save, configuration, terminal);
  if (!support.ok || !supplies.ok) return reject(!support.ok ? support.message : supplies.message);
  return { ok: true, patch: { ...(support.state ? { supportFacilitiesV2: support.state } : {}),
    ...(supplies.state ? { fieldSupplyV3: supplies.state } : {}) }, message: "Réserves réellement rapportées conservées." };
}
