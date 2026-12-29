/** Staged encounters for scripts/qa-spee-exo-hunt.mjs. The real SpeeMode, store, rules
 * and view run unchanged; only the starting save places animals near the hunter. */
import {CONQUEST_KEY,battleKind,campaignOf,declareWar,newConquest,warIssue,warResult} from '../../app/game/spee/exoWar';
import {createRoot} from 'react-dom/client';
import SpeeMode from '../../app/game/spee/SpeeMode';
import {createSpeeStore} from '../../app/game/spee/storage';
import {ExoHabitat} from '../../app/game/spee/ExoHabitat';
import {createSpeeState,isSpeeState,missionJD} from '../../app/game/spee/simulation';
import {MONACO} from '../../app/game/spee/geo';
import {newSpace,separate} from '../../app/game/spee/space';
import {departSystem} from '../../app/game/spee/navigation';
import {starCommand,starTarget,stepStarflight} from '../../app/game/spee/starflight';
import {exoCommand,stepExo} from '../../app/game/spee/exoSurface';
import {exoStorm,exoWeather} from '../../app/game/spee/exoWeather';
import {CLIMATE_KEY} from '../../app/game/spee/exoClimate';
import {EVENT_KEY,craterOf,eventAt,eventTuning,herdsNear,ironOf,leadAt,occurrence,onRoute,radiantOf,strikesNear} from '../../app/game/spee/exoEvents';
import {WRATH_KEY,eyeOf,gemsOf,jetOf,wrathDate,wrathTuning,wrathsNear,type WrathKind} from '../../app/game/spee/exoWrath';
import {mul,starSystem,STAR_SYSTEMS,stellarPositions} from '../../app/game/spee/starCatalog';
import {makeTerrain,rangeTo,rotateBody,surfaceFrame,travel} from '../../app/game/spee/exoTerrain';
import {RUIN_KEY,ruinPoint,ruinsNear,type RuinKind,type RuinRegister} from '../../app/game/spee/exoRuins';
import {banishedAt,banishedIn,foeShip,type FoeShip} from '../../app/game/spee/starDuel';
import {MISSION_KEY,acceptMission,bloodTrail,bodySite,missionSite,missionTuning,newMissionRegister,sitePoint,type MissionKind,type MissionStep} from '../../app/game/spee/exoMissions';
import {bannedTuning,newBanned} from '../../app/game/spee/exoBanned';
import {HEARING_KEY,leaveClan,newHearings} from '../../app/game/spee/exoHonor';
import {MANDATE_KEY,acceptMandate,mandateOffers,newMandates} from '../../app/game/spee/exoMandates';
import {CAMP_KEY,campSite,fireSpan,firesNear,newCampRegister,type Person} from '../../app/game/spee/exoCamp';
import {NATURALIST_KEY,hamletsNear,newNaturalist,snaresNear} from '../../app/game/spee/exoNaturalist';
import {hasCities,type City} from '../../app/game/spee/exoCityPlan';
import {cityGround} from '../../app/game/spee/exoCitySession';
import {CITY_KEY} from '../../app/game/spee/exoCityRules';
import {identityOf} from '../../app/game/spee/exoIdentity';
import {titanBuild} from '../../app/game/spee/exoTitans';
import {TITAN_KEY,newTitanRegister,onTitan,titanOf,titansNear,wakeTitan} from '../../app/game/spee/exoTitanRules';
import {PARTY_KEY,type PartnerId} from '../../app/game/spee/exoParty';
import {HOUND_KEY,amendHound,answerKennel,newHoundRegister,type Breed,type Hound} from '../../app/game/spee/exoHounds';
import {MOUNT_KEY,adopt,newMountRegister,steedWorld,steedsNear} from '../../app/game/spee/exoMounts';
import {landmarksNear} from '../../app/game/spee/exoLandmarks';
import {ecologyOf,lineage,type Snare} from '../../app/game/spee/exoLineages';
import {ARSENAL_KEY,newLoadout,type Loadout} from '../../app/game/spee/exoArsenal';
import {GEAR_KEY,newGearRegister,veinsNear,type GearRegister} from '../../app/game/spee/exoGear';
import {CALLS_KEY,newCallRegister,type CallKind} from '../../app/game/spee/exoCalls';
import {plotIndex,regionKey,regionOf} from '../../app/game/spee/habitatCells';
import {exoHuntBody,exoNiche,exoProtection,type ExoProtection,type Niche} from '../../app/game/spee/exoBestiary';
import {RIVAL_KEY,newRivals,remember} from '../../app/game/spee/exoRivals';
import {newExoHuntState,encodeExoHuntState,EXO_HUNT_KEY} from '../../app/game/spee/exoHuntState';
import {exoHonorValue,exoResidentId,type ExoTake} from '../../app/game/spee/exoTrophies';
import {exoSpecies} from '../../app/game/spee/exoBestiary';
import {Finish} from '../../app/game/spee/Finish';
import {ExoHomeSession} from '../../app/game/spee/exoHomeSession';
import {RESIDENTS,residentAt} from '../../app/game/spee/exoHome';
import {sees} from '../../app/game/spee/reservePrey';
import {newRitesRegister,RITES_KEY,validRites,type Part,type Piece} from '../../app/game/spee/exoRites';
import {ExoReserveSession} from '../../app/game/spee/exoReserveSession';
import {flat} from '../../app/game/spee/exoArena';
import {ExoArenaSession} from '../../app/game/spee/exoArenaSession';
import {countryOf} from '../../app/game/spee/exoReserve';
import type {Habitat,Resident} from '../../app/game/spee/biosphere';

/** The open hunt of a reserve, with the ground under it, so that a recipe can stand where a walk of ten minutes leads. */
const reserveStep=ExoReserveSession.prototype.step;
ExoReserveSession.prototype.step=function(log,...rest){Object.assign(window,{speeReserve:{session:this,log,
  /** Face them from this far, wherever the ground lets both see. */
  meet:(i:number,far:number,side:number)=>{const h=this.hunt!,k=countryOf(log.exo!.body)!,p=h.prey[i],r=(window as unknown as {speeReserve:{stand:(x:number,z:number,look:[number,number])=>void}}).speeReserve;
    for(let n=0;n<24;n++){const a=n*Math.PI/12,x=p.x+Math.sin(a)*far,z=p.z-Math.cos(a)*far;if(n<23&&(!sees(k,p,{x,z})||k.top(x,z)>.2||Math.abs(k.floor(x,z)-k.floor(p.x,p.z))>far*.16))continue;Object.assign(p,{heading:a,mode:'hold',leg:[],salvo:0,since:h.tick,until:h.tick+4000});r.stand(x,z,[p.x+Math.cos(a)*side,p.z+Math.sin(a)*side]);return;}},
  country:()=>countryOf(log.exo!.body),
  /** Later the same day. */
  later:(seconds:number)=>{log.interstellar!.time+=seconds;},
  stand:(x:number,z:number,look:[number,number],pitch=0)=>{const e=log.exo!,k=countryOf(e.body)!,p=k.point(x,z);Object.assign(e,p,{heading:Math.atan2(look[0]-x,z-look[1]),pitch});e.floor=makeTerrain(starSystem(log.interstellar!.systemId)!.bodies.find(b=>b.id===e.body)!,undefined,log.interstellar!.systemId).footing(p);},
  /** Stand there and look straight at another world of the system, wherever it hangs at this hour. */
  face:(x:number,z:number,id:string)=>{const e=log.exo!,t=log.interstellar!.time,sys=starSystem(log.interstellar!.systemId)!,at=stellarPositions(sys,t),b=sys.bodies.find(v=>v.id===e.body)!,p=at.get(id)!,o=at.get(e.body)!;
    const l=Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z),v=rotateBody({x:(p.x-o.x)/l,y:(p.y-o.y)/l,z:(p.z-o.z)/l},b,t,true),f=surfaceFrame(countryOf(e.body)!.point(x,z)),on=(w:{x:number;y:number;z:number})=>v.x*w.x+v.y*w.y+v.z*w.z;
    const az=Math.atan2(on(f.east),on(f.north)),el=Math.asin(on(f.up)),r=(window as unknown as {speeReserve:{stand:(x:number,z:number,look:[number,number],pitch:number)=>void}}).speeReserve;
    r.stand(x,z,[x+Math.sin(az)*50,z-Math.cos(az)*50],el-.12);return [az,el].map(a=>Math.round(a*180/Math.PI));}}});return reserveStep.call(this,log,...rest);};
const arenaStep=ExoArenaSession.prototype.step;
ExoArenaSession.prototype.step=function(log,...rest){Object.assign(window,{speeArena:this,speeFoe:()=>flat(countryOf(log.exo!.body)!,this.bout!.foes[0].at)});return arenaStep.call(this,log,...rest);};
/** Someone who walks the streets of the first city, away from every door. */
/** The same view without its last passes, for the comparison. */
const finish=Finish.prototype.begin;Finish.prototype.begin=function(...of){return (window as unknown as {speePlain?:boolean}).speePlain?false:finish.apply(this,of);};
const homeStep=ExoHomeSession.prototype.scene;
ExoHomeSession.prototype.scene=function(log){Object.assign(window,{speeHome:{session:this,someone:(l:typeof log)=>{const t=l.interstellar!.time,r=RESIDENTS.find(q=>q.home==='marche'&&residentAt(q,t).pace===0)??RESIDENTS[9];return residentAt(r,t);}}});return homeStep.call(this,log);};
type Animal={niche:Niche;distance:number;bearing:number;heading?:number;protection?:ExoProtection};
/** A place and an hour with this sky: found among the real systems, never forced on the view. */
type Sky={/** This very world. */world?:string;/** Its own storm blows, comes within the minute, or is far. */storm?:'here'|'soon'|'fair';/** A banished hunter of this rank walks here, whatever the biome. */exile?:number;biome:string;sun:number;cover?:number;fall?:number;west?:boolean;settled?:boolean;titan?:string;/** War horses graze here. */steed?:boolean;/** One of the signatures of exoIdentity. */own?:string};
/** `foot`: at the bottom of the tallest rise near by, facing it. `crest`: above the deepest drop. */
/** A real city of this style. `at` and `look`: metres of its plan, or 'roof' for the nearest tall terrace. */
type CityStage={style?:string;sun:number;at:[number,number]|'roof';look?:[number,number]};
type Stage={/** Who walks beside the hunter; null: as in a first game. */party?:PartnerId[]|null;/** A disaster of this world. `t`: seconds since it began (negative before) or, when it runs, before it reaches the hunter. `distance`: metres from it. */wrath?:{kind:WrathKind;sun:number;t:number;distance:number;up?:number;aside?:number};/** A dated event of this world, at a moment when the sun stands near `sun`. `age`: seconds since a stone fell, negative before. */event?:{kind:'sky'|'stone'|'herd';sun:number;age?:number;distance?:number;side?:number;ahead?:number;/** Where the head is raised to. */up?:number;/** Face the point the stones come from. */sky?:boolean};/** A hound already out: from the hunter, metres and side. */hound?:{/** How many more of the kennel. */mates?:number;breed:Breed;distance:number;bearing?:number;order?:Hound['order'];health?:number;down?:boolean;bond?:number};/** What is left of the mesh or the filter. */guard?:number;/** An errand already at this step, the hunter this far from one of its places. */errand?:{kind:MissionKind;step:MissionStep;from:'site'|'body'|'core'|'trace';distance:number;side?:number;found?:number;/** Metres from the wounded to the shuttle. */ship?:number;/** Seconds of the charge. */fuse?:number};/** Walked out of the clan: an enforcer follows. */outcast?:boolean;/** On the ground of a mandate: this far from the pod of the outlaw, or on their own world. */mandate?:'pod'|'lair';/** Seconds before a banished hunter shows up, and how far behind. */meetS?:number;meetM?:number;meetHp?:number;meetHarm?:number;/** The nearest wild horse from this far, or a mount already won, of this species. */steed?:{distance:number;own?:string};/** The first moon of the system instead of a planet. */moon?:boolean;/** The first predator already knows the hunter. */rival?:{wounds:Record<'blade'|'plasma'|'lance',number>;dodge?:number;parry?:number;veil?:number;won?:boolean};city?:CityStage;nth?:number;/** Kind of landmark. */mark?:string;vista?:'foot'|'crest'|'wall'|'repere'|'dedans'|'fleuve'|'plaine';titan?:{plan:string;distance:number;side?:number;/** Within reach of a limb. */grab?:boolean};snare?:string;hamlet?:number;fire?:Person|'none';vein?:boolean;gear?:Partial<GearRegister>;arms?:Partial<Loadout>;sky?:Sky;quality?:string;altitude?:number;system:string;body?:number;lat:number;lon:number;heading?:number;third?:boolean;/** Metres to the shuttle, behind. */away?:number;animals:Animal[];hunt?:object;surveyed?:Niche[];call?:CallKind;
  /** Stand at a point of the plan of the nearest site of this kind, facing another. */
  ruin?:{kind:RuinKind;at:[number,number];look:[number,number];read?:number[];others?:number}};
const jd=2451000.5,idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};

function specimen(w:{system:string;body:string},{niche,protection}:Animal,index:number){
  const hunter=niche==='alpha'||niche==='stalker',wanted=protection??(hunter?'worthy':'helpless');
  for(let i=0;i<20000;i++){
    const seed=(hunter?.001:.01)+(index*20000+i)/1e10;
    const a={seed,hunter,rest:wanted==='nursing'?125:0,age:80,energy:wanted==='helpless'&&hunter?.08:.82};
    if(exoNiche(w,a)===niche&&exoProtection(w,a)===wanted)return a;
  }
  throw Error('Aucun spécimen');
}
function skyPlace({world,storm,exile,biome,sun,cover,fall,west,settled,titan,own,steed}:Sky){
  const time=5e6;let best={miss:9,system:'',body:0,lat:0,lon:0,heading:0,time};
  for(const {id} of STAR_SYSTEMS){
    const system=starSystem(id)!,at=stellarPositions(system,time),planets=system.bodies.filter(b=>b.kind==='planet'||(own||world)&&b.kind==='moon');
    planets.forEach((b,body)=>{
      if(world&&b.id!==world)return;
      if(exile!==undefined&&(banishedAt(id,b.id)?.rank!==exile||!exoHuntBody({system:id,body:b.id}))||steed&&!steedWorld({system:id,body:b.id})||exile===undefined&&!world&&(own?identityOf(b).key!==own:b.biome!==biome)||settled&&!ecologyOf({system:id,body:b.id},b.biome).people||titan&&!ecologyOf({system:id,body:b.id},b.biome).titans.some(l=>l.plan===titan))return;
      const star=at.get(system.suns[0].id)!,p=at.get(b.id)!;
      const ray=rotateBody({x:star.x-p.x,y:star.y-p.y,z:star.z-p.z},b,time,true),n=Math.hypot(ray.x,ray.y,ray.z);
      for(let lat=-60;lat<61;lat+=5)for(let lon=-180;lon<180;lon+=5){
        const f=surfaceFrame({lat,lon}),d=(v:{x:number;y:number;z:number})=>(ray.x*v.x+ray.y*v.y+ray.z*v.z)/n;
        const w=exoWeather(b,{lat,lon},time),miss=Math.abs(d(f.up)-sun)*2+(cover===undefined?0:Math.abs(w.cover-cover))+(fall===undefined?0:Math.abs(w.fall-fall));
        const next=storm&&miss<best.miss?exoStorm(b,{lat,lon},time):null,ok=!storm||(storm==='here'?w.fury>.95&&(next?.for??0)>90:storm==='soon'?!!next&&next.in>=25&&next.in<=40:!next&&!w.fury);
        if(ok&&miss<best.miss)best={miss,system:id,body,lat,lon,time,heading:Math.atan2(d(f.east),d(f.north))+(west?0:.62)};
      }
    });
  }
  best.heading=Math.atan2(Math.sin(best.heading),Math.cos(best.heading));
  if(best.miss>.7)throw Error('Aucun ciel '+JSON.stringify({biome,sun,cover,fall,best}));
  return best;
}
function cityPlace({style,sun}:CityStage){
  for(const {id} of STAR_SYSTEMS){
    const system=starSystem(id)!,bodies=system.bodies.filter(b=>b.kind==='planet'||b.kind==='moon');
    for(const [body,b] of bodies.entries()){
      if(!hasCities(b)||!exoHuntBody({system:id,body:b.id}))continue;
      const ground=makeTerrain(b,[],id);
      for(let k=0;k<24;k++){
        const c=ground.cities.near(mul(surfaceFrame({lat:-50+k*4.3,lon:k*31-170}).up,b.radius),40000).map(n=>n.city).find(c=>!style||c.style===style);
        if(!c)continue;
        // The hour is free: wait for the wanted height of the star.
        let best={miss:9,time:0};
        for(let i=0;i<240;i++){
          const time=5e6+i*1800,at=stellarPositions(system,time),star=at.get(system.suns[0].id)!,q=at.get(b.id)!,ray=rotateBody({x:star.x-q.x,y:star.y-q.y,z:star.z-q.z},b,time,true),up=surfaceFrame(c).up;
          const miss=Math.abs((ray.x*up.x+ray.y*up.y+ray.z*up.z)/Math.hypot(ray.x,ray.y,ray.z)-sun)+.15*exoWeather(b,c,time).cover;
          if(miss<best.miss)best={miss,time};
        }
        if(best.miss<.3){const p=travel(c,2,c.radius+900,b.radius);return {c,place:{system:id,body,lat:p.lat,lon:p.lon,heading:0,time:best.time}};}
      }
    }
  }
  throw Error('Aucune cité '+style);
}
async function stage(o:Stage){
  localStorage.removeItem(HEARING_KEY);localStorage.removeItem(MANDATE_KEY);
  if(o.outcast)localStorage.setItem(HEARING_KEY,JSON.stringify(leaveClan(newHearings(),newExoHuntState(),0,jd)));
  if(o.mandate){
    const w=mandateOffers(newMandates(),newBanned())[0],r=acceptMandate(newMandates(),newBanned(),w,jd),land=o.mandate==='pod'?w.trace:w.body,planets=starSystem(w.system)!.bodies.filter(b=>b.kind==='planet');
    Object.assign(o,{system:w.system,body:planets.findIndex(b=>b.id===land)});
    const ground=exoHuntBody({system:w.system,body:w.trace})!,terrain=makeTerrain(ground,[],w.system);let site=null;
    for(let i=0;i<60&&!site;i++)site=missionSite({system:w.system,body:w.trace,kind:'kin',n:i,jd,site:null,step:'report',found:0,takes:0},travel({lat:o.lat,lon:o.lon},i*2.4,i*400,ground.radius),terrain);
    localStorage.setItem(MANDATE_KEY,JSON.stringify({...r,active:{...r.active!,site,step:o.mandate==='pod'?'trace':'hunt'}}));
    if(o.mandate==='pod'){const p=travel(site!,2.4,13,ground.radius);Object.assign(o,{lat:p.lat,lon:p.lon,heading:rangeTo(p,site!,ground.radius).bearing});}
    else{bannedTuning.meet.firstS=o.meetS??4;if(o.meetM)bannedTuning.meet.farM=o.meetM;for(const k of bannedTuning.ranks)k.hp=o.meetHp??k.hp;}
  }
  // Shortened for a robot that sees a few frames a second: the wait, the way and the wounds to give.
  if(o.sky?.exile!==undefined){bannedTuning.meet.firstS=o.meetS??4;if(o.meetM)bannedTuning.meet.farM=o.meetM;if(o.meetHp)for(const r of bannedTuning.ranks){r.hp=o.meetHp;if(o.meetHarm)r.damage=r.bolt=o.meetHarm;}}
  const town=o.city&&cityPlace(o.city),place=town?town.place:o.sky&&skyPlace(o.sky);
  if(place)Object.assign(o,place);
  if(o.quality)localStorage.setItem('yautja.spee.visual-v1',o.quality);
  const s=createSpeeState();s.siteId=MONACO.id;s.realtime=true;
  const log=newSpace({lat:43.72,lon:7.42});
  separate(log);
  if(!departSystem(log,o.system,jd))throw Error('Départ refusé');
  const f=log.interstellar!;
  stepStarflight(f,idle,f.leg!.duration);
  const planets=starSystem(o.system)!.bodies.filter(b=>o.moon?b.kind==='moon':b.kind==='planet'||(o.sky?.own||o.sky?.world||o.city)&&b.kind==='moon'),body=planets[o.body??0];
  if(f.anchor!==body.id){
    if(!starTarget(f,body.id)||!starCommand(f,'jump'))throw Error('Cible refusée');
    stepStarflight(f,idle,f.leg!.duration);
  }
  // Rotation and orbit are pure functions of the clock.
  if(place)f.time=place.time;
  exoCommand(log,'land');
  // A staged fight is played on level ground, facing the open: hills would hide the beast from the reticle.
  if(!place&&!o.ruin&&o.heading===undefined&&o.animals?.length){
    const ground=makeTerrain(body,[],o.system);let best={miss:9e9,lat:o.lat,lon:o.lon,heading:0};
    for(let i=0;i<220;i++){
      const p=travel(o,i*2.4,i*6,body.radius),h=ground.sample(p);
      if(ground.footing(p)-h>.2)continue;
      for(let k=0;k<8;k++){
        const heading=(k-4)*Math.PI/4;let miss=i*.01;
        for(const [off,far] of [[0,4],[0,9],[0,15],[0,25],[.7,7],[-.7,7],[Math.PI,6]])miss+=Math.abs(ground.sample(travel(p,heading+off,far,body.radius))-h);
        if(miss<best.miss)best={miss,lat:p.lat,lon:p.lon,heading};
      }
    }
    Object.assign(o,{lat:best.lat,lon:best.lon,heading:best.heading});
  }
  Object.assign(log.exo!,{lat:o.lat,lon:o.lon});
  stepExo(log,idle,13);exoCommand(log,'interact');exoCommand(log,'interact');
  const e=log.exo!,w={system:o.system,body:body.id};
  e.heading=o.heading??0;
  localStorage.removeItem(EVENT_KEY);
  if(o.event){
    const {kind,sun,age=20,distance=9,side=1,ahead=0}=o.event,ground=makeTerrain(body,[],o.system),from=Math.floor(f.time/2100),date=kind==='herd'?'migration' as const:'meteors' as const;let best=9,go=()=>{};
    const high=(p:{lat:number;lon:number},time:number)=>{const home=starSystem(o.system)!,at=stellarPositions(home,time),star=at.get(home.suns[0].id)!,q=at.get(body.id)!,r=rotateBody({x:star.x-q.x,y:star.y-q.y,z:star.z-q.z},body,time,true),{up}=surfaceFrame(p);return (r.x*up.x+r.y*up.y+r.z*up.z)/Math.hypot(r.x,r.y,r.z);};
    for(let n=from;n<from+240;n++){
      const d=occurrence(w,date,n),mid=(d.start+d.end)/2,miss=Math.abs(high(e,mid)-sun)+.6*Math.max(0,exoWeather(body,e,mid).cover-.25);
      if(miss>=best)continue;
      if(kind==='sky'){best=miss;go=()=>{f.time=d.start+40;e.heading=radiantOf(w,d.n).bearing;};continue;}
      if(kind==='stone'){
        const s=strikesNear(w,d,e,ground).filter(v=>ironOf(v)>1&&ground.footing(v)-ground.sample(v)<.2).sort((a,b)=>rangeTo(e,a,body.radius).distance-rangeTo(e,b,body.radius).distance)[0];if(!s)continue;
        best=miss;go=()=>{f.time=s.time+age;Object.assign(e,travel(s,side,distance+craterOf(s),body.radius));e.heading=rangeTo(e,s,body.radius).bearing;};continue;
      }
      const h=herdsNear(w,d,e,ground)[0];if(!h)continue;
      best=miss;go=()=>{f.time=h.start+eventTuning.migration.lastS*.45;const p=onRoute(h,leadAt(h,f.time)+ahead,side*distance,body.radius),q=onRoute(h,leadAt(h,f.time)-30,0,body.radius);Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=distance?rangeTo(e,q,body.radius).bearing:p.heading;};
    }
    if(best===9)throw Error('Aucun événement');go();if(o.event.up)e.pitch=o.event.up;if(o.event.sky)e.heading=radiantOf(w,Math.round(eventAt(w,'meteors',f.time).n)).bearing;delete (e as {turn?:number}).turn;
  }
  localStorage.removeItem(WRATH_KEY);
  if(o.wrath){
    const {kind,sun,t,distance,aside=0}=o.wrath,ground=makeTerrain(body,[],o.system),R=body.radius,from=Math.floor(f.time/wrathTuning.everyS);let best=9,go=()=>{};
    /** Metres of ground that stand between two eyes. */
    const wall=(a:{lat:number;lon:number},b:{lat:number;lon:number})=>{const r=rangeTo(a,b,R),ya=ground.sample(a)+2.4,yb=ground.sample(b)+3;let most=0;for(let i=1;i<9;i++)most=Math.max(most,ground.sample(travel(a,r.bearing,r.distance*i/9,R))-ya-(yb-ya)*i/9);return most+Math.max(0,Math.abs(yb-ya)/Math.max(8,r.distance)-.25)*20;};
    const high=(p:{lat:number;lon:number},time:number)=>{const home=starSystem(o.system)!,at=stellarPositions(home,time),star=at.get(home.suns[0].id)!,q=at.get(body.id)!,r=rotateBody({x:star.x-q.x,y:star.y-q.y,z:star.z-q.z},body,time,true),{up}=surfaceFrame(p),l=Math.hypot(r.x,r.y,r.z);return (r.x*up.x+r.y*up.y+r.z*up.z)/l;};
    for(let n=from;n<from+900;n++){
      const d=wrathDate(w,n);if(d.kind!==kind)continue;
      const miss=Math.abs(high(e,(d.start+d.end)/2)-sun)+.6*Math.max(0,exoWeather(body,e,d.start).cover-.35);if(miss>=best)continue;
      const site=wrathsNear(w,d,e,ground).find(v=>ground.footing(v.site)-ground.sample(v.site)<.2);if(!site)continue;
      const run=site.nature.form==='surge'?wall(travel(site.site,site.bearing,distance-10,R),travel(site.site,site.bearing,-40,R))*.2:0;if(miss+run>=best)continue;
      best=miss+run;go=()=>{
        const {form}=site.nature,runs=form==='surge',walks=form==='vortex';let to=site.site as {lat:number;lon:number};
        f.time=runs?(d.start+d.end)/2-t:d.start+t;
        // In the path of what runs, beside what walks, near what stays.
        if(runs){Object.assign(e,travel(travel(site.site,site.bearing,distance-10,R),site.bearing+Math.PI/2,aside,R));to=travel(e,site.bearing+Math.PI,30,R);}
        else{if(walks)to=eyeOf(site,f.time,R);
          if(form==='bloom')to=site.spikes.filter(s=>gemsOf(s)>1&&f.time-s.time>-2)[0]??to;
          if(form==='quake')to=site.cracks.filter(c=>c.time<f.time-.6)[0]?.at[4]??to;
          if(form==='geysers')to=site.jets.slice().sort((a,b)=>jetOf(b,site,f.time+.8)-jetOf(a,site,f.time+.8))[0];
          if(form==='bolts'||form==='rain'||form==='ebb'||form==='pulse')Object.assign(e,travel(site.site,1,distance,R));
          else{let gap=1e9;for(let k=0;k<12;k++){const p=travel(to,k*Math.PI/6,distance,R),h=wall(p,to);if(h<gap&&ground.footing(p)-ground.sample(p)<.2){gap=h;Object.assign(e,{lat:p.lat,lon:p.lon});}}}}
        e.heading=rangeTo(e,to,R).bearing;
      };
    }
    if(best===9)throw Error('Aucune catastrophe '+kind);go();if(o.wrath.up)e.pitch=o.wrath.up;delete (e as {turn?:number}).turn;
  }
  if(o.ruin){
    const ground=makeTerrain(body),{kind,at,look,read,others=0}=o.ruin,all=ruinsNear(w,e,9000,ground).map(n=>n.site);
    const site=all.find(n=>n.kind===kind)!;
    Object.assign(e,ruinPoint(site,...at,body.radius));
    e.heading=rangeTo(e,ruinPoint(site,...look,body.radius),body.radius).bearing;
    const visits=all.filter(n=>n!==site).slice(0,others).map(({x,y,z})=>({...w,x,y,z,read:[0,1,2,3],jd}));
    if(read)visits.push({...w,x:site.x,y:site.y,z:site.z,read,jd});
    localStorage.setItem(RUIN_KEY,JSON.stringify({version:1,visits} satisfies RuinRegister));
  }
  if(o.arms)localStorage.setItem(ARSENAL_KEY,JSON.stringify({...newLoadout(),...o.arms}));
  if(o.gear)localStorage.setItem(GEAR_KEY,JSON.stringify({...newGearRegister(),...o.gear}));
  if(o.vein){
    // Three metres short of the nearest outcrop, facing it.
    const {vein}=veinsNear(newGearRegister(),w,e,400,makeTerrain(body))[0];
    Object.assign(e,travel(vein,2,2.8,body.radius));delete (e as {turn?:number}).turn;
    e.heading=rangeTo(e,vein,body.radius).bearing;
  }
  if(o.titan){
    // The nearest colossus of this plan, on the round it walks there, seen from this far.
    localStorage.removeItem(TITAN_KEY);
    const date=missionJD(s),ground=makeTerrain(body);let at={lat:e.lat,lon:e.lon},done=false;
    for(let i=0;i<220&&!done;i++){
      const hit=titansNear(newTitanRegister(),w,at,2600,ground,date).find(n=>titanOf(n.site).plan===o.titan!.plan);
      if(hit){const t=wakeTitan(hit.site,body.radius),limb=titanBuild(titanOf(hit.site)).limbs[0],p=o.titan.grab&&limb?travel(onTitan(t,limb.sole[0],limb.sole[2],body.radius),t.heading+limb.side*Math.PI/2,limb.r*hit.site.size+1.2,body.radius):travel(t.at,t.heading+(o.titan.side??.5),o.titan.distance,body.radius);Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=rangeTo(e,t.at,body.radius).bearing;done=true;}
      else{const p=travel(at,i*2.4,3000,body.radius);at={lat:p.lat,lon:p.lon};}
    }
    if(!done)throw Error('Aucun colosse '+o.titan.plan);
  }
  localStorage.removeItem(MOUNT_KEY);localStorage.removeItem(HOUND_KEY);
  // Nobody else unless a scene asks for them: the other scenes are about one hunter.
  if(o.party===null)localStorage.removeItem(PARTY_KEY);else localStorage.setItem(PARTY_KEY,JSON.stringify({version:1,along:o.party??[]}));
  if(o.guard===undefined)localStorage.removeItem(CLIMATE_KEY);else localStorage.setItem(CLIMATE_KEY,JSON.stringify({version:1,guard:o.guard}));
  if(o.hound){
    const {breed,distance,bearing=1.2,order='heel',mates=0,...rest}=o.hound,p=travel(e,e.heading+bearing,distance,body.radius);let r=newHoundRegister();
    for(let i=0;i<=mates;i++)r=answerKennel(r,{type:'adopt',breed},{takes:99,jd:jd+i*.37});
    localStorage.setItem(HOUND_KEY,JSON.stringify(amendHound(r,r.active!,{...rest,order,at:{...w,lat:p.lat,lon:p.lon,heading:e.heading}})));
  }
  if(o.steed){
    const ground=makeTerrain(body),flat=(p:{lat:number;lon:number})=>[8,20,40].reduce((n,d)=>n+[0,1.57,3.14,4.71].reduce((m,a)=>m+Math.abs(ground.sample(travel(p,a,d,body.radius))-ground.sample(p))/d,0),0);
    if(o.steed.own){
      let at={lat:e.lat,lon:e.lon},best=9;
      for(let i=0;i<500;i++){const p=travel(e,i*2.4,i*5,body.radius),n=flat(p);if(n<best&&ground.footing(p)-ground.sample(p)<.2){best=n;at={lat:p.lat,lon:p.lon};}}
      Object.assign(e,at);const p=travel(e,e.heading+.25,o.steed.distance,body.radius);
      localStorage.setItem(MOUNT_KEY,JSON.stringify(adopt(newMountRegister(),{id:'epreuve/1',kind:o.steed.own,seed:.37,from:w,at:{...w,lat:p.lat,lon:p.lon,heading:e.heading-1.3}},jd)));
    }else{
      let at={lat:e.lat,lon:e.lon},hit;
      for(let i=0;i<120&&!hit;i++){hit=steedsNear(w,at,1500,ground).filter(n=>flat(n.site)<1.6)[0];if(!hit){const p=travel(at,i*2.4,1800,body.radius);at={lat:p.lat,lon:p.lon};}}
      if(!hit)throw Error('Aucun destrier');
      const p=travel(hit.site,2.1,o.steed.distance,body.radius);Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=rangeTo(e,hit.site,body.radius).bearing;
    }
  }
  if(o.vista==='fleuve'){
    // On the bank of the nearest river, looking along it.
    const ground=makeTerrain(body),at=(p:{lat:number;lon:number})=>{const v=mul(surfaceFrame(p).up,body.radius);return ground.stream(v.x,v.y,v.z);};
    const flat=(p:{lat:number;lon:number})=>Math.abs(ground.sample(travel(p,0,20,body.radius))-ground.sample(travel(p,Math.PI,20,body.radius)));
    let done=false;
    for(let i=0;i<9000&&!done;i++){
      const p=travel(e,i*2.4,i*.8,body.radius),v=Math.abs(at(p));
      if(v<1.5||v>1.8||flat(p)>7)continue;
      const along=[...Array(24).keys()].map(k=>k*Math.PI/12).sort((a,b)=>[15,35,70].reduce((n,d)=>n+Math.min(3,Math.abs(at(travel(p,a,d,body.radius))))-Math.min(3,Math.abs(at(travel(p,b,d,body.radius)))),0))[0];
      Object.assign(e,{lat:p.lat,lon:p.lon,heading:Math.atan2(Math.sin(along),Math.cos(along))});done=true;
    }
    if(!done)throw Error('Aucun fleuve');
  }else if(o.vista==='repere'||o.vista==='dedans'){
    const ground=makeTerrain(body),from={lat:e.lat,lon:e.lon},all=landmarksNear(w,from,6000,ground).filter((n,i,l)=>l.findIndex(k=>k.site.kind===n.site.kind)===i),{site}=(o.mark?all.find(n=>n.site.kind===o.mark):all[(o.nth??0)%all.length])!;
    if(o.vista==='dedans'){const p=travel(site,site.heading+Math.PI,1.1*site.size,body.radius);Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=site.heading;}
    const far=5.5*site.size,ok=[...Array(12).keys()].map(k=>travel(site,k*.5236,far,body.radius)).sort((a,b)=>Math.abs(ground.sample(a)-site.floor)-Math.abs(ground.sample(b)-site.floor))[0];
    if(o.vista==='repere'){Object.assign(e,{lat:ok.lat,lon:ok.lon});e.heading=rangeTo(e,site,body.radius).bearing;}
  }else if(o.vista&&o.vista!=='plaine'){
    const ground=makeTerrain(body),from={lat:e.lat,lon:e.lon};let best=-1;
    for(let i=0;i<900;i++){
      const at=travel(from,i*2.4,i*5,body.radius),h=ground.sample(at);
      if(Math.abs(ground.sample(travel(at,1,3,body.radius))-h)>1.2)continue;
      for(let k=0;k<8;k++){
        const bearing=k*Math.PI/4;let score=0;
        const rise=(d:number)=>ground.sample(travel(at,bearing,d,body.radius))-h;
        if(o.vista==='foot')score=Math.min(.6,rise(320)/320)+Math.min(.6,rise(480)/480)-Math.abs(rise(60))/40-Math.abs(rise(130))/80;
        else if(o.vista==='wall')score=(rise(26)-rise(9))/17-Math.abs(rise(8))/8;
        else for(const d of [45,90,160,260])score-=Math.max(-1.1,rise(d)/d);
        if(score>best){best=score;Object.assign(e,{lat:at.lat,lon:at.lon,heading:Math.atan2(Math.sin(bearing),Math.cos(bearing))});}
      }
    }
  }
  if(o.snare||o.hamlet){
    // The nearest plant of this habit, or the hamlet at this distance: found on real worlds, never invented.
    localStorage.removeItem(NATURALIST_KEY);
    const date=missionJD(s),ground=makeTerrain(body);let at={lat:e.lat,lon:e.lon},done=false;
    for(let i=0;i<60&&!done;i++){
      const all=o.snare?snaresNear(newNaturalist(),w,at,500,ground,date).filter(n=>o.snare==='any'||(lineage(n.site.lineage) as Snare).plan===o.snare):hamletsNear(w,at,2600,ground);
      if(all.length){
        const {site}=all[0],p=travel(site,site.heading+(o.hamlet?.5*site.seed:.3),o.hamlet||10,body.radius);
        Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=rangeTo(e,site,body.radius).bearing;done=true;
      }else{const p=travel(at,i*2.4,o.snare?700:3000,body.radius);at={lat:p.lat,lon:p.lon};}
    }
    if(!done)throw Error('Aucun lieu '+(o.snare??'habité'));
  }
  localStorage.removeItem(MISSION_KEY);
  if(o.errand){
    if(o.errand.fuse)missionTuning.wreck.fuseS=o.errand.fuse;
    const q=o.errand,terrain=makeTerrain(body,[],o.system),r=acceptMission(newMissionRegister(),q.kind,missionJD(s)),m={...r.active!,...w};
    let site=null;for(let i=0;i<60&&!site;i++)site=missionSite(m,travel(e,i*2.4,i*400,body.radius),terrain);
    if(!site)throw Error('Aucun terrain pour '+q.kind);
    Object.assign(m,{site,step:q.step,found:q.found??(q.kind==='trail'&&q.step!=='find'&&q.step!=='track'?missionTuning.trail.traces:0)});
    localStorage.setItem(MISSION_KEY,JSON.stringify({...r,active:m}));
    const goal=q.from==='site'?site:q.from==='body'?bodySite(m,body.radius):q.from==='core'?sitePoint(site,missionTuning.wreck.coreAt as [number,number],body.radius):bloodTrail(m,body.radius)[q.found??0];
    const p=travel(goal,site.heading+(q.side??Math.PI),q.distance,body.radius);Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=rangeTo(e,goal,body.radius).bearing;
    if(q.ship!==undefined){const at=travel(goal,site.heading+2,q.ship,body.radius);e.ship={...e.ship!,lat:at.lat,lon:at.lon};}
  }else if(o.fire==='none'){
    // Level ground, for a shelter of one's own.
    const terrain=makeTerrain(body),from={lat:e.lat,lon:e.lon};
    for(let i=0;i<900;i++){
      const p=travel(from,i*2.4,i*4,body.radius),at={lat:p.lat,lon:p.lon,heading:e.heading};
      if(typeof campSite({world:w,terrain,at,ship:null,digs:[]})!=='string'&&!firesNear(newCampRegister(),w,at,80,missionJD(s),terrain).length){Object.assign(e,at);break;}
    }
  }else if(o.fire){
    // At the edge of this person's fire, facing the seat.
    const terrain=makeTerrain(body),hit=firesNear(newCampRegister(),w,e,9000,missionJD(s),terrain).find(n=>n.fire.who===o.fire);
    if(!hit)throw Error('Aucun feu '+o.fire+' '+fireSpan(missionJD(s)));
    const p=travel(hit.fire,hit.fire.heading+1.95,3.1,body.radius);
    Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=rangeTo(e,hit.fire,body.radius).bearing;
    localStorage.removeItem(CAMP_KEY);
  }
  // Clear ground around the hunter: only the staged residents remain in reach.
  const biosphere=log.biosphere!;
  for(const h of biosphere.regions)h.animals=[];
  let spot:[number,number]=[0,0];
  if(town&&o.city){
    localStorage.removeItem(CITY_KEY);
    const {c}=town,near=(l:City['lots'][number])=>Math.hypot(l.x-70,l.z-70),at=o.city.at;
    const roof=c.lots.filter(l=>l.parts[0]?.h>9&&l.parts[0].h<24&&!l.parts[0].round).sort((a,b)=>near(a)-near(b))[0];
    spot=typeof at==='string'?[roof.x-roof.parts[0].w+1.2,roof.z-roof.parts[0].d+1.2]:at;
    const p=cityGround(c,...spot,body.radius),l=cityGround(c,...(o.city.look??[0,0] as [number,number]),body.radius);
    Object.assign(e,{lat:p.lat,lon:p.lon});e.heading=rangeTo(e,l,body.radius).bearing;
  }
  // A ship 26 m behind leaves the whole view to the encounter.
  e.ship={...travel(e,e.heading+Math.PI,o.away??26,body.radius),heading:e.heading};delete (e.ship as {turn?:number}).turn;
  if(town){const a=Math.hypot(...spot)||1,out=town.c.radius+60;const q=cityGround(town.c,spot[0]/a*out,(spot[1]||1)/a*out,body.radius);e.ship={lat:q.lat,lon:q.lon,heading:0};}
  e.floor=makeTerrain(body,log.exoDigs,o.system,log.exoGalleries).footing(e);
  o.animals.forEach((animal,index)=>{
    const p=travel(e,e.heading+animal.bearing,animal.distance,body.radius),pos=mul(surfaceFrame(p).up,body.radius);
    const cell=regionOf(pos),plot=plotIndex(pos),home={lat:p.lat,lon:p.lon};
    let h=biosphere.regions.find(r=>regionKey(r)===regionKey(cell));
    if(!h){h={...w,...cell,plots:Array(27).fill(null),animals:[],ticks:0,births:0,kills:0,losses:0,migrations:0,drills:0} as Habitat;biosphere.regions.push(h);}
    h.plots[plot]??={...home,food:.9,stress:0,litter:0};
    h.animals.push({...specimen(w,animal,index),...home,home,plot,heading:animal.heading??0,stride:0,activity:'rest'} as Resident);
  });
  if(o.call)localStorage.setItem(CALLS_KEY,JSON.stringify({...newCallRegister(),active:{kind:o.call,jd,start:{takes:0,worlds:[],sites:0}}}));
  if(o.altitude){Object.assign(e,{phase:'flight',onFoot:false,altitude:o.altitude,ship:null,motion:0});}
  s.phase='space';s.space=log;s.third=o.third??true;
  await createSpeeStore().save(s);
  const catalogue=o.surveyed?[{...w,sightings:o.surveyed.map(niche=>({niche,jd})),core:false}]:[];
  const save=Object.assign(newExoHuntState(),{catalogue},o.hunt);
  const text=encodeExoHuntState(save,null);
  if(!text)throw Error('Registre de départ refusé');
  localStorage.setItem(EXO_HUNT_KEY,text);
  localStorage.removeItem(RIVAL_KEY);
  if(o.rival){
    const span=(n:Resident)=>rangeTo(e,n,body.radius).distance,a=log.biosphere!.regions.flatMap(h=>h.animals).filter(n=>n.hunter).sort((x,y)=>span(x)-span(y))[0],{wounds,dodge=0,parry=0,veil=0,won=false}=o.rival;
    let r=newRivals();for(const n of [0,1])r=remember(r,w,a,{wounds,dodge,parry,veil,hurt:0},won,jd-2+n);
    if(!r.beasts.length)throw Error('Rivale refusée');
    localStorage.setItem(RIVAL_KEY,JSON.stringify(r));
  }
}
/** Free flight beside the roost of a banished hunter of this rank. */
async function star({rank,third=false,ship,armed}:{rank?:number;third?:boolean;ship?:FoeShip;armed?:boolean}){
  if(armed){
    const w=STAR_SYSTEMS.flatMap(s=>banishedIn(s.id)).findLast(f=>foeShip(f)==='harponneur')!;
    localStorage.setItem('spee.star.duels',JSON.stringify({version:1,wins:[{system:w.system,body:w.body,jd}]}));
  }
  localStorage.setItem('yautja.spee.visual-v1','eco');
  for(const {id} of STAR_SYSTEMS)for(const foe of banishedIn(id)){
    const body=starSystem(id)!.bodies.find(b=>b.id===foe.body)!;
    if(rank!==undefined&&foe.rank!==rank||ship&&foeShip(foe)!==ship||body.kind!=='planet')continue;
    const s=createSpeeState();s.siteId=MONACO.id;s.realtime=true;
    const log=newSpace({lat:43.72,lon:7.42});separate(log);
    if(!departSystem(log,id,jd))continue;
    const f=log.interstellar!;stepStarflight(f,idle,f.leg!.duration);
    if(f.anchor!==body.id&&(!starTarget(f,body.id)||!starCommand(f,'jump')))continue;
    if(f.leg)stepStarflight(f,idle,f.leg.duration);
    f.charge=100;f.warning='';
    s.phase='space';s.space=log;s.third=third;
    await createSpeeStore().save(s);
    return foe.name;
  }
  throw Error('Aucun repaire');
}
/** An honest register: every row passes the strict reader, as if it had been hunted. */
async function trophies({hung,carried,systems,faults=[]}:{hung:number;carried:number;systems:string[];/** Shameful kills, after the others. */ faults?:('pregnant'|'nursing'|'helpless')[]}){
  const takes:ExoTake[]=[],styles=['duel','stalk','ordinary'] as const;
  for(let i=0;i<hung+carried+faults.length;i++){
    const shame=faults[i-hung-carried],system=systems[i%systems.length],planets=starSystem(system)!.bodies.filter(b=>b.kind==='planet');
    const body=planets[i%planets.length],w={system,body:body.id},niche:Niche=i%3===1?'alpha':'stalker';
    const lat=10+i*.02,lon=-40+i*.1,{seed}=specimen(w,{niche,distance:0,bearing:0},i),weapon=i%4===3?'plasma':'blade',style=shame??styles[i%3];
    const value=exoHonorValue(exoSpecies(w,niche)!.huntValue,style,weapon);
    takes.push({id:exoResidentId({...w,...regionOf(mul(surfaceFrame({lat,lon}).up,body.radius))},seed),...w,niche,lat,lon,
      tick:(i+1)*8000,jd,weapon,style,value,takenJd:shame?null:jd,hungJd:i<hung?jd:null});
  }
  const save=Object.assign(newExoHuntState(),{tick:takes.length*8000,takes,honor:takes.reduce((n,t)=>n+t.value,0)});
  const text=encodeExoHuntState(save,null);
  if(!text)throw Error('Registre du mur refusé');
  localStorage.setItem(EXO_HUNT_KEY,text);
}
/** Aboard the clan ship, on foot, wherever its rooms allow. */
async function aboard({x,z,yaw}:{x:number;z:number;yaw:number}){
  const s=createSpeeState();s.phase='hangar';s.player.x=x;s.player.z=z;s.yaw=yaw;
  if(!isSpeeState(s))throw Error('Place refusée à bord');
  await createSpeeStore().save(s);
}
/** The limbs the view finds, for a recipe that must walk to a tree. */
const crowns=ExoHabitat.prototype.limbs;
ExoHabitat.prototype.limbs=function(...a){return (globalThis as {speeLimbs?:unknown}).speeLimbs=crowns.apply(this,a);};
/** Pieces already taken: two worn, one still raw, the others on their shelf. */
function pieces(){
  const w={system:STAR_SYSTEMS[1].id,body:starSystem(STAR_SYSTEMS[1].id)!.bodies.find(b=>b.kind==='planet')!.id},register=newRitesRegister();
  const rows:[Part,Piece['state'],boolean][]=[['tooth','raw',false],['spine','ready',true],['tooth','ready',true],['horn','ready',false],['claw','ready',false],['bone','ready',false],['hide','ready',false],['tooth','ready',false]];
  register.pieces=rows.map(([part,state,worn],i)=>({...w,id:'corps-'+i+'/'+part,part,niche:i%3===1?'alpha':'stalker',jd,quality:'blooded',state,worn,studied:false}));
  if(!validRites(register))throw Error('Registre des rites refusé');localStorage.setItem(RITES_KEY,JSON.stringify(register));
}
/** Read the real committed slot. Never let a browser key from an earlier
 * session satisfy a check of the currently loaded player's progress. */
async function savedRecord(key:string) {
  const s=await createSpeeStore().load();
  const entry=key===GEAR_KEY?s?.survivor?.gear:
    key==='spee.exo.hunter'&&s?.survivor?{version:1,hunter:s.survivor.hunter}:s?.records?.entries[key];
  return entry===undefined?null:JSON.stringify(entry);
}
Object.assign(globalThis,{speeRecord:savedRecord,speePieces:pieces,
  /** A war already declared, so that its map is known beforehand. */
  /** `won`: every point but the chief's is already taken, one true result after the other. */
  speeWar(clan:string,entropy:number,won=false){
    let r=declareWar(newConquest(),clan,entropy,1);
    for(let t=2;won&&t<200;t++){const c=campaignOf(r,clan)!,p=c.regions.flatMap(q=>q.points).find(q=>battleKind(q)!=='duel'&&!warIssue(c,q.id));if(!p)break;r=warResult(r,clan,p.id,'victory',t).register??r;}
    localStorage.setItem(CONQUEST_KEY,JSON.stringify(r));},
  speeAboard:aboard,speeStage:stage,speeStar:star,speeHangar:trophies,speeMount:()=>{
  createRoot(document.getElementById('game')!).render(<SpeeMode onExit={()=>{}}/>);
}});
