import { PIT_CAMPAIGN_RIVAL_IDS, PIT_CAMPAIGN_RIVAL_FIGHTERS, isPitCampaignRivalId, type PitCampaignRivalId } from './pitCampaignRivals';
import { PIT_USER_FIGHTER_IDS, PIT_USER_FIGHTERS, isPitUserFighterId, type PitUserFighterId } from './pitUserRoster';
import { PIT_TRACKER_HOUND } from './pitCompanion';
import { PIT_ORIGINAL_FIGHTER_IDS_V56, PIT_ORIGINAL_FIGHTERS_V56, isPitOriginalFighterIdV56, type PitOriginalFighterIdV56 } from './pitOriginalFightersV56';
import { getPitFirstEditionFighter, isPitFirstEditionFighterId, PIT_FIRST_EDITION_FIGHTER_IDS, PIT_CHRONICLE_BOSS_IDS, isPitChronicleBossId, type PitEditionFighterDefinition, type PitEditionMoveDefinition, type PitEditionTechniqueDefinition, type PitFirstEditionCombatantId } from './pitFirstEdition';

/** Separate duel roster: no entry is added to a first-edition progression table. */
export const PIT_EXPANSION_FIGHTER_IDS = ['tracker', 'greyback', 'theta', 'machiko-noguchi'] as const;
export type PitExpansionFighterId = typeof PIT_EXPANSION_FIGHTER_IDS[number];
export type PitVersusFighterId = PitFirstEditionCombatantId | PitExpansionFighterId | PitUserFighterId | PitOriginalFighterIdV56 | PitCampaignRivalId;
export const PIT_ARCHIVE_VERSUS_FIGHTER_IDS = [...PIT_FIRST_EDITION_FIGHTER_IDS, ...PIT_EXPANSION_FIGHTER_IDS, ...PIT_CHRONICLE_BOSS_IDS, ...PIT_ORIGINAL_FIGHTER_IDS_V56, ...PIT_USER_FIGHTER_IDS] as const;
export const PIT_VERSUS_FIGHTER_IDS = [...PIT_ARCHIVE_VERSUS_FIGHTER_IDS, ...PIT_CAMPAIGN_RIVAL_IDS] as const;
export type PitExpansionFighterDefinition = Omit<PitEditionFighterDefinition, 'id' | 'rivalId'> & {readonly id: PitExpansionFighterId; readonly rivalId: null; readonly variantId: string; readonly progressionAvailable: false};
export function isPitExpansionFighterId(id: unknown): id is PitExpansionFighterId { return typeof id === 'string' && (PIT_EXPANSION_FIGHTER_IDS as readonly string[]).includes(id); }
export function isPitVersusFighterId(id: unknown): id is PitVersusFighterId {
  return isPitFirstEditionFighterId(id) || isPitExpansionFighterId(id) || isPitChronicleBossId(id)
    || isPitUserFighterId(id) || isPitOriginalFighterIdV56(id) || isPitCampaignRivalId(id);
}
export function canPitFighterEnterMode(id: unknown, mode: string): boolean {
  return isPitFirstEditionFighterId(id) || (isPitVersusFighterId(id) && ['cpu', 'local', 'training'].includes(mode));
}

const PIT_SELECTABLE_MODES = ['cpu','local','training','arcade','circuit','descent'] as const;
type PitSelectableMode = typeof PIT_SELECTABLE_MODES[number];
/** Wrap through the modes this fighter can actually enter, in both directions. */
export function cyclePitMode(current: PitSelectableMode, direction: -1 | 1, fighterId: unknown): PitSelectableMode {
 const index=PIT_SELECTABLE_MODES.indexOf(current);
 for(let offset=1;offset<=PIT_SELECTABLE_MODES.length;offset++){
  const candidate=PIT_SELECTABLE_MODES[(index+direction*offset+PIT_SELECTABLE_MODES.length)%PIT_SELECTABLE_MODES.length];
  if(canPitFighterEnterMode(fighterId,candidate))return candidate;
 }
 return current;
}

function move(kind: PitEditionMoveDefinition['kind'], label: string, values: readonly [number,number,number,number,number,number,number,number,number]): PitEditionMoveDefinition {
 const [startup,active,recovery,damage,hitstun,blockstun,range,height,pushback]=values;
 return {kind,label,startup,active,recovery,damage,chipDamage:kind==='heavy'?Math.ceil(damage*.08):0,hitstun,blockstun,range,height,pushback,hitLevel:kind==='light'?'high':'mid',knockdown:kind==='heavy',antiAir:false,launchY:0};
}
function counter(id: string, device: 'counter-blade'|'code-parry'): PitEditionTechniqueDefinition {
 return {id,device,contactEffect:'strike',motion:'attached',trigger:'counter',lifetimeFrames:18,armFrames:0,speed:0,returnFrame:null,width:52,height:68,verticalOffset:28,damageScale:1,chipScale:0,hitstunBonus:2,blockstunBonus:0,pushbackScale:1,guardBreak:false,knockdown:false,ownerDashSpeed:0,maxHits:1,rehitFrames:0,status:null,statusFrames:0,movementScale:1,jumpLocked:false,cloakLocked:false};
}
export const PIT_EXPANSION_FIGHTERS: Readonly<Record<PitExpansionFighterId,PitExpansionFighterDefinition>> = {
 tracker: {
  id:'tracker',variantId:'predators-2010-v5-presentation',name:'Tracker',epithet:'Le pisteur aux défenses',sourcePresetId:'tracker',sourceWork:'Predators (2010) · présentation V5 du projet',continuity:'canon',archetype:'bruiser',selectable:true,runtimeStatus:'authored',rivalId:null,difficulty:3,progressionAvailable:false,
  maxHealth:1040,walkSpeed:4.35,airSpeed:2.95,jumpSpeed:12,power:1.03,bodyWidth:57,bodyHeight:122,crouchHeight:80,palette:{primary:'#a7833d',secondary:'#262721',accent:'#c33429'},
  attacks:{light:move('light','Estoc court aux lames',[6,3,11,58,16,9,57,40,16]),medium:move('medium','Estoc allongé',[10,4,17,85,22,12,88,46,24]),heavy:move('heavy','Taille basse appuyée',[16,5,25,127,31,18,70,38,36]),technique:move('technique','Appel / rappel du chien de chasse',[8,18,24,82,24,14,58,50,24])},technique:PIT_TRACKER_HOUND,
  arcadeIntro:'Chasseur massif au biomask muni de défenses. Identité V5 et chien de chasse inspiré de Predators (2010), sans certification cinéma 1:1. Sa technique appelle un seul chien au sol, annoncé avant sa charge et interruptible ; une seconde commande le rappelle. La variante à crête possède six poses par côté ; la variante longues cornes reste une pose fixe par côté, sans cycle animé complet. Aucun compagnon de campagne n’est recruté par ce duel.',arcadeEnding:'Chronique personnelle non produite : Arcade, Circuit et Descente indisponibles.'
 },
 greyback: {
  id:'greyback',variantId:'predator2-1990-elder-unmasked-flintlock',name:'Greyback',epithet:'L’ancien au pistolet à silex',sourcePresetId:'greyback',sourceWork:'Predator 2 (1990) · ancien démasqué · présentation V5',continuity:'canon',archetype:'punisher',selectable:true,runtimeStatus:'authored',rivalId:null,difficulty:4,progressionAvailable:false,
  maxHealth:1000,walkSpeed:4.15,airSpeed:2.85,jumpSpeed:11.8,power:1,bodyWidth:54,bodyHeight:118,crouchHeight:78,palette:{primary:'#8b7963',secondary:'#30322f',accent:'#bb9e64'},
  attacks:{light:move('light','Direct du poing droit',[5,3,10,53,15,8,52,38,14]),medium:move('medium','Coup de pied frontal',[9,4,16,80,21,12,79,44,23]),heavy:move('heavy','Heurt à l’épaule',[15,5,25,119,29,17,49,48,37]),technique:move('technique','Riposte de l’ancien',[7,18,23,78,26,14,54,50,27])},technique:counter('greyback-elder-parry','code-parry'),
  arcadeIntro:'L’ancien démasqué de Predator 2, distinct de Golden Angel jeune et de l’Elder d’AVP. Sa présentation V5 conserve le silex dans la main gauche et le canon d’épaule. Dans ce lot, ces armes restent inactives ; coups de poing, pied et épaule sont des adaptations de jeu.',arcadeEnding:'Chronique personnelle non produite : Arcade, Circuit et Descente indisponibles.'
 }
 ,theta: {
  id:'theta',variantId:'marvel-2023-gold-armor-unmasked',name:'Theta',epithet:'La chasseuse de prédateurs',sourcePresetId:'theta',sourceWork:'Predator · comics Marvel · présentation dorée V28 du projet',continuity:'expanded',archetype:'duelist',selectable:true,runtimeStatus:'authored',rivalId:null,difficulty:3,progressionAvailable:false,
  maxHealth:940,walkSpeed:4.8,airSpeed:3.2,jumpSpeed:12.3,power:1,bodyWidth:47,bodyHeight:108,crouchHeight:68,palette:{primary:'#c8a24b',secondary:'#302c26',accent:'#ead99c'},
  attacks:{light:move('light','Estoc à la lame',[5,3,11,53,16,9,66,40,16]),medium:move('medium','Taille horizontale',[10,4,18,84,23,13,88,46,24]),heavy:{...move('heavy','Taille ascendante',[16,5,26,119,30,18,78,78,34]),antiAir:true,launchY:6.2},technique:move('technique','Contre à la lame',[8,18,24,76,24,14,58,48,25])},technique:counter('theta-blade-counter','counter-blade'),
  arcadeIntro:'Humaine des comics Predator de Marvel. L’armure dorée et la lame reprennent la présentation V28 du projet, sans certification de fidélité 1:1. Ses coups et son contre sont des adaptations originales pour le duel ; les actions encore sans dessins gardent une pose signalée.',arcadeEnding:'Chronique personnelle non produite : Arcade, Circuit et Descente indisponibles.'
 },
 'machiko-noguchi': {
  id:'machiko-noguchi',variantId:'machiko-clan-armor',name:'Machiko Noguchi',epithet:'La chasseuse humaine du clan',sourcePresetId:'machiko-noguchi',sourceWork:'Aliens vs. Predator · comics Dark Horse · présentation V28 du projet',continuity:'expanded',archetype:'punisher',selectable:true,runtimeStatus:'authored',rivalId:null,difficulty:3,progressionAvailable:false,
  maxHealth:960,walkSpeed:4.5,airSpeed:3,jumpSpeed:12,power:1,bodyWidth:49,bodyHeight:110,crouchHeight:70,palette:{primary:'#88775c',secondary:'#293033',accent:'#b98d51'},
  attacks:{light:move('light','Heurt court au fusil',[6,3,11,55,17,9,60,42,17]),medium:move('medium','Coup de pied frontal',[10,4,17,83,22,12,82,46,24]),heavy:move('heavy','Heurt appuyé au fusil',[16,5,25,121,31,18,78,48,38]),technique:move('technique','Riposte au fusil',[8,18,24,79,25,14,57,48,26])},technique:counter('machiko-rifle-counter','code-parry'),
  arcadeIntro:'Humaine des comics Aliens vs. Predator de Dark Horse, distincte de Theta. Armure et fusil issus de la présentation V28 du projet. Les coups de contact sont des adaptations de jeu ; le fusil et le canon d’épaule ne tirent pas dans ce lot. Les actions encore sans dessins restent signalées.',arcadeEnding:'Chronique personnelle non produite : Arcade, Circuit et Descente indisponibles.'
 }

};
export function getPitFighterProfile(id: PitVersusFighterId) {
  if (isPitCampaignRivalId(id)) return PIT_CAMPAIGN_RIVAL_FIGHTERS[id];
  if (isPitOriginalFighterIdV56(id)) return PIT_ORIGINAL_FIGHTERS_V56[id];
  if (isPitUserFighterId(id)) return PIT_USER_FIGHTERS[id];
  if (isPitExpansionFighterId(id)) return PIT_EXPANSION_FIGHTERS[id];
  return getPitFirstEditionFighter(id);
}
