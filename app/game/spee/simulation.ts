import {validDuty,type EarthDuty} from './earthLedger';
import {trailOrbit,trailStride} from './trailHost';
import {validSurveys,surveyOrbit,surveyPace,type SurveyBook} from './fieldSurvey';
import {archiveSurvey} from './regionalSurvey';
import {driveTick} from './convoy';
import {driveMachine} from './marshPassage';
import {validTravels,stepVillage,lodgeStep,visiting,type Travels} from './regionalTravels';
import {validCivic,chamberStep,type CivicRecord} from './civicWalk';
import {validSurvivor,type Survivor} from './exoClinic';
import {ageBay,atVivarium,manifest as cargoManifest,fitError,type Bay} from './wildCargo';
import {validRacing,type Racing} from './mountedRace';
import {validMounts,type MountRegister} from './exoMounts';
import {validHounds,type HoundRegister} from './exoHounds';
import {validBay} from './wildCargoSave';
import {stepTrial,trialOrder} from './trialCircle';
import {CLAN_SHIP,validDamageRegister,type DamageRegister} from './starDamage';
import {moveOnHull,validHullWalk,type HullWalk} from './hullWalk';
import {sortieOrder,sortieTick,syncSortie} from './sortieVisor';
import {deckHeightValid,wingGravity,crewCanFly,tickLife,validLife,type ShipLife} from './shipLife';
import {hasLauncher,validWatch,type Watch} from './clanWatch';
import {openExchange,settle} from './portMarket';
import {validGuests,type Guests} from './guestPath';
import {stepBoard,stepTow} from './boarding';
import {courier,towDistance} from './wreckOrbit';
import {snapshot} from './shipBasis';
import {separateCourier} from './courierContact';
import {stepStation} from './stationInterior';
import {validReserve,type ReserveLog} from './reserveRecord';
import {deployStep,holdPackage} from './reserveFlight';
import {stepExo} from './exoSurface';
import type {ResidentControl,Surroundings} from './biosphere';
import {stepBiosphere} from './biosphere';
import { flyMapped, localGate, meridianTurn, mappedBody, roaming } from './remoteFlight';
import {beginDocking, capture, dockStart, DOCK_SECONDS, DOCK_FAST, dockingInstruction, isDockingState, stepDocking} from './docking';
import {newSpace, bayCommand, validSpace, separate, spaceCommand, berthOffset, groundGate, sameOrbit, spaceRate as helmRate, helm, speed, type SpaceLog} from './space';
import {drive,navigate,selectStar} from './navigation';
import { VERDANT, type Site } from './geo';
import { atSurveyPoint, crossingPath, joinCrossing } from './viaductMission';
import { winchRoute, WINCH_SOCKET, winchBlock, winchCeiling, validWinch } from './winchClearance';
import { createWildlife, isHerdMemory, rememberHerd, type HerdMemory, inspectWildlife, isWildlife, stepWildlife, wildlifeCue, type Wildlife } from './wildlife';
import { checked, skiffOnly, stops, stopCount, resolveSite, validReport } from './places';
import { LAUNCH_SECONDS, bayPose, bayInstruction } from './launch';
import { hangarBlocked, hangarFloor } from './Hangar';
import { atArenaDoor, atClanTable, atReserveDoor, atWarDoor, clanPlace } from './clanDeck';
import { isFlagshipHullId, type FlagshipHullId } from '../systems/flagshipHulls';
import { expeditionHull, selectedHullId } from './hull';
import {validSolarCuts,type SolarCut} from './solarExcavation';
import { createTerrain, type TerrainModel } from './terrainModel';
import { atmosphere, orbitArc, BURN_TIME, INTERFACE, START_JD, timeRate, vehicle, verticalStep, type Insertion } from './physics';
import { weather } from './weather';
import {validPersonalRecords,type PersonalRecords} from './personalRecords';
import { readableClue, trail } from './tracking';
import { walkingRoute, walkPilot, walkGuide } from './rivieraWalk';
import { hasOSM } from './osm';
import { BODY } from './solar';
import { bodyId, profile, worldAir, sitePosition, worldSite } from './worlds';
import { allowedInsertion, releaseHeight, spaceArc, spaceRate, spaceStep } from './spaceflight';
import { along, course } from './cruise';
export {atmosphere} from './physics';

export const phaseNames={
  space:'Vol spatial',transfer:'Transit interplanétaire',hangar:'Hangar',cockpit:'Cockpit',launch:'Sortie du hangar',orbit:'Orbite',descent:'Entrée atmosphérique',flight:'Vol libre',
  landing:'Atterrissage',landed:'Appareil au sol',disembark:'Débarquement',board:'Embarquement',
  release:'Séparation',fall:'Descente autonome',opening:'Ouverture de la capsule',
  foot:'Reconnaissance',recall:'Approche du vaisseau',winch:'Hélitreuillage',ascent:'Ascension',docking:'Amarrage',
};
export type Phase=keyof typeof phaseNames;
export type Action='dock'|'interact'|'back'|'jump'|'view'|'mask'|'thermal'|'cloak'|'guide'|'fast'|'turn'|'recall'|'tracker'|'field';
/** The legs of a mount: its own pace in m/s, its own heading, and the steepest rise that it climbs. */
export type Reins={pace:number;heading:number;slope:number};
export interface Controls { /** The leap session owns airborne feet. */ airborne?:boolean; brake?:boolean; ride?:Reins; /** Share of the speed that damaged drives still give. */ thrust?:number; /** Share of the pace that hurt legs still give. */ stride?:number; /** A duel keeps its free, drifting flight. */ duel?:boolean; roll?:number; forward:number; right:number; lift:number; sprint:boolean; yaw:number; pitch:number }
export const neutral=():Controls=>({forward:0,right:0,lift:0,sprint:false,yaw:0,pitch:0});
type Point={x:number;y:number;z:number};
export const SPEE_STATE_VERSION=2;
const manifest={carrier:'clan-ship-01',hunter:'scout-01',cargo:'survey-kit-01'} as const;
const point=(z=0):Point=>({x:0,y:0,z});
export const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const smooth=(t:number)=>t*t*(3-2*t);
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const SOCKET=WINCH_SOCKET;
export const ORBIT_HEIGHT=408000;
export interface SpeeState {
  records?:PersonalRecords;
  earthDuty?:EarthDuty;
  survivor?:Survivor;
  watch?:Watch;
  shipLife?:ShipLife;
  guests?:Guests;
  bay?:Bay;
  stable?:MountRegister;
  racing?:Racing;
  civic?:CivicRecord;
  provinces?:Travels;
  surveys?:SurveyBook;
  kennel?:HoundRegister;
  pursuit?:ReserveLog;
  shipDamage?:DamageRegister;
  hullWalk?:HullWalk;
  underway?:'first'|'third';
  solarCuts?:SolarCut[];
  sortie?:import('./planetFlight').PlanetFlight;
  space?:SpaceLog;
  version:typeof SPEE_STATE_VERSION; manifest:typeof manifest & {hull:FlagshipHullId}; phase:Phase; time:number; siteId:string;
  player:Point; ship:Point; yaw:number; pitch:number; third:boolean; vertical:number;
  charge:number; cloak:boolean; thermal:boolean; mask:boolean;
  auto:boolean; fast:boolean; elapsed:number; scan:number; observed:boolean; visited:boolean;
  reports:string[];
  tracker:boolean; traces:number;
  waypoint:number; verified:number; walkFrom:number; pathIndex:number; wildlife:Wildlife|null; herd:HerdMemory|null;
  location:string; samples:number; supply:number; departedAt:number; diversion:number;
  insertion:Insertion; physical:number; epoch:number; realtime:boolean; orbitHeight:number;
  zone:Point; origin:Point; abort:boolean; heat:number; thrust:number; vx:number; vz:number;
  ceiling:number; progress:number; surveyedAt:number;
}
// Un retour avec rapport à déposer fait encore partie de l'expédition.
// Ne jamais échanger l'appareil au poste de pilotage ou hors du hangar.
export function prepareHangarHull(s:SpeeState,selectedShipId?:string) {
  if(s.phase!=='hangar'||s.visited||s.underway||!s.manifest)return;
  const hull=selectedHullId(selectedShipId);
  if(s.manifest.hull===hull)return;
  s.manifest={...s.manifest,hull};
  // Switching to a narrower shuttle returns the shipment to its reserved stalls.
  if(s.bay){
    const loads=cargoManifest(s.bay);
    if(loads.some(m=>fitError(s,s.bay!,m)))for(const m of loads)m.bed='pen';
  }
  // Le pilote peut avoir été sauvegardé à côté de l'ancienne aile.
  if(hangarBlocked(s.player.x,s.player.z,expeditionHull(s),s.shipLife))s.player=point(17);
}
export function createSpeeState(selectedShipId?:string):SpeeState {
  return {version:SPEE_STATE_VERSION,manifest:{...manifest,hull:selectedHullId(selectedShipId)},phase:'hangar',time:0,siteId:VERDANT.id,
    player:point(17),ship:point(),yaw:0,pitch:-.08,third:true,vertical:0,
    charge:100,cloak:false,thermal:false,mask:true,auto:false,fast:false,elapsed:0,
    scan:0,observed:false,visited:false,reports:[],herd:null,...missionDefaults()};
}
export const EVA_CAPACITY=1200;
export function expeditionDefaults() {return {waypoint:0,verified:0,walkFrom:-1,pathIndex:0,wildlife:null as Wildlife|null};}
export function trackingDefaults() {return {tracker:false,traces:0,...expeditionDefaults()};}
export function explorationDefaults() {
  return {...trackingDefaults(),location:'earth',samples:0,supply:EVA_CAPACITY,departedAt:0,diversion:-1};
}
export function missionDefaults() {
  return {...explorationDefaults(),insertion:'ship' as Insertion,physical:0,epoch:START_JD,realtime:false,orbitHeight:ORBIT_HEIGHT,
    zone:point(),origin:point(),abort:false,heat:0,thrust:0,vx:0,vz:0,ceiling:0,progress:0,surveyedAt:0};
}
export function siteFor(s:SpeeState):Site { return resolveSite(s.siteId)!; }
export function destination(s:SpeeState) {return bodyId(siteFor(s));}
export function chooseSite(s:SpeeState,site:Site) {
  const id=bodyId(site);
  if(s.visited||!['hangar','cockpit','orbit'].includes(s.phase)||s.location!=='earth'&&s.location!==id) return false;
  if(s.siteId!==site.id) s.waypoint=0;
  if(s.space) s.space.free=false;
  s.siteId=site.id;
  if(skiffOnly(site.id)) s.insertion='ship';
  s.orbitHeight=profile(id).orbit;
  if(id!=='earth'&&allowedInsertion(id,s.insertion)) s.insertion='ship';
  return true;
}
export function approachHeight(id:string) {
  const spec=profile(id);
  return Math.min(20_000,spec.orbit*.8,spec.interfaceHeight);
}
export function transferCourse(s:SpeeState) {
  const to=s.location==='earth'?destination(s):'earth';
  return course(s.location,to,s.epoch+s.departedAt/86400,s.diversion);
}
export function cruising(s:SpeeState) {
  return s.phase==='transfer'?along(transferCourse(s),s.progress):null;
}
export function localTerrain(s:SpeeState) {
  return !['space','hangar','cockpit','launch','orbit','docking','transfer'].includes(s.phase)
    && (!['descent','ascent'].includes(s.phase)||s.ship.y<approachHeight(destination(s)));
}
export function isOutside(s:SpeeState) {
  return ['fall','opening','disembark','foot','board','recall','winch'].includes(s.phase);
}
export function missionJD(s:SpeeState) {return s.epoch+s.physical/86400;}
export function rate(s:SpeeState,m?:TerrainModel) {
  if(s.phase==='space'&&s.space)return helmRate(s.space);
  if(s.phase==='docking'&&s.fast)return DOCK_FAST;
  if(s.phase==='transfer') {
    if(s.realtime&&!s.fast) return 1;
    return Math.max(1,Math.ceil(transferCourse(s).duration/(s.fast?3:14)));
  }
  if(s.siteId==='viaduc'&&s.auto&&s.fast&&s.phase==='foot') return 8;
  if(s.siteId==='riviera'&&s.auto&&s.fast){
    if(s.phase==='flight') return 8;
    if(s.phase==='foot'&&s.walkFrom>=0) return 24;
  }
  if(!['descent','ascent','fall'].includes(s.phase)) return 1;
  const height=s.phase==='fall'?s.player.y-s.zone.y:s.ship.y-(m?.height(s.ship.x,s.ship.z)??0);
  const id=destination(s);
  return id==='earth'?timeRate(height,s.realtime,s.fast):spaceRate(id,height,s.realtime,s.fast);
}
const finite=(n:number,min:number,max:number)=>Number.isFinite(n)&&n>=min&&n<=max;
// Reuse the last immutable collision model while verifying autosaves.
let verification:{site:string;terrain:TerrainModel}|undefined;
export function isSpeeState(value:unknown):value is SpeeState {
  if (!value||typeof value!=='object') return false;
  const s=value as SpeeState;
  if(s.solarCuts!==undefined&&!validSolarCuts(s.solarCuts))return false;
  const mapped=s.phase==='flight'&&roaming(s);
  const pitchLimit=mapped||s.phase==='landing'&&roaming(s)?1.57:1.45;
  if (s.version!==SPEE_STATE_VERSION || typeof s.phase!=='string'|| !Object.hasOwn(phaseNames,s.phase) || !siteFor(s) ||
    !s.manifest || !isFlagshipHullId(s.manifest.hull) ||
    !Object.entries(manifest).every(([key,id])=>s.manifest[key as keyof typeof manifest]===id) ||
    ![s.auto,s.fast,s.cloak,s.thermal,s.mask,s.third,s.observed,s.visited,s.abort,s.realtime].every(v=>typeof v==='boolean') ||
    !['ship','pod','drop'].includes(s.insertion) || !finite(s.epoch,2378497,2469808) ||
    !finite(s.physical,0,1e11)||s.orbitHeight!==profile(destination(s)).orbit||!finite(s.heat,0,100)||
    !finite(s.progress,0,1)||!finite(s.thrust,-100,100)||!finite(s.ceiling,-1000,10000)||
    (mapped?(!Number.isFinite(s.vx)||!Number.isFinite(s.vz)||Math.hypot(s.vx,s.vz,s.vertical)>11500.01):!finite(s.vx,-50,50)||!finite(s.vz,-50,50))||!finite(s.surveyedAt,0,1e11)||
    !finite(s.time,0,1e10)||!finite(s.elapsed,0,s.time+.01)||!finite(s.charge,0,100)||
    !finite(s.yaw,-Math.PI,Math.PI)||!finite(s.pitch,-pitchLimit,pitchLimit)||
    !finite(s.vertical,-3000,3000)||!finite(s.scan,0,1)||(s.thermal&&!s.mask)||(s.observed&&!s.visited)||
    (s.cloak||s.thermal)&&(!s.charge||s.phase!=='foot')||
    !Array.isArray(s.reports)||s.reports.length>512||new Set(s.reports).size!==s.reports.length||
    !s.reports.every(validReport)||s.watch!==undefined&&!validWatch(s.watch,s.time)) return false;
  if(![s.player,s.ship,s.zone,s.origin].every(p=>p&&finite(p.x,-10000,10000)&&finite(p.z,-10000,10000)
    &&finite(p.y,-1000,20000000))) return false;
  if(s.stable!==undefined&&!validMounts(s.stable)||s.kennel!==undefined&&!validHounds(s.kennel))return false;
  if(s.records!==undefined&&!validPersonalRecords(s.records))return false;
  if(s.provinces!==undefined&&!validTravels(s,s.provinces))return false;
  if(s.surveys!==undefined&&!validSurveys(s,s.surveys))return false;
  if(s.pursuit!==undefined&&!validReserve(s,s.pursuit))return false;
  if(s.civic!==undefined&&!validCivic(s,s.civic))return false;
  if(s.earthDuty!==undefined&&!validDuty(s.earthDuty))return false;
  if(s.survivor!==undefined&&!validSurvivor(s.survivor))return false;
  if((s.sortie?.release==='spear'||s.sortie?.drop?.kind==='spear'||s.sortie?.spear)&&!hasLauncher(s))return false;
  if(s.racing!==undefined&&!validRacing(s,s.racing))return false;
  if(s.bay!==undefined&&(!validBay(s.bay,s)||s.bay.residents.some(m=>s.stable?.mounts.some(n=>n.id===m.id))))return false;
  if(s.guests!==undefined&&!validGuests(s.guests))return false;
  if(s.shipDamage!==undefined&&!validDamageRegister(s.shipDamage,id=>id===CLAN_SHIP||isFlagshipHullId(id)))return false;
  if(s.shipLife!==undefined&&!validLife(s))return false;
  if(s.hullWalk!==undefined&&!validHullWalk(s))return false;
  if(s.underway!==undefined&&(s.underway!=='first'&&s.underway!=='third'||s.phase!=='hangar'||!crewCanFly(s.space)))return false;
  const id=destination(s);
  if(s.space!==undefined){
    const log=s.space;
    if(!validSpace(log)||s.phase!=='space'&&!s.underway&&(log.voyage||log.survey))return false;
    if(log.berth&&(typeof log.berth==='object'?s.phase!=='docking':s.phase!=='space'))return false;
    if(remoteFlight(s)){
      const h=log.skiff!;
      if(id!==log.body||s.siteId!==worldSite(id,h.lat,h.lon)?.id||s.insertion!=='ship'||s.sortie!==undefined||
        log.order!=='manual'||log.target||log.boost||log.pulse||Math.abs(h.altitude-groundGate(id))>.001)return false;
    }else if(log.skiff&&!['space','docking'].includes(s.phase)
      ||log.free&&(s.visited||id!=='earth'||s.location!=='earth'||s.insertion!=='ship'||
         !['space','launch','hangar','cockpit','docking'].includes(s.phase)))return false;
  }
  if((s.space?.boarding||s.space?.interior||s.space?.exo)&&s.phase!=='space')return false;
  if(s.phase==='space'&&!s.space?.free||s.phase==='docking'&&(!isDockingState(s)||s.space?.free&&!s.space.skiff))return false;
  if(!Number.isInteger(s.waypoint)||!finite(s.waypoint,0,2)||!Number.isInteger(s.verified)||!finite(s.verified,0,7)) return false;
  if(!Number.isInteger(s.walkFrom)||!finite(s.walkFrom,-1,2)||!Number.isInteger(s.pathIndex)||s.pathIndex<0) return false;
  const crossing=s.siteId==='viaduc';
  if(s.herd!==null&&!isHerdMemory(s.herd)) return false;
  if(s.walkFrom!==-1){
    const path=walkingRoute(s.walkFrom,s.waypoint);
    if(s.siteId!=='riviera'||s.phase!=='foot'||!checked(s.verified,s.walkFrom)||checked(s.verified,s.waypoint)||
      !path.length||s.pathIndex>=path.length) return false;
  } else if(s.pathIndex&&(!crossing||s.phase!=='foot')) return false;
  if(s.siteId==='riviera') {
    if(s.insertion!=='ship'||s.observed!==(s.verified===7)||s.scan!==stopCount(s.verified)/3||s.verified&&!s.visited) return false;
  } else if(crossing) {
    if(s.insertion!=='ship'||s.waypoint||![0,1,3].includes(s.verified)||s.verified&&!s.visited||
      s.observed!==(s.verified===3)||s.scan!==(s.observed?1:s.verified/2)) return false;
  } else if(s.verified||s.waypoint) return false;
  if(s.wildlife!==null && (s.siteId!==VERDANT.id||!s.visited||s.traces!==0||!isWildlife(s.wildlife)||
    (s.wildlife.observed!==null)!==s.observed)) return false;
  if(typeof s.tracker!=='boolean'||!Number.isInteger(s.traces)||!finite(s.traces,0,3)||
    (s.tracker||s.traces>0)&&(!s.visited||id!=='earth'||hasOSM(siteFor(s)))||
    s.tracker&&(s.phase!=='foot'||s.observed||s.traces>=3||!s.mask||!s.charge||s.thermal)) return false;
  if(s.location!=='earth'&&s.location!==id||s.location!==id&&!['transfer','hangar','cockpit','launch','orbit','docking'].includes(s.phase)||
    s.location!=='earth'&&['hangar','cockpit','launch','docking'].includes(s.phase)||
    !finite(s.supply,0,EVA_CAPACITY)||!Number.isInteger(s.samples)||!finite(s.samples,0,3)||
    !finite(s.departedAt,0,s.physical)||!finite(s.diversion,-1,s.physical-s.departedAt+.001)||
    s.diversion<0&&s.diversion!==-1||s.phase==='transfer'&&id==='earth'||
    s.phase!=='transfer'&&(s.diversion!==-1||s.departedAt!==0)||
    (id==='earth'?s.samples!==0||s.supply!==EVA_CAPACITY:!!allowedInsertion(id,s.insertion)||s.scan!==s.samples/3||
      (s.samples===3)!==s.observed||s.samples>0&&!s.visited||isOutside(s)&&!s.mask)) return false;
  if(s.phase==='transfer'){
    const path=transferCourse(s);
    if(Math.abs(s.physical-s.departedAt-Math.max(0,s.diversion)-s.progress*path.duration)>.01||
      s.abort!==(s.diversion>=0)) return false;
  }
  if(s.phase==='launch'){
    const pose=bayPose(s.progress);
    if(s.visited||s.ship.x!==0||Math.abs(s.ship.z-pose.z)>.0001||Math.abs(s.ship.y-pose.y)>.0001||
      s.elapsed+.0001<s.progress*LAUNCH_SECONDS||s.player.z<.64||Math.hypot(s.player.x,s.player.z-.7)>1.1)return false;
  }
  if(s.phase==='hangar'&&(hangarBlocked(s.player.x,s.player.z,expeditionHull(s),s.shipLife,!!s.underway)||!deckHeightValid(s,hangarFloor(s.player.x,s.player.z)))) return false;
  if (['release','fall'].includes(s.phase)&&s.insertion==='ship'||s.phase==='opening'&&s.insertion!=='pod'||
    ['flight','landing','landed'].includes(s.phase)&&s.insertion!=='ship'||
    ['foot','disembark','board','landed','recall','winch','opening'].includes(s.phase)&&!s.visited) return false;
  if(localTerrain(s)){
    if(verification?.site!==s.siteId) verification={site:s.siteId,terrain:createTerrain(siteFor(s))};
    const m=verification.terrain;
    m.setCuts(s.solarCuts);
    if(s.wildlife?!isWildlife(s.wildlife,m):(s.traces||s.tracker)&&trail(m).length!==3) return false;
    if(remoteFlight(s)&&s.ship.y>localGate(s,m.site)+.001)return false;
    if (Math.max(Math.abs(s.ship.x),Math.abs(s.ship.z))>m.limit || s.ship.y<m.height(s.ship.x,s.ship.z)-.001) return false;
    if(s.insertion==='ship'&&['foot','landed','landing','disembark','board'].includes(s.phase)) {
      if(m.landing(s.ship.x,s.ship.z)) return false;
      if(s.phase!=='landing'&&Math.abs(s.ship.y-m.height(s.ship.x,s.ship.z))>.001) return false;
    }
    if(['release','fall','opening','recall','winch'].includes(s.phase)||s.insertion!=='ship'&&s.visited) {
      if(!validWinch(s,m)) return false;
    }
    if(s.phase==='foot'){
      const {x,y,z}=s.player, floor=m.floor(x,z,y);
      if(y<floor-.01||y>floor+20||Math.abs(s.vertical)>150||m.blocked(x,z,y)) return false;
      if(m.excavation&&y+1.75>m.ceiling(x,z,y)+.001)return false;
      if(crossing&&(!m.bridge||s.pathIndex>=crossingPath(s,m.bridge).length||
        y+1.75>m.ceiling(x,z,y)+.001||!s.vertical&&Math.abs(y-floor)>.01)) return false;
    }
    if(s.phase==='fall'&&(s.player.y<s.zone.y||s.player.y>s.ship.y)) return false;
  }
  return true;
}

function ramp(s:SpeeState) {
  if(s.insertion==='pod') return {...s.zone,z:s.zone.z+3};
  if(s.insertion==='drop') return {...s.zone};
  return {...s.ship,z:s.ship.z+8};
}
function nearRamp(s:SpeeState) {
  const door=ramp(s);
  return distance(s.player,door)<(s.insertion==='pod'?1.5:2.8)&&Math.abs(door.y-s.player.y)<1.8&&!s.vertical;
}
export function returning(s:SpeeState) {
  return s.observed||!s.supply||checked(s.verified,s.waypoint);
}
export function selectStop(s:SpeeState,i:number) {
  if(s.siteId!=='riviera'||s.phase!=='flight'||!Number.isInteger(i)||i<0||i>=stops.length) return false;
  s.waypoint=i;s.auto=false;s.fast=false;
  return true;
}
function nextStop(s:SpeeState) {
  for(let offset=1;offset<=3;offset++){
    const i=(s.waypoint+offset)%3;
    if(!checked(s.verified,i)) return i;
  }
  return s.waypoint;
}
const currentPad=(s:SpeeState,m:TerrainModel)=>m.districts[s.waypoint]?.pad??m.pad;

export function target(s:SpeeState, ground?:TerrainModel) {
  if (s.phase==='hangar') return point(s.visited?17:.7);
  if(s.phase==='foot'&&ground?.bridge){
    const path=crossingPath(s,ground.bridge);
    return path[s.pathIndex]??path.at(-1);
  }
  if(s.phase==='foot'&&s.walkFrom!==-1){
    const path=walkingRoute(s.walkFrom,s.waypoint);
    const next=path[s.pathIndex];
    if(next) return {...next,y:ground?.height(next.x,next.z)??0};
  }
  if(s.phase==='foot'&&s.wildlife&&!s.observed) return;
  if(s.phase==='foot'&&ground?.districts.length) return returning(s)?ramp(s):ground.districts[s.waypoint].beacon??undefined;
  if(s.phase==='foot'&&ground&&s.tracker) return trail(ground)[s.traces];
  if (s.phase==='foot'&&ground) return s.observed||!s.supply?ramp(s):ground.samples[s.samples]??ground.animal(s.time);
  if (s.phase==='flight'&&ground?.pad) return {...currentPad(s,ground)!,y:0};
  if (s.phase==='fall') return s.zone;
}
export function scanReady(s:SpeeState,m:TerrainModel) {
  if(s.tracker||s.walkFrom!==-1) return false;
  if(m.bridge) return atSurveyPoint(s,m);
  if(s.wildlife) return s.phase==='foot'&&!s.observed&&!nearRamp(s)&&wildlifeCue(s,m).action==='observe';
  const beacon=m.districts[s.waypoint]?.beacon;
  if(checked(s.verified,s.waypoint)) return false;
  const a=beacon??m.samples[s.samples]??m.animal(s.time),p=s.player;
  return s.phase==='foot'&&!s.observed&&!nearRamp(s)&&!!s.supply&&!s.vertical&&distance(p,a)<=(m.samples.length?7:23)
    &&Math.abs(wrap(Math.atan2(a.x-p.x,p.z-a.z)-s.yaw))<.55&&Math.abs(s.pitch)<.7
    &&(beacon?m.visiblePoint({...p,y:p.y+1.7},{...beacon,y:beacon.y+.94}):m.visible({...p,y:p.y+1.7},s.time,s.samples));
}
export function rescueBlock(s:SpeeState,m?:TerrainModel) {
  if(!m||s.phase!=='foot'||s.vertical) return 'Reviens sur un sol stable';
  if(s.insertion==='pod') return nearRamp(s)?winchBlock(m,s.zone,'pod'):'Rejoins la capsule pour la récupérer';
  if(s.insertion==='ship'&&distance(s.player,s.ship)<11) return 'Utilise la rampe ou éloigne-toi';
  return winchBlock(m,s.player,s.insertion);
}
export function message(s:SpeeState,m?:TerrainModel) {
  switch(s.phase) {
    case 'hangar': if(s.underway)return atClanTable(s.player)?'Reprendre le pilotage':clanPlace(s.player)??'Passerelle';
      if(clanPlace(s.player))return atClanTable(s.player)?(s.visited?'Déposez d’abord le rapport au hangar':'Choisir une destination'):atWarDoor(s.player)?'Conseil de guerre':atReserveDoor(s.player)?'Conseil de la réserve':atArenaDoor(s.player)?(s.visited?'Déposez d’abord le rapport au hangar':'Descendre à la Fosse'):clanPlace(s.player)!;
      return s.visited ? (distance(s.player,point(17))<2.1?'Déposer le rapport':'Rejoins la borne au fond du hangar')
      : distance(s.player,point(.7))<1.1?'Prendre les commandes':s.player.z<6&&Math.abs(s.player.x)<.84?'Avance jusqu’au siège':'Rejoins le vaisseau par la rampe';
    case 'space':return !s.space?.skiff?'Rejoindre le hangar':s.space.body?'Descendre vers '+BODY[s.space.body].name:'Descendre vers la Terre';
    case 'cockpit':return s.space?.free?'Décoller sans destination':'Décoller vers '+siteFor(s).name;
    case 'launch':return bayInstruction(s.progress,s.abort,expeditionHull(s));
    case 'transfer':return s.abort?'Déroutement vers '+BODY[s.location].name:'Transfert vers '+BODY[transferCourse(s).destination].name;
    case 'orbit':
      if(s.visited) return s.location==='earth'?'Retourner au Clan Ship':'Retour vers la Terre';
      if(s.location!==destination(s)) return 'Rejoindre '+BODY[destination(s)].name;
      return profile(s.location).vacuum?'Amorcer la descente':'Entrer dans l’atmosphère';
    case 'descent':return s.progress<1&&s.ship.y>=profile(destination(s)).interfaceHeight?'Freinage orbital':'Approche guidée';
    case 'ascent':return s.abort?'Abandon · fin du freinage orbital':s.progress?'Circularisation':'Remontée vers l’orbite';
    case 'docking':return dockingInstruction(s.progress,s.abort,capture(s),expeditionHull(s));
    case 'flight':return m?.landing(s.ship.x,s.ship.z)??'Poser le vaisseau';
    case 'landing':return 'Train déployé';
    case 'landed':return s.siteId==='riviera'&&!s.observed&&checked(s.verified,s.waypoint)?'Décoller vers '+stops[nextStop(s)]:s.observed?'Décoller':'Sortir par la rampe';
    case 'release':return m&&winchBlock(m,s.zone,s.insertion,'release')||(s.insertion==='pod'?'Larguer la capsule':'Sauter avec le harnais');
    case 'fall':return s.thrust>11?'Freinage par rétropropulsion':s.insertion==='pod'?'Capsule en descente':'Chute libre';
    case 'opening':return 'Déverrouillage de la capsule';
    case 'disembark':return 'Sortie en cours';
    case 'board':return 'Retour à bord';
    case 'recall':return s.abort?'Annulation du rappel':'Vaisseau en approche';
    case 'winch':return s.insertion==='pod'?'Récupération de la capsule':'Remontée au treuil';
    case 'foot':
      if(m?.bridge){
        if(atSurveyPoint(s,m)) return s.verified?'Relever la balise inférieure':'Relever la balise du tablier';
        if(nearRamp(s)) return 'Remonter à bord';
        if(s.observed) return rescueBlock(s,m)?'Rejoins la zone de treuillage':'Zone dégagée · H pour le treuil';
        return s.verified?'Passe sous le viaduc':'Monte sur le tablier';
      }
      if(s.walkFrom!==-1) return (s.auto?'Marche vers ':'Itinéraire vers ')+stops[s.waypoint];
      if(s.wildlife&&m&&!s.observed&&(!nearRamp(s)||s.tracker)) return wildlifeCue(s,m).label;
      if(s.tracker&&m) return readableClue(s,m)?'Analyser l’indice '+(s.traces+1):'Suis la piste · '+(s.traces+1)+' / 3';
      if(m&&scanReady(s,m)) return m.samples.length?'Prélever l’échantillon '+(s.samples+1):m.osm?'Relever la balise':'Observer la faune';
      if(nearRamp(s)) return s.insertion==='ship'?'Remonter à bord':s.insertion==='pod'?'Réintégrer la capsule':rescueBlock(s,m)??'Appeler le vaisseau';
      if(returning(s)) return s.insertion==='pod'?'Rejoins la capsule':s.insertion==='ship'?'Rejoins la rampe':'Rejoins la balise d’extraction';
      if(m?.samples.length) return 'Vise le dépôt '+(s.samples+1)+' à moins de 7 m';
      return m?.osm?'Approche et vise la balise':'Approche et regarde la faune';
  }
}
function enter(s:SpeeState,phase:Phase) {
  s.phase=phase;s.elapsed=0;s.fast=false;s.auto=false;s.vertical=0;s.progress=0;s.thrust=0;
  s.vx=s.vz=0;
  if(phase==='foot')syncSortie(s);
  if(phase==='docking'){s.third=true;beginDocking(s);}
  if (phase!=='foot') {s.walkFrom=-1;s.pathIndex=0;s.cloak=false;s.thermal=false;s.tracker=false;}
}
export function canInteract(s:SpeeState,m?:TerrainModel) {
  switch(s.phase) {
    case 'hangar':if(s.underway)return atClanTable(s.player);
      if(clanPlace(s.player))return atWarDoor(s.player)||atReserveDoor(s.player)||!s.visited&&(atClanTable(s.player)||atArenaDoor(s.player));
      return s.visited?distance(s.player,point(17))<2.1:distance(s.player,point(.7))<1.1;
    case 'release':return !!m&&!winchBlock(m,s.zone,s.insertion,'release');
    case 'flight':return !!m&&!m.landing(s.ship.x,s.ship.z);
    case 'foot':
      if(s.walkFrom!==-1) return false;
      if(s.wildlife&&m&&!s.observed&&(!nearRamp(s)||s.tracker)) return !!wildlifeCue(s,m).action;
      if(s.tracker) return !!m&&readableClue(s,m);
      return nearRamp(s)&&(s.insertion==='ship'||!rescueBlock(s,m))||!!m&&scanReady(s,m);
    default:return ['space','cockpit','orbit','landed','release'].includes(s.phase);
  }
}
function callShip(s:SpeeState,m:TerrainModel) {
  if(s.insertion!=='pod') s.zone={...s.player};
  s.origin={...s.ship};
  s.ceiling=winchCeiling(m,s.origin,s.zone);
  s.abort=false;
  enter(s,'recall');
}
function board(s:SpeeState) {
  s.origin={...s.player};
  s.yaw=0;s.pitch=-.1;
  enter(s,'board');
}
function descend(s:SpeeState,m?:TerrainModel) {
  if(s.location!=='earth')s.mask=true;
  const pad=m?.pad;
  s.zone=pad?{...pad,y:m.height(pad.x,pad.z)}:point();
  s.origin=point();s.heat=0;s.abort=false;
  s.ship={x:s.zone.x,y:s.orbitHeight,z:s.zone.z-(s.insertion==='ship'?0:SOCKET)};
  s.third=true;s.yaw=0;s.pitch=-.3;
  enter(s,'descent');
}

/** The same vessel keeps moving while the player is away from the helm.
 * Launch and the hangar gate stay interlocked until the helm is occupied. */
export function leaveHelm(s:SpeeState){
  if(s.phase!=='space'||s.underway||!crewCanFly(s.space))return false;
  s.underway=s.third?'third':'first';
  s.player={x:-29.4,y:0,z:43};s.ship=point();s.third=true;
  s.yaw=Math.PI/2;s.pitch=-.1;
  enter(s,'hangar');
  return true;
}
export function takeHelm(s:SpeeState){
  if(s.hullWalk||!s.underway||s.phase!=='hangar'||!atClanTable(s.player)||!crewCanFly(s.space))return false;
  s.third=s.underway==='third';delete s.underway;
  enter(s,'space');return true;
}
export function pilotSpace(s:SpeeState,mode:'carrier'|'free',at:{lat:number;lon:number},marked=false){
  if(s.underway||s.shipLife&&s.shipLife.pressure!==1||s.shipLife?.cycle)return false;
  if(s.visited||s.location!=='earth'||destination(s)!=='earth'||!['hangar','cockpit','orbit'].includes(s.phase)||
    (mode==='carrier'&&s.phase==='orbit'))return false;
  const log=s.space??newSpace(at);
  const mark=mode==='free'&&marked?{lat:at.lat,lon:at.lon}:undefined;
  if(!validSpace(mark?{...log,mark}:log))return false;
  // From orbit, separate() runs in this very call. Hand over the fix
  // before separation, exactly as for a departure through the hangar.
  if(mark)log.mark=mark;
  else if(mode==='free')delete log.mark;
  s.space=log;
  log.free=true;log.order='manual';log.boost=false;log.target=null;log.warning='';
  s.insertion='ship';s.third=true;s.abort=false;
  if(mode==='carrier')enter(s,'space');
  else if(s.phase==='orbit')leaveCarrier(s);
  return true;
}
function leaveCarrier(s:SpeeState,m?:TerrainModel) {
  if(s.space?.free){
    separate(s.space);
    s.ship={...point(),y:ORBIT_HEIGHT};
    enter(s,'space');return;
  }
  if(s.location!==destination(s)){
    s.ship={x:0,y:profile(s.location).orbit,z:0};
    transfer(s);
    s.auto=true;
  }else descend(s,m);
}

function remoteFlight(s:SpeeState){
  const log=s.space;
  return !!(log?.free&&log.body&&log.skiff&&s.location===log.body&&
    ['flight','landing','landed','disembark','foot','board','recall','winch'].includes(s.phase));
}
function report(s:SpeeState,outcome:string,site=s.siteId){
  const receipt=site+'/'+outcome;
  if(s.reports.includes(receipt))return;
  if(s.reports.length>=512)s.reports.shift();
  s.reports.push(receipt);
}
// Change the active local map without moving the carrier, resetting the clock
// or losing the heliocentric navigation log and the collected reports.
function localMap(s:SpeeState,site:Site){
  Object.assign(s,explorationDefaults());
  s.siteId=site.id;s.location=bodyId(site);s.orbitHeight=profile(s.location).orbit;
  s.ship=point();s.player=point();s.zone=point();s.origin=point();
  s.insertion='ship';s.mask=true;s.visited=s.observed=s.abort=false;
  s.scan=s.surveyedAt=s.heat=s.ceiling=0;
  delete s.sortie;
}
function enterRemote(s:SpeeState){
  const log=s.space!,h=log.skiff!,id=log.body!,site=worldSite(id,h.lat,h.lon)!;
  localMap(s,site);
  log.order='manual';log.target=null;log.boost=false;log.pulse=false;log.warning='';
  h.altitude=groundGate(id);
  // Keep the sub-metre offset omitted from the rounded map key.
  s.ship=berthOffset(h,{...h,lat:site.lat,lon:site.lon,altitude:site.altitude,heading:0},id);
  const turn=meridianTurn(site,h),k=Math.cos(turn),u=Math.sin(turn);
  s.yaw=wrap(h.heading-turn);s.pitch=mappedBody(id)?h.pitch:clamp(h.pitch,-1.4,1.4);
  enter(s,'flight');
  s.vertical=clamp(h.up,-60,0);
  // The small static landing maps retain their original approach speed.
  const scale=mappedBody(id)?1:Math.max(1,Math.hypot(h.east,h.north)/38);
  s.vx=(k*h.east-u*h.north)/scale;s.vz=-(k*h.north+u*h.east)/scale;
}
function leaveRemote(s:SpeeState){
  const log=s.space!,site=siteFor(s),fix=sitePosition(site,s.ship);
  const turn=meridianTurn(site,fix),k=Math.cos(turn),u=Math.sin(turn);
  Object.assign(log.skiff!,fix,{altitude:roaming(s)?groundGate(s.location):Math.max(fix.altitude,groundGate(log.body!)),
    heading:wrap(s.yaw+turn),pitch:s.pitch,roll:roaming(s)?log.skiff!.roll??0:0,
    east:k*s.vx-u*s.vz,north:-k*s.vz-u*s.vx,up:s.vertical});
  if(s.visited)report(s,s.observed?'survey':s.samples?'partial'+s.samples:'withdraw');
  localMap(s,VERDANT);
  s.pitch=clamp(s.pitch,-1.4,1.4);
  enter(s,'space');
}

function transfer(s:SpeeState) {
  s.departedAt=s.physical;s.diversion=-1;s.abort=false;
  enter(s,'transfer');
}
function progressTransfer(s:SpeeState,dt:number,m?:TerrainModel) {
  const path=transferCourse(s);
  const start=s.departedAt+Math.max(0,s.diversion);
  s.physical=Math.min(start+path.duration,s.physical+dt);
  s.progress=clamp((s.physical-start)/path.duration,0,1);
  if(s.physical<start+path.duration) return;
  const direct=s.auto&&!s.abort&&path.destination===destination(s)&&!s.visited;
  const dock=!s.abort&&path.destination==='earth';
  s.location=path.destination;
  s.ship={...point(),y:profile(s.location).orbit};
  s.departedAt=0;s.diversion=-1;s.abort=false;
  if(direct)descend(s,m);
  else enter(s,dock?'docking':'orbit');
}
export function act(s:SpeeState,action:Action,m?:TerrainModel) {
  if(s.civic?.inside||s.provinces?.inside)return;
  const p=s.phase;
  if(m&&m.site.id!==s.siteId)return;
  if(action==='view') {if(!['launch','transfer','descent','docking'].includes(p))s.third=!s.third;return;}
  if(p==='space'&&s.space){
    const log=s.space;
    if(bayCommand(log,action))return;
    if(action==='back'||action==='turn')drive(log,action==='back'?'brake':'boost',missionJD(s));
    else if(action==='recall'&&log.skiff&&(log.voyage||!sameOrbit(log))){
      if(selectStar(log,log.carrierBody??'earth')){
        const msg='Vaisseau-mère repéré · J pour rejoindre son orbite';
        if(log.voyage)log.voyage.warning=msg;else log.warning=msg;
      }
    }else if(log.voyage){
      if(action==='interact')drive(log,'local',missionJD(s));
    }else if(action==='interact'&&!log.skiff){
      log.pulse=false;delete log.survey;
      Object.assign(log.carrier,{east:0,north:0,up:0,pitch:0});
      log.target=null;log.boost=false;log.order='manual';log.warning='';
      s.ship=point();s.player=point(17);s.yaw=0;s.pitch=-.08;
      enter(s,'hangar');
    }else if(action==='interact'&&log.body){
      log.order='manual';log.warning='C pour descendre · E près du sol pour se poser';
    }else if(action==='fast'||action==='guide'||action==='recall'||action==='interact'){
      delete log.survey;spaceCommand(log,action);
    }
    return;
  }
  if(action==='dock'&&p==='docking'&&s.space?.berth){s.abort=true;s.fast=false;return;}
  if(action==='turn'&&['foot','hangar'].includes(p)){s.yaw=wrap(s.yaw+Math.PI);s.pitch=-.08;return;}
  if(action==='fast'&&['descent','ascent','docking','fall','transfer'].includes(p)) s.fast=!s.fast;
  if(action==='guide'&&p==='flight') {s.auto=!s.auto;s.fast=false;}
  if(p==='flight'&&s.siteId==='riviera'){
    if(action==='field') selectStop(s,(s.waypoint+1)%3);
    if(action==='fast'&&s.auto) s.fast=!s.fast;
  }
  if(p==='foot') {
    const eva=destination(s)!=='earth';
    if(!eva&&s.survivor){
      if(s.survivor.mask.unit?.operation)return;
      if(action==='mask'){sortieOrder(s,m);return;}
      if(action==='cloak'&&!s.mask)return;
    }
    if(s.siteId==='riviera'&&m){
      if(action==='field'&&!s.observed&&checked(s.verified,s.waypoint)){
        s.walkFrom=s.waypoint;s.waypoint=nextStop(s);s.pathIndex=0;
        s.auto=true;s.fast=false;
      } else if(s.walkFrom>=0){
        if(action==='back'){
          s.waypoint=s.walkFrom;s.walkFrom=-1;s.pathIndex=0;s.auto=s.fast=false;
        } else if(action==='fast'||action==='field'){
          if(s.auto) s.fast=!s.fast;
        } else if(action==='guide'){
          s.auto=!s.auto;s.fast=false;
          if(s.auto) s.pathIndex=walkGuide(walkingRoute(s.walkFrom,s.waypoint),s.player)?.index??s.pathIndex;
        }
      }
    }
    if(m?.bridge){
      if(action==='guide'){
        s.auto=!s.auto;s.fast=false;
        if(s.auto) s.pathIndex=joinCrossing(crossingPath(s,m.bridge),s.player);
      }
      if(s.auto&&(action==='fast'||action==='field')) s.fast=!s.fast;
    }
    if(action==='guide'&&eva) s.auto=!s.auto;
    if(action==='jump'&&!s.vertical) s.vertical=eva?Math.min(5.8,Math.sqrt(4*BODY[destination(s)].gravity)):5.8;
    if(action==='mask'&&!eva) {s.mask=!s.mask;s.thermal=s.tracker=false;}
    if(action==='thermal'&&s.mask&&s.charge>0&&s.supply) {s.thermal=!s.thermal;s.tracker=false;}
    if(action==='field'&&m&&s.siteId===VERDANT.id&&!s.wildlife&&!s.observed&&!s.traces&&s.mask&&s.charge>0){
      s.wildlife=createWildlife(m,s.herd,s);
      s.thermal=false;s.tracker=true;
    }
    if(action==='tracker'&&m&&!eva&&!m.osm&&s.mask&&s.charge>0&&!s.observed&&s.traces<3&&(s.wildlife||trail(m).length===3)){
      s.tracker=!s.tracker;
      s.thermal=false;
    }
    if(action==='cloak'&&s.charge>0&&s.supply) s.cloak=!s.cloak;
    if(action==='recall'&&m&&!rescueBlock(s,m)) {
      if(s.insertion==='pod') board(s);else callShip(s,m);
    }
  }
  if(action==='back') {
    if(remoteFlight(s)&&(p==='flight'||p==='landing'||p==='landed')){
      enter(s,'flight');return;
    }
    if(p==='launch'){s.abort=true;return;}
    if(p==='cockpit') {s.yaw=Math.PI;enter(s,'hangar');}
    if(p==='transfer'&&!s.abort) {
      s.diversion=s.physical-s.departedAt;s.progress=0;s.abort=true;
    }
    if(p==='orbit') {if(s.location!=='earth') transfer(s);else enter(s,'docking');}
    if(p==='descent'||p==='flight'||p==='landed'||p==='release'||p==='landing') {
      const velocity=s.vertical;
      const burn=p==='descent'&&s.progress>0&&s.progress<1?s.progress:0;
      enter(s,p==='landing'?'flight':'ascent');
      s.vertical=velocity;
      if(burn) {s.abort=true;s.progress=burn;}
    }
    if(p==='fall') s.abort=!s.abort;
    if(p==='recall') s.abort=true;
    if(p==='docking'){s.abort=true;s.fast=false;}
  }
  if(action!=='interact'||!canInteract(s,m)) return;
  switch(p) {
    case 'hangar':
      if(s.underway){takeHelm(s);return;}
      if(s.visited) {
        const w=s.wildlife;
        if(w) s.herd=rememberHerd(w);
        const outcome=w&&w.observed!==null?(w.evidence.some(t=>t.animal===w.observed)?'wild':'sighting')+w.observed:
          s.observed?s.traces===3?'trail':'survey':s.siteId==='viaduc'&&s.verified?'upper':s.verified?'route'+s.verified:s.samples?'partial'+s.samples:'withdraw';
        report(s,outcome);
        Object.assign(s,expeditionDefaults());
        s.observed=s.visited=false;s.scan=0;s.traces=0;s.samples=0;s.supply=EVA_CAPACITY;s.yaw=0;s.charge=100;s.surveyedAt=0;
      } else enter(s,'cockpit');
      break;
    case 'cockpit':
      if(!s.space?.free&&m&&(!m.pad||m.landing(m.pad.x,m.pad.z)))return;
      s.zone=m?.pad?{...m.pad,y:m.height(m.pad.x,m.pad.z)}:point();
      s.ship=point();s.third=true;s.abort=false;s.yaw=0;s.pitch=-.3;
      enter(s,'launch');break;
    case 'orbit':
      if(s.visited) {
        if(s.location!=='earth') transfer(s);else enter(s,'docking');
      } else if(s.location!==destination(s)) transfer(s);
      else {
        if(s.location!=='earth') {
          if(allowedInsertion(s.location,s.insertion)) return;
          s.mask=true;
        }
        descend(s,m);
      }
      break;
    case 'flight':{const v=s.vertical;enter(s,'landing');s.vertical=v;break;}
    case 'release':s.player={...s.zone,y:s.ship.y-(s.insertion==='pod'?3.45:1.75)};s.yaw=Math.PI;s.pitch=s.insertion==='pod'?-.18:-.45;enter(s,'fall');break;
    case 'landed':
      if(!m) return;
      if(s.observed) enter(s,remoteFlight(s)?'flight':'ascent');
      else if(s.siteId==='riviera'&&checked(s.verified,s.waypoint)){
        s.waypoint=nextStop(s);
        enter(s,'flight');s.auto=true;s.pitch=-.22;
      } else {
        s.yaw=Math.PI;s.pitch=-.08;enter(s,'disembark');rampTransit(s,m);
      }
      break;
    case 'foot':
      if(s.wildlife&&m&&!s.observed&&(!nearRamp(s)||s.tracker)){
        if(inspectWildlife(s,m)==='observe'){
          s.observed=true;s.surveyedAt=s.physical;s.scan=1;s.tracker=false;
        }
      } else if(s.tracker){
        // canInteract checked the range, sight line and current clue.
        s.traces++;
        s.tracker=s.traces<3;
      } else if(m&&scanReady(s,m)) {
        if(m.samples.length) s.samples++;
        if(m.bridge){
          s.verified=s.verified?3:1;
          s.pathIndex=0;s.fast=false;
        }
        if(m.districts.length) s.verified|=1<<s.waypoint;
        s.scan=m.bridge?stopCount(s.verified)/2:m.districts.length?stopCount(s.verified)/3:m.samples.length?s.samples/m.samples.length:1;
        s.observed=s.scan===1;s.surveyedAt=s.physical;s.auto=false;
      }
      else if(nearRamp(s)&&m) {
        if(s.insertion==='drop') {if(!rescueBlock(s,m)) callShip(s,m);}else board(s);
      }
      break;
  }
}
function walk(s:SpeeState,c:Controls,dt:number,m?:TerrainModel) {
  const p=s.player,hangar=s.phase==='hangar';
  const eva=!hangar&&destination(s)!=='earth';
  // The suit limits push-off, with powered return on very small moons.
  const g=eva?BODY[destination(s)].gravity:9.81;
  const span=(c.sprint&&s.supply?7.2:4.2)*dt/Math.max(1,Math.hypot(c.right,c.forward));
  const move=(x:number,z:number)=>{
    if (hangar) {
      if (hangarBlocked(x,z,expeditionHull(s),s.shipLife,!!s.underway)) return;
      if(wingGravity(s)===undefined)p.y=hangarFloor(x,z);
    } else if (m) {
      if(m.excavation&&!m.excavation.canMove(p,x,z))return;
      const floor=m.floor(x,z,p.y);
      if (floor>p.y+.36||m.blocked(x,z,Math.max(floor,p.y))||
        s.insertion==='pod'&&Math.hypot(x-s.zone.x,z-s.zone.z)<1.9||
        s.ship.y<=p.y+3&&Math.abs(x-s.ship.x)<4.4 && Math.abs(z-s.ship.z)<6.8) return;
    }
    if(!hangar&&m?.excavation&&s.vertical===0)p.y=m.excavation.follow(p,x,z);
    p.x=x;p.z=z;
  };
  move(p.x+span*(c.forward*Math.sin(s.yaw)+c.right*Math.cos(s.yaw)),p.z);
  move(p.x,p.z+span*(-c.forward*Math.cos(s.yaw)+c.right*Math.sin(s.yaw)));
  if (!hangar&&m) {
    s.vertical-=Math.max(g,.85)*dt;
    if(s.vertical>0 && m.blocked(p.x,p.z,p.y+s.vertical*dt)) s.vertical=0;
    const floor=m.floor(p.x,p.z,p.y);
    if((m.bridge||m.excavation)&&s.vertical>0&&p.y+s.vertical*dt+1.75>m.ceiling(p.x,p.z,p.y)) s.vertical=0;
    p.y+=s.vertical*dt;
    if(p.y<=floor) {p.y=floor;s.vertical=0;}
  }
}

// Follow surveyed waypoints through the same independent X, Z and vertical
// collision tests as manual walking. Steering the camera never moves the body.
function hike(s:SpeeState,c:Controls,m:TerrainModel,dt:number) {
  const path=m.bridge?crossingPath(s,m.bridge):walkingRoute(s.walkFrom,s.waypoint);
  if(c.forward||c.right||s.vertical>0) s.auto=s.fast=false;
  if(!s.auto&&m.bridge) {
    walk(s,c,dt,m);
    s.pathIndex=joinCrossing(crossingPath(s,m.bridge),s.player);
    return;
  }
  if(!s.auto) s.pathIndex=walkGuide(path,s.player)?.index??s.pathIndex;
  const direction=walkPilot(path,s.pathIndex,s.player);
  if(!direction||!m.bridge&&distance(s.player,{...path[path.length-1],y:0})<.12){
    s.auto=s.fast=false;s.pitch=-.08;
    if(m.bridge){s.pathIndex=path.length-1;return;}
    s.walkFrom=-1;s.pathIndex=0;
    const goal=m.districts[s.waypoint].beacon;
    if(goal) s.yaw=Math.atan2(goal.x-s.player.x,s.player.z-goal.z);
    return;
  }
  s.pathIndex=direction.index;
  if(!s.auto){walk(s,c,dt,m);return;}
  const heading=Math.atan2(direction.x,-direction.z);
  s.yaw=wrap(s.yaw+clamp(wrap(heading-s.yaw),-dt*2.7,dt*2.7));
  const oldX=s.player.x,oldZ=s.player.z;
  walk(s,{...c,forward:Math.cos(heading-s.yaw),right:Math.sin(heading-s.yaw),sprint:false},dt,m);
  if(oldX===s.player.x&&oldZ===s.player.z) s.auto=s.fast=false;
}

function arcAt(s:SpeeState,u:number,outbound:boolean) {
  const site=siteFor(s);
  if(destination(s)!=='earth') return spaceArc({...site,...sitePosition(site,{...s.ship,y:0})},u,outbound);
  // A local expedition may return to orbit several kilometres away from
  // its starting pad. Use the actual horizontal location at handoff.
  const at=sitePosition(site,{...s.ship,y:0});
  return orbitArc(at,s.orbitHeight,u,outbound);
}
export function trajectory(s:SpeeState) {
  const inbound=s.phase==='descent'||s.phase==='ascent'&&s.abort;
  if(inbound&&s.progress<1&&(s.progress>0||s.ship.y===s.orbitHeight))
    return arcAt(s,1-s.progress,false);
  if(!inbound&&s.phase==='ascent'&&s.progress>0)
    return arcAt(s,s.progress,true);
}

function travel(s:SpeeState,m:TerrainModel|undefined,dt:number,lift=0) {
  const fall=s.phase==='fall',up=s.phase==='ascent',landing=s.phase==='landing';
  const p=fall?s.player:s.ship, mode=fall?s.insertion:'ship';
  if(!up&&!fall&&!landing&&m) {
    if(!m.pad) {enter(s,'ascent');return;}
    s.zone={...m.pad,y:m.height(m.pad.x,m.pad.z)};
    p.x=s.zone.x;p.z=s.zone.z-(s.insertion==='ship'?0:SOCKET);
  }
  const msl=m?.elevation?.originMSL??0;
  const id=destination(s),earth=id==='earth';
  const join=(earth?INTERFACE:profile(id).interfaceHeight)-msl;
  if(!fall&&!landing) {
    // When retiring during high-speed braking, coast to the interface
    // under power before starting the outward arc. No reversal in place.
    const inbound=!up||s.abort;
    const braking=inbound&&s.progress<1&&(s.progress>0||p.y===s.orbitHeight);
    const accelerating=!inbound&&(s.progress>0||Math.abs(p.y-join)<.001);
    if(braking||accelerating) {
      const duration=earth?BURN_TIME:spaceArc(siteFor(s),0,!inbound).duration;
      s.progress=Math.min(1,s.progress+dt/duration);
      const arc=arcAt(s,inbound?1-s.progress:s.progress,!inbound);
      p.y=arc.height-msl;s.vertical=arc.vertical;s.thrust=arc.thrust;
      if(s.progress===1&&up) {
        if(s.abort) {s.abort=false;s.progress=0;}
        else {p.y=s.orbitHeight;enter(s,'orbit');}
      }
      return;
    }
  }
  const goal=up?(p.y<join?join:s.orbitHeight):fall?s.zone.y:landing?m!.height(p.x,p.z):
    Math.max(s.zone.y+(earth?vehicle[s.insertion].release:releaseHeight(id,s.insertion)),m?.clearance(p.x,p.z)??0);
  // All coordinates are local ENU, but the atmosphere uses altitude above sea level.
  const next=earth?verticalStep(p.y+msl,s.vertical,goal+msl,dt,mode,landing,lift):
    spaceStep(id,p.y,s.vertical,goal,dt,mode,landing,lift);
  if(!up&&!m&&next.y<approachHeight(id)) return;
  p.y=next.arrived?goal:next.y-msl;
  s.vertical=next.v;s.thrust=next.thrust;
  // E can request a landing during a climb. Braking at the local ceiling
  // must not hand control back to orbit or leave an invalid checkpoint.
  if(landing&&remoteFlight(s)){
    const ceiling=localGate(s,m!.site);
    if(p.y>=ceiling){p.y=ceiling;s.vertical=Math.min(0,s.vertical);}
  }
  const air=earth?atmosphere(p.y+msl):worldAir(id,p.y);
  // Relative heating index, not a measured skin temperature.
  const heat=100*Math.sqrt(air.density/1.225)*(Math.abs(s.vertical)/1000)**3;
  s.heat=clamp(s.heat+(heat-s.heat)*dt*.25,0,100);
  if(fall) {
    // The uncrewed skiff follows the payload but stops above the site.
    // In vacuum a pod can outrun the terrestrial escort. Match its descent
    // and blend from a trailing separation to a 90 m hover without a jump.
    const follow=earth?Math.max(s.zone.y+90,p.y+18,s.ship.y-175*dt):
      s.zone.y+18+Math.hypot(72,p.y-s.zone.y);
    s.ship.y=Math.min(s.ship.y,follow);
  }
  if(!next.arrived) return;
  if(up) {if(goal===s.orbitHeight) enter(s,'orbit');s.abort=false;}
  else if(landing) {s.yaw=0;s.visited=true;enter(s,'landed');}
  else if(fall) {
    s.visited=true;s.pitch=-.08;s.yaw=Math.PI;
    if(s.abort&&m&&!winchBlock(m,s.zone,s.insertion)) callShip(s,m);
    else {s.abort=false;enter(s,s.insertion==='pod'?'opening':'foot');}
  } else {
    enter(s,s.insertion==='ship'?'flight':'release');s.yaw=Math.PI;s.pitch=-.3;
  }
}

function fly(s:SpeeState,c:Controls,m:TerrainModel,dt:number) {
  const a=s.ship;
  if(c.forward||c.right||c.lift) {s.auto=false;s.fast=false;}
  if(roaming(s)&&!s.auto){
    const from=s.siteId;
    const orbit=flyMapped(s,c,m,dt);
    if(from!==s.siteId&&s.visited){
      report(s,s.observed?'survey':s.samples?'partial'+s.samples:'withdraw',from);
      s.visited=s.observed=false;
      s.scan=s.samples=0;
    }
    if(orbit)leaveRemote(s);
    return;
  }
  const speed=(c.sprint?38:14)/Math.max(1,Math.hypot(c.right,c.forward));
  const pad=currentPad(s,m);
  const regional=skiffOnly(s.siteId);
  if(s.auto&&pad) {
    const dx=pad.x-a.x,dz=pad.z-a.z,remaining=Math.hypot(dx,dz);
    const cruise=regional?Math.min(38,Math.sqrt(4+16*remaining)):speed;
    const scale=cruise/Math.max(cruise*dt,remaining);
    if(regional&&remaining>2) s.yaw=wrap(s.yaw+clamp(wrap(Math.atan2(dx,-dz)-s.yaw),-dt*1.25,dt*1.25));
    s.vx=dx*scale;s.vz=dz*scale;
    if(remaining<=cruise*dt) {s.auto=false;s.fast=false;}
  } else {
    s.vx= speed*(c.forward*Math.sin(s.yaw)+c.right*Math.cos(s.yaw));
    s.vz= speed*(-c.forward*Math.cos(s.yaw)+c.right*Math.sin(s.yaw));
    // Station keeping and the pad guide compensate for horizontal wind.
    // In manual translation only, expose a bounded fraction of the crosswind.
    if(c.forward||c.right){
      const w=weather(siteFor(s),missionJD(s));
      const coupling=Math.min(.14,3/Math.max(1,w.gust))*Math.min(1,Math.hypot(c.right,c.forward));
      s.vx+=w.windX*coupling;
      s.vz+=w.windZ*coupling;
    }
  }
  const limit=m.limit-9;
  const x=clamp(a.x+s.vx*dt,-limit,limit),z=clamp(a.z+s.vz*dt,-limit,limit);
  const outside=regional&&!m.city?.covers(x,z,9);
  if(outside){s.vx=0;s.vz=0;s.auto=false;s.fast=false;}
  const floor=outside?m.clearance(a.x,a.z):m.clearance(x,z);
  const id=destination(s);
  const {density,gravity}=id==='earth'?atmosphere(a.y+(m.elevation?.originMSL??0)):worldAir(id,a.y);
  // An aborted landing or a rising roof calls for a powered climb.
  // Never move the skiff through an obstacle to reach the new safe height.
  const climb=floor>a.y+.001;
  if(climb) {s.vx=0;s.vz=0;if(pad&&x===pad.x&&z===pad.z) s.auto=true;}
  else if(!outside) {a.x=x;a.z=z;}
  const remote=remoteFlight(s);
  // Short, precise jets near touchdown, longer burns in open flight.
  const power=remote?lerp(9,c.sprint?70:32,clamp((a.y-floor)/40,0,1)):2*Math.max(gravity,4);
  s.thrust=gravity+power*(climb?1:c.lift);
  s.vertical+=dt*(s.thrust-gravity-(.9+.42*Math.min(6,density))*s.vertical);
  const lower=climb?m.height(a.x,a.z):floor;
  const limitY=remote?groundGate(id):Math.min(1800,approachHeight(id)*.85);
  a.y=clamp(a.y+s.vertical*dt,lower,limitY);
  if(remote&&c.lift>0&&a.y===limitY&&s.vertical>0){leaveRemote(s);return;}
  if(a.y===lower||a.y===limitY) s.vertical=0;
}

function rampTransit(s:SpeeState,m:TerrainModel) {
  const pod=s.insertion==='pod',exit=s.phase==='disembark';
  const base=pod?s.zone:s.ship;
  const far=exit?ramp(s):s.origin;
  const inside={...base,y:base.y+(pod?.23:1.2),z:base.z+(pod?0:1)};
  const t=s.progress=Math.min(1,s.elapsed/(pod?1.5:2.6));
  const u=smooth(exit?t:1-t);
  const x=lerp(inside.x,far.x,u),z=lerp(inside.z,far.z,u);
  const y=lerp(inside.y,m.floor(x,z),clamp((u-(pod?.5:.48))*2.2,0,1));
  s.player={x,y,z};
  if(t===1) {
    if(exit) {s.yaw=Math.PI;s.pitch=-.08;enter(s,'foot');}
    else if(pod) callShip(s,m);
    else enter(s,'landed');
  }
}

function retrieve(s:SpeeState,dt:number) {
  const a=s.ship,b=s.zone,o=s.origin;
  if(s.phase==='winch') {
    const t=s.progress=Math.min(1,s.elapsed/6);
    const top=a.y-(s.insertion==='pod'?3.45:1.75);
    s.player.y=lerp(b.y,top,smooth(Math.max(0,2*t-1)));
    if(t===1) enter(s,remoteFlight(s)?'flight':'ascent');
    return;
  }
  // Reverse the same checked route if the call is cancelled before latching.
  const route=winchRoute(o,b,s.ceiling);
  s.progress=clamp(s.progress+(s.abort?-dt:dt)/route.total,0,1);
  Object.assign(a,route.position(s.progress));
  if(s.abort&&s.progress===0) {
    s.abort=false;
    enter(s,s.insertion==='pod'?'opening':'foot');
  } else if(s.progress===1) {
    s.player={...b};enter(s,'winch');
  }
}

function suit(s:SpeeState,c:Controls,m:TerrainModel,dt:number) {
  const profileHere=profile(destination(s));
  const stress=Math.abs(profileHere.temperature-288)/450;
  s.supply=Math.max(0,s.supply-dt*(1+stress+(c.sprint?.45:0)));
  if(!s.supply) {s.cloak=false;s.thermal=false;}
  if(!s.auto) return c;
  const b=target(s,m);
  if(!b||c.right||c.forward||c.yaw||c.pitch) {s.auto=false;return c;}
  const dx=b.x-s.player.x,dz=b.z-s.player.z;
  const turn=wrap(Math.atan2(dx,-dz)-s.yaw);
  s.yaw=wrap(s.yaw+clamp(turn,-dt*3.1,dt*3.1));s.pitch=-.12;
  const close=distance(s.player,b)<(s.observed||!s.supply?.85:5);
  if(close&&!s.vertical&&Math.abs(turn)<.03) s.auto=false;
  return {...c,forward:!close&&Math.abs(turn)<.15?1:0};
}

export function step(s:SpeeState,c:Controls,m?:TerrainModel,crossed?:(remaining:number)=>void,controlled?:ResidentControl,around?:Surroundings) {
  const dt=1/60;
  // Do not advance on an obsolete model, even for one tick after changing maps.
  if(m&&m.site.id!==s.siteId)return;
  const count=rate(s,m);
  // stepExo owns this clock during an approach, on the ground and on ascent.
  if(s.space?.biosphere&&!s.space.exo)stepBiosphere(s.space,dt);
  s.time+=dt;s.elapsed+=dt;
  if(s.bay){
    ageBay(s.bay,dt);
    if(s.bay.trial){
      if(atVivarium(s))stepTrial(s.bay,dt);
      else trialOrder(s.bay,'leave');
    }
  }
  tickLife(s,dt);
  if(s.phase==='hangar'&&s.underway&&s.space){
    // No controls from the walking avatar are sent to the vessel.
    navigate(s.space,neutral(),dt,missionJD(s));
  }
  if(s.phase==='space'&&s.space){
    const log=s.space;
    if(log.exo){
      const field=s.pursuit?.field;
      if(field?.fall){
        stepExo(log,c,dt,controlled,around,undefined,true);
        if(deployStep(log,field,c))delete field.fall;
        s.physical+=dt;s.thrust=0;
        return;
      }
      const inside=s.civic?.inside;
      if(s.provinces?.inside)lodgeStep(s,c,{yaw:0,pitch:0},dt);
      else if(inside&&!s.civic?.meal?.state.pending){
        const slower=s.civic?.meal?.state.activeDoses===3;
        chamberStep(inside,slower?{...c,stride:(c.stride??1)*.94}:c,{yaw:0,pitch:0},dt);
      }
      const riding=driveTick(s,c)||driveMachine(s,c);
      const prior=field&&log.exo.onFoot?{lat:log.exo.lat,lon:log.exo.lon,floor:log.exo.floor}:undefined;
      const pace=s.provinces?.trails?.active?trailStride(s):surveyPace(s);
      stepExo(log,pace===1?c:{...c,stride:(c.stride??1)*pace},dt,controlled,around,s.guests?.active,!!inside||!!s.provinces?.inside||riding,visiting(s),s.provinces?.speeder,s.provinces?.motors?.ledger.active??undefined);s.physical+=dt;s.thrust=0;
      if(!log.exo){surveyOrbit(s);trailOrbit(s);}
      if(field&&prior)holdPackage(log,field,prior);
      if(log.exo?.onFoot)stepVillage(s);
      else if(!log.exo||log.exo.altitude>=1000)archiveSurvey(s.provinces);
      return;
    }
    if(log.boarding){
      stepBoard(log,c,dt,s.time);s.physical+=dt;s.thrust=0;
      return;
    }
    if(log.interior){
      navigate(log,neutral(),dt,missionJD(s));
      if(log.interior.panel==='market'){
        const x=log.charts?.exchange;
        if(x)settle(x,s.time);else openExchange(log,s.time);
      }
      stepStation(log,c,dt);s.physical+=dt;s.thrust=0;
      return;
    }
    let remaining=0;
    const old=log.derelicts&&courier(log),before=old&&log.interstellar&&snapshot(log.interstellar);
    const travel=old?towDistance(old):0;
    const event=navigate(log,c,dt,missionJD(s),time=>{remaining=time;});
    if(log.derelicts){
      stepTow(log,dt,s.time);
      if(old&&old===courier(log))separateCourier(log,s.manifest.hull,before,travel,dt);
    }
    if(remaining&&crossed)crossed(remaining);
    s.physical+=(dt-(crossed?remaining:0))*count;
    if(event==='surface'&&log.body){enterRemote(s);return;}
    s.thrust=Math.min(18,speed(helm(log))*.035);
    if(event==='dock'){log.order='manual';enter(s,'docking');}
    return;
  }
  const bound=roaming(s)&&s.phase==='flight'?1.57:1.4;
  s.yaw=wrap(s.yaw+c.yaw*dt);s.pitch=clamp(s.pitch+c.pitch*dt,-bound,bound);
  const segment=s.phase;
  if(segment==='launch'){
    s.physical+=dt;
    s.progress=clamp(s.progress+(s.abort?-dt:dt)/LAUNCH_SECONDS,0,1);
    const pose=bayPose(s.progress);
    s.ship={x:0,y:pose.y,z:pose.z};s.thrust=pose.power*14;
    if(s.abort&&s.progress<1e-8){
      s.abort=false;s.ship=point();enter(s,'cockpit');
    }else if(!s.abort&&s.progress>1-1e-8){
      if(!s.space?.free&&m&&!m.pad)s.abort=true;
      else leaveCarrier(s,m);
    }
    return;
  }
  if(segment==='transfer') {progressTransfer(s,dt*count,m);return;}
  if(segment==='ascent'||segment==='descent'||segment==='fall') {
    const capsule=segment==='fall'&&s.insertion==='pod';
    const lift=capsule?(c.lift||-c.forward):0;
    if(capsule&&!s.third){
      s.yaw=wrap(Math.PI+clamp(wrap(s.yaw-Math.PI)+c.right*dt,-.65,.65));
      s.pitch=clamp(s.pitch,-.58,.42);
    }
    // Every accelerated tick is an exact sequence of physical 60 Hz
    // ticks. Stop at contact instead of spending spare time after it.
    for(let i=0;i<count&&s.phase===segment;i++) {
      s.physical+=dt;
      if(segment!=='fall'||m) travel(s,m,dt,lift);
    }
    return;
  }
  s.physical+=dt;
  switch(s.phase) {
    case 'foot':
      for(let i=0;i<count;i++){
        if(i>0){
          if(!s.auto||!s.fast||s.walkFrom<0&&!m?.bridge) break;
          s.physical+=dt;
        }
        s.charge=clamp(s.charge+dt*((s.cloak||s.thermal||s.tracker)?-(Number(s.cloak)*3+Number(s.thermal)*.65+Number(s.tracker)*.9):1.6),0,100);
        if (!s.charge) s.cloak=s.thermal=s.tracker=false;
        if(m&&s.wildlife) stepWildlife(s,m,dt);
        if(m&&(m.bridge||s.walkFrom>=0)) hike(s,c,m,dt);
        else if(m) walk(s,m.samples.length?suit(s,c,m,dt):c,dt,m);
        if(s.survivor)sortieTick(s,m,dt);
      }
      break;
    case 'hangar':{
      if(s.hullWalk){moveOnHull(s,c,dt);break;}
      const before=wingGravity(s);
      walk(s,c,dt);
      const gravity=wingGravity(s),p=s.player;
      if(gravity===undefined){
        if(before!==undefined){p.y=hangarFloor(p.x,p.z);s.vertical=0;}
        break;
      }
      // The service wings have their own gravitic circuit. The low door
      // lintels, floor plan and counter footprints stay solid at all loads.
      if(gravity===0){
        s.vertical=clamp(s.vertical+c.lift*dt*4,-2,2);
        if(c.sprint)s.vertical*=1-7*dt;
      }else{
        if(c.lift>0&&!p.y)s.vertical=3.3;
        s.vertical-=9.81*gravity*dt;
      }
      p.y=clamp(p.y+s.vertical*dt,0,1.35);
      if(!p.y||p.y===1.35)s.vertical=0;
      break;
    }
    case 'docking': {
      s.physical+=Math.min(dt*count,DOCK_SECONDS*(s.abort?s.progress-dockStart(s):1-s.progress))-dt;
      const phase=stepDocking(s,dt);
      if(phase==='hangar'){
        if(s.space?.free){delete s.space.berth;delete s.space.skiff;s.space.order='manual';s.space.boost=false;s.space.target=null;}
        s.ship=point();s.player={x:0,y:hangarFloor(0,1),z:1};
        s.yaw=Math.PI;s.pitch=-.1;enter(s,'hangar');
      }else if(phase==='orbit'){
        if(s.space?.berth&&s.space.skiff){
          const h=s.space.skiff;
          h.east=-h.east;h.north=-h.north;h.up=-h.up;
          s.space.berth='exit';
        }
        enter(s,s.space?.skiff?'space':'orbit');
      }
      break;
    }
    case 'landed':
      if(m&&c.lift>0&&remoteFlight(s)){enter(s,'flight');fly(s,c,m,dt);}
      break;
    case 'flight':
      if(m) {
        fly(s,c,m,dt);
        // Keep the 60 Hz collision checks during an accelerated regional leg.
        for(let i=1;i<count&&s.auto&&s.fast;i++){
          s.physical+=dt;
          fly(s,c,m,dt);
        }
      }
      break;
    case 'landing':
      if(!m) break;
      if(m.landing(s.ship.x,s.ship.z)) {enter(s,'flight');break;}
      s.yaw*=.96;travel(s,m,dt);break;
    case 'opening':
      s.progress=Math.min(1,s.elapsed/2);
      if(s.progress===1) enter(s,'disembark');
      break;
    case 'disembark':case 'board':if(m) rampTransit(s,m);break;
    case 'recall':case 'winch':retrieve(s,dt);break;
  }
}
