/** Campaign entry points. Keep the native world and archive inspectors out
 * of the standalone SPEE dependency graph. Each order still uses one
 * owner, one quote, one physical reducer and one commit. */
import type {SaveGame} from '../../types';
import {emptyMobilityLevels,mobilityDefinition,mobilityRankIndex} from './catalogue';
import {CHASSIS_TOTAL_LIMIT_V21} from './chassisV21';
import type {OpenTravelSegmentV227} from '../homeworldOpenWorldV225';
import {
  actGarage,inspectGarage,trophyRoomQuote,SERPENT_HUNT_BIKE_V1,SERPENT_HUNT_QUEST_V1,
  type MobilityCommand,type MobilityCampaign,type MobilityCampaignEvidence,type MobilityLedger,
} from './garageLedger';
export {
  createMobilityLedger,driveActiveMobility,mobilityServiceQuote,mobilityMaintenanceQuoteV266,
  mobilitySandSkimmerProof,mobilityTrophyHallSlots,mobilityTrophyConvoyAvailable,
  mobilityForgeCoolingOfferV1,wreckArmorOfferV22,mobilityRecoveryFee,
  FORGE_DELIVERY_MODEL,FORGE_DELIVERY_MARKS,TROPHY_HALL_REFIT_MARKS,SERPENT_HUNT_BIKE_V1,SERPENT_HUNT_QUEST_V1,
} from './garageLedger';
export type * from './garageLedger';
import { canopyPassiveTravelV263 } from '../homeworldCanopyGroundV263';
import { evaluateClanShipAccess } from '../clanShipOperations';
import { inspectCompanionResidence } from '../companionResidence';
import { badlandsCoastalSkiffRefusalV1 } from './badlandsCoastalSkiffV1';
import { replayOpenTravelV227, traversalTransportResourcesV238, validTravelSegmentsV227, validTravelSetupV227 } from '../homeworldOpenWorldV225';
import { CANOPY_TRAINING_V262, canopyTrainingOfferV262, reviewCanopyTrainingV262,
  validCanopyTrainingReceiptV262 } from './canopyTrainingV262';

export function mobilityCampaignEligible(campaign:Pick<SaveGame,'prologue'>):boolean {
  return evaluateClanShipAccess(campaign).allowed;
}
/** Read-only offer. Only a six-chapter *pledged* arc is a reward, and the
 * physical garage remains the sole place to claim it. */
export function mobilitySerpentHuntOffer(campaign:MobilityCampaignEvidence & Pick<SaveGame,'createdAt'|'profile'>,
  state:MobilityLedger|null): { eligible:boolean; reason:string; alreadyOwned:boolean } {
  const bike=state?.owned.some(item=>item.id===SERPENT_HUNT_BIKE_V1)??false;
  const fail=(reason:string)=>({eligible:false,reason,alreadyOwned:bike});
  if(!state?.circulationPermit)return fail('Le permis de conduite des Forges doit être reconnu avant une remise.');
  if(state.active||state.recoveryDebt>0)return fail('Remise l’engin et règle toute récupération avant la gratification.');
  if(state.serpentHuntRewardV1)return fail('Le don du Serpent a déjà été reconnu une fois, sans duplication.');
  if(mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex('elite'))
    return fail('Un champion du Serpent exige le rang Elite confirmé.');
  const inspected=inspectCompanionResidence(campaign.companionResidence,campaign.createdAt);
  if(inspected.status!=='valid')return fail('Registre des compagnons invalide ou non établi.');
  const arc=inspected.state?.loyalty?.find(item=>item.id==='serpent-vanguard');
  if(!arc||arc.status!=='pledged'||arc.chapterIndex!==6||
     arc.receipts.length!==6||arc.receipts[5]?.questId!==SERPENT_HUNT_QUEST_V1)
    return fail('Termine les six chasses et le serment de Sevrak : une alliance indépendante ne confère pas cette remise.');
  return {eligible:true,reason:bike
    ? 'Moto déjà possédée : le clan peut reconnaître le serment sans créer un second exemplaire.'
    : 'Sevrak peut confier une moto ordinaire de son groupe ; le Blade Fighter unique de Viper n’est pas offert.',
    alreadyOwned:bike};
}

function extra(campaign:MobilityCampaign,state:MobilityLedger,
  command:Extract<MobilityCommand,{type:'open-travel'|'claim-serpent-bike'|'claim-canopy-v262'}>){
  const refuse=(message:string)=>({message,ok:false});
  let message:string;
  if(command.type==='claim-canopy-v262'){
    const offer=canopyTrainingOfferV262(campaign,state);
    if(!offer.eligible||!offer.hunt)return refuse(offer.reason);
    if(command.courseId!==CANOPY_TRAINING_V262.courseId||command.expectedCost!==CANOPY_TRAINING_V262.marks)
      return refuse('Leçon ou montant non reconnus. Le clan offre cette formation.');
    if(state.owned.length+(state.chassisV21?.entries.length??0)+Number(!!state.derelictV23?.commissioned)>=CHASSIS_TOTAL_LIMIT_V21)
      return refuse('Le hangar est complet ; aucun exemplaire supplémentaire ne peut être confié.');
    const reviewed=reviewCanopyTrainingV262(command.segments);
    if(!reviewed.passed)return refuse(reviewed.reason);
    const flight=reviewed.summary;
    state.owned.push({id:CANOPY_TRAINING_V262.modelId,acquiredBy:'quest',condition:flight.condition,
      energy:flight.energy,bond:0,upgrades:emptyMobilityLevels(),distance:flight.distance});
    state.canopyTrainingV262={version:262,courseId:CANOPY_TRAINING_V262.courseId,claimRevision:state.revision+1,
      hunt:offer.hunt,segments:command.segments.map(segment=>[...segment] as OpenTravelSegmentV227),summary:{...flight}};
    message='Apprentissage confirmé. Un Canopy est remis au hangar, avec son usure et sa réserve de retour ; aucune marque, aucun rang et aucun autre engin accordés.';
  }else if(command.type==='claim-serpent-bike'){
    if(command.questId!==SERPENT_HUNT_QUEST_V1)
      return refuse('Ce rite n’est pas la conclusion de la chasse personnelle de Sevrak.');
    const offer=mobilitySerpentHuntOffer(campaign,state);
    if(!offer.eligible)return refuse(offer.reason);
    const loyalty=inspectCompanionResidence(campaign.companionResidence,campaign.createdAt)
      .state?.loyalty?.find(entry=>entry.id==='serpent-vanguard');
    if(!loyalty?.receipts[5]?.completedAt)return refuse('Dernier résultat de chasse introuvable.');
    if(!offer.alreadyOwned)
      state.owned.push({id:SERPENT_HUNT_BIKE_V1,acquiredBy:'quest',
        condition:100,energy:100,bond:0,upgrades:emptyMobilityLevels(),distance:0});
    state.serpentHuntRewardV1={allyId:'serpent-vanguard',questId:command.questId,
      claimedAt:loyalty.receipts[5].completedAt,fulfillment:offer.alreadyOwned?'acknowledged-existing-bike':'granted-bike'};
    message=offer.alreadyOwned
      ? 'Serment du Serpent consigné. Ton engin existant reste unique, avec son usure et ses modules inchangés.'
      : 'Sevrak confie une moto de clan ordinaire. Le véhicule rejoint le dépôt sans pièces de Viper ni réparations gratuites.';
  }else{
    if(state.active)return refuse('Remise au hangar requise avant de partir en traversée.');
    if(state.recoveryDebt>0)return refuse('Règle le remorquage avant une nouvelle sortie.');
    const owned=state.owned.find(v=>v.id===command.modelId);
    if(!owned||!mobilityDefinition(command.modelId))return refuse('Engin non possédé.');
    if(owned.condition<25||(owned.energy<10&&!canopyPassiveTravelV263({...command.setup,modelId:command.modelId,isMount:false})))return refuse('Répare et recharge cet engin avant de repartir.');
    if(!validTravelSetupV227(command.setup)||!validTravelSegmentsV227(command.segments,command.setup))return refuse('Relevé de traversée invalide.');
    const end=replayOpenTravelV227(command.modelId,{energy:owned.energy,condition:owned.condition},command.setup,command.segments,owned.upgrades);
    const transport=traversalTransportResourcesV238(end);
    owned.condition=Math.max(0,Math.min(100,transport.condition));owned.energy=Math.max(0,Math.min(100,transport.energy));owned.distance+=transport.distance;
    message='Traversée consignée : '+Math.round(transport.distance)+' u, état '+Math.round(owned.condition)+' %, réserve '+Math.round(owned.energy)+' %.';
  }
  return {message,ok:true};
}
const checks={access:mobilityCampaignEligible,coast:badlandsCoastalSkiffRefusalV1,
  canopy:validCanopyTrainingReceiptV262,extra};
export function inspectMobilityLedger(raw:unknown,owner:string){
  return inspectGarage(raw,owner,checks);
}
export function mobilityTrophyHallOffer(campaign:MobilityCampaign,state=campaign.mobilityV1,expectedId?:string){
  return trophyRoomQuote(campaign,state,expectedId,mobilityCampaignEligible);
}
export function actMobility(campaign:MobilityCampaign,command:MobilityCommand,station?:{atPersonalTrophyHall:boolean}){
  return actGarage(campaign,command,station,checks);
}
