import type { SaveGame } from "../types";
import type { AcquisitionProgressionProfileV1, AcquisitionWayEntryV1 } from "./acquisitionProgressionV1";
import { COMPANION_RESIDENCE_DEFINITIONS, inspectCompanionResidence, companionHasRecruitment } from "./companionResidence";
import { rareHuntCompanionProfileV1, rareHuntCompanionGateV1 } from "./rareHuntCompanionsV1";
import { knownYoungBloodProfileV1, knownYoungBloodGateV1 } from "./knownYoungBloodCompanionsV1";
import { historicalYoungBloodV1, historicalYoungBloodGateV1 } from "./historicalYoungBloodsV1";
import { galacticChronologyV1 } from "./galacticChronologyV1";
import { HOUND_KENNEL_ADOPTION_PRICE_V147 } from "./houndKennelV147";
import { HOUNDS_MAX_V147, isFutureHuntingHoundsV147, normalizeHuntingHoundsV147 } from "./huntingHoundsV147";
import { inspectMobilityLedger, mobilityCampaignEligible, mobilitySerpentHuntOffer,
  mobilitySandSkimmerProof, mobilityTrophyHallOffer, SERPENT_HUNT_BIKE_V1,
  TROPHY_HALL_REFIT_MARKS } from "./mobility/ledger";
import { mobilityDefinition, mobilityRankIndex, SAND_SKIMMER_MODEL, TROPHY_CARRIER_MODEL } from "./mobility/catalogue";
import { inspectMountsV153 } from "./mobility/mountsV153";
import { normalizeResidenceV149, isFutureResidenceV149, houseV149, rankAtLeastV149 } from "./residenceV149";
import { inspectClanShipOperations, CLAN_SHIP_RECRUITS } from "./clanShipOperations";
import { inspectClanShipDocking } from "./clanShipDocking";
import { shipReceiptV161 } from "./shipReceiptV161";
import { SHIP_ACQUISITION_BINDING_V89, shipAcquisitionEligibleV89 } from "./shipAcquisitionV89";
import { tribunalAccessV147 } from "./honorTribunalV147";

/**
 * Non-mutating preflight for the 15 acquisition routes of V1.
 *
 * "needs-location" is INTENTIONAL: the catalogue is not the physical kennel,
 * vendor, quarter, property, terminal, or shipyard. This function NEVER says
 * an item can be purchased right now; the original authority must still
 * authorize and commit each receipt atomically.
 */
export type AcquisitionGateStateV2 =
  | "acquired" | "needs-location" | "blocked" | "in-progress"
  | "not-implemented" | "not-property" | "unverifiable";

export interface AcquisitionGateV2 {
  state: AcquisitionGateStateV2;
  label: string;
  reasons: readonly string[];
  /** No action or payment is performed here. */
  canClaimHere: false;
}
const gate = (state: AcquisitionGateStateV2, ...reasons: string[]): AcquisitionGateV2 => ({
  state, label: {
    acquired:"Déjà inscrit", "needs-location":"Prérequis connus, vérifier le lieu",
    blocked:"Conditions manquantes", "in-progress":"Parcours en cours",
    "not-implemented":"À produire", "not-property":"Ce n'est pas une propriété",
    unverifiable:"Sauvegarde ou source à vérifier",
  }[state], reasons, canClaimHere:false,
});
const badSave = (status: string) => status === "future-version" || status === "invalid-save";

export function acquisitionReadinessV2(
  save: SaveGame, entry: AcquisitionProgressionProfileV1, route: AcquisitionWayEntryV1,
): AcquisitionGateV2 {
  if (route.status === "design-only") return gate("not-implemented",
    "Cette méthode est documentée mais ne possède pas encore de transaction, quête ou lieu jouable.");
  if (route.status === "non-ownership") return gate("not-property",
    "Prêt, service, référence ou accord social : aucun droit de propriété transféré.");
  if (route.status !== "runtime") return gate("unverifiable", "Type de voie inconnu.");

  // Inspect only the owner register for the selected kind. The catalogue
  // contains hundreds of models and most routes are informational.
  if (entry.kind === "acolyte" || entry.kind === "companion") {
    const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
    if (badSave(residence.status)) return gate("unverifiable",
      "Registre des compagnons incompatible : protéger la sauvegarde avant toute décision.");
    const definition = COMPANION_RESIDENCE_DEFINITIONS.find(def => def.id === entry.id);
    const member = residence.state?.members.find(item => item.id === entry.id);
    const historical = historicalYoungBloodV1(entry.id);
    const year = historical ? galacticChronologyV1(save).year : null;
    if (historical && year === null) return gate("unverifiable",
      "L'époque galactique n'est pas établie par des voyages achevés : ne pas activer un contrat historique depuis une archive orpheline.");
    if (historical && year !== null && year >= historical.fateYear) return gate("blocked",
      "La période du film est atteinte : cet invité a quitté les chasses du joueur. Son accord antérieur reste une archive, pas un droit de recrutement renouvelable.");
    if (member?.relation === "suspended") return gate("blocked",
      "Accord historique ou personnel suspendu : la présence passée n'autorise pas le déploiement.");
    const hasAgreement = definition ? companionHasRecruitment(save, definition.id) : false;
    if (hasAgreement) return gate("acquired",
      member?.installation ? "Accord existant et quartier enregistré ; l'affectation au combat est contrôlée séparément."
        : "Accord personnel existant, mais pas de quartier actif garanti.");
    if (historical) {
      const reason = historicalYoungBloodGateV1(save, historical.id);
      if (reason) return gate("blocked", reason);
      return gate("needs-location", "Chasseur invité temporaire : chasse liée, accord et quartier requis avant son départ filmique.");
    }
    const rare = rareHuntCompanionProfileV1(entry.id);
    if (rare) {
      const reason = rareHuntCompanionGateV1(save, rare.id);
      if (reason) return gate("blocked", reason);
    }
    const known = knownYoungBloodProfileV1(entry.id);
    if (known) {
      const reason = knownYoungBloodGateV1(save, known.id);
      if (reason) return gate("blocked", reason);
    }
    if (definition?.source === "clan" && route.way === "clan-contract") {
      const crew = CLAN_SHIP_RECRUITS.find(c => c.id === entry.id);
      const ops = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
      if (badSave(ops.status)) return gate("unverifiable", "Registre de personnel du clan illisible ou futur.");
      if (crew) {
        const completed = new Set(ops.state?.completedContracts.map(c => c.contractId) ?? []);
        const missing = crew.requiredContractIds.filter(id => !completed.has(id));
        if (missing.length) return gate("blocked", "Contrats à accomplir : " + missing.join(", ") + ".");
      }
      return gate("needs-location", "Consulter le responsable de clan ; accord individuel et quartier restent nécessaires.");
    }
    const contact = residence.state?.contacts.find(c => c.id === entry.id);
    if (contact?.stage === "accepted") return gate("in-progress",
      "Appel accepté : effectuer une nouvelle chasse liée et présenter les preuves avant les épreuves.");
    if (contact?.stage === "proven") return gate("in-progress",
      "Chasse prouvée : terminer les décisions personnelles et obtenir l'accord.");
    if (contact?.stage === "discovered") return gate("needs-location",
      "Rejoindre le contact ou les archives, accepter le dossier puis accomplir la chasse demandée.");
    return gate("needs-location",
      "Personnage non recruté : rencontrer le PNJ réel, remplir ses conditions et obtenir son consentement.");
  }

  if (entry.kind === "hound") {
    if (isFutureHuntingHoundsV147(save.houndsV147)) return gate("unverifiable",
      "Registre des chiens créé avec une version future : aucune adoption supposée.");
    // The legacy normalizer intentionally tolerates damaged inputs for display.
    // A purchase preflight must not interpret corrupt bytes as an empty kennel.
    const rawHounds: unknown = save.houndsV147;
    if (rawHounds != null &&
        (typeof rawHounds !== "object" || !("version" in rawHounds) ||
         rawHounds.version !== 1 || !("hounds" in rawHounds) ||
         !Array.isArray(rawHounds.hounds) || rawHounds.hounds.length > HOUNDS_MAX_V147))
      return gate("unverifiable", "Chenil illisible : aucune nouvelle adoption présumée et aucune archive remplacée.");
    const hounds = normalizeHuntingHoundsV147(save.houndsV147);
    if (rawHounds != null && typeof rawHounds === "object" && "hounds" in rawHounds &&
        Array.isArray(rawHounds.hounds) && hounds.hounds.length !== rawHounds.hounds.length)
      return gate("unverifiable",
        "Une ou plusieurs identités canines sont illisibles ou répétées : elles ne doivent pas devenir des places libres ou de nouveaux droits d'adoption.");
    if (entry.id.startsWith("hound-instance:")) return entry.owned
      ? gate("acquired", "Individu enregistré dans le chenil : son état et son BOND restent personnels.")
      : gate("unverifiable", "Identité individuelle absente des animaux reconnus.");
    const previously = hounds.hounds.find(h => h.catalogueId === entry.id);
    if (previously) return gate("blocked", previously.condition === "dead"
      ? "Cette identité est tombée. Le registre interdit toute résurrection par une nouvelle adoption."
      : "Ce chien existe déjà : sélectionner son individu au chenil au lieu de le recréer.");
    if (hounds.hounds.length >= HOUNDS_MAX_V147) return gate("blocked",
      "Chenil complet : " + hounds.hounds.length + "/" + HOUNDS_MAX_V147 + ".");
    if (route.way === "shop") {
      if (save.profile.clanMarks < HOUND_KENNEL_ADOPTION_PRICE_V147) return gate("blocked",
        "Adoption : " + HOUND_KENNEL_ADOPTION_PRICE_V147 + " marques, solde " + save.profile.clanMarks + ".");
      return gate("needs-location", "Rejoindre le chenil CITY-28, présenter le chien réellement disponible et confirmer son identité.");
    }
    return gate("needs-location", "Mission de l'animal, consentement du gardien et habitat physique à vérifier.");
  }

  if (entry.kind === "vehicle") {
    const mobility = inspectMobilityLedger(save.mobilityV1, save.createdAt);
    if (badSave(mobility.status)) return gate("unverifiable",
      "Registre de mobilité incompatible : pas de vente ni de récompense supposée.");
    // A purchased hoverbike may still receive Sevrak's loyalty recognition
    // without creating a second vehicle. Check its unique reward receipt first.
    if (entry.id === SERPENT_HUNT_BIKE_V1 && route.way === "reward") {
      if (mobility.state?.serpentHuntRewardV1) return gate("acquired",
        "Le serment de Sevrak a déjà été reconnu une seule fois, sans dupliquer le véhicule.");
      const offer = mobilitySerpentHuntOffer(save, mobility.state);
      if (!offer.eligible) return gate("blocked", offer.reason);
      return gate("needs-location", offer.reason +
        " Présente le serment et le véhicule au comptoir des Forges pour inscrire le reçu unique.");
    }
    if (entry.owned) return gate("acquired", "Engin personnel déjà inscrit au garage, état et modules conservés.");
    if (entry.id === SAND_SKIMMER_MODEL && route.way === "quest") {
      if (!mobility.state?.circulationPermit) return gate("blocked", "Permis de conduite requis pour la remise du Skimmer.");
      const proof = mobilitySandSkimmerProof(save);
      if (!proof) return gate("blocked",
        "Chasse Serekh-9 et mandibules de la Matriarche réellement présentées avant la remise.");
      return gate("needs-location", "Rapporter les preuves au comptoir pour recevoir le Skimmer une seule fois.");
    }
    if (entry.id === TROPHY_CARRIER_MODEL && route.way === "quest") {
      const offer = mobilityTrophyHallOffer(save, mobility.state);
      if (offer.trophyId === null) return gate("blocked", offer.reason);
      return gate("needs-location",
        "Trophée exposé et devis " + TROPHY_HALL_REFIT_MARKS +
        " marques reconnus. Se rendre dans la Salle des trophées de son vaisseau personnel.");
    }
    if (route.way === "shop") {
      const model = mobilityDefinition(entry.id);
      if (!model?.shopEnabled || model.acquisitionMode !== "purchase" || model.purchasePrice === null)
        return gate("blocked", "Ce modèle n'est pas vendu : il relève d'une autre voie de la campagne.");
      if (!mobilityCampaignEligible(save)) return gate("blocked",
        "Accès autonome du clan / rite Blooded requis.");
      if (mobility.state?.active || mobility.state?.recoveryDebt) return gate("blocked",
        "Terminer la sortie et régler le remorquage avant une nouvelle commande.");
      if (!mobility.state?.circulationPermit) return gate("blocked",
        "Permis de circulation manquant : terminer le parcours de formation.");
      if (mobilityRankIndex(save.profile.rankId) < mobilityRankIndex(model.minimumRank))
        return gate("blocked", "Rang du modèle non atteint : " + model.minimumRank + ".");
      if (save.profile.clanMarks < model.purchasePrice) return gate("blocked",
        "Solde insuffisant : " + model.purchasePrice + " marques requises.");
      return gate("needs-location", "Se présenter au véritable comptoir des Forges ; devis, solde et révision revérifiés au paiement.");
    }
    if (entry.id === "scout_grav_sled" && route.way === "reward") {
      if (!mobility.state?.trainingReward || mobility.state.trainingReward.status !== "available")
        return gate("blocked", "Parcours de formation validé et reçu de remise du Grav-Sled encore requis.");
      if (!mobility.state.circulationPermit) return gate("blocked", "Permis de circulation obligatoire.");
      return gate("needs-location", "Remise du véhicule au comptoir après contrôle du reçu unique.");
    }
    return gate("needs-location", "Quête ou épreuve propriétaire existante ; vérifier le reçu auprès du bon PNJ, sans attribution dans ce menu.");
  }

  if (entry.kind === "mount") {
    const mount = inspectMountsV153(save.mountsV153, save.createdAt);
    if (badSave(mount.status)) return gate("unverifiable",
      "Archive des montures incompatible : impossible de déduire l'adoption.");
    if (entry.owned) return gate("acquired", "Monture adoptée, le BOND et la fatigue sont propres à cet individu.");
    if (route.way === "agreement") {
      if (!mobilityCampaignEligible(save)) return gate("blocked",
        "Rite Blooded requis avant le travail autonome à l'écurie.");
      const trial = mount.state?.trial;
      if (trial?.mountId === entry.id) return gate("in-progress", "Épreuve de confiance en cours : terminer les étapes sur le terrain.");
      return gate("needs-location", "Rencontrer la monture et entamer ses épreuves de confiance dans son lieu réel.");
    }
    return gate("needs-location", "Tournoi des Bêtes : victoire et preuve de monte à présenter au maître d'écurie.");
  }

  if (entry.kind === "personal-ship") {
    if (entry.owned) return gate("acquired", "Droit sur cette coque confirmé par un reçu de chantier et une entrée réelle.");
    if (entry.id !== SHIP_ACQUISITION_BINDING_V89.shipId) return gate("blocked",
      "Cette coque n'a pas encore de parcours de transfert de propriété ; une carte débloquée n'est pas une coque possédée.");
    const receipt = shipReceiptV161(save);
    if (receipt.status === "unreadable") return gate("unverifiable", receipt.reason ?? "Registre illisible.");
    if (!shipAcquisitionEligibleV89(save)) return gate("blocked", "Rang Blooded reconnu requis.");
    return gate("needs-location", receipt.reason ?? "Inspection, réparation de sas et remise des droits au chantier.");
  }

  if (entry.kind === "clan-ship") {
    if (entry.id !== "avp-clan-mothership") return gate("blocked",
      "Ce modèle est un concept de flotte, aucun chantier de clan n'en garantit encore la construction.");
    const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt);
    if (badSave(docking.status)) return gate("unverifiable", "État d'accostage incompatible.");
    if (docking.status !== "valid" || !tribunalAccessV147(save.tribunalV147).clanShip)
      return gate("blocked", "Accostage et droit d'accès collectif au Clan Ship requis.");
    return gate("needs-location",
      "Rejoindre le Conseil et vérifier le mandat, sans confondre droit de service et propriété privée.");
  }

  if (entry.kind === "house") {
    if (isFutureResidenceV149(save.residenceV149)) return gate("unverifiable",
      "Résidence créée par une version plus récente : ne jamais inférer des droits à partir d’un état illisible.");
    const state = normalizeResidenceV149(save.residenceV149);
    if (save.residenceV149 != null && !state) return gate("unverifiable",
      "Registre des maisons incohérent : données conservées sans accorder de nouveau droit.");
    const house = houseV149(entry.id);
    if (!house) return gate("unverifiable", "Maison inconnue dans les droits V149.");
    if (state?.rights.includes(house.id)) return gate("acquired", "Droit local acquis ; seule la résidence active peut recevoir des meubles.");
    if (!rankAtLeastV149(save.profile.rankId, house.minimumRank))
      return gate("blocked", "Rang minimal de cette maison : " + house.minimumRank + ".");
    const mission = state?.missions[house.id]?.status ?? "none";
    if (mission === "active") return gate("in-progress", "Mission de seuil en cours ; les preuves et le choix final restent nécessaires.");
    if (mission === "completed") return gate("needs-location", "Retourner au seuil, confirmer le droit local et choisir la route conservée.");
    return gate("needs-location", "Accéder à la région et commencer la mission du propriétaire, pas un achat à distance.");
  }
  return gate("unverifiable", "Famille d'acquisition non prise en charge par ce diagnostic.");
}
