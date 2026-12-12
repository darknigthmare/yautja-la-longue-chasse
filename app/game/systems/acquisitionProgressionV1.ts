import type { SaveGame } from "../types";
import { SHIP_CATALOGUE, getShipAvailability, type ShipRole } from "../shipCatalogue";
import { CLAN_SHIP_RECRUITS } from "./clanShipOperations";
import {
  COMPANION_RESIDENCE_DEFINITIONS, companionHasRecruitment, inspectCompanionResidence,
} from "./companionResidence";
import { isAcolyteCandidateV1 } from "./acolyteProfilesV1";
import { rareHuntCompanionProfileV1, rareHuntCompanionGateV1 } from "./rareHuntCompanionsV1";
import { knownYoungBloodProfileV1, knownYoungBloodGateV1 } from "./knownYoungBloodCompanionsV1";
import { historicalYoungBloodV1, historicalYoungBloodGateV1 } from "./historicalYoungBloodsV1";
import { galacticChronologyV1 } from "./galacticChronologyV1";
import { companionLoyaltyContractV1, loyaltyExperienceV1, loyaltyCooperationLevelV1 } from "./companionLoyaltyContractsV1";
import { EXPEDITION_MEMBER_HEALTH, EXPEDITION_MEMBER_ATTACK, expeditionMember } from "./planetInsertion";
import { HOUND_CATALOGUE_V147, HOUND_KENNEL_ADOPTION_PRICE_V147, houndCatalogueEntryV147 } from "./houndKennelV147";
import {
  RESIDENT_HOUND_IDS_V147, HOUNDS_MAX_V147, HOUND_APTITUDES_V147, houndAptitudeV147, isResidentHoundIdV147,
  normalizeHuntingHoundsV147,
} from "./huntingHoundsV147";
import { MOBILITY_CATALOGUE, mobilityStats, type MobilityDefinition } from "./mobility/catalogue";
import { inspectMobilityLedger, FORGE_DELIVERY_MODEL } from "./mobility/ledger";
import { inspectMountsV153, mountProfileV153 } from "./mobility/mountsV153";
import { WAR_KHA_RHA_ID_V156 } from "./mobility/mountTournamentV156";
import { RESIDENCE_HOUSES_V149, RESIDENCE_SLOTS_V149, normalizeResidenceV149, roomsForHouseV149 } from "./residenceV149";
import { inspectClanShipDocking } from "./clanShipDocking";
import { inspectClanShipOperations } from "./clanShipOperations";
import { inspectClanHullProject } from "./clanHullProjectV171";
import { shipReceiptV161 } from "./shipReceiptV161";
import { SHIP_ACQUISITION_BINDING_V89 } from "./shipAcquisitionV89";
import { tribunalAccessV147 } from "./honorTribunalV147";
import type { OwnershipKindV1 } from "./ownershipRegistryV1";
import { ADDITIONAL_STAT_BLUEPRINTS_V1 } from "./acquisitionStatBlueprintsV1";
import { companionWardrobeForV21, isOriginalYautjaWardrobeEligibleV21 } from "./companionWardrobeV21";
import { companionMasteryRecordForV22, companionMasterySnapshotV22,
  isCompanionMasteryEligibleV22 } from "./companionMasteryV22";
import { cadetTrainingRecordForV23, cadetTrainingDoctrineV23,
  cadetTrainingProofAvailableV23 } from "./companionTrainingV23";
import { cadetSparringMentorV25 } from "./cadetMentorsV25";

/**
 * Catalogue de lecture, NON fournisseur d'acquisition.
 *
 * Une route "runtime" indique qu'une autorité d'acquisition existe ailleurs
 * dans le code. Elle ne prouve pas qu'un joueur la satisfait. Les routes
 * "design-only" sont des pistes à créer (événement, trouvaille, boutique,
 * héritage...). Aucune fonction ici ne débite de marques, ne crée de bien,
 * n'accorde de rang ou de recrutement, ni ne transforme un simple unlock
 * de catalogue en propriété.
 */
export type AcquisitionWayV1 =
  | "shop" | "reward" | "quest" | "discovery" | "event" | "capture"
  | "craft" | "clan-contract" | "faction" | "tournament" | "heritage"
  | "training-loan" | "salvage" | "agreement" | "clan-commission";

export type AcquisitionStatusV1 = "runtime" | "design-only" | "non-ownership";
export type StatEvidenceV1 = "runtime" | "source-catalogue" | "design-only" | "missing";

export interface AcquisitionWayEntryV1 {
  way: AcquisitionWayV1;
  status: AcquisitionStatusV1;
  label: string;
  requirement: string;
  /** A price is present only when the game already has an authoritative quote. */
  fixedMarks?: number;
}
export interface ProgressionStatV1 {
  id: string;
  label: string;
  value: number | string | null;
  unit: string;
  evidence: StatEvidenceV1;
}
export interface AcquisitionProgressionProfileV1 {
  kind: OwnershipKindV1;
  id: string;
  label: string;
  sourceId: string;
  /** This is the author's target level for balancing, NOT a saved XP level. */
  recommendedLevel: number;
  targetCap: number;
  tier: number;
  rarity: string;
  levelSource: "proposal" | "native-bond-stage" | "native-upgrade-stage" | "earned-field-mastery";
  currentStage: number | null;
  currentStageLabel: string;
  owned: boolean;
  acquisition: readonly AcquisitionWayEntryV1[];
  stats: readonly ProgressionStatV1[];
  source: string;
}

export const ACQUISITION_WAYS_V1: Readonly<Record<AcquisitionWayV1, string>> = Object.freeze({
  shop: "Boutique / éleveur",
  reward: "Récompense / honneur",
  quest: "Mission / suite de quêtes",
  discovery: "Exploration / trouvaille",
  event: "Événement limité",
  capture: "Capture / apprivoisement",
  craft: "Artisanat / construction",
  "clan-contract": "Contrat de clan",
  faction: "Affiliation / mandat",
  tournament: "Tournoi / rite",
  heritage: "Transmission / héritage",
  "training-loan": "Prêt / formation",
  salvage: "Épave / réparation",
  agreement: "Accord individuel",
  "clan-commission": "Conseil / commande collective",
});

export const PROGRESSION_RARITIES_V1 = ["commun", "inhabituel", "rare", "élite", "légendaire"] as const;
const houndHasActive = (activeHoundId: string | undefined, candidateId: string) => activeHoundId === candidateId;
const grade = (tier: number) => PROGRESSION_RARITIES_V1[Math.max(0, Math.min(4, Math.round(tier) - 1))];
const stat = (id: string, label: string, value: number | string | null, unit: string, evidence: StatEvidenceV1): ProgressionStatV1 =>
  ({ id, label, value, unit, evidence });
const way = (id: AcquisitionWayV1, status: AcquisitionStatusV1, requirement: string, fixedMarks?: number): AcquisitionWayEntryV1 =>
  ({ way: id, status, label: ACQUISITION_WAYS_V1[id], requirement,
     ...(fixedMarks !== undefined ? { fixedMarks } : {}) });

const tierLevel = (tier: number) => Math.min(50, Math.max(1, (tier - 1) * 10 + 1));
const bondStage = (bond: number) => Math.min(5, 1 + Math.floor(Math.max(0, Math.min(100, bond)) / 25));
const mobileStats = (model: MobilityDefinition, state?: { upgrades: Record<"drive" | "armor" | "cargo" | "cooling", number>; condition: number; energy: number; distance: number }) => {
  const values = mobilityStats(model.id, state?.upgrades, state?.condition ?? 100);
  const base = Object.entries(model.stats).map(([id, value]) => stat("base-"+id, "Indice "+id, value, "/10", "source-catalogue"));
  return [
    ...base,
    stat("speed", "Vitesse (modèle actuel)", Number(values.speed.toFixed(2)), "u/s", "runtime"),
    stat("acceleration", "Accélération", Number(values.acceleration.toFixed(2)), "u/s²", "runtime"),
    stat("turn", "Rotation", Number(values.turn.toFixed(3)), "rad/s", "runtime"),
    stat("collisionResistance", "Résistance chocs", Number((values.collisionResistance * 100).toFixed(1)), "%", "runtime"),
    stat("capacity", "Charge utile", Number(values.capacity.toFixed(1)), "kg", "runtime"),
    stat("cooling", "Refroidissement", Number(values.cooling.toFixed(2)), "pt/s", "runtime"),
    stat("energyUse", "Consommation", Number(values.energyUse.toFixed(3)), "pt/s", "runtime"),
    stat("condition", "État propre à cet engin", state?.condition ?? null, "%", state ? "runtime" : "missing"),
    stat("energy", "Réserve énergétique", state?.energy ?? null, "%", state ? "runtime" : "missing"),
    stat("distance", "Distance parcourue", state?.distance ?? null, "u", state ? "runtime" : "missing"),
    ...(["drive","armor","cargo","cooling"] as const).map(key =>
      stat("module-"+key, "Module "+key, state?.upgrades[key] ?? 0, "/3", state ? "runtime" : "source-catalogue")),
  ];
};

function mobileWays(model: MobilityDefinition): AcquisitionWayEntryV1[] {
  const method = model.acquisitionMode;
  if (model.kind === "mount") {
    const profile = mountProfileV153(model.id);
    const tournament = model.id === WAR_KHA_RHA_ID_V156;
    return [
      way("capture", "design-only", "Rencontre sauvage, capture non létale, suivi de l'individu et droit de garde : à implémenter."),
      way("agreement", profile?.recruitment === "trust-exercises" ? "runtime" : "design-only",
        profile?.recruitment === "trust-exercises" ? "Épreuves de confiance au terrain et adoption explicite (pas une capture libre)." : "Présentation par un éleveur ou un clan, puis série d'épreuves de confiance."),
      way("tournament", tournament ? "runtime" : "design-only", tournament ? "Tournoi des Bêtes V156 : victoire et preuve." : "Tournoi de clan adapté à l'espèce (à écrire)."),
      way("craft", "non-ownership", "Sellerie V19 au comptoir, 3 matériaux CL7/CL15 après vrai recrutement, BOND 50 ; n'accorde pas l'animal."),
      way("shop", "design-only", "Éleveur et lignée autorisés dans une véritable écurie physique."),
      way("reward", "design-only", "Récompense unique de chasse ou de rite, reçu authentique exigé."),
      way("event", "design-only", "Événement saisonnier réellement scénarisé et autorisé."),
    ];
  }
  const implementedShop = model.shopEnabled && method === "purchase";
  const methodRoute: AcquisitionWayEntryV1 =
    method === "purchase" ? way("shop", implementedShop ? "runtime" : "design-only",
      "Permis, rang et marques réellement vérifiés au comptoir.", implementedShop ? model.purchasePrice ?? undefined : undefined)
    : method === "training-loan" ? way("training-loan", "non-ownership", "Prêt réel : jamais propriété sans reçu séparé de remise.")
    : method === "craft" ? way("craft", "design-only", "Plans, matériaux et atelier réel à implémenter.")
    : method === "faction" ? way("faction", "design-only", "Mandat Enforcer ou réseau Bad Blood prouvé selon véhicule.")
    : method === "clan-service" ? way("clan-contract", "design-only", "Service, affectation et matériel du clan, pas de propriété personnelle automatique.")
    : method === "non-pilotable" ? way("quest", "non-ownership", "Présence scénaristique : pas de véhicule pilotable achetable.")
    : method === "insertion" || method === "narrative" ? way("quest", "non-ownership", "Usage de mise en scène ; aucune remise de propriété.")
    : way("quest", ["sand_skimmer","trophy_carrier","canopy_glider"].includes(model.id) ? "runtime" : "design-only",
      model.id === "sand_skimmer" ? "Mandibules de la Matriarche et chasse de Serekh-9 confirmées, permis et remise aux Forges." :
      model.id === "trophy_carrier" ? "Porteur reçu après agrandissement réel de la Salle des trophées (120 marques, trophée exposé)." :
      model.id === "canopy_glider" ? "Chasse régionale de la Jungle des Piliers et trophée Alpha rapporté, permis Blooded, puis vol d’apprentissage rejoué et remise explicite gratuite aux Forges." :
        "Contrat narratif et remise dans le garage à réaliser.");
  return [methodRoute,
    way("reward", ["scout_grav_sled","clan_hoverbike","canopy_glider"].includes(model.id) ? "runtime" : "design-only",
      model.id === "scout_grav_sled" ? "Remise de formation après parcours, rang et reçu (distincte du prêt)." :
      model.id === "clan_hoverbike" ? "Gratification unique du serment de Sevrak après six chasses. Une moto déjà possédée reste unique." :
      model.id === "canopy_glider" ? "Un seul Canopy après décollage, courant et atterrissage vérifiés ; usure et réserve conservées, aucune remise automatique." :
        "Remise honorifique après quête et droit validés."),
    way("discovery", "design-only", "Trouvaille en exploration : scan, pièces et droit de récupération."),
    way("salvage", "design-only", "Épave récupérée, transfert de droits, réparation avant pilotage."),
    way("event", "design-only", "Course de clan, raid ou événement sourcé ; récompense unique."),
  ];
}

/** Identifies only current runtime grants; a route being implemented is not an acquisition. */
function mobileProfiles(save: SaveGame): AcquisitionProgressionProfileV1[] {
  const mobility = inspectMobilityLedger(save.mobilityV1, save.createdAt);
  const mounts = inspectMountsV153(save.mountsV153, save.createdAt);
  const catalogueProfiles=MOBILITY_CATALOGUE.map(model => {
    const vehicle = mobility.status === "valid" ? mobility.state?.owned.find(item => item.id === model.id) : undefined;
    const mount = mounts.status === "valid" ? mounts.state?.mounts.find(item => item.id === model.id) : undefined;
    const biological = model.kind === "mount";
    const tier = Math.max(1, Math.min(5, model.tier));
    const upgrades = vehicle ? (["drive","armor","cargo","cooling"] as const).reduce((sum, id) => sum + vehicle.upgrades[id], 0) : 0;
    const stats = biological ? [
      ...Object.entries(model.stats).map(([id, value]) => stat("base-"+id, "Indice "+id, value, "/10", "source-catalogue")),
      stat("bond", "Lien BOND", mount?.bond ?? null, "/100", mount ? "runtime" : "missing"),
      stat("fatigue", "Fatigue", mount?.fatigue ?? null, "/100", mount ? "runtime" : "missing"),
      stat("injury", "Blessures", mount?.injury ?? null, "/100", mount ? "runtime" : "missing"),
      stat("sessions", "Séances confirmées", mount?.sessions ?? null, "séances", mount ? "runtime" : "missing"),
      stat("temperament", "Tempérament", null, "profil", "design-only"),
      stat("genetics", "Traits ADN héréditaires", null, "profil", "design-only"),
      stat("tack", "Armure / sellerie modulaire", mount?.saddleForgeV19
        ? "Selle de clan " + mount.saddleForgeV19.clanId
        : null, "modules", mount?.saddleForgeV19 ? "runtime" : "design-only"),
      stat("saddleFatigueReduction", "Fatigue évitée par exercice réussi",
        mount?.saddleForgeV19?.fatigueReduction ?? 0, "points", "runtime"),
      stat("saddleProvenance", "Clan de la selle",
        mount?.saddleForgeV19?.clanId ?? null, "", mount?.saddleForgeV19 ? "runtime" : "missing"),
      stat("minimumRank", "Rang requis par le profil", model.minimumRank, "", "source-catalogue"),
      stat("acquisitionMode", "Obtention indiquée dans le catalogue", model.acquisitionMode, "", "source-catalogue"),
    ] : [
      ...mobileStats(model, vehicle),
      stat("minimumRank", "Rang requis", model.minimumRank, "", "source-catalogue"),
      stat("acquisitionMode", "Obtention indiquée dans le catalogue", model.acquisitionMode, "", "source-catalogue"),
      stat("permits", "Permis de circulation", mobility.status === "valid"
        ? (mobility.state?.circulationPermit ? "acquis" : "absent") : null, "",
        mobility.status === "valid" ? "runtime" : "missing"),
      stat("shopEnabled", "Modèle vendu actuellement", model.shopEnabled ? "oui" : "non", "", "source-catalogue"),
      stat("operational", "Statut de production", model.productionStatus, "", "source-catalogue"),
      stat("wreckArmorV22", "Niveau de blindage issu du ravin",
        mobility.state?.wreckSalvageV22?.installation?.modelId===model.id &&
          mobility.state.wreckSalvageV22.installation.chassisIdV21===null
            ? mobility.state.wreckSalvageV22.installation.newLevel : null,
        "/3", mobility.state?.wreckSalvageV22?.installation?.modelId===model.id &&
          mobility.state.wreckSalvageV22.installation.chassisIdV21===null
          ? "runtime" : "missing"),
      ...(model.id === FORGE_DELIVERY_MODEL ? [
        stat("forgeCoolingReward", "Pièce de refroidissement gagnée par livraison",
          mobility.status === "valid"
            ? (mobility.state?.forgeCoolingRewardV1 ? "installée"
              : mobility.state?.forgeDelivery ? "à confirmer aux Forges" : "non gagnée")
            : null, "", mobility.status === "valid" ? "runtime" : "missing"),
        stat("forgeCoolingReceipt", "Reçu de la pièce de récupération",
          mobility.state?.forgeCoolingRewardV1?.runId ?? null, "n° de sortie",
          mobility.status === "valid" ? "runtime" : "missing"),
        stat("wreckReturnV22", "Assemblage trouvé au ravin extérieur",
          mobility.state?.wreckSalvageV22?.runId??null, "n° de sortie",
          mobility.status === "valid" ? "runtime" : "missing"),
        stat("wreckRefitV22", "Refonte du blindage récupéré",
          mobility.state?.wreckSalvageV22?.installation?.modelId ??
            (mobility.state?.wreckSalvageV22 ? "en attente de forge" : null), "",
          mobility.status === "valid" ? "runtime" : "missing"),
      ] : []),
    ];
    return {
      kind: biological ? "mount" : "vehicle", id: model.id, label: model.name, sourceId: model.id,
      tier, rarity: grade(tier), recommendedLevel: tierLevel(tier), targetCap: 50,
      levelSource: biological ? "native-bond-stage" : "native-upgrade-stage",
      currentStage: biological ? (mount ? bondStage(mount.bond) : null) : (vehicle ? 1 + upgrades : null),
      currentStageLabel: biological ? "Palier de lien (non XP)" : "Palier atelier (modules, non XP)",
      owned: biological ? !!mount : !!vehicle, acquisition: mobileWays(model), stats,
      source: model.source_class + " · " + model.acquisition + " · " + model.productionStatus,
    } as AcquisitionProgressionProfileV1;
  });
  // Unlike the model catalogue, each extra record is a REAL paid individual
  // with independent modules, odometer and paint; not a new breed/model card.
  const realChassis=mobility.status==='valid'?(mobility.state?.chassisV21?.entries??[]):[];
  const chassisProfiles:AcquisitionProgressionProfileV1[]=realChassis.flatMap(chassis=>{
    const model=MOBILITY_CATALOGUE.find(item=>item.id===chassis.id);
    if(!model||model.kind!=='machine')return [];
    const tier=Math.max(1,Math.min(5,model.tier));
    const upgrades=(['drive','armor','cargo','cooling'] as const)
      .reduce((sum,id)=>sum+chassis.upgrades[id],0);
    const stats=[
      ...mobileStats(model,chassis),
      stat('chassisIdV21','Immatriculation physique',chassis.chassisIdV21,'','runtime'),
      stat('purchaseCostV21','Prix réellement payé',chassis.purchaseCostV21,'Marques','runtime'),
      stat('purchaseRevisionV21','Révision du reçu',chassis.purchaseRevisionV21,'','runtime'),
      stat('bodyPaintV20','Peinture carrosserie',chassis.liveryV20?.body??'origine','','runtime'),
      stat('trimPaintV20','Peinture carénage',chassis.liveryV20?.trim??'origine','','runtime'),
      stat('signalPaintV20','Feux de position',chassis.liveryV20?.signal??'origine','','runtime'),
      stat('wreckArmorV22','Blindage récupéré au ravin',
        mobility.state?.wreckSalvageV22?.installation?.chassisIdV21===chassis.chassisIdV21
          ? mobility.state.wreckSalvageV22.installation.newLevel
          : null,'/3',
        mobility.state?.wreckSalvageV22?.installation?.chassisIdV21===chassis.chassisIdV21
          ? 'runtime':'missing'),
    ];
    return [{
      kind:'vehicle' as const,id:'vehicle-instance:'+chassis.chassisIdV21,
      label:model.name+' · '+chassis.chassisIdV21,sourceId:model.id,
      tier,rarity:grade(tier),recommendedLevel:tierLevel(tier),targetCap:50,
      levelSource:'native-upgrade-stage' as const,currentStage:1+upgrades,
      currentStageLabel:'Palier atelier du châssis physique (non XP)',owned:true,
      acquisition:[way('shop','runtime',
        'Châssis déjà acheté aux Forges ; prix et révision inscrits dans mobilityV1.',
        chassis.purchaseCostV21)],
      stats,source:'mobilityV1.chassisV21 · '+model.source_class,
    } as AcquisitionProgressionProfileV1];
  });
  // V23's original unclaimed transport has a different acquisition path
  // from a freshly purchased V21 chassis and must keep its own real stats.
  const recovered=mobility.status==='valid'?mobility.state?.derelictV23:null;
  const restored=recovered?.commissioned?.vehicle;
  const derelictProfiles:AcquisitionProgressionProfileV1[]=restored?(()=>{
    const model=MOBILITY_CATALOGUE.find(item=>item.id===restored.id);
    if(!model||model.kind!=='machine')return [];
    const upgrades=(['drive','armor','cargo','cooling'] as const)
      .reduce((sum,id)=>sum+restored.upgrades[id],0);
    const tier=Math.max(1,Math.min(5,model.tier));
    const stats=[
      ...mobileStats(model,restored),
      stat('chassisIdV23','Immatriculation après remise',restored.chassisIdV21,'','runtime'),
      stat('recoverySourceV23','Site de récupération',recovered!.siteId,'','runtime'),
      stat('witnessV23','Preuve de chasse consignée',recovered!.proofTrophyId,'','runtime'),
      stat('recoveryRunV23','Transport réellement achevé',recovered!.recovered?.runId??null,'sortie','runtime'),
      stat('recoveryCargoV23','Carcasse entière transportée',recovered!.recovered?.cargoKg??null,'kg','runtime'),
      stat('towIntegrityV24','Intégrité de remorque à l’arrivée',
        recovered!.recovered?.towIntegrityV24??null,'%',
        recovered!.recovered?.towIntegrityV24!==undefined?'runtime':'missing'),
      stat('towCollisionImpactsV24','Impacts relevés pendant le rapatriement',
        recovered!.recovered?.impacts??null,'chocs',
        recovered!.recovered?'runtime':'missing'),
      stat('refitCostV23','Coût de réimmatriculation',recovered!.commissioned!.restorationMarks,'Marques','runtime'),
      stat('paintV23','Peinture individuelle',restored.liveryV20?.body??'origine','','runtime'),
    ];
    return [{
      kind:'vehicle' as const,id:'vehicle-instance:'+restored.chassisIdV21,
      label:model.name+' · carcasse rapatriée et réimmatriculée',sourceId:model.id,
      tier,rarity:grade(tier),recommendedLevel:tierLevel(tier),targetCap:50,
      levelSource:'native-upgrade-stage' as const,currentStage:1+upgrades,
      currentStageLabel:'Palier atelier du châssis sauvé (non XP)',owned:true,
      acquisition:[
        way('quest','runtime','Droit de récupération accordé par le maître des Forges du clan.'),
        way('discovery','runtime','Carcasse originale repérée et physiquement rapportée par porteur.'),
        way('craft','runtime','Réimmatriculation réellement payée aux Forges, état usé conservé.',
          recovered!.commissioned!.restorationMarks),
      ],stats,source:'mobilité · Rapatriement du Ravin des Anciens V23',
    } as AcquisitionProgressionProfileV1];
  })():[];
  return [...catalogueProfiles,...chassisProfiles,...derelictProfiles];
}

/** Proposed 0–10 ship-class balance values: NOT current physics or canon stats. */
export const SHIP_ROLE_BALANCE_V1: Readonly<Record<ShipRole, readonly [number, number, number, number, number, number, number, number]>> = {
  scout: [4, 3, 3, 9, 8, 3, 9, 6],
  mothership: [10, 9, 8, 2, 2, 10, 9, 10],
  carrier: [9, 8, 7, 3, 3, 10, 8, 9],
  recon: [4, 4, 3, 8, 8, 4, 10, 7],
  raider: [6, 5, 8, 7, 7, 5, 6, 6],
  "drop-ship": [6, 5, 6, 5, 4, 8, 5, 6],
  "escape-pod": [2, 1, 0, 7, 4, 1, 3, 4],
  fighter: [4, 3, 9, 9, 10, 1, 7, 5],
  shuttle: [5, 4, 3, 6, 5, 6, 6, 6],
  glider: [3, 2, 4, 8, 9, 2, 7, 4],
  fleet: [10, 10, 9, 3, 2, 10, 10, 10],
};
const SHIP_BALANCE_LABELS = [
  ["hull", "Intégrité de coque"], ["shield", "Protection"], ["weapons", "Armement"],
  ["speed", "Propulsion"], ["maneuver", "Maniabilité"], ["cargo", "Capacité soute"],
  ["sensors", "Capteurs"], ["range", "Autonomie"],
] as const;
const shipTier = (role: ShipRole): number =>
  role === "fleet" || role === "mothership" ? 5 :
    role === "carrier" || role === "raider" ? 4 :
    role === "fighter" || role === "drop-ship" ? 3 :
    role === "recon" || role === "scout" ? 2 : 1;

function shipProfiles(save: SaveGame): AcquisitionProgressionProfileV1[] {
  const ownership = shipReceiptV161(save);
  return SHIP_CATALOGUE.map(ship => {
    const tier = shipTier(ship.role), actual = ownership.receipt?.shipId === ship.id;
    const unlock = getShipAvailability(ship.id, save);
    const stats = SHIP_BALANCE_LABELS.map(([id,label], i) =>
      stat(id, label, SHIP_ROLE_BALANCE_V1[ship.role][i], "/10 (proposition)", "design-only"));
    stats.push(
      stat("requiredHonor", "Honneur de déblocage", ship.unlock.minimumHonor, "honneur", "source-catalogue"),
      stat("missions", "Missions terminées requises", ship.unlock.minimumCompletedMissions, "missions", "source-catalogue"),
      stat("trophies", "Trophées requis", ship.unlock.minimumTrophies, "trophées", "source-catalogue"),
      stat("catalogueUnlocked", "Prérequis de progression (hors sidecar)", unlock.requirementsMet ? "remplis" : "à compléter", "", "runtime"),
      stat("unmetUnlocks", "Conditions de déblocage manquantes", unlock.unmetLabels.join(" ; ") || "aucune", "", "runtime"),
      stat("selectable", "Modèle utilisable dans le catalogue", ship.selectable ? "oui" : "référence uniquement", "", "runtime"),
      stat("shipModules", "Réacteurs modulaires", null, "pièces", "design-only"),
    );
    return {
      kind: "personal-ship", id: ship.id, label: ship.name, sourceId: ship.id, tier,
      rarity: grade(tier), recommendedLevel: tierLevel(tier), targetCap: 50,
      levelSource: "proposal", currentStage: null, currentStageLabel: "Classe de coque proposée ; pas de niveau XP",
      owned: actual,
      acquisition: [
        way("quest", ship.selectable ? "runtime" : "non-ownership", ship.selectable ? "Déblocage de catalogue par honneur, missions, trophées et prérequis, SANS transfert de propriété." : "Fiche de référence non sélectionnable : ni déblocage jouable ni propriété."),
        way("agreement", ship.id === SHIP_ACQUISITION_BINDING_V89.shipId ? "runtime" : "design-only", ship.id === ownership.receipt?.shipId ? "Reçu de coque personnel V89/V161 réellement émis." : ship.id === SHIP_ACQUISITION_BINDING_V89.shipId ? "Chantier R2-M021 : inspection, accord, remise des droits et entrée physique requis." : "Chantier propre à ce modèle non implémenté : déblocage de catalogue ≠ propriété."),
        way("shop", "design-only", "Achat de coque au chantier agréé : rang, licence, monnaie et coque physique à créer."),
        way("salvage", "design-only", "Épave trouvée, remise en état et droit de propriété validé."),
        way("reward", "design-only", "Classe obtenue après mission de prestige/rite de clan."),
        way("event", "design-only", "Course/événement spatial, récompense et hangar réel."),
        way("faction", "design-only", "Classe Enforcer ou Bad Blood : mandat/réseau effectif et provenance."),
      ],
      stats, source: ship.originLabel + " · " + ship.role + " · " + ship.provenance.status + " · " + (ship.selectable ? "sélection possible avec conditions" : "fiche seulement"),
    };
  });
}

/** Planned original Clan Ship classes. These are NOT purchasable hulls, not
 * historical or official Predator designs, and have NO native sprites/rights.
 * They appear exclusively in the acquisition-planning catalogue. */
export const CLAN_SHIP_CLASS_DESIGNS_V1: readonly {
  id: string; label: string; role: ShipRole; tier: number;
  crewTarget: number; hangarTarget: number; roomsTarget: number; suggestedUse: string;
}[] = [
  { id: "design-clan-scout-barge", label: "Barge de reconnaissance clanique", role: "shuttle", tier: 2,
    crewTarget: 12, hangarTarget: 1, roomsTarget: 5, suggestedUse: "Équipe isolée et avant-poste mobile" },
  { id: "design-clan-raid-corvette", label: "Corvette des chasses de clan", role: "raider", tier: 3,
    crewTarget: 24, hangarTarget: 2, roomsTarget: 8, suggestedUse: "Raids coordonnés et récupération d'équipage" },
  { id: "design-clan-war-frigate", label: "Frégate des Enforcers de clan", role: "carrier", tier: 4,
    crewTarget: 48, hangarTarget: 4, roomsTarget: 12, suggestedUse: "Interception judiciaire sous mandat, non disponible aux renégats" },
  { id: "design-clan-hunt-carrier", label: "Porte-chasseurs des longues traques", role: "carrier", tier: 4,
    crewTarget: 72, hangarTarget: 6, roomsTarget: 16, suggestedUse: "Expéditions multi-biomes et escouades de chasse" },
  { id: "design-clan-ancestral-mothership", label: "Vaisseau-mère de la Veille ancestrale", role: "mothership", tier: 5,
    crewTarget: 240, hangarTarget: 12, roomsTarget: 24, suggestedUse: "Quartier général souverain d'un grand clan" },
  { id: "design-clan-royal-ark", label: "Arche du conseil des clans", role: "fleet", tier: 5,
    crewTarget: 420, hangarTarget: 18, roomsTarget: 32, suggestedUse: "Assemblée et logistique d'alliances de clans" },
] as const;

function clanShipProfiles(save: SaveGame): AcquisitionProgressionProfileV1[] {
  const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt);
  const ops = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
  const hull = inspectClanHullProject(save.clanHullProjectV171, save.createdAt);
  const accessible = docking.status === "valid" && tribunalAccessV147(save.tribunalV147).clanShip;
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const capacity = residence.status === "valid" ? residence.state!.clanCapacity : 7;
  const recruited = ops.state?.recruitedNpcIds.length ?? 0;
  const level = ops.state?.circleConfirmed ? 4 : ops.state?.mandateAccepted ? 3 : accessible ? 2 : 1;
  const stats = SHIP_BALANCE_LABELS.map(([id,label], i) =>
    stat(id, label, SHIP_ROLE_BALANCE_V1.mothership[i], "/10 (proposition)", "design-only"));
  stats.push(
    stat("crew", "Membres du personnel recrutés", recruited, "personnes", "runtime"),
    stat("clanQuarters", "Capacité totale des quartiers", capacity, "personnes, joueur inclus", "runtime"),
    stat("crewCapacity", "Places compagnons", capacity - 1, "personnes", "runtime"),
    stat("contracts", "Dossiers de clan achevés", ops.state?.completedContracts.length ?? 0, "dossiers", "runtime"),
    stat("mandate", "Mandat du conseil", ops.state?.mandateAccepted ? "accordé" : "absent", "", "runtime"),
    stat("hullChoice", "Projet de coque", hull.state?.pledge ?? "non signé", "", hull.state ? "runtime" : "missing"),
    stat("roomsModular", "Modules de salles", null, "salles", "design-only"),
    stat("access", "Accès légal au Clan Ship", accessible ? "oui" : "non", "", "runtime"),
  );
  return [{
    kind:"clan-ship", id:"avp-clan-mothership", label:"Vaisseau-mère du clan",
    sourceId:"avp-clan-mothership", recommendedLevel:41, targetCap:50, tier:5, rarity:"légendaire",
    currentStage:accessible?level:null, currentStageLabel:"Étape de mandat/commission collective (non XP)",
    levelSource:"proposal", owned:false,
    acquisition:[
      way("clan-commission","runtime","Accès, mandats et projet de coque : droits collectifs, jamais achat automatique du vaisseau."),
      way("reward","design-only","Après guerre de clan, bâtir une flotte avec preuves et mandat."),
      way("craft","design-only","Chantier de coque avec ressources et construction physique."),
      way("shop","design-only","Contrat de construction négocié au conseil et uniquement si le clan le permet."),
      way("event","design-only","Soutien d'une flotte lors d'un événement spatial."),
      way("heritage","design-only","Transmission de commandement par une autorité de clan reconnue."),
    ],stats,source:"clanShipDocking / clanShipOperations / clanHullProjectV171",
  }, ...CLAN_SHIP_CLASS_DESIGNS_V1.map(design => ({
    kind:"clan-ship" as const, id:design.id, label:design.label, sourceId:design.id,
    recommendedLevel:tierLevel(design.tier),targetCap:50,tier:design.tier,
    rarity:grade(design.tier),levelSource:"proposal" as const,currentStage:null,
    currentStageLabel:"Classe originale proposée, aucun droit d'acquisition",
    owned:false,
    acquisition:[
      way("clan-commission","design-only","Vote, commandement légitime et ressources du clan requis. Aucun droit du joueur émis."),
      way("shop","design-only","Commande auprès d'un constructeur agréé avec accord du conseil, pas de vente actuelle."),
      way("craft","design-only","Chantier de coque, plans, moteurs et modules à créer puis vérifier."),
      way("reward","design-only","Remise après guerre de clans/rite majeur, récompense unique attestée."),
      way("heritage","design-only","Transmission de commandement à prouver, non héritage d'une coque personnelle."),
      way("event","design-only","Opération spatiale exceptionnelle avec mission et reçus à produire."),
    ],
    stats:[
      ...SHIP_BALANCE_LABELS.map(([id,label],i)=>
        stat(id,label,SHIP_ROLE_BALANCE_V1[design.role][i],"/10 (classe proposée)","design-only")),
      stat("crewCapacity","Équipage cible",design.crewTarget,"personnes (cible)","design-only"),
      stat("hangarBerths","Baies de chasseurs cibles",design.hangarTarget,"places (cible)","design-only"),
      stat("rooms","Pièces cibles",design.roomsTarget,"salles (cible)","design-only"),
      stat("doctrine","Rôle stratégique prévu",design.suggestedUse,"","design-only"),
      stat("liveHull","Coque réellement construite",null,"identité","missing"),
      stat("sourceCanonical","Statut de la source","création originale du jeu","","source-catalogue"),
    ],
    source:"Conception originale de La Longue Chasse · NON issue de la franchise, art/manifeste manquants",
  }))];
}

function houndProfiles(save: SaveGame): AcquisitionProgressionProfileV1[] {
  const hounds = normalizeHuntingHoundsV147(save.houndsV147);
  const ids = [...HOUND_CATALOGUE_V147.map(entry => entry.id), ...RESIDENT_HOUND_IDS_V147];
  const models: AcquisitionProgressionProfileV1[] = [...new Set(ids)].map(id => {
    const entry = houndCatalogueEntryV147(id);
    // Species/catalogue cards are distinct from an individual animal. Only
    // a dog carrying the same stable identity can make this card "owned".
    const companion = hounds.hounds.find(hound => hound.id === id && hound.catalogueId === id);
    const aptitude = houndAptitudeV147(id);
    const real = aptitude ? HOUND_APTITUDES_V147[aptitude] : null;
    const named = (RESIDENT_HOUND_IDS_V147 as readonly string[]).includes(id);
    const tier = named ? 3 : real?.mode === "attack" ? 3 : 2;
    const stats = [
      stat("health", "Vie du rôle", real ? real.health + (companion?.forgeHarnessV18?.healthBonus ?? 0) : null,
        "PV", real ? "runtime" : "missing"),
      stat("speed", "Vitesse du rôle", real?.speed ?? null, "u/s", real ? "runtime" : "missing"),
      stat("mark", "Distance de piste", real?.markDistance ?? null, "u", real ? "runtime" : "missing"),
      stat("drive", "Force de rabattage", real?.pushSpeed ?? null, "u/s", real ? "runtime" : "missing"),
      stat("role", "Spécialité", real?.label ?? null, "", real ? "runtime" : "missing"),
      stat("bond", "Lien personnel", companion?.bond ?? null, "/100", companion ? "runtime" : "missing"),
      stat("condition", "État", companion?.condition ?? null, "", companion ? "runtime" : "missing"),
      stat("kennelUsed", "Places occupées au chenil", hounds.hounds.length, "/12", "runtime"),
      stat("kennelRemaining", "Places disponibles", Math.max(0, HOUNDS_MAX_V147 - hounds.hounds.length), "places", "runtime"),
      stat("activeHound", "Sélectionné pour la prochaine sortie",
        companion ? (houndHasActive(hounds.activeHoundId, companion.id) ? "oui" : "non") : null, "",
        companion ? "runtime" : "missing"),
      stat("obedience", "Obéissance avancée", null, "/100", "design-only"),
      stat("stamina", "Endurance individuelle", null, "/100", "design-only"),
      stat("genetics", "Patrimoine ADN", null, "traits", "design-only"),
      stat("armor", "Protection équipée", companion?.forgeHarnessV18
        ? "Harnais de clan " + companion.forgeHarnessV18.clanId
        : null, "pièces", companion?.forgeHarnessV18 ? "runtime" : "design-only"),
      stat("harnessHealth", "Bonus PV du harnais", companion?.forgeHarnessV18?.healthBonus ?? 0,
        "PV", "runtime"),
    ];
    return {
      kind:"hound",id,label:entry?.name ?? id,sourceId:id,tier,rarity:grade(tier),
      recommendedLevel:tierLevel(tier),targetCap:50,
      currentStage:companion?bondStage(companion.bond):null,
      currentStageLabel:"Palier de dressage BOND (non XP)",levelSource:"native-bond-stage",
      owned:!!companion,
      acquisition:[
        way("shop",named?"non-ownership":"runtime",named?"Le chien nommé appartient à son histoire : pas de vente libre.":"Adoption au chenil CITY-28, solde et quota vérifiés.",named?undefined:HOUND_KENNEL_ADOPTION_PRICE_V147),
        way("quest",named?"runtime":"design-only",named?"Nouvelle reconnaissance, consentement et habitat réellement installé.":"Sauvetage d'un animal lors d'une chasse, soins puis adoption."),
        way("discovery","design-only","Découvrir l'espèce/individu dans un biome sans l'obtenir d'un clic."),
        way("capture","design-only","Approche/traque non létale, confiance et habitat disponible."),
        way("event","design-only","Élevage ou fête de clan, identité nouvelle, preuve durable."),
        way("heritage","design-only","Animal confié par un ancien maître selon une quête d'héritage."),
      ],stats,source:"HOUND_CATALOGUE_V147 / huntingHoundsV147 / chenil CITY-28",
    };
  });

  // Dogs can have an instance ID different from their source breed (notably
  // unique story hounds). Never award "owned" to a species card just because
  // a different dog of that breed exists.
  const individuals = hounds.hounds.filter(hound => hound.id !== hound.catalogueId ||
    !models.some(model => model.id === hound.id)).map(hound => {
    const source = models.find(model => model.id === hound.catalogueId);
    const label = source ? hound.name + " · " + source.label : hound.name;
    const originalStats = source?.stats ?? [
      stat("health", "Points de vie (source inconnue)", null, "PV", "missing"),
      stat("speed", "Vitesse (source inconnue)", null, "u/s", "missing"),
      stat("biteDamage", "Dégâts morsure", null, "points", "design-only"),
    ];
    const stats = originalStats.map(field => {
      if (field.id === "health" && typeof field.value === "number") return stat(field.id, field.label,
        field.value + (hound.forgeHarnessV18?.healthBonus ?? 0), field.unit, "runtime");
      if (field.id === "armor") return stat(field.id, field.label,
        hound.forgeHarnessV18 ? "Harnais de clan " + hound.forgeHarnessV18.clanId : null,
        field.unit, hound.forgeHarnessV18 ? "runtime" : "design-only");
      if (field.id === "bond") return stat(field.id, field.label, hound.bond, field.unit, "runtime");
      if (field.id === "condition") return stat(field.id, field.label, hound.condition, field.unit, "runtime");
      if (field.id === "activeHound") return stat(field.id, field.label,
        hound.id === hounds.activeHoundId ? "oui" : "non", field.unit, "runtime");
      return field;
    });
    if (!stats.some(field => field.id === "bond")) stats.push(stat("bond", "Lien BOND", hound.bond, "/100", "runtime"));
    if (!stats.some(field => field.id === "condition")) stats.push(stat("condition", "État de l'animal", hound.condition, "", "runtime"));
    stats.push(stat("harnessHealth", "Bonus santé du harnais réel",
      hound.forgeHarnessV18?.healthBonus ?? 0, "PV", "runtime"),
      stat("harnessClan", "Provenance du harnais", hound.forgeHarnessV18?.clanId ?? null,
        "", hound.forgeHarnessV18 ? "runtime" : "missing"));
    return {
      kind:"hound", id:"hound-instance:" + hound.id, sourceId:hound.catalogueId ?? hound.id,
      label, tier:source?.tier ?? 2, rarity:source?.rarity ?? "inhabituel",
      recommendedLevel:source?.recommendedLevel ?? 11, targetCap:50,
      currentStage:bondStage(hound.bond), currentStageLabel:"Palier de lien individuel (non XP)",
      levelSource:"native-bond-stage", owned:true,
      acquisition:source?.acquisition ?? [
        way("agreement","non-ownership","Identité déjà conservée, origine/accord à réconcilier avant nouveau recrutement."),
        way("discovery","design-only","Localiser la provenance et la source du compagnon."),
      ],stats, source:"huntingHoundsV147 · individu " + hound.id +
        " · souche " + (hound.catalogueId ?? "non renseignée"),
    } as AcquisitionProgressionProfileV1;
  });
  return [...models, ...individuals];
}

function companionProfiles(save: SaveGame): AcquisitionProgressionProfileV1[] {
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const clan = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
  const occupants = residence.status === "valid" ? residence.state?.members ?? [] : [];
  return COMPANION_RESIDENCE_DEFINITIONS.filter(def => !isResidentHoundIdV147(def.id))
    .map(def => {
      const sourceValid = def.source === "clan" ? clan.status === "valid" :
        residence.status === "valid" || (def.source === "triad" && residence.status === "absent");
      const agreementRecorded = sourceValid && companionHasRecruitment(save, def.id);
      const isCadet = isAcolyteCandidateV1(def.id);
      const field = expeditionMember(def.id);
      const health = field ? EXPEDITION_MEMBER_HEALTH[field.id] : null;
      const attack = field ? EXPEDITION_MEMBER_ATTACK[field.id] : null;
      const crew = CLAN_SHIP_RECRUITS.find(member => member.id === def.id);
      const member = occupants.find(member => member.id === def.id);
      const contact = residence.state?.contacts.find(item => item.id === def.id);
      const rare = rareHuntCompanionProfileV1(def.id);
      const young = knownYoungBloodProfileV1(def.id);
      const historical=historicalYoungBloodV1(def.id);
      // A historical contact is kept as a memory after the film departure.
      // Only an active, time-valid agreement is counted as a current service.
      const mainlineYear = historical ? galacticChronologyV1(save).year : null;
      const departedHistorical = historical && mainlineYear !== null &&
        mainlineYear >= historical.fateYear;
      const owned = agreementRecorded && member?.relation !== "suspended" && !departedHistorical;
      const loyalty = residence.state?.loyalty?.find(record => record.id === def.id);
      const bracer = residence.state?.bracersV24?.find(record => record.memberId === def.id);
      const story = companionLoyaltyContractV1(def.id);
      // Visibility only: the read-only catalogue never creates or edits the
      // outfit, charges marks, or claims film gear from a source-locked guest.
      const canChooseWardrobeV21 = isOriginalYautjaWardrobeEligibleV21(def.id);
      const outfitV21 = canChooseWardrobeV21 && agreementRecorded
        ? companionWardrobeForV21(residence.state, def.id) : null;
      const fieldMastery = agreementRecorded && isCompanionMasteryEligibleV22(def.id)
        ? companionMasterySnapshotV22(def.id, companionMasteryRecordForV22(residence.state, def.id))
        : null;
      const trainingV23 = agreementRecorded && isCadet ? cadetTrainingRecordForV23(residence.state,def.id) : null;
      const nextTrainingProofV23 = agreementRecorded && isCadet
        ? cadetTrainingProofAvailableV23(companionMasteryRecordForV22(residence.state,def.id)?.receipts ?? [],
            trainingV23) : null;
      const tier = young ? (young.rarity === "légendaire" ? 5 : young.rarity === "élite" ? 4 : 3)
        : historical ? historical.requiredRank==="elite"?4:2
        : rare ? 4 : isCadet ? 1 : crew ? 3 : field ? 2 : 2;
      const stats = [
        stat("health","Points de vie en chasse",health,"PV",health !== null?"runtime":"missing"),
        stat("attack","Dégâts d'attaque",attack?.damage??null,"points",attack?"runtime":"missing"),
        stat("cooldown","Cadence d'attaque",attack?.cooldown??null,"s",attack?"runtime":"missing"),
        stat("field","Combat en équipe",def.fieldReady?"oui (sous conditions)":"non","", "runtime"),
        stat("availability","État actuel",member?.relation??null,"",member?"runtime":"missing"),
        stat("quarter","Quartier",member?.installation?.module??null,"",member?"runtime":"missing"),
        stat("role","Spécialisation",crew?.role??def.role,"","source-catalogue"),
        stat("crew-effect","Effet de poste",crew?.effect??null,"",crew?"runtime":"missing"),
        stat("contactStage", "État du contact personnel", contact?.stage ?? null, "", contact ? "runtime" : "missing"),
        stat("preparations", "Étapes de formation", contact?.step ?? null, "étapes", contact ? "runtime" : "missing"),
        stat("contracts", "Contrats préalables", crew?.requiredContractIds.join(" ; ") ?? null, "", crew ? "source-catalogue" : "missing"),
        stat("contractsReady", "Contrats de clan achevés", crew && clan.status === "valid"
          ? (crew.requiredContractIds.every(id => clan.state?.completedContracts.some(receipt => receipt.contractId === id)) ? "oui" : "non") : null, "",
          crew && clan.status === "valid" ? "runtime" : "missing"),
        stat("deployment", "Mission en cours", member?.deployment?.missionId ?? null, "", member?.deployment ? "runtime" : "missing"),
        stat("forgedBracer", "Brassard personnel réellement forgé", bracer ? "oui" : "non",
          "", "runtime"),
        stat("bracerMaterials", "Matériaux de clan réellement consommés", bracer?.materialUnits ?? null,
          "unités", bracer ? "runtime" : "missing"),
        stat("bracerClan", "Provenance du brassard", bracer?.clanId ?? null, "",
          bracer ? "runtime" : "missing"),
        stat("bracerEquipped", "Brassard porté", bracer ? (bracer.worn ? "oui" : "rangé") : null,
          "", bracer ? "runtime" : "missing"),
        stat("bracerConditionV25", "État du brassard forgé", bracer ? bracer.conditionV25 ?? 100 : null,
          "/100", bracer ? "runtime" : "missing"),
        stat("bracerWearV25", "Dernière usure d’une vraie chasse", bracer?.lastWearV25?.loss ?? null,
          "points", bracer?.lastWearV25 ? "runtime" : "missing"),
        stat("bracerWearSourceV25", "Mission du dernier reçu d’usure",
          bracer?.lastWearV25?.missionId ?? null, "", bracer?.lastWearV25 ? "runtime" : "missing"),
        stat("rarityGate", "Accès à l'alliance rare", rare ? (rareHuntCompanionGateV1(save, rare.id) ?? "Conditions préalables satisfaites") : null,
          "", rare ? "runtime" : "missing"),
        stat("historicalReference", "Chasseur historique de référence ou individu original", rare?.sourceCharacter ?? young?.sourceCharacter ?? null, "",
          rare || young ? "source-catalogue" : "missing"),
        stat("knownYoungBloodEra", "Origine/continuité de l'Acolyte", young?.sourceContinuity ?? null, "",
          young ? "source-catalogue" : "missing"),
        stat("knownYoungBloodStatus", "Identité / statut du personnage", young?.sourceStatus ?? null, "",
          young ? "source-catalogue" : "missing"),
        stat("knownYoungBloodGate", "Éligibilité de l'accord", young ? (knownYoungBloodGateV1(save,young.id) ?? "Conditions remplies") : null, "",
          young ? "runtime" : "missing"),
        stat("mainlineYear", "Année principale de la campagne",
          galacticChronologyV1(save).year,"année","runtime"),
        stat("historicalActor", "Jeune chasseur vivant avant le film", historical?.sourceCharacter??null,
          "",historical?"source-catalogue":"missing"),
        stat("historicalDeparture", "Départ de l'événement historique", historical?.fateYear??null,"année",
          historical?"source-catalogue":"missing"),
        stat("historicalServiceActive", "Service historique actuellement disponible",
          historical ? (owned ? "oui" : "non") : null,"",historical?"runtime":"missing"),
        stat("historicAccordRetained", "Serment historique archivé",
          historical ? (agreementRecorded ? "oui" : "non") : null,"",historical?"runtime":"missing"),
        stat("historicalGate", "Disponibilité du personnage historique",
          historical?(historicalYoungBloodGateV1(save,historical.id)??"Rencontre possible avant le rite"):null,
          "",historical?"runtime":"missing"),
        stat("loyaltyArc", "Histoire personnelle", story?.title ?? null, "", story ? "source-catalogue" : "missing"),
        stat("loyaltyChapter", "Chapitres de loyauté validés", loyalty?.chapterIndex ?? null, "/6",
          loyalty ? "runtime" : "missing"),
        stat("loyaltyStatus", "Serment personnel", loyalty?.status ?? null, "", loyalty ? "runtime" : "missing"),
        stat("loyaltyReceipts", "Résultats de chasse personnels enregistrés", loyalty?.receipts.length ?? null,
          "reçus", loyalty ? "runtime" : "missing"),
        stat("loyaltyEarnedXP", "XP de coopération vérifiés", loyalty ? loyaltyExperienceV1(loyalty) : null,
          "XP", loyalty ? "runtime" : "missing"),
        stat("loyaltyCooperationLevel", "Niveau de coopération, distinct du rang", loyalty ? loyaltyCooperationLevelV1(loyalty) : null,
          "/50", loyalty ? "runtime" : "missing"),
        stat("wardrobeV21Eligibility", "Atelier de tenue V21", canChooseWardrobeV21
          ? agreementRecorded ? "Original recruté · sur navire et poste physique" : "Original · accord de recrutement requis"
          : historical || young && !young.sourceStatus.startsWith("original")
            ? "Tenue de continuité historique verrouillée" : "Atelier individuel non intégré",
          "", "runtime"),
        stat("wardrobeV21Dreads", "Dreadlocks personnalisées", outfitV21?.dreadStyleId ?? null,
          "", outfitV21 ? "runtime" : "missing"),
        stat("wardrobeV21DreadTint", "Pigment des dreadlocks", outfitV21?.dreadTintId ?? null,
          "", outfitV21 ? "runtime" : "missing"),
        stat("wardrobeV21ArmorTint", "Pigment d'armure", outfitV21?.armorTintId ?? null,
          "", outfitV21 ? "runtime" : "missing"),
        stat("wardrobeV21LaserTint", "Couleur de la visée", outfitV21?.laserColorId ?? null,
          "", outfitV21 ? "runtime" : "missing"),
        stat("trainingV23Sessions", "Séances tactiques réellement conclues", trainingV23?.completed.length ?? null,
          "séances", trainingV23 ? "runtime" : "missing"),
        stat("trainingV24MentorSessions", "Exercices mobiles validés avec Lance-Fendue", trainingV23
          ? trainingV23.completed.filter(receipt => receipt.mentorId === 'lance-fendue').length : null,
          "séances", trainingV23 ? "runtime" : "missing"),
        stat("trainingV25AshScarSessions", "Exercices mobiles validés avec " + cadetSparringMentorV25('ash-scar')!.name, trainingV23
          ? trainingV23.completed.filter(receipt => receipt.mentorId === 'ash-scar').length : null,
          "séances", trainingV23 ? "runtime" : "missing"),
        stat("trainingV23Fatigue", "Fatigue du cadet à la salle d'entraînement", trainingV23?.fatigue ?? null,
          "/60", trainingV23 ? "runtime" : "missing"),
        stat("trainingV23Specialty", "Doctrine personnelle exercée", trainingV23
          ? cadetTrainingDoctrineV23(trainingV23) : null,
          "", trainingV23?.completed.length ? "runtime" : "missing"),
        stat("trainingV23Available", "Nouvelle preuve disponible pour un entraînement",
          isCadet && agreementRecorded ? (nextTrainingProofV23 ? "oui" : "non") : null,
          "", isCadet && agreementRecorded ? "runtime" : "missing"),
        stat("masteryV22Xp", "XP de maîtrise acquis sur le terrain", fieldMastery?.xp ?? null,
          "XP", fieldMastery ? "runtime" : "missing"),
        stat("masteryV22Level", "Niveau de maîtrise personnel", fieldMastery?.level ?? null,
          "/50", fieldMastery ? "runtime" : "missing"),
        stat("masteryV22Hunts", "Chasses personnellement extraites", fieldMastery?.hunts ?? null,
          "preuves", fieldMastery ? "runtime" : "missing"),
        stat("masteryV22AttackBonus", "Bonus dégâts de maîtrise", fieldMastery?.damageBonus ?? null,
          "points", fieldMastery ? "runtime" : "missing"),
        stat("masteryV22AttackCadence", "Cadence de maîtrise", fieldMastery?.attackCooldownMultiplier ?? null,
          "multiplicateur", fieldMastery ? "runtime" : "missing"),
        stat("masteryV22NextLevelXp", "XP au prochain palier de maîtrise", fieldMastery?.nextLevelXp ?? null,
          "XP", fieldMastery ? "runtime" : "missing"),
        stat("experience","Expérience et progression individuelle",null,"XP","design-only"),
        stat("loyalty","Niveau de loyauté",null,"/100","design-only"),
        stat("weaponMastery","Maîtrise des armes",null,"/100","design-only"),
        stat("discipline","Discipline du clan",null,"/100","design-only"),
        stat("stealth","Furtivité personnelle",null,"/100","design-only"),
        stat("perception","Perception personnelle",null,"/100","design-only"),
        stat("resilience","Résilience personnelle",null,"/100","design-only"),
      ];
      return {
        kind:isCadet?"acolyte":"companion",id:def.id,label:def.name,sourceId:def.id,
        tier,rarity:grade(tier),recommendedLevel:tierLevel(tier),targetCap:50,
        currentStage:fieldMastery?.level ?? null,
        currentStageLabel:fieldMastery ? fieldMastery.xp + " XP · " + fieldMastery.hunts +
          " chasse(s) avec extraction" : "Maîtrise personnelle non débloquée (accord/terrain requis)",
        levelSource:fieldMastery ? "earned-field-mastery" : "proposal",owned,
        acquisition:[
          way("agreement",def.source==="pilot"?"runtime":"non-ownership",
            def.source==="pilot" ? (rare
              ? "Recrue originale exceptionnelle : rang Elite, honneur ≥ " + rare.minimumHonor +
                ", chasses précédentes " + rare.requiredMissionIds.join(", ") + ", nouvelle chasse " +
                rare.missionId + " (≥ " + rare.minimumScans + " scans, score ≥ " + rare.minimumScore +
                "), trois choix personnels et quartier à 60 marques."
              : historical ? "Personnage historique AVANT 2004 : rang Blooded, "+historical.minimumHonor+
                 " honneur, "+historical.requiredMissionIds.join(", ")+", nouvelle chasse "+historical.missionId+
                 " et trois préparations. Départ canonique à "+historical.fateYear+" ; alcôve 25 marques."
              : young ? (young.sourceStatus.startsWith("original")
                ? "Nouveau représentant mémoriel original, sans être "+young.sourceCharacter+" décédé. "
                : "Alliance alternative de fan-game avec "+young.sourceCharacter+" ; non canonique. ")
                + "Rang "+young.requiredRank+", "+young.minimumHonor+" honneur, "
                +young.requiredMissionIds.join(", ")+", chasse "+young.missionId+" (score ≥ "
                +young.minimumScore+", scans ≥ "+young.minimumScans+") puis trois épreuves et alcôve à 45 marques."
              : "Chasse fraîche liée, préparation, accord et réserve authentiques.")
              : "La sélection dans la liste n'est pas une vente ni un recrutement."),
          way("clan-contract",def.source==="clan"?"runtime":"design-only",
            def.source==="clan"?"Contrats de clan et recrutement individuel au bon poste.":"Dossier de clan personnel à créer."),
          way("quest",def.source==="triad" || !!story ? "runtime" : "design-only",
            def.source==="triad" ? "Triade et rites d'expédition déjà existants."
              : story ? "Six contrats de chasse personnelle dans les arènes de campagne existantes, présence, score, scans et débriefs avec choix ; niveaux scénarisés originaux restent à produire."
              : "Mission de loyauté / rencontre personnelle à écrire."),
          way("reward","design-only","Déblocage d'un service par reconnaissance sans acheter une personne."),
          way("event","design-only","Rencontre narrative unique, loyauté et disponibilité réelle."),
          way("shop","non-ownership","Seuls la formation, le logement et les équipements peuvent être payés : une personne n'est pas vendue."),
          way("faction","design-only","Mandat Enforcer/réseau Bad Blood, réputation et refus individuels à implémenter."),
        ],stats,source:def.source==="clan"?"clanShipOperations":"companionResidence",
      } as AcquisitionProgressionProfileV1;
    });
}

function houseProfiles(save: SaveGame): AcquisitionProgressionProfileV1[] {
  const residence = normalizeResidenceV149(save.residenceV149);
  return RESIDENCE_HOUSES_V149.map(house => {
    const owned = !!residence?.rights.includes(house.id);
    const roomCount = roomsForHouseV149(house.id).length;
    const slots = Object.values(RESIDENCE_SLOTS_V149);
    const finiteSlots = slots.filter(slot => Number.isFinite(slot.capacity)).reduce((sum, item) => sum + item.capacity, 0);
    const occupied = residence?.objects.filter(obj => obj.location.kind === "room" && obj.location.houseId === house.id).length ?? 0;
    const rankGrade = house.minimumRank==="elite"?4:house.minimumRank==="blooded"?3:house.minimumRank==="young-blood"?2:1;
    const respect = residence?.respect[house.communityId] ?? 0;
    return {
      kind:"house",id:house.id,label:house.title,sourceId:house.id,
      tier:rankGrade,rarity:grade(rankGrade),recommendedLevel:tierLevel(rankGrade),targetCap:50,
      currentStage:owned?Math.min(4,1+Math.floor(respect/34)):null,
      currentStageLabel:"Palier de respect local (non XP)",levelSource:"proposal",owned,
      acquisition:[
        way("quest","runtime","Droit de résidence local après mission, relevés, témoins et choix réel."),
        way("shop","design-only","Propriété à acquérir seulement dans un lieu vendeur autorisé par le clan."),
        way("heritage","design-only","Habitation transmise par serment ou lignage, autorité vérifiée."),
        way("reward","design-only","Reconnaissance de clan après service, sans copie des meubles."),
        way("discovery","design-only","Demeure découverte puis droit à négocier, non possession automatique."),
        way("event","design-only","Attribution rare à l'issue d'un rite local de communauté."),
      ],
      stats:[
        stat("rooms","Pièces accessibles",roomCount,"pièces","source-catalogue"),
        stat("slots","Emplacements fixes",finiteSlots,"places","runtime"),
        stat("unboundedChest","Coffre à emplacement illimité","oui","", "source-catalogue"),
        stat("occupied","Meubles originaux installés",occupied,"objets", "runtime"),
        stat("respect","Respect dans la communauté",respect,"/100","runtime"),
        stat("requiredRank", "Rang minimal d'habitation", house.minimumRank, "", "source-catalogue"),
        stat("rights", "Droit local confirmé", owned ? "oui" : "non", "", "runtime"),
        stat("activeHome", "Résidence principale", residence?.activeResidenceId === house.id ? "oui" : "non", "", "runtime"),
        stat("inhabit","Seuil pour habiter",house.respect.inhabit,"/100","source-catalogue"),
        stat("furnish","Seuil pour meubler",house.respect.furnish,"/100","source-catalogue"),
        stat("receive","Seuil pour recevoir",house.respect.receive,"/100","source-catalogue"),
        stat("comfort","Confort de l'habitation",null,"/100","design-only"),
        stat("security","Sécurité du domicile",null,"/100","design-only"),
        stat("workshop","Productivité de l'atelier",null,"/100","design-only"),
        stat("prestige","Prestige visuel",null,"/100","design-only"),
      ],source:"residenceV149 · " + house.regionId,
    };
  });
}

/** Merge the complete stat checklist without overwriting any real value.
 * Unimplemented parameters remain null + "design-only" and cannot affect play. */
export function acquisitionStatCoverageV1(entry: AcquisitionProgressionProfileV1): AcquisitionProgressionProfileV1 {
  const present = new Set(entry.stats.map(value => value.id));
  const missing = ADDITIONAL_STAT_BLUEPRINTS_V1[entry.kind]
    .filter(field => !present.has(field.id))
    .map(field => stat(field.id, field.label, null, field.unit, "design-only"));
  return { ...entry, stats: [...entry.stats, ...missing] };
}

export function acquisitionProgressionCatalogueV1(save: SaveGame): readonly AcquisitionProgressionProfileV1[] {
  return [
    ...companionProfiles(save),
    ...houndProfiles(save),
    ...mobileProfiles(save),
    ...shipProfiles(save),
    ...clanShipProfiles(save),
    ...houseProfiles(save),
  ].map(acquisitionStatCoverageV1);
}

export function acquisitionProgressionSummaryV1(entries: readonly AcquisitionProgressionProfileV1[]) {
  return {
    entries:entries.length,
    alreadyOwned:entries.filter(item=>item.owned).length,
    livePaths:entries.reduce((sum,item)=>sum+item.acquisition.filter(path=>path.status==="runtime").length,0),
    plannedPaths:entries.reduce((sum,item)=>sum+item.acquisition.filter(path=>path.status==="design-only").length,0),
    byKind:Object.fromEntries([...new Set(entries.map(item=>item.kind))].map(kind=>
      [kind,entries.filter(item=>item.kind===kind).length])),
  };
}
