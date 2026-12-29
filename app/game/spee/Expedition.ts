import {CivicView} from './CivicView';
import {CivicSession,type ChamberOrder} from './CivicSession';
import {pointHere,standing} from './civicInquiry';
import {postAt} from './regionalSurvey';
import {figures} from './FigureStream';
import {depositAt} from './regionalRelief';
import {alcovePlan,refitHall,depotVisit,driverHud,cycleConvoyView} from './convoy';
import {mountedRun,type Motorist} from './motorLedger';
import {cockpit,leaveMachine} from './marshPassage';
import {clearRoom,homeGround,atRegionalService,villageScene,approachOf,lodgePose,lodgeStep} from './regionalTravels';
import {chamberStep} from './civicWalk';
import {raceStep,startRace,endRace,previewRace,refusal as raceRefusal,type RaceOrder} from './mountedRace';
import {BaySession,type BayAction} from './BaySession';
import {atVivarium,tending,noBay,type BayResult} from './wildCargo';
import {vivarium} from './vivariumPlan';
import {enterTrial,moves,trialOrder,type Move} from './trialCircle';
import {hullAction,type HullAction} from './hullWalk';
import {crewCanFly,wingGravity} from './shipLife';
import {leaveHelm,takeHelm} from './simulation';
import {DeckGuide} from './clanRoute';
import {dressView} from './yautjaFittings';
import {tailor,type TailorOrder} from './tailor';
import {flightOwner,localOwner,syncTerrestrial,terrestrialInfo,terrestrialOrder,terrestrialTick,type FieldOwner} from './earthVisor';
import {faceInfo,repairMask} from './visor';
import {fieldOf} from './visorField';
import {sortieInfo,sortieOrder} from './sortieVisor';
import {bindSurvivor,assess,attend,gesture,raisedUnderOath,swearBare} from './SurvivorSession';
import type {MedicalOrder,Workshop} from './exoClinic';
import {deckAction,deckOptions,hasLauncher,serviceAt,type DeckAction,type Stop} from './clanWatch';
import {atArenaDoor,atReserveDoor,atWarDoor,clanPlace} from './clanDeck';
import {atTrophyWall} from './exoTrophies';
import type {BenchWork} from './ExoBenchView';
import {atToolBench,toolDesk,type ToolCall} from './fieldBench';
import {ExoRitesSession,type BenchAction} from './exoRitesSession';
import {deployment,fallCue,fallSpeed} from './reserveFlight';
import {ExoReserveSession,type ReserveReport} from './exoReserveSession';
import {preySounds} from './exoPreySounds';
import {ExoArenaSession} from './exoArenaSession';
import {ExoHomeSession} from './exoHomeSession';
import {arenaSounds} from './exoArenaSounds';
import type {ArenaCall} from './ArenaHud';
import {ARENA} from './exoReserve';
import {arenaLog,dropLog,homeLog,leaveHall,returnToHall,warLog,type HallMemory} from './reserveDrop';
import {ExoWarSession,type WarOrder,type WarReport} from './exoWarSession';
import {battleKind,campaignOf,pointOf,warData,warIssue,WAR_CLANS} from './exoWar';
import {WarMapView} from './WarMapView';
import type {WarTableCall} from './WarHud';
import type {ReserveCall} from './ReserveHud';
import {WarSiegeSession,type WarCall} from './warSiege';
import {WarSiegeView} from './WarSiegeView';
import {enterStation,stationAction,stationLook,type StationAction} from './stationInterior';
import {PersonalShelf,oldRecords} from './personalRecords';
import {ExoBodySession} from './exoBody';
import {ExoHuntSession,exoWorldOf} from './exoHuntSession';
import {CallSlot,acceptCall,callProgress,callRank,dropCall,reportCall} from './exoCalls';
import type {CallAction} from './ClanCalls';
import {ExoRuinSession} from './exoRuinSession';
import {StarDuelSession} from './starDuelSession';
import {CLAN_SHIP,StarDamageSession} from './starDamageSession';
import {SpaceFindSession} from './spaceFindsSession';
import {banishedAt,beaten,type DuelSpecial} from './starDuel';
import {ExoBannedSession} from './exoBannedSession';
import type {BannedCue} from './exoBanned';
import {ExoCampSession,type CampTurn} from './exoCampSession';
import {ExoMissionSession,type MissionAction,type MissionCue} from './exoMissionSession';
import {creatureSounds,giantSounds,snareTimbre,titanTimbre} from './exoMonsters';
import {lineage,type Snare} from './exoLineages';
import {titanOf} from './exoTitanRules';
import {exoHuntBody} from './exoBestiary';
import {ExoClimateSession} from './exoClimateSession';
import {BAG} from './exoGear';
import {ExoEventSession} from './exoEventSession';
import {eventSounds} from './exoEventSounds';
import {exoWeather} from './exoWeather';
import {ExoRivalSession} from './exoRivalSession';
import {ExoWildSession,type WildTurn} from './exoWildSession';
import {leapTuning} from './exoLeap';
import {canopyTuning} from './exoCanopy';
import {ExoLeapSession} from './exoLeapSession';
import {ExoTitanSession} from './exoTitanSession';
import {ExoMountSession} from './exoMountSession';
import {exoTrophies} from './exoTrophies';
import {ExoHoundSession} from './exoHoundSession';
import {houndSounds} from './exoHoundSounds';
import type {HoundOrder,KennelAction} from './exoHounds';
import {partyTuning,type PartnerId,type PartyOrder} from './exoParty';
import {ExoPartySession} from './exoPartySession';
import {bannedFights} from './exoBanned';
import type {WarCue} from './exoWarBattle';
import {mountSounds} from './exoMountSounds';
import type {StableAction} from './exoMounts';
import {ExoCitySession} from './exoCitySession';
import type {CityCue} from './exoCityRules';
import type {TitanCue} from './exoTitanRules';
import type {SnareCue} from './exoNaturalist';
import {campTuning} from './exoCamp';
import {ExoGearSession,type GearAction} from './exoGearSession';
import {ArsenalSession,type ArmSlot} from './exoArsenal';
import {HunterSession} from './exoHunter';
import {hunterLook} from './yautjaRoster';
import {scrambled} from './exoField';
import {PAGE,TECHS,techTuning,type TechKind} from './exoTech';
import {blowIn,type ExoHuntEvent} from './exoHunt';
import {planetaryDestinationV1} from '../systems/planetaryDestinationsV1';
import {grasp,gripEffort,clinging,letGo} from './fieldTraversal';
import {activeTrail,enlist,standDown,trailBerth,trailCue,trailScene} from './trailHost';
import {primeTrail} from './TrailForces';
import {trailStanding} from './trailRewards';
import {trailStatus} from './trailStatus';
import {trailAim,trailHand,lockedHands,trailTurn} from './trailSession';
import type {TrailCommand} from './trailState';
import type {TrophyRitualAction} from '../systems/trophyRitual';
import {activeSurvey,leaveSurvey,openSurvey,surveyBerth,surveyStatus,tickSurvey,recordSurveyAction,type SurveyOrder} from './fieldSurvey';
import type {FieldInput} from './fieldActors';
import {fieldLayout} from './fieldLayout';
import {fieldAtlas} from './fieldAtlas';
import {rangeTo} from './exoTerrain';
import type {SpaceLog} from './space';
import type {CivicAction} from './cityLife';
import {openSystem,type SystemPage} from './systemMemory';
import {courier,readyOrbit,tether,triangulate,towTime} from './wreckOrbit';
import {boardCommand,boardLook,type BoardCommand} from './boarding';
import {BOARD_RANGE,LAND_HEIGHT,validWorks,exoCommand,exoLook,type ExoAction} from './exoSurface';
import {EarthDutySession,surveyProof} from './earthDutySession';
import type {DutyCommand} from './earthLedger';
import {activeSite,advanceRegister,fieldReading,acceptOrder,abandonField,assignSite,earthSites,inspectMark,keepRegister,readRegister} from './earthRegister';
import {starCommand,starInfo,starLanding,starLook,starTarget,zenithJump,STAR_RETURN_COST,starEntryCost,type StarAction} from './starflight';
import {logAction,surveyRange,sweepSystem} from './galaxyRoutes';
import {driveTuning} from './spaceDrive';
import {outlook,scanned} from './spaceSight';
import {HOME_STAR} from './starfield';
import {SpaceMarks} from './SpaceMarks';
import {departSystem} from './navigation';
import {voyagelook} from './voyage';
import {drive,selectStar,type Drive} from './navigation';
import {surveyCommand,type SurveyAction} from './spaceSurvey';
import {useCell as consumeCell} from './fieldKit';
import {enterAtmosphere,leaveAtmosphere} from './pilotTransition';
import {SpaceView} from './SpaceView';
import {helm,setCourse,spaceCommand} from './space';
import {surfacePoint} from './planetSurface';
import {redeemFreight} from './freight';
import {chooseSatellite,chooseStreets,leaveEarthFlight,startEarthSources} from './earthSources';
import {earthBudget} from './earthBudget';
import {globeDetailStatus,prewarmGlobe,releaseGlobeDetail,setGlobeDetailLocal,setGlobeDetailOnline} from './globeDetail';
import { MONACO, geoToECEF, SITES, type GeoPoint, type Site } from './geo';
import { walkingRoute,walkGuide } from './rivieraWalk';
import { crossingPath, crossingDistance, bridgeObjective } from './viaductMission';
import { nearbyWinch,winchBlock } from './winchClearance';
import { wildlifeCue } from './wildlife';
import { atlasSite,planetarySite,checked,skiffOnly,VIADUCT } from './places';
import { allowedInsertion } from './spaceflight';
import { bodyId, profile, WORLD_SITES, worldSite, worldAir, surfaceSun, sitePosition } from './worlds';
import { course } from './cruise';
import { TransitView } from './TransitView';
import { AudioScene } from './AudioScene';
import { weather } from './weather';
import { trail,visibleClue } from './tracking';
import { readQuality, keepQuality, exportPhoto, type Quality } from './fieldCamera';
import { World } from './World';
import {planetStreets} from './planetStreets';
import {waitAtRefuge} from './earthFlood';
import {selectScans} from './planetScans';
import {earthHabitats,updateHabitats} from './earthEcoregions';
import {localities,naturalPlaces,updateLocalities} from './earthPlaces';
import {worldCover} from './worldCover';
import {updatePlanetDEM,closePlanetDEM,planetDemRevision,suspendPlanetSurvey} from './planetDEM';
import {PlanetEcology,ecologySight,type EcologySight} from './planetEcology';
import {archiveEntries,fieldRecord,framePrint,persistJournal,restoreJournal,type FieldRecord} from './planetJournal';
import {entryHeat,SCAN_COST} from './planetOperation';
import { PlanetView } from './PlanetView';
import {setCuts} from './earthCuts';
import {biosphereForHud,stepBiosphere,type Surroundings} from './biosphere';
import {darkAt,sunHigh} from './exoDay';
import {ExoWrathSession} from './exoWrathSession';
import {wrathSounds} from './exoWrathSounds';
import {excavateSolar,solarReading} from './solarExcavation';
import { stableState, rebasePlanetFlight, observeFlight, dayFlight, flightAction, flightFrame, flightInfo, newFlight, restoreFlight, saveFlight, setFlightTarget, stepFlight, type PlanetFlight, type FlightAction } from './planetFlight';
import { SolarView } from './SolarView';
import { BODY, julianDay } from './solar';
import { hasOSM } from './osm';
import {pinSurvey} from './atlasRelief';
import { createElevation } from './elevation';
import { type Insertion } from './physics';
import {holdLandmarks,landmarkUnder} from './exoLandmarks';
import { HearingSlot,rejoinClan,faced,hear,honorRank,leaveClan,pursued,redeem,shunned,summons,type HearingAct } from './exoHonor';
import {ExoMandateSession,type MandateAction} from './exoMandateSession';
import {mandateTuning} from './exoMandates';
import { Inputs,isHoundCommand,isHuntCommand,isPartyCommand,isWarCall,type HuntCommand } from './inputs';
import {CLASSIC_HULL,expeditionHull} from './hull';
import {norm} from './starCatalog';
import { prepareHangarHull, pilotSpace, chooseSite, selectStop, cruising, destination, act, canInteract, clamp, localTerrain, message, missionJD, trajectory, rate, rescueBlock, isOutside, siteFor, step, target, wrap,
  type Action, type Controls, type SpeeState } from './simulation';
import type { SpeeStore } from './storage';

function nearest(point:GeoPoint) {
  const pos=geoToECEF(point);
  let nearest=SITES[0], separation=Infinity;
  for (const site of SITES) {
    const {x,y,z}=geoToECEF(site);
    const d=Math.hypot(pos.x-x,pos.y-y,pos.z-z);
    if (d<separation) {nearest=site;separation=d;}
  }
  return nearest;
}

/** A trophy, a survey or a rescue must survive a closed tab. */
/** A plant speaks with the voices the hunt already has. */
/** A blade still sounds as a blade, whatever it cuts. */
const struck=({type,id}:SnareCue|TitanCue):ExoHuntEvent[]=>type==='wound'||type==='knot'||type==='stab'?[{type:'wound',id,weapon:'blade',hp:1,damage:1,weak:type!=='wound',tick:0}]:[];
/** Beasts speak with their own voice: see `creatures`. */
const spoken=new Set(['alert','tell','feint','charge','fall']);
/** The law of a city borrows the same voices. */
const citySound=({type,id}:CityCue):ExoHuntEvent[]=>type==='tell'||type==='seen'||type==='alert'?[{type:'tell',id,tick:0}]:type==='machine'||type==='near'?[{type:'charge',id,tick:0}]:
  type==='wound'||type==='silent'||type==='fall'?[{type:'wound',id,weapon:'blade',hp:1,damage:1,weak:type!=='wound',tick:0}]:[];
/** A banished hunter strikes with the weapons of the player: the ear hears the same metal. */
const bannedSound=({type,at,left}:BannedCue,id='banni'):ExoHuntEvent[]=>{
  switch(type){
    case 'laser':case 'tell':return [{type:'tell',id,tick:0}];
    case 'close':case 'sworn':case 'broken':case 'follow':return [{type:'charge',id,tick:0}];
    case 'shot':return [{type:'plasma',tick:0}];
    case 'turned':return [{type:'parried',id,tick:0}];
    case 'wound':case 'reel':return [{type:'wound',id,weapon:'blade',hp:1,damage:1,weak:type==='reel',tick:0}];
    case 'burst':return [{type:'burst',kind:'destruct',at,tick:0}];
    case 'count':return [{type:'count',left:left!,tick:0}];
    case 'taken':case 'torn':return [{type:'trophy',tick:0} as ExoHuntEvent];
    default:return [];
  }
};
/** What the eye shares with the hunt: blood, sparks and the last blast. */
/** What an errand lets hear, with the voices the mask already has. */
const missionSound=(c:MissionCue):ExoHuntEvent[]=>c.type==='burst'||c.type==='count'?[]:[{tick:0,...c.type==='signal'?{type:'sensed' as const,id:'signal',hunter:true}:c.type==='armed'?{type:'gadget' as const,kind:'trap' as const,state:'ready' as const}:{type:c.type==='tended'?'healed' as const:'spear' as const}}];
/** What a battle lets hear, with the voices the mask and the hunt already have. */
const warSound=(c:WarCue):ExoHuntEvent[]=>{
  switch(c.type){
    case 'wound':case 'turned':case 'victory':case 'defeat':return [];
    case 'read':case 'saved':case 'calm':return [{type:'sensed',id:'guerre',hunter:true,tick:0} as ExoHuntEvent];
    case 'sabotage':return [{type:'gadget',kind:'trap',state:'ready',tick:0} as ExoHuntEvent];
    case 'burst':return [{type:'burst',kind:'mine',at:c.at,tick:0}];
    case 'alarm':case 'horn':case 'casualty':return [{type:'charge',id:c.id??'guerre',tick:0}];
    default:return bannedSound(c as BannedCue,c.id);
  }
};
const bannedSeen=new Set<BannedCue['type']>(['wound','turned','burst']);
const keptAtOnce=(e:ExoHuntEvent)=>e.type==='trophy'||e.type==='defeat'||e.type==='core'||e.type==='fall'||e.type==='scan'&&e.bonus>0;

export type Frame = ReturnType<Expedition['snapshot']>;
export class Expedition {
  private world:World;
  readonly inputs:Inputs;
  private events=new AbortController();
  private raf=0;
  private last=0;
  private accumulator=0;
  private lastHUD=0;
  private savedAt=0;
  private active=false;
  private paused=false;
  private disposed=false;
  private pin:GeoPoint;
  private problem='';
  private refusal='';
  private pickup?:SpeeState['player']|null;
  private busy=false;
  setBusy(value:boolean) {this.busy=value;}
  private exiting=false;
  private started=false;
  // A fresh atlas shows Monaco as a reference. Only an explicit selection
  // authorizes the automatic mission descent.
  private planned=false;
  private guided=false;
  private outfitting=false;
  /** Rules, register and transient gestures of the hunt on foot. */
  private readonly deckGuide=new DeckGuide();
  private sortieNote?:{until:number;text:string};
  private deckNotice?:{until:number;text:string};
  private hunting!:ExoHuntSession;
  /** Ancient sites of distant worlds: what stands nearby and what has been read. */
  private ruins!:ExoRuinSession;
  private readonly gear=new ExoGearSession();
  private camps!:ExoCampSession;
  private missions!:ExoMissionSession;
  private climate!:ExoClimateSession;
  private dated!:ExoEventSession;
  private wrath!:ExoWrathSession;
  private arsenal!:ArsenalSession;
  private readonly hunters=new HunterSession();
  private wild!:ExoWildSession;
  private rivals!:ExoRivalSession;
  private titans!:ExoTitanSession;
  private readonly mounts=new ExoMountSession();
  private readonly bay=new BaySession();
  private readonly hounds=new ExoHoundSession();
  private party!:ExoPartySession;
  private readonly leaps=new ExoLeapSession();
  private cities!:ExoCitySession;
  private duels!:StarDuelSession;
  private readonly damage=new StarDamageSession();
  private finds!:SpaceFindSession;
  private banned!:ExoBannedSession;
  private cueSide=0;
  private sweeping=false;
  private launching?:DuelSpecial;
  private fleeing=false;
  /** Promises made to the elders of the ship. */
  private calls!:CallSlot;
  private hearings!:HearingSlot;
  private mandates!:ExoMandateSession;
  /** What becomes of the bodies, and of what is taken from them. */
  private rites!:ExoRitesSession;
  /** The hunt of a reserve: council in the great hall, then an open country on a real planet. */
  private readonly reserve=new ExoReserveSession();
  /** The arena: its council stands on the ground, not in the hall. */
  private arena!:ExoArenaSession;
  /** The first city: its doors, its people and what they say. */
  private readonly homeland=new ExoHomeSession();
  private readonly visits=new CivicSession();
  private chamberView?:CivicView;
  private pit=false;
  private hall?:{report?:ReserveReport;refusal:string};
  private hallMemory?:HallMemory;
  private reserveEnd=0;
  /** The siege of the clan war, behind the middle door of the great hall. The ship waits meanwhile. */
  private siege?:{w:WarSiegeSession;view:WarSiegeView;begun:boolean;/** The mark of the war map it was fought for. */order?:WarOrder};
  /** The war of the clans: the map in the hall, then a battle at a time on the ground of its world. */
  private clash!:ExoWarSession;
  private table?:{view:WarMapView;clan:string;point?:string;refusal:string;report:WarReport|null};
  private book=false;
  private directory:'earth'|'galaxy'|'sites'|null=null;
  private register=readRegister();
  private duty=new EarthDutySession();
  private registerWarning=false;
  private keepField(){
    this.registerWarning=!keepRegister(this.register);
  }
  directoryMode(mode:'earth'|'galaxy'|'sites'|null){
    if(mode&&(this.outfitting||this.framing||this.chart||this.busy||this.solarOpen||this.paused||this.state.space?.berth))return;
    const log=this.bridge;
    if(mode==='galaxy'&&(!log||log.exo||log.boarding||log.interior||log.interstellar?.leg||log.interstellar?.mode==='docked'||log.voyage?.jump||!log.free))return;
    if(mode==='sites'&&!this.plateOrbit())return;
    if(mode==='earth'&&!this.globeFlight){
      const orbit=this.state.phase==='space'&&this.state.space;
      if(orbit?!!orbit.body||!!orbit.voyage||orbit.order==='surface':!this.canPlan||destination(this.state)!=='earth')return;
    }
    this.directory=mode;this.last=0;this.refresh();
  }
  private prepareSite(){
    const log=this.state.space,e=log?.exo;
    const b=log?.interstellar&&starLanding(log.interstellar);
    if(!b||!e)return;
    const q=fieldAtlas(b)?.locate(e,500);
    if(q){
      figures.prepareSite(fieldLayout(q.site));
      const c=activeTrail(this.state);
      if(c&&c.p.site.id===q.site.id)primeTrail(c.p);
    }
  }
  private plateOrbit(){
    const log=this.bridge,f=log?.interstellar;
    if(!log?.free||!f||log.exo||log.boarding||log.interior||this.duels.active||
      this.damage.work||this.descent||f.mode==='boost')return;
    const body=starLanding(f);
    if(body&&planetaryDestinationV1(body.id))return f;
  }
  fieldOrder(order:TrailCommand|SurveyOrder|{run:string;do:'zenith'|'leave'}|{do:'preview';bodyId:string}){
    const f=this.plateOrbit(),s=this.state;
    if(!f||this.directory!=='sites')return 'Rejoindre une orbite stable.';
    if('do' in order&&order.do==='enlist'){
      const reply=enlist(s,order.mission);
      if(!reply.ok)return reply.message;
    }else if('do' in order&&order.do==='stand-down'){
      const reply=standDown(s,order.run);
      if(!reply.ok)return reply.message;
    }else if('do' in order&&order.do==='fly'){
      const c=activeTrail(s);
      if(!c||order.run!==c.t.run||c.p.site.body!==f.anchor)return 'Rejoignez le monde de la chasse.';
      const pad=c.p.site.parking();
      if(!zenithJump(f,pad,pad.heading))return f.warning||'Hors de portée.';
      figures.prepareSite(fieldLayout(c.p.site));primeTrail(c.p);
      this.directoryMode(null);
    }else if('do' in order&&order.do==='preview'){
      const b=starLanding(f),site=b&&fieldAtlas(b)?.sites[0];
      if(!site?.mission||s.surveys?.walk||s.provinces?.trails?.active||site.body!==order.bodyId)return 'Territoire indisponible.';
      const pad=site.parking();
      if(!zenithJump(f,pad,pad.heading))return f.warning||'Hors de portée.';
      figures.prepareSite(fieldLayout(site));
      this.directoryMode(null);
    }else if('do' in order&&order.do==='zenith'){
      const c=activeSurvey(s);
      if(!c||order.run!==c.w.run||c.plan.a.bodyId!==f.anchor)return 'Rejoindre la planète inscrite au journal.';
      const {parking}=c.plan;
      if(!zenithJump(f,parking,parking.heading))return f.warning||'Hors de portée.';
      figures.prepareSite(fieldLayout(c.plan.site));
      this.directoryMode(null);
    }else{
      const answer='do' in order?leaveSurvey(s,order.run):openSurvey(s,order);
      if(!answer.ok)return answer.message;
    }
    this.sound.toggled(true);this.refresh();void this.save();
    return '';
  }
  private fieldInput():FieldInput{
    const h=this.hunting,a=h.hunt,held=this.titans.aloft||this.mounts.aloft;
    const e=this.state.space?.exo;
    return {health:a.save.health,hidden:a.cloaked,high:held?99:e?.perch?.lift??this.leaps.high,
      safe:held||h.dodging,guard:!!a.guard&&a.save.tick<a.guard.until||!!a.tech.shield,
      busy:held||!!e&&clinging(e)||h.handsOccupied||this.wrist.open||this.camps.talking||this.rites.busy||
        !!this.state.survivor?.mask.unit?.operation||!!this.state.racing?.run,
      mask:!h.presence.faceless&&a.save.charge>0};
  }
  ritualAction(action:TrophyRitualAction){
    const t=lockedHands(this.state);
    if(this.paused||this.busy||!t)return;
    trailCue(t,action);
  }
  private fieldGesture(action:'interact'|'scan'){
    const s=this.state,l=s.space,e=l?.exo;
    if(!e?.onFoot)return false;
    const input=this.fieldInput();
    const b=l?.interstellar&&starLanding(l.interstellar);
    const message=(s.provinces?.trails?.active?trailHand(s,this.hunting,action,input):undefined)??
      (s.surveys?.walk?recordSurveyAction(s,action,input):undefined)??
      (action==='interact'&&b&&(!input.busy||clinging(e))?grasp(e,b):undefined);
    if(!message)return false;
    this.hunting.tell(message,true);this.sound.toggled(true);this.refresh();void this.save();
    return true;
  }
  private fieldTurn(){
    const s=this.state,w=s.surveys?.walk;
    if(s.provinces?.trails?.active){
      const turn=trailTurn(s,this.hunting,this.fieldInput());
      if(turn?.save)void this.save();
      return;
    }
    if(!w)return;
    const h=this.hunting;
    if(h.turn.some(v=>v.type==='defeat')&&s.space?.exo?.body===s.surveys!.log.active?.bodyId){
      const end=leaveSurvey(s,w.run,true);
      h.tell(end.message,false);void this.save();return;
    }
    const turn=tickSurvey(s,{...this.fieldInput(),blow:blowIn(h.turn)});
    if(!turn)return;
    h.suffer(turn.harm);
    if(turn.alert)h.breakVeil();
    if(turn.message)h.tell(turn.message,true);
    if(turn.save)void this.save();
  }
  registerSite(id:number,order?:string){
    if(this.directory!=='earth'||this.duty.active)return;
    if(!id){abandonField(this.register);this.keepField();this.directoryMode(null);return;}
    const site=earthSites[id-1];
    if(!site||!(order?acceptOrder(this.register,order):assignSite(this.register,id)))return;
    const point={lat:site.lat,lon:site.lon};
    this.keepField();this.directoryMode(null);
    this.earthCourse(point,false);
  }
  /** Hangar first for a contracted departure. A free survey is also available
   * explicitly, with its own backup. No order engages automatic piloting. */
  private earthCourse(point:{lat:number;lon:number},hangar:boolean){
    const flight=this.globeFlight;
    const log=this.state.space;
    if(!flight&&this.state.phase==='space'&&log){
      this.probe({...point,altitude:0});
      setCourse(log,point);log.order='manual';
      if(!log.skiff)log.mark={...point};
      this.active=true;this.last=0;void this.save();
    }else if(!flight&&hangar){
      this.probe({...point,altitude:0});
      if(pilotSpace(this.state,'free',point,true)){
        this.active=this.started=true;this.last=0;this.home();
      }else this.refusal='Le contrat reste au registre · Vérifiez le sas et la pression avant le départ.';
      void this.save();
    }else if(!flight){
      this.probe({...point,altitude:0});
      this.openPlanet(false,true);
      if(!this.globeFlight&&this.duty.active)void this.save();
    }else{
      if(!flight.onFoot){setFlightTarget(flight,point);flight.auto=false;}
      this.rememberFlight();
    }
    this.refresh();
  }
  earthPlan(order:Parameters<EarthDutySession['plan']>[2]|'resume',overflight=false){
    if(this.directory!=='earth'||this.paused||this.busy)return;
    const f=this.globeFlight;
    if(order!=='resume'){
      if(order.kind!=='withdraw'&&(f?.landing||f?.recall||f?.operation||f?.drop&&!f.onFoot))return;
      if(!this.duty.plan(this.state,this.register,order))return;
      this.duty.take();
    }
    const route=this.duty.ground();
    if(route){
      this.directoryMode(null);
      this.earthCourse(route.g.pad,!overflight);
      return;
    }
    if(f)this.rememberFlight();
    if(!f||this.state.space?.order!=='surface')void this.save();
    this.refresh();
  }
  dutyAction(order:DutyCommand|number){
    const f=this.globeFlight;
    if(!f?.onFoot||this.paused||this.chart||this.directory||this.outfitting||this.framing||
      this.flightOwner?.mask.unit?.operation||!this.duty.engaged)return;
    const ok=this.duty.use(this.state,f,order);
    this.sound.toggled(ok);
    this.reportDuty(ok);
    this.refresh();
  }
  private reportDuty(manual=false){
    if(!this.duty.pending)return;
    const {signal,alert}=this.duty.take();
    if(this.audible){
      if(signal==='archive')this.sound.trophy();
      if(signal==='scan'||signal==='seal')this.sound.scan(false);
    }
    if(signal==='return'||signal==='archive'){
      this.scanResult=alert;this.scanTime=4.2;
    }
    if(manual||signal){
      this.rememberFlight();
      if(!this.duty.active&&this.state.space?.order!=='surface')void this.save();
    }
    if(signal&&!manual)this.refresh();
  }
  systemJump(id:string){
    const log=this.bridge;
    if(!log||this.directory!=='galaxy')return;
    if(departSystem(log,id,missionJD(this.state),this.state.physical))this.sweptAt=undefined;
    this.directoryMode(null);void this.save();
  }
  /** The star under the nose is a place: go there. The home sun is reached by the way back. */
  starJump(){
    const log=this.bridge,far=log&&!log.boarding&&!this.directory&&!this.duels.active?outlook(log,missionJD(this.state))?.far:null;
    if(!log||!far)return;
    if(far.star.id===HOME_STAR){this.stellar('return');return;}
    if(departSystem(log,far.star.id,missionJD(this.state),this.state.physical))this.sweptAt=undefined;
    this.refresh();void this.save();
  }
  station(action:StationAction|'enter'){
    const log=this.bridge;
    if(!log||this.directory||log.exo||log.interstellar?.mode!=='docked')return;
    if(action==='enter')enterStation(log);
    else if(log.interior)stationAction(log,action,this.state.time);
    this.refresh();void this.save();
  }
  /** Listen for an emergency, or close the collar once the player has
   * flown the approach. A late read cannot move a ship or open another slot. */
  distress(){
    const log=this.bridge,f=log?.interstellar;
    if(!log||!f||this.directory||this.descent||this.damage.work||this.duels.active||!readyOrbit(log))return;
    if(courier(log)){
      if(tether(log)){this.duels.reset();this.finds.reset();this.sound.toggled(true);void this.save();}
      this.refresh();return;
    }
    const token=this.descent={},id=f.systemId,anchor=f.anchor;
    const finish=(p:SystemPage|null|false)=>{
      const present=this.descent===token&&!this.disposed&&log===this.bridge&&!log.exo&&!this.directory&&
        f===log.interstellar&&f.systemId===id&&f.anchor===anchor&&readyOrbit(log)&&!this.duels.active;
      if(token===this.descent)this.descent=undefined;
      if(!present)return;
      if(p===false||!openSystem(log,id,validWorks,p??undefined)){
        f.warning='Traces illisibles. Signal en attente.';this.refresh();return;
      }
      const w=triangulate(log);
      f.warning=w?.settled?w.on.includes('tow')?'Secteur secouru':'Prise de remorque à réparer':w?'SOS reçu · Rejoignez le sas arrière':'Pas de signal ici';
      if(w){this.sound.toggled(true);void this.save();}
      this.refresh();
    };
    const pending=this.store.readWorld(id);
    if(pending instanceof Promise){
      f.warning='Recherche du signal…';this.refresh();
      pending.then(finish,()=>finish(false));
    }else finish(pending);
  }
  board(action:BoardCommand){
    const log=this.bridge;
    if(!log?.boarding||!boardCommand(log,action))return;
    if(action==='guide'||action==='fast'){
      if(log.boarding.beam)this.sound.duel([{type:'shot',from:'pilot',kind:'plasma'}]);
    }else{
      this.sound.toggled(true);
      if(action==='interact'||action==='back'||action==='jump'||action==='recall')void this.save();
    }
    this.refresh();
  }
  private approaching?:string;
  private descent?:object;
  private enterOrbit(log:SpaceLog){
    const flight=log.interstellar,world=flight&&starLanding(flight);
    if(!flight||!world||this.descent)return;
    const token=this.descent={};
    const present=()=>this.descent===token&&!this.disposed&&log===this.bridge&&!log.exo&&!this.directory&&
      flight===log.interstellar&&starLanding(flight)?.id===world.id;
    const land=(p:SystemPage|null)=>{
      if(present()){exoCommand(log,'land',p??undefined);this.refresh();void this.save();}
      if(token===this.descent)this.descent=undefined;
    };
    const pending=this.store.readWorld(flight.systemId);
    if(pending instanceof Promise){
      flight.warning='Lecture des traces de surface…';this.refresh();
      pending.then(land,()=>{
        if(present()){flight.warning='Traces illisibles. Descente suspendue, vol manuel disponible.';this.refresh();}
        if(token===this.descent)this.descent=undefined;
      });
    }else land(pending);
  }
  exo(action:ExoAction){
    if(this.reserve.fall||mountedRun(this.state.provinces)||this.state.provinces?.speeder?.mounted)return;
    const log=this.bridge;
    if(!log||this.state.civic?.inside||this.state.provinces?.inside||this.visits.stopped||this.directory||log.boarding||log.interior||!log.interstellar)return;
    const e=log.exo;
    // Neither drill nor hatch from the back of a colossus.
    if(this.titans.aloft||action==='interact'&&(this.saddle(log)||this.climbOn(log))||this.leaps.busy||this.mounts.aloft)return;
    if(e?.onFoot&&this.state.survivor?.mask.unit?.operation){
      this.hunting.tell('Terminez le geste du masque',false);return;
    }
    const wasWalking=!!e?.onFoot;
    if(action==='interact'&&e?.onFoot){
      if(this.fieldGesture('interact'))return;
      const lock=this.bay.boarding(this.state);
      if(lock){
        this.hunting.tell(lock.message,lock.ok);
        if(!lock.ok||this.state.bay?.caravan){this.refresh();if(lock.ok)void this.save();return;}
      }
    }
    if(action==='interact'&&e&&!e.onFoot&&e.phase!=='landed'&&e.altitude<=LAND_HEIGHT&&(this.camps.under(log,missionJD(this.state))||this.wild.under(log,missionJD(this.state))||this.titans.under(log)||this.missions.under(log)||this.mandates.under(log)||landmarkUnder(exoWorldOf(log)!,e)))
      log.interstellar.warning=(this.camps.under(log,missionJD(this.state))?'Un feu brûle':'Un obstacle se dresse')+' sous la zone de pose. Décalez la navette.';
    else if(action==='land'&&!e)return this.enterOrbit(log);
    else exoCommand(log,action,undefined,action==='dig'||action==='trench'||action==='backfill'?this.camps.fires(log,missionJD(this.state)):[]);
    if(action==='interact'){
      surveyBerth(this.state,wasWalking);
      trailBerth(this.state,wasWalking,this.hunting.hunt.save.health);
    }
    const kit=this.state.survivor?.mask;
    if(kit?.anchor&&log.exo?.onFoot)fieldOf(log,kit,this.handsAt(log),false,true);
    this.refresh();void this.save();
  }
  /** Key, pad and button all take the same hold. */
  private climbOn(log:SpaceLog){
    if(!log.exo?.onFoot||this.boards(log)||!this.titans.mount(log))return false;
    this.leaps.reset();
    this.sound.toggled(true);this.refresh();return true;
  }
  /** Into the saddle, out of it, or onto a wild back: the confirm key again. */
  private saddle(log:SpaceLog){
    if(!log.exo?.onFoot||this.titans.aloft||this.leaps.busy)return this.mounts.aloft;
    if(this.state.racing?.run){
      this.hunting.tell('Course en cours · retirez-vous avant de descendre',false);this.refresh();return true;
    }
    const word=this.mounts.take(log,this.hunting.hunt);
    if(!word)return false;
    this.hunting.tell(word.text,word.good);this.sound.toggled(word.good);this.refresh();void this.save();
    return true;
  }
  private get tournamentRank(){
    const rank=honorRank(this.hearings.register,this.hunting.standing,this.calls.register.done.length);
    return rank.index>=2&&!rank.frozen;
  }
  raceKey=(key:string,down:boolean)=>this.inputs.hold(key,down);
  race=(action:RaceOrder)=>{
    if(this.disposed||this.busy||this.framing||this.paused||!this.active)return;
    const s=this.state;
    if(action!=='leave'&&(!this.book||this.leaps.busy))return;
    const r=action==='leave'?endRace(s,'withdraw'):startRace(s,this.mounts.racingSeat,this.tournamentRank,action==='practice');
    this.hunting.tell(r.text,r.ok);
    if(r.ok||action==='leave'){
      this.wrist.open=false;this.book=false;this.last=0;this.sound.toggled(r.ok);void this.save();
    }
    this.refresh();
    return r;
  };
  /** The stable, from the book. */
  stable(action:StableAction){
    if(!this.book||this.state.racing?.run||!this.mounts.stable(action))return;
    this.sound.toggled(action.type==='ride');this.refresh();void this.save();
  }
  /** The kennel, from the book. */
  kennel(action:KennelAction){
    if(!this.book||!this.hounds.kennel(action,exoTrophies(this.hunting.hunt.save).length,missionJD(this.state)))return;
    this.sound.toggled(action.type!=='release');this.refresh();void this.save();
  }
  /** Who walks beside the hunter, from the book. */
  partner(id:PartnerId,comes:boolean){
    if(!this.book||!this.party.ask(id,comes))return;
    this.sound.toggled(comes);this.refresh();void this.save();
  }
  /** Trophies, catalogue and honour. Reading them suspends the hunt. */
  manageBay=(action:BayAction,id:string,choice=''):BayResult=>{
    const s=this.state,b=s.bay,m=b?.residents.find(v=>v.id===id);
    if(!this.book||!b||!m||this.disposed)return noBay('Ouvre le vivier');
    const duel=action==='practice'||action==='tournament';
    const result=duel?(atVivarium(s)?enterTrial(b,m,action==='practice'):noBay('Rejoins la lice du vivier')):
      action==='release'||action==='deploy'||action==='load'||action==='recall'?this.bay.act(s,id,action):tending(s,id,action,choice);
    if(result.ok){
      if(duel){
        this.book=false;this.deckGuide.stop();this.last=0;
        s.yaw=Math.atan2(vivarium.track.x-s.player.x,s.player.z-vivarium.track.z);s.pitch=-.065;
      }
      this.sound.toggled(true);this.refresh();void this.save();
    }
    return result;
  };
  trial=(action:Move|'finish'|'leave')=>{
    const b=this.state.bay;
    if(!this.onDeck||!b?.trial)return;
    const result=trialOrder(b,action);
    if(!b.trial)this.deckNotice={until:this.state.time+7,text:result.message};
    this.sound.toggled(result.ok);this.refresh();if(result.ok)void this.save();
  };
  enlargeHall=(id:string,revision:number,cost:number)=>{
    if(!this.book||this.disposed||this.busy||!this.active)return;
    const turn=refitHall(this.state,this.motorist,id,revision,cost);
    if(!turn)return;
    this.hunting.tell(turn.message,turn.ok);this.sound.toggled(turn.ok);
    this.refresh();if(turn.ok)void this.save();
  };
  get inspectionRenderer(){return this.world.renderer;}
  huntBook(page?:'forge'|'arms'|'vivarium'|'mounts'|'clinic'|'wall'|'species'|'honor'){
    if(this.state.bay?.trial&&!this.book)return;
    if(!this.book&&(this.paused||this.busy||this.framing||!this.active||!this.bridge?.exo&&this.state.phase!=='hangar'))return;
    this.toolNotice='';this.book=!this.book;this.bookPage=page;this.last=0;this.refresh();
  }
  /** The page asked by a door of the city. */
  private bookPage?:'forge'|'arms'|'vivarium'|'mounts'|'clinic'|'wall'|'species'|'honor';
  /** The lid of the wrist computer: the world goes on while the hunter reads it. */
  private wrist={open:false,pick:0,last:null as TechKind|null};
  /** Fingers on the wrist: a digit chooses at once, a pad walks the list then confirms. */
  gauntlet=(kind?:TechKind|'page'|null)=>{
    // The other face of the lid; the finger stays on the same row.
    if(kind==='page'){this.wrist.pick=(this.wrist.pick+PAGE)%TECHS.length;this.sound.toggled(true);this.refresh();return;}
    this.wrist.open=false;
    if(kind){this.wrist.pick=TECHS.indexOf(kind);this.wrist.last=kind;this.hunter(`tech:${kind}`);}
    this.sound.toggled(!!kind);this.refresh();
  };
  skipOuting=()=>{this.hunting.skipOuting();this.refresh();};
  private handsAt(log:SpaceLog,calling=false){
    const h=this.hunting;
    const oath=calling||this.banned.foe?.oath==='sworn'&&this.state.survivor?.mask.unit?.operation?.kind==='remove';
    return {alive:h.hunt.save.health>0,grounded:!!log.exo?.onFoot&&!this.titans.aloft&&!this.mounts.aloft,
      climbing:this.leaps.busy,busy:!!(h.handsOccupied||this.wrist.open||this.camps.talking||this.rites.busy||
        !oath&&this.inputs.holding||(log.exo?.motion??0)>.12)};
  }
  hunter(action:HuntCommand|'thermal'|'core'|`tech:${TechKind}`){
    if(this.reserve.fall||mountedRun(this.state.provinces)||this.state.provinces?.speeder?.mounted)return;
    const log=this.bridge;
    if(!log?.exo?.onFoot||this.state.civic?.inside||this.state.provinces?.inside||this.visits.stopped||!exoWorldOf(log)||this.directory||this.framing)return;
    if(lockedHands(this.state)){
      if(action==='blade'||action==='heavy')this.ritualAction('melee');
      return;
    }
    if((action==='plasma'||action==='launch')&&trailScene(this.state)?.t.boss.locked){
      this.hunting.tell('Arme brouillée · Passez aux lames ou à la lance',false);return;
    }
    if(this.state.racing?.run&&action!=='book'&&action!=='scan'&&action!=='thermal'){
      this.hunting.tell('Épreuve montée · les armes sont au repos',false);return;
    }
    if(this.state.survivor?.mask.unit?.operation&&action!=='dodge'&&action!=='book'){
      this.hunting.tell('Geste en cours · esquivez pour interrompre',false);return;
    }
    if(this.wrist.open){
      const n=TECHS.length;
      if(action==='heal'){this.wrist.pick=(this.wrist.pick+n-1)%n;this.refresh();return;}
      if(action==='scan'||action==='gauntlet'){this.gauntlet();return;}
      // Any other gesture snaps the lid shut and goes through.
      this.wrist.open=false;this.refresh();
    }
    if(action==='scan'&&this.fieldGesture('scan'))return;
    if(action==='gauntlet'){
      if(this.camps.talking||this.titans.aloft||log.exo.underground)return;
      if(this.hunting.hunt.tech.lost){this.hunting.act('tech:map');return;}
      this.wrist.open=true;this.sound.toggled(true);this.refresh();return;
    }
    if(action==='rite:method'){
      if(this.rites.method()){
        this.hunting.tell(this.state.provinces?.tool?.method==='quick'?'Geste rapide':'Geste soigneux',true);
        this.refresh();void this.save();
      }else this.hunting.tell(this.rites.missing??'Terminez le geste en cours',false);
      return;
    }
    if(action==='rite'){
      if(this.titans.aloft||this.mounts.aloft||this.leaps.busy||this.camps.talking)return;
      if(!this.rites.cycle(log,this.hunting.hunt))this.hunting.tell('Aucun corps à vos pieds',false);
      this.sound.toggled(!!this.rites.pick);this.refresh();return;
    }
    if(action==='face'||action==='face:drop'||action==='posture'||action==='posture:next'){
      if(this.titans.aloft||this.mounts.aloft||this.leaps.busy||this.camps.talking||this.rites.busy)return;
      if(action!=='face'&&action!=='face:drop')this.hunting.posture(action==='posture:next');
      else if(this.state.survivor){
        const r=gesture(this.state.survivor,this.hunting,log,this.handsAt(log),action==='face:drop');
        this.hunting.tell(r.text,r.ok);this.sound.toggled(r.ok);
      }
      else this.hunting.tell('Ce chasseur va à visage nu',false);
      this.refresh();return;
    }
    if(action==='again'){if(this.wrist.last)this.hunter(`tech:${this.wrist.last}`);else this.hunter('gauntlet');return;}
    if(action==='tech:destruct')this.hunting.crowd=this.wild.scene(log,missionJD(this.state)).hamlets.some(h=>rangeTo(log.exo!,h.site,exoHuntBody(exoWorldOf(log)!)!.radius).distance<techTuning.destruct.reachM+40)||this.cities.lived(log,techTuning.destruct.reachM);
    if(action==='book'){this.huntBook();return;}
    if(action==='capture'){
      if(this.leaps.busy||this.mounts.aloft||this.titans.aloft||this.camps.talking||this.rites.busy)return;
      const r=this.bay.call(this.state,this.hunting.hunt,this.hunting.air);
      this.hunting.tell(r.message,r.ok);this.sound.toggled(r.ok);this.refresh();if(r.ok)void this.save();
      return;
    }
    if(this.camps.talking){
      // Around a fire the same pad chooses an answer instead of a weapon.
      if(action==='heal')this.camps.move(-1);
      else if(action==='scan')this.camps.close();
      this.refresh();return;
    }
    if(action==='mount'){
      if(this.titans.aloft||this.leaps.busy)return;
      const word=this.mounts.whistle(log);
      if(word.text)this.hunting.tell(word.text,word.good);
      this.refresh();void this.save();return;
    }
    // Without a hound its call goes to the party: a pad has no button left.
    if(isPartyCommand(action)||action==='hound'&&!this.hounds.led&&this.party.along){
      if(this.titans.aloft||this.leaps.busy)return;
      const word=action==='party:shift'?this.party.shift(log):action==='party'||action==='hound'?this.party.signal(log):this.party.give(log,action.slice(6) as PartyOrder);
      if(word.text)this.hunting.tell(word.text,word.good);
      this.refresh();return;
    }
    if(isHoundCommand(action)){
      if(this.titans.aloft||this.leaps.busy)return;
      const word=action==='hound'?this.hounds.signal(log):action==='hound:shift'?this.hounds.shift(log):this.hounds.order(log,action.slice(6) as HoundOrder);
      if(word.text)this.hunting.tell(word.text,word.good);
      this.refresh();return;
    }
    if(this.mounts.breaking)return;
    // One dressing, for whoever needs it: the hunter first.
    if(action==='heal'&&this.hunting.whole(0)&&this.hunting.hunt.save.kits>0&&this.mounts.tend(log)){
      this.hunting.gain({kits:-1});this.hunting.tell('Monture soignée',true);this.sound.toggled(true);this.refresh();return;
    }
    if(action==='heal'&&this.hunting.hunt.save.kits>0&&this.party.hurt(log,this.hunting.whole(0))){
      const who=this.party.tend(log);if(who){this.hunting.gain({kits:-1});this.hunting.tell(partyTuning.partners[who].name+' est soigné',true);this.sound.toggled(true);this.refresh();return;}
    }
    if(action==='heal'&&this.hunting.hunt.save.kits>0&&this.hounds.hurt(log,this.hunting.whole(0))&&this.hounds.tend(log)){
      this.hunting.gain({kits:-1});this.hunting.tell('Chien soigné',true);this.sound.toggled(true);this.refresh();return;
    }
    if(action==='dodge'&&this.mounts.riding){this.spring(log);return;}
    if(action==='leap'){if(this.titans.aloft){if(this.titans.leap(log))this.sound.toggled(false);}else this.spring(log);return;}
    if(action==='camp'){
      if(this.titans.aloft||this.leaps.busy||this.mounts.aloft)return;
      const jd=missionJD(this.state);
      this.camped(this.camps.pitch(log,jd,this.hunting.hunted(log)));return;
    }
    if(action==='hands'){if(!this.titans.aloft){this.hunting.swapHands();this.refresh();}return;}
    if(action==='veil')this.hunting.toggleVeil();
    else if(action==='thermal'){this.hunting.cycleVision();this.sound.toggled(this.hunting.vision!=='bare');}
    else if(this.titans.aloft&&action!=='blade'&&action!=='heavy'){if(action==='dodge'&&this.titans.leap(log))this.sound.toggled(false);}
    else if(this.leaps.busy&&action!=='plasma'&&action!=='launch'&&action!=='scan'&&action!=='tech:hook'&&!(action.startsWith('second:')&&this.hunting.airborneShot(action))){if(action==='blade'||action==='heavy'||action==='lance')this.leaps.ready();}
    else this.hunting.act(action);
  }
  /** Bends the legs. The breath only counts where the hunt keeps it. */
  private spring(log:SpaceLog){
    if(this.camps.talking||this.hunting.trophy(log)&&this.inputs.holding)return false;
    return !this.mounts.breaking&&this.leaps.begin(log,this.mounts.riding?this.mounts.breath:exoWorldOf(log)?this.hunting:null);
  }
  /** Signals of distress: taken and dropped anywhere, told on the deck. */
  mission(action:MissionAction){
    if(!this.book)return;
    const turn=this.missions.answer(action,missionJD(this.state),this.state.phase==='hangar');
    if(!turn)return;
    if(turn.text){this.hunting.refit(turn.text);this.sound.trophy();}else this.sound.toggled(action.type==='accept');
    this.refresh();void this.save();
  }
  /** The errand of this world first, then whichever is in hand. */
  private errandAt(log:SpaceLog|null|undefined){const a=this.missions.readout(log),b=this.mandates.readout(log);return a?.here||!b?a:b.here||!a?b:a;}
  /** The gesture an errand asks for where the hunter stands. */
  errand(){
    const log=this.bridge;
    if(!log?.exo?.onFoot||this.directory||this.framing)return false;
    const turn=this.missions.act(log,this.hunting.hunted(log))??this.mandates.act(log,this.hunting.hunted(log));
    if(!turn)return false;
    if(turn.text)this.hunting.tell(turn.text,turn.done);
    this.refresh();if(turn.done)void this.save();
    return true;
  }
  leaveMemory=()=>{this.missions.close();this.refresh();};
  private get deeds(){return {hunt:this.hunting.hunt.save,ruins:this.ruins.register};}
  /** Accepting and dropping work anywhere. Reporting needs the deck under your feet. */
  answer(action:CallAction){
    if(!this.book||this.calls.locked||action.type==='accept'&&shunned(this.hearings.register,this.hunting.hunt.save))return;
    const before=this.calls.register,jd=missionJD(this.state);
    if(action.type==='report'){
      if(this.state.phase!=='hangar')return;
      this.calls.register=reportCall(before,this.deeds,jd);
      if(this.calls.register===before)return;
      this.hunting.refit('Parole tenue · '+callRank(this.calls.register.done.length).name);
      this.sound.trophy();
    }else this.calls.register=action.type==='accept'?acceptCall(before,action.kind,this.deeds,jd):dropCall(before);
    if(this.calls.register===before)return;
    this.refresh();void this.save();
  }
  /** The elders name an outlaw, or hear what became of them. */
  mandate(action:MandateAction){
    const rank=honorRank(this.hearings.register,this.hunting.standing,this.calls.register.done.length).index;
    if(!this.book||action.type==='accept'&&(rank<mandateTuning.rank||shunned(this.hearings.register,this.hunting.hunt.save)))return;
    const turn=this.mandates.answer(action,missionJD(this.state),this.state.phase==='hangar');if(!turn)return;
    if(turn.text){this.hunting.refit(turn.text);this.sound.trophy();}else this.sound.toggled(action.type==='accept');
    this.refresh();void this.save();
  }
  /** Before the elder, on the deck: an answer to the mask, or a repair shown. */
  plead(act:HearingAct){
    if(!this.book||this.hearings.locked||this.state.phase!=='hangar')return;
    const before=this.hearings.register,hunt=this.hunting.standing;
    const marks=this.calls.register.done.length,jd=missionJD(this.state);
    this.hearings.register=act==='redeem'?redeem(before,hunt):act==='leave'?leaveClan(before,hunt,marks,jd):act==='back'?rejoinClan(before,hunt,jd):hear(before,hunt,act,marks,jd);
    if(this.hearings.register.exile)this.mandates.answer({type:'drop'},jd,true);
    if(this.hearings.register===before)return;
    this.sound.toggled(act==='redeem'||act==='back');this.refresh();void this.save();
  }
  /** Opens or closes the stela at hand. False when there is nothing to read. */
  stela(){
    const log=this.bridge;
    if(!log?.exo?.onFoot||this.directory||this.framing)return false;
    const turn=this.ruins.read(log,missionJD(this.state));
    if(!turn)return false;
    if(turn==='new')this.sound.trophy();else this.sound.toggled(turn==='open');
    this.refresh();
    if(turn==='new')void this.save();
    return true;
  }
  /** The call to a duel, face to face: masks down, bare eyes, blades only. */
  readonly defy=()=>{
    const log=this.bridge,p=this.state.survivor;
    if(!log?.exo?.onFoot)return false;
    const turn=this.banned.call(log,p?()=>swearBare(p,this.hunting,log,this.handsAt(log,true)):undefined);
    if(!turn)return false;
    if(turn.good){this.hunting.vision='bare';void this.save();}
    this.hunting.tell(turn.text,turn.good);this.sound.toggled(turn.good);this.refresh();
    return true;
  };
  /** A public terminal: the notice opens, then the same key takes it. */
  consult(action?:CivicAction){
    const log=this.bridge;
    if(!log?.exo?.onFoot||this.directory||this.framing)return false;
    const turn=this.cities.consult(log,action,this.state.time);
    if(!turn)return false;
    if(turn.text)this.hunting.tell(turn.text,turn.done);
    this.sound.toggled(true);this.refresh();
    if(turn.done)void this.save();
    return true;
  }
  private dusk={at:-1,dark:0};
  /** What the place tells its animals: the hour, and what they must run from. */
  private surroundings(log:SpaceLog):Surroundings|undefined{
    const world=exoWorldOf(log),time=log.interstellar?.time??0;
    if(!world||!log.exo)return;
    if(Math.abs(time-this.dusk.at)>2)this.dusk={at:time,dark:darkAt(sunHigh(log,world,log.exo))};
    return {dark:this.dusk.dark,dread:(p,seed)=>this.wrath.dread(p,seed)};
  }
  /** What the hand can lift here: sky iron first, then the outcrop. */
  private lode(log:SpaceLog){
    const gear=this.gear.readout(log),iron=this.dated.readout(log)?.iron,gem=this.wrath.readout(log)?.crystal;
    if(gem&&!iron)return {...gear,vein:{name:'Cristal vif',amount:gem.amount,room:gear.used<BAG}};
    return iron?{...gear,vein:{name:iron.hot?'Fer brûlant':'Fer céleste',amount:iron.amount,room:gear.used<BAG&&!iron.hot,hot:iron.hot}}:gear;
  }
  /** Breaks the outcrop at hand. False when there is none. */
  harvest(){
    const log=this.bridge;
    if(!log?.exo?.onFoot||this.directory||this.framing)return false;
    const metal=this.dated.take(log,n=>this.gear.salvage({metal:n,crystal:0,resin:0}))??this.wrath.take(log,n=>this.gear.salvage({metal:0,crystal:n,resin:0}));
    if(metal){this.hunting.tell(metal.text,metal.good);this.sound.toggled(metal.good);this.refresh();if(metal.good)void this.save();return true;}
    const blow=this.gear.dig(log);
    if(!blow)return false;
    this.hunting.tell(blow.text,blow.done);this.sound.toggled(blow.done);
    this.refresh();
    if(blow.done)void this.save();
    return true;
  }
  /** Plants that hunt and settled peoples, on the clock of the hunt. */
  private roots(log:SpaceLog,jd:number,dt:number){
    const h=this.hunting,rite=this.rites.step(log,h.hunt,{jd,seconds:dt,holding:this.inputs.holding&&!this.titans.aloft&&!this.leaps.busy&&!this.mounts.aloft,events:h.turn});
    const turn=this.wild.step(log,jd,dt,{events:h.turn,dodging:h.dodging||this.titans.aloft||this.leaps.clear,quiet:h.gear?.steps??1,veiled:h.hunt.cloaked||this.titans.aloft,hunted:h.hunted(log),holding:!this.rites.pick&&this.inputs.holding&&!this.mounts.aloft&&!h.trophy(log)});
    const giant=this.titans.step(log,jd,dt,{events:h.turn,dodging:h.dodging||this.leaps.clear,veiled:h.hunt.cloaked,sight:h.air.sight,holding:!this.rites.pick&&this.inputs.holding&&!this.mounts.aloft&&!h.trophy(log)&&!this.wild.target(log)});
    const law=this.cities.step(log,jd,dt,{events:h.turn,dodging:h.dodging,veiled:h.hunt.cloaked,holding:!this.rites.pick&&this.inputs.holding&&!this.mounts.aloft&&!h.trophy(log)});
    const foe=this.rivals.step(log,jd,dt,{events:h.turn,hunt:h.hunt,quiet:this.titans.aloft||h.trophy(log)!==undefined||!!this.clash.battle});
    const affected=h.hunt.tech.field.jammer&&log.exo&&h.hunt.world&&exoHuntBody(h.hunt.world);
    const jammed=!!affected&&scrambled(h.hunt.tech,log.exo!,affected.radius);
    const exile=this.banned.step(log,jd,dt,{events:h.turn,raised:raisedUnderOath(this.state.survivor),dodging:h.dodging||this.leaps.clear,veiled:h.hunt.cloaked||jammed,holding:!this.rites.pick&&this.inputs.holding&&!this.mounts.aloft&&!h.trophy(log),busy:h.hunted(log)||this.titans.aloft||this.mounts.aloft||!!this.cities.readout(log)?.inside||this.camps.talking||!!this.clash.scene(log)});
    const beast=this.mounts.step(log,jd,dt,{events:h.turn,veiled:h.hunt.cloaked,holding:!this.rites.pick&&this.inputs.holding&&!h.trophy(log),airborne:this.leaps.busy||!!this.leaps.landing});
    const dog=this.hounds.step(log,dt,{events:h.turn,state:h.hunt});
    const foeNow=this.banned.scene(log)?.foe,pair=this.party.step(log,dt,{events:h.turn,hunt:h.hunt,novice:h.outing.state.phase!=='done',apart:!!this.reserve.scene(log)||!!this.arena.scene(log)||!!this.homeland.scene(log)||!!this.clash.battle&&this.clash.battle.kind!=='hunt',duel:!!foeNow&&bannedFights(foeNow)});
    const prey=this.reserve.step(log,dt,{events:h.turn,dodging:h.dodging||this.leaps.clear,veiled:h.hunt.cloaked,holding:!this.rites.pick&&this.inputs.holding&&!this.mounts.aloft&&!h.trophy(log),heat:h.thermal,high:this.titans.aloft?99:this.leaps.high});
    const state=h.hunt.save,duel=this.arena.step(log,dt,{events:h.turn,dodging:h.dodging||this.leaps.clear,veiled:h.hunt.cloaked,health:state.health,full:h.fullHealth,high:this.leaps.high});
    const fight=this.clash.step(log,dt,{events:h.turn,dodging:h.dodging||this.leaps.clear,veiled:h.hunt.cloaked,holding:!this.rites.pick&&this.inputs.holding&&!this.mounts.aloft&&!h.trophy(log),health:state.health,takes:this.clash.battle?.kind==='hunt'?this.preyOf(exoWorldOf(log)!):0});
    if(this.arena.takeCare())h.rest(0);
    if(this.arena.result&&!this.pit){this.pit=true;this.refresh();}
    if(this.reserve.over&&!this.reserveEnd)this.reserveEnd=2.4;
    for(const t of [turn,giant,law,foe,exile,beast,dog,pair,prey,duel,fight,rite] as (WildTurn|null)[])if(t){
    h.tell(t.text,t.good);
    if(t.kits||t.charge)h.gain(t);
    if(t.good)void this.save();
    }
  }
  /** Plants, roofs and giants share one panel and one gesture. */
  private outdoors(log:SpaceLog,jd:number){
    const near=this.wild.readout(log,jd),titan=this.titans.readout(log),city=this.cities.readout(log);
    // From the air, only a city answers.
    if(!near)return city&&{snare:null,held:false,gather:null,hamlet:null,warning:'',titan:null,city};
    return {...near,titan,city,gather:near.gather??titan?.gather??city?.gather??null};
  }
  private camped(turn:CampTurn|null){
    if(!turn)return false;
    if(turn.rest)this.hunting.rest(turn.rest.kits);
    if(turn.text)this.hunting.tell(turn.text,turn.done);
    this.sound.toggled(turn.done);this.refresh();
    if(turn.done)void this.save();
    return true;
  }
  /** Rest at the hunter's own fire, a word at someone else's. False when there is none. */
  fire(){
    const log=this.bridge;
    if(!log?.exo?.onFoot||this.directory||this.framing)return false;
    return this.camped(this.camps.tend(log,missionJD(this.state),
      {hunted:this.hunting.hunted(log),veiled:this.hunting.veiled,whole:this.hunting.whole(campTuning.kits)}));
  }
  fireAnswer=(index:number)=>{this.camps.point(index);this.refresh();};
  fireConfirm=()=>{this.fire();};
  fireLeave=()=>{this.camps.close();this.refresh();};
  walkDeck(){
    if(!this.bridge||this.disposed||this.framing||this.chart||this.solarOpen||this.book||this.directory||
      this.duels.active||this.damage.work||!leaveHelm(this.state))return;
    this.deckNotice={until:this.state.time+6,text:'La relève tient le cap. Reviens à la table pour reprendre le pilotage.'};
    this.last=0;this.refresh();void this.save();
  }
  private get onDeck(){
    return this.active&&this.state.phase==='hangar'&&!this.disposed&&!this.busy&&!this.paused&&
      !this.framing&&!this.chart&&!this.solarOpen&&!this.book&&!this.directory&&!this.outfitting&&
      !this.rites.open&&!this.siege&&!this.hall&&!this.pit;
  }
  onHull(action:HullAction){
    if(!this.onDeck||!this.state.hullWalk)return;
    const exterior=!!this.state.hullWalk.dive;
    const text=hullAction(this.state,action,this.damage.clanPart,part=>this.damage.reinforceClan(part,exterior));
    if(!text)return;
    this.deckNotice={until:this.state.time+3,text};
    this.refresh();void this.save();
  }
  guideDeck(stop:Stop|null){
    if(!this.onDeck)return;
    this.deckNotice=undefined;
    if(!stop)this.deckGuide.stop();
    else if(!this.deckGuide.start(this.state,stop)){
      const air=this.state.shipLife;
      const text=wingGravity(this.state)!==undefined&&this.state.player.y>.1?'Regagne le sol avec C pour utiliser le guidage.':
        this.state.underway&&stop==='gate'?'Hangar isolé pendant la relève. Reprends le pilotage à la passerelle.':
        air?.cycle?'Le sas est en cours de manœuvre.':stop==='caisson'?'Décompresse le sas avant de sortir.':
        air?.pressure===0?'Reviens dans le sas et rétablis la pression.':'Passage bloqué. Rapproche-toi de la coursive.';
      this.deckNotice={until:this.state.time+5,text};
    }
    this.refresh();
  }
  aboard(action:DeckAction,id?:string){
    if(!this.onDeck)return;
    this.deckGuide.stop();
    const text=deckAction(this.state,this.hunting.hunt.save.takes,{
      blooded:this.canFitLauncher,whole:this.hunting.fitForDuty,rest:()=>this.hunting.sleepAboard(),
      treat:()=>this.hunting.refit('Soins du bord'),repair:()=>this.damage.reinforceClan(),
    },action,id);
    if(!text)return;
    this.deckNotice={until:this.state.time+5,text};
    if(action==='inscribe')this.sound.trophy();else this.sound.toggled(true);
    this.refresh();void this.save();
  }
  /** The forge works on the deck only. */
  equip(action:GearAction){
    if(!this.book||!this.gear.answer(action,this.state.phase==='hangar'||this.atForge))return;
    if(action.type==='forge')this.sound.trophy();else this.sound.toggled(false);
    this.refresh();void this.save();
  }
  /** Straps on another weapon. Never while something hunts back. */
  arm(slot:ArmSlot,id:string){
    const rack=this.onDeck&&serviceAt(this.state.player)==='armory';
    if(!this.book&&!rack)return;
    const log=this.bridge,busy=!!log?.exo&&(this.hunting.hunted(log)||this.hunting.away||this.titans.aloft||this.mounts.breaking);
    if(busy||!this.arsenal.choose(slot,id))return;
    this.hunting.kit=this.arsenal.kit;this.sound.toggled(true);this.refresh();
    void this.save();
  }
  private get workshop():Workshop{
    const s=this.state;
    if(s.phase==='hangar'&&!s.hullWalk&&!s.shipLife?.cycle){
      const service=serviceAt(s.player);
      if(service==='medical')return 'ship-medbay';
      if(service==='forge')return 'forge';
    }
    const log=s.phase==='space'&&this.bridge;
    if(s.provinces?.inside){
      const service=atRegionalService(s);
      return service==='clinic'?'clan-lodge':service==='forge'?'forge':'field';
    }
    if(s.civic?.inside){
      const service=pointHere(s.civic);
      return service==='medbay-service'?'clan-lodge':service==='forge-service'?'forge':'field';
    }
    const act=log&&this.homeland.readout(log)?.act;
    return act==='care'?'clan-lodge':act==='gear'?'forge':'field';
  }
  assist=(a:MedicalOrder)=>{
    const s=this.state;
    if(!this.book||this.disposed||this.busy||!s.survivor)return;
    const out=attend(s.survivor,this.hunting,a,this.workshop,missionJD(s));
    if(out.ok)void this.save();
    this.sound.toggled(out.ok);this.refresh();return out;
  };
  tailor=(order:TailorOrder)=>{
    const p=this.state.survivor;
    if(!this.book||this.disposed||this.busy||!p)return;
    const r=tailor(p,order,this.workshop);
    if(r.ok){this.hunting.updateMask();void this.save();}
    this.sound.toggled(r.ok);this.refresh();return r;
  };
  restoreMask=(revision:number)=>{
    const p=this.state.survivor;
    if(!this.book||this.disposed||this.busy||!p)return;
    const r=repairMask(p,revision,this.workshop);
    if(r.ok)void this.save();
    this.sound.toggled(r.ok);this.refresh();return r;
  };
  /** Another hunter takes the hunt over: same weapons, same honour, another body. */
  wear(id:string){
    if(!this.book||!this.hunters.choose(id))return;
    this.hunting.stature=hunterLook(id).height;this.hunting.updateMask();
    if(this.state.survivor)this.state.survivor.revision++;
    this.world.hunterId=id;this.banned.own=id;this.globalView?.wear(id);this.sound.toggled(true);this.refresh();void this.save();
  }
  private boards(log:SpaceLog){
    const e=log.exo!,b=log.interstellar&&starLanding(log.interstellar);
    return !!b&&!!e.ship&&rangeTo(e,e.ship,b.radius).distance<=BOARD_RANGE;
  }
  /** Only the pilot throws a challenge: a banished hunter waits, never ambushes. */
  challenge(){
    const log=this.bridge,f=log?.interstellar;
    if(!f||log.exo||log.interior||log.boarding||this.directory||!this.duels.challenge(f,this.damage.trim,this.hull.id))return;
    this.damage.work=null;
    this.refresh();
  }
  /** Harpoon or net of the ship, once a wreck has given them. */
  duelZoom(){this.duels.cycleOptics();this.refresh();}
  launch(kind:DuelSpecial){if(this.duels.active)this.launching=kind;}
  private duelStep(log:SpaceLog,dt:number){
    if(!this.duels.duel){this.duels.rest(dt);return;}
    const f=log.interstellar;
    if(!f||log.exo||log.interior||log.boarding){this.duels.reset();return;}
    const salvage=this.duels.step(f,{fire:this.inputs.firing,sweep:this.sweeping,harpoon:this.launching==='harpoon',net:this.launching==='net',flee:this.fleeing},dt,missionJD(this.state));
    this.sweeping=this.fleeing=false;this.launching=undefined;
    const {turn,duel}=this.duels;
    this.damage.hits(f,turn);if(duel)duel.trim=this.damage.trim;
    if(!salvage)return;
    const n=this.gear.salvage(salvage);
    this.duels.add(n?'Épave · '+n+' parts récupérées':'Paquetage plein');
    this.sound.trophy();this.refresh();void this.save();
  }
  /** Damaged drives: slower, and the nose leans towards the weaker side while they push. */
  private limp(c:Controls):Controls{
    const {thrust,pull}=this.damage.trim;
    return thrust===1?c:{...c,thrust,yaw:c.yaw+(c.forward>0||c.sprint?pull:0)};
  }
  /** Mends the worst part at rest, or the whole ship at a quay. */
  mend(){
    const log=this.bridge,f=log?.interstellar;
    if(!f||log.exo||log.interior||log.boarding||this.directory||this.duels.active)return;
    if(this.damage.start(f,this.gear.register.bag))this.refresh();
  }
  /** Which ship flies, what the guard has just stopped, and the work under way. */
  private damageStep(log:SpaceLog,speed:number,dt:number){
    const f=log.interstellar;
    if(!f||log.exo||log.interior||log.boarding)return;
    if(speed&&!f.leg&&!norm(f.velocity)&&f.warning.startsWith('Garde de sécurité'))
      this.damage.guard(speed,starInfo(f).system.suns.some(s=>f.warning.endsWith(s.name)));
    if(this.damage.step(f,dt,this.gear.register.bag,cost=>this.gear.trade(cost,{}))){this.refresh();void this.save();}
  }
  /** Rocks and signals around the ship. A duel keeps the trigger for itself. */
  private findStep(log:SpaceLog,dt:number){
    const f=log.interstellar;
    if(log.boarding)return;
    if(!f||log.exo||log.interior){this.finds.reset();return;}
    this.finds.hull=this.hull.id;
    if(this.finds.step(f,!this.state.underway&&!this.duels.duel&&this.inputs.firing,dt,bag=>this.gear.salvage(bag))){this.refresh();void this.save();}
    for(const k of this.finds.takeKnocks())this.damage.knock(f,k.at,k.speed);
  }
  /** What the ship can do beside a signal. False when nothing is in reach. */
  tend(){
    const log=this.bridge,f=log?.interstellar;
    return !!f&&!log.exo&&!log.interior&&!this.directory&&!this.duels.active&&this.finds.act(f);
  }
  /** The wide scan of the ship. Within range it also takes the close record of the world ahead. */
  private starNames?:ReturnType<typeof scanned>;
  sweepSpace(){
    const log=this.bridge,f=log?.interstellar;
    if(!log||log.exo||log.interior||log.boarding||log.berth||this.directory)return;
    if(this.duels.active){this.sweeping=true;return;}
    const now=this.state.time;
    if(this.sweptAt!==undefined&&now>=this.sweptAt&&now-this.sweptAt<driveTuning.scan.cooldownS*(f?this.damage.trim.scan:1))return;
    if(f){
      if(sweepSystem(log)===null){this.refresh();return;}
      if(this.finds.listen(f,missionJD(this.state)))f.warning='';
      const jd=missionJD(this.state),{target,range}=starInfo(f),seen=log.charts?.observations[target.id];
      if(range<=surveyRange(target)&&(seen===undefined||log.charts?.contract?.object===target.id&&!log.charts.contract.sampled))logAction(log,'scan',jd);
    }
    this.sweptAt=now;this.starNames=scanned(log);this.sound.scan(false);
    this.refresh();if(f)void this.save();
  }
  /** The element that carries the names of the worlds over the glass. */
  marks=(host:HTMLElement|null)=>{this.glass?.dispose();this.glass=host?new SpaceMarks(host):undefined;};
  private sweptAt?:number;
  private glass?:SpaceMarks;
  useFreight(){
    const log=this.bridge;
    if(log&&!this.paused&&!this.directory&&!this.duels.active&&redeemFreight(log)){
      this.refresh();void this.save();
    }
  }
  stellar(action:StarAction|'scan'|'job'|'abandon'){
    const log=this.bridge,f=log?.interstellar;
    if(!log||!f||log.exo||log.interior||log.boarding||this.directory)return;
    // The same scanner pierces a veil during a duel.
    if(action==='scan'&&this.duels.active){this.sweeping=true;return;}
    if(action==='scan'||action==='job'||action==='abandon')logAction(log,action,missionJD(this.state));
    else{
      // The drive locks on the world under the nose, then leads there by itself.
      if(action==='boost'&&f.mode==='coast'){const seen=outlook(log,missionJD(this.state))?.sight;if(seen)starTarget(f,seen.id);}
      // Breaking off always works, even when a world ahead holds the great drive back.
      if(action==='boost'&&this.duels.active){this.fleeing=true;if(!starCommand(f,action))f.warning='';}
      else starCommand(f,action);
    }
    this.refresh();void this.save();
  }
  stellarTarget(id:string){
    if(this.bridge?.exo||this.bridge?.interior||this.bridge?.boarding)return;
    const f=this.bridge?.interstellar;
    if(f&&starTarget(f,id)){this.refresh();void this.save();}
  }
  private get manualPlan(){
    const s=this.state,site=siteFor(s);
    return s.insertion==='ship'&&destination(s)==='earth'&&!site.fictional&&!skiffOnly(site.id)&&s.phase!=='orbit';
  }
  guidedMode(){
    if(!this.canPlan||!this.manualPlan)return;
    this.guided=!this.guided;this.refresh();
  }
  equipment(){
    if(!this.outfitting&&(this.busy||this.framing||this.paused||this.chart||
      !this.globeFlight&&(!this.active||this.state.phase!=='hangar')))return;
    this.outfitting=!this.outfitting;this.last=0;this.refresh();
  }
  fieldTarget(p:{lat:number;lon:number}){
    if(!this.outfitting||!this.globeFlight)return;
    setFlightTarget(this.globeFlight,p);
    if(this.globeFlight.manual)this.globeFlight.auto=false;
    this.equipment();this.rememberFlight();
  }
  private get bridge(){
    if(this.state.phase==='space'&&this.active&&!this.globeFlight&&!this.paused&&!this.busy)return this.state.space;
  }
  drive(action:Drive|'cell'){
    const log=this.bridge;
    if(!log||log.berth||log.interior||log.exo||log.boarding)return;
    if(action==='cell'){
      const v=log.interstellar??log.voyage,charge=v?.charge??log.reserve??100;
      if(log.interstellar?.leg||log.voyage?.jump||charge>=100||!consumeCell())return;
      if(v)v.charge=Math.min(100,charge+45);else log.reserve=Math.min(100,charge+45);
    }else if(action==='boost'&&log.interstellar)this.stellar('boost');
    else if(log.interstellar){
      if(action==='system'||action==='local')this.stellar('return');else this.stellar(action);
      return;
    }else{
      const jd=missionJD(this.state),seen=action==='boost'?outlook(log,jd)?.sight:null;
      if(seen)selectStar(log,seen.id);
      drive(log,action,jd);
    }
    this.refresh();void this.save();
  }
  jumpTarget(id:string){
    const log=this.bridge;
    if(log&&selectStar(log,id)){this.refresh();void this.save();}
  }
  survey(action:SurveyAction){
    const log=this.bridge;
    if(!log||log.voyage||log.body||log.berth)return;
    surveyCommand(log,action);this.refresh();void this.save();
  }
  private get unplanned(){
    return !this.started&&!this.planned&&this.state.phase==='hangar'&&destination(this.state)==='earth';
  }
  private solar?:SolarView;
  private transit?:TransitView;
  private sound=new AudioScene();
  private audible=false;
  private quality=readQuality();
  private selectedGround=false;
  private mapsLastUsed=0;
  private counter=false;
  private measureStart=0;
  private frames=0;
  private spaceView?:SpaceView;
  private returningToSpace=false;
  private globeFlight?:PlanetFlight;
  private globalView?:PlanetView;
  private flightSavedAt=0;
  private flightWarning=false;
  private flightBackup?:PlanetFlight;
  private flightCabinet?:FieldOwner;
  private flightNotice?:{until:number;text:string};
  private get flightOwner(){return this.state.space?.order==='surface'?this.state.survivor:this.flightCabinet;}
  private restoreFreeFlight(){
    this.flightCabinet=undefined;
    this.flightBackup=restoreFlight(this.hull,v=>{this.flightCabinet=localOwner(v);});
  }
  private chart=false;
  private ecology?:PlanetEcology;
  private sight:EcologySight|null=null;
  private scanTime=0;
  private scanResult='';
  private miningMessage='';
  private miningUntil=0;
  private toPrint=false;
  private journal=restoreJournal();
  private recordWarning=false;
  private journalOpen=false;
  private fps=0;
  private framing?:SpeeState;
  private shutter=false;
  private photoStatus='';

  setQuality(mode:Quality) {
    this.quality=mode;
    earthBudget.quality(mode==='eco');
    this.world.quality(mode);
    this.globalView?.quality(mode);
    keepQuality(mode);
    this.refresh();
  }
  metrics() {this.counter=!this.counter;this.refresh();}
  photo() {
    if(this.siege||this.table||this.paused||this.busy||this.chart||this.onGlobe||(!this.globeFlight&&!['foot','hangar','flight'].includes(this.state.phase))) return;
    if(this.framing) this.framing=undefined;
    else {
      this.framing=structuredClone(this.state);
      const f=this.globeFlight;
      if(f)Object.assign(this.framing,{yaw:f.heading,pitch:f.pitch,third:f.third});
    }
    this.photoStatus='';this.shutter=false;
    this.sound.mute();
    this.last=0;this.refresh();
  }
  shoot() {
    if(!this.framing||this.shutter||this.photoStatus==='Développement…') return;
    this.shutter=true;
    this.photoStatus='Développement…';
  }
  private expose(frame:SpeeState){
    if(!this.shutter)return;
    this.shutter=false;
    const flight=this.globeFlight;
    if(flight){
      const entry=fieldRecord(flight,'photo',null);
      entry.heading=frame.yaw;
      this.record(entry,true);
    }
    void exportPhoto(this.world.renderer.domElement,flight?{lat:flight.lat,lon:flight.lon}:siteFor(this.state),
      flight?.jd??missionJD(this.state)).then(()=>{
      if(this.framing===frame)this.photoStatus='Photo exportée';
    },()=>{
      if(this.framing===frame)this.photoStatus='Export impossible';
    });
  }
  // Choose a departure slot from the simulated forecast. Previewing a
  // forecast never advances the physical clock or consumes the EVA reserve.
  departAt(jd:number) {
    if(!this.canPlan||!Number.isFinite(jd)||jd<2451544.5||jd>=2469807.5) return;
    this.state.epoch=jd-this.state.physical/86400;
    this.refresh();
    if(this.started) void this.save();
  }
  recommend(site:Site) {
    if(!this.paused||this.busy||this.problem||!this.canPlan||this.state.location!=='earth') return;
    this.solarOpen=false;
    this.select(site);
    this.resume();
    if(this.started) void this.save();
  }

  audio() {
    this.audible=!this.audible;
    if(this.audible) this.sound.unlock();else this.sound.mute();
    this.refresh();
  }
  orbitLegend=(layer:HTMLDivElement|null)=>{this.world.orbit.legend(layer);};
  private get globeView() {return destination(this.state)==='earth'?this.world.orbit:this.world.other;}
  plot(id:string){
    const s=this.state;
    if(!this.solarOpen||!this.canPlan||s.location!=='earth'||!Object.hasOwn(BODY,id)||s.phase==='orbit')return;
    this.system(false);
    if(destination(s)!=='earth')this.select(MONACO);
    if(!pilotSpace(s,'carrier',this.pin))return;
    selectStar(s.space!,id);
    this.active=this.started=true;this.last=0;this.refresh();void this.save();
  }
  prepare(id:string) {
    if(!this.solarOpen||!this.canPlan||this.state.location!=='earth') return;
    if(id!=='earth'&&!WORLD_SITES.some(site=>site.bodyId===id)) return;
    const departure=missionJD(this.state);
    const arrival=id==='earth'?departure:departure+course('earth',id,departure).duration/86400;
    const site=destination(this.state)===id?siteFor(this.state):id==='earth'?MONACO:
      WORLD_SITES.find(s=>s.bodyId===id&&surfaceSun(s,arrival).y>.1)??WORLD_SITES.find(s=>s.bodyId===id);
    if(!site) return;
    this.system(false);
    this.select(site);
  }
  private solarOpen=false;
  private date=0;
  private speed=0;
  private from='earth';

  system(enabled:boolean) {
    if(this.paused||!this.onGlobe) return;
    if(enabled) {
      this.solar??=new SolarView(this.world.renderer,()=>this.refresh());
      this.date=missionJD(this.state);
    }
    this.solarOpen=enabled;
    this.speed=0;
    this.refresh();
  }
  planet(id:string) {
    if(id==='home') this.solar?.home();
    else this.solar?.focus(id);
    this.refresh();
  }
  reference(id:string) { if(Object.hasOwn(BODY,id)) this.from=id; this.refresh(); }
  setSpeed(days:number) { if(Number.isFinite(days)) this.speed=clamp(days,-365,365); this.refresh(); }
  preview(date?:Date) {
    if(date&&!Number.isFinite(date.getTime())) return;
    this.date=date?clamp(julianDay(date),2451544.5,2469807.49999):missionJD(this.state);
    this.setSpeed(0);
  }
  schedule() {
    if(!this.solarOpen||!this.canPlan) return;
    const epoch=this.date-this.state.physical/86400;
    if(epoch<2378497||epoch>2469808) return;
    this.state.epoch=epoch;
    this.system(false);
    if(this.started) void this.save();
  }
  stop(index:number) {
    if(!this.active||this.paused||this.busy||this.framing||!selectStop(this.state,index)) return;
    this.refresh();void this.save();
  }
  plan(mode:Insertion) {
    if(skiffOnly(this.state.siteId)&&mode!=='ship') return;
    if(this.canPlan&&(destination(this.state)==='earth'||!allowedInsertion(destination(this.state),mode))){
      this.planned=true;
      this.state.insertion=mode;
      if(this.state.space)this.state.space.free=false;
    }
    this.refresh();
  }
  realtime() {
    this.state.realtime=!this.state.realtime;this.state.fast=false;
    this.refresh();
  }

  private connectPersonal(){
    this.hunting.kit=this.arsenal.kit;this.hunting.gear=this.gear.effects;this.hunting.rites=this.rites;
    this.rites.bind(()=>this.state.provinces?.tool);this.toolNotice='';
    this.damage.say=this.duels.tell;
    this.climate.say=(text,good)=>this.hunting.tell(text,good);
    this.hunting.among=air=>this.dated.shade(air);
    this.world.hunterId=this.hunters.id;this.banned.own=this.hunters.id;this.banned.wrecked=w=>beaten(this.duels.register,w);this.duels.gone=this.banned.fell;
    this.banned.outcast=()=>!!this.hearings.register.exile;this.banned.sought=this.mandates.seeks;this.mandates.met=()=>this.banned.register;
    this.banned.chased=()=>pursued(this.hearings.register,this.hunting.hunt.save,mandateTuning.law.after);
    this.banned.verdict=(what,w)=>{if(what==='law')this.hearings.register=faced(this.hearings.register);else this.mandates.settle(w,what==='bound');};
  }
  private personal!:PersonalShelf;
  get recordsWarning(){return this.personal.warning;}
  private openPersonal(s:SpeeState,local:boolean) {
    // Older imports may predate the slot field. Copies have never owned the
    // old browser keys, including after closing before their first save.
    const legacy=local&&!this.store.slotId.startsWith('copy-')?oldRecords():null;
    const shelf=this.personal=new PersonalShelf(s,legacy);
    this.hunting=new ExoHuntSession(shelf,new ExoBodySession(legacy));
    const merit=trailStanding();
    this.hunting.earnedAbroad=()=>merit(this.state?.provinces?.trails);
    this.ruins=new ExoRuinSession(shelf);
    this.camps=new ExoCampSession(this.gear,shelf);
    this.missions=new ExoMissionSession(this.gear,shelf);
    this.climate=new ExoClimateSession(shelf);
    this.dated=new ExoEventSession(shelf);
    this.wrath=new ExoWrathSession(shelf);
    this.arsenal=new ArsenalSession(shelf);
    this.wild=new ExoWildSession(shelf);
    this.rivals=new ExoRivalSession(shelf);
    this.titans=new ExoTitanSession(shelf);
    this.party=new ExoPartySession(shelf);
    this.cities=new ExoCitySession(shelf);
    this.duels=new StarDuelSession(shelf);
    this.finds=new SpaceFindSession(shelf);
    this.banned=new ExoBannedSession(shelf);
    this.calls=new CallSlot(shelf);
    this.hearings=new HearingSlot(shelf);
    this.mandates=new ExoMandateSession(this.gear,shelf);
    this.rites=new ExoRitesSession(shelf);
    this.clash=new ExoWarSession(shelf);
    this.arena=new ExoArenaSession(shelf);
  }
  /** Pause publishes a frame before its asynchronous save. Read the actual
   * registers when exporting, even if a disk write has just been refused. */
  forArchive(){
    if(this.state.phase!=='space'||!this.state.space?.exo?.onFoot)this.rites.unload();
    const writes=[
      this.arena.persist(),
      this.hunting.persist(),this.ruins.persist(),this.camps.persist(),this.missions.persist(),
      this.climate.persist(),this.dated.persist(),this.wrath.persist(),this.wild.persist(),
      this.rivals.persist(),this.titans.persist(),this.party.persist(),this.cities.persist(),
      this.duels.persist(),this.finds.persist(),this.banned.persist(),this.calls.persist(),
      this.hearings.persist(),this.mandates.persist(),this.rites.persist(),this.clash.persist(),
    ];
    this.personal.check();
    if(writes.some(ok=>ok===false))throw new Error('Un registre de chasse ne peut pas être enregistré. La version précédente est conservée.');
    return this.state;
  }

  constructor(canvas:HTMLCanvasElement,private state:SpeeState,readonly store:SpeeStore,
    private publish:(f:Frame)=>void,private fail:(cause:unknown)=>void,initialError:string,private mapWarning='',
    private readonly selectedShipId?:string) {
    prepareHangarHull(state,selectedShipId);
    this.duty.bind(state);
    this.openPersonal(state,store.revision>0);
    bindSurvivor(state,this.hunting,this.gear,this.hunters,store.revision>0);
    this.damage.bind(state,store.revision>0);this.arena.bind(state);this.reserve.bind(state,store.revision>0);
    this.mounts.bind(state,store.revision>0);this.hounds.bind(state,store.revision>0);
    this.savedAt=state.time;
    this.pin=siteFor(state);
    this.started=store.revision>0;
    if(state.phase==='hangar'&&this.reserve.report)this.hall={report:this.reserve.report,refusal:''};
    this.active=!!state.pursuit?.receipt||!!state.pursuit?.field||!!state.civic?.inside||!!state.provinces?.inside||!!state.underway||!!state.shipLife?.cycle||state.shipLife?.pressure===0||!!(state.space?.free&&(state.space.body||state.space.voyage));
    this.prepareSite();
    this.world=new World(canvas,state,point=>{
      const id=destination(this.state);
      if(id!=='earth') {
        const marker=WORLD_SITES.find(s=>s.bodyId===id&&point.lat===s.lat&&point.lon===s.lon);
        if(marker&&this.canPlan) this.select(marker);else this.probe(point);
        return;
      }
      // Orbit.pick already tests the visible, labelled markers in screen pixels.
      if(this.canPlan&&'id' in point)this.select(point.id===VIADUCT.id?VIADUCT:point as Site);
      else this.probe(point);
    });
    this.connectPersonal();
    startEarthSources(this.quality==='eco');
    this.world.quality(this.quality);
    this.restoreFreeFlight();
    if(destination(state)!=='earth'||state.phase==='space') this.home();
    this.inputs=new Inputs(canvas,this.command);
    const options={signal:this.events.signal};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();},options);
    window.addEventListener('blur',()=>this.pause(),options);
    window.addEventListener('pagehide',()=>this.pause(),options);
    window.addEventListener('keydown',e=>{
      if(this.paused||this.busy||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement) return;
      if(this.siege||this.table||this.book||this.bridge?.interior||this.bridge?.boarding)return;
      if(!e.repeat&&!this.directory&&!this.outfitting&&!this.framing){
        if(this.state.bay?.trial&&this.onDeck&&/^Digit[1-4]$/.test(e.code)){
          e.preventDefault();this.trial(moves[Number(e.code[5])-1]);return;
        }
        if(this.bridge?.exo?.onFoot&&!this.bridge.exo.underground&&e.code==='Backspace'){
          e.preventDefault();this.exo('backfill');return;
        }
        if(this.bridge?.exo?.underground&&(e.code==='KeyI'||e.code==='Backspace')){
          e.preventDefault();
          this.exo(e.code==='KeyI'?'carve':'collapse');return;
        }
        if((e.code==='KeyO'||e.code==='KeyL')&&this.state.phase==='foot'&&!this.globeFlight&&destination(this.state)!=='earth'){
          this.mine(e.code==='KeyO'?'carve':'collapse');return;
        }
      }
      if(this.bridge?.exo)return;
      if(e.code==='KeyI'&&this.bridge?.interstellar?.mode==='docked'&&!this.directory&&!e.repeat){
        this.station('enter');return;
      }
      if(e.code==='KeyO'&&this.bridge?.interstellar&&!this.directory&&!e.repeat){this.mend();return;}
      if(e.code==='Digit1'&&!e.repeat&&!this.directory&&this.plateOrbit()){
        this.directoryMode('sites');return;
      }
      if(e.code==='KeyY'&&!e.repeat){
        this.directoryMode(this.directory?null:this.bridge?'galaxy':'earth');
        return;
      }
      if(this.directory)return;
      if(e.code==='KeyU'&&!e.repeat){
        if(this.bridge)this.command('dock');else this.equipment();
        return;
      }
      if(this.outfitting)return;
      if(e.code==='KeyJ'&&this.state.hullWalk&&!e.repeat){this.onHull('dive');return;}
      if(e.code==='KeyJ'&&!e.repeat&&this.state.phase==='foot'&&!this.globeFlight&&destination(this.state)!=='earth'){
        this.mine('tunnel');return;
      }
      if(this.bridge&&!e.repeat){
        if(e.code==='KeyJ')this.drive('jump');
        if(e.code==='KeyT')this.starJump();
        if(e.code==='KeyK')this.drive('system');
        if(e.code==='KeyL'){if(this.bridge.interstellar)this.stellar('scan');else this.survey('scan');}
      }
      if(e.code==='KeyI'&&!e.repeat) {this.photo();return;}
      if(this.globeFlight) {
        if(!this.framing&&!this.chart&&!e.repeat){
          if(this.globeFlight.onFoot&&this.duty.engaged&&/^Digit[1-9]$/.test(e.code)){
            e.preventDefault();this.dutyAction(Number(e.code[5])-1);return;
          }
          if(e.code==='Digit1')this.planetAction('pod');
          if(e.code==='Digit2')this.planetAction('drop');
          if(e.code==='Digit3')this.planetAction('ship');
          if(e.code==='Digit4')this.planetAction('spear');
          if(e.code==='KeyJ')this.planetAction('day');
          if(e.code==='KeyO')this.planetAction('operation');
          if(e.code==='KeyL')this.planetAction('scan');
          if(e.code==='KeyK')this.showJournal();
        }
        return;
      }
      if(!this.onGlobe) return;
      if(['+','=','-'].includes(e.key)) { e.preventDefault();this.zoom(e.key==='-'?1.23:.81); }
    },options);
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      this.pause();
      this.fail(new Error('Le contexte 3D a été perdu. Rouvre SPEE pour reprendre au dernier point enregistré.'));
    },options);
    this.problem=initialError;
    this.paused=!!initialError;
    this.refresh();
    this.raf=requestAnimationFrame(this.tick);
  }

  private get onGlobe() {return !this.globeFlight&&(!this.active||this.state.phase==='orbit');}

  // Survey flight owns a separate bookmark. Looking around the planet
  // cannot advance an active campaign sortie or relocate its parked ship.
  private record(entry:FieldRecord,afterDraw=false){
    // Commit a fix before the next animation frame. A pause or closing the
    // tab between scanning and drawing must never erase the observation.
    this.toPrint=!afterDraw;
    if(afterDraw)entry.photo=framePrint(this.world.renderer.domElement);
    this.journal=archiveEntries([entry,...this.journal]);
    this.recordWarning=!persistJournal(this.journal);
  }
  showJournal(){
    if(!this.globeFlight||this.framing||this.chart)return;
    this.journalOpen=true;
    this.pause();
  }
  guideToRecord(index:number){
    const s=this.globeFlight,point=this.journal[index];
    if(!s||s.onFoot||s.drop||s.operation&&s.operation.phase!=='complete'||!point||!this.paused)return;
    setFlightTarget(s,{lat:point.lat,lon:point.lon});
    this.rememberFlight();
    this.resume();
  }
  private rememberFlight(){
    const flight=this.globeFlight;
    if(!flight)return;
    this.flightSavedAt=flight.time;
    if(this.register.trip)this.keepField();
    const faunaSaved=this.ecology?.save()??true;
    if(this.state.space?.order==='surface'){
      const copy=stableState(flight,this.hull);
      this.flightWarning=!copy||!faunaSaved;
      if(copy){
        this.state.sortie=structuredClone(copy);
        if(!this.disposed)void this.save();
      }
      return;
    }
    this.flightWarning=!saveFlight(flight,this.hull,this.flightCabinet)||!faunaSaved;
    this.flightBackup=structuredClone(stableState(flight,this.hull)??flight);
    if(this.duty.active&&!this.disposed)void this.save();
  }
  private enterSurface(controls?:ReturnType<Inputs['read']>){
    const log=this.state.space,h=log?.skiff;
    if(!h||log?.order!=='surface')return;
    const saved=this.state.sortie;
    const flight=saved?structuredClone(saved):enterAtmosphere(h,missionJD(this.state),log.boost,this.state.third);
    if(!saved&&log.cuts)flight.cuts=log.cuts;
    setCuts(flight.cuts);
    delete log.cuts;
    if(saved)rebasePlanetFlight(flight,this.hull);
    else{
      if(log.target)flight.target={...log.target};
      if(h.up>=0)flightAction(flight,'descend',this.hull);
      if(this.state.realtime&&!log.boost)flight.fast=0;
      if(controls&&this.accumulator>0)stepFlight(flight,controls,this.accumulator,false,this.register,this.hull);
      this.accumulator=0;
    }
    this.startFlight(flight);
  }
  openPlanet(restore=false,closeUp=false){
    if(!this.onGlobe||this.solarOpen||this.paused||this.busy||destination(this.state)!=='earth'||this.state.space?.body)return;
    if(this.state.phase==='space')return;
    const point=this.snapshot().position;
    const orbit=closeUp?surfacePoint(point.lat,point.lon).height+clamp(this.world.orbit.altitude,150,2500):
      this.active&&this.state.phase==='orbit'?this.state.orbitHeight:undefined;
    const flight=restore&&this.flightBackup?structuredClone(this.flightBackup):newFlight(point,missionJD(this.state),orbit);
    if(!restore||!this.flightBackup){flight.manual=true;this.flightCabinet=undefined;}
    this.startFlight(flight);
  }
  private ensurePlanetView(){
    if(!this.globalView){
      this.globalView=new PlanetView(this.world.renderer,this.world.orbit.bayMaps,this.world.hull,this.globeFlight&&this.flightOwner?.hunter||this.hunters.id);
      this.globalView.quality(this.quality);
    }
    return this.globalView;
  }
  private startFlight(flight:PlanetFlight){
    setCuts(flight.cuts);
    this.globalView?.invalidateTerrain();
    this.ecology=new PlanetEcology();
    this.sight=null;this.scanTime=0;this.journalOpen=false;
    this.globeFlight=flight;this.flightNotice=undefined;
    if(this.state.space?.order!=='surface')this.flightCabinet??=flightOwner(this.hunters.id,!flight.onFoot||flight.mask);
    const owner=this.flightOwner;
    if(flight.release==='spear'&&!hasLauncher(this.state,owner?.hunter))delete flight.release;
    if(owner){syncTerrestrial(flight,owner.mask);this.globalView?.wear(owner.hunter);}
    this.returningToSpace=false;
    if(this.state.space?.order!=='surface'){this.spaceView?.dispose();this.spaceView=undefined;}
    this.chart=false;
    this.sound.mute();
    this.rememberFlight();
    this.last=0;this.refresh();
  }
  private fieldProgress(flight:PlanetFlight,before:boolean,dt:number){
    if(this.duty.active){
      this.duty.step(this.state,flight,before,dt,this.hull);this.reportDuty();
      return;
    }
    if(!this.register.trip)return;
    const report=advanceRegister(this.register,flightFrame(flight,0),before,dt);
    if(report){this.scanResult=report;this.scanTime=1.5;this.keepField();}
  }
  planetAction(action:FlightAction|'day'|'chart'|'scan'|'drop-mask'){
    const state=this.globeFlight;
    if(!state||this.paused)return;
    if(state.onFoot&&this.duty.engaged){
      if(this.duty.captive&&(['cloak','mask','drop-mask'].includes(action)||this.duty.impounded&&['thermal','scan'].includes(action))||
        action==='cloak'&&this.duty.challenging||action==='fast'||action==='operation'||
        (this.duty.captive||this.duty.record.field.active?.view.hunt?.phase==='duel')&&['interact','guide','recall'].includes(action)){
        this.flightNotice={until:state.time+2.6,text:this.duty.captive?'Matériel sous scellés dans la base.':action==='cloak'?'Camouflage indisponible sur cette portion.':'Sortez de la piste ou terminez la rencontre.'};
        this.refresh();return;
      }
    }
    if(state.drop&&!state.onFoot&&['chart','scan','day','drop-mask'].includes(action))return;
    const owner=this.flightOwner;
    if(action==='spear'&&!hasLauncher(this.state,owner?.hunter)){
      if(!state.onFoot&&!state.drop&&!this.chart){
        this.flightNotice={until:state.time+3.4,text:'Drop Spear · Module orbital à monter à la forge du bord au rang Blooded.'};
        this.refresh();
      }
      return;
    }
    if(action==='drop-mask'||action==='mask'&&state.onFoot&&owner){
      if(this.chart||!owner||!state.onFoot)return;
      const r=terrestrialOrder(state,owner.mask,action==='drop-mask');
      this.flightNotice=r.ok?undefined:{until:state.time+2.4,text:r.text};
      this.sound.toggled(r.ok);this.refresh();return;
    }
    if(state.onFoot&&owner?.mask.unit?.operation&&action!=='view'&&action!=='turn')return;
    if(['back','brake','descend','ascend','operation','interact','guide','ship','pod','drop','spear'].includes(action))this.returningToSpace=false;
    if(action==='chart'){
      if(!state.onFoot)this.chart=!this.chart;
      this.last=0;
    }else if(!this.chart){
      const before=state.operation?.phase,wasOnFoot=state.onFoot;
      if(action==='day'){dayFlight(state);this.sight=null;}
      else if(action==='scan'){
        if(state.recall||state.deck==='tunnel'||state.deck==='train'||!state.mask||state.charge<SCAN_COST||this.scanTime>0)return;
        const wait=waitAtRefuge(this.register,state);
        if(wait){this.scanResult=wait;this.scanTime=1.5;this.keepField();this.rememberFlight();this.refresh();return;}
        const marked=inspectMark(this.register,flightFrame(state,0));
        if(marked)this.keepField();
        if(!observeFlight(state)){
          state.charge-=SCAN_COST;
          if(state.charge<=0)state.thermal=state.cloak=false;
        }
      } else flightAction(state,action,this.hull,hasLauncher(this.state,owner?.hunter));
      if(!wasOnFoot&&state.onFoot&&owner)syncTerrestrial(state,owner.mask);
      if(wasOnFoot&&!state.onFoot)this.fieldProgress(state,true,1/60);
      const post=before==='survey'&&flightInfo(state,this.hull).operation.phase==='return';
      if(post||action==='scan'){
        this.scanTime=1.5;
        const entry=fieldRecord(state,post?'survey':'scan',this.sight);
        const field=this.register.trip?.order&&!this.register.trip.scanned?fieldReading(this.register,flightFrame(state,0))?.objective:undefined;
        this.scanResult=field||(this.register.trip?.scanned&&activeSite(this.register)&&state.onFoot?
          'Relevé mémorisé · Regagnez la coque':entry.label);
        this.record(entry);
        if(this.audible)this.sound.scan(post);
      }
      if(!state.mask||action==='thermal'||action==='turn')this.sight=null;
    }
    this.rememberFlight();this.refresh();
  }
  planetTarget(point:{lat:number;lon:number}){
    if(!this.chart||!this.globeFlight||this.paused)return;
    setFlightTarget(this.globeFlight,point);
    if(this.globeFlight.manual)this.globeFlight.auto=false;
    this.planetAction('chart');
  }
  closePlanet(transfer=false,crossing=false){
    const flight=this.globeFlight;
    if(!flight)return;
    const log=this.state.space,skiff=log?.skiff;
    const linked=log?.order==='surface'&&!!skiff;
    if(linked){
      if(flight.onFoot||flight.landing||flight.recall||flight.drop||transfer)return;
      if(flight.altitude<120000){
        this.paused=this.chart=false;
        if(flight.assist!=='ascend')flightAction(flight,'ascend',this.hull);
        this.returningToSpace=true;
        this.rememberFlight();this.last=0;this.refresh();return;
      }
      Object.assign(skiff,leaveAtmosphere(flight));
      if(!crossing)skiff.up=Math.max(0,skiff.up);
      this.state.third=flight.third;
      this.state.physical+=Math.max(0,(flight.jd-missionJD(this.state))*86400);
      if(flight.cuts)log.cuts=flight.cuts;
      delete this.state.sortie;
      log.order='manual';log.target=flight.target?{lat:flight.target.lat,lon:flight.target.lon}:null;log.boost=flight.fast===3;
      this.returningToSpace=false;
    }
    const point={lat:flight.lat,lon:flight.lon,altitude:0};
    const next=transfer&&!flight.drop&&!flight.recall&&!flightInfo(flight,this.hull).water?planetarySite(point):undefined;
    const wasOrbit=this.active&&this.state.phase==='orbit';
    if(transfer&&(!next||this.state.visited||!['hangar','cockpit','orbit'].includes(this.state.phase)))return;
    if(!linked)this.rememberFlight();
    this.ecology=undefined;this.sight=null;this.toPrint=false;
    setCuts();
    if(!linked){closePlanetDEM();selectScans(null);leaveEarthFlight();}
    if(this.flightBackup)rebasePlanetFlight(this.flightBackup,this.hull);
    this.globeFlight=undefined;this.chart=false;
    if(!linked){this.globalView?.dispose();this.globalView=undefined;}
    this.paused=false;this.last=0;
    this.sound.mute();
    if(linked){this.refresh();void this.save();return;}
    if(next){
      const epoch=flight.jd-this.state.physical/86400;
      if(epoch>=2378497&&epoch<=2469808)this.state.epoch=epoch;
      this.select(next);
      if(this.started)void this.save();
    }else if(!wasOrbit&&this.canPlan)this.probe(point);
    else this.refresh();
  }
  private get probing() {
    const site=siteFor(this.state);
    return this.pin.lat!==site.lat||this.pin.lon!==site.lon;
  }
  private get canPlan() {return this.onGlobe&&!this.state.visited&&['hangar','cockpit','orbit'].includes(this.state.phase);}
  snapshot() {
    const s=this.state, site=siteFor(s), m=this.world.ground;
    const id=bodyId(site), earth=id==='earth';
    const dest=target(s,m), p=isOutside(s)?s.player:s.ship;
    const origin=s.phase==='flight'?s.ship:s.player;
    const dx=dest?dest.x-origin.x:0,dz=dest?dest.z-origin.z:0;
    const arc=trajectory(s);
    const bridge=m?.bridge??null;
    const spatial=s.phase==='space'&&s.space?helm(s.space):null;
    const pos=this.onGlobe?bridge&&!this.probing&&!spatial?sitePosition(site,bridge.pad):this.pin:spatial??arc?.point??sitePosition(site,p);
    const jd=missionJD(s);
    const relief=!earth?undefined:this.onGlobe?createElevation(site):m?.elevation;
    const altitude=p.y+(relief?.originMSL??0);
    const solar=this.solarOpen&&this.solar?{id:this.solar.target,orbiter:this.solar.orbiter,from:this.from,jd:this.date,
      speed:this.speed,scale:this.solar.scale,distance:this.solar.distance,close:this.solar.inspecting}:null;
    const osm=earth&&hasOSM(site);
    const probe=this.onGlobe&&this.probing?(earth?nearest(this.pin):worldSite(id,this.pin.lat,this.pin.lon)):null;
    const clues=s.phase==='foot'&&earth&&!osm&&m?trail(m):[];
    const cue=s.wildlife&&s.phase==='foot'&&m?wildlifeCue(s,m):null;
    const path=bridge&&s.phase==='foot'?crossingPath(s,bridge):undefined;
    const route=path??(s.walkFrom>=0?walkingRoute(s.walkFrom,s.waypoint):undefined);
    const remaining=path?crossingDistance(path,s.pathIndex,s.player):route?walkGuide(route,s.player)?.remaining:undefined;
    const level:'upper'|'lower'|undefined=path&&bridge?(bridge.onDeck(p.x,p.z,p.y)?'upper':'lower'):undefined;
    const objective=bridge?bridgeObjective(s):undefined;
    const rescue=rescueBlock(s,m);
    // Expensive clearance probes run only on a deliberate pilot request.
    const pickup=rescue&&s.phase==='foot'?this.pickup:undefined;
    const pickupRange=pickup?Math.hypot(pickup.x-p.x,pickup.z-p.z):0;
    const pickupBearing=pickup?Math.round((Math.atan2(pickup.x-p.x,p.z-pickup.z)*180/Math.PI+360)%360):0;
    const districts=m?.districts??[];
    const district=districts.length?m?.districtAt(p.x,p.z):undefined;
    const flight=this.globeFlight;
    const info=flight?flightInfo(flight,this.hull):null;
    const planet=flight&&info?{
      duty:this.duty.reading(flight),launcher:hasLauncher(s,this.flightOwner?.hunter),
      visor:flight.onFoot&&this.flightOwner?terrestrialInfo(flight,this.flightOwner.mask):undefined,
      visorNote:this.flightNotice&&this.flightNotice.until>flight.time?this.flightNotice.text:undefined,
      linked:s.space?.order==='surface',returning:this.returningToSpace,state:structuredClone(flight),info,warning:this.flightWarning,chart:this.chart,
      sight:flight.mask?this.sight:null,scanTime:this.scanTime,scanResult:this.scanResult,
      biosphere:flight.mask&&flight.charge?this.ecology?.summary??null:null,
      journal:this.paused?this.journal:[],journalOpen:this.journalOpen,recordCount:this.journal.length,recordWarning:this.recordWarning,
      canTransfer:!flight.drop&&!flight.release&&flight.deck!=='tunnel'&&flight.deck!=='train'&&!info.recall.active&&!info.operation.active&&!info.water&&!s.visited&&['hangar','cockpit','orbit'].includes(s.phase)&&!!planetarySite({...flight,altitude:0})}:null;
    const resumeFlight=this.flightBackup?{lat:this.flightBackup.lat,lon:this.flightBackup.lon,altitude:this.flightBackup.altitude}:null;
    const groundPoint=this.onGlobe&&earth&&!this.solarOpen?surfacePoint(pos.lat,pos.lon):null;
    const survey=groundPoint?pinSurvey(pos,groundPoint.height,groundPoint.iceFallback):null;
    // Avoid copying the hunter’s records on every HUD update.
    const beacon=s.space&&courier(s.space);
    const hudState=!this.paused&&s.space&&(s.space.derelicts||s.space.biosphere||s.space.systemArchive||s.space.cityMemory)?
      {...s,space:{...s.space,derelicts:beacon?[beacon]:undefined,cityMemory:undefined,systemArchive:undefined,biosphere:biosphereForHud(s.space)}}:s;
    const wild=s.phase==='space'&&s.space?.exo&&exoWorldOf(s.space)?s.space:null;
    const deck=this.active&&s.phase==='hangar'?this.hunting.gallery(s.player,this.world.sighted):null;
    const hang=!!deck?.near&&deck.carried>0;
    const service=deck?deckOptions(s,this.hunting.hunt.save.takes,this.hunting.fitForDuty,this.damage.clanFault,this.canFitLauncher):null;
    const primary=service?.options.find(o=>!o.disabled);
    const canWalkDeck=s.phase==='space'&&crewCanFly(s.space)&&!this.duels.active&&!this.damage.work;
    const aboard=service&&{...service,arms:service.at==='armory'?{...this.arsenal.loadout}:undefined,
      damage:this.damage.clanFault,part:this.damage.clanPart,goal:this.deckGuide.goal,
      systems:s.hullWalk?this.damage.register.ships[CLAN_SHIP]:undefined,
      notice:this.deckNotice&&s.time<this.deckNotice.until?this.deckNotice.text:undefined};
    const stellar=s.phase==='space'&&!s.space?.boarding&&!s.space?.exo&&!s.space?.interior?s.space?.interstellar:null;
    const far=spatial&&s.space&&!this.duels.active?outlook(s.space,missionJD(s))?.far:null;
    const kit=s.survivor?.mask;
    const visor=kit&&wild?.exo?.onFoot?faceInfo(kit,kit.anchor?fieldOf(wild,kit,this.handsAt(wild)):undefined):sortieInfo(s,this.world.ground);
    const sortieMessage=s.phase==='foot'&&this.sortieNote&&s.time<this.sortieNote.until?this.sortieNote.text:undefined;
    return {earthBook:this.directory==='earth'?{record:this.duty.record,proof:surveyProof(s,this.register)}:undefined,
      dutyId:this.duty.active,field:surveyStatus(s),trail:trailStatus(s),alcoves:this.book&&s.phase==='hangar'?alcovePlan(s,this.motorist):undefined,chamber:this.active?this.visits.read(s):undefined,visor,sortieMessage,workshop:this.book?this.workshop:undefined,race:wild?previewRace(s):undefined,qualify:this.book?{
      practice:raceRefusal(s,this.mounts.racingSeat,this.tournamentRank,true),
      enter:raceRefusal(s,this.mounts.racingSeat,this.tournamentRank,false),
    }:undefined,companion:wild?this.bay.note(s):undefined,aboard,canWalkDeck,far:far?{name:far.star.name,cost:far.star.id===HOME_STAR?STAR_RETURN_COST:starEntryCost(!!s.space!.skiff)}:null,bench:this.rites.open?this.rites.bench():null,rites:wild?this.rites.readout(wild,this.hunting.hunt):null,hall:this.hall?{...this.hall,register:this.reserve.register,warning:this.reserve.warning}:null,reserve:wild?this.reserve.readout(wild):null,arena:wild?this.arena.readout(wild):null,home:wild?this.homeland.readout(wild):null,pit:this.pit?{register:this.arena.register,warning:this.arena.warning,result:this.arena.result}:null,clash:wild?this.clash.readout(wild):null,table:this.table?{clan:this.table.clan,point:this.table.point,refusal:this.table.refusal,report:this.table.report,register:this.clash.register,warning:this.clash.warning}:null,siege:this.siege?{begun:this.siege.begun,...this.siege.w.readout()}:null,duel:stellar?this.duels.readout(stellar):null,damage:stellar?this.damage.readout(stellar,this.gear.register.bag):null,finds:stellar?this.finds.readout(stellar):null,eventBook:this.book?{lived:this.wrath.register.lived.length,followed:this.dated.register.followed.length,stones:this.dated.register.taken.length}:null,findBook:this.book?structuredClone(this.finds.register):null,duelBook:this.book?this.duels.register.wins.map(w=>({...w,...banishedAt(w.system,w.body)!})):null,gallery:deck,hunt:wild?this.hunting.readout(wild,missionJD(s)):null,wrist:wild?{...this.wrist}:null,leap:s.phase==='space'&&s.space?.exo?.onFoot?this.leaps.readout(s.space):null,ruins:wild?this.ruins.readout(wild):null,gear:wild?this.lode(wild):null,event:wild?this.dated.readout(wild):null,wrath:wild?this.wrath.readout(wild):null,camp:wild?this.camps.readout(wild,missionJD(s)):null,climate:wild?this.climate.readout():null,mission:s.phase==='space'?this.errandAt(s.space):null,mandateBook:this.book?{register:structuredClone(this.mandates.register),met:structuredClone(this.banned.register),order:this.mandates.readout(s.space)?.order??'',warning:this.mandates.warning,locked:this.mandates.locked}:null,missionBook:this.book?{register:structuredClone(this.missions.register),order:this.missions.readout(s.space)?.order??'',warning:this.missions.warning,locked:this.missions.locked}:null,wild:wild?this.outdoors(wild,missionJD(s)):null,banned:wild?this.banned.readout(wild,this.hunting.vision):null,bannedBook:this.book?{register:structuredClone(this.banned.register),warning:this.banned.warning}:null,cityBook:this.book?structuredClone(this.cities.register):null,rivalBook:this.book?{register:structuredClone(this.rivals.register),warning:this.rivals.warning}:null,titanBook:this.book?structuredClone(this.titans.register):null,mount:wild?this.mounts.readout(wild,this.hunting.hunt):null,hound:wild?this.hounds.readout(wild):null,party:wild?this.party.readout(wild):null,partyBook:this.book?this.party.book():null,kennelBook:this.book?this.hounds.book(exoTrophies(this.hunting.hunt.save).length):null,mountBook:this.book?{list:this.mounts.book(),warning:this.mounts.warning,free:!this.mounts.aloft}:null,wildBook:this.book?structuredClone(this.wild.register):null,call:wild?callProgress(this.calls.register,this.deeds):null,
      huntBook:this.book?structuredClone(this.hunting.standing):null,bookPage:this.bookPage,ruinBook:this.book?structuredClone(this.ruins.register):null,armsBook:this.book?{loadout:{...this.arsenal.loadout},warning:this.arsenal.warning,busy:!!s.space?.exo&&(this.hunting.hunted(s.space)?'Une bête vous traque · Impossible de changer d’arme':this.hunting.away?'Reprenez d’abord ce que vous avez lancé':this.titans.aloft?'Accroché au colosse · Impossible de changer d’arme':'')||''}:null,kinBook:this.book?{id:this.hunters.id,warning:this.hunters.warning}:null,gearBook:this.book?{register:structuredClone(this.gear.register),warning:this.gear.warning}:null,callBook:this.book?{register:structuredClone(this.calls.register),locked:this.calls.locked}:null,summoned:s.phase==='hangar'&&!this.hearings.locked&&summons(this.hearings.register,this.hunting.hunt.save).length>0,honorBook:this.book?{register:structuredClone(this.hearings.register),locked:this.hearings.locked,marks:this.calls.register.done.length}:null,directory:this.directory,register:structuredClone(this.register),registerWarning:this.registerWarning,outfitting:this.outfitting,manualPlan:this.manualPlan,guided:this.guided,s:structuredClone(this.paused?hudState:{...hudState,records:undefined,earthDuty:undefined,provinces:s.provinces?.trails&&!this.directory?{...s.provinces,trails:undefined}:s.provinces,surveys:this.directory?s.surveys:undefined}),metresPerPixel:this.world.orbit.metresPerPixel,unplanned:this.unplanned||!!s.space?.free&&!s.space.mark,streets:planetStreets.status(),detail:globeDetailStatus(),groundPoint,planet,resumeFlight,solar,cue,bridge,level,objective,pickup,pickupRange,pickupBearing,districts,district,route:route?.slice(s.pathIndex),remaining,
      stopDone:checked(s.verified,s.waypoint),
      mining:s.phase==='foot'&&!earth&&m?(this.miningUntil>s.time?this.miningMessage:solarReading(s,m)):'',
      visibility:this.counter?this.globalView?.visibilityStats:undefined,
      quality:this.quality,metrics:this.counter,stats:this.world.stats,fps:this.fps,
      photo:!!this.framing,photoStatus:this.photoStatus,
      conditions:weather(site,jd),clues,seen:s.tracker&&!s.wildlife&&m?visibleClue(s,m):undefined,id,spec:profile(id),crossing:cruising(s),audible:this.audible,
      canSwitch:this.canPlan&&s.location==='earth',samples:m?.samples??[],jd,arc,elapsedRate:rate(s,m),osm,goal:dest,
      elevation:relief&&this.onGlobe&&bridge?relief.originMSL+bridge.pad.y:relief?.originMSL,elevationSource:relief?.source,resolution:relief?.resolutionM,survey,
      daylight:surfaceSun(site,jd).y>0,air:worldAir(id,altitude),
      rescue,pad:m?.pad,conflict:this.onGlobe&&osm&&this.canPlan&&!probe&&!bridge?m?.landing(0,0):null,site,atlas:!this.active,globe:this.onGlobe,canPlan:this.canPlan,
      paused:this.paused,mapWarning:this.mapWarning,refusal:this.refusal,problem:this.problem,started:this.started,revision:this.store.revision,
      ready:!earth||this.world.orbit.ready,warning:earth?this.world.orbit.error:'',firstPerson:spatial?!s.third:this.world.firstPerson,
      distance:dest?Math.hypot(dx,dz):null,bearing:wrap(Math.atan2(dx,-dz)-s.yaw),
      position:pos,probe,
      custom:probe&&this.canPlan?(earth?atlasSite(this.pin):probe):undefined,
      altitude:this.onGlobe?this.globeView.altitude:spatial?.altitude??altitude,
      clearance:m&&localTerrain(s)?p.y-m.height(p.x,p.z):null,
      mapId:localTerrain(s)?m?.site.id:undefined,prompt:atVivarium(s)?'Vivier et lice':primary?primary.title:hang?deck.carried>1?'Accrocher les '+deck.carried+' trophées':'Accrocher le trophée':this.bench?'Atelier des trophées':message(s,m),enabled:atVivarium(s)||!!primary||hang||this.bench||canInteract(s,m)};
  }

  private refresh() {
    if(this.disposed) return;
    const phase=this.state.phase;
    if((phase==='cockpit'&&this.active&&!this.state.space?.free)||(this.canPlan&&!this.solarOpen&&!this.probing&&hasOSM(siteFor(this.state)))) {
      // Use the very same terrain/collision grid as the insertion. Keep it
      // until the site changes so moving the GPS cursor doesn't rebuild it.
      this.world.prepare(this.state,true);
    }
    this.inputs.setMode(this.paused||this.visits.stopped||this.book||this.directory||this.outfitting||this.chart||this.hall||this.pit||this.rites.open||this.table||this.siege&&(!this.siege.begun||this.siege.w.over)?'paused':this.siege?'war':this.framing?'photo':this.globeFlight?this.globeFlight.onFoot?'walk':'flight':this.onGlobe?'orbit':
      this.state.civic?.inside||this.state.provinces?.inside?'walk':phase==='hangar'&&this.state.hullWalk?'flight':
      phase==='space'&&this.state.space?.exo?.onFoot&&exoWorldOf(this.state.space)?'hunt':
      this.state.space?.boarding||this.state.space?.interior||this.state.space?.exo?.onFoot||phase==='foot'||phase==='hangar'?'walk':phase==='space'&&this.state.space&&!this.state.space.exo&&!this.state.space.berth&&!this.duels.active?'space':phase==='flight'||phase==='space'||phase==='fall'&&this.state.insertion==='pod'||phase==='landed'&&this.state.space?.free?'flight':'transit');
    const live=!this.paused&&!this.directory&&this.onGlobe&&!this.solarOpen;
    if(this.paused||this.book||this.directory||this.outfitting||this.chart||(!this.active&&!this.globeFlight)||this.solarOpen) this.sound.mute();
    this.world.orbit.setActive(live&&this.globeView===this.world.orbit);
    this.world.other.setActive(live&&this.globeView===this.world.other);
    this.solar?.setActive(!this.paused&&this.solarOpen);
    this.publish(this.snapshot());
  }

  probe(point:GeoPoint) {
    if(!Number.isFinite(point.lat)||!Number.isFinite(point.lon)||Math.abs(point.lat)>90||Math.abs(point.lon)>180)return;
    const earth=destination(this.state)==='earth';
    this.pin={lat:point.lat,lon:point.lon,altitude:0};
    if(earth){
      this.selectedGround=true;
      prewarmGlobe(point.lat,point.lon);
      this.world.orbit.focus(this.pin);
    }
    else this.world.other.focus({...siteFor(this.state),...point});
    this.refresh();
  }
  localImages(files:ArrayLike<File>){setGlobeDetailLocal(files);worldCover.toggle(false);this.refresh();}
  detail(enabled:boolean){
    chooseSatellite(enabled);
    if(enabled&&this.onGlobe&&this.selectedGround)prewarmGlobe(this.pin.lat,this.pin.lon);
    this.refresh();
  }
  streets(enabled:boolean){
    if(!this.onGlobe||this.solarOpen||destination(this.state)!=='earth')return;
    chooseStreets(enabled?'world':null);
    this.refresh();
  }
  inspect(){
    if(!this.onGlobe||this.solarOpen||destination(this.state)!=='earth')return;
    this.world.orbit.inspect(this.snapshot().position,Math.min(2500,this.world.orbit.altitude));
    this.refresh();
  }
  pilot(mode:'carrier'|'free'){
    const s=this.state;
    if(this.paused||this.busy||this.globeFlight||!pilotSpace(s,mode,this.snapshot().position))return;
    this.active=this.started=true;this.last=0;this.refusal='';
    if(mode==='free'&&s.phase==='cockpit')this.command('interact');
    else{this.refresh();void this.save();}
  }
  course(descend=false){
    const log=this.state.space;
    if(this.active||this.state.phase!=='space'||!log||this.paused||this.busy||log.order==='surface')return;
    if(log.voyage||log.body)return;
    setCourse(log,this.pin);log.order='manual';
    if(descend&&log.skiff)spaceCommand(log,'interact');
    this.command('interact');
  }
  zoom(factor:number) {if(this.solarOpen) this.solar?.zoom(factor);else this.globeView.zoom(factor);}
  select(site:Site) {
    this.refusal='';this.pickup=undefined;
    if(this.state.phase==='space'&&bodyId(site)==='earth'){this.probe(site);return;}
    if(!this.canPlan||!chooseSite(this.state,site)) return;
    this.planned=true;
    this.selectedGround=bodyId(site)==='earth';
    if(this.selectedGround)prewarmGlobe(site.lat,site.lon);
    this.pin=site;
    this.globeView.focus(site);
    this.refresh();
  }
  private home() {
    this.selectedGround=false;
    const log=this.state.space;
    if(this.state.phase==='space'&&log){
      const p=log.target??helm(log);
      this.pin={lat:p.lat,lon:p.lon,altitude:0};
      this.world.orbit.inspect(this.pin,Math.max(helm(log).altitude,3200000));
    }else{this.pin=siteFor(this.state);this.globeView.focus(siteFor(this.state));}
  }
  /** The door opens on the camp: the council speaks first, the clock starts at the player's word. */
  private war() {
    if(this.siege||this.table||this.hall||this.rites.open)return;
    const at=this.clash.register.campaigns.find(c=>c.status==='active')?.clanId??WAR_CLANS[0].id;
    this.sound.mute();this.openTable(at,null);
  }
  private openTable(clan:string,report:WarReport|null){
    this.table={view:new WarMapView(this.world.still.matches),clan,refusal:'',report};this.spread();this.refresh();
  }
  /** The map follows what the council looks at. */
  private spread(){
    const g=this.table,c=g&&campaignOf(this.clash.register,g.clan);if(g){if(c)g.view.show(c,g.point);else g.view.clear();}
  }
  private lay(order?:WarOrder){
    this.table?.view.dispose();this.table=undefined;
    this.siege={w:new WarSiegeSession(Date.now()>>>0,missionJD(this.state),this.personal),view:new WarSiegeView(this.world.hunterId,this.world.still.matches),begun:false,order};
  }
  /** All scripted hall departures use the same validated page as a manual descent. */
  private carry(log:SpaceLog,after:()=>void){
    const s=this.state,id=log.interstellar!.systemId;
    if(this.busy||this.disposed)return;
    const fail=(e:unknown)=>{
      if(this.state!==s||this.disposed)return;
      const message=e instanceof Error?e.message:'Traces de surface indisponibles.';
      if(this.hall)this.hall.refusal=message;
      else if(this.table)this.table.refusal=message;
      else{this.paused=true;this.problem=message;}
      this.refresh();
    };
    const take=(p:SystemPage|null)=>{
      if(this.state!==s||this.disposed||this.paused||s.phase!=='hangar')return;
      try{this.hallMemory=leaveHall(s,log,p??undefined);}catch(e){fail(e);return;}
      this.accumulator=0;after();
      this.hunting.aboard(0);this.world.prepare(s);this.sound.mute();this.refresh();void this.save();
    };
    const pending=this.store.readWorld(id);
    if(pending instanceof Promise){
      this.busy=true;
      pending.then(p=>{this.busy=false;take(p);},e=>{this.busy=false;fail(e);});
    }else take(pending);
  }
  tableCall(call:WarTableCall){
    if(this.busy)return;
    const g=this.table,s=this.state;if(!g||this.paused)return;g.refusal='';
    if(call.type==='read')g.report=null;
    else if(call.type==='clan'){g.clan=call.id;g.point=undefined;}
    else if(call.type==='point')g.point=call.id;
    else if(call.type==='declare'){if(this.clash.declare(g.clan,crypto.getRandomValues(new Uint32Array(1))[0],Date.now()))g.point=undefined;else g.refusal='Cette guerre ne peut pas être déclarée.';}
    else if(call.type==='siege')this.lay();
    else if(call.type==='leave'){g.view.dispose();this.table=undefined;}
    else if(call.type==='go'){
      const c=campaignOf(this.clash.register,g.clan),q=c&&g.point?pointOf(c,g.point):undefined;if(!c||!q)return;
      const order={clan:g.clan,point:q.point.id};
      if(warIssue(c,q.point.id))g.refusal=warIssue(c,q.point.id)!;
      else if(battleKind(q.point)==='siege')this.lay(order);
      else{
        const ready=s.visited?null:this.clash.prepare(order,w=>this.preyOf(w)),site=siteFor(s),log=ready&&warLog(ready.world,ready.place,{lat:site.lat,lon:site.lon},missionJD(s));
        if(!ready||!log)g.refusal=s.visited?'Déposez d’abord le rapport au hangar.':'Le passage vers ce monde ne répond pas.';
        else{
          this.carry(log,()=>{g.view.dispose();this.table=undefined;this.clash.begin(order,ready);});
        }
      }
    }
    if(this.table)this.spread();
    this.sound.toggled(true);this.refresh();
  }
  /** Great preys already taken on a world: what a hunt of the war counts. */
  private preyOf(w:{system:string;body:string}){return this.hunting.hunt.save.takes.filter(t=>t.system===w.system&&t.body===w.body&&(t.niche==='alpha'||t.niche==='stalker')).length;}
  soundRetreat=()=>{const log=this.state.space;if(!this.paused&&log&&this.clash.retreat(log))this.refresh();};
  /** The clan carries everyone home; the map changes by the rules of the campaign. */
  private leaveClash(){
    const {order,battle:b}=this.clash,s=this.state;if(!order||!b)return;
    const report=this.clash.settle(order,b.over??'retreat',Date.now(),b);this.clash.reset();
    // Flown away under their own power: the news waits at the table.
    if(s.phase!=='space'||!s.space?.exo){this.hallMemory=undefined;this.refresh();return;}
    returnToHall(s,this.hallMemory);this.hallMemory=undefined;this.hunting.reset();this.hunting.rest(0);this.syncHull();this.refit();this.world.prepare(s);this.accumulator=0;this.sound.mute();
    this.openTable(order.clan,report);void this.save();
  }
  /** Before the wall of the hangar, or anywhere in the trophy room of the clan. */
  private get bench(){const s=this.state;return s.phase==='hangar'&&(atTrophyWall(s.player)||clanPlace(s.player)==='Salle des trophées');}
  /** The work at the bench as the mini-game stands now, for the picture. */
  benchShow=(work:BenchWork|null)=>{this.world.bench=work;};
  /** The bench keeps the ship waiting: nothing else moves meanwhile. */
  private toolNotice='';
  tools(){
    if(!this.rites.open&&!this.book)return;
    return toolDesk(this.state,this.rites.register,this.hunting.hunt.save.takes,this.toolNotice,this.toolCall);
  }
  private toolCall=(a:ToolCall)=>{
    if(this.disposed||this.busy||this.exiting||this.paused||!this.rites.open&&!this.book)return;
    const r=atToolBench(this.state,this.rites.register,this.hunting.hunt.save.takes,a);
    this.toolNotice=r.message;
    if(r.ok){
      if(this.rites.missing)this.hunting.hunt.tech.flay=false;
      this.sound.trophy();void this.save();
    }else this.sound.toggled(false);
    this.refresh();
  };
  benchCall(a:BenchAction) {
    if(!this.rites.open||this.paused)return;
    const paid=this.rites.answer(a);
    if(paid?.metal)this.gear.salvage({metal:paid.metal,crystal:paid.crystal,resin:0});
    if(paid)this.sound.trophy();else this.sound.toggled(a.type==='leave');
    this.refresh();if(paid)void this.save();
  }
  /** The council chooses the land, the prey and the law; then the clan carries the hunter down. */
  reserveCall(call:ReserveCall) {
    if(this.busy)return;
    const g=this.hall,s=this.state;if(!g||this.paused)return;
    if(call.type==='leave'||g.report){
      if(g.report&&s.pursuit?.receipt){this.reserve.acknowledge();void this.save();}
      this.hall=undefined;
    }
    else if(call.type==='home'){if(!this.toHome()){g.refusal=s.visited?'Déposez d’abord le rapport au hangar.':'Le passage vers la cité ne répond pas.';this.refresh();return;}}
    else{
      const site=siteFor(s),log=dropLog(call.order,{lat:site.lat,lon:site.lon},missionJD(s),s.space);
      if(!log||s.visited){g.refusal=s.visited?'Déposez d’abord le rapport au hangar.':'Le passage vers la réserve ne répond pas.';this.refresh();return;}
      this.carry(log,()=>{this.reserve.open({transport:'parachute',...call.order});this.hall=undefined;this.reserveEnd=0;});
    }
    this.sound.toggled(true);this.refresh();
  }
  /** The other door of the hall: down to the arena, on foot, before its road of names. */
  private toArena() {
    const s=this.state,site=siteFor(s),log=s.visited?null:arenaLog({lat:site.lat,lon:site.lon},missionJD(s));if(!log)return;
    this.carry(log,()=>{this.arena.reset();this.pit=false;this.sound.toggled(true);});
  }
  private council() {
    const log=this.state.space;if(!log||!this.arena.hears(log))return false;
    this.pit=true;this.sound.toggled(true);this.refresh();return true;
  }
  /** From the council of the hall down to the quays of the first city. */
  private toHome() {
    const s=this.state,site=siteFor(s),log=s.visited?null:homeLog({lat:site.lat,lon:site.lon},missionJD(s));if(!log)return false;
    this.carry(log,()=>{this.homeland.reset();this.hall=undefined;});return true;
  }
  private get canFitLauncher(){
    const rank=honorRank(this.hearings.register,this.hunting.standing,this.calls.register.done.length);
    return rank.index>=1&&!this.hearings.register.exile;
  }
  private get motorist():Motorist{
    const h=this.hunting.standing;
    const rank=honorRank(this.hearings.register,h,this.calls.register.done.length);
    return {rankId:(['young-blood','blooded','elite','elder'] as const)[rank.index],
      honor:h.honor,hunterName:hunterLook(this.hunters.id).name,exile:!!this.hearings.register.exile,
      display:exoTrophies(h).find(t=>t.hungJd!==null&&t.value>0)};
  }
  private get standingInCity(){
    const h=this.hunting.standing;
    const rank=honorRank(this.hearings.register,h,this.calls.register.done.length);
    return standing(rank.index,exoTrophies(h).length);
  }
  /** A conversation cannot be used to shop through walls. Confirmations
   * are checked again against the current floor and speaker. */
  chamber=(order:ChamberOrder)=>{
    const s=this.state,log=this.bridge;
    if(!log||this.book||this.directory||this.outfitting||this.siege||this.table||this.framing||
      this.pit||this.hall||this.arena.bout||this.rites.open||this.mounts.aloft||this.titans.aloft||this.leaps.busy||
      this.wrist.open||this.camps.talking||s.racing?.run)return false;
    const pending=!!s.civic?.meal?.state.pending,before=!!s.provinces?.inside;
    const h=this.hunting.hunt,body={health:h.save.health,stamina:h.save.stamina};
    const ok=this.visits.order(s,order,this.standingInCity,body,order.do==='garage'||order.do==='convoy'?this.motorist:undefined);
    if(!ok)return false;
    const run=s.provinces?.motors?.ledger.active;
    if(run&&order.do==='garage'&&order.request.order==='choose')figures.prepareDepot(run.route);
    if(h.save.health!==body.health||h.save.stamina!==body.stamina)
      this.hunting.hunt={...h,save:{...h.save,...body}};
    if(!before&&s.provinces?.inside){this.homeland.reset();this.sound.mute();}
    if(!s.civic?.inside&&!s.provinces?.inside&&this.chamberView){this.chamberView.dispose();this.chamberView=undefined;}
    if(typeof ok==='string'){
      if(ok==='pit-service'){
        returnToHall(s,this.hallMemory);this.hallMemory=undefined;this.homeland.reset();this.hunting.reset();
        this.visits.reset();this.chamberView?.dispose();this.chamberView=undefined;
        this.syncHull();this.refit();this.world.prepare(s);this.accumulator=0;this.sound.mute();
        this.toArena();this.refresh();void this.save();return true;
      }
      if(ok==='medbay-service')this.hunting.rest(0);
      this.huntBook(ok==='medbay-service'?'clinic':ok==='forge-service'?'forge':ok==='market-service'?'arms':
        ok==='training-service'?'mounts':ok==='enforcer-point'||ok==='temple-point'?'honor':
        ok==='memory-service'?'species':'wall');
    }
    this.last=this.accumulator=0;this.sound.toggled(true);this.refresh();
    if(pending||order.do==='convoy'||order.do==='garage'||order.do==='contracts'||order.do==='speeder'||order.do==='region'||order.do==='cup'||order.do==='way'||order.do==='witness'||order.do==='act'||order.do==='service')void this.save();
    return true;
  };
  private get atForge(){
    const log=this.bridge;
    return !!log&&(this.state.provinces?.inside?atRegionalService(this.state)==='forge':this.state.civic?.inside?pointHere(this.state.civic)==='forge-service':this.homeland.readout(log)?.act==='gear');
  }
  /** X/B twice, while stopped. An ordinary E never abandons a run. */
  motorStop=()=>{
    if(this.paused||this.disposed||this.busy||!this.active)return;
    const s=this.state,r=driverHud(s,this.visits.stopDrive);
    if(!r||!r.ready||r.passed)return;
    if(!r.asking){
      this.visits.stopDrive={id:r.id,until:s.time+5,parked:r.parked};
      this.refresh();return;
    }
    this.chamber({do:'convoy',request:{order:r.parked?'finish':'tow',runId:r.id}});
  };
  /** Someone at hand speaks, or the door of this place opens. */
  knock=(cargo=false)=>{
    if(this.paused||this.disposed||this.busy||!this.active)return;
    const s=this.state,p=homeGround(this.bridge);
    const motor=driverHud(s),depot=p&&depotVisit(s,p);
    if(motor){
      if(motor.action)this.chamber({do:'convoy',request:{order:motor.loading?'lift':'finish',runId:motor.id}});
      return;
    }
    if(depot?.ready){
      if(this.leaps.airborne||this.hunting.handsOccupied||this.hunting.hunt.save.health<=0)return;
      if(this.chamber({do:'convoy',request:{order:'mount',runId:depot.runId}}))this.hunting.draw=undefined;
      return;
    }
    if(p&&cockpit(s.provinces,p)){
      const riding=s.provinces?.speeder?.mounted;
      if(!riding&&(this.leaps.airborne||this.hunting.handsOccupied||this.hunting.hunt.save.health<=0))return;
      if(this.chamber({do:'speeder',cargo})&&!riding&&s.provinces?.speeder?.mounted){
        s.third=true;
        this.hunting.draw=undefined;
      }
    }else if(!cargo)this.greet();
  };
  private greet() {
    const s=this.state,log=s.space;if(!log)return false;
    if(this.visits.stopped||s.civic?.inside||s.provinces?.inside)return false;
    const at=homeGround(log);
    if((approachOf(s)||at&&postAt(at,log.exo!.motion,s.provinces)?.ready)&&this.chamber({do:'act'}))return true;
    if(!this.leaps.busy&&!this.mounts.aloft&&!this.titans.aloft&&!this.wrist.open&&!s.racing?.run&&this.visits.enter(s)){
      this.homeland.reset();this.sound.mute();this.accumulator=this.last=0;this.refresh();void this.save();return true;
    }
    const kept=exoTrophies(this.hunting.hunt.save).length,rank=honorRank(this.hearings.register,this.hunting.standing,this.calls.register.done.length).name,turn=this.homeland.act(log,w=>
      w.do==='rank'?`« ${rank}. ${kept?`${kept} ${kept>1?'trophées portent':'trophée porte'} votre marque.`:'Aucun trophée ne porte encore votre marque.'} »`:
      w.do==='audience'?kept?'« Les clans connaissent ton nom. Garde-le propre. »':'« Reviens avec une prise. Alors nous parlerons. »':w.do==='care'?'Vos plaies sont propres.':undefined);
    if(!turn)return false;
    if(turn.do==='care')this.hunting.rest(0);
    if(turn.do==='gear'||turn.do==='arms'||turn.do==='records'){this.huntBook(turn.do==='gear'?'forge':turn.do==='arms'?'arms':undefined);return true;}
    if(turn.do==='leave'||turn.do==='arena'){
      returnToHall(s,this.hallMemory);this.hallMemory=undefined;this.homeland.reset();this.hunting.reset();
      this.syncHull();this.refit();this.world.prepare(s);this.accumulator=0;this.sound.mute();
      if(turn.do==='arena'){this.toArena();return true;}
    }
    this.sound.toggled(true);this.refresh();void this.save();return true;
  }
  askArena=(alternate=false)=>{if(!this.paused&&!this.seal(alternate)&&!alternate)this.council();};
  private seal(alternate=false){
    const log=this.state.space;
    if(!log||(!this.arena.guest(log,alternate)&&(alternate||!this.arena.touch(log))))return false;
    if(this.arena.bout)this.leaps.reset();
    this.sound.toggled(true);this.refresh();void this.save();return true;
  }
  arenaCall(call:ArenaCall) {
    const s=this.state,log=s.space;if(!this.pit||this.paused||!log)return;
    if(call.type==='begin'){
      if(!this.arena.begin(log,call.order))return;
      this.pit=false;this.leaps.reset();this.accumulator=0;
    }else if(call.type==='stay'){if(this.arena.result)this.arena.result=null;else this.pit=false;}
    else{
      this.arena.reset();this.pit=false;returnToHall(s,this.hallMemory);this.hallMemory=undefined;this.hunting.reset();
      this.syncHull();this.refit();this.world.prepare(s);this.accumulator=0;this.sound.mute();
    }
    this.sound.toggled(true);this.refresh();void this.save();
  }
  private leaveReserve() {
    const report=this.reserve.close(missionJD(this.state)),s=this.state;if(!report)return;
    // Flown away under their own power: nothing to bring back.
    if(s.phase!=='space'||!s.space?.exo){this.hallMemory=undefined;return;}
    returnToHall(s,this.hallMemory);this.hallMemory=undefined;this.hunting.reset();this.syncHull();this.refit();this.world.prepare(s);this.accumulator=0;this.sound.mute();
    this.hall={report,refusal:''};this.refresh();void this.save();
  }
  warCall(call:WarCall|'begin'|'leave') {
    const g=this.siege;if(!g||this.paused)return;
    if(call==='begin'){g.begun=true;this.sound.toggled(true);}
    else if(call==='leave'){if(g.begun&&!g.w.over)return;
      const r=g.w.readout(),told=g.order&&g.begun&&r.outcome?this.clash.settle(g.order,r.outcome,Date.now(),null,r.reason??''):null;
      this.siege=undefined;g.view.dispose();this.sound.mute();if(g.order)this.openTable(g.order.clan,told);}
    else if(g.begun)g.w.act(call);
    this.refresh();
  }
  atlas() {
    if (this.siege||this.table||this.paused||this.busy||this.bridge?.berth||this.bridge?.interstellar||
      this.state.underway||this.state.shipLife?.cycle||this.state.shipLife?.pressure===0) return;
    this.active=false;
    this.home();
    this.refresh();
    if(this.started) void this.save();
  }
  resume() {
    if(this.busy||this.exiting||this.problem) return;
    this.journalOpen=false;this.paused=false;
    this.last=0;this.refresh();
  }
  pause() {
    if(this.paused||this.disposed||this.busy) return;
    this.framing=undefined;this.shutter=false;
    this.directory=null;this.outfitting=this.book=false;this.paused=true;
    if(this.globeFlight)this.rememberFlight();
    this.refresh();
    if(this.started&&!this.globeFlight) void this.save();
  }
  // Les commandes planétaires fonctionnent aussi en autonomie, sans WebGL.
  private get hull(){return expeditionHull(this.state);}
  /** Work away from its service point stops. Hull condition stays in the slot. */
  private refit(){this.damage.reset();}
  private syncHull() {
    prepareHangarHull(this.state,this.selectedShipId);
    const spec=this.hull;
    if(this.world.hull===spec)return;
    this.spaceView?.dispose();this.spaceView=undefined;
    this.globalView?.dispose();this.globalView=undefined;
    this.transit?.dispose();this.transit=undefined;
    this.world.setHull(spec);
    this.restoreFreeFlight();
  }
  load(s:SpeeState,register?:ReturnType<typeof readRegister>,localResume=false) {
    if(register){this.register=register;this.registerWarning=false;}
    this.deckGuide.stop();this.deckNotice=undefined;
    this.descent=this.approaching=undefined;
    this.sortieNote=undefined;
    this.openPersonal(s,localResume);
    this.siege?.view.dispose();this.siege=undefined;
    bindSurvivor(s,this.hunting,this.gear,this.hunters,localResume);
    this.connectPersonal();this.globalView?.wear(this.hunters.id);
    this.visits.reset();this.chamberView?.dispose();this.chamberView=undefined;
    this.state=s;this.duty.bind(s);this.book=false;this.hunting.reset();this.wrist={open:false,pick:0,last:null};this.duels.reset();this.damage.bind(s,localResume);this.arena.bind(s);this.finds.reset();this.banned.reset();this.reserve.bind(s,localResume);this.reserveEnd=0;this.arena.reset();this.clash.reset();this.table?.view.dispose();this.table=undefined;this.homeland.reset();this.pit=false;this.rites.reset();this.hall=undefined;this.hallMemory=undefined;this.ruins.close();this.camps.close();this.missions.reset();this.climate.reset();this.dated.reset();this.wrath.reset();this.wild.reset();this.rivals.reset();this.titans.reset();this.mounts.bind(s,localResume);this.hounds.bind(s,localResume);this.bay.reset();this.party.reset();this.leaps.reset();this.cities.reset();this.syncHull();this.framing=undefined;this.solarOpen=false;
    this.savedAt=s.time;this.accumulator=0;
    if(s.phase==='hangar'&&this.reserve.report)this.hall={report:this.reserve.report,refusal:''};
    this.active=!!s.pursuit?.receipt||!!s.pursuit?.field||!!s.civic?.inside||!!s.provinces?.inside||!!s.underway||!!s.shipLife?.cycle||s.shipLife?.pressure===0||!!(s.space?.free&&(s.space.body||s.space.voyage));this.started=true;this.paused=true;this.problem='';
    this.prepareSite();
    const run=s.provinces?.motors?.ledger.active;
    if(run)figures.prepareDepot(run.route);
    this.home();this.refresh();
  }
  async save() {
    const state=this.state;
    this.savedAt=state.time;
    try {
      this.forArchive();
      this.gear.persist();this.damage.persist();this.reserve.persist();
      this.mounts.persist();this.hounds.persist();
      const pending=!!state.space?.systemArchive;
      await this.store.save(state);
      if (state===this.state&&(this.problem||pending&&this.paused)) {this.problem='';this.refresh();}
      return true;
    } catch (e) {
      if (state===this.state) {
        this.directory=null;this.paused=true;this.problem=e instanceof Error?e.message:'Échec de la sauvegarde SPEE.';
        this.refresh();
      }
      return false;
    }
  }
  async exit() {
    if(this.busy||this.exiting) return false;
    this.exiting=true;
    this.paused=true;this.refresh();
    if(!this.started||await this.save()) return true;
    this.exiting=false;
    return false;
  }

  mine(action:'dig'|'tunnel'|'collapse'|'carve'){
    const s=this.state,m=this.world.ground;
    if(!m||s.phase!=='foot'||destination(s)==='earth'||!this.active||this.disposed||this.busy||
       this.paused||this.directory||this.outfitting||this.framing||this.globeFlight||this.exiting)return;
    const refusal=excavateSolar(s,m,action);
    this.miningMessage=refusal||solarReading(s,m);
    this.miningUntil=s.time+2.6;
    this.refresh();
    if(!refusal)void this.save();
  }
  command=(action:Action|'pause'|'sweep'|HuntCommand|`war:${WarCall}`)=>{
    if(this.disposed||this.busy||this.exiting) return;
    if(this.book){if(action==='pause'||action==='back'||action==='book')this.huntBook();return;}
    if(this.directory){if(action==='pause'||action==='back')this.directoryMode(null);return;}
    if(this.outfitting){if(action==='pause'||action==='back')this.equipment();return;}
    if(this.framing&&!this.paused) {
      if(action==='pause'||action==='back') this.photo();
      if(action==='view') this.framing.third=!this.framing.third;
      if(action==='interact') this.shoot();
      return;
    }
    if(this.globeFlight&&this.chart&&!this.paused){
      if(action==='pause'||action==='back')this.planetAction('chart');
      return;
    }
    if(!this.paused&&this.visits.stopped){
      if(action==='pause'||action==='back')this.chamber({do:'close'});
      return;
    }
    if(action==='pause') {if(this.paused)this.resume();else this.pause();return;}
    if(this.paused) return;
    if(this.reserve.fall){
      const withdraw=action==='back'||action==='scan';
      if((withdraw||action==='interact')&&this.reserve.flightAction(withdraw)){
        this.leaveReserve();return;
      }
      this.refresh();return;
    }
    if(mountedRun(this.state.provinces)){
      if(action==='view'){cycleConvoyView(this.state);this.refresh();}
      if(action==='interact'||action==='hands')this.knock();
      if(action==='scan'||action==='trap')this.motorStop();
      return;
    }
    const machine=this.state.provinces?.speeder;
    if(machine?.mounted&&action!=='interact'&&action!=='tracker'&&action!=='rite'&&action!=='view')return;
    if(action==='interact'||action==='dodge'||action==='jump'){
      const at=homeGround(this.bridge);
      if(action==='interact'&&at&&depotVisit(this.state,at)?.ready){this.knock();return;}
      const ready=at&&cockpit(this.state.provinces,at);
      if(ready&&(action==='interact'||ready.cargo)){
        this.knock(action!=='interact');return;
      }
    }
    if(this.state.civic?.inside||this.state.provinces?.inside){
      if(action==='tracker')this.chamber({do:'guide'});
      if(action==='interact')this.chamber({do:'act'});
      if(action==='view')this.chamber({do:'view'});
      if(action==='recall'&&this.state.provinces?.inside)this.chamber({do:'region',request:{order:'house'}});
      return;
    }
    if((action==='rite'||action==='tracker')&&homeGround(this.bridge)&&this.chamber({do:'guide'}))return;
    if(this.state.hullWalk){
      if(action==='view'){this.state.third=!this.state.third;this.refresh();}
      else if(action==='interact')this.onHull('use');
      else if(action==='turn')this.onHull('boots');
      else if(action==='fast'||action==='cloak')this.onHull(action==='fast'?'starboard':'port');
      else if(action==='guide'||action==='back')this.onHull('reel');
      else if(action==='recall')this.onHull('steady');
      return;
    }
    if(isWarCall(action)){this.warCall(action.slice(4) as WarCall);return;}
    if(this.siege||this.table||this.hall||this.pit||this.rites.open)return;
    if(this.globeFlight&&action==='face:drop')return this.planetAction('drop-mask');
    if(!this.globeFlight&&this.state.phase==='foot'&&(action==='mask'||action==='face:drop')){
      const r=sortieOrder(this.state,this.world.ground,action==='face:drop');
      if(r){
        this.sortieNote=r.ok?undefined:{until:this.state.time+2.6,text:r.text};
        this.refresh();if(r.ok)void this.save();
        return;
      }
    }
    if(isHuntCommand(action)){this.hunter(action);return;}
    if(action==='sweep'){this.sweepSpace();return;}
    if(this.globeFlight){
      if(action==='field'&&this.globeFlight.onFoot)return;
      else if(action==='tracker')this.planetAction(this.globeFlight.onFoot?'fast':'chart');
      else if(action==='recall'&&!this.globeFlight.onFoot&&this.state.space?.order==='surface')this.closePlanet();
      else if(action==='recall')this.planetAction(this.globeFlight.onFoot?'recall':'ascend');
      else if(action==='field')this.planetAction('descend');
      else if(action!=='jump'&&action!=='dock')this.planetAction(action);
      return;
    }
    if(this.solarOpen) {
      if(action==='interact'||action==='back') this.system(false);
      return;
    }
    if(this.canPlan&&action==='interact'&&this.probing) {
      const id=destination(this.state);
      this.select((id==='earth'?atlasSite(this.pin):worldSite(id,this.pin.lat,this.pin.lon))??siteFor(this.state));return;
    }
    if(!this.active) {
      if(action==='interact') {
        if(this.unplanned)pilotSpace(this.state,'free',this.pin);
        else if(this.canPlan&&this.manualPlan&&!this.guided&&(!this.started||this.planned))pilotSpace(this.state,'free',this.pin,true);
        this.active=this.started=true;
        if(this.state.phase==='space'&&this.state.space?.order==='surface'){this.enterSurface();return;}
        this.home();this.refresh();void this.save();
      } else if(action==='back') this.pause();
      return;
    }
    const s=this.state;
    if(this.deckGuide.goal&&action==='back'){this.guideDeck(null);return;}
    if(s.phase==='space'&&s.space){
      if(s.space.boarding){
        if(action==='interact'||action==='back'||action==='guide'||action==='view'||action==='turn'||action==='cloak'||
          action==='thermal'||action==='jump'||action==='recall'||action==='fast')this.board(action);
        else if(action==='field')this.board('fast');
        return;
      }
      if(s.space.interior){
        if(action==='interact'||action==='back'||action==='guide'||action==='view')this.station(action);
        else if(action==='recall')this.station('home');
        return;
      }
      if(s.space.exo&&action!=='view'){
        if(lockedHands(s)){
          if(action==='interact')this.ritualAction('interact');
          return;
        }
        if(action==='interact'){
          if(s.provinces?.trails?.active&&this.fieldGesture('interact'))return;
          // A held gesture on a fallen prey, then the ship, then the drilled core.
          if(this.rites.pick||this.hunting.trophy(s.space)||this.wild.target(s.space)||this.titans.target(s.space)||this.cities.target(s.space)||this.banned.target(s.space)||this.reserve.target(s.space)||this.clash.target(s.space))return;
          if(!this.titans.aloft&&!this.mounts.aloft&&!this.leaps.busy&&this.defy())return;
          if(this.titans.aloft)return;
          if(this.mounts.aloft){this.saddle(s.space);return;}
          if(this.leaps.busy){this.climbOn(s.space);return;}
          if(this.wrist.open){this.gauntlet(TECHS[this.wrist.pick]);return;}
          if(this.camps.talking){this.fire();return;}
          if(this.seal()||this.council()||this.arena.bout||this.greet())return;
          if(this.climbOn(s.space)||this.saddle(s.space)||this.mounts.courting(s.space))return;
          if(this.fieldGesture('interact')||this.errand()||this.stela()||this.consult())return;
          if(this.harvest())return;
          if(this.fire())return;
          if(s.space.exo.onFoot&&!this.boards(s.space)&&this.hunting.coreReady(s.space))this.hunter('core');
          else this.exo('interact');
        }else if(this.wrist.open&&action==='cloak'){this.wrist.pick=(this.wrist.pick+1)%TECHS.length;this.refresh();
        }else if(this.camps.talking){if(action==='cloak'){this.camps.move(1);this.refresh();}}
        else if(action==='jump')this.spring(s.space);
        else if(action==='thermal')this.hunter('thermal');
        else if(action==='field'||action==='recall')this.exo('land');
        else if(action==='cloak')this.exo(this.inputs.secondaryTool&&!s.space.exo.underground?'trench':'dig');
        else if(action==='turn')this.exo('bore');
        return;
      }
      if(s.space.interstellar&&action!=='view'){
        if(action==='turn')this.stellar('boost');
        if(action==='mask'){this.distress();return;}
        if(action==='fast')this.challenge();
        if(action==='cloak')this.launch('harpoon');
        if(action==='thermal')this.launch('net');
        if(action==='dock'||action==='interact'&&!this.tend())this.stellar('dock');
        if(action==='back')this.stellar('brake');
        if(action==='recall')this.stellar('return');
        if(action==='field'){if(this.duels.active)this.duelZoom();else this.exo('land');}
        if(action==='tracker')this.stellar('scan');
        return;
      }
      if(action==='turn'&&!s.space.berth){this.drive('boost');return;}
      if(action==='cloak'){this.survey('beam');return;}
      if(action==='tracker'||action==='field'){
        if(!s.space.voyage&&!s.space.body&&!s.space.berth)this.atlas();
        return;
      }
    }
    if(action==='interact'&&(s.phase==='orbit'||s.phase==='cockpit'&&!s.space?.free)) {
      this.home();
      if(!s.visited&&(s.phase==='cockpit'||destination(s)===s.location)) {
        this.world.prepare(s,true);
        const m=this.world.ground;
        if(m?.pad&&s.insertion!=='ship'){
          const {x,z}=m.pad;
          const reason=winchBlock(m,{x,z,y:m.height(x,z)},s.insertion,'release');
          if(reason){this.refusal=reason+'. Choisis une autre aire ou le vaisseau.';this.atlas();return;}
        }
        if(!m?.pad||m.landing(m.pad.x,m.pad.z)) {
          this.refusal='Aucune aire de pose dégagée. Sélectionne un autre point.';
          this.atlas();
          return;
        }
      }
    }
    const terrain=this.world.ground;
    if(action==='field'&&s.phase==='foot'&&destination(s)!=='earth'){this.mine('dig');return;}
    if(action==='recall'&&terrain&&s.phase==='foot'&&s.insertion!=='pod'&&rescueBlock(s,terrain)){
      this.pickup=nearbyWinch(terrain,s.player,s.insertion,s.ship);
      this.refresh();
      return;
    }
    if(s.phase==='hangar'&&action==='interact'){
      if(atVivarium(s)){this.huntBook('vivarium');return;}
      if(s.underway&&this.onDeck&&takeHelm(s)){
        this.deckGuide.stop();this.deckNotice=undefined;this.last=0;this.refresh();void this.save();return;
      }
      const f=deckOptions(s,this.hunting.hunt.save.takes,this.hunting.fitForDuty,this.damage.clanFault,this.canFitLauncher).options.find(o=>!o.disabled);
      if(f&&!f.disabled){this.aboard(f.action,f.id);return;}
    }
    if(s.phase==='hangar'&&action==='interact'&&this.hunting.hang(s.player,missionJD(s))){
      this.sound.trophy();this.refresh();void this.save();return;
    }
    if(s.phase==='hangar'&&action==='interact'&&this.bench){this.toolNotice='';this.rites.unload();this.rites.open=true;this.sound.toggled(true);this.refresh();return;}
    if(s.underway&&action==='interact')return;
    if(s.phase==='hangar'&&action==='interact'&&atWarDoor(s.player)){this.war();return;}
    if(s.phase==='hangar'&&action==='interact'&&atArenaDoor(s.player)&&!s.visited){this.toArena();return;}
    if(s.phase==='hangar'&&action==='interact'&&atReserveDoor(s.player)){this.hall={refusal:''};this.sound.toggled(true);this.refresh();return;}
    if(s.phase==='hangar'&&action==='interact'&&clanPlace(s.player)){if(canInteract(s))this.atlas();return;}
    if(action==='recall'||action==='guide'||action==='interact') this.pickup=undefined;
    act(s,action,terrain);
    if(s.phase==='hangar'){this.syncHull();this.refit();}
    this.refresh();
    if(action!=='jump'&&action!=='turn') void this.save();
  };

  private tick=(now:number)=>{
    try {
      if(!this.last||this.paused) {this.measureStart=now;this.frames=0;}
      const piloted=!this.globeFlight&&this.active&&!this.onGlobe&&['launch','descent','ascent','transfer'].includes(this.state.phase);
      const dt=this.last?Math.min(piloted&&this.state.realtime&&!this.state.fast?1:.25,(now-this.last)/1000):0;
      this.last=now;
      earthBudget.pause(this.book||!!this.directory||!!this.outfitting||this.paused||this.chart);
      if(this.directory||this.outfitting||this.book){this.raf=requestAnimationFrame(this.tick);return;}
      if(!this.paused&&!this.chart&&!document.hidden) {
        this.frames++;
        if(now-this.measureStart>=1000) {
          this.fps=Math.round(1000*this.frames/(now-this.measureStart));
          this.measureStart=now;this.frames=0;
        }
      }
      const controls=this.inputs.read(wingGravity(this.state)!==undefined),s=this.state;
      const side=controls.right<-.6?-1:controls.right>.6?1:0;
      if(s.provinces?.trails?.active&&lockedHands(s)){
        if(side&&side!==this.cueSide)this.ritualAction(side<0?'left':'right');
        controls.forward=controls.right=controls.lift=0;controls.sprint=false;
      }
      this.cueSide=side;
      const indoor=s.civic?.inside??lodgePose(s);
      if(indoor||this.visits.stopped){
        if(indoor&&!this.visits.map&&!this.visits.region.sheet&&!this.visits.region.residence&&!this.paused&&this.active&&!document.hidden&&this.world.fit(dt)){
          const x=indoor.x,z=indoor.z;
          if(s.civic?.meal?.state.pending){
            if(!this.visits.meal){this.visits.recover(s,this.standingInCity);this.refresh();}
            if(this.visits.serving(s,this.standingInCity,dt)){this.refresh();void this.save();}
          }else if(!this.visits.stopped&&!this.book){
            if(s.provinces?.inside)lodgeStep(s,controls,this.inputs.consumeLook(),0);
            else chamberStep(indoor,controls,this.inputs.consumeLook(),0);
            this.accumulator+=dt;
            while(this.accumulator>=1/60){step(s,controls);this.accumulator-=1/60;}
          }
          if(s.provinces?.inside)Object.assign(indoor,lodgePose(s));
          this.chamberView??=new CivicView();
          this.chamberView.conversation=this.visits.speech?.point;
          this.chamberView.table=this.visits.meal;
          this.chamberView.render(this.world.renderer,s,this.hunting.hunt.save.takes,this.visits.third,
            Math.hypot(indoor.x-x,indoor.z-z)>.0001,dt);
          if(s.time-this.savedAt>=5)void this.save();
          if(now-this.lastHUD>100){this.publish(this.snapshot());this.lastHUD=now;}
        }
        this.raf=requestAnimationFrame(this.tick);return;
      }
      if(this.table){
        if(!this.paused&&!document.hidden&&this.world.fit(dt)){
          const {view}=this.table;this.inputs.consumeLook();view.update(Math.min(dt,.1));view.render(this.world.renderer);
          if(now-this.lastHUD>100){this.publish(this.snapshot());this.lastHUD=now;}
        }
        this.raf=requestAnimationFrame(this.tick);return;
      }
      if(this.siege){
        const {w,view,begun}=this.siege;
        if(!this.paused&&!document.hidden&&this.world.fit(dt)){
          const look=this.inputs.consumeLook(),step=Math.min(dt,.1),was=w.over;
          if(begun){w.look(look.yaw+controls.yaw*step,look.pitch+controls.pitch*step);w.step(controls,step);}
          const cues=w.drain();view.cues(cues);view.update(w,step,!begun);view.render(this.world.renderer);
          if(this.audible)this.sound.war(cues,w.me,view.fireRange(w),step);
          if(was!==w.over)this.refresh();
          if(now-this.lastHUD>100){this.publish(this.snapshot());this.lastHUD=now;}
        }
        this.raf=requestAnimationFrame(this.tick);return;
      }
      if(this.globeFlight||(this.onGlobe&&!this.solarOpen&&destination(s)==='earth')||this.globalView){
        this.mapsLastUsed=now;
      }else if(this.mapsLastUsed&&now-this.mapsLastUsed>5000){
        planetStreets.suspend();
        releaseGlobeDetail();suspendPlanetSurvey();localities.close();naturalPlaces.close();earthHabitats.close();
        this.mapsLastUsed=0;
      }
      if(this.globeFlight){
        if(!this.paused&&!this.chart&&!document.hidden) {
          const flight=this.globeFlight,before=flight.onFoot,previous=flight.operation?.phase;
          const stage=flight.drop?.phase,boarding=stage==='lift'&&!!flight.drop?.from;
          const look=this.inputs.consumeLook();
          const frame=this.framing;
          if(frame){
            frame.yaw=wrap(frame.yaw+controls.yaw*dt+look.yaw);
            frame.pitch=clamp(frame.pitch+controls.pitch*dt+look.pitch,-1.55,1.55);
          }else{
            const terrain=updatePlanetDEM(flight);
            worldCover.update(flight);
            updateHabitats(flight,now);
            if(flight.auto&&flight.target&&flight.agl>30000)updateLocalities(flight.target,0,now);
            else updateLocalities(flight,flight.agl,now);
            const laid=planetDemRevision(),structures=planetStreets.update(flight);
            if(terrain||structures){
              if(!flight.onFoot)rebasePlanetFlight(flight,this.hull);
              if(terrain||laid!==planetDemRevision())this.globalView?.invalidateTerrain();
            }
            this.scanTime=Math.max(0,this.scanTime-dt);
            flight.heading+=look.yaw;
            const maxPitch=flight.manual?1.57:1.55;
            flight.pitch=clamp(flight.pitch+look.pitch,-maxPitch,maxPitch);
            const remaining=stepFlight(flight,this.duty.controls(flight,controls),dt,s.space?.order==='surface',this.register,this.hull);
            const owner=this.flightOwner;
            if(owner&&(flight.onFoot||before)){
              const notice=terrestrialTick(flight,owner.mask,dt);
              if(notice?.text)this.flightNotice={until:flight.time+2.4,text:notice.text};
              if(notice?.done){
                if(owner===s.survivor)s.survivor.revision++;
                this.rememberFlight();
              }
              if(!flight.mask)this.sight=null;
            }
            if(s.space?.biosphere&&s.space.order==='surface')stepBiosphere(s.space,dt-(remaining??0));
            this.fieldProgress(flight,before||boarding&&!flight.drop,dt);
            if(remaining!==undefined){
              this.closePlanet(false,true);this.accumulator+=remaining;
              this.raf=requestAnimationFrame(this.tick);return;
            }
            if(flight.altitude<90000&&this.spaceView){this.spaceView.dispose();this.spaceView=undefined;}
            if(this.returningToSpace){
              if(flight.altitude>=120000){this.closePlanet();this.raf=requestAnimationFrame(this.tick);return;}
              if(flight.assist!=='ascend')this.returningToSpace=false;
            }
          }
          const globalView=this.ensurePlanetView();
          if(this.world.fit(dt)){
            const view:import('./ShuttleView').ShuttleFrame=flightFrame(flight,frame?0:dt);
            view.pursuit=this.duty.posture(flight,frame?0:dt);
            view.visor=this.duty.impounded?undefined:this.flightOwner?.mask;
            if(s.survivor&&this.flightOwner===s.survivor)view.outfit=dressView(s.survivor);
            if(view.manual&&!frame)view.stick={...controls,braking:flight.braking};
            if(frame) Object.assign(view,{heading:frame.yaw,pitch:frame.pitch,third:frame.third});
            view.scan=this.scanTime>0&&flight.mask;
            const eco=view.passage?undefined:this.ecology?.update(view);
            this.sight=eco&&!view.passenger&&view.mask&&view.charge&&view.agl<240?ecologySight(view,eco):null;
            globalView.landmarks.update(view,this.register);
            globalView.pursuit.update(view,this.duty.ground(),this.duty.record);
            globalView.film={finish:this.world.finish,tier:this.world.tier};
            globalView.render(view,eco);
            if(this.toPrint){
              this.toPrint=false;
              const photo=framePrint(this.world.renderer.domElement);
              if(photo&&this.journal.length){
                this.journal=archiveEntries([{...this.journal[0],photo},...this.journal.slice(1)]);
                this.recordWarning=!persistJournal(this.journal);
              }
            }
            if(frame)this.expose(frame);
          }
          if(!frame&&this.audible)this.sound.planet(flight,dt,entryHeat(flight));
          if(before!==flight.onFoot||previous!==flight.operation?.phase||stage!==flight.drop?.phase||flight.time-this.flightSavedAt>=5)this.rememberFlight();
          if(before!==flight.onFoot)this.refresh();
          if(now-this.lastHUD>100){this.publish(this.snapshot());this.lastHUD=now;}
        }
        this.raf=requestAnimationFrame(this.tick);return;
      }
      if(this.pickup!==undefined&&(s.phase!=='foot'||!rescueBlock(s,this.world.ground))) this.pickup=undefined;
      if(!this.paused&&!document.hidden) {
        const before=s.phase, onHull=!!s.hullWalk, frame=this.framing;
        if(frame){
          const look=this.inputs.consumeLook();
          frame.yaw=wrap(frame.yaw+controls.yaw*dt+look.yaw);
          frame.pitch=clamp(frame.pitch+controls.pitch*dt+look.pitch,-1.4,1.4);
        } else if(this.onGlobe) {
          const view=this.solarOpen&&this.solar?this.solar:this.globeView;
          if(this.solarOpen&&this.speed) {
            const next=this.date+dt*this.speed;
            this.date=clamp(next,2451544.5,2469807.49999);
            if(next!==this.date) this.speed=0;
          }
          if(view===this.world.orbit&&(this.selectedGround||this.world.orbit.altitude<=180000)){
            const orbit=this.world.orbit,target=orbit.altitude<=30000?orbit.centre:this.pin;
            worldCover.update({lat:target.lat,lon:target.lon,agl:orbit.altitude,landing:false,onFoot:false,
              auto:this.selectedGround&&orbit.altitude>30000,target});
            // The chosen point can warm the coarsest 2 × 2 window while
            // still in space. Refinement follows the zoom, always sharing
            // the flight cache and its throttling and offline preferences.
            const preview=this.selectedGround?85000:140000;
            const window={lat:target.lat,lon:target.lon,agl:Math.min(orbit.altitude,preview),landing:false,onFoot:false,preload:!!this.selectedGround};
            updatePlanetDEM(window);updateHabitats(window,now);
            if(this.selectedGround||orbit.altitude<160000)updateLocalities(target,0,now);
          }
          if(view===this.world.orbit&&planetStreets.status().mode!=='off'){
            const globe=this.world.orbit;
            // Prepare the selected point before the zoom reaches the city.
            // At street scale follow the centre of the moving viewport.
            const p=globe.altitude<=30000?globe.centre:this.pin;
            const warm=this.selectedGround&&globe.altitude>30000;
            planetStreets.update({lat:p.lat,lon:p.lon,agl:globe.altitude,speed:0,
              onFoot:false,landing:false,auto:warm,target:warm?p:null});
          }
          view.rotate((controls.yaw+controls.right)*dt,(controls.pitch+controls.forward)*dt);
          if(controls.lift) this.zoom(Math.exp(-controls.lift*dt));
        } else {
          this.world.prepare(s);
          const look=this.inputs.consumeLook();
          if(this.deckGuide.goal&&(look.yaw||look.pitch||s.phase!=='hangar'))this.deckGuide.stop();
          if(s.phase==='space'&&s.space){
            const log=s.space,h=helm(log);
            if(log.boarding)boardLook(log.boarding,look.yaw,look.pitch);
            else if(log.interior)stationLook(log.interior,look.yaw,look.pitch);
            else if(log.exo)exoLook(log.exo,look.yaw,look.pitch);
            else if(log.interstellar)starLook(log.interstellar,look.yaw/this.duels.optics,look.pitch/this.duels.optics);
            else if(log.voyage)voyagelook(log.voyage,look.yaw,look.pitch);
            else if(look.yaw||look.pitch){
              if(log.order!=='surface')log.order='manual';
              h.heading=wrap(h.heading+look.yaw);h.pitch=clamp(h.pitch+look.pitch,-1.57,1.57);
            }
          }else{
            const limit=s.space?.free&&s.space.body&&s.phase==='flight'?1.57:1.4;
            s.yaw=wrap(s.yaw+look.yaw);s.pitch=clamp(s.pitch+look.pitch,-limit,limit);
          }
          const localPhase=s.space?.exo?.phase;
          this.accumulator+=dt;
          while(this.accumulator>=1/60) {
            const field=s.pursuit?.field;
            if(field?.fall){
              const air=field.fall,d=deployment(field.hunt.order),ticks=fallSpeed(field.hunt.order,air);
              for(let i=0;i<ticks;i++)step(s,controls);
              if(this.audible&&ticks===1){
                const cue=fallCue(d,air.frame);if(cue)this.sound.release(cue);
              }
              if(!field.fall){
                this.hunting.tell('Au sol · La chasse est ouverte',true);
                this.refresh();void this.save();
              }else if(air.frame===d.release*2)void this.save();
              this.accumulator-=1/60;
              continue;
            }
            const wild=s.phase==='space'&&s.space?.exo?s.space:undefined;
            const from=wild?.exo?.onFoot?{lat:wild.exo.lat,lon:wild.exo.lon,floor:wild.exo.floor}:undefined;
            this.hunting.fires=from&&wild?this.camps.fires(wild,missionJD(s)):undefined;
            const ember=this.hunting.hunt.tech.field.ember;
            if(from&&ember)this.hunting.fires=[...this.hunting.fires??[],ember];
            const hand=s.space?.exo?undefined:s.space?.interstellar,rush=hand&&!hand.leg&&hand.mode!=='boost'?norm(hand.velocity):0;
            if(hand?.systemId!==this.approaching){
              this.approaching=hand?.systemId;
              if(hand)this.store.readWorld(hand.systemId);
            }
            if(s.space)this.damage.ship=(s.space.interstellar?.skiff??s.space.voyage?.skiff??!!s.space.skiff)?(this.world.hull??CLASSIC_HULL).id:CLAN_SHIP;
            // Combat thrust is always full: a dodge must not depend on a second key.
            const gesture=s.phase==='foot'&&s.survivor?.mask.unit?.operation;
            const boarding=s.space?.boarding;
            const recovery=s.space?.derelicts&&courier(s.space),tender=recovery?.tender;
            const motor=mountedRun(s.provinces),riding=!!motor||!!s.provinces?.speeder?.mounted;
            const loaded=motor?.course.cargoKg;
            if(motor){
              controls.brake=this.inputs.braking;
              if(Math.abs(motor.course.speed)>=6)this.visits.stopDrive=undefined;
            }
            step(s,riding?controls:wild?this.wrath.controls(this.leaps.controls(this.mounts.controls(this.titans.controls(this.wild.controls(this.hunting.controls(controls,wild))),controls,wild,this.leaps.airborne),this.mounts.legs,this.rites.load(this.hunting.hunt.save.takes))):this.duels.active?{...controls,sprint:true,duel:true,yaw:controls.yaw/Math.sqrt(this.duels.optics),pitch:controls.pitch/Math.sqrt(this.duels.optics)}:this.deckGuide.goal?this.deckGuide.drive(s,controls):this.limp(controls),this.world.ground,
              time=>{this.accumulator+=time;},wild&&this.bay.control(this.hunting.hunt,this.hunting.control(wild)),wild&&this.surroundings(wild));
            if(motor&&loaded!==motor.course.cargoKg){this.refresh();void this.save();}
            if(this.reserve.hunt&&!s.space?.exo){
              // No teleport at the hatch. Close once when the skiff enters
              // orbit, keep the helm, and present the receipt after docking.
              const report=this.reserve.depart(missionJD(s));
              if(report)this.hunting.gain(report.reward);
              this.hallMemory=undefined;this.reserveEnd=0;
              this.refresh();void this.save();
            }
            if(gesture&&!s.survivor?.mask.unit?.operation){
              this.hunting.updateMask();this.refresh();void this.save();
            }
            if(boarding&&!s.space?.boarding||tender!==undefined&&tender<towTime&&recovery?.tender===towTime){
              this.refresh();void this.save();
            }
            if(s.space)this.damageStep(s.space,rush,1/60);
            const breath=wild&&exoWorldOf(wild)?this.hunting:null;
            this.leaps.limbs=this.hunting.limbs;
            if(!riding&&from&&s.space?.exo&&!this.titans.aloft)this.leaps.step(s.space,1/60,this.inputs.leaping,this.mounts.riding?this.mounts.breath:breath);
            const flown=this.leaps.airborne&&s.space?.exo?{lat:s.space.exo.lat,lon:s.space.exo.lon}:undefined;
            if(!riding&&from&&s.space?.exo){this.camps.hold(s.space,from,missionJD(s));this.wild.hold(s.space,from);this.titans.hold(s.space,from);this.mounts.hold(s.space,from);this.hounds.hold(s.space,from);this.bay.hold(s,from);this.party.hold(s.space,from);this.missions.hold(s.space,from);this.mandates.hold(s.space,from);this.clash.hold(s.space,from,this.leaps.high);const world=exoWorldOf(s.space);if(world&&s.space.exo.onFoot&&!s.space.exo.underground)holdLandmarks(world,s.space.exo,from);}
            if(s.racing?.run){
              const signal=raceStep(s,this.mounts.racingSeat,controls.sprint,this.leaps.airborne);
              if(signal){
                this.hunting.tell(signal.text,signal.ok);this.sound.toggled(signal.ok);
                if(!s.racing.run)void this.save();
              }
            }
            if(flown&&(flown.lat!==s.space!.exo!.lat||flown.lon!==s.space!.exo!.lon))this.leaps.halt();
            if(s.space){this.duelStep(s.space,1/60);this.findStep(s.space,1/60);}
            this.hunting.waterproof=hunterLook(this.hunters.id).veil==='ember';this.hunting.kitOfCare=hunterLook(this.hunters.id).care??'field';this.hunting.rites=this.rites;this.hunting.kit=this.arsenal.kit;
            if(wild&&s.space?.exo){
              for(const foe of [this.wild,this.titans,this.cities,this.banned,this.mounts,this.reserve,this.arena,this.clash])this.hunting.suffer(foe.takeHarm());
              const {range}=this.hunting.kit.ranged,log=s.space;
              this.hunting.intercept=s.provinces?.trails?.active?trailAim(s,this.fieldInput().high):undefined;
              this.hunting.mark=Math.min(...[this.banned,this.cities,this.titans,this.reserve,this.arena,this.clash].map(foe=>foe.ahead(log,range)??Infinity));
              this.hunting.draw=riding?undefined:this.inputs.drawing;
              this.hunting.rival=this.rivals.edge(s.space);this.hunting.known=this.rivals.mark;
              const {landing}=this.leaps;
              const feet=log.exo;
              if(feet&&clinging(feet)&&log.interstellar){
                const b=starLanding(log.interstellar);
                if(b&&!this.hunting.spend(gripEffort(feet,b,controls),20))letGo(feet);
              }
              if(!riding&&!this.leaps.airborne&&!this.titans.aloft&&!this.mounts.aloft){
                const p=homeGround(log),ground=p&&depositAt(p.x,p.z);
                if(ground?.damage)this.hunting.suffer([{id:'climate',damage:ground.damage/60}]);
              }
              if(landing?.harm)this.hunting.suffer([{id:'fall',damage:Math.round(landing.harm*(this.mounts.riding?.5:1))}]);
              if(landing?.blade&&landing.fallen>=leapTuning.plunge.minM)this.hunting.act('plunge');
              this.bay.sweep(s.bay,s.space);
              this.hunting.gear=this.gear.effects;
              s.space=this.hunting.step(s.space,missionJD(s),1/60,!riding&&this.inputs.holding&&!this.titans.aloft&&!this.leaps.busy&&!this.mounts.aloft,this.titans.aloft,feet?.perch?{high:feet.perch.lift}:this.leaps.body,{saddle:this.mounts.saddle,ram:this.mounts.ram,hound:this.hounds.presence(s.space),party:this.party.presence(s.space)});
              if(riding&&!homeGround(s.space)){if(motor)clearRoom(s);else leaveMachine(s.provinces);}
              if(s.survivor&&s.space.exo&&(this.hunting.turn.length||s.survivor.mask.unit?.operation)&&assess(s.survivor,this.hunting,
                s.space,this.handsAt(s.space),missionJD(s),!!this.arena.bout||!!s.racing?.run?.practice))void this.save();
              this.fieldTurn();
              const care=this.bay.step(s,this.hunting.hunt,this.hunting.turn,1/60);
              if(care){this.hunting.tell(care.message,care.ok);if(care.ok)void this.save();}
              for(const v of this.hunting.turn)if(v.type==='hurt'&&v.damage>=canopyTuning.knockDamage){this.leaps.knock();if(s.space.exo)letGo(s.space.exo);}
              for(const v of this.hunting.turn)if(!riding&&v.type==='hauled'){this.leaps.reel(s.space,v.to,v.height,techTuning.hook.mps);if(this.mounts.riding)this.leaps.reset();}
              if(!s.space.exo?.onFoot)this.wrist.open=false;
              this.hunting.suffer(this.climate.step(s.space,missionJD(s),1/60,this.hunting.fires));this.hunting.breath=this.climate.breath;
              this.dated.step(s.space,1/60,{events:this.hunting.turn,veiled:this.hunting.hunt.cloaked,safe:this.titans.aloft||this.leaps.clear||this.hunting.dodging});this.hunting.suffer(this.dated.takeHarm());
              for(let say=this.dated.takeWord();say;say=this.dated.takeWord())this.hunting.tell(say.text,say.good);
              if(this.dated.takeDirty())void this.save();
              this.wrath.step(s.space,1/60,{high:this.titans.aloft?99:this.leaps.high,safe:this.titans.aloft||this.hunting.dodging,cover:this.climate.cover});this.hunting.suffer(this.wrath.takeHarm());
              this.leaps.pull=this.wrath.gravity;this.hunting.jam=this.wrath.jam;this.hunting.leak=this.wrath.drain;
              for(let say=this.wrath.takeWord();say;say=this.wrath.takeWord())this.hunting.tell(say.text,say.good);
              if(this.wrath.takeDirty())void this.save();
              this.missions.step(s.space,this.hunting.hunt.save);this.hunting.suffer(this.missions.takeHarm());
              const word=this.missions.takeNotice();if(word)this.hunting.tell(word.text,word.done);
              this.mandates.step(s.space);const order=this.mandates.takeNotice();if(order)this.hunting.tell(order.text,order.done);
              if([this.missions.takeDirty(),this.mandates.takeDirty()].some(Boolean))void this.save();
              this.roots(s.space,missionJD(s),1/60);
              if(s.racing?.run&&(!this.mounts.riding||!s.space.exo?.onFoot)){
                const dropped=endRace(s,'ejected');this.hunting.tell(dropped.text,false);void this.save();
              }
            }
            if(this.world.ground&&this.world.ground.site.id!==s.siteId)this.world.prepare(s);
            this.accumulator-=1/60;
            if(before!==s.phase) {
              if(s.phase==='hangar'){
                this.syncHull();this.refit();
                if(this.reserve.report){
                  this.hall={report:this.reserve.report,refusal:''};
                  this.refresh();void this.save();
                }
              }
              this.world.prepare(s);this.accumulator=0;break;
            }
            if(s.space?.order==='surface')break;
          }
          if(s.space?.exo?.phase!==localPhase){this.refresh();void this.save();}
        }
        if(this.active&&s.phase==='space'&&s.space?.order==='surface'){
          this.enterSurface(controls);this.raf=requestAnimationFrame(this.tick);return;
        }
        // The last word stays on the mask a moment, then the hall opens again.
        if(this.reserveEnd&&!this.paused){this.reserveEnd-=dt;if(this.reserveEnd<=0){this.reserveEnd=0;this.leaveReserve();}}
        if(this.clash.battle&&!this.paused&&(this.clash.ending>=warData.endS||s.phase!=='space'||!s.space?.exo))this.leaveClash();
        const low=s.phase==='space'&&!!s.space?.skiff&&!s.space.body&&!s.space.voyage&&s.space.skiff.altitude<=230000;
        if(!low&&this.globalView){this.globalView.dispose();this.globalView=undefined;closePlanetDEM();selectScans(null);leaveEarthFlight();}
        if(this.spaceView&&s.phase!=='space'&&!s.hullWalk){this.spaceView.dispose();this.spaceView=undefined;}
        this.world.dress=s.survivor?dressView(s.survivor):undefined;
        this.world.pieces=this.rites.register.pieces;
        const hunted=s.phase==='space'&&s.space?.exo?{field:surveyStatus(s),trail:trailScene(s),racetrack:s.racing?.run??undefined,companion:this.bay.pose(s),session:this.hunting,events:this.hunting.drain(),ruins:this.ruins.scene(s.space),veins:this.gear.scene(s.space),camp:this.camps.scene(s.space,missionJD(s)),mission:this.missions.scene(s.space)??this.mandates.scene(s.space),event:this.dated.scene(s.space),wrath:this.wrath.scene(s.space),leap:this.leaps.scene(s.space),tree:this.leaps.tree(s.space),leapt:this.leaps.drain(),mounts:this.mounts.scene(s.space),hounds:this.hounds.scene(s.space),party:this.party.scene(s.space),wrist:this.wrist.open,wild:{...this.wild.scene(s.space,missionJD(s)),titans:this.titans.scene(s.space),city:this.cities.scene(s.space,this.hunting.hunt.cloaked)},banned:this.banned.scene(s.space),reserve:this.reserve.scene(s.space),arena:this.arena.scene(s.space),clash:this.clash.scene(s.space),home:this.homeland.scene(s.space,s.civic?.way,villageScene(s),s.provinces)}:undefined;
        const beside=this.party.drain();
        const exiled=this.banned.drain(),ring=this.arena.drain(),fray=this.clash.drain(),errands=this.missions.drain();
        if(hunted)for(const c of errands)if(c.type==='count')hunted.events.push({...c,tick:0});else if(c.type==='burst')hunted.events.push({type:'burst',kind:'destruct',at:c.at,tick:0});
        if(hunted)hunted.events=[...hunted.events,...exiled.filter(c=>bannedSeen.has(c.type)).flatMap(c=>bannedSound(c)),...ring.filter(c=>bannedSeen.has(c.type as BannedCue['type'])).flatMap(c=>bannedSound(c as BannedCue,this.arena.nearest(c.at)))];
        if(hunted)hunted.events=[...hunted.events,...fray.filter(c=>c.type==='wound'||c.type==='turned').flatMap(c=>bannedSound(c as BannedCue,c.id??this.clash.nearest(c.at)))];
        if(hunted)hunted.events=[...hunted.events,...beside.flatMap(c=>bannedSound(c as BannedCue,c.id))];
        if(hunted)this.hunting.follow(s.space!,hunted.events,dt);
        if(hunted?.events.some(keptAtOnce))void this.save();
        const moving=!!(controls.forward||controls.right||s.auto&&s.phase==='foot');
        if(this.audible&&this.active&&!this.solarOpen&&!frame){
          this.sound.render(s,moving,dt,this.world.ground);
          this.sound.duel([...this.duels.drain(),...this.damage.drain(),...this.finds.drain()]);
          const gale=s.space?.exo&&exoHuntBody(exoWorldOf(s.space)!);
          if(gale)this.sound.gale(exoWeather(gale,s.space!.exo!,s.space!.interstellar!.time),s.space!.exo!.underground?.12:s.space!.exo!.onFoot?this.climate.cover:.5,this.climate.drain(),hunted?.reserve?.fall);
          const giants=this.titans.drain();
          if(giants.some(c=>c.type==='step'||c.type==='impact'||c.type==='down'))this.sound.tread();
          if(hunted){
            this.sound.leap(hunted.leapt);
            this.sound.creatures(wrathSounds(this.wrath.drainCues(),s.space!.exo!,exoHuntBody(exoWorldOf(s.space)!)?.radius??1));const calls=this.dated.drain();if(!s.space!.exo!.underground)this.sound.creatures(eventSounds(calls,s.space!.exo!,exoHuntBody(exoWorldOf(s.space)!)?.radius??1));
            if(s.space!.exo!.onFoot&&this.audible)this.sound.creatures(houndSounds(this.hounds.drain(),s.space!.exo!,exoHuntBody(exoWorldOf(s.space)!)?.radius??1));
            if(s.space!.exo!.onFoot&&this.audible)this.sound.creatures(mountSounds(this.mounts.drain(),s.space!.exo!,exoHuntBody(exoWorldOf(s.space)!)?.radius??1));
            this.sound.creatures(arenaSounds(ring,s.space!.exo!,ARENA.radius));
            this.sound.creatures(preySounds(this.reserve.drain(),s.space!.exo!));
            const e=s.space!.exo!,roots=this.wild.drain(),radius=exoHuntBody(exoWorldOf(s.space)!)?.radius,{wild}=hunted;
            this.sound.mechanics(this.spaceView?.mechanics()??[],this.hunting.hunt.cloaked);
            this.sound.hunt([...hunted.events.filter(v=>!spoken.has(v.type)),...exiled.filter(c=>!bannedSeen.has(c.type)).flatMap(c=>bannedSound(c)),...ring.filter(c=>c.type==='tell').flatMap(c=>bannedSound(c as BannedCue)),...fray.flatMap(warSound),...errands.flatMap(missionSound),...roots.flatMap(struck),...giants.flatMap(struck),...this.cities.drain().flatMap(citySound)],e,this.hunting.hunt.cloaked,dt,this.hunting.kit.main);
            if(radius&&e.onFoot)this.sound.creatures([...creatureSounds(this.hunting.monsters.cues,e.heading),...giantSounds([...roots,...giants],[
              ...wild.snares.map(n=>({id:n.site.id,at:n.at,size:n.site.size,seed:n.site.seed,timbre:snareTimbre((lineage(n.site.lineage) as Snare).attack)})),
              ...wild.titans.states.map(n=>({id:n.site.id,at:n.at,size:n.site.size,seed:n.site.seed,timbre:titanTimbre(titanOf(n.site).plan)}))],e,radius)]);
          }
        }
        if(this.solarOpen) this.solar!.render(dt,this.date);
        else if(this.active&&(s.phase==='space'||s.hullWalk)){
          this.spaceView??=new SpaceView(this.world);
          if(low)this.ensurePlanetView();
          const swept=this.sweptAt===undefined?Infinity:s.time-this.sweptAt;
          this.spaceView.render(s,dt,low?this.globalView:undefined,hunted,this.duels.scene(),swept,s.space?.interstellar&&!s.space.exo&&!s.space.boarding?this.finds.scene(s.space.interstellar):undefined,{parts:this.damage.parts,mending:!!this.damage.work,clan:this.damage.register.ships[CLAN_SHIP]},s.hullWalk?undefined:controls);
          this.finds.eye=this.spaceView.eye;
          if(this.glass&&s.space)this.glass.update(this.duels.active?null:outlook(s.space,missionJD(s),s.space.interstellar?this.finds.sighted(s.space.interstellar):[]),this.spaceView.glass,clamp(1-swept/driveTuning.scan.namesS,0,1),swept<driveTuning.scan.namesS?this.starNames:undefined);
          if(this.audible&&s.space&&!s.space.exo)this.sound.drive(s.space.interstellar?.mode==='boost'||s.space.voyage?.mode==='boost'||!!s.space.pulse);
        }else if(this.active&&s.phase==='transfer') {
          this.transit??=new TransitView(this.world.renderer,this.world.hull);
          this.transit.render(s);
        } else {
          this.world.takes=this.hunting.hunt.save.takes;
          if(s.phase==='hangar')this.hunting.aboard(dt);
          this.world.render(frame??s,!this.active,frame?0:dt,!frame&&(moving||!!this.deckGuide.goal),frame?undefined:controls,this.arsenal.loadout);
        }
        if(frame)this.expose(frame);
        const changed=before!==s.phase||onHull!==!!s.hullWalk;
        if(changed) this.refresh();
        if(changed||s.time-this.savedAt>=5) void this.save();
        if(now-this.lastHUD>100) {this.publish(this.snapshot());this.lastHUD=now;}
      }
      this.raf=requestAnimationFrame(this.tick);
    } catch(e) {this.fail(e);}
  };

  dispose() {
    this.disposed=true;
    cancelAnimationFrame(this.raf);
    this.events.abort();
    this.inputs.dispose();
    this.rememberFlight();this.globalView?.dispose();
    if(this.globeFlight){setCuts();selectScans(null);}
    closePlanetDEM();
    worldCover.toggle(false);worldCover.clear();localities.close();naturalPlaces.close();earthHabitats.close();planetStreets.close();
    this.solar?.dispose();
    this.siege?.view.dispose();this.table?.view.dispose();this.chamberView?.dispose();
    this.sound.dispose();
    this.transit?.dispose();
    this.spaceView?.dispose();figures.dispose();
    setGlobeDetailOnline(false);
    this.world.dispose();
  }
}
