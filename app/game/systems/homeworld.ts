import { normalizeHomeworldRegionHuntsV1, type HomeworldRegionHuntsV1 } from "./homeworldRegionHuntLedgerV1";
import { normalizeHomeworldCampaignActsV1, type HomeworldCampaignActsV1 } from "./homeworldCampaignActsV1";
import { normalizeYouthCityErrandV172, type YouthCityErrandV172 } from "./youthCityErrandV172";
import { normalizeChildhoodV175, type ChildhoodLedgerV175 } from "./homeworldChildhoodV175";
import {normalizeHomeworldArrivalRecoveryV111,type HomeworldArrivalRecoveryV111} from './homeworldArrivalRecoveryLedgerV111';
import {normalizeHomeworldArchiveContinuationV111,type HomeworldArchiveContinuationV111} from './homeworldArchiveContinuationLedgerV111';
import {normalizeHomeworldCargoV108, type HomeworldCargoV108} from './homeworldCargoLedgerV108';
import {normalizeHomeworldArchivePlaqueV109,type HomeworldArchivePlaqueV109} from './homeworldArchivePlaqueLedgerV109';
import {normalizeHomeworldArchiveComparisonV107,type HomeworldArchiveComparisonV107} from './homeworldArchiveComparisonLedgerV107';
import {normalizeHomeworldArchiveV106,type HomeworldArchiveLedgerV106} from './homeworldArchiveLedgerV106';
import { HOMEWORLD_INTERIOR_POINT_IDS_V64 } from "./homeworldInteriorsV64";
import { normalizeHomeworldReturnM039, type HomeworldReturnM039 } from "./homeworldReturnM039";
import { normalizeHomeworldCoordinationM028, type HomeworldCoordinationM028 } from "./homeworldCoordinationM028";
import { normalizeTriadCityM016, type TriadCityM016 } from "./homeworldTriadM016";
import { normalizeHomeworldRouteM034, type HomeworldRouteM034 } from "./homeworldRouteM034";
import { normalizeRegionalLoopM014, type HomeworldRegionalLoopM014 } from "./homeworldRegionalLoopM014";
import { normalizeHomeworldPackTrialM029, type HomeworldPackTrialM029 } from "./homeworldPackTrialM029";
import { normalizeHomeworldAdjutantM029, type HomeworldAdjutantM029 } from "./homeworldAdjutantM029";
import { defaultHomeworldSideStoryV66, normalizeHomeworldSideStoryV66, type HomeworldSideStoryV66Progress } from "./homeworldSideStoryV66";
import { defaultNpcMissionsV66, normalizeNpcMissionsV66, type NpcMissionsV66 } from "./homeworldNpcMissionsV66";
import { defaultHomeworldContractsV68, normalizeHomeworldContractsV68, type HomeworldContractsV68 } from "./homeworldContractsV68";
import {defaultCntlipLedgerV77,normalizeCntlipLedgerV77,type CntlipLedgerV77} from './cntlipLedgerV77';
import {normalizeHomeworldCheckpointV77,type HomeworldCheckpointV77} from './homeworldCheckpointV77';
import {normalizeBibleSceneLedgerV86,type BibleSceneLedgerV86} from './bibleSceneCulturalV86';
import {normalizeHomeworldCartographyV104,type HomeworldCartographyLedgerV104} from './homeworldCartographyLedgerV104';
import {normalizeHomeworldCartographyV105,type HomeworldCartographyLedgerV105} from './homeworldCartographyLedgerV105';
/** Homeworld model. Authored fan-game city; no universal Yautja monarchy is asserted. */
import { defaultMausoleumProgress, normalizeMausoleumProgress, type MausoleumProgress } from "./mausoleum";
import type { RankId } from "../types";
import { applyHomeworldInquiry, defaultHomeworldInquiry, inquiryPrerequisites, isHomeworldInquiryState, normalizeHomeworldInquiry, type HomeworldInquiryAction, type HomeworldInquiryProgress } from "./homeworldInquiry";
export { homeworldInquiryJournal, homeworldInquiryDialogue, type HomeworldInquiryAction } from "./homeworldInquiry";
import { normalizeGlassDesertProof, type GlassDesertProof } from "./glassDesert";
export type HomeworldPlayableRegionId = "ash-marches" | "glass-desert";
import { normalizeHomeworldExpeditionProof, type HomeworldExpeditionProof } from "./homeworldExpedition";
import {
  HOMEWORLD_DISTRICTS,
  HOMEWORLD_POINT_POSITIONS,
  districtAtHomeworldPosition,
  type HomeworldActor,
} from "./homeworldCity";
export {
  HOMEWORLD_ACTOR,
  HOMEWORLD_BUILDINGS,
  HOMEWORLD_DISTRICTS,
  HOMEWORLD_GENERIC_HUNTER_PLATES,
  HOMEWORLD_NPC_COLLIDERS,
  HOMEWORLD_NPC_PLATES,
  HOMEWORLD_POINT_POSITIONS,
  HOMEWORLD_POINT_PROP_COLLIDERS,
  HOMEWORLD_PROPS,
  HOMEWORLD_STREETS,
  HOMEWORLD_TROPHY_SLOTS,
  HOMEWORLD_WORLD,
  createHomeworldActor,
  homeworldBuildingCollision,
  homeworldBuildingDoorPosition,
  homeworldCollisionAt,
  homeworldHeroPlate,
  homeworldNpcPlate,
  homeworldTrophyDisplays,
  isHomeworldTerrainWalkable,
  isHomeworldWalkable,
  nearestHomeworldDoor,
  pointInHomeworldPolygon,
  polygonCss,
  shouldFadeHomeworldForeground,
  stepHomeworldActor,
  stepHomeworldActorOnFloor,
  HOMEWORLD_SPACEPORT_V64,
  type HomeworldActor,
  type HomeworldCollision,
  type HomeworldDistrict,
  type HomeworldFootprint,
  type HomeworldInput,
  type HomeworldTrophyDisplay,
} from "./homeworldCity";

export type HomeworldService = "mobility" | "armory" | "customization" | "trophies" | "codex" | "medbay" | "training" | "pit" | "justice" | "mausoleum";
export type HomeworldWitnessChoice = "protect" | "restitution" | "investigate";
export type HomeworldEvidenceId = "suspect-trophy" | "memory-register" | "undercity-testimony";
export type HomeworldAudienceOutcome = "protected-witness" | "ordered-restitution" | "continued-investigation";

export const HOMEWORLD_ORGANIZATIONS = [
  { id: "first-blood-houses", name: "Maisons du Premier Sang", description: "Des maisons attachées aux traditions, sans parler pour tous les Yautja." },
  { id: "forge-circle", name: "Cercle des Forges", description: "Une institution d'artisans et de savoir-faire." },
  { id: "reserve-keepers", name: "Gardiens des Réserves", description: "Des gardiens préoccupés par les terrains de chasse." },
  { id: "star-navigators", name: "Navigateurs des Étoiles", description: "Des explorateurs et les équipes des quais." },
  { id: "throne-court", name: "Cour du Trône", description: "La cour de cette cité recherche la stabilité." },
  { id: "exile-network", name: "Réseau des Bannis", description: "Un réseau partagé entre entraide et opportunisme, sans affiliation imposée." },
] as const;
export const HOMEWORLD_NPCS = [
  { id: "dock-officer", name: "Officier des quais", role: "Amarrage", organizationId: "star-navigators", greeting: "Ton sas reste libre. Un convoi a rapporté une prise dont la marque devrait être scellée à la Maison de la Mémoire." },
  { id: "market-artisan", name: "Artisane du marché", role: "Équipement", organizationId: "forge-circle", greeting: "Les marques de clan règlent une commande ; l'honneur ne se dépense pas. Prépare tes armes ici ou à bord." },
  { id: "forge-artisan", name: "Maîtresse des parures", role: "Teinturerie et parures", organizationId: "forge-circle", greeting: "Les pigments, ligatures et laques de chasse changent tes marques visibles, pas ton rang. Les vraies prises et l’honneur restent acquis par l’épreuve." },
  { id: "undercity-witness", name: "Témoin des galeries", role: "Témoin", organizationId: "exile-network", greeting: "Les bannis ne racontent pas tous la même histoire. Compare le registre avant d'accuser quelqu'un." },
  { id: "trophy-herald", name: "Héraut des prises", role: "Reconnaissance", organizationId: "first-blood-houses", greeting: "Montre ce que tu as réellement rapporté. Une prise étrangère ne deviendra pas ton exploit." },
  { id: "terrace-instructor", name: "Instructeur des terrasses", role: "Entraînement", organizationId: "reserve-keepers", greeting: "La maîtrise précède le rang. Les exercices de ton vaisseau restent accessibles ici." },
  { id: "clan-healer", name: "Soigneuse des délégations", role: "Soins et pigmentation", organizationId: "reserve-keepers", greeting: "Les soins ne demandent aucune allégeance. Dans l’aile pigmentaire, nous adaptions les colorations sans falsifier les marques de rang ni modifier le sang." },
  { id: "enforcer-captain", name: "Capitaine des Enforcers", role: "Preuves", organizationId: "throne-court", greeting: "Nous recevons des preuves, pas un coupable choisi à l'avance. Le roi peut entendre un dossier étayé." },
  { id: "memory-keeper", name: "Conservatrice des marques", role: "Archives", organizationId: "first-blood-houses", greeting: "Chaque marque possède un registre. Observe d'abord le trophée arrivé aux quais." },
  { id: "arena-steward", name: "Intendant des arènes", role: "THE PIT", organizationId: "first-blood-houses", greeting: "Les Chroniques sont des reconstitutions. Aucun duel n'est exigé pour rencontrer le roi." },
  { id: "rite-keeper", name: "Gardienne des rites", role: "Rites", organizationId: "first-blood-houses", greeting: "Un rang mérité ne s'efface pas quand tu changes de monde. Les anciens rites demeurent dans tes archives." },
  { id: "hunt-king", name: "Roi de la Chasse", role: "Souverain de la cité", organizationId: "throne-court", greeting: "Apporte la marque, le registre et le témoignage. Nous jugerons les preuves sans confondre cette cité avec tous les clans." },
] as const;
export const HOMEWORLD_EVIDENCE: readonly { id: HomeworldEvidenceId; label: string; description: string }[] = [
  { id: "suspect-trophy", label: "Marque du trophée suspect", description: "La prise arrivée aux quais porte une marque de conservation. Tu en fais un relevé sans t'attribuer ce trophée." },
  { id: "memory-register", label: "Registre du mausolée", description: "Le registre associe cette marque à une prise conservée dans un mausolée scellé. Cette contradiction demande un témoignage." },
  { id: "undercity-testimony", label: "Témoignage des galeries", description: "Le témoin confirme un transfert par les quais secondaires. Son récit complète le dossier, sans établir seul la culpabilité de quelqu'un." },
];
export const HOMEWORLD_REGIONS = [
  { id: "ash-marches", name: "Marches de Cendre", description: "Cendres, pistes de convois et brouteur cuirassé territorial.", sourceCompleteness: "complete-description" },
  { id: "glass-desert", name: "Désert de Verre", description: "Plaques vitrifiées et prédateur fouisseur sensible aux vibrations.", sourceCompleteness: "complete-description" },
  { id: "pillar-jungle", name: "Jungle des Piliers", description: "Itinéraires élevés et traqueur hexapode utilisant les mêmes perchoirs.", sourceCompleteness: "complete-description" },
  { id: "luminous-marshes", name: "Marais Luminescents", description: "Pistage par les rides de l'eau, racines et disparitions.", sourceCompleteness: "complete-description" },
  { id: "storm-chain", name: "Chaîne des Orages", description: "Ravins, fenêtres de vent et planeur cuirassé.", sourceCompleteness: "complete-description" },
  { id: "leviathan-coast", name: "Côte des Léviathans", description: "Marées, grottes côtières et combat depuis le rivage.", sourceCompleteness: "complete-description" },
  { id: "thermal-caves", name: "Grottes Thermiques", description: "Vapeurs, signatures brouillées et indices visuels des vibrations.", sourceCompleteness: "complete-description" },
  { id: "cold-crown", name: "Couronne Froide", description: "Très hauts massifs, glace et vestiges d'expéditions. Un carnivore isolé thermiquement laisse des indices physiques ; la préparation remplace une jauge de température punitive.", sourceCompleteness: "complete-description" },
  { id: "first-city-ruins", name: "Ruines de la Première Cité", description: "Site patrimonial, installations récentes suspectes, mécanismes de chasse, archives scellées, sentinelles et pièges.", sourceCompleteness: "complete-description" },
  { id: "forbidden-reserve", name: "Réserve Interdite", description: "Stations d'observation et confinement de créatures rapportées d'expédition. Les éventuels xénomorphes ne sont pas la faune ordinaire du monde natal.", sourceCompleteness: "complete-description" },
].map((region) => ({ ...region, status: (region.id === "ash-marches" || region.id === "glass-desert") ? "playable-introduction" as const : "playable-village" as const }));

/**
 * Complete recovered outline of the five acts. Since the 2026-12-06 campaign
 * layer (`homeworldCampaignActsV1.ts`) every act is playable as ordered steps
 * over the city scenes and the regional hunts (`status: "playable-v1"`).
 */
export const HOMEWORLD_CAMPAIGN_ACTS = [
  { id: "impossible-trophy", title: "Le Trophée impossible", description: "Examiner la cargaison, interroger les habitants et chercher le transport d'origine dans les Marches de Cendre." },
  { id: "silent-reserves", title: "Les Réserves silencieuses", description: "Enquêter sur les disparitions, les proies détournées et la traçabilité clandestine pour obtenir une audience personnelle." },
  { id: "forged-blood", title: "Le Sang falsifié", description: "Défendre un dossier contre une accusation falsifiée ; être accusé ne rend pas automatiquement Bad Blood." },
  { id: "fractured-throne", title: "Le Trône fracturé", description: "Le Porte-Cendres provoque une crise. Les alliances déterminent les soutiens et la priorité de protection d'un quartier." },
  { id: "last-hunt", title: "La Dernière Chasse", description: "Déjouer une chasse royale piégée, conserver les preuves et choisir affrontement, capture ou exposition publique. Aucun couronnement universel automatique." },
].map((act) => ({ ...act, status: "playable-v1" as const }));

export interface HomeworldPoint { id: string; label: string; kind: "ship" | "service" | "npc" | "evidence" | "audience" | "region"; districtId: string; x: number; y: number; description: string; service?: HomeworldService; npcId?: string; evidenceId?: HomeworldEvidenceId; regionId?: string }
const servicePoint = (id: string, label: string, districtId: string, x: number, y: number, service: HomeworldService, npcId: string): HomeworldPoint => ({ id, label, districtId, x, y, service, npcId, kind: "service", description: "Service partagé avec ton vaisseau : ton équipement et ta progression sont conservés." });
const regionDoors = [
  { districtId: "port", x: 1080, y: 1500 },
  { districtId: "market", x: 2180, y: 1500 },
  { districtId: "terraces", x: 2180, y: 1000 },
  { districtId: "clans", x: 3380, y: 1000 },
  { districtId: "temple", x: 3380, y: 500 },
  { districtId: "esplanade", x: 980, y: 1000 },
  { districtId: "forges", x: 3380, y: 1500 },
  { districtId: "citadel", x: 4660, y: 500 },
  { districtId: "arenas", x: 2180, y: 500 },
  { districtId: "enforcers", x: 4660, y: 1000 },
];
const HOMEWORLD_POINT_BLUEPRINTS: readonly HomeworldPoint[] = [
  { id: "personal-ship", label: "Sas de transfert orbital", kind: "ship", districtId: "port", x: 240, y: 1_500, description: "Navette locale vers ton vaisseau en orbite. Le grand vaisseau n’est pas miniaturisé sur le pad ; ta campagne et ton dossier sont conservés." },
  { id: "dock-officer-point", label: "Officier des quais", kind: "npc", districtId: "port", x: 440, y: 1_500, npcId: "dock-officer", description: "Écouter les nouvelles du convoi." },
  { id: "suspect-trophy-point", label: "Trophée du convoi", kind: "evidence", districtId: "port", x: 960, y: 1_500, evidenceId: "suspect-trophy", description: "Inspecter la marque sans prendre possession du trophée." },
  servicePoint("market-service", "Échoppe d'équipement", "market", 1_700, 1_500, "armory", "market-artisan"),
  servicePoint("forge-service", "Teinturerie des Forges · parures et dreads", "forges", 3_000, 1_500, "customization", "forge-artisan"),
  { id: "witness-point", label: "Témoin des galeries", kind: "evidence", districtId: "undercity", x: 4_400, y: 1_500, evidenceId: "undercity-testimony", npcId: "undercity-witness", description: "Comparer le registre et recueillir le témoignage avant de choisir la suite." },
  { id: "mausoleum-service", label: "Mausolée des Grandes Chasses", kind: "service", service: "mausoleum", districtId: "esplanade", x: 1130, y: 1360, description: "Consulter les archives et les reproductions d’étude. Les DLC non produits restent scellés ; aucun duel ne remplace leur campagne." },
  servicePoint("trophy-service", "Présentation des prises", "esplanade", 450, 1_000, "trophies", "trophy-herald"),
  servicePoint("training-service", "Parcours d'entraînement", "terraces", 1_700, 1_000, "training", "terrace-instructor"),
  servicePoint("medbay-service", "Maison des soins", "clans", 3_000, 1_000, "medbay", "clan-healer"),
  { id: "enforcer-point", label: "Capitaine des Enforcers", kind: "service", service: "justice", districtId: "enforcers", x: 4_400, y: 1_000, npcId: "enforcer-captain", description: "Comprendre pourquoi une audience requiert plusieurs preuves." },
  { id: "memory-register-point", label: "Registre du mausolée", kind: "evidence", districtId: "memory", x: 450, y: 500, evidenceId: "memory-register", npcId: "memory-keeper", description: "Comparer la marque relevée aux quais avec les archives." },
  { id: "memory-service", label: "Archives de chasse", kind: "service", service: "codex", districtId: "memory", x: 950, y: 500, description: "Service partagé avec ton vaisseau : ton équipement et ta progression sont conservés." },
  servicePoint("pit-service", "Entrée THE PIT", "arenas", 1_700, 500, "pit", "arena-steward"),
  { id: "temple-point", label: "Gardienne des rites", kind: "npc", districtId: "temple", x: 3_000, y: 500, npcId: "rite-keeper", description: "Faire reconnaître ton rang actuel, sans rite ni serment obligatoire." },
  { id: "audience-point", label: "Audience du Roi de la Chasse", kind: "audience", districtId: "citadel", x: 4_400, y: 500, npcId: "hunt-king", description: "Présenter le dossier et la décision expliquée au témoin." },
  ...HOMEWORLD_REGIONS.map((region, index): HomeworldPoint => ({ id: `region-${region.id}`, label: region.name, kind: "region", ...regionDoors[index], regionId: region.id, description: `${region.description} Le sentier rejoint un village de clan et son terrain de reconnaissance.` })),
];
export const HOMEWORLD_POINTS: readonly HomeworldPoint[] = HOMEWORLD_POINT_BLUEPRINTS.map((point): HomeworldPoint => {
  const position = HOMEWORLD_POINT_POSITIONS[point.id as keyof typeof HOMEWORLD_POINT_POSITIONS];
  if (!position) throw new Error(`Missing authored Homeworld position: ${point.id}`);
  return { ...point, ...position };
});

export interface HomeworldProgress { version: 1; regionHuntsV1?: HomeworldRegionHuntsV1; campaignActsV1?: HomeworldCampaignActsV1;triadCityM016?: TriadCityM016; youthCityErrandV172?: YouthCityErrandV172; childhoodV175?: ChildhoodLedgerV175; returnM039?: HomeworldReturnM039; coordinationM028?: HomeworldCoordinationM028; nextRouteM034?: HomeworldRouteM034; regionalLoopM014?: HomeworldRegionalLoopM014; packTrialM029?: HomeworldPackTrialM029; adjutantM029?: HomeworldAdjutantM029; cntlipV77:CntlipLedgerV77; locationV77?:HomeworldCheckpointV77; bibleScenesV86?:BibleSceneLedgerV86; archiveV106?:HomeworldArchiveLedgerV106; archiveComparisonV107?:HomeworldArchiveComparisonV107; cargoV108?:HomeworldCargoV108; archivePlaqueV109?:HomeworldArchivePlaqueV109; archiveContinuationV111?:HomeworldArchiveContinuationV111; arrivalRecoveryV111?:HomeworldArrivalRecoveryV111; cartographyV104?:HomeworldCartographyLedgerV104; cartographyV105?:HomeworldCartographyLedgerV105; contractsV68: HomeworldContractsV68; sideStoryV66: HomeworldSideStoryV66Progress; npcMissionsV66: NpcMissionsV66; mausoleum: MausoleumProgress; inquiry: HomeworldInquiryProgress; expeditions: { "ash-marches": HomeworldExpeditionProof | null; "glass-desert": GlassDesertProof | null }; visitedDistrictIds: string[]; evidenceIds: HomeworldEvidenceId[]; greetedNpcIds: string[]; witnessChoice: HomeworldWitnessChoice | null; audienceOutcome: HomeworldAudienceOutcome | null; relations: Record<string, number> }
const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const finite = (value: unknown, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const choices: readonly HomeworldWitnessChoice[] = ["protect", "restitution", "investigate"];
const outcomes: Record<HomeworldWitnessChoice, HomeworldAudienceOutcome> = { protect: "protected-witness", restitution: "ordered-restitution", investigate: "continued-investigation" };
export function defaultHomeworldProgress(): HomeworldProgress { return { version: 1, cntlipV77:defaultCntlipLedgerV77(), contractsV68: defaultHomeworldContractsV68(), sideStoryV66: defaultHomeworldSideStoryV66(), npcMissionsV66: defaultNpcMissionsV66(), mausoleum: defaultMausoleumProgress(), inquiry: defaultHomeworldInquiry(), expeditions: { "ash-marches": null, "glass-desert": null }, visitedDistrictIds: [], evidenceIds: [], greetedNpcIds: [], witnessChoice: null, audienceOutcome: null, relations: Object.fromEntries(HOMEWORLD_ORGANIZATIONS.map(({ id }) => [id, 0])) }; }
export function normalizeHomeworldProgress(value: unknown): HomeworldProgress {
  const clean = defaultHomeworldProgress();
  if (!record(value) || value.version !== 1) return clean;
  // Import/write inspection rejects malformed present data before normalizing;
  // legacy saves without this field start with no invitation or reserve.
  clean.cntlipV77=normalizeCntlipLedgerV77(value.cntlipV77)??defaultCntlipLedgerV77();
  // Optional regional-hunt ledger (V1): invalid entries and unknown regions are dropped; absent stays absent.
  if(value.regionHuntsV1!==undefined){const ledger=normalizeHomeworldRegionHuntsV1(value.regionHuntsV1,HOMEWORLD_REGIONS.map(region=>region.id));if(ledger)clean.regionHuntsV1=ledger;}
  // Optional five-act campaign ledger (V1): unknown steps and malformed entries are dropped; absent stays absent.
  if(value.campaignActsV1!==undefined){const ledger=normalizeHomeworldCampaignActsV1(value.campaignActsV1);if(ledger)clean.campaignActsV1=ledger;}
  if(value.locationV77!==undefined)clean.locationV77=normalizeHomeworldCheckpointV77(value.locationV77);
  if(value.bibleScenesV86!==undefined){const ledger=normalizeBibleSceneLedgerV86(value.bibleScenesV86);if(ledger)clean.bibleScenesV86=ledger;}
  if(value.archivePlaqueV109!==undefined){const ledger=normalizeHomeworldArchivePlaqueV109(value.archivePlaqueV109);if(ledger)clean.archivePlaqueV109=ledger;}
  if(value.arrivalRecoveryV111!==undefined){const ledger=normalizeHomeworldArrivalRecoveryV111(value.arrivalRecoveryV111);if(ledger)clean.arrivalRecoveryV111=ledger;}
  if(value.archiveContinuationV111!==undefined){const ledger=normalizeHomeworldArchiveContinuationV111(value.archiveContinuationV111,value.archivePlaqueV109);if(ledger)clean.archiveContinuationV111=ledger;}
  if(value.cargoV108!==undefined){const ledger=normalizeHomeworldCargoV108(value.cargoV108);if(ledger)clean.cargoV108=ledger;}
  if(value.archiveComparisonV107!==undefined){const ledger=normalizeHomeworldArchiveComparisonV107(value.archiveComparisonV107);if(ledger)clean.archiveComparisonV107=ledger;}
  if(value.archiveV106!==undefined){const ledger=normalizeHomeworldArchiveV106(value.archiveV106);if(ledger)clean.archiveV106=ledger;}
  if(value.cartographyV104!==undefined){const ledger=normalizeHomeworldCartographyV104(value.cartographyV104);if(ledger)clean.cartographyV104=ledger;}
  if(value.cartographyV105!==undefined){const ledger=normalizeHomeworldCartographyV105(value.cartographyV105);if(ledger)clean.cartographyV105=ledger;}
  const returnM039 = normalizeHomeworldReturnM039(value.returnM039);
  if (returnM039) clean.returnM039 = returnM039;
  const triadCityM016 = normalizeTriadCityM016(value.triadCityM016);
  if (triadCityM016) clean.triadCityM016 = triadCityM016;
  const coordinationM028 = normalizeHomeworldCoordinationM028(value.coordinationM028);
  if (coordinationM028) clean.coordinationM028 = coordinationM028;
  const nextRouteM034 = normalizeHomeworldRouteM034(value.nextRouteM034);
  if (nextRouteM034) clean.nextRouteM034 = nextRouteM034;
  const regionalLoopM014 = normalizeRegionalLoopM014(value.regionalLoopM014);
  if (regionalLoopM014) clean.regionalLoopM014 = regionalLoopM014;
  const packTrialM029 = normalizeHomeworldPackTrialM029(value.packTrialM029);
  if (packTrialM029) clean.packTrialM029 = packTrialM029;
  const adjutantM029 = normalizeHomeworldAdjutantM029(value.adjutantM029);
  if (adjutantM029) clean.adjutantM029 = adjutantM029;
  if (value.youthCityErrandV172 !== undefined) {
    const errand = normalizeYouthCityErrandV172(value.youthCityErrandV172);
    if (errand) clean.youthCityErrandV172 = errand;
  }
  if (value.childhoodV175 !== undefined) {
    const childhood = normalizeChildhoodV175(value.childhoodV175);
    if (childhood) clean.childhoodV175 = childhood;
  }
  clean.contractsV68 = normalizeHomeworldContractsV68(value.contractsV68);
  clean.mausoleum = normalizeMausoleumProgress(value.mausoleum);
  if (record(value.expeditions)) {
    clean.expeditions["ash-marches"] = normalizeHomeworldExpeditionProof(value.expeditions["ash-marches"]);
    // V7 saves without the second region retain their first report unchanged.
    if (clean.expeditions["ash-marches"]) clean.expeditions["glass-desert"] = normalizeGlassDesertProof(value.expeditions["glass-desert"]);
  }
  const ids = (candidate: unknown, allowed: readonly string[]) => Array.isArray(candidate) ? allowed.filter((id) => candidate.includes(id)) : [];
  clean.visitedDistrictIds = ids(value.visitedDistrictIds, HOMEWORLD_DISTRICTS.map(({ id }) => id));
  clean.greetedNpcIds = ids(value.greetedNpcIds, HOMEWORLD_NPCS.map(({ id }) => id));
  // Later evidence never survives without its prerequisites, including malformed imports.
  const evidence = ids(value.evidenceIds, HOMEWORLD_EVIDENCE.map(({ id }) => id));
  for (const item of HOMEWORLD_EVIDENCE) { if (!evidence.includes(item.id)) break; clean.evidenceIds.push(item.id); }
  if (clean.evidenceIds.length === 3 && choices.includes(value.witnessChoice as HomeworldWitnessChoice)) clean.witnessChoice = value.witnessChoice as HomeworldWitnessChoice;
  if (clean.witnessChoice && value.audienceOutcome === outcomes[clean.witnessChoice]) clean.audienceOutcome = outcomes[clean.witnessChoice];
  if (record(value.relations)) for (const { id } of HOMEWORLD_ORGANIZATIONS) clean.relations[id] = clamp(Math.trunc(finite(value.relations[id])), -100, 100);
  clean.inquiry = normalizeHomeworldInquiry(value.inquiry, inquiryPrerequisites(clean));
  clean.sideStoryV66 = normalizeHomeworldSideStoryV66(value.sideStoryV66);
  clean.npcMissionsV66 = normalizeNpcMissionsV66(value.npcMissionsV66);
  return clean;
}
export type HomeworldAction = { type: "visit"; districtId: string } | { type: "greet"; npcId: string } | { type: "inspect"; evidenceId: HomeworldEvidenceId } | { type: "choose-witness"; choice: HomeworldWitnessChoice } | { type: "audience" } | { type: "counter-inquiry"; action: HomeworldInquiryAction };
export interface HomeworldActionResult { progress: HomeworldProgress; changed: boolean; ok: boolean; message: string }
export const HOMEWORLD_WITNESS_CHOICES: readonly { id: HomeworldWitnessChoice; label: string; description: string }[] = [
  { id: "protect", label: "Protéger le témoin", description: "Demander sa protection sans révéler son refuge. Réseau des Bannis +3 ; Cour du Trône -1. Ce choix engage la première audience." },
  { id: "restitution", label: "Demander la restitution", description: "Présenter le transfert et demander la restitution de la prise au mausolée. Maisons du Premier Sang +3 ; Réseau des Bannis -1. Ce choix engage la première audience." },
  { id: "investigate", label: "Poursuivre l'enquête", description: "Maintenir le doute et demander une vérification sans désigner de coupable. Cour du Trône +2 ; Navigateurs des Étoiles +1. Ce choix engage la première audience." },
];
export function applyHomeworldAction(value: HomeworldProgress, action: HomeworldAction, context: { rankId: RankId; ownedTrophyCount: number }): HomeworldActionResult {
  const progress = normalizeHomeworldProgress(value);
  const reply = (ok: boolean, changed: boolean, message: string): HomeworldActionResult => ({ progress, ok, changed, message });
  switch (action.type) {
    case "counter-inquiry": {
      if (!record(value) || value.version !== 1) return reply(false, false, "Format Homeworld incompatible : aucun dossier modifié.");
      if (value.inquiry !== undefined && (!isHomeworldInquiryState(value.inquiry)
        || (!inquiryPrerequisites(progress) && (value.inquiry.convoyReviewed || value.inquiry.archiveReviewed || value.inquiry.approach !== null || value.inquiry.followupVerified || value.inquiry.audienceFiled))))
        return reply(false, false, "Dossier complémentaire incohérent ou incompatible : aucune écriture effectuée.");
      const result = applyHomeworldInquiry(progress, action.action);
      progress.inquiry = result.state;
      return reply(result.ok, result.changed, result.message);
    }
    case "visit": {
      const destination = HOMEWORLD_DISTRICTS.find(({ id }) => id === action.districtId);
      if (!destination) return reply(false, false, "Quartier inconnu.");
      if (progress.visitedDistrictIds.includes(destination.id)) return reply(true, false, destination.name);
      progress.visitedDistrictIds.push(destination.id); return reply(true, true, `Quartier découvert : ${destination.name}.`);
    }
    case "greet": {
      const npc = HOMEWORLD_NPCS.find(({ id }) => id === action.npcId);
      if (!npc) return reply(false, false, "Interlocuteur inconnu.");
      const first = !progress.greetedNpcIds.includes(npc.id);
      if (first) { progress.greetedNpcIds.push(npc.id); progress.relations[npc.organizationId] = clamp(progress.relations[npc.organizationId] + 1, -100, 100); }
      const rank = context.rankId === "elder" ? " Ton rang Elder est reconnu." : context.rankId === "elite" ? " Ton rang Elite est reconnu." : "";
      const trophies = npc.id === "trophy-herald" ? ` Tes archives contiennent ${Math.max(0, Math.trunc(finite(context.ownedTrophyCount)))} prise(s) personnelle(s).` : "";
      return reply(true, first, npc.greeting + rank + trophies);
    }
    case "inspect": {
      const index = HOMEWORLD_EVIDENCE.findIndex(({ id }) => id === action.evidenceId);
      if (index < 0) return reply(false, false, "Preuve inconnue.");
      if (progress.evidenceIds.includes(action.evidenceId)) return reply(true, false, "Cette preuve figure déjà dans ton dossier.");
      if (progress.evidenceIds.length !== index) return reply(false, false, index === 1 ? "Relève d'abord la marque du trophée arrivé au Port des Chasses." : "Compare d'abord la marque au registre de la Maison de la Mémoire.");
      progress.evidenceIds.push(action.evidenceId); return reply(true, true, HOMEWORLD_EVIDENCE[index].description);
    }
    case "choose-witness": {
      if (!choices.includes(action.choice)) return reply(false, false, "Décision inconnue.");
      if (progress.evidenceIds.length < 3) return reply(false, false, "Recueille la marque, le registre et le témoignage avant de décider.");
      if (progress.witnessChoice) return reply(progress.witnessChoice === action.choice, false, "Ta décision est déjà inscrite au dossier ; les conséquences ne sont pas appliquées une seconde fois.");
      progress.witnessChoice = action.choice;
      const changes: Record<HomeworldWitnessChoice, [string, number][]> = { protect: [["exile-network", 3], ["throne-court", -1]], restitution: [["first-blood-houses", 3], ["exile-network", -1]], investigate: [["throne-court", 2], ["star-navigators", 1]] };
      for (const [id, delta] of changes[action.choice]) progress.relations[id] = clamp(progress.relations[id] + delta, -100, 100);
      return reply(true, true, "Ta décision et ses conséquences sont inscrites. Présente maintenant le dossier au Roi de la Chasse.");
    }
    case "audience": {
      if (progress.audienceOutcome) return reply(true, false, "Cette première audience a déjà eu lieu. La suite de La Couronne de Cendres reste à produire.");
      if (progress.evidenceIds.length < 3 || !progress.witnessChoice) return reply(false, false, `${context.rankId === "elder" ? "Ton rang Elder est reconnu, mais le" : "Le"} roi demande un dossier : marque, registre, témoignage et décision expliquée.`);
      progress.audienceOutcome = outcomes[progress.witnessChoice];
      const text = { protect: "Le roi reçoit le dossier sans révéler le refuge et ordonne la protection du témoin.", restitution: "Le roi ordonne que la prise soit restituée au mausolée après vérification, sans condamner le témoin sur sa seule parole.", investigate: "Le roi demande une vérification des transferts et réserve son jugement. Aucun coupable n'est désigné." };
      return reply(true, true, `${text[progress.witnessChoice]} Première audience accomplie ; l'enquête générale n'est pas résolue.`);
    }
    default: return reply(false, false, "Action inconnue.");
  }
}

export function nearestHomeworldPoint(actor: Pick<HomeworldActor, "x" | "y">): HomeworldPoint | null {
  if (!Number.isFinite(actor.x) || !Number.isFinite(actor.y)) return null;
  let nearest: HomeworldPoint | null = null;
  let distance = 145;
  for (const point of HOMEWORLD_POINTS) {
    if (HOMEWORLD_INTERIOR_POINT_IDS_V64.has(point.id)) continue;
    const candidate = Math.hypot(actor.x - point.x, actor.y - point.y);
    if (candidate < distance) { distance = candidate; nearest = point; }
  }
  return nearest;
}
export function districtAtHomeworldActor(actor: Pick<HomeworldActor, "x" | "y">) {
  return districtAtHomeworldPosition(actor);
}

/** Validate and merge before durable storage; never changes honor, gear or acts. */
export function recordGlassDesertExpedition(value:HomeworldProgress,raw:unknown):HomeworldActionResult {
  const progress=normalizeHomeworldProgress(value),proof=normalizeGlassDesertProof(raw);
  const result=(ok:boolean,changed:boolean,message:string)=>({progress,ok,changed,message});
  if(!proof)return result(false,false,"Rapport du Désert incomplet ou incompatible.");
  if(!progress.expeditions["ash-marches"])return result(false,false,"Un rapport durable des Marches de Cendre est requis avant cette enquête.");
  const previous=progress.expeditions["glass-desert"];
  if(previous&&(previous.crossingRoute!==proof.crossingRoute||previous.beaconDisposition!==proof.beaconDisposition))
    return result(false,false,"Les choix de la première enquête sont conservés. Une revisite ne peut pas réécrire la traversée ni le sort de la balise.");
  const merged=previous?{...previous,secretFound:previous.secretFound||proof.secretFound,ticks:Math.min(previous.ticks,proof.ticks)}:proof;
  const changed=JSON.stringify(previous)!==JSON.stringify(merged);
  progress.expeditions["glass-desert"]=merged;
  return result(true,changed,changed?"Rapport du Désert prêt à enregistrer : détournement documenté, sans coupable désigné.":"Ce rapport et ses meilleurs relevés sont déjà conservés.");
}
