import type { SaveGame } from "../types";
import { shipForId } from "../shipCatalogue";
import { shipReceiptV161 } from "./shipReceiptV161";
import { COMPANION_RESIDENCE_DEFINITIONS, companionHasRecruitment, inspectCompanionResidence } from "./companionResidence";
import { isResidentHoundIdV147, normalizeHuntingHoundsV147 } from "./huntingHoundsV147";
import { isAcolyteCandidateV1 } from "./acolyteProfilesV1";
import { inspectMobilityLedger } from "./mobility/ledger";
import { vehicleLiveryForV20 } from "./mobility/vehicleLiveryV20";
import { inspectMountsV153 } from "./mobility/mountsV153";
import { mobilityDefinition } from "./mobility/catalogue";
import { houseV149, normalizeResidenceV149 } from "./residenceV149";
import { inspectClanShipDocking } from "./clanShipDocking";
import { inspectClanShipOperations } from "./clanShipOperations";
import { inspectClanHullProject } from "./clanHullProjectV171";
import { tribunalAccessV147 } from "./honorTribunalV147";
import { galacticChronologyV1 } from "./galacticChronologyV1";
import { historicalYoungBloodV1 } from "./historicalYoungBloodsV1";
import { inspectExpeditionRoster } from "./planetInsertion";
import { acolyteBracerConditionV25 } from "./companionBracerV24";

/**
 * Read-only summary of EXISTING ownership and recruitment authorities.
 * This module NEVER creates a companion, hull, residence or new save owner.
 * The Clan Ship is a collective destination, NOT an additional owned hull.
 */
export const OWNERSHIP_KINDS_V1 = [
  "acolyte", "companion", "hound", "mount", "vehicle",
  "personal-ship", "clan-ship", "house",
] as const;
export type OwnershipKindV1 = typeof OWNERSHIP_KINDS_V1[number];
export interface OwnershipRowV1 {
  kind: OwnershipKindV1;
  id: string;
  name: string;
  state: string;
  location: string;
  right: "recruited" | "owned" | "residence" | "collective-access" | "inactive-agreement" | "memorial";
  source: string;
  provenance?: string;
  progress?: string;
}

const row = (kind: OwnershipKindV1, id: string, name: string, state: string,
  location: string, right: OwnershipRowV1["right"], source: string,
  provenance?: string, progress?: string): OwnershipRowV1 =>
  ({ kind, id, name, state, location, right, source,
    ...(provenance ? {provenance} : {}), ...(progress ? {progress} : {}) });

export function ownershipRegistryV1(save: SaveGame): readonly OwnershipRowV1[] {
  const result: OwnershipRowV1[] = [];
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const campaignYear = galacticChronologyV1(save).year;
  const fieldRoster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  // A forged or future companion ledger must not mint a human/animal recruit.
  if (residence.status === "valid" || residence.status === "absent") {
    for (const definition of COMPANION_RESIDENCE_DEFINITIONS) {
      // Resident hounds are shown from their dedicated animal ownership register.
      if (isResidentHoundIdV147(definition.id) || !companionHasRecruitment(save, definition.id)) continue;
      const member = residence.state?.members.find(entry => entry.id === definition.id);
      const kind = isAcolyteCandidateV1(definition.id) ? "acolyte" : "companion";
      const historical = historicalYoungBloodV1(definition.id);
      const departed = !!historical && campaignYear !== null && campaignYear >= historical.fateYear;
      const inactive = departed || member?.relation === "suspended";
      const fieldMember = fieldRoster?.members.find(entry => entry.id === definition.id);
      const state = departed ? "Archive de chasse · départ filmique enregistré"
        : member?.relation === "suspended" ? "Accord suspendu"
        : fieldMember?.availability === "missing" ? "Disparu en mission · récupération nécessaire"
        : fieldMember?.availability === "recovering" ? "Blessé · soins avant nouveau départ"
        : member?.deployment ? "En mission" : member?.installation ? "Quartier installé" : "En réserve";
      const location = member?.installation
        ? (member.installation.host.kind === "clan" ? "Clan Ship" : shipForId(member.installation.host.shipId).name)
        : "Réseau des compagnons";
      const contact = residence.state?.contacts.find(entry => entry.id === definition.id);
      const loyalty = residence.state?.loyalty?.find(entry => entry.id === definition.id);
      const bracer = residence.state?.bracersV24?.find(entry=>entry.memberId===definition.id);
      const provenance = definition.source === "clan" ? "Contrats de bord et accord du clan" :
        definition.source === "triad" ? "Recrutement de la triade" :
          contact?.proof ? "Accord après chasse " + contact.proof.missionId :
            "Accord reconnu, dossier à retrouver";
      result.push(row(kind, definition.id, definition.name, state, location,
        inactive ? "inactive-agreement" : "recruited", "companionResidence",
        provenance + (bracer ? " · brassard forgé CL"+bracer.clanId.slice(2)+
          " ("+bracer.materialUnits+" matériaux)" : ""),
        (loyalty ? "Loyauté " + loyalty.chapterIndex + "/6 · " + loyalty.status : "Loyauté non enregistrée")+
          (bracer ? " · brassard "+(bracer.worn?"porté":"rangé")+
            " · condition "+acolyteBracerConditionV25(bracer)+"/100"+
            (bracer.lastWearV25 ? " · usure dernière sortie "+bracer.lastWearV25.loss : "") : "")));
    }
  }

  const hounds = normalizeHuntingHoundsV147(save.houndsV147);
  for (const hound of hounds.hounds) {
    const state = hound.condition === "dead" ? "Tombé · mémoire conservée" :
      hound.condition === "wounded" ? "Blessé · soins au chenil" :
      hound.id === hounds.activeHoundId ? "Sélectionné pour la chasse" : "Disponible";
    result.push(row("hound", hound.id, hound.name, state,
      "Chenil des Pisteurs · CITY-28", hound.condition === "dead" ? "memorial" : "owned",
      "huntingHoundsV147",
      "Identité source " + (hound.catalogueId ?? "inconnue") +
        " · voie d'obtention non conservée par V147",
      "Lien " + hound.bond + "/100" +
        (hound.forgeHarnessV18
          ? " · harnais " + hound.forgeHarnessV18.clanId + " +" +
            hound.forgeHarnessV18.healthBonus + " PV de chasse" : "")));
  }

  const mounts = inspectMountsV153(save.mountsV153, save.createdAt);
  if (mounts.status === "valid") for (const mount of mounts.state!.mounts) {
    const name = mobilityDefinition(mount.id)?.name ?? mount.id;
    const state = mount.injury >= 50 ? "Blessé · entraînement suspendu" :
      mount.fatigue >= 80 ? "Épuisé · repos nécessaire" : "Adopté · lien " + mount.bond + "/100";
    result.push(row("mount", mount.id, name, state, "Écurie / aire des convois", "owned", "mountsV153",
      mount.proof.kind === "tournament" ? "Tournoi et épreuve enregistrés" :
        "Épreuves de confiance et adoption enregistrées",
      "Lien " + mount.bond + "/100 · fatigue " + mount.fatigue + "/100 · séances " + mount.sessions +
        (mount.saddleForgeV19 ? " · selle " + mount.saddleForgeV19.clanId +
          " fatigue -" + mount.saddleForgeV19.fatigueReduction + "/exercice" : "")));
  }

  const machines = inspectMobilityLedger(save.mobilityV1, save.createdAt);
  if (machines.status === "valid") for (const machine of machines.state!.owned) {
    const name = mobilityDefinition(machine.id)?.name ?? machine.id;
    const deployed = machines.state?.active?.modelId === machine.id &&
      !machines.state.active.loaned && !machines.state.active.chassisIdV21;
    const state = deployed ? "En sortie" : machine.condition < 25 || machine.energy < 10
      ? "Entretien nécessaire" : "Au garage";
    const origin = machine.acquiredBy === "purchase" ? "Achat enregistré aux Forges" :
      machine.id === "clan_hoverbike" && machines.state?.serpentHuntRewardV1?.fulfillment === "granted-bike"
        ? "Récompense unique de Sevrak" :
      machine.id === "scout_grav_sled" ? "Remise de formation" :
      machine.id === "sand_skimmer" ? "Mission des dunes et trophée" :
      machine.id === "trophy_carrier" ? "Salle des trophées agrandie" :
        "Récompense de quête, source détaillée non conservée";
    const coolingReceipt = machine.id === "clan_hoverbike" && !!machines.state?.forgeCoolingRewardV1;
    const wreck=machines.state?.wreckSalvageV22;
    const wreckInstalled=!!wreck?.installation && wreck.installation.modelId===machine.id &&
      wreck.installation.chassisIdV21===null;
    const paint = vehicleLiveryForV20(machine);
    result.push(row("vehicle", machine.id, name, state, "Garage des Forges", "owned", "mobilityV1",
      origin + (coolingReceipt ? " · échangeur récupéré à la livraison" : "") +
        (wreckInstalled ? " · récupération du ravin V22 · pièce de blindage reforgée" : "") +
        (machine.liveryV20 ? " · peinture atelier V20" : ""),
      "Modules " + Object.values(machine.upgrades).reduce((sum,n) => sum + n,0) +
        "/12 · état " + Math.round(machine.condition) + "%" +
        (machine.liveryV20 ? " · Peinture V20 : coque " + (paint.body??"origine") +
          ", carénage " + (paint.trim??"origine") + ", feux " + (paint.signal??"origine") : "")));
  }

  // Additional paid machines remain in the SAME native ledger, distinct from
  // both a loan and the one-off quest/recruitment grant of the model.
  if(machines.status==="valid")for(const chassis of machines.state!.chassisV21?.entries??[]){
    const definition=mobilityDefinition(chassis.id);
    const deployed=machines.state?.active?.chassisIdV21===chassis.chassisIdV21;
    const state=deployed?"En sortie":chassis.condition<25||chassis.energy<10
      ?"Entretien nécessaire":"Au garage";
    const paint=vehicleLiveryForV20(chassis);
    const wreckInstalled=machines.state?.wreckSalvageV22?.installation?.chassisIdV21===chassis.chassisIdV21 &&
      machines.state.wreckSalvageV22.installation.modelId===chassis.id;
    result.push(row("vehicle",chassis.chassisIdV21,
      (definition?.name??chassis.id)+" · "+chassis.chassisIdV21,
      state,"Garage des Forges","owned","mobilityV1.chassisV21",
      "Achat de châssis V21 · "+chassis.purchaseCostV21+
      " Marques · reçu rev. "+chassis.purchaseRevisionV21+
      (wreckInstalled?" · récupération du ravin V22 · pièce de blindage reforgée":""),
      "Modules "+Object.values(chassis.upgrades).reduce((sum,n)=>sum+n,0)+
      "/12 · état "+Math.round(chassis.condition)+"% · réserve "+Math.round(chassis.energy)+
      "% · distance "+Math.round(chassis.distance)+
      (chassis.liveryV20?" · peinture "+(paint.body??"origine"):"")));
  }

  // This is a separate, legally recommissioned ordinary chassis — not the
  // equipment of a known Yautja, nor a film/NECA/faction prize.
  const recovery=machines.status==="valid"?machines.state?.derelictV23:undefined;
  if(recovery?.commissioned){
    const commissioned=recovery.commissioned, vehicle=commissioned.vehicle;
    const active=machines.state?.active?.chassisIdV21===vehicle.chassisIdV21;
    const state=active?"En sortie":vehicle.condition<25||vehicle.energy<10
      ?"Immobilisé · réparations nécessaires":"Au garage";
    result.push(row("vehicle",vehicle.chassisIdV21,
      (mobilityDefinition(vehicle.id)?.name??vehicle.id)+" · carcasse rapatriée",
      state,"Garage des Forges","owned","mobilityV1.derelictV23",
      "Rapatriement autorisé V23 · maître des Forges · trophée témoin "+
      recovery.proofTrophyId+" · sortie "+commissioned.runId+
      " · restauration "+commissioned.restorationMarks+" Marques"+
      (recovery.recovered?.towIntegrityV24===undefined?"":
        " · attelage "+Math.round(recovery.recovered.towIntegrityV24)+"%"),
      "Modules "+Object.values(vehicle.upgrades).reduce((sum,n)=>sum+n,0)+
      "/12 · état "+Math.round(vehicle.condition)+"% · réserve "+Math.round(vehicle.energy)+
      "% · distance "+Math.round(vehicle.distance)+
      (vehicle.liveryV20?" · livrée V20 enregistrée":"")));
  }

  const ownedShip = shipReceiptV161(save);
  if (ownedShip.status === "owned" && ownedShip.receipt) {
    result.push(row("personal-ship", ownedShip.receipt.instanceId,
      shipForId(ownedShip.receipt.shipId).name, "Droits confirmés",
      "Chantier naval / hangar personnel", "owned", "shipAcquisitionV89",
      "Remise des droits et entrée au chantier V89/V161",
      "Coque personnelle " + ownedShip.receipt.instanceId));
  }

  // A Clan Ship remains a collective vessel: docking/mandate grant access or
  // service, never property of the player or an invented fleet purchase.
  const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt);
  const ops = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
  const hull = inspectClanHullProject(save.clanHullProjectV171, save.createdAt);
  if (docking.status === "valid" && tribunalAccessV147(save.tribunalV147).clanShip) {
    result.push(row("clan-ship", "avp-clan-mothership", "Clan Ship · vaisseau collectif",
      ops.state?.mandateAccepted ? "Mandat de service confirmé" :
        hull.state?.pledge ? "Projet de coque en consultation" : "Accès au vaisseau du clan",
      "Vaisseau-mère de clan", "collective-access", "clanShipDocking",
      "Accès collectif, non propriété privée",
      "Contrats de bord : " + (ops.state?.completedContracts.length ?? 0)));
  }

  const houses = normalizeResidenceV149(save.residenceV149);
  if (houses) for (const id of houses.rights) {
    const house = houseV149(id);
    if (!house) continue;
    result.push(row("house", house.id, house.title,
      houses.activeResidenceId === id ? "Résidence active" : "Droit local acquis",
      house.regionId, "residence", "residenceV149",
      "Droit local après mission de seuil : " + house.mission.title,
      "Respect local : " + (houses.respect[house.communityId] ?? 0) + "/100"));
  }

  // The result is a view, not a way to mutate any of these systems.
  return result;
}

export const ownershipCountV1 = (rows: readonly OwnershipRowV1[], kind: OwnershipKindV1) =>
  rows.filter(entry => entry.kind === kind).length;
