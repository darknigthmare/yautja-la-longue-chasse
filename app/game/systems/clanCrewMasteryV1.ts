import type { SaveGame } from "../types";
import { CLAN_SHIP_RECRUITS, inspectClanShipOperations, type ClanShipNpcId } from "./clanShipOperations";
import { availableClanResidenceCrew, inspectCompanionResidence } from "./companionResidence";
import { loyaltyCooperationLevelV1 } from "./companionLoyaltyContractsV1";

/** V1 read-only professional development: four VERIFIABLE service milestones,
 * not 4 dialog clicks, not paid XP, and not a new personnel owner register.
 * Noncombat crew gain no imaginary expedition field statistics. */
export interface ClanCrewProfessionalProfileV1 {
  id: ClanShipNpcId;
  name: string;
  role: string;
  specialty: string;
  sourceContractIds: readonly string[];
  contractsCompleted: boolean;
  recruited: boolean;
  stationed: boolean;
  circleConfirmed: boolean;
  /** Stage 0..4, independently of biological rank or combat XP. */
  serviceStage: 0 | 1 | 2 | 3 | 4;
  confirmedLoyaltyStage: number | null;
  effectOnlyIfStationed: string;
  nextStep: string;
}

export function clanCrewProfessionalProfilesV1(save: SaveGame): readonly ClanCrewProfessionalProfileV1[] {
  const inspected = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
  const ops = inspected.status === "valid" ? inspected.state : null;
  const resident = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const loyalty = resident.status === "valid" ? resident.state?.loyalty ?? [] : [];
  const staffed = new Set(availableClanResidenceCrew(save));
  return CLAN_SHIP_RECRUITS.map(npc => {
    const recruited = !!ops?.recruitedNpcIds.includes(npc.id);
    const contractsCompleted = npc.requiredContractIds.every(id =>
      !!ops?.completedContracts.some(receipt => receipt.contractId === id));
    const stationed = recruited && staffed.has(npc.id);
    const circleConfirmed = !!ops?.circleConfirmed && stationed;
    const serviceStage = (
      circleConfirmed ? 4 : stationed ? 3 : recruited ? 2 : contractsCompleted ? 1 : 0
    ) as 0 | 1 | 2 | 3 | 4;
    const arc = loyalty.find(entry => entry.id === npc.id);
    const nextStep = !contractsCompleted ? "Accomplir les contrats réels : " + npc.requiredContractIds.join(", ")
      : !recruited ? "Recevoir son accord individuel dans le Clan Ship"
      : !stationed ? "Rétablir son poste actif et sa présence à bord"
      : !circleConfirmed ? "Faire reconnaître le cercle des chasseurs par le conseil"
      : "Profession reconnue dans le cercle, service disponible tant que le poste reste actif";
    return {
      id: npc.id, name: npc.name, role: npc.role, specialty: npc.spaceCrewRole,
      sourceContractIds: npc.requiredContractIds, contractsCompleted, recruited, stationed, circleConfirmed,
      serviceStage,
      confirmedLoyaltyStage: arc ? loyaltyCooperationLevelV1(arc) : null,
      effectOnlyIfStationed: npc.effect,
      nextStep,
    };
  });
}
