import type { SaveGame } from "../game/types";
import { CLAN_SHIP_INTERIOR_METRICS, type ClanShipSupportFacilityObservationV2 } from "../game/systems/clanShipInterior";
import { tribunalAccessV147 } from "../game/systems/honorTribunalV147";
import { campaignFieldSupplyAccessV3 } from "../game/fieldSupplyCampaignV3";
import { unlockedHuntSupportKindsV2 } from "../game/huntSupportCampaignV2";
import { equipProducedArsenal } from "../game/producedArsenal";
import { applyFieldSupplyRestockV3, initializeFieldSupplyV3, type FieldSupplyRestockCommandV3 } from "../game/systems/fieldSupplyV3";
import {
  applyHuntSupportFacilityV2, createHuntSupportFacilitiesV2, stepHuntSupportFacilityV2, type HuntSupportFacilityCommandV2,
} from "../game/systems/huntSupportFacilitiesV2";

// Seed only the temporary Clan Ship owner. Unlocking the catalogue in /dev
// must not grant the legacy roster and a full case before the first visit.
export function prepareDevSupportFacilities(save: SaveGame): SaveGame {
  const { state } = initializeFieldSupplyV3(undefined, campaignFieldSupplyAccessV3(save));
  if (!state) throw new Error("Impossible de préparer la mallette de l’essai.");
  return {
    ...save,
    supportFacilitiesV2: createHuntSupportFacilitiesV2(save.createdAt),
    fieldSupplyV3: { ...state, supplies: { "wolf-trace-syringe": 0, "wolf-cleaner": 0 } },
  };
}

// Rendering consumes only React's immutable snapshot. The owner supplies the
// current save (or null for a suspended session) when each event arrives.
export function devSupportView(view: SaveGame) {
  if (!view.supportFacilitiesV2 || !view.fieldSupplyV3) return undefined;
  return {
    temporarySession: true,
    state: view.supportFacilitiesV2,
    clanMarks: view.profile.clanMarks,
    unlockedKinds: unlockedHuntSupportKindsV2(view),
    fieldSupplies: {
      ...campaignFieldSupplyAccessV3(view),
      state: view.fieldSupplyV3,
      clanMarks: view.profile.clanMarks,
      equippedGearIds: view.loadout.gearIds,
    },
  };
}

type Publish = (next: SaveGame) => void;
const unavailable = { ok: false, message: "Reviens au poste dans l’essai actif pour continuer." };

function atPost(save: SaveGame | null, observation: ClanShipSupportFacilityObservationV2): save is SaveGame {
  if (!save || !observation.active || !observation.accessible || !Number.isFinite(observation.ownerDistancePx) ||
      observation.ownerDistancePx < 0 || observation.ownerDistancePx > CLAN_SHIP_INTERIOR_METRICS.interactionReach) return false;
  return observation.ownerCreatedAt === save.createdAt && tribunalAccessV147(save.tribunalV147).clanShip &&
    save.clanShipDocking?.status === "aboard" && save.clanShipDocking.roomId === observation.roomId &&
    !save.planetArrival && !save.planetArrivalRun && !save.spaceBoardingResumeV4 && !save.reserveHuntV1?.active &&
    !save.supportFacilitiesV2?.activeSortie && !save.fieldSupplyV3?.activeSortie;
}

export function actDevSupport(save: SaveGame | null, publish: Publish, command: HuntSupportFacilityCommandV2,
  observation: ClanShipSupportFacilityObservationV2) {
  if (!atPost(save, observation) || !save.supportFacilitiesV2) return unavailable;
  const result = applyHuntSupportFacilityV2(save.supportFacilitiesV2, command,
    { ...observation, paused: false, unlockedKinds: unlockedHuntSupportKindsV2(save) }, save.profile.clanMarks);
  if (!result.ok) return result;
  let next = save;
  if (command.type === "assign" && command.kind) {
    const equipped = equipProducedArsenal(save, command.kind);
    if (!equipped.ok) return { ok: false, message: "Vérifie tes déblocages et ta capacité d’emport avant d’équiper ce modèle." };
    next = equipped.save;
  }
  publish({ ...next, profile: { ...next.profile, clanMarks: result.clanMarks }, supportFacilitiesV2: result.state });
  return result;
}

export function advanceDevSupport(save: SaveGame | null, publish: Publish, seconds: number,
  observation: ClanShipSupportFacilityObservationV2) {
  if (!atPost(save, observation) || !save.supportFacilitiesV2?.operation || !Number.isFinite(seconds) || seconds <= 0) return;
  const state = stepHuntSupportFacilityV2(save.supportFacilitiesV2, Math.min(seconds, CLAN_SHIP_INTERIOR_METRICS.maxFrameSeconds),
    { ...observation, paused: false, unlockedKinds: unlockedHuntSupportKindsV2(save) });
  if (state !== save.supportFacilitiesV2) publish({ ...save, supportFacilitiesV2: state });
}

export function restockDevSupplies(save: SaveGame | null, publish: Publish, command: FieldSupplyRestockCommandV3,
  observation: ClanShipSupportFacilityObservationV2) {
  if (!atPost(save, observation) || !save.fieldSupplyV3 || observation.kind !== "drone-bay") return unavailable;
  const result = applyFieldSupplyRestockV3(save.fieldSupplyV3, command,
    { ...campaignFieldSupplyAccessV3(save), ...observation, paused: false, huntActive: false }, save.profile.clanMarks);
  if (result.ok) publish({ ...save, profile: { ...save.profile, clanMarks: result.clanMarks }, fieldSupplyV3: result.state });
  return result;
}
