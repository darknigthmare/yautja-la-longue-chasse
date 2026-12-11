import { isShipId, shipForId, type ShipId } from '../shipCatalogue';
import type { MissionId, PlayerInventory, SaveGame } from '../types';
import { normalizeHarvestInventoryV112 } from './harvestInventoryV112';
import { EXCHANGE_MATERIAL_SPECIES_V147 } from './trophyUsagesV147';
import { ACOLYTE_FORGED_BRACER_V24, ACOLYTE_BRACER_MAINTENANCE_V25,
  acolyteBracerForV24, acolyteBracerConditionV25, acolyteBracerRepairQuoteV25,
  acolyteBracerMaterialQuoteV24, normalizeAcolyteBracerV24, wearAcolyteBracerV25,
  type AcolyteBracerClanV24, type AcolyteBracerV24 } from './companionBracerV24';
import { isResidentHoundIdV147 } from './huntingHoundsV147';
import { isAcolyteCandidateV1 } from './acolyteProfilesV1';
import { NATIVE_APPRENTICES_V3, NATIVE_APPRENTICE_IDS_V3, isNativeApprenticeV3 } from './apprenticeNativeV3';
import { apprenticeProfileV2 } from './apprenticeRosterV2';
import { apprenticeDepartureGateV3 } from './apprenticeDepartureV3';
import { apprenticeTrialAssemblyForV5 } from './apprenticeTrialV5';
import { isOriginalYautjaWardrobeEligibleV21, normalizeCompanionWardrobeStyleV21,
  companionWardrobeEqualV21, companionWardrobeForV21, type CompanionWardrobeRecordV21,
  type CompanionWardrobeStyleV21 } from './companionWardrobeV21';
import { RARE_HUNT_COMPANIONS_V1, isRareHuntCompanionV1, rareHuntCompanionGateV1 } from './rareHuntCompanionsV1';
import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1, isKnownYoungBloodV1, knownYoungBloodGateV1 } from './knownYoungBloodCompanionsV1';
import { HISTORICAL_YOUNG_BLOODS_V1, isHistoricalYoungBloodV1, historicalYoungBloodGateV1 } from './historicalYoungBloodsV1';
import { ADDITIONAL_HISTORICAL_HEROES_V20, ADDITIONAL_MEMORIAL_HEIRS_V20 } from './additionalCanonicalHeroesV20';
import { isHistoricalFarewellIdV1, historicalFarewellScriptV1, historicalFarewellWindowV1,
  historicalFarewellInspectionV1, type HistoricalFarewellRecordV1 } from './historicalFarewellsV1';
import { galacticChronologyV1 } from './galacticChronologyV1';
import { isCompanionMasteryEligibleV22, validCompanionMasteryRecordV22, MASTERY_V22_MAX_RECEIPTS,
  type CompanionMasteryRecordV22, type CompanionMasteryReceiptV22 } from './companionMasteryV22';
import { CADET_DRILL_V23_FATIGUE_CAP, CADET_DRILL_V23_FATIGUE_GAIN, CADET_DRILL_V23_LIMIT,
  cadetDrillProgramV23, cadetTrainingProofAvailableV23, isCadetDrillV23,
  validCadetTrainingRecordV23, cadetTrainingRecoverAfterHuntV23,
  type CadetTrainingRecordV23 } from './companionTrainingV23';
import { replayCadetSparringV24, validCadetSparringTapeV24,
  type CadetSparringFrameV24 } from './cadetSparringV24';
import { isCadetSparringMentorV25, cadetSparringMentorV25,
  type CadetSparringMentorIdV25 } from './cadetMentorsV25';
import { companionWardrobeBaseV21 } from './companionWardrobeV21';

import { companionLoyaltyContractV1, COMPANION_LOYALTY_CAPACITY_V1, isLoyalPilotV1, loyaltyChapterForV1, LOYALTY_CHAPTERS_COUNT_V1, type LoyaltyArcV1 } from './companionLoyaltyContractsV1';
import { apprenticeLoyaltyResponseV4 } from './apprenticeFieldLoyaltyV4';
import type { HuntInsertionOutcome } from './huntInsertion';
import { validCompanionDeathReceiptV4 } from './companionDeathV4';
import { CLAN_SHIP_RECRUITS, evaluateClanShipAccess, inspectClanShipOperations, type ClanShipNpcId } from './clanShipOperations';
import { CLAN_SHIP_INTERIOR_METRICS, CLAN_SHIP_INTERIOR_ROOMS } from './clanShipInterior';
import { isClanShipRoomId, type ClanShipRoomId } from './clanShipDocking';
import { isNearShipInterior25dStation, isShipInterior25dRoomId, type ShipInterior25dRoomId } from './shipInterior25d';
import { TRIO_MEMBERS, EXPEDITION_CARE_COST, careForExpeditionMember, assignExpeditionMember, expeditionMember, expeditionMemberIds, inspectExpeditionRoster, isExpeditionCrewId,
  normalizePlanetInsertionPlan, recruitExpeditionMember, expeditionMemberAppearance, type ExpeditionMemberId, type ExpeditionRoster, type PlanetInsertionPlan } from './planetInsertion';
import { activeSpaceRescuePresenceR1EF } from './spaceRescuePresenceR1EF';
import { spaceRescuePlayerPresenceR1EE } from './spaceRescuePresenceR1EE';

/** C1/C2 of the campaign bible. Recruitment stays in its existing owner for the
 * triad and the clan circle. This ledger owns their refits, never a second copy
 * of the person. New contacts require a fresh, bound campaign hunt. */
export const COMPANION_RESIDENCE_VERSION = 1 as const;
export const COMPANION_PILOT_IDS = ['breche', 'eclisse', 'lance-fendue', 'opale', 'silex', 'rhazor', 'cadet-sable', 'cadet-cendre', 'serpent-vanguard', 'cinder-warden',
  ...NATIVE_APPRENTICE_IDS_V3,
  'avp-scar-memory', 'avp-celtic-memory', 'avp-chopper-memory', 'phg-exalted-guest', 'avp-dark-guest',
  'avp-scar-pre2004', 'avp-celtic-pre2004', 'avp-chopper-pre2004',
  'pred-jungle-pre1987', 'pred2-city-pre1997', 'pred-jungle-memory', 'pred2-city-memory',
  ...ADDITIONAL_HISTORICAL_HEROES_V20.map(hero=>hero.id),
  ...ADDITIONAL_MEMORIAL_HEIRS_V20.map(heir=>heir.id)] as const;
export type CompanionPilotId = typeof COMPANION_PILOT_IDS[number];
export type CompanionResidentId = ExpeditionMemberId | ClanShipNpcId | CompanionPilotId;
export type CompanionQuarterKey = 'hunterAlcove' | 'humanCabin' | 'syntheticBay' | 'arborealPerch' |
  'amphibianBasin' | 'darkNest' | 'armoredKennel' | 'serekhWorkshop' | 'drakelMaintenance' | 'ossuaryDock';
export type CompanionHost = { kind: 'personal'; shipId: ShipId } | { kind: 'clan'; shipId: 'avp-predator-mothership' };
export type CompanionAvailability = 'ready' | 'recovering' | 'missing' | 'suspended' | 'dead';
export interface CompanionResidenceDefinition {
  id: CompanionResidentId; name: string; role: string; source: 'triad' | 'clan' | 'pilot';
  module: CompanionQuarterKey; moduleLabel: string; installationCost: number;
  /** Members of the expedition roster deploy here. The kennel owns the animal departure. */
  fieldReady: boolean;
}

export const COMPANION_RESIDENCE_DEFINITIONS: readonly CompanionResidenceDefinition[] = [
  ...TRIO_MEMBERS.map(member => ({ id: member.id, name: member.name, role: member.role, source: 'triad' as const,
    module: 'hunterAlcove' as const, moduleLabel: 'Alcôve de chasseur', installationCost: 20, fieldReady: true })),
  ...CLAN_SHIP_RECRUITS.map(member => ({ id: member.id, name: member.name, role: member.role, source: 'clan' as const,
    module: 'hunterAlcove' as const, moduleLabel: 'Alcôve de chasseur', installationCost: 20, fieldReady: isExpeditionCrewId(member.id) })),
  { id: 'breche', name: 'Brèche', role: 'Hell-Hound recueilli', source: 'pilot', module: 'armoredKennel',
    moduleLabel: 'Habitat blindé', installationCost: 45, fieldReady: false },
  { id: 'silex', name: 'Silex', role: 'Gardien de coursive', source: 'pilot', module: 'armoredKennel',
    moduleLabel: 'Habitat de réhabilitation', installationCost: 45, fieldReady: false },
  { id: 'rhazor', name: 'Rhazor', role: 'Matriarche d’Épines', source: 'pilot', module: 'armoredKennel',
    moduleLabel: 'Grand habitat blindé', installationCost: 45, fieldReady: false },
  { id: 'eclisse', name: 'Éclisse', role: 'Mécanicien multipode', source: 'pilot', module: 'syntheticBay',
    moduleLabel: 'Baie de maintenance', installationCost: 30, fieldReady: false },
  { id: 'lance-fendue', name: 'Lance-Fendue', role: 'Vétéran instructeur', source: 'pilot', module: 'hunterAlcove',
    moduleLabel: 'Alcôve du vétéran', installationCost: 20, fieldReady: true },
  { id: 'opale', name: 'Opale', role: 'Synthétique d’expédition', source: 'pilot', module: 'syntheticBay',
    moduleLabel: 'Baie de repos et diagnostic', installationCost: 30, fieldReady: false },
  { id: 'cadet-sable', name: 'Saar-Kesh · Cadet des dunes', role: 'Acolyte Yautja original · pisteur novice', source: 'pilot',
    module: 'hunterAlcove', moduleLabel: 'Alcôve d’apprentissage', installationCost: 20, fieldReady: true },
  { id: 'cadet-cendre', name: 'Vrakh-Sen · Cadet des cendres', role: 'Acolyte Yautja original · garde novice', source: 'pilot',
    module: 'hunterAlcove', moduleLabel: 'Alcôve d’apprentissage', installationCost: 20, fieldReady: true },
  ...NATIVE_APPRENTICES_V3.map(profile => ({ id: profile.id, name: profile.name, role: profile.role,
    source: 'pilot' as const, module: 'hunterAlcove' as const, moduleLabel: 'Alcôve d’apprentissage supervisé',
    installationCost: 20, fieldReady: true })),
  ...RARE_HUNT_COMPANIONS_V1.map(profile => ({
    id: profile.id, name: profile.name, role: profile.role, source: 'pilot' as const,
    module: 'hunterAlcove' as const, moduleLabel: 'Alcôve de champion rare',
    installationCost: 60, fieldReady: true,
  })),
  ...KNOWN_YOUNG_BLOOD_COMPANIONS_V1.map(profile => ({
    id: profile.id, name: profile.name, role: profile.discipline, source: 'pilot' as const,
    module: 'hunterAlcove' as const, moduleLabel: profile.sourceStatus.startsWith('original')
      ? 'Alcôve du rite mémoriel' : 'Alcôve d’alliance invitée',
    installationCost: 45, fieldReady: true,
  })),
  ...HISTORICAL_YOUNG_BLOODS_V1.map(person=>({
    id:person.id,name:person.name,role:"Young Blood historique, contrat avant son départ",
    source:'pilot' as const,module:'hunterAlcove' as const,
    moduleLabel:"Alcôve de chasse temporaire",installationCost:25,fieldReady:true,
  })),
];
export const companionResidenceDefinition = (id: unknown) => COMPANION_RESIDENCE_DEFINITIONS.find(entry => entry.id === id);

interface RecruitmentStep {
  id: string; title: string; description: string;
  personalRoom: ShipInterior25dRoomId; clanRoom: ClanShipRoomId;
  choices: readonly { id: string; label: string; accepted: boolean; response: string }[];
}
export interface CompanionRecruitmentDefinition {
  id: CompanionPilotId; rumour: string; missionId: MissionId; world: string;
  briefing: string; minimumScans: number; minimumScore: number;
  /** Preparation at the player's station, before the animal is transported.
   * This description establishes neither a remote call nor observed behavior. */
  preparationContext?: string;
  consent: string; steps: readonly RecruitmentStep[];
}
/** Authored secondary agreements, distinct from the eight main hunt objectives
 * and from canonical movie events. Finishing a hunt alone recruits nobody. */
export const COMPANION_RECRUITMENT: readonly CompanionRecruitmentDefinition[] = [
  ...NATIVE_APPRENTICES_V3.map(({ id, name }): CompanionRecruitmentDefinition => {
    const profile = apprenticeProfileV2(id)!;
    return { id, rumour: `${name} prépare sa première sortie supervisée`, missionId: profile.missionId,
      world: profile.origin + ' · ' + profile.clan, minimumScans: 1, minimumScore: 40,
      briefing: `Les trois enseignements de ${name} sont consignés. Avant de l’embarquer, reconnais de nouveau sa route de chasse. Il reste au camp pendant cette reconnaissance ; vous préparerez ensuite son rôle, son équipement et votre retour.`,
      consent: `${name} accepte une sortie sous ton encadrement tant que votre accord de mentorat reste actif. Son propre rite Blooded n’a pas encore été gagné. Prépare une alcôve sur la coque choisie ; aucune place n’est créée par cet accord.`,
      steps: [
        { id: 'field-role', title: profile.chapters[0], description: `${name} connaît l’exercice du camp. Pour la vraie chasse, quel rôle lui proposes-tu ?`,
          personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
            { id: 'supervised-role', label: `Travailler sa spécialité : ${profile.specialty.toLowerCase()}, sous tes signaux`, accepted: true,
              response: `Le rôle est convenu avec ${name}. Il faudra encore lui transmettre les signaux sur place et observer ce qu’il accomplit.` },
            { id: 'claim-rite', label: 'Lui attribuer Blooded avant même de partir', accepted: false,
              response: `${name} n’a pas encore accompli son épreuve personnelle. Un ordre au camp ne peut pas lui attribuer cette prise.` },
          ] },
        { id: 'field-kit', title: profile.chapters[1], description: `Prépare avec ${name} les lames de poignet, le combistick et les outils déjà prévus pour sa sortie.`,
          personalRoom: 'wall-armory', clanRoom: 'armurerie', choices: [
            { id: 'recorded-kit', label: 'Garder son équipement personnel et convenir de sa portée', accepted: true,
              response: `L’équipement de ${name} reste le sien. Vous retenez les passages où il pourra s’en servir sans frapper à travers un partenaire.` },
            { id: 'borrowed-glory', label: 'Lui promettre les armes et trophées d’un héros', accepted: false,
              response: 'Aucune arme absente ni prise étrangère ne fait partie de cet accord.' },
          ] },
        { id: 'field-return', title: profile.chapters[2], description: `Avant l’embarquement, ${name} attend que vous fixiez un signal de retour et la conduite à tenir en cas de blessure.`,
          personalRoom: 'medical-bay', clanRoom: 'soins', choices: [
            { id: 'return-together', label: 'Préparer le rappel, l’extraction et les soins nécessaires', accepted: true,
              response: 'Le plan de retour est convenu. La chasse devra encore établir qui est revenu, dans quel état et ce qui a réellement été accompli.' },
            { id: 'ignore-wound', label: 'Exiger de continuer quelle que soit sa blessure', accepted: false,
              response: 'Cet engagement supervisé exige un chemin de retour. La convalescence et un éventuel rapatriement resteront à accomplir.' },
          ] },
      ] };
  }),
  { id: 'breche', rumour: 'Un appel près d’un ancien chenil', missionId: 'jungle-vey', world: 'Oseris-IV', minimumScans: 1, minimumScore: 40,
    briefing: 'Le gardien du chenil veut revoir la piste avant de confier Brèche à un autre chasseur. Retourne dans la canopée et rapporte tes observations. Au port, il te demandera comment tu comptes approcher le chien et le rappeler.',
    consent: 'Le gardien accepte de te confier Brèche. Le chien reste au refuge avec lui tant que son habitat n’est pas prêt.',
    steps: [
      { id: 'care', title: 'Préparer le retour au calme', description: 'Le gardien désigne le collier : « Pas encore. Avant de le lui passer, dis-moi ce que tu fais s’il ne te laisse pas approcher. »', personalRoom: 'medical-bay', clanRoom: 'soins', choices: [
        { id: 'quiet-care', label: 'Isoler le bruit, examiner puis nourrir', accepted: true, response: '« D’abord le calme et l’examen. Bien. Je reste près de lui pour les premiers soins ; tu ne prendras pas sa peur pour un ordre compris. »' },
        { id: 'force', label: 'Forcer immédiatement le collier de chasse', accepted: false, response: '« Il tirera contre le collier, et tu ne sauras pas pourquoi. Nous ne commencerons pas comme ça. »' },
      ] },
      { id: 'recall', title: 'Convenir d’un essai sans proie', description: '« Quand il partira, il faudra le faire revenir. Pour le premier essai, je veux savoir à quel moment tu arrêtes, pas ce que tu espères lui faire abattre. »', personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'recall-stop', label: 'Rappel, arrêt de l’essai, retour au refuge', accepted: true, response: '« Nous essaierons le rappel, puis nous rentrerons. S’il s’agite, l’essai s’arrête là. La chasse viendra après. »' },
        { id: 'live-bait', label: 'Utiliser une cible vivante pour accélérer', accepted: false, response: '« Avec une proie devant lui, tu verras s’il sait poursuivre. Ce n’est pas ce que je te demande. Montre-moi d’abord comment tu le rappelleras. »' },
      ] },
    ] },
  { id: 'silex', rumour: 'Un chien attend derrière les balises du Paria', missionId: 'volcano-bad-blood', world: 'Cinder-12', minimumScans: 2, minimumScore: 45,
    briefing: 'Le réseau du Paria a servi à retenir un chien d’arène. Retourne dans le sanctuaire, relève les marques du réseau et neutralise les balises de la chasse. Reviens présenter le rapport avant d’approcher Silex au refuge.',
    preparationContext: 'Silex reste au refuge. Tu prépares son accueil à bord : un examen sans contrainte et un passage vers son habitat qu’il pourra quitter ou reprendre.',
    consent: 'La soigneuse confie Silex au refuge le temps des travaux. Une fois son habitat installé, le Chenil des Pisteurs pourra inscrire son accord au registre.',
    steps: [
      { id: 'rehabilitation', title: 'Préparer les soins de Silex', description: 'Prépare le premier examen. Que prévois-tu si Silex refuse de s’approcher du tapis de soins ?', personalRoom: 'medical-bay', clanRoom: 'soins', choices: [
        { id: 'quiet-exam', label: 'Prévoir un examen calme, sans le collier de contrainte', accepted: true, response: 'Tu retiens un examen sans contrainte, avec assez de recul pour Silex. Il faudra observer son approche avant de commencer les soins.' },
        { id: 'arena-collar', label: 'Prévoir le collier pour le maintenir', accepted: false, response: 'Le collier imposerait la proximité sans montrer ce que Silex accepte. Prévois un examen qu’il puisse interrompre.' },
      ] },
      { id: 'passage', title: 'Préparer son poste près du sas', description: 'Pour le futur poste près du sas, choisis un lieu de retrait. Le passage devra rester praticable pendant l’essai de rappel.', personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'clear-exit', label: 'Prévoir un passage libre et un retour au tapis', accepted: true, response: 'Tu retiens le retour au tapis comme fin de l’essai. Le rappel reste à éprouver avec Silex avant de compter dessus pour garder le sas.' },
        { id: 'block-hatch', label: 'Fermer le passage pour en faire un poste fixe', accepted: false, response: 'Un poste fermé ne laisserait plus de retrait. Garde un passage jusqu’à l’habitat.' },
      ] },
    ] },
  { id: 'rhazor', rumour: 'Des jeunes Hell-Hounds longent les tunnels sous la glace', missionId: 'ice-cryostalker', world: 'Nivalis-K', minimumScans: 2, minimumScore: 55,
    briefing: 'Une meute de Hell-Hounds s’est rapprochée de tunnels où chasse le Cryostalker. Repars sur la banquise, relève la piste et libère la route. Rhazor gardera les jeunes à l’écart tant que le passage restera dangereux.',
    preparationContext: 'Rhazor reste avec sa meute au refuge. Prépare un accueil qui lui laisse le choix de s’approcher et un passage pour rejoindre les jeunes.',
    consent: 'Le gardien accepte de préparer l’accueil de Rhazor. Elle reste avec sa meute tant que le grand habitat n’est pas installé. Les jeunes ne font pas partie de cet accueil à bord.',
    steps: [
      { id: 'pack-signs', title: 'Préparer l’approche de la meute', description: 'Reprends les observations rapportées de la banquise. Choisis comment approcher le refuge sans attirer les jeunes vers la zone de chasse.', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'leave-corridor', label: 'Prévoir un passage calme en gardant les jeunes à l’écart', accepted: true, response: 'Le détour est retenu pour l’approche. La place des jeunes devra être vérifiée avant de suivre ce passage.' },
        { id: 'take-young', label: 'Faire enlever les jeunes pour attirer Rhazor', accepted: false, response: 'Prendre les jeunes pour retenir Rhazor contredit l’accueil proposé. Prévois un passage libre vers leur refuge.' },
      ] },
      { id: 'pack-care', title: 'Prévoir les soins près du refuge', description: 'Si un jeune a besoin d’aide, comment préparer les soins tout en lui laissant un retour possible vers sa meute ?', personalRoom: 'medical-bay', clanRoom: 'soins', choices: [
        { id: 'release-care', label: 'Prévoir les soins sans entraves, près du refuge', accepted: true, response: 'Tu prévois des soins sans entraves, près du lieu de retour des jeunes. Leur approche devra être observée avant toute intervention.' },
        { id: 'move-pack', label: 'Réserver d’emblée des places de bord pour la meute', accepted: false, response: 'L’accueil proposé concerne Rhazor. Prépare les soins des jeunes près de leur refuge sans prévoir de les embarquer.' },
      ] },
      { id: 'pack-recall', title: 'Préparer l’arrêt de la poursuite', description: 'Prépare un signal d’arrêt pour une poursuite près d’un passage étroit. Si un partenaire doit battre en retraite, à quel moment rappelleras-tu Rhazor ?', personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'protected-retreat', label: 'Prévoir le rappel et protéger la voie de repli', accepted: true, response: 'Le signal d’arrêt fait partie du plan d’essai. Il restera à vérifier comment Rhazor y répond avant de compter dessus pendant une chasse.' },
        { id: 'continue-pursuit', label: 'Prolonger le rabattage au-delà du point de retour', accepted: false, response: 'Une poursuite sans point de retour abandonnerait le partenaire. Prévois la fin de l’essai autant que son départ.' },
      ] },
    ] },
  { id: 'eclisse', rumour: 'Une unité de commande répond encore', missionId: 'ruins-ancient-guardian', world: 'Acheron-Sigma', minimumScans: 2, minimumScore: 40,
    briefing: 'Un atelier reçoit encore les réponses d’Éclisse depuis Acheron-Sigma. Ses commandes ne suffisent pas à expliquer ce qui l’entoure. Repars observer les ruines ; le mécanicien veut comparer tes relevés avant de préparer son branchement.',
    consent: 'Le mécanicien te confie Éclisse. L’unité attendra à l’atelier tant que tu n’auras pas préparé sa baie et son alimentation.',
    steps: [
      { id: 'isolate', title: 'Isoler la commande de l’atelier', description: 'Le mécanicien garde la carte loin du connecteur du vaisseau. « Elle répond, oui. Je ne sais pas encore à quoi elle reste reliée. Où veux-tu commencer ? »', personalRoom: 'appearance-forge', clanRoom: 'armurerie', choices: [
        { id: 'isolated-bus', label: 'Isoler le bus avant tout branchement', accepted: true, response: '« Sur l’établi, avec une alimentation séparée. Nous regarderons ses réponses avant de lui ouvrir autre chose. »' },
        { id: 'ship-network', label: 'Brancher directement le réseau du vaisseau', accepted: false, response: 'Le mécanicien retient le câble. « Pas dans le vaisseau. Je n’y brancherai pas une commande dont je ne connais pas les liaisons. »' },
      ] },
      { id: 'calibrate', title: 'Limiter les droits de maintenance', description: '« Donne-lui une première tâche, pas tout le bord. Quels outils veux-tu lui confier, et comment l’arrêteras-tu si quelque chose se passe mal ? »', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'local-tools', label: 'Diagnostic local, outils consignés, arrêt manuel', accepted: true, response: '« Ce poste, ces outils, et un arrêt à portée de main. Je peux préparer ça. Nous élargirons son travail quand nous le connaîtrons mieux. »' },
        { id: 'all-access', label: 'Accès permanent à tous les systèmes', accepted: false, response: '« Tout le bord ? Tu n’as même pas encore vu une intervention se terminer. Choisis d’abord un poste. »' },
      ] },
    ] },
  { id: 'lance-fendue', rumour: 'Un vétéran écoute les rapports de retour', missionId: 'jungle-vey', world: 'Oseris-IV', minimumScans: 2, minimumScore: 50,
    briefing: 'Lance-Fendue ne s’intéresse pas à un ancien récit. Il veut tes observations d’une nouvelle chasse dans la canopée, puis entendre comment tu préparerais le retour avec un partenaire.',
    consent: '« Tu as pensé au retour. Je veux bien préparer tes sorties avec toi. Pour ma place à bord, nous en parlerons au quai. »',
    steps: [
      { id: 'retreat', title: 'Présenter la priorité d’extraction', description: 'Lance-Fendue pose le cas devant toi : « Ton partenaire décroche. Tu peux encore poursuivre la proie, mais vous n’avez plus de point de retour commun. Que fais-tu ? »', personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'bring-back', label: 'Sécuriser le repli et ramener le partenaire', accepted: true, response: '« Alors fixe le point de repli avant le départ. Je saurai où te retrouver. C’est avec ce chasseur-là que j’accepte de sortir. »' },
        { id: 'chase-trophy', label: 'Poursuivre la proie sans point de retour', accepted: false, response: '« Tu peux choisir de poursuivre. Mais ne me demande pas de partir avec toi sans savoir où nous devons nous retrouver. »' },
      ] },
      { id: 'boundaries', title: 'Fixer les limites de l’accord', description: '« Je peux préparer un exercice avec toi. Pour ton épreuve personnelle, mes coups ne compteront pas. Nous sommes d’accord ? »', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'own-rites', label: 'Conserver mes rites solitaires et son autonomie', accepted: true, response: '« Bien. Je garderai ma chasse, tu garderas la tienne. Nous aurons encore de quoi travailler ensemble. »' },
        { id: 'win-for-me', label: 'Lui confier mes épreuves individuelles', accepted: false, response: '« Non. Tu reviendrais avec mon combat à raconter. Ce n’est pas l’accord que je te propose. »' },
      ] },
    ] },
  { id: 'opale', rumour: 'Une expédition cherche la mémoire de son équipe', missionId: 'swamp-hydra', world: 'Naraka-Delta', minimumScans: 2, minimumScore: 40,
    briefing: 'Opale cherche à comprendre ce qui est arrivé à son équipe sur Naraka-Delta. Elle demande des observations récentes du terrain, pas une conclusion arrangée pour la convaincre de partir avec toi.',
    consent: '« Je travaillerai avec toi. Je garde mes souvenirs, et je te dirai quand je refuse une sortie. Pour la baie, nous verrons au quai. »',
    steps: [
      { id: 'memory', title: 'Restituer le dossier d’expédition', description: '« Donne-moi tout ce que tu as relevé. Même les passages où tu n’as rien compris. Je préfère une question à une réponse inventée sur mon équipe. »', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'full-report', label: 'Remettre le rapport entier avec ses incertitudes', accepted: true, response: 'Opale parcourt les relevés. « Il reste des blancs. Au moins, tu ne les as pas remplis à ma place. »' },
        { id: 'wipe-memory', label: 'Effacer les souvenirs avant l’activation', accepted: false, response: '« Tu veux mes compétences sans ce que j’ai vécu. Tu n’auras pas cet accord. »' },
      ] },
      { id: 'autonomy', title: 'Préparer un espace choisi', description: 'Opale regarde les connexions proposées. « Je veux pouvoir couper cette liaison moi-même. Me préparer une baie ne te donne pas mes décisions. »', personalRoom: 'medical-bay', clanRoom: 'soins', choices: [
        { id: 'consent', label: 'Garantir son autonomie et un réseau isolable', accepted: true, response: '« Une liaison que je peux isoler. Cela me convient. Il reste à décider si nous partons ensemble. »' },
        { id: 'override', label: 'Exiger une commande d’obéissance permanente', accepted: false, response: '« Alors tu cherches un outil, pas une alliée. Ce ne sera pas moi. »' },
      ] },
    ] },
  /** Two NEW original cadets. Acquisition follows the existing network:
   * completed hunt -> accepted contact -> fresh bound hunt -> three training
   * decisions -> explicit agreement -> reserve -> physical quarter.
   * Their field duty uses the original expedition lease after training and berth. */
  { id: 'cadet-sable', rumour: 'Un cadet relève les anciennes pistes des dunes', missionId: 'desert-sandmaw', world: 'Serekh-9 · lignée de pisteurs originale', minimumScans: 2, minimumScore: 55,
    briefing: 'Un jeune Yautja cherche un mentor. Accepte le dossier et rapporte une NOUVELLE reconnaissance des dunes, puis présente les preuves au lieu de déclarer sa chasse terminée.',
    consent: "Saar-Kesh reconnaît ton mentorat. Il rejoint d’abord la réserve ; pour une chasse en trio, achète et confirme son alcôve sur une coque autorisée. Ses quêtes de loyauté et sa progression de rang restent à produire.",
    steps: [
      { id: 'lecture', title: 'Lire la piste avant d\'attaquer', description: 'Le novice signale une proie au-delà des roches et un retour difficile.', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'map-return', label: 'Baliser le retour et attendre les preuves', accepted: true, response: 'Il consigne le retour et l\'incertitude de la piste.' },
        { id: 'rush', label: 'Charger immédiatement, sans repère', accepted: false, response: 'Le novice refuse de risquer un frère pour la vitesse.' },
      ] },
      { id: 'retenue', title: 'La retenue du pisteur', description: 'Dans l\'aire, le partenaire d\'exercice est blessé alors que la proie s\'éloigne.', personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'protect', label: 'Couvrir puis évacuer le partenaire', accepted: true, response: 'Le cadet cesse sa poursuite et sécurise le repli.' },
        { id: 'trophy', label: 'Finir la chasse sans lui', accepted: false, response: 'Il refuse un mentor qui abandonne l\'équipe.' },
      ] },
      { id: 'serment', title: 'Un apprenti conserve ses rites', description: 'Le novice demande que ses marques et ses armes soient gagnées par ses propres épreuves.', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'respect', label: 'Reconnaître son autonomie et ses futurs rites', accepted: true, response: 'Saar-Kesh accepte d\'apprendre auprès de toi.' },
        { id: 'purchase-honor', label: 'Acheter ses marques de chasse', accepted: false, response: 'Le cadet refuse de vendre son honneur.' },
      ] },
    ] },
  { id: 'cadet-cendre', rumour: 'Le jeune gardien du feu cherche un maître de repli', missionId: 'volcano-bad-blood', world: 'Cinder-12 · communauté des veilleurs originale', minimumScans: 2, minimumScore: 55,
    briefing: 'Vrakh-Sen a perdu la piste de son mentor pendant une contre-chasse. Accepte l\'appel, effectue une NOUVELLE chasse à Cinder-12, distingue un suspect d\'un Bad Blood condamné et prépare un repli.',
    consent: "Vrakh-Sen accepte la formation. L’accord le place en réserve, sans grade d’Elite ; après l’installation d’une alcôve et son affectation il peut accompagner deux chasseurs, avec statistiques de novice.",
    steps: [
      { id: 'preuve', title: 'La preuve avant la lame', description: 'Un masque accuse un chasseur, mais le relevé ne prouve pas sa culpabilité.', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'verify', label: 'Comparer les traces et écouter un deuxième témoin', accepted: true, response: 'Il refuse de confondre accusation et condamnation.' },
        { id: 'condemn', label: 'Le proclamer Bad Blood sans jugement', accepted: false, response: 'Le cadet ne répète pas une accusation non démontrée.' },
      ] },
      { id: 'rempart', title: 'L\'arrière-garde du retour', description: 'Une équipe doit franchir le sas pendant qu\'un blessé reste au sol.', personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'cover', label: 'Tenir le passage et protéger l\'extraction', accepted: true, response: 'Vrakh-Sen se place au seuil et couvre l\'équipe.' },
        { id: 'chase', label: 'Quitter la position pour un trophée', accepted: false, response: 'Le cadet refuse d\'abandonner son poste.' },
      ] },
      { id: 'serment', title: 'Droit au rang et formation', description: 'Le cadet souhaite conserver son biomask et ses preuves sous le contrôle de son clan.', personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'mentor', label: 'Former le cadet sans attribuer un grade fictif', accepted: true, response: 'Il signe un accord d\'apprentissage et reste autonome.' },
        { id: 'instant-elite', label: 'Lui attribuer Elite sans rite', accepted: false, response: 'Il rejette un titre non gagné.' },
      ] },
    ] },
  /** Two rare, original late-game hunters. They remain entirely separate
   * from licensed Viper and deceased Wolf, and enter the normal reserve. */
  { id: 'serpent-vanguard', rumour: "Une lame mercenaire du Serpent exige une preuve d'Elite", missionId: 'fungal-hivemind', world: "Mycora-V · Serpent Clan (allié original)",
    minimumScans: 3, minimumScore: 80,
    briefing: "Sevrak est un chasseur du Serpent, distinct de Viper. Il ne vendra ni son honneur ni ses lames. Prouve ton rang d’Elite et ta réputation dans la canopée et les ruines ; après son accord, rapporte de la ruche trois relevés nets et une chasse menée avec maîtrise.", consent: "Sevrak consent à accompagner les chasseurs reconnus, en réservant ses propres contrats. Le Blade Fighter et les insignes de Viper ne sont pas inclus ; installe une alcôve de champion avant tout déploiement.",
    steps: [
      { id: "serpent-proof", title: "Identifier la vraie proie", description: "L'éclaireur propose trois signaux; l'un est un faux appel utilisé pour déplacer le clan dans une ruche.", personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'cross-check', label: "Comparer la piste aux scans et noter l'incertitude", accepted: true, response: "Le pisteur admet une route sûre au lieu d'un trophée facile." },
        { id: 'blind-hunt', label: "Entrer sans vérification", accepted: false, response: "Sevrak refuse une chasse sans retour vers le clan." },
      ] },
      { id: "serpent-blades", title: "Les lames et la retenue", description: "En entraînement, un novice s'expose à une double lame pendant un duel de prestige.", personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'safe-stance', label: "Stopper la lame et assurer le retrait du novice", accepted: true, response: "Sevrak reconnaît le contrôle du geste comme la vraie maîtrise." },
        { id: 'flourish', label: "Terminer le duel malgré l'apprenti", accepted: false, response: "Il rompt l'exercice avant qu'un cadet ne soit mutilé." },
      ] },
      { id: "serpent-oath", title: "Le contrat libre du Serpent", description: "Sevrak n'obéit pas automatiquement aux étrangers et exige un droit de refus sur les trophées de son clan.", personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'respect-clan', label: "Confirmer son autonomie et les droits des deux clans", accepted: true, response: "Un champion du Serpent accepte le pacte en gardant son serment propre." },
        { id: 'purchase-viper', label: "Acheter l'allégeance ou le masque de Viper", accepted: false, response: "Sevrak rappelle qu'un chef et ses armes ne sont pas à vendre." },
      ] },
    ] },
  { id: 'cinder-warden', rumour: "Un porteur de mémoire de confinement cherche justice", missionId: 'volcano-bad-blood', world: "Cinder-12 · tradition mémorielle originale",
    minimumScans: 3, minimumScore: 85,
    briefing: "Cendre-de-Fer porte la mémoire des chasseurs de confinement ; il ne prétend être ni Wolf ni son héritier. Gagne la reconnaissance des Elites, prouve ta tenue face à la ruche et au cryostalker, puis rapporte de Cinder-12 trois relevés nets et la preuve d’une contre-chasse maîtrisée.", consent: "Cendre-de-Fer accepte un pacte de confinement responsable et rejoint la réserve. Le chasseur Wolf demeure mort ; ses masques, armes et prestations du film ne sont pas attribués. L'alcôve de champion doit être construite avant toute expédition.",
    steps: [
      { id: "warden-evidence", title: "Une preuve avant la vendetta", description: "Un signal accuse un étranger d'avoir transmis une contamination, mais le biomask est partiellement corrompu.", personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'preserve-proof', label: "Préserver le dossier et comparer les témoins", accepted: true, response: "Il préfère un coupable prouvé à une vengeance déshonorante." },
        { id: 'condemn-unknown', label: "Exécuter immédiatement le premier suspect", accepted: false, response: "Le veilleur refuse de punir une proie dont la faute n'est pas établie." },
      ] },
      { id: "warden-containment", title: "La porte du dernier vivant", description: "Une simulation met le clan face à une brèche et à un blessé à l'extérieur du sas.", personalRoom: 'training-arena', clanRoom: 'entrainement', choices: [
        { id: 'close-safe', label: "Organiser l'extraction protégée et isoler la zone", accepted: true, response: "Il prépare la route des survivants avant le verrou." },
        { id: 'shut-on-wounded', label: "Fermer sur le blessé pour récupérer le trophée", accepted: false, response: "Le rite de confinement n'est pas une permission de tuer des innocents." },
      ] },
      { id: "warden-memory", title: "Transmettre sans usurper", description: "Devant les archives, le porteur doit choisir comment conserver la mémoire des derniers instants d'un chasseur mort.", personalRoom: 'clan-archives', clanRoom: 'archives', choices: [
        { id: 'memorial-oath', label: "Rendre les preuves au mausolée et conserver l'identité originale", accepted: true, response: "La mémoire est honorée sans donner aux vivants le nom d'un mort." },
        { id: 'revive-master', label: "Faire revenir Wolf comme membre de l'escouade", accepted: false, response: "Il refuse de falsifier l'histoire pour obtenir une arme." },
      ] },
    ] },
  ...KNOWN_YOUNG_BLOOD_COMPANIONS_V1.map(profile => ({
    id:profile.id,rumour:"Une rencontre historique à négocier : "+profile.name,
    missionId:profile.missionId as MissionId,
    world:profile.sourceContinuity+" · rencontre alternative propre au fan-game",
    minimumScans:profile.minimumScans,minimumScore:profile.minimumScore,
    briefing:profile.description+" Pour proposer l’accord, termine les deux chasses préalables, puis une NOUVELLE chasse liée à "+profile.missionId+".",
    consent:profile.sourceStatus.startsWith('original')
      ? profile.name+" accepte comme individu original de son clan, sans faire revenir "+profile.sourceCharacter+" ni usurper ses biens. Installe une alcôve réelle."
      : profile.name+" accepte une alliance exceptionnelle NON canonique dans cette campagne alternative, en conservant son grade, son histoire et son droit de refus. Installe son quartier.",
    steps:profile.recruitmentSteps.map(step=>({...step,
      personalRoom:step.personalRoom as ShipInterior25dRoomId,
      clanRoom:step.clanRoom as ClanShipRoomId})),
  })),
  ...HISTORICAL_YOUNG_BLOODS_V1.map(person=>({
    id:person.id,rumour:"Un Young Blood prépare un rite encore à venir : "+person.name,
    missionId:person.missionId as MissionId,
    world:"Ligne galactique avant "+person.fateYear+" · "+person.sourceContinuity,
    minimumScans:person.minimumScans,minimumScore:person.minimumScore,
    briefing:person.name+" est toujours vivant. Une chasse personnelle et trois préparations peuvent précéder son départ pour "+person.sourceContinuity+" en "+person.fateYear+". Les contrats ne changent pas son destin connu.",
    consent:person.name+" accepte de chasser temporairement avec toi. Il garde ses armes, son masque, son identité et son obligation de partir pour "+person.sourceContinuity+" en "+person.fateYear+". Son alcôve coûte 25 marques.",
    steps:person.recruitmentSteps.map(step=>({...step,
      personalRoom:step.personalRoom as ShipInterior25dRoomId,
      clanRoom:step.clanRoom as ClanShipRoomId})),
  })),
];
export const companionRecruitmentDefinition = (id: unknown) => COMPANION_RECRUITMENT.find(entry => entry.id === id);

export interface CompanionContact {
  id: CompanionPilotId; stage: 'discovered' | 'accepted' | 'proven' | 'recruited'; step: number;
  baselineAttempts: number; baselineCompletions: number; encounterRun: number | null;
  proof: { missionId: MissionId; encounterRun: number; completedAt: string; score: number; scans: number } | null;
}
export interface CompanionInstallation { host: CompanionHost; module: CompanionQuarterKey; berth: number; completedRevision: number }
export interface CompanionRefit { host: CompanionHost; stage: 'planned' | 'funded'; reservedMarks: number; berth: number | null }
export interface CompanionResident {
  id: CompanionResidentId; assignment: CompanionHost | null; installation: CompanionInstallation | null;
  refit: CompanionRefit | null; relation: 'active' | 'suspended';
  /** An existing clan duty remains in force while its first refit is planned.
   * This preserves a historic appointment, without inventing a new quarter. */
  legacyClanPost: boolean;
  /** The mission lease owns actual field participation. */
  deployment: { missionId: MissionId; encounterRun: number; shipId: ShipId } | null;
}
export interface CompanionResidenceState {
  version: typeof COMPANION_RESIDENCE_VERSION; ownerCreatedAt: string; revision: number;
  /** Total persons including the player, matching the bible's 7 / 13 / 19. */
  clanCapacity: 7 | 13 | 19;
  contacts: CompanionContact[]; members: CompanionResident[];
  /** Additive V1 sidecar. Omitted from old saves; written only on an explicit
   * personal quest action and never derived from stored scores. */
  loyalty?: LoyaltyArcV1[];
  /** A conversation-only memorial sidecar. Retained after film departures,
   * and never interpreted as an item or a replacement for six loyalty hunts. */
  historicalFarewellsV1?: HistoricalFarewellRecordV1[];
  /** Personal outfit of consenting original Yautja. Additive, never a new unit,
   * rank, armour bonus or canonical mask. Records survive reserve/medical leave. */
  wardrobesV21?: CompanionWardrobeRecordV21[];
  /** A verified, bounded field-history sidecar. XP and levels are derived
   * from extraction receipts, never arbitrary editable points. */
  masteryV22?: CompanionMasteryRecordV22[];
  /** A three-stage, source-verified station drill per original cadet. This
   * sidecar neither grants hunt XP nor creates a duplicate crew member. */
  trainingV23?: CadetTrainingRecordV23[];
  /** A real, clan-material forged original bound to a single consenting ally.
   * Styling belongs to wardrobesV21; issued hardware does not. */
  bracersV24?: AcolyteBracerV24[];
}
export type CompanionResidenceInspection = { status: 'absent' | 'valid' | 'future-version' | 'invalid-save'; state: CompanionResidenceState | null };

const object = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === 'object' && !Array.isArray(raw) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(raw)) && Reflect.ownKeys(raw).every(key => typeof key === 'string' &&
    Object.getOwnPropertyDescriptor(raw, key)?.enumerable && 'value' in Object.getOwnPropertyDescriptor(raw, key)!);
const exact = (raw: Record<string, unknown>, keys: readonly string[]) => Reflect.ownKeys(raw).length === keys.length && keys.every(key => Object.hasOwn(raw, key));
const count = (raw: unknown): raw is number => Number.isSafeInteger(raw) && Number(raw) >= 0 && Number(raw) < Number.MAX_SAFE_INTEGER;
const identity = (raw: unknown): raw is string => typeof raw === 'string' && raw.length > 0 && raw.length <= 160 && raw.trim() === raw && !/[\x00-\x1f\x7f]/.test(raw);
const missionIds: readonly MissionId[] = ['jungle-vey', 'ice-cryostalker', 'volcano-bad-blood', 'swamp-hydra', 'desert-sandmaw', 'ocean-leviathan', 'fungal-hivemind', 'ruins-ancient-guardian'];
const mission = (raw: unknown): raw is MissionId => missionIds.includes(raw as MissionId);
const host = (raw: unknown): raw is CompanionHost => object(raw) && exact(raw, ['kind', 'shipId']) &&
  (raw.kind === 'clan' ? raw.shipId === 'avp-predator-mothership' : raw.kind === 'personal' && isShipId(raw.shipId));
export const sameCompanionHost = (a: CompanionHost | null | undefined, b: CompanionHost | null | undefined): boolean => !!a && !!b && a.kind === b.kind && a.shipId === b.shipId;
export const companionHostLabel = (target: CompanionHost | null): string => !target ? 'Réserve du réseau' : target.kind === 'clan' ? 'Clan Ship AVP' : shipForId(target.shipId).name;

const PERSONAL_ROOMS: readonly ShipInterior25dRoomId[] = ['wall-armory', 'clan-archives', 'appearance-forge', 'launch-airlock'];
const CLAN_ROOMS: readonly ClanShipRoomId[] = ['entrainement', 'archives', 'armurerie', 'soins', 'hangar', 'trophees'];
export function companionBerthRoom(target: CompanionHost, berth: number): ShipInterior25dRoomId | ClanShipRoomId {
  return target.kind === 'personal' ? PERSONAL_ROOMS[berth] : CLAN_ROOMS[berth % CLAN_ROOMS.length];
}
/** A declared project layout budget, not a canonical spacecraft measurement. */
export function companionBerthCapacity(target: CompanionHost, state: CompanionResidenceState): number {
  if (target.kind === 'clan') return state.clanCapacity - 1;
  return personalBerthCapacity(target.shipId);
}
const personalBerthCapacity = (shipId: ShipId) => ['escape-pod', 'fighter', 'glider', 'fleet'].includes(shipForId(shipId).role) ? 0 : PERSONAL_ROOMS.length;
function compatibleBerth(definition: CompanionResidenceDefinition, target: CompanionHost, berth: number): boolean {
  const room = companionBerthRoom(target, berth);
  if (definition.module === 'armoredKennel') {
    if (definition.id === 'rhazor' && target.kind === 'personal' &&
        !['carrier', 'mothership'].includes(shipForId(target.shipId).role)) return false;
    return room === 'launch-airlock' || room === 'hangar';
  }
  if (definition.module === 'syntheticBay') return ['clan-archives', 'appearance-forge', 'archives', 'armurerie'].includes(room);
  return true;
}

export function createCompanionResidence(ownerCreatedAt: string): CompanionResidenceState {
  if (!identity(ownerCreatedAt)) throw new TypeError('Propriétaire de campagne invalide.');
  return { version: COMPANION_RESIDENCE_VERSION, ownerCreatedAt, revision: 0, clanCapacity: 7, contacts: [], members: [] };
}

/** No catalogue-driven migration, and no discarded foreign/future data. */
export function inspectCompanionResidence(raw: unknown, ownerCreatedAt: string): CompanionResidenceInspection {
  if (raw === undefined || raw === null) return { status: 'absent', state: null };
  if (object(raw) && count(raw.version) && raw.version > COMPANION_RESIDENCE_VERSION) return { status: 'future-version', state: null };
  const invalid: CompanionResidenceInspection = { status: 'invalid-save', state: null };
  const hasLoyalty = object(raw) && Object.hasOwn(raw, 'loyalty');
  const hasFarewells = object(raw) && Object.hasOwn(raw, 'historicalFarewellsV1');
  const hasWardrobes = object(raw) && Object.hasOwn(raw, 'wardrobesV21');
  const hasMastery = object(raw) && Object.hasOwn(raw, 'masteryV22');
  const hasTraining = object(raw) && Object.hasOwn(raw, 'trainingV23');
  const hasBracersV24 = object(raw) && Object.hasOwn(raw, 'bracersV24');
  if (!object(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'revision', 'clanCapacity', 'contacts', 'members',
    ...(hasLoyalty ? ['loyalty'] : []), ...(hasFarewells ? ['historicalFarewellsV1'] : []),
    ...(hasWardrobes ? ['wardrobesV21'] : []), ...(hasMastery ? ['masteryV22'] : []),
    ...(hasTraining ? ['trainingV23'] : []), ...(hasBracersV24 ? ['bracersV24'] : [])]) ||
      raw.version !== COMPANION_RESIDENCE_VERSION || raw.ownerCreatedAt !== ownerCreatedAt || !identity(ownerCreatedAt) ||
      !count(raw.revision) || typeof raw.clanCapacity !== 'number' || ![7, 13, 19].includes(raw.clanCapacity) || !Array.isArray(raw.contacts) ||
      raw.contacts.length > COMPANION_PILOT_IDS.length || !Array.isArray(raw.members) || raw.members.length > COMPANION_RESIDENCE_DEFINITIONS.length) return invalid;
  const contacts: CompanionContact[] = [];
  for (const value of raw.contacts) {
    if (!object(value) || !exact(value, ['id', 'stage', 'step', 'baselineAttempts', 'baselineCompletions', 'encounterRun', 'proof'])) return invalid;
    const definition = companionRecruitmentDefinition(value.id);
    if (!definition || contacts.some(entry => entry.id === value.id) || !['discovered', 'accepted', 'proven', 'recruited'].includes(String(value.stage)) ||
        !count(value.step) || value.step > definition.steps.length || !count(value.baselineAttempts) || !count(value.baselineCompletions) ||
        (value.encounterRun !== null && (!count(value.encounterRun) || value.encounterRun < value.baselineAttempts)) ||
        (value.stage !== 'accepted' && value.encounterRun !== null)) return invalid;
    if (value.stage === 'discovered' || value.stage === 'accepted') {
      if (value.step !== 0 || value.proof !== null) return invalid;
    } else {
      const proof = value.proof;
      if (!object(proof) || !exact(proof, ['missionId', 'encounterRun', 'completedAt', 'score', 'scans']) ||
          proof.missionId !== definition.missionId || !count(proof.encounterRun) || proof.encounterRun < value.baselineAttempts ||
          !identity(proof.completedAt) || !Number.isFinite(Date.parse(proof.completedAt)) ||
          !count(proof.score) || proof.score > 100 || proof.score < definition.minimumScore || !count(proof.scans) || proof.scans < definition.minimumScans ||
          (value.stage === 'recruited' && value.step !== definition.steps.length)) return invalid;
    }
    contacts.push(JSON.parse(JSON.stringify(value)) as CompanionContact);
  }
  const members: CompanionResident[] = [];
  for (const value of raw.members) {
    if (!object(value) || !exact(value, ['id', 'assignment', 'installation', 'refit', 'relation', 'legacyClanPost', 'deployment'])) return invalid;
    const definition = companionResidenceDefinition(value.id);
    if (!definition || members.some(entry => entry.id === value.id) || !['active', 'suspended'].includes(String(value.relation)) ||
        (value.assignment !== null && !host(value.assignment)) || typeof value.legacyClanPost !== 'boolean' ||
        (value.legacyClanPost && (definition.source !== 'clan' || value.assignment !== null || value.installation !== null || value.deployment !== null))) return invalid;
    if (definition.source === 'pilot' && !contacts.some(entry => entry.id === value.id && entry.stage === 'recruited')) return invalid;
    if (value.installation !== null) {
      const installation = value.installation;
      if (!object(installation) || !exact(installation, ['host', 'module', 'berth', 'completedRevision']) || !host(installation.host) ||
          installation.module !== definition.module || !count(installation.berth) || !count(installation.completedRevision) ||
          installation.completedRevision < 1 || installation.completedRevision > raw.revision ||
          !sameCompanionHost(value.assignment as CompanionHost | null, installation.host) ||
          installation.berth >= (installation.host.kind === 'clan' ? raw.clanCapacity - 1 : personalBerthCapacity(installation.host.shipId)) ||
          !compatibleBerth(definition, installation.host, installation.berth)) return invalid;
    }
    if ((value.assignment === null) !== (value.installation === null)) return invalid;
    if (value.refit !== null) {
      const refit = value.refit;
      if (!object(refit) || !exact(refit, ['host', 'stage', 'reservedMarks', 'berth']) || !host(refit.host) ||
          !['planned', 'funded'].includes(String(refit.stage)) || !count(refit.reservedMarks) ||
          (refit.stage === 'planned' ? refit.reservedMarks !== 0 || refit.berth !== null :
            refit.reservedMarks !== definition.installationCost || !count(refit.berth) ||
            refit.berth >= (refit.host.kind === 'clan' ? raw.clanCapacity - 1 : personalBerthCapacity(refit.host.shipId)) ||
            !compatibleBerth(definition, refit.host, refit.berth))) return invalid;
      if (sameCompanionHost(value.assignment as CompanionHost | null, refit.host)) return invalid;
    }
    if (value.deployment !== null) {
      const deployment = value.deployment;
      if (!definition.fieldReady || !object(deployment) || !exact(deployment, ['missionId', 'encounterRun', 'shipId']) ||
          !mission(deployment.missionId) || !count(deployment.encounterRun) || !isShipId(deployment.shipId) ||
          !host(value.assignment) || value.assignment.kind !== 'personal' || value.assignment.shipId !== deployment.shipId ||
          value.refit !== null || value.relation !== 'active') return invalid;
    }
    members.push(JSON.parse(JSON.stringify(value)) as CompanionResident);
  }
  if (contacts.some(contact => contact.stage === 'recruited' && !members.some(member => member.id === contact.id))) return invalid;
  if (contacts.filter(contact => contact.stage === 'accepted').length > 1) return invalid;
  const loyalty: LoyaltyArcV1[] = [];
  if (hasLoyalty) {
    if (!Array.isArray(raw.loyalty) || raw.loyalty.length > COMPANION_LOYALTY_CAPACITY_V1) return invalid;
    for (const arc of raw.loyalty) {
      if (!object(arc) || !exact(arc, ['id', 'chapterIndex', 'status', 'receipts', 'lastChoiceId']) ||
          !isLoyalPilotV1(arc.id) || loyalty.some(existing => existing.id === arc.id) ||
          !(companionResidenceDefinition(arc.id)?.source === 'clan'
            ? members.some(member => member.id === arc.id)
            : contacts.some(contact => contact.id === arc.id && contact.stage === 'recruited')) ||
          !count(arc.chapterIndex) || arc.chapterIndex > LOYALTY_CHAPTERS_COUNT_V1 ||
          !['active', 'awaiting-debrief', 'pledged', 'independent'].includes(String(arc.status)) ||
          !Array.isArray(arc.receipts) || arc.receipts.length > LOYALTY_CHAPTERS_COUNT_V1 ||
          (arc.lastChoiceId !== null && !identity(arc.lastChoiceId))) return invalid;
      const expectedReceipts = arc.chapterIndex + (arc.status === 'awaiting-debrief' ? 1 : 0);
      if (arc.receipts.length !== expectedReceipts ||
          ((arc.status === 'pledged' || arc.status === 'independent') && arc.chapterIndex !== LOYALTY_CHAPTERS_COUNT_V1) ||
          ((arc.status === 'active' || arc.status === 'awaiting-debrief') && arc.chapterIndex >= LOYALTY_CHAPTERS_COUNT_V1))
        return invalid;
      const chapters = companionLoyaltyContractV1(arc.id)!.chapters;
      const used = new Set<string>();
      for (let index = 0; index < arc.receipts.length; index++) {
        const receipt = arc.receipts[index], chapter = chapters[index];
        if (!object(receipt) || !exact(receipt, ['questId', 'missionId', 'encounterRun', 'score', 'scans', 'completedAt']) ||
            receipt.questId !== chapter.questId || receipt.missionId !== chapter.missionId ||
            !count(receipt.encounterRun) || !count(receipt.score) || receipt.score > 100 ||
            receipt.score < chapter.requiredScore || !count(receipt.scans) || receipt.scans < chapter.requiredScans ||
            !identity(receipt.completedAt) || !Number.isFinite(Date.parse(receipt.completedAt)) ||
            used.has(receipt.missionId + ':' + receipt.encounterRun)) return invalid;
        used.add(receipt.missionId + ':' + receipt.encounterRun);
      }
      if (arc.status === 'awaiting-debrief' && arc.lastChoiceId !== null) return invalid;
      if (arc.status === 'pledged' && arc.lastChoiceId !== 'pledged' ||
          arc.status === 'independent' && arc.lastChoiceId !== 'independent' ||
          arc.status === 'active' && (arc.chapterIndex === 0 ? arc.lastChoiceId !== null : arc.lastChoiceId !== 'respect'))
        return invalid;
      loyalty.push(JSON.parse(JSON.stringify(arc)) as LoyaltyArcV1);
    }
  }
  const historicalFarewellsV1:HistoricalFarewellRecordV1[] = [];
  if(hasFarewells){
    if(!Array.isArray(raw.historicalFarewellsV1)||raw.historicalFarewellsV1.length>12)return invalid;
    for(const farewell of raw.historicalFarewellsV1){
      if(!historicalFarewellInspectionV1(farewell)||
         historicalFarewellsV1.some(existing=>existing.id===farewell.id)||
         !members.some(member=>member.id===farewell.id)||
         !contacts.some(contact=>contact.id===farewell.id&&contact.stage==='recruited'))
        return invalid;
      historicalFarewellsV1.push(JSON.parse(JSON.stringify(farewell)) as HistoricalFarewellRecordV1);
    }
  }
  const wardrobesV21: CompanionWardrobeRecordV21[] = [];
  if (hasWardrobes) {
    if (!Array.isArray(raw.wardrobesV21) || raw.wardrobesV21.length > COMPANION_RESIDENCE_DEFINITIONS.length ||
        (raw.revision === 0 && raw.wardrobesV21.length > 0)) return invalid;
    for (const item of raw.wardrobesV21) {
      if (!object(item) || !exact(item, ['id', 'style']) ||
          !isOriginalYautjaWardrobeEligibleV21(item.id) ||
          !members.some(member => member.id === item.id) ||
          (companionResidenceDefinition(item.id)?.source === 'pilot' &&
            !contacts.some(contact=>contact.id===item.id && contact.stage==='recruited')) ||
          wardrobesV21.some(existing => existing.id === item.id)) return invalid;
      const style = normalizeCompanionWardrobeStyleV21(item.style);
      if (!style) return invalid;
      wardrobesV21.push({ id: item.id, style });
    }
  }
  const masteryV22: CompanionMasteryRecordV22[] = [];
  if (hasMastery) {
    if (!Array.isArray(raw.masteryV22) || raw.masteryV22.length > COMPANION_RESIDENCE_DEFINITIONS.length)
      return invalid;
    for (const candidate of raw.masteryV22) {
      if (!validCompanionMasteryRecordV22(candidate) ||
          masteryV22.some(record => record.id === candidate.id) ||
          !members.some(member => member.id === candidate.id) ||
          (companionResidenceDefinition(candidate.id)?.source === 'pilot' &&
            !contacts.some(contact => contact.id === candidate.id && contact.stage === 'recruited')))
        return invalid;
      masteryV22.push(JSON.parse(JSON.stringify(candidate)) as CompanionMasteryRecordV22);
    }
  }
  const trainingV23: CadetTrainingRecordV23[] = [];
  if (hasTraining) {
    if (!Array.isArray(raw.trainingV23) || raw.trainingV23.length > 2) return invalid;
    for (const candidate of raw.trainingV23) {
      if (!validCadetTrainingRecordV23(candidate) ||
          trainingV23.some(record => record.id === candidate.id) ||
          !members.some(member => member.id === candidate.id) ||
          !contacts.some(contact => contact.id === candidate.id && contact.stage === 'recruited'))
        return invalid;
      const mastery = masteryV22.find(record => record.id === candidate.id);
      if (!mastery) return invalid;
      const proofBelongsToCadet = (proof: {missionId: MissionId; encounterRun:number; runId:string}) =>
        mastery.receipts.some(row => row.missionId === proof.missionId &&
          row.encounterRun === proof.encounterRun && row.runId === proof.runId);
      if (candidate.completed.some(receipt =>
        !proofBelongsToCadet(receipt.proof) || receipt.completedRevision > Number(raw.revision)) ||
        candidate.active && (!proofBelongsToCadet(candidate.active.proof) ||
          candidate.active.arenaV24 && candidate.active.arenaV24.startedRevision > Number(raw.revision) ||
          (candidate.active.site === 'clan'
            ? candidate.active.shipId !== 'avp-predator-mothership'
            : !isShipId(candidate.active.shipId)))) return invalid;
      const mentors = new Set([candidate.active?.mentorId,
        ...candidate.completed.map(receipt => receipt.mentorId)].filter(isCadetSparringMentorV25));
      for (const mentorId of mentors) {
        // Clan agreements remain in clanShipOperations and are cross-checked
        // by evaluateCompanionResidenceCampaign. Only a pilot has a contact.
        if (!members.some(member => member.id === mentorId) ||
            companionResidenceDefinition(mentorId)?.source === 'pilot' &&
              !contacts.some(contact => contact.id === mentorId && contact.stage === 'recruited'))
          return invalid;
      }
      if (isCadetSparringMentorV25(candidate.active?.mentorId) &&
          trainingV23.some(record => record.active?.mentorId === candidate.active?.mentorId)) return invalid;
      trainingV23.push(JSON.parse(JSON.stringify(candidate)) as CadetTrainingRecordV23);
    }
  }
  const bracersV24: AcolyteBracerV24[] = [];
  if (hasBracersV24) {
    if (!Array.isArray(raw.bracersV24) || raw.bracersV24.length > COMPANION_RESIDENCE_DEFINITIONS.length ||
        (raw.revision === 0 && raw.bracersV24.length > 0)) return invalid;
    for (const entry of raw.bracersV24) {
      const record = normalizeAcolyteBracerV24(entry);
      if (!record || bracersV24.some(old=>old.memberId===record.memberId) ||
          !members.some(member=>member.id===record.memberId) ||
          (companionResidenceDefinition(record.memberId)?.source === 'pilot' &&
           !contacts.some(contact=>contact.id===record.memberId && contact.stage==='recruited')))
        return invalid;
      bracersV24.push(record);
    }
  }
  const occupied = new Set<string>();
  for (const member of members) {
    for (const slot of [member.installation && { host: member.installation.host, berth: member.installation.berth },
      member.refit?.stage === 'funded' ? { host: member.refit.host, berth: member.refit.berth } : null]) {
      if (!slot) continue;
      const key = `${slot.host.kind}:${slot.host.shipId}:${slot.berth}`;
      if (occupied.has(key)) return invalid;
      occupied.add(key);
    }
  }
  if (raw.revision === 0 && (contacts.length || members.length || raw.clanCapacity !== 7)) return invalid;
  return { status: 'valid', state: { version: COMPANION_RESIDENCE_VERSION, ownerCreatedAt, revision: raw.revision,
    clanCapacity: raw.clanCapacity as 7 | 13 | 19, contacts, members,
    ...(hasLoyalty ? { loyalty } : {}),
    ...(hasFarewells ? { historicalFarewellsV1 } : {}),
    ...(hasWardrobes ? { wardrobesV21 } : {}),
    ...(hasMastery ? { masteryV22 } : {}),
    ...(hasTraining ? { trainingV23 } : {}),
    ...(hasBracersV24 ? { bracersV24 } : {}) } };
}

export type CompanionCampaign = Pick<SaveGame, 'createdAt' | 'prologue' | 'missionProgress' | 'profile' | 'justice' | 'expeditionRoster' |
  'clanShipOperations' | 'clanShipDocking' | 'planetArrival' | 'companionResidence' | 'houndsV147' | 'warpEpochsV165' | 'spaceRoutesV159'> &
  Partial<Pick<SaveGame,'inventory' | 'apprenticeMentorshipV2' | 'tribunalV147' | 'lifePathsV1' | 'hardcoreV155' | 'blackGodV162'>>;

function companionReservedForRescue(save: CompanionCampaign, id: string): boolean {
  return activeSpaceRescuePresenceR1EF(save)?.crewIds.some(crewId => crewId === id) ?? false;
}

export function companionHasRecruitment(save: CompanionCampaign, id: CompanionResidentId): boolean {
  const definition = companionResidenceDefinition(id);
  if (definition?.source === 'triad') return !!inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state?.members.some(member => member.id === id);
  if (definition?.source === 'clan') return save.clanShipOperations?.ownerCreatedAt === save.createdAt &&
    save.clanShipOperations.recruitedNpcIds.includes(id as ClanShipNpcId);
  return !!inspectCompanionResidence(save.companionResidence, save.createdAt).state?.contacts.some(contact => contact.id === id && contact.stage === 'recruited');
}

/** The field roster cannot grant an agreement or a berth by itself. */
export function expeditionCrewMatchesCabins(save: CompanionCampaign): boolean {
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  const fieldCrew = roster?.members.filter(member => isExpeditionCrewId(member.id)) ?? [];
  if (fieldCrew.length === 0) return true;
  const clan = inspectClanShipOperations(save.clanShipOperations, save.createdAt).state;
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  return !!residence && fieldCrew.every(entry => {
    const id = entry.id;
    if (!isExpeditionCrewId(id)) return false;
    const agreed = id === 'lance-fendue' || isAcolyteCandidateV1(id) || isNativeApprenticeV3(id) || isRareHuntCompanionV1(id) || isKnownYoungBloodV1(id) || isHistoricalYoungBloodV1(id)
      ? residence.contacts.some(contact => contact.id === id && contact.stage === 'recruited')
      : clan?.recruitedNpcIds.includes(id);
    const member = residence.members.find(member => member.id === id);
    const cabin = member?.assignment?.kind === 'personal' ? member.assignment.shipId : null;
    return agreed && !!member && entry.assignedShipId === cabin;
  });
}

/** Register a berth installed before this feature without charging the refit again. */
export function registerInstalledExpeditionCrew(save: CompanionCampaign, id: CompanionResidentId, shipId: ShipId): ExpeditionRoster | null {
  if (!isExpeditionCrewId(id) || !evaluateClanShipAccess(save).allowed) return null;
  const clan = inspectClanShipOperations(save.clanShipOperations, save.createdAt).state;
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  const member = residence?.members.find(entry => entry.id === id);
  if (residence?.loyalty?.some(arc => arc.id === id && arc.status === 'independent')) return null;
  if (isRareHuntCompanionV1(id) && rareHuntCompanionGateV1(save, id)) return null;
  if (isKnownYoungBloodV1(id) && knownYoungBloodGateV1(save, id)) return null;
  if (isHistoricalYoungBloodV1(id) && historicalYoungBloodGateV1(save, id)) return null;
  if (isNativeApprenticeV3(id) && apprenticeDepartureGateV3(save, id)) return null;
  const owner = save.createdAt;
  const old = inspectExpeditionRoster(save.expeditionRoster, owner);
  const agreed = id === 'lance-fendue' || isAcolyteCandidateV1(id) || isNativeApprenticeV3(id) || isRareHuntCompanionV1(id) || isKnownYoungBloodV1(id) || isHistoricalYoungBloodV1(id)
    ? !!residence && evaluateCompanionResidenceCampaign(residence, save).allowed && companionHasRecruitment(save, id)
    : clan?.recruitedNpcIds.includes(id);
  if (!agreed || !member?.installation || member.assignment?.kind !== 'personal' ||
      member.assignment.shipId !== shipId || member.refit || member.relation !== 'active' || member.deployment ||
      !['valid', 'absent'].includes(old.status) || !expeditionCrewMatchesCabins(save)) return null;
  return assignExpeditionMember(recruitExpeditionMember(old.state, owner, id, clan, residence), owner, shipId, id);
}

/** A departure and its briefing offer the same availability for each place. */
export function expeditionBoardingIssue(save: CompanionCampaign, id: ExpeditionMemberId, shipId: ShipId,
  binding?: Pick<CompanionMissionBinding, 'missionId' | 'encounterRun'>): string | null {
  if (isNativeApprenticeV3(id)) {
    const gate = apprenticeDepartureGateV3(save, id); if (gate) return gate;
  }
  if (companionReservedForRescue(save, id)) return 'Cet allié est réservé à la sortie de secours. Attends le retour du cotre.';
  const partner = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state?.members.find(entry => entry.id === id);
  if (!partner || partner.assignedShipId !== shipId) return 'Affectation à cette coque requise.';
  if (partner.availability === 'dead') return 'Ce chasseur est décédé. Son dossier demeure au registre, sans nouveau départ.';
  if (partner.availability === 'missing') return 'Un rapatriement du clan est nécessaire.';
  if (partner.availability === 'recovering') return 'Des soins du clan sont nécessaires.';
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  if (residence.status === 'invalid-save' || residence.status === 'future-version') return 'Registre de bord incompatible.';
  const member = residence.state?.members.find(entry => entry.id === id);
  if (residence.state?.loyalty?.some(arc => arc.id === id && arc.status === 'independent'))
    return 'Ce chasseur a choisi une alliance indépendante : il ne rejoint pas automatiquement la triade.';
  if (isRareHuntCompanionV1(id)) {
    const gate = rareHuntCompanionGateV1(save, id);
    if (gate) return 'Les obligations de ce champion rare ne sont plus remplies : ' + gate;
  }
  if (isKnownYoungBloodV1(id)) {
    const gate = knownYoungBloodGateV1(save, id);
    if (gate) return 'L’accord lié à cet Acolyte n’autorise pas ce départ : ' + gate;
  }
  if (isHistoricalYoungBloodV1(id)) {
    const gate = historicalYoungBloodGateV1(save, id);
    if (gate) return 'Ce chasseur historique ne peut plus embarquer : '+gate;
  }
  if (!member && !isExpeditionCrewId(id)) return null;
  const host = { kind: 'personal' as const, shipId };
  if (isExpeditionCrewId(id) && (!member?.installation || !sameCompanionHost(member.assignment, host) || !companionHasRecruitment(save, id)))
    return id === 'lance-fendue' ? 'Accord de terrain du vétéran et alcôve équipée sur cette coque requis.'
      : isAcolyteCandidateV1(id) ? 'Formation du cadet, recrutement et alcôve réellement équipée sur cette coque requis.'
      : isRareHuntCompanionV1(id) ? 'Épreuve d’Elite, accord personnel et alcôve de champion installée requis.'
      : isKnownYoungBloodV1(id) ? 'Rite mémoriel ou alliance de continuité, accord personnel et alcôve installée requis.'
      : isHistoricalYoungBloodV1(id) ? 'Pacte temporaire avant le départ canon de 2004 et alcôve active requis.'
      : 'Recrutement du clan et alcôve équipée sur cette coque requis.';
  if (!member) return 'Dossier du compagnon indisponible.';
  if (member.relation !== 'active') return 'Accord de chasse suspendu.';
  if (member.refit) return 'Réaménagement en cours. Confirme ou annule les travaux.';
  if (member.assignment && (!member.installation || !sameCompanionHost(member.assignment, host))) return 'Quartier affecté à une autre coque.';
  if (member.deployment && (member.deployment.shipId !== shipId || member.deployment.missionId !== binding?.missionId ||
      member.deployment.encounterRun !== binding?.encounterRun)) return 'Partenaire déjà engagé sur une autre sortie.';
  return null;
}

export function evaluateCompanionResidenceCampaign(state: CompanionResidenceState, save: CompanionCampaign): { allowed: boolean; reason: string } {
  if (inspectCompanionResidence(state, save.createdAt).status !== 'valid') return { allowed: false, reason: 'Registre de présence incompatible avec cette campagne.' };
  if (!evaluateClanShipAccess(save).allowed) return { allowed: false, reason: 'L’accès Blooded est requis pour ces accords de bord.' };
  for (const member of state.members) {
    if (companionResidenceDefinition(member.id)?.source !== 'pilot' && !companionHasRecruitment(save, member.id))
      return { allowed: false, reason: 'Un accord historique de compagnon manque dans cette campagne.' };
    if (member.deployment) {
      const progress = save.missionProgress?.[member.deployment.missionId];
      const partner = save.expeditionRoster?.members.find(entry => entry.id === member.id);
      const arrival = save.planetArrival;
      const ownCasualtyV4 = partner?.availability === 'dead' && arrival?.status === 'complete' &&
        arrival.missionId === member.deployment.missionId && arrival.encounterRun === member.deployment.encounterRun &&
        validCompanionDeathReceiptV4(partner.deathV4, { memberId: member.id, runId: arrival.runId,
          missionId: member.deployment.missionId, encounterRun: member.deployment.encounterRun });
      if (!companionResidenceDefinition(member.id)?.fieldReady || !progress || progress.status === 'locked' ||
          progress.attempts !== member.deployment.encounterRun || member.assignment?.kind !== 'personal' ||
          member.assignment.shipId !== member.deployment.shipId || partner?.assignedShipId !== member.deployment.shipId ||
          partner.availability !== 'ready' && !ownCasualtyV4)
        return { allowed: false, reason: 'Le déploiement doit appartenir à la tentative et à la coque réellement engagées.' };
    }
  }
  // Serialized dialogue text cannot manufacture a completed loyalty arc.
  // Every recorded field receipt must refer to an earlier genuinely completed
  // campaign attempt. The original owner of mission progression stays SaveGame.
  for (const arc of state.loyalty ?? []) {
    if (!companionHasRecruitment(save, arc.id) ||
        !state.members.some(member => member.id === arc.id))
      return { allowed:false, reason:'Un allié sans accord réel de clan ou de campagne ne peut avoir de serment personnel.' };
    for (const receipt of arc.receipts) {
      const progress = save.missionProgress?.[receipt.missionId];
      if (!progress || progress.status !== 'completed' ||
          progress.attempts <= receipt.encounterRun || progress.completions < 1)
        return { allowed:false, reason:'La chasse personnelle doit correspondre à une progression de campagne authentique.' };
    }
  }
  for(const record of state.historicalFarewellsV1??[]){
    const actualYear=galacticChronologyV1(save).year;
    if(actualYear===null||actualYear<record.yearAtFirstChoice||
       !companionHasRecruitment(save,record.id)||
       !state.members.some(member=>member.id===record.id))
      return {allowed:false,reason:'Un entretien historique ne peut être antidaté, cloné ou transféré à une autre campagne.'};
  }
  for (const record of state.trainingV23 ?? []) {
    if (!companionHasRecruitment(save, record.id))
      return { allowed: false, reason: 'Un cadet sans alliance ne peut avoir de session d’entrainement.' };
  }
  for (const record of state.masteryV22 ?? []) {
    if (!companionHasRecruitment(save, record.id))
      return { allowed: false, reason: 'Un allié sans accord réel ne peut recevoir d’expérience de chasse.' };
    for (const receipt of record.receipts) {
      const progress = save.missionProgress?.[receipt.missionId];
      if (!progress || progress.status !== 'completed' ||
          progress.attempts <= receipt.encounterRun || progress.completions < 1)
        return { allowed: false, reason: 'Une preuve de progression personnelle ne correspond pas à une chasse reconnue.' };
    }
  }
  for (const record of state.wardrobesV21 ?? []) {
    const definition = companionResidenceDefinition(record.id);
    if (!definition || !companionHasRecruitment(save, definition.id))
      return { allowed: false, reason: 'Un pigment individuel exige un contrat de recrutement réellement consenti.' };
  }
  for (const contact of state.contacts) {
    const definition = companionRecruitmentDefinition(contact.id)!;
    const progress = save.missionProgress?.[definition.missionId];
    if (!progress || progress.status === 'locked' || !count(progress.attempts) || !count(progress.completions) ||
        progress.attempts < contact.baselineAttempts || progress.completions < contact.baselineCompletions)
      return { allowed: false, reason: 'Le contact doit correspondre à une route découverte dans cette campagne.' };
    if (contact.proof && (progress.status !== 'completed' || progress.attempts <= contact.proof.encounterRun || progress.completions <= contact.baselineCompletions))
      return { allowed: false, reason: 'La preuve du contact ne correspond pas à un retour de chasse enregistré.' };
    if (contact.encounterRun !== null && progress.attempts !== contact.encounterRun)
      return { allowed: false, reason: 'La rencontre liée au contact est devenue incohérente.' };
  }
  if (state.clanCapacity > 7 && !save.clanShipOperations?.mandateAccepted || state.clanCapacity > 13 && !save.clanShipOperations?.circleConfirmed)
    return { allowed: false, reason: 'Le palier des quartiers demande le mandat et l’accord du conseil.' };
  return { allowed: true, reason: 'Accords et présence rapprochés de la campagne.' };
}

export type CompanionResidenceObservation = { site: 'personal'; roomId: ShipInterior25dRoomId; x: number; y: number } |
  { site: 'clan'; roomId: ClanShipRoomId; x: number; y: number };
export interface CompanionResidenceContext {
  save: CompanionCampaign; selectedShipId: ShipId; ownedShipIds: readonly ShipId[];
  /** The caller supplies its current screen and pause/lease guards, not the action. */
  active: boolean; site: 'personal' | 'clan'; observation: CompanionResidenceObservation | null;
}
export type CompanionResidenceCommand =
  | { type: 'discover' }
  | { type: 'accept-contact' | 'cancel-contact' | 'recruit'; id: CompanionPilotId }
  | { type: 'prepare-contact'; id: CompanionPilotId; stepId: string; choiceId: string }
  | { type: 'begin-loyalty'; id: import('./companionLoyaltyContractsV1').LoyalPilotIdV1 }
  | { type: 'loyalty-respond'; id: import('./companionLoyaltyContractsV1').LoyalPilotIdV1; choiceId: string }
  | { type: 'historical-farewell-choice'; id: import('./historicalFarewellsV1').HistoricalFarewellIdV1;
      stepId:string; choiceId:string }
  | { type: 'equip-wardrobe'; id: CompanionPilotId; style: CompanionWardrobeStyleV21 }
  | { type: 'begin-cadet-drill' | 'cancel-cadet-drill'; id: import('./acolyteProfilesV1').AcolyteCandidateIdV1 }
  | { type: 'begin-cadet-sparring'; id: import('./acolyteProfilesV1').AcolyteCandidateIdV1;
      mentorId?: CadetSparringMentorIdV25 }
  | { type: 'finish-cadet-sparring'; id: import('./acolyteProfilesV1').AcolyteCandidateIdV1;
      startedRevision: number; tape: CadetSparringFrameV24[] }
  | { type: 'cadet-drill-choice'; id: import('./acolyteProfilesV1').AcolyteCandidateIdV1;
      stepId: string; choiceId: string }
  | { type: 'care-expedition'; id: ExpeditionMemberId; expectedAvailability: 'recovering' | 'missing' }
  | { type: 'plan-refit'; id: CompanionResidentId; host: CompanionHost }
  | { type: 'forge-bracer'; id: CompanionResidentId; clanId: AcolyteBracerClanV24 }
  | { type: 'set-bracer-worn'; id: CompanionResidentId; worn: boolean; expectedWorn: boolean }
  | { type: 'repair-bracer'; id: CompanionResidentId; expectedConditionV25: number }
  | { type: 'set-wardrobe'; id: CompanionResidentId; style: CompanionWardrobeStyleV21;
      /** Compare-and-swap with the actual prior palette, null before first styling. */
      expectedStyle: CompanionWardrobeStyleV21 | null }
  | { type: 'fund-refit' | 'complete-refit' | 'cancel-refit' | 'reserve' | 'suspend' | 'resume'; id: CompanionResidentId }
  | { type: 'expand-clan-quarters' };
export type CompanionResidenceAction = CompanionResidenceCommand & { expectedRevision: number; ownerCreatedAt: string };
export interface CompanionResidenceResult {
  accepted: boolean; changed: boolean; state: CompanionResidenceState | null; message: string;
  clanMarks: number; expeditionRoster?: ExpeditionRoster;
  /** Material archive commits with the same campaign transaction as the item. */
  inventory?: PlayerInventory;
}

export function companionObservationRoom(context: CompanionResidenceContext): string | null {
  const { observation, site, save } = context;
  if (!context.active || !observation || observation.site !== site || !Number.isFinite(observation.x) || !Number.isFinite(observation.y)) return null;
  if (observation.site === 'personal') return isShipInterior25dRoomId(observation.roomId) &&
    isNearShipInterior25dStation(observation.roomId, observation) ? observation.roomId : null;
  const docking = save.clanShipDocking;
  const room = CLAN_SHIP_INTERIOR_ROOMS[observation.roomId];
  return room && docking?.ownerCreatedAt === save.createdAt && docking.status === 'aboard' && docking.roomId === observation.roomId &&
    Math.hypot(observation.x - room.servicePoint.x, observation.y - room.servicePoint.y) <= CLAN_SHIP_INTERIOR_METRICS.interactionReach ? observation.roomId : null;
}
export function companionAtRefit(context: CompanionResidenceContext): boolean {
  const room = companionObservationRoom(context), docking = context.save.clanShipDocking;
  return room === 'hangar' && context.site === 'clan' || room === 'launch-airlock' && context.site === 'personal' &&
    docking?.ownerCreatedAt === context.save.createdAt && ['docked', 'aboard'].includes(docking.status) && docking.personalShipId === context.selectedShipId;
}
export function companionResidenceAvailability(save: CompanionCampaign, member: CompanionResident): CompanionAvailability {
  const kennelRecord = isResidentHoundIdV147(member.id) ? save.houndsV147?.hounds.find(hound => hound.catalogueId === member.id) : undefined;
  if (kennelRecord?.condition === 'dead') return 'dead';
  if (inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state?.members.some(entry => entry.id === member.id && entry.availability === 'dead')) return 'dead';
  if (member.relation === 'suspended') return 'suspended';
  // Historical hunters are physically absent after the film's fate, even in
  // legacy saves whose older quarters have not been reconciled yet.
  if (isHistoricalYoungBloodV1(member.id) && historicalYoungBloodGateV1(save,member.id)?.includes("est parti"))
    return 'suspended';
  if (kennelRecord?.condition === 'wounded') return 'recovering';
  if (companionResidenceDefinition(member.id)?.fieldReady) {
    const entry = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state?.members.find(entry => entry.id === member.id);
    return entry?.availability ?? (isExpeditionCrewId(member.id) ? 'ready' : 'missing');
  }
  return 'ready';
}

export interface CompanionCareOfferV28 {
  id: ExpeditionMemberId;
  expectedAvailability: 'recovering' | 'missing';
  cost: number;
  allowed: boolean;
  reason: string;
  location: { site: 'personal' | 'clan'; roomId: ShipInterior25dRoomId | ClanShipRoomId; host: CompanionHost } | null;
}

export interface CompanionTemporaryPatientV28 {
  id: ExpeditionMemberId;
  definition: CompanionResidenceDefinition;
  location: 'medical';
  avatarRoomId: 'soins';
}

function companionCareIssueV28(save: CompanionCampaign, state: CompanionResidenceState, id: ExpeditionMemberId,
  purpose: 'service' | 'presence'): string | null {
  const member = state.members.find(candidate => candidate.id === id);
  if (!companionHasRecruitment(save, id)) return 'Un accord de recrutement réel est requis pour cette prise en charge.';
  if (isHistoricalYoungBloodV1(id)) {
    const gate = historicalYoungBloodGateV1(save, id);
    if (gate) return gate;
  }
  if (member?.relation === 'suspended') return 'L’accord de ce chasseur est suspendu.';
  if (purpose === 'service' && member?.refit) return 'Termine ou annule le réaménagement avant cette prise en charge.';
  const insertion = save.planetArrival?.insertion;
  if (member?.deployment || insertion && expeditionMemberIds(insertion).includes(id) || purpose === 'service' &&
      (member && crewBusy(save, member) || save.clanShipOperations?.spaceEncounter?.status === 'active'))
    return 'Le retour de mission doit être confirmé avant cette prise en charge.';
  if (isExpeditionCrewId(id) && !expeditionCrewMatchesCabins(save))
    return 'Le registre de terrain doit correspondre aux affectations réelles.';
  return null;
}

/** Reserve and pre-residence recruits use the clan's medical service without
 * receiving a permanent berth or a new hull assignment. Their roster state is
 * the evidence of a current admission; payment and player proximity do not
 * decide whether the patient exists. */
export function companionTemporaryPatientsV28(save: CompanionCampaign, target: CompanionHost): CompanionTemporaryPatientV28[] {
  if (target.kind !== 'clan' || target.shipId !== 'avp-predator-mothership') return [];
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  if (!roster || inspected.status === 'invalid-save' || inspected.status === 'future-version') return [];
  const state = inspected.state ?? createCompanionResidence(save.createdAt);
  if (!evaluateCompanionResidenceCampaign(state, save).allowed) return [];
  return roster.members.flatMap(entry => {
    const member = state.members.find(candidate => candidate.id === entry.id);
    const definition = companionResidenceDefinition(entry.id);
    if (entry.availability !== 'recovering' || !definition?.fieldReady || member?.assignment || member?.installation ||
        companionCareIssueV28(save, state, entry.id, 'presence')) return [];
    return [{ id: entry.id, definition, location: 'medical' as const, avatarRoomId: 'soins' as const }];
  });
}

/** A paid service offer is reconstructed from the same campaign, roster and
 * physical observation used by the transaction. It grants no berth, equipment
 * or field experience, and never advances both recovery stages at once. */
export function companionCareOfferV28(context: CompanionResidenceContext, id: CompanionResidentId): CompanionCareOfferV28 | null {
  const { save } = context;
  const fieldMember = expeditionMember(id), definition = companionResidenceDefinition(id);
  if (!fieldMember || !definition?.fieldReady || !companionHasRecruitment(save, id)) return null;
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  const entry = roster?.members.find(member => member.id === fieldMember.id);
  if (!entry || entry.availability === 'ready' || entry.availability === 'dead') return null;
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const state = inspected.state ?? createCompanionResidence(save.createdAt);
  const member = state.members.find(candidate => candidate.id === id);
  const stage = entry.availability;
  const assignedHost = member?.assignment ?? null;
  const clanHost: CompanionHost = { kind: 'clan', shipId: 'avp-predator-mothership' };
  const serviceHost = assignedHost ?? clanHost;
  // A personal hull can receive a repatriation through either side of its
  // actual docking connection. Medical care stays on the patient's own host.
  const location: CompanionCareOfferV28['location'] = stage === 'missing'
    ? serviceHost.kind === 'personal' && context.site === 'personal'
      ? { site: 'personal', roomId: 'launch-airlock', host: serviceHost }
      : { site: 'clan', roomId: 'hangar', host: clanHost }
    : serviceHost.kind === 'personal'
      ? { site: 'personal', roomId: 'medical-bay', host: serviceHost }
      : { site: 'clan', roomId: 'soins', host: clanHost };
  const offer: CompanionCareOfferV28 = { id: fieldMember.id, expectedAvailability: stage,
    cost: EXPEDITION_CARE_COST[stage], allowed: false, reason: '', location };
  const refuse = (reason: string): CompanionCareOfferV28 => ({ ...offer, reason });
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version')
    return refuse('Le registre enregistré doit être récupéré avant tout soin.');
  if (!context.active || !count(save.profile.clanMarks))
    return refuse('Le service demande une campagne active et un solde valide.');
  if (state.revision >= Number.MAX_SAFE_INTEGER - 1 || !evaluateCompanionResidenceCampaign(state, save).allowed)
    return refuse('Les accords de ce compagnon doivent correspondre à la campagne active.');
  if (!context.ownedShipIds.includes(context.selectedShipId))
    return refuse('La coque sélectionnée doit appartenir à cette campagne.');
  const issue = companionCareIssueV28(save, state, fieldMember.id, 'service');
  if (issue) return refuse(issue);
  if (assignedHost?.kind === 'personal' &&
      (assignedHost.shipId !== context.selectedShipId || entry.assignedShipId !== assignedHost.shipId))
    return refuse('Rejoins la coque réellement affectée à ce chasseur.');
  if (assignedHost?.kind === 'clan' && entry.assignedShipId !== null)
    return refuse('Le dossier médical et l’affectation du registre de terrain ne correspondent pas.');
  if (member?.assignment && !sameCompanionHost(member.installation?.host, member.assignment))
    return refuse('Le quartier affecté à ce chasseur doit être réellement installé.');
  if (stage === 'recovering') {
    const patient = assignedHost
      ? companionResidencePresence(save, assignedHost).some(candidate =>
        candidate.id === id && candidate.location === 'medical' && candidate.avatarVisible)
      : companionTemporaryPatientsV28(save, clanHost).some(candidate => candidate.id === id);
    if (!patient) return refuse('Une présence médicale réelle sur le navire affecté est requise avant les soins.');
  }
  if (context.site !== location.site || companionObservationRoom(context) !== location.roomId)
    return refuse(stage === 'missing' ? 'Rejoins le quai indiqué pour organiser le rapatriement.'
      : 'Approche le poste de soins indiqué pour traiter ce chasseur.');
  const docking = save.clanShipDocking;
  if (stage === 'missing' || context.site === 'clan') {
    if (docking?.ownerCreatedAt !== save.createdAt || docking.personalShipId !== context.selectedShipId ||
        docking.status !== (context.site === 'personal' ? 'docked' : 'aboard'))
      return refuse('La coque sélectionnée doit être réellement amarrée au Clan Ship.');
  }
  if (save.profile.clanMarks < offer.cost) return refuse(`Ce service demande ${offer.cost} marques du clan.`);
  return { ...offer, allowed: true, reason: stage === 'missing'
    ? 'Le rapatriement ramène ce chasseur en récupération. Les soins restent une étape distincte.'
    : 'Les soins rétablissent ce chasseur. Son affectation et les conditions de départ restent inchangées.' };
}

function crewBusy(save: CompanionCampaign, member: CompanionResident): boolean {
  return companionReservedForRescue(save, member.id) || member.deployment !== null || (member.legacyClanPost || sameCompanionHost(member.assignment, { kind: 'clan', shipId: 'avp-predator-mothership' })) &&
    save.clanShipOperations?.spaceEncounter?.status === 'active';
}
/** A lesson reserves both real attendees. Keep this separate from mission
 * availability so its own continuation and cancellation remain possible. */
export function companionReservedForTrainingV25(state: CompanionResidenceState, id: CompanionResidentId): boolean {
  return state.trainingV23?.some(record => !!record.active &&
    (record.id === id || record.active.mentorId === id)) ?? false;
}
function blankMember(id: CompanionResidentId, legacyClanPost = false): CompanionResident {
  return { id, assignment: null, installation: null, refit: null, relation: 'active', legacyClanPost, deployment: null };
}
function slotFor(state: CompanionResidenceState, target: CompanionHost, definition: CompanionResidenceDefinition): number | null {
  const slots = Array.from({ length: companionBerthCapacity(target, state) }, (_, berth) => berth);
  // Ordinary cabins use the general rooms first, leaving the only kennel and
  // isolated maintenance bays available for the residents who need them.
  if (definition.module === 'hunterAlcove') {
    const priority = (berth: number) => {
      const room = companionBerthRoom(target, berth);
      return ['hangar', 'launch-airlock'].includes(room) ? 2 : ['archives', 'armurerie', 'clan-archives', 'appearance-forge'].includes(room) ? 1 : 0;
    };
    slots.sort((a, b) => priority(a) - priority(b) || a - b);
  }
  for (const berth of slots) {
    if (!compatibleBerth(definition, target, berth)) continue;
    const taken = state.members.some(member => member.installation && sameCompanionHost(member.installation.host, target) && member.installation.berth === berth ||
      member.refit?.stage === 'funded' && sameCompanionHost(member.refit.host, target) && member.refit.berth === berth);
    if (!taken) return berth;
  }
  return null;
}
function validCommand(action: unknown): action is CompanionResidenceAction {
  if (!object(action) || !count(action.expectedRevision) || !identity(action.ownerCreatedAt)) return false;
  const base = ['type', 'expectedRevision', 'ownerCreatedAt'];
  if (action.type === 'discover' || action.type === 'expand-clan-quarters') return exact(action, base);
  if (action.type === 'accept-contact' || action.type === 'cancel-contact' || action.type === 'recruit') return exact(action, [...base, 'id']) && !!companionRecruitmentDefinition(action.id);
  if (action.type === 'prepare-contact') return exact(action, [...base, 'id', 'stepId', 'choiceId']) && !!companionRecruitmentDefinition(action.id) && identity(action.stepId) && identity(action.choiceId);
  if (action.type === 'historical-farewell-choice') return exact(action,[...base,'id','stepId','choiceId']) &&
    isHistoricalFarewellIdV1(action.id) && identity(action.stepId) && identity(action.choiceId);
  if (action.type === 'begin-cadet-drill' || action.type === 'cancel-cadet-drill')
    return exact(action, [...base, 'id']) && isCadetDrillV23(action.id);
  if (action.type === 'begin-cadet-sparring') {
    const hasMentor = Object.hasOwn(action, 'mentorId');
    return exact(action, [...base, 'id', ...(hasMentor ? ['mentorId'] : [])]) &&
      isCadetDrillV23(action.id) && (!hasMentor || isCadetSparringMentorV25(action.mentorId));
  }
  if (action.type === 'finish-cadet-sparring')
    return exact(action, [...base, 'id', 'startedRevision', 'tape']) && isCadetDrillV23(action.id) &&
      count(action.startedRevision) && Number(action.startedRevision) > 0 && validCadetSparringTapeV24(action.tape);
  if (action.type === 'cadet-drill-choice')
    return exact(action, [...base, 'id', 'stepId', 'choiceId']) && isCadetDrillV23(action.id) &&
      identity(action.stepId) && identity(action.choiceId);
  if (action.type === 'equip-wardrobe') return exact(action, [...base, 'id', 'style']) &&
    isOriginalYautjaWardrobeEligibleV21(action.id) && isExpeditionCrewId(action.id) &&
    normalizeCompanionWardrobeStyleV21(action.style) !== null;
  if (action.type === 'care-expedition') return exact(action, [...base, 'id', 'expectedAvailability']) &&
    !!expeditionMember(action.id) && ['recovering', 'missing'].includes(String(action.expectedAvailability));
  if (action.type === 'begin-loyalty') return exact(action, [...base, 'id']) && isLoyalPilotV1(action.id);
  if (action.type === 'loyalty-respond') return exact(action, [...base, 'id', 'choiceId']) &&
    isLoyalPilotV1(action.id) && identity(action.choiceId);
  if (action.type === 'plan-refit') return exact(action, [...base, 'id', 'host']) && !!companionResidenceDefinition(action.id) && host(action.host);
  if (action.type === 'forge-bracer') return exact(action,[...base,'id','clanId']) &&
    isOriginalYautjaWardrobeEligibleV21(action.id) &&
    (action.clanId==='CL7'||action.clanId==='CL15');
  if (action.type === 'set-bracer-worn') return exact(action,[...base,'id','worn','expectedWorn']) &&
    isOriginalYautjaWardrobeEligibleV21(action.id) &&
    typeof action.worn==='boolean' && typeof action.expectedWorn==='boolean';
  if (action.type === 'repair-bracer') return exact(action,[...base,'id','expectedConditionV25']) &&
    isOriginalYautjaWardrobeEligibleV21(action.id) &&
    typeof action.expectedConditionV25 === 'number' &&
    Number.isSafeInteger(action.expectedConditionV25) &&
    action.expectedConditionV25>=0 && action.expectedConditionV25<100;
  if (action.type === 'set-wardrobe') return exact(action, [...base, 'id', 'style', 'expectedStyle']) &&
    isOriginalYautjaWardrobeEligibleV21(action.id) &&
    !!normalizeCompanionWardrobeStyleV21(action.style) &&
    (action.expectedStyle === null || !!normalizeCompanionWardrobeStyleV21(action.expectedStyle));
  return ['fund-refit', 'complete-refit', 'cancel-refit', 'reserve', 'suspend', 'resume'].includes(String(action.type)) && exact(action, [...base, 'id']) && !!companionResidenceDefinition(action.id);
}

/** Pure transaction. The caller acknowledges only after its normal campaign
 * writer confirms state + escrow + legacy hull assignment together. */
export function actCompanionResidence(action: CompanionResidenceAction, context: CompanionResidenceContext): CompanionResidenceResult {
  const { save } = context;
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const current = inspected.state;
  const marks = save.profile.clanMarks;
  const refuse = (message: string): CompanionResidenceResult => ({ accepted: false, changed: false, state: current, clanMarks: marks, message });
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version') return refuse('Le registre enregistré doit être récupéré avant une modification.');
  if (!validCommand(action) || action.ownerCreatedAt !== save.createdAt || !context.active || !count(marks)) return refuse('Cette commande ne correspond pas à la campagne active.');
  if (spaceRescuePlayerPresenceR1EE(save).activeTransfer || activeSpaceRescuePresenceR1EF(save)?.interventionActive)
    return refuse('Termine le passage et le retour du chasseur avant une autre affectation.');
  const absentPersonalHull = save.clanShipDocking?.arrival?.kind === 'rescue-cutter';
  if (absentPersonalHull && context.site === 'personal')
    return refuse('La coque personnelle est restée au signal de détresse. Ses postes ne sont pas accessibles depuis le clan.');
  const state = current ?? createCompanionResidence(save.createdAt);
  if (action.expectedRevision !== state.revision) return refuse('Le registre a changé. Relis le dossier avant cette action.');
  if (state.revision >= Number.MAX_SAFE_INTEGER - 1) return refuse('Le registre ne peut plus accepter de révision.');
  if (!evaluateCompanionResidenceCampaign(state, save).allowed || !evaluateClanShipAccess(save).allowed) return refuse('Les accords et l’accès Blooded doivent être confirmés.');
  const room = companionObservationRoom(context);
  if (!room) return refuse('Approche physiquement un poste de bord avant de confirmer cette action.');
  const next: CompanionResidenceState = { ...state, members: state.members.map(member => JSON.parse(JSON.stringify(member)) as CompanionResident),
    contacts: state.contacts.map(contact => JSON.parse(JSON.stringify(contact)) as CompanionContact),
    ...(state.loyalty ? { loyalty: state.loyalty.map(arc => JSON.parse(JSON.stringify(arc)) as LoyaltyArcV1) } : {}),
    ...(state.historicalFarewellsV1 ? { historicalFarewellsV1:
      state.historicalFarewellsV1.map(entry=>JSON.parse(JSON.stringify(entry)) as HistoricalFarewellRecordV1) } : {}),
    ...(state.wardrobesV21 ? { wardrobesV21: state.wardrobesV21.map(record=>({
      id:record.id,style:{...record.style} })) } : {}),
    ...(state.masteryV22 ? { masteryV22: state.masteryV22.map(record=>({
      id:record.id, receipts:record.receipts.map(receipt=>({ ...receipt })) })) } : {}),
    ...(state.trainingV23 ? { trainingV23: state.trainingV23.map(record=>({
      id:record.id, fatigue:record.fatigue,
      completed:record.completed.map(receipt=>({ ...receipt, proof:{...receipt.proof},
        choiceIds:[...receipt.choiceIds], ...(receipt.arenaV24 ? { arenaV24: {
          ...receipt.arenaV24, tape: receipt.arenaV24.tape.map(frame => ({ ...frame })),
        } } : {}) })),
      active:record.active ? { ...record.active, proof:{...record.active.proof},
        choiceIds:[...record.active.choiceIds], ...(record.active.arenaV24 ? {
          arenaV24: { ...record.active.arenaV24 },
        } : {}) } : null,
    })) } : {}),
    ...(state.bracersV24 ? { bracersV24: state.bracersV24.map(x=>({...x})) } : {}) };
  const finish = (message: string, balance = marks, roster?: ExpeditionRoster, inventory?: PlayerInventory): CompanionResidenceResult => {
    // A transfer, reserve or suspended agreement releases the station and its
    // field proof for both participants. Old orphaned sessions can also be
    // cancelled explicitly from any real station below.
    if ('id' in action && ['plan-refit', 'reserve', 'suspend'].includes(action.type)) {
      let interrupted = false;
      for (const record of next.trainingV23 ?? []) {
        if (record.active && (record.id === action.id || record.active.mentorId === action.id)) {
          record.active = null;
          interrupted = true;
        }
      }
      if (interrupted) message += ' La séance est interrompue ; sa preuve de chasse reste disponible.';
    }
    next.revision += 1;
    return { accepted: true, changed: true, state: next, clanMarks: balance, message,
      ...(roster ? { expeditionRoster: roster } : {}),
      ...(inventory ? { inventory } : {}) };
  };
  const same = (message: string): CompanionResidenceResult => ({ accepted: true, changed: false, state: current, clanMarks: marks, message });
  if (action.type === 'care-expedition') {
    const offer = companionCareOfferV28(context, action.id);
    if (!offer || offer.expectedAvailability !== action.expectedAvailability)
      return refuse('L’état médical de ce chasseur a changé. Relis le dossier avant cette action.');
    if (!offer.allowed) return refuse(offer.reason);
    const care = careForExpeditionMember(save.expeditionRoster, save.createdAt, action.id, marks, action.expectedAvailability);
    if (!care) return refuse('Le service n’a pas pu être confirmé avec ce registre et ce solde.');
    return finish(action.expectedAvailability === 'missing'
      ? 'Rapatriement confirmé : le chasseur est en récupération. Rejoins les soins pour la seconde étape.'
      : 'Soins confirmés : le chasseur est rétabli. Son affectation et les conditions de départ restent inchangées.', care.clanMarks, care.roster);
  }
  const archive = room === 'clan-archives' || room === 'archives';
  if (action.type === 'historical-farewell-choice'){
    if(!archive)return refuse('Un adieu personnel se tient aux archives réelles du Clan Ship.');
    const member=next.members.find(entry=>entry.id===action.id);
    if(!member||member.relation!=='active'||!companionHasRecruitment(save,action.id)||
       member.deployment||member.refit||companionResidenceAvailability(save,member)!=='ready')
      return refuse('Ce chasseur doit être vivant, recruté, présent et libre de mission ou de travaux.');
    const window=historicalFarewellWindowV1(save,action.id);
    if(!window.available)return refuse(window.reason);
    const script=historicalFarewellScriptV1(action.id)!;
    const existing=next.historicalFarewellsV1?.find(entry=>entry.id===action.id);
    const step=script.steps[existing?.choiceIds.length??0];
    if(!step)return same('Les trois adieux de ce chasseur sont déjà enregistrés. Son départ historique reste obligatoire.');
    if(action.stepId!==step.id)return refuse('Cette étape ne correspond pas à la conversation actuellement disponible.');
    const choice=step.choices.find(option=>option.id===action.choiceId);
    if(!choice?.accepted)return refuse(choice?.response??'Décision de dialogue inconnue.');
    if(existing)existing.choiceIds.push(choice.id);
    else {
      const currentYear=galacticChronologyV1(save).year;
      if(currentYear===null)return refuse('Date galactique non établie.');
      next.historicalFarewellsV1=[...(next.historicalFarewellsV1??[]),
        {id:action.id,yearAtFirstChoice:currentYear,choiceIds:[choice.id]}];
    }
    const completed=(existing?.choiceIds.length??1)===script.steps.length;
    return finish(choice.response+(completed
      ? ' Les adieux sont enregistrés aux archives. Aucun masque, arme ou droit de possession n’est transféré.'
      : ' La prochaine conversation se tient à nouveau aux archives.'));
  }
  if (action.type === 'begin-loyalty' || action.type === 'loyalty-respond') {
    if (!archive) return refuse('Parle avec ton compagnon aux archives pour commencer ou conclure son chapitre.');
    // V4 apprentices keep the same supervised-learning agreement before a new
    // chapter or debrief; adding a story cannot restore suspended clan rights.
    if (isNativeApprenticeV3(action.id)) {
      const issue = apprenticeDepartureGateV3(save, action.id);
      if (issue) return refuse(issue);
    }
    const member = next.members.find(entry => entry.id === action.id);
    if (isHistoricalYoungBloodV1(action.id) && historicalYoungBloodGateV1(save, action.id)?.includes("est parti"))
      return refuse('Sa mission cinématographique a commencé : la loyauté historique ne progresse plus. Les archives restent conservées.');
    if (!member || !companionHasRecruitment(save, action.id) || member.relation !== 'active' ||
        member.deployment || member.refit || companionResidenceAvailability(save, member) !== 'ready')
      return refuse('Recrutement, disponibilité médicale, absence de déploiement et accord actif requis.');
    const completed = next.loyalty ?? [];
    const existing = completed.find(entry => entry.id === action.id);
    if (action.type === 'begin-loyalty') {
      if (existing) return same('Cet arc personnel a déjà commencé ou son serment est consigné.');
      if (completed.length >= COMPANION_LOYALTY_CAPACITY_V1) return refuse('Chaque histoire personnelle du registre possède déjà son dossier.');
      next.loyalty = [...completed, { id: action.id, chapterIndex: 0, status: 'active',
        receipts: [], lastChoiceId: null }];
      return finish('Première étape personnelle acceptée. Pars en chasse avec ce compagnon physiquement affecté à la triade.');
    }
    if (!existing || existing.status !== 'awaiting-debrief') return refuse('Une chasse personnelle terminée et enregistrée est requise avant ce dialogue.');
    const chapter = loyaltyChapterForV1(existing);
    if (!chapter || existing.receipts.at(-1)?.questId !== chapter.questId)
      return refuse('Ce chapitre ne possède pas une preuve de terrain valide.');
    const choice = chapter.choiceOptions.find(entry => entry.id === action.choiceId);
    const personalResponse = apprenticeLoyaltyResponseV4(action.id, existing.chapterIndex, action.choiceId);
    if (!choice?.accepted) return refuse(personalResponse ?? 'Le compagnon refuse cette conclusion ; écoute sa conviction et étudie les preuves.');
    existing.chapterIndex += 1;
    existing.lastChoiceId = choice.id;
    existing.status = existing.chapterIndex === LOYALTY_CHAPTERS_COUNT_V1
      ? (choice.ending === 'independent' ? 'independent' : 'pledged') : 'active';
    return finish(personalResponse ?? (existing.status === 'pledged'
      ? 'Serment de chasse personnel conclu. L’allié conserve son autonomie et son vrai poste.'
      : existing.status === 'independent'
        ? 'L’allié reconnaît ton honneur mais reprend son propre chemin sans service imposé.'
        : 'Choix personnel consigné. Le prochain chapitre exige une nouvelle chasse avec le compagnon.'));
  }

  if (action.type === 'begin-cadet-drill' || action.type === 'begin-cadet-sparring' ||
      action.type === 'finish-cadet-sparring' || action.type === 'cadet-drill-choice' ||
      action.type === 'cancel-cadet-drill') {
    const records = next.trainingV23 ?? [];
    let record = records.find(entry=>entry.id===action.id);
    // Cancellation grants nothing and must remain possible after a participant
    // is absent, suspended or transferred. Owner/revision/station checks above
    // still apply, including when recovering a pre-V24 orphaned session.
    if (action.type === 'cancel-cadet-drill') {
      if (!record?.active) return same('Aucune séance n’est en cours pour ce cadet.');
      record.active = null;
      return finish('Séance annulée. La preuve de chasse reste disponible et aucun talent n’a été attribué.');
    }
    const expectedRoom = context.site === 'personal' ? 'training-arena' : 'entrainement';
    const currentHost: CompanionHost = context.site === 'personal'
      ? { kind:'personal', shipId:context.selectedShipId }
      : { kind:'clan', shipId:'avp-predator-mothership' };
    if (room !== expectedRoom) return refuse('Rejoins le cercle d’entraînement physique de ce vaisseau.');
    const available = companionTrainingAvailabilityV24(save, currentHost, action.id);
    if (!available.allowed) return refuse(available.reason);
    if (context.site === 'personal' && !context.ownedShipIds.includes(context.selectedShipId))
      return refuse('La coque du cercle doit appartenir à cette campagne.');
    const program = cadetDrillProgramV23(action.id)!;
    if (action.type === 'begin-cadet-drill' || action.type === 'begin-cadet-sparring') {
      if (record?.active) return same('Cette séance a déjà commencé. Termine-la ou annule-la au cercle.');
      const station = cadetTrainingStationAvailabilityV25(save, currentHost, action.id);
      if (!station.allowed) return refuse(station.reason);
      const mentorId = action.type === 'begin-cadet-sparring' ? action.mentorId ?? 'lance-fendue' : 'player';
      if (action.type === 'begin-cadet-sparring') {
        const mentorship = cadetSparringAvailabilityV24(save, currentHost, action.id, action.mentorId);
        if (!mentorship.allowed) return refuse(mentorship.reason);
      }
      if ((record?.fatigue??0)>=CADET_DRILL_V23_FATIGUE_CAP)
        return refuse('Le cadet est fatigué : une nouvelle chasse avec extraction vivante est nécessaire pour récupérer.');
      if (record && record.completed.length>=CADET_DRILL_V23_LIMIT)
        return refuse('Le dossier a atteint sa limite de séances vérifiées.');
      const source=next.masteryV22?.find(entry=>entry.id===action.id)?.receipts??[];
      const proof=cadetTrainingProofAvailableV23(source,record);
      if (!proof) return refuse('Une nouvelle chasse en équipe avec ce cadet extrait vivant est requise avant chaque séance.');
      if (!record) {
        record={ id:action.id, completed:[], active:null, fatigue:0 };
        next.trainingV23=[...records,record];
      }
      const sparring = action.type === 'begin-cadet-sparring';
      record.active={proof,site:context.site,shipId:currentHost.shipId,choiceIds:[],
        mentorId,
        ...(sparring ? { arenaV24: { version:1, startedRevision:state.revision+1 } as const } : {})};
      return finish(sparring
        ? cadetSparringMentorV25(mentorId)!.name+' et le cadet rejoignent le cercle. Termine les trois objectifs de l’exercice mobile.'
        : 'L’épreuve de '+program.title+' commence au cercle physique : trois situations tactiques.');
    }
    if (!record?.active) return refuse('Aucune séance n’est en cours pour ce cadet.');
    if (record.active.site!==context.site || record.active.shipId!==currentHost.shipId)
      return refuse('Reviens au cercle du vaisseau où la séance a commencé.');
    if (action.type === 'finish-cadet-sparring') {
      if (!isCadetSparringMentorV25(record.active.mentorId) || !record.active.arenaV24 ||
          record.active.arenaV24.startedRevision !== action.startedRevision)
        return refuse('Ce déroulé ne correspond pas à la séance réservée avec le mentor.');
      const mentorId = record.active.mentorId;
      const mentorship = cadetSparringAvailabilityV24(save, currentHost, action.id, mentorId);
      if (!mentorship.allowed) return refuse(mentorship.reason);
      const replay = replayCadetSparringV24(action.id, action.tape);
      if (replay?.status !== 'success')
        return refuse('Les déplacements, la protection et les objectifs de cet exercice ne sont pas validés.');
      record.completed.push({ proof:{...record.active.proof}, choiceIds:[], mentorId,
        completedRevision:state.revision+1, arenaV24:{...record.active.arenaV24,
          tape:action.tape.map(frame=>({...frame}))} });
      record.active=null;
      record.fatigue=Math.min(CADET_DRILL_V23_FATIGUE_CAP,record.fatigue+CADET_DRILL_V23_FATIGUE_GAIN);
      return finish(cadetSparringMentorV25(mentorId)!.name+' confirme l’exercice et la doctrine '+program.specialty+'. La preuve de chasse est consignée.');
    }
    if (record.active.arenaV24) return refuse('Cette séance exige les trois objectifs de l’arène mobile.');
    if (action.type !== 'cadet-drill-choice') return refuse('Commande d’entraînement inconnue.');
    const step=program.stages[record.active.choiceIds.length];
    if (!step || action.stepId!==step.id) return refuse('Le simulateur attend l’étape tactique suivante.');
    const choice=step.choices.find(option=>option.id===action.choiceId);
    if (!choice?.accepted) return refuse(choice?.response??'Décision de simulation inconnue.');
    record.active.choiceIds.push(choice.id);
    if (record.active.choiceIds.length<program.stages.length)
      return finish(choice.response+' La prochaine situation commence au même cercle.');
    const completed={proof:{...record.active.proof},choiceIds:[...record.active.choiceIds],
      mentorId:'player' as const,completedRevision:state.revision+1};
    record.completed.push(completed);
    record.active=null;
    record.fatigue=Math.min(CADET_DRILL_V23_FATIGUE_CAP,record.fatigue+CADET_DRILL_V23_FATIGUE_GAIN);
    return finish(choice.response+' Doctrine '+program.specialty+' acquise : aucune arme, promotion ou XP de chasse inventés.');
  }
  if (action.type === 'equip-wardrobe') {
    // The existing appearance forge/armoury is a PHYSICAL station; editing a
    // dossier, a reserve unit, an absent film guest or a deployed partner is not.
    const expectedRoom = context.site === 'personal' ? 'appearance-forge' : 'armurerie';
    if (room !== expectedRoom) return refuse('Rejoins la forge d’apparence du vaisseau ou l’armurerie du Clan Ship.');
    if (!isOriginalYautjaWardrobeEligibleV21(action.id) || !isExpeditionCrewId(action.id) ||
        !companionHasRecruitment(save, action.id)) return refuse('Seul un Yautja original librement recruté peut modifier sa tenue.');
    const member = next.members.find(entry => entry.id === action.id);
    const target: CompanionHost = context.site === 'personal'
      ? { kind: 'personal', shipId: context.selectedShipId }
      : { kind: 'clan', shipId: 'avp-predator-mothership' };
    if (!member || !member.installation || !sameCompanionHost(member.assignment, target) ||
        !sameCompanionHost(member.installation.host, target) || member.relation !== 'active' ||
        member.refit || crewBusy(save, member) || companionResidenceAvailability(save, member) !== 'ready')
      return refuse('Le compagnon doit être présent, installé, disponible et libre de mission sur ce navire.');
    if (companionReservedForTrainingV25(next, action.id))
      return refuse('Termine ou annule la séance au cercle avant de modifier la tenue de ce participant.');
    const style = normalizeCompanionWardrobeStyleV21(action.style);
    if (!style) return refuse('Tenue non reconnue par les pigments et le rig existants.');
    const existing = next.wardrobesV21?.find(record => record.id === action.id);
    const baseline = existing?.style ?? companionWardrobeBaseV21(expeditionMemberAppearance(action.id));
    if (companionWardrobeEqualV21(style, baseline)) return same('Cette tenue est déjà celle du compagnon.');
    if (existing) existing.style = style;
    else next.wardrobesV21 = [...(next.wardrobesV21 ?? []), { id: action.id, style }];
    return finish('Tenue individuelle enregistrée dans la campagne. Couleurs et dreadlocks sont cosmétiques : aucune statistique, arme ni rang modifié.');
  }
  if (action.type === 'discover') {
    if (!archive) return refuse('Consulte les appels du réseau au poste des archives.');
    for (const definition of COMPANION_RECRUITMENT) {
      const progress = save.missionProgress[definition.missionId];
      if (progress?.status !== 'completed' || state.contacts.some(contact => contact.id === definition.id) ||
        (isNativeApprenticeV3(definition.id) && apprenticeDepartureGateV3(save, definition.id)) ||
        (isRareHuntCompanionV1(definition.id) && rareHuntCompanionGateV1(save, definition.id)) ||
        (isKnownYoungBloodV1(definition.id) && knownYoungBloodGateV1(save, definition.id)) ||
        (isHistoricalYoungBloodV1(definition.id) && historicalYoungBloodGateV1(save, definition.id))) continue;
      next.contacts.push({ id: definition.id, stage: 'discovered', step: 0, baselineAttempts: progress.attempts,
        baselineCompletions: progress.completions, encounterRun: null, proof: null });
    }
    return next.contacts.length === state.contacts.length ? same('Aucun nouvel appel sur les routes que tu as reconnues.') : finish('Les appels accessibles sont enregistrés. Aucun accord ni quartier n’a été attribué.');
  }
  if (action.type === 'accept-contact' || action.type === 'cancel-contact' || action.type === 'prepare-contact' || action.type === 'recruit') {
    const contact = next.contacts.find(entry => entry.id === action.id), definition = companionRecruitmentDefinition(action.id)!;
    if (!contact) return refuse('Ce contact n’a pas été découvert dans la campagne.');
    if (action.type !== 'cancel-contact' && isNativeApprenticeV3(definition.id)) {
      const locked = apprenticeDepartureGateV3(save, definition.id); if (locked) return refuse(locked);
    }
    if ((action.type === 'accept-contact' || action.type === 'recruit') && isRareHuntCompanionV1(definition.id)) {
      const locked = rareHuntCompanionGateV1(save, definition.id);
      if (locked) return refuse(locked);
    }
    if ((action.type === 'accept-contact' || action.type === 'recruit') && isKnownYoungBloodV1(definition.id)) {
      const locked = knownYoungBloodGateV1(save, definition.id);
      if (locked) return refuse(locked);
    }
    if ((action.type === 'accept-contact' || action.type === 'recruit') && isHistoricalYoungBloodV1(definition.id)) {
      const locked = historicalYoungBloodGateV1(save, definition.id);
      if (locked) return refuse(locked);
    }
    if (action.type === 'accept-contact') {
      if (!archive || contact.stage !== 'discovered') return refuse('Accepte l’appel découvert depuis les archives.');
      if (next.contacts.some(entry => entry.stage === 'accepted')) return refuse('Un appel suit déjà ta prochaine chasse. Termine-le ou retire-le.');
      const progress = save.missionProgress[definition.missionId];
      if (!progress || !['available', 'completed'].includes(progress.status)) return refuse('La route de cet appel est indisponible.');
      Object.assign(contact, { stage: 'accepted', baselineAttempts: progress.attempts, baselineCompletions: progress.completions });
      return finish('Accord de reconnaissance enregistré. Prépare une nouvelle chasse sur la route indiquée.');
    }
    if (action.type === 'cancel-contact') {
      if (!archive || contact.stage !== 'accepted' || contact.encounterRun !== null) return refuse('Le retrait exige les archives et aucune chasse encore liée.');
      contact.stage = 'discovered';
      return finish('Appel retiré sans recrutement. Tu pourras reprendre contact plus tard.');
    }
    if (action.type === 'prepare-contact') {
      const step = definition.steps[contact.step];
      if (contact.stage !== 'proven' || !step || action.stepId !== step.id) return refuse('Cette préparation attend le rapport de la nouvelle chasse et l’étape précédente.');
      if (room !== (context.site === 'personal' ? step.personalRoom : step.clanRoom)) return refuse('Rejoins le poste indiqué pour cette préparation.');
      const choice = step.choices.find(candidate => candidate.id === action.choiceId);
      if (!choice?.accepted) return refuse(choice?.response ?? 'Choix inconnu.');
      contact.step += 1;
      return finish(choice.response);
    }
    if (!archive || contact.stage !== 'proven' || contact.step !== definition.steps.length) return refuse('Les préparations et un accord explicite aux archives sont requis.');
    contact.stage = 'recruited'; next.members.push(blankMember(contact.id));
    return finish(definition.consent);
  }
  if (action.type === 'expand-clan-quarters') {
    if (!companionAtRefit(context) || context.site !== 'clan') return refuse('Les ponts du clan sont aménagés depuis son hangar.');
    if (state.clanCapacity === 19) return same('Les trois paliers de quartiers sont déjà ouverts.');
    if (!save.clanShipOperations?.mandateAccepted || state.clanCapacity === 13 && !save.clanShipOperations.circleConfirmed)
      return refuse(state.clanCapacity === 7 ? 'Le mandat du conseil est requis.' : 'Le cercle d’expédition doit être reconnu par le conseil.');
    const cost = state.clanCapacity === 7 ? 120 : 240;
    if (marks < cost) return refuse(`L’aménagement demande ${cost} marques de fournitures.`);
    next.clanCapacity = state.clanCapacity === 7 ? 13 : 19;
    return finish(`Capacité portée à ${next.clanCapacity} personnes, joueur compris. Les places restent vacantes sans affectation.`, marks - cost);
  }
  const id = action.id;
  if (!companionHasRecruitment(save, id)) return refuse('Un accord de recrutement réel est requis avant toute affectation.');
  const definition = companionResidenceDefinition(id)!;
  let member = next.members.find(entry => entry.id === id);
  if (!member) { member = blankMember(id, definition.source === 'clan'); next.members.push(member); }
  if (companionReservedForRescue(save, id))
    return refuse('Cet allié doit être disponible avant de modifier son poste. Il est affecté au cotre de secours jusqu’à son retour.');
  if (absentPersonalHull && (action.type === 'plan-refit' && action.host.kind === 'personal' ||
    member.assignment?.kind === 'personal' || member.installation?.host.kind === 'personal' || member.refit?.host.kind === 'personal'))
    return refuse('Le réaménagement exige la coque personnelle au quai. Elle est restée au signal de détresse.');
  const availability = companionResidenceAvailability(save, member);
  if (availability === 'dead' && !isResidentHoundIdV147(id) && action.type !== 'cancel-refit' && action.type !== 'reserve')
    return refuse(`${definition.name} est décédé. Son identité et ses acquis restent au registre ; aucun soin ou nouvel aménagement ne le ramène.`);
  if (action.type === 'forge-bracer' || action.type === 'set-bracer-worn' || action.type === 'repair-bracer') {
    if (!isOriginalYautjaWardrobeEligibleV21(id) || !definition.fieldReady)
      return refuse('Seul un chasseur Yautja original recruté peut porter ce brassard.');
    if (member.relation!=='active' || member.deployment || member.refit || crewBusy(save,member) ||
        availability!=='ready')
      return refuse('L’Acolyte doit être présent, disponible, sans mission ni blessure.');
    if (companionReservedForTrainingV25(next, id))
      return refuse('Termine ou annule la séance au cercle avant de travailler sur le brassard de ce participant.');
    const properHost=member.installation && (context.site==='personal'
      ? member.installation.host.kind==='personal' &&
        member.installation.host.shipId===context.selectedShipId
      : member.installation.host.kind==='clan');
    if (!properHost || !(context.site==='personal' && room==='wall-armory' ||
        context.site==='clan' && room==='armurerie'))
      return refuse('Le vrai quartier et l’armurerie de cette coque sont requis.');
    const currentBracer=acolyteBracerForV24(next,id);
    if (action.type==='set-bracer-worn') {
      if (!currentBracer) return refuse('Aucun brassard individuel n’a été forgé.');
      if (action.worn && acolyteBracerConditionV25(currentBracer)===0)
        return refuse('Brassard hors service : répare-le avant de le remettre.');
      if (currentBracer.worn!==action.expectedWorn)
        return refuse('Le brassard a changé entre deux consultations. Relis le registre.');
      if (currentBracer.worn===action.worn) return same('Le brassard est déjà dans cet état.');
      next.bracersV24=(next.bracersV24??[]).map(item=>item.memberId===id
        ? {...item,worn:action.worn}:item);
      return finish(action.worn?'Brassard rééquipé sur son propriétaire.':'Brassard rangé pour son propriétaire.');
    }
    if (action.type==='repair-bracer') {
      if (!currentBracer) return refuse('Aucun brassard personnel à réparer.');
      const currentCondition=acolyteBracerConditionV25(currentBracer);
      if (currentCondition!==action.expectedConditionV25)
        return refuse('L’état du brassard a changé depuis le devis : contrôle le reçu avant de confirmer.');
      const quote=acolyteBracerRepairQuoteV25(save.inventory,currentBracer);
      if(!quote.eligible || !save.inventory) return refuse(quote.reason);
      const harvest=normalizeHarvestInventoryV112(save.inventory.harvestV112);
      const source=harvest?.archive.find(item=>
        item.speciesId===EXCHANGE_MATERIAL_SPECIES_V147 && item.partId===currentBracer.clanId);
      if(!harvest||!source||source.count<ACOLYTE_BRACER_MAINTENANCE_V25.repairUnits)
        return refuse('Matériau d’atelier manquant : aucune réparation.');
      const remaining=source.count-ACOLYTE_BRACER_MAINTENANCE_V25.repairUnits;
      const qualityRemaining=remaining===0?0:
        source.qualityTotal-Math.floor(
          source.qualityTotal*ACOLYTE_BRACER_MAINTENANCE_V25.repairUnits/source.count);
      const archive=harvest.archive.flatMap(entry=>
        entry.speciesId===source.speciesId && entry.partId===source.partId
          ?remaining>0?[{...entry,count:remaining,qualityTotal:qualityRemaining}]:[]
          :[entry]);
      const updatedMaterials=normalizeHarvestInventoryV112({...harvest,archive});
      if(!updatedMaterials)return refuse('Matériaux incompatibles, réparation annulée sans débit.');
      const restored=normalizeAcolyteBracerV24({...currentBracer,conditionV25:quote.restored});
      if(!restored)return refuse('Le brassard est devenu illisible, réparation annulée.');
      next.bracersV24=(next.bracersV24??[]).map(item=>item.memberId===id?restored:item);
      return finish('Réparation de '+(quote.restored-currentCondition)+
        ' points après dépense d’un matériau '+currentBracer.clanId+'. Brassard conservé par le même Acolyte.',
        marks,undefined,{...save.inventory,harvestV112:updatedMaterials});
    }
    if (currentBracer) return refuse('Un brassard a déjà été forgé pour cet individu.');
    const quote=acolyteBracerMaterialQuoteV24(save.inventory,action.clanId);
    if (!quote.eligible || !save.inventory) return refuse(quote.reason);
    const harvest=normalizeHarvestInventoryV112(save.inventory.harvestV112);
    const source=harvest?.archive.find(item=>
      item.speciesId===EXCHANGE_MATERIAL_SPECIES_V147 && item.partId===action.clanId);
    const materialUnits=ACOLYTE_FORGED_BRACER_V24.materialUnits;
    if (!harvest || !source || source.count<materialUnits)
      return refuse('Les matériaux authentifiés sont insuffisants.');
    const remaining=source.count-materialUnits;
    const remainingQuality=remaining===0?0:
      source.qualityTotal-Math.floor(source.qualityTotal*materialUnits/source.count);
    const archive=harvest.archive.flatMap(entry=>
      entry.speciesId===source.speciesId && entry.partId===source.partId
        ? remaining>0?[{...entry,count:remaining,qualityTotal:remainingQuality}]:[]
        :[entry]);
    const updatedMaterials=normalizeHarvestInventoryV112({...harvest,archive});
    if (!updatedMaterials) return refuse('Forge annulée : les archives de matériaux ne sont plus valides.');
    const record:AcolyteBracerV24={
      id:'acolyte-bracer:'+id,memberId:id,clanId:action.clanId,
      materialUnits:3,worn:true,
    };
    next.bracersV24=[...(next.bracersV24??[]),record];
    return finish('Brassard de clan forgé et attribué à cet Acolyte. Trois matériaux consommés ; aucun masque ou bonus de combat offert.',
      marks,undefined,{...save.inventory,harvestV112:updatedMaterials});
  }
  if (action.type === 'set-wardrobe') {
    // No purchased hunter, film guest, unearned biomask or fictional mutation.
    if (!isOriginalYautjaWardrobeEligibleV21(id)) return refuse('Ce personnage conserve son apparence de source.');
    if (member.relation !== 'active' || member.deployment || member.refit || crewBusy(save, member) ||
        availability !== 'ready') return refuse('L’allié doit être présent, disponible et libre de mission ou de travaux.');
    if (companionReservedForTrainingV25(next, id))
      return refuse('Termine ou annule la séance au cercle avant de modifier la tenue de ce participant.');
    const correctHost = member.installation && (context.site === 'personal'
      ? member.installation.host.kind === 'personal' &&
        member.installation.host.shipId === context.selectedShipId
      : member.installation.host.kind === 'clan');
    if (!correctHost) return refuse('Un quartier réellement installé sur ce bord est requis avant de personnaliser cet Acolyte.');
    if (!(context.site === 'personal' && room === 'appearance-forge' ||
          context.site === 'clan' && room === 'armurerie'))
      return refuse('Rejoins la forge d’apparence du vaisseau personnel ou l’armurerie du Clan Ship.');
    const style = normalizeCompanionWardrobeStyleV21(action.style);
    if (!style) return refuse('La palette contient une couleur ou des dreadlocks non autorisées.');
    const old = companionWardrobeForV21(next,id);
    const expected = action.expectedStyle === null ? null :
      normalizeCompanionWardrobeStyleV21(action.expectedStyle);
    if ((old === null) !== (expected === null) ||
        (old && expected && !companionWardrobeEqualV21(old,expected)))
      return refuse('La tenue a changé depuis l’ouverture de l’éditeur. Relis le dossier avant de confirmer.');
    if (old && companionWardrobeEqualV21(old,style)) return same('Cette tenue est déjà enregistrée.');
    next.wardrobesV21 = [...(next.wardrobesV21??[]).filter(entry=>entry.id!==id),{id,style}];
    return finish('Préférences cosmétiques enregistrées pour cet Acolyte unique. Aucun masque, arme, grade ou stat ne change.');
  }
  if (isResidentHoundIdV147(id) && availability === 'dead' && action.type !== 'cancel-refit' && action.type !== 'reserve')
    return refuse(`${definition.name} figure au registre des chiens tombés. Aucun nouvel aménagement n’est possible.`);
  const rosterInspection = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
  if (definition.fieldReady && !['valid', 'absent'].includes(rosterInspection.status))
    return refuse('Le registre de terrain doit être récupéré avant toute affectation.');
  const oldRoster = rosterInspection.state;
  const rosterWith = (target: CompanionHost | null): ExpeditionRoster | undefined => {
    if (!definition.fieldReady) return undefined;
    if (isExpeditionCrewId(id) && target?.kind === 'personal') {
      const roster = recruitExpeditionMember(oldRoster, save.createdAt, id, save.clanShipOperations, state);
      return assignExpeditionMember(roster, save.createdAt, target.shipId, id);
    }
    if (!oldRoster?.members.some(entry => entry.id === id)) return undefined;
    return { ...oldRoster, members: oldRoster.members.map(entry => entry.id === id
      ? { ...entry, assignedShipId: target?.kind === 'personal' ? target.shipId : null } : entry) };
  };
  if (action.type === 'plan-refit') {
    if (member.refit) return refuse('Confirme ou annule le réaménagement déjà préparé.');
    if (crewBusy(save, member) || availability === 'missing' || availability === 'suspended') return refuse('Cet allié doit être disponible avant de préparer son déplacement.');
    if (sameCompanionHost(member.assignment, action.host)) return same('Cet allié possède déjà son quartier sur ce navire.');
    if (action.host.kind === 'personal' && !context.ownedShipIds.includes(action.host.shipId)) return refuse('Cette coque n’appartient pas à ta campagne.');
    if (action.host.kind === 'clan' && !save.clanShipOperations?.mandateAccepted) return refuse('Le conseil doit autoriser les affectations dans le Clan Ship.');
    if (slotFor(next, action.host, definition) === null) return refuse('Aucun emplacement compatible n’est libre sur ce navire.');
    member.refit = { host: { ...action.host }, stage: 'planned', reservedMarks: 0, berth: null };
    return finish('Réaménagement programmé. L’affectation actuelle reste en place jusqu’à la confirmation au quai.');
  }
  if (action.type === 'cancel-refit') {
    if (!member.refit) return same('Aucun travail n’est réservé pour cet allié.');
    const refunded = marks + member.refit.reservedMarks;
    if (!count(refunded)) return refuse('Le solde ne permet pas le remboursement intégral.');
    member.refit = null;
    return finish('Travaux annulés. Les fournitures réservées sont restituées une seule fois ; l’ancien quartier reste en place.', refunded);
  }
  if (!companionAtRefit(context)) return refuse('Confirme le réaménagement au hangar du Clan Ship ou au sas du vaisseau personnel amarré.');
  if (crewBusy(save, member)) return refuse('Cet allié participe encore à une mission. Termine son retour avant de modifier son affectation.');
  if (action.type === 'fund-refit' || action.type === 'complete-refit') {
    const refit = member.refit;
    if (!refit || availability === 'missing' || availability === 'suspended') return refuse('Un réaménagement préparé et un allié disponible sont requis.');
    if (refit.host.kind === 'personal' && (!context.ownedShipIds.includes(refit.host.shipId) || refit.host.shipId !== context.selectedShipId)) return refuse('La coque visée doit être possédée et physiquement amarrée ici.');
    if (refit.host.kind === 'clan' && !save.clanShipOperations?.mandateAccepted) return refuse('Le mandat d’affectation du conseil manque.');
    if (action.type === 'fund-refit') {
      if (refit.stage === 'funded') return same('Les fournitures sont déjà réservées.');
      const berth = slotFor(next, refit.host, definition);
      if (berth === null) return refuse('L’emplacement prévu a été pris. Choisis une autre affectation.');
      if (marks < definition.installationCost) return refuse(`Il faut ${definition.installationCost} marques pour les fournitures.`);
      refit.stage = 'funded'; refit.reservedMarks = definition.installationCost; refit.berth = berth;
      return finish('Fournitures et emplacement réservés. Confirme les travaux au quai, ou annule pour être remboursé.', marks - definition.installationCost);
    }
    if (refit.stage !== 'funded' || refit.berth === null) return refuse('Les fournitures doivent être réservées avant les travaux.');
    member.assignment = { ...refit.host };
    member.installation = { host: { ...refit.host }, module: definition.module, berth: refit.berth, completedRevision: state.revision + 1 };
    member.legacyClanPost = false;
    member.refit = null;
    return finish(`${definition.name} : affectation et installation confirmées.`, marks, rosterWith(member.assignment));
  }
  if (member.refit) return refuse('Annule d’abord les travaux en attente pour conserver leurs fournitures.');
  if (action.type === 'reserve') {
    member.assignment = null; member.installation = null; member.deployment = null;
    member.legacyClanPost = false;
    return finish(`${definition.name} reste recruté en réserve. Son état médical et ses reçus sont conservés.`, marks, rosterWith(null));
  }
  if (action.type === 'suspend') {
    member.relation = 'suspended';
    return finish('L’affectation est suspendue : espace fermé, aucun occupant ni service actif.');
  }
  if (action.type === 'resume') {
    if (member.relation !== 'suspended') return same('Cet accord est déjà actif.');
    member.relation = 'active';
    return finish('L’affectation reprend au quai, avec le même quartier et le même état médical.');
  }
  return refuse('Commande inconnue.');
}

export interface CompanionPresence {
  id: CompanionResidentId; definition: CompanionResidenceDefinition; assignment: CompanionHost;
  installation: CompanionInstallation; quarterVisible: boolean; avatarVisible: boolean; serviceAvailable: boolean;
  availability: CompanionAvailability; location: 'aboard' | 'medical' | 'mission' | 'missing' | 'closed';
  roomId: ShipInterior25dRoomId | ClanShipRoomId; avatarRoomId: ShipInterior25dRoomId | ClanShipRoomId;
  /** Projection only, never persisted. True only when every attendee can take
   * part; sharing a room with a training station is not an active exercise. */
  trainingActiveV24?: true;
  ceremonyActiveV5?: true;
}
/** Reconstruct visibility from evidence. Absence never reveals a named empty
 * habitat, while a deployed or missing ally keeps its installed return berth. */
export function companionResidencePresence(save: CompanionCampaign, target: CompanionHost): CompanionPresence[] {
  const state = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  if (!state || !evaluateCompanionResidenceCampaign(state, save).allowed) return [];
  const rescueCrew = new Set<string>(activeSpaceRescuePresenceR1EF(save)?.crewIds ?? []);
  const entries = state.members.flatMap(member => {
    if (!member.assignment || !member.installation || !sameCompanionHost(member.assignment, target) || !companionHasRecruitment(save, member.id)) return [];
    const definition = companionResidenceDefinition(member.id)!;
    const availability = companionResidenceAvailability(save, member);
    if (definition.source === 'triad' && target.kind === 'personal' &&
        save.expeditionRoster?.members.find(entry => entry.id === member.id)?.assignedShipId !== target.shipId) return [];
    const insertion = save.planetArrival?.insertion;
    const deployed = rescueCrew.has(member.id) || !!member.deployment || definition.fieldReady && target.kind === 'personal' && save.planetArrival?.personalShipId === target.shipId &&
      !!insertion && expeditionMemberIds(insertion).some(id => id === member.id);
    const roomId = companionBerthRoom(target, member.installation.berth);
    const location = member.relation === 'suspended' || availability === 'dead' ? 'closed' :
      deployed ? 'mission' : availability === 'missing' ? 'missing' : availability === 'recovering' ? 'medical' : 'aboard';
    const independent = state.loyalty?.some(arc => arc.id === member.id && arc.status === 'independent') ?? false;
    const quarterVisible = location !== 'closed';
    return [{ id: member.id, definition, assignment: member.assignment, installation: member.installation,
      quarterVisible, avatarVisible: quarterVisible && ['aboard', 'medical'].includes(location),
      serviceAvailable: location === 'aboard' && availability === 'ready' && !independent,
      availability, location, roomId, avatarRoomId: location === 'medical' && !isResidentHoundIdV147(member.id)
        ? target.kind === 'personal' ? 'medical-bay' : 'soins' : roomId } as CompanionPresence];
  });
  // The residence ledger is the sole location authority. A reserved exercise
  // moves its real attendees out of their quarters into the training room.
  // If either leaves or becomes unavailable, neither is drawn at the circle.
  for (const record of state.trainingV23 ?? []) {
    const active = record.active;
    if (!active || active.site !== target.kind || active.shipId !== target.shipId) continue;
    const ids = isCadetSparringMentorV25(active.mentorId) ? [record.id, active.mentorId] : [record.id];
    const attendees = ids.map(id => entries.find(entry => entry.id === id));
    if (!attendees.every(entry => entry?.avatarVisible && entry.serviceAvailable &&
        state.members.some(member => member.id === entry.id && !member.refit &&
          !crewBusy(save, member) && sameCompanionHost(member.installation?.host, target)))) continue;
    for (const attendee of attendees) {
      attendee!.avatarRoomId = target.kind === 'personal' ? 'training-arena' : 'entrainement';
      attendee!.trainingActiveV24 = true;
    }
  }
  const assembly = apprenticeTrialAssemblyForV5(save, target);
  if (assembly) {
    const attendees = [assembly.id, assembly.witnessId].map(id => entries.find(entry => entry.id === id));
    if (attendees.every(entry => entry?.avatarVisible && entry.serviceAvailable && !entry.trainingActiveV24 &&
        !companionReservedForTrainingV25(state, entry.id) && state.members.some(member => member.id === entry.id &&
          !member.refit && !crewBusy(save, member) && sameCompanionHost(member.installation?.host, target)))) {
      for (const attendee of attendees) {
        attendee!.avatarRoomId = target.kind === 'personal' ? 'clan-archives' : 'archives';
        attendee!.ceremonyActiveV5 = true;
      }
    }
  }
  return entries;
}

/** Shared by the station transaction and its controls; the presence projection
 * covers physical insertion as well as residence deployment leases. */
export function companionTrainingAvailabilityV24(
  save: CompanionCampaign, target: CompanionHost, id: CompanionResidentId,
): { allowed: boolean; reason: string } {
  const state = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  const member = state?.members.find(entry => entry.id === id);
  const presence = companionResidencePresence(save, target).find(entry => entry.id === id);
  if (!member || !presence?.avatarVisible || !presence.serviceAvailable || member.refit ||
      crewBusy(save, member) || !sameCompanionHost(member.installation?.host, target))
    return { allowed:false, reason:`${companionResidenceDefinition(id)?.name ?? 'Cet allié'} doit avoir un accord actif, un quartier sur cette coque et être libre de soins, de travaux et de mission.` };
  return { allowed:true, reason:'Présent et disponible sur cette coque.' };
}

export function cadetSparringAvailabilityV24(
  save: CompanionCampaign, target: CompanionHost, id: import('./acolyteProfilesV1').AcolyteCandidateIdV1,
  mentorId: CadetSparringMentorIdV25 = 'lance-fendue',
): { allowed: boolean; reason: string } {
  if (!isCadetSparringMentorV25(mentorId))
    return { allowed:false, reason:'Ce chasseur ne propose pas cet exercice.' };
  const cadet = companionTrainingAvailabilityV24(save, target, id);
  if (!cadet.allowed) return cadet;
  const mentor = companionTrainingAvailabilityV24(save, target, mentorId);
  if (!mentor.allowed) return mentor;
  const state = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  const name = cadetSparringMentorV25(mentorId)!.name;
  if (state?.trainingV23?.some(record => record.id !== id && record.active?.mentorId === mentorId))
    return { allowed:false, reason:name+' encadre déjà une autre séance. Termine-la ou annule-la avant de réserver le cercle.' };
  return { allowed:true, reason:name+' peut encadrer cet exercice au cercle.' };
}

/** A new lesson reserves this physical circle, including the player's V23
 * lesson. Older saves may contain two V23 lessons on one host: they can still
 * be finished or cancelled, so this check belongs only to a new start. */
export function cadetTrainingStationAvailabilityV25(
  save: CompanionCampaign, target: CompanionHost, id: import('./acolyteProfilesV1').AcolyteCandidateIdV1,
): { allowed: boolean; reason: string } {
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt);
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version')
    return { allowed:false, reason:'Le registre d’entraînement doit être compatible avec cette campagne.' };
  const occupied = inspected.state?.trainingV23?.find(record => record.id !== id &&
    record.active?.site === target.kind && record.active.shipId === target.shipId);
  if (occupied)
    return { allowed:false, reason:(companionResidenceDefinition(occupied.id)?.name ?? 'Un autre cadet')+
      ' utilise déjà ce cercle. Termine ou annule sa séance pour libérer la place.' };
  return { allowed:true, reason:'Le cercle est libre pour cette séance.' };
}
/** Historical clan appointments remain valid until explicitly managed here.
 * Once a member has a residence record, only its active clan posting lends a
 * service; recruitment alone can never keep a transferred member's bonus. */
export function availableClanResidenceCrew(save: CompanionCampaign): ClanShipNpcId[] {
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt), state = inspected.state;
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version') return [];
  const presence = companionResidencePresence(save, { kind: 'clan', shipId: 'avp-predator-mothership' });
  return (save.clanShipOperations?.recruitedNpcIds ?? []).filter(id =>
    !companionReservedForRescue(save, id) &&
    !state?.loyalty?.some(arc => arc.id === id && arc.status === 'independent') && (
      companionUsesLegacyClanPost(save, id) ||
      presence.some(member => member.id === id && member.serviceAvailable)
    ));
}

/** Existing interview actors remain available. A managed resident is drawn by
 * the residence layer only; a suspended or transferred appointment disappears. */
export function companionUsesLegacyClanPost(save: CompanionCampaign, id: ClanShipNpcId): boolean {
  if (companionReservedForRescue(save, id)) return false;
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt);
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version') return false;
  if (companionResidenceDefinition(id)?.fieldReady) {
    const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
    if (roster.status === 'invalid-save' || roster.status === 'future-version' ||
        roster.state?.members.some(member => member.id === id && member.availability !== 'ready')) return false;
  }
  const member = inspected.state?.members.find(entry => entry.id === id);
  return !member || member.legacyClanPost && member.relation === 'active';
}

/** A check is made at the room where this officer's usable avatar stands. */
export function clanResidenceCrewPostRooms(save: CompanionCampaign): Partial<Record<ClanShipNpcId, ClanShipRoomId>> {
  const available = availableClanResidenceCrew(save);
  const residents = companionResidencePresence(save, { kind: 'clan', shipId: 'avp-predator-mothership' });
  const posts: Partial<Record<ClanShipNpcId, ClanShipRoomId>> = {};
  for (const member of CLAN_SHIP_RECRUITS) {
    if (!available.includes(member.id)) continue;
    const room = companionUsesLegacyClanPost(save, member.id) ? member.roomId
      : residents.find(item => item.id === member.id && item.avatarVisible && item.serviceAvailable)?.avatarRoomId;
    if (isClanShipRoomId(room)) posts[member.id] = room;
  }
  return posts;
}

export interface CompanionMissionBinding { ownerCreatedAt: string; missionId: MissionId; encounterRun: number; shipId: ShipId; insertion: PlanetInsertionPlan }
export interface CompanionMissionUpdate { accepted: boolean; changed: boolean; state: CompanionResidenceState | null; message: string }
const missionUnchanged = (state: CompanionResidenceState | null, message = 'Aucun accord concerné.'): CompanionMissionUpdate => ({ accepted: true, changed: false, state, message });
const missionRefused = (state: CompanionResidenceState | null, message: string): CompanionMissionUpdate => ({ accepted: false, changed: false, state, message });

/** Bridge a newly accepted clan agreement into reserve. The old save's existing
 * appointments remain untouched; this hook runs in the recruitment transaction,
 * never on load or catalogue discovery. */
export function registerCompanionResidenceRecruitment(before: CompanionCampaign, progressed: CompanionCampaign, id: ClanShipNpcId): CompanionMissionUpdate {
  const inspected = inspectCompanionResidence(before.companionResidence, before.createdAt);
  const current = inspected.state;
  if (inspected.status === 'invalid-save' || inspected.status === 'future-version') return missionRefused(current, 'Le registre existant doit être récupéré avant ce recrutement.');
  const oldClan = inspectClanShipOperations(before.clanShipOperations, before.createdAt).state;
  const newClan = inspectClanShipOperations(progressed.clanShipOperations, progressed.createdAt).state;
  if (progressed.createdAt !== before.createdAt || !oldClan || !newClan || oldClan.recruitedNpcIds.includes(id) ||
      !CLAN_SHIP_RECRUITS.some(definition => definition.id === id) || !newClan.recruitedNpcIds.includes(id) ||
      newClan.revision !== oldClan.revision + 1 || newClan.recruitedNpcIds.length !== oldClan.recruitedNpcIds.length + 1 ||
      oldClan.recruitedNpcIds.some(existing => !newClan.recruitedNpcIds.includes(existing)) ||
      current?.members.some(member => member.id === id) || !evaluateClanShipAccess(progressed).allowed)
    return missionRefused(current, 'Un nouvel accord du clan accepté par la campagne est requis.');
  const state = current ?? createCompanionResidence(before.createdAt);
  if (!evaluateCompanionResidenceCampaign(state, before).allowed) return missionRefused(current, 'Les accords antérieurs ne correspondent pas à cette campagne.');
  if (state.revision >= Number.MAX_SAFE_INTEGER - 1) return missionRefused(current, 'Le registre ne peut plus accepter de révision.');
  const next = { ...state, revision: state.revision + 1, members: [...state.members, blankMember(id)] };
  return { accepted: true, changed: true, state: next, message: 'Accord de recrutement enregistré en réserve. L’affectation et le quartier seront choisis au quai.' };
}

export function bindCompanionResidenceMission(save: CompanionCampaign, binding: CompanionMissionBinding): CompanionMissionUpdate {
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt), state = inspected.state;
  if (inspected.status === 'absent') return missionUnchanged(null);
  const insertion = normalizePlanetInsertionPlan(binding.insertion);
  if (!state || binding.ownerCreatedAt !== save.createdAt || !mission(binding.missionId) || !count(binding.encounterRun) ||
      !isShipId(binding.shipId) || !insertion || state.revision >= Number.MAX_SAFE_INTEGER - 1 ||
      !evaluateCompanionResidenceCampaign(state, save).allowed || save.missionProgress[binding.missionId]?.attempts !== binding.encounterRun) return missionRefused(state, 'Le départ ne correspond pas au registre des compagnons.');
  const next = JSON.parse(JSON.stringify(state)) as CompanionResidenceState;
  let changed = false;
  for (const contact of next.contacts) {
    if (contact.stage !== 'accepted' || companionRecruitmentDefinition(contact.id)?.missionId !== binding.missionId) continue;
    if (contact.encounterRun !== null && contact.encounterRun !== binding.encounterRun) return missionRefused(state, 'Une autre rencontre est encore liée à cet appel.');
    if (contact.encounterRun === null) { contact.encounterRun = binding.encounterRun; changed = true; }
  }
  if (insertion.team === 'triad') {
    for (const id of expeditionMemberIds(insertion)) {
      const issue = expeditionBoardingIssue(save, id, binding.shipId, binding);
      if (issue) return missionRefused(state, issue);
      const member = next.members.find(entry => entry.id === id);
      if (member?.assignment?.kind !== 'personal' || member.deployment) continue;
      member.deployment = { missionId: binding.missionId, encounterRun: binding.encounterRun, shipId: binding.shipId };
      changed = true;
    }
  }
  if (!changed) return missionUnchanged(state);
  next.revision += 1;
  return { accepted: true, changed: true, state: next, message: 'Appel et passagers liés à la rencontre réellement lancée.' };
}

export function settleCompanionResidenceMission(before: CompanionCampaign, progressed: CompanionCampaign,
  result: { missionId: MissionId; outcome: string; score: number; scans: number; completedAt: string;
    insertionOutcome?: HuntInsertionOutcome },
  session: { ownerSaveCreatedAt: string; missionId: string; encounterRun: number; runId?: string } | null): CompanionMissionUpdate {
  const inspected = inspectCompanionResidence(before.companionResidence, before.createdAt), state = inspected.state;
  if (inspected.status === 'absent') return missionUnchanged(null);
  if (!state || state.revision >= Number.MAX_SAFE_INTEGER - 1 || progressed.createdAt !== before.createdAt ||
      !evaluateCompanionResidenceCampaign(state, before).allowed) return missionRefused(state, 'Le retour ne correspond pas au registre des compagnons.');
  const affected = state.contacts.some(contact => contact.stage === 'accepted' && companionRecruitmentDefinition(contact.id)?.missionId === result.missionId) ||
    state.members.some(member => member.deployment?.missionId === result.missionId);
  if (!affected) return missionUnchanged(state);
  const previous = before.missionProgress[result.missionId], progress = progressed.missionProgress[result.missionId];
  if (!session || session.ownerSaveCreatedAt !== before.createdAt || session.missionId !== result.missionId || !count(session.encounterRun) ||
      previous?.attempts !== session.encounterRun || progress?.attempts !== previous.attempts + 1 || !count(result.score) || result.score > 100 ||
      !count(result.scans) || !identity(result.completedAt) || !Number.isFinite(Date.parse(result.completedAt))) return missionRefused(state, 'Une nouvelle rencontre acceptée par la campagne est requise.');
  const succeeded = result.outcome === 'success' && progress.status === 'completed' && progress.completions === previous.completions + 1;
  const failed = ['failed', 'abandoned'].includes(result.outcome) && progress.completions === previous.completions && progress.status === previous.status;
  if (!succeeded && !failed) return missionRefused(state, 'La progression n’a pas confirmé ce résultat.');
  const next = JSON.parse(JSON.stringify(state)) as CompanionResidenceState;
  for (const contact of next.contacts) {
    const definition = companionRecruitmentDefinition(contact.id)!;
    if (contact.stage !== 'accepted' || definition.missionId !== result.missionId) continue;
    if (contact.encounterRun !== session.encounterRun || contact.baselineCompletions !== previous.completions)
      return missionRefused(state, 'Le résultat n’appartient pas à la reconnaissance acceptée.');
    contact.encounterRun = null;
    if (succeeded && result.score >= definition.minimumScore && result.scans >= definition.minimumScans) {
      contact.stage = 'proven'; contact.proof = { missionId: result.missionId, encounterRun: session.encounterRun,
        completedAt: result.completedAt, score: result.score, scans: result.scans };
    } else { contact.baselineAttempts = progress.attempts; contact.baselineCompletions = progress.completions; }
  }
  // Loyalty receipt is granted only for an accepted, physically bound field
  // encounter WITH this exact individual in the mission team. An old score,
  // merely completed campaign mission or idle squad slot is not a chapter.
  for (const arc of next.loyalty ?? []) {
    if (arc.status !== 'active') continue;
    const chapter = loyaltyChapterForV1(arc);
    const deployed = state.members.find(member => member.id === arc.id)?.deployment;
    const outcome = result.insertionOutcome;
    const returned = !!outcome && typeof session.runId === 'string' && session.runId.length > 0 &&
      outcome.runId === session.runId && outcome.plan.team === 'triad' &&
      expeditionMemberIds(outcome.plan).includes(arc.id) &&
      outcome.extracted.includes(arc.id) &&
      outcome.members.some(partner => partner.id === arc.id && partner.status === 'extracted' && partner.health > 0);
    if (!chapter || chapter.missionId !== result.missionId ||
        deployed?.missionId !== result.missionId || deployed.encounterRun !== session.encounterRun ||
        !returned || !succeeded || result.score < chapter.requiredScore || result.scans < chapter.requiredScans)
      continue;
    if (arc.receipts.some(entry => entry.missionId === result.missionId && entry.encounterRun === session.encounterRun))
      return missionRefused(state, 'Le reçu de loyauté de cette rencontre a déjà été enregistré.');
    arc.receipts.push({ questId: chapter.questId, missionId: result.missionId,
      encounterRun: session.encounterRun, score: result.score, scans: result.scans,
      completedAt: result.completedAt });
    arc.status = 'awaiting-debrief';
    arc.lastChoiceId = null;
  }
  // V22: reward only earned ORIGINAL Yautja with an actual, bound slot who
  // were physically returned alive in the real campaign's extraction receipt.
  // This is independent of beginning or completing a loyalty arc.
  const extracted = result.insertionOutcome;
  if (succeeded && extracted && typeof session.runId === 'string' &&
      session.runId.length > 0 && extracted.runId === session.runId &&
      extracted.plan.team === 'triad') {
    for (const member of state.members) {
      const lease = member.deployment;
      if (!isCompanionMasteryEligibleV22(member.id) || !lease ||
          lease.missionId !== result.missionId || lease.encounterRun !== session.encounterRun ||
          !expeditionMemberIds(extracted.plan).includes(member.id) ||
          !extracted.extracted.includes(member.id) ||
          !extracted.members.some(row => row.id === member.id &&
            row.status === 'extracted' && row.health > 0) ||
          !companionHasRecruitment(before, member.id)) continue;
      const records = next.masteryV22 ?? [];
      let record = records.find(row => row.id === member.id);
      if (record?.receipts.some(row => row.missionId === result.missionId &&
          row.encounterRun === session.encounterRun)) continue;
      if (record && record.receipts.length >= MASTERY_V22_MAX_RECEIPTS) continue;
      const receipt: CompanionMasteryReceiptV22 = {
        missionId: result.missionId, encounterRun: session.encounterRun,
        runId: session.runId, score: result.score, scans: result.scans,
        completedAt: result.completedAt,
      };
      if (!record) {
        record = { id: member.id, receipts: [] };
        next.masteryV22 = [...records, record];
      }
      record.receipts.push(receipt);
      const training = next.trainingV23?.find(entry=>entry.id===member.id);
      if (training) {
        const recovered=cadetTrainingRecoverAfterHuntV23(training);
        training.fatigue=recovered.fatigue;
      }
    }
  }
  for (const member of next.members) {
    if (member.deployment?.missionId !== result.missionId) continue;
    if (member.deployment.encounterRun !== session.encounterRun) return missionRefused(state, 'Un autre départ possède encore ce passager.');
    // V25: the field mission itself is the only source of equipment wear.
    // The participant must have actually departed on this run AND returned
    // alive in the native triad extraction outcome. No abstract playtime,
    // codex or old mission score can damage (or repair) their own item.
    const outing=result.insertionOutcome;
    const returned=!!outing && !!session.runId && outing.runId===session.runId &&
      outing.plan.team==='triad' && expeditionMemberIds(outing.plan).includes(member.id as ExpeditionMemberId) &&
      outing.extracted.includes(member.id as ExpeditionMemberId) &&
      outing.members.find(actor=>actor.id===member.id && actor.status==='extracted' && actor.health>0);
    if(returned && next.bracersV24?.length) {
      const currentBracer=next.bracersV24.find(item=>item.memberId===member.id);
      if(currentBracer) {
        const used=wearAcolyteBracerV25(currentBracer,{
          runId:outing!.runId,missionId:result.missionId,encounterRun:session.encounterRun,
          health:returned.health,maxHealth:returned.maxHealth,
        });
        if(used!==currentBracer) next.bracersV24=next.bracersV24.map(item=>
          item.memberId===member.id?used:item);
      }
    }
    member.deployment = null;
  }
  next.revision += 1;
  return { accepted: true, changed: true, state: next, message: 'Retour des compagnons et reconnaissance enregistrés sans recrutement automatique.' };
}

/** Only after the actual hunt recovery has been retired, as for clan contracts. */
export function releaseCompanionResidenceMission(save: CompanionCampaign, binding: { ownerCreatedAt: string; missionId: MissionId; encounterRun: number }): CompanionMissionUpdate {
  const inspected = inspectCompanionResidence(save.companionResidence, save.createdAt), state = inspected.state;
  if (inspected.status === 'absent') return missionUnchanged(null);
  if (!state || state.revision >= Number.MAX_SAFE_INTEGER - 1 || binding.ownerCreatedAt !== save.createdAt || !mission(binding.missionId) || !count(binding.encounterRun) ||
      !evaluateCompanionResidenceCampaign(state, save).allowed) return missionRefused(state, 'La reprise ne correspond pas au registre des compagnons.');
  const next = JSON.parse(JSON.stringify(state)) as CompanionResidenceState;
  let changed = false;
  for (const contact of next.contacts) {
    if (companionRecruitmentDefinition(contact.id)?.missionId !== binding.missionId || contact.encounterRun === null) continue;
    if (contact.encounterRun !== binding.encounterRun) return missionRefused(state, 'Une autre reconnaissance est encore active.');
    contact.encounterRun = null; changed = true;
  }
  for (const member of next.members) {
    if (member.deployment?.missionId !== binding.missionId) continue;
    if (member.deployment.encounterRun !== binding.encounterRun) return missionRefused(state, 'Un autre départ est encore actif.');
    member.deployment = null; changed = true;
  }
  if (!changed) return missionUnchanged(state);
  next.revision += 1;
  return { accepted: true, changed: true, state: next, message: 'Reprise retirée sans preuve ni recrutement.' };
}
