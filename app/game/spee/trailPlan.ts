import {DIFFICULTY_BY_ID,MISSION_BY_ID} from '../data';
import type {EnemyWaveDefinition,MissionId} from '../types';
import {ECOLOGY_V8_BOSS_ENEMY_IDS,ecologyV8EnemyForId} from '../ecologyV8';
import {createEcologyEncounterDeck,ecologyEncounterEnemyAt,ecologyV8RuntimeProfile} from '../ecologyEncounterV8';
import {enemyV7ForId,enemyV7ForWave,isEnemyV7RosterEncounter} from '../enemyRosterV7';
import {PLANETARY_DESTINATIONS_V1} from '../systems/planetaryDestinationsV1';
import {safeObjectiveGroundPositions,resolveNearestSafeGroundX} from '../systems/worldBlueprints';
import {insideLane} from './fieldLanes';
import {isArmorBreakPillarV1} from '../systems/huntCodeV1';
import {starSystem} from './starCatalog';
import {fieldAtlas,fieldX,FIELD_SCALE as U,type FieldSite,type FieldXY} from './fieldAtlas';

/** The immutable parts of a sortie are rebuilt from the same mission,
 * encounter number, body and world plate as the campaign. No duplicating
 * a bestiary, source blueprints, geometry buffers or authored copy in saves. */
export const trailWorlds=PLANETARY_DESTINATIONS_V1.filter(p=>p.missionId);
export const hunter=DIFFICULTY_BY_ID.hunter;
export type Beacon=FieldXY&{id:string;y:number};
export type TrailKey={mission:MissionId;visit:number};
type Template=Pick<EnemyWaveDefinition,'health'|'damage'|'moveSpeed'>;
function profile(species:string){
  const creature=ecologyV8EnemyForId(species);
  const v=creature&&ecologyV8RuntimeProfile(creature);
  const g=enemyV7ForId(species);
  const kind=v?.kind??g?.runtimeKind??(/cryo|hound|beast/.test(species)?'beast':
    /bad-blood|yautja/.test(species)?'yautja':'human');
  const width=v?.width??g?.width??(kind==='beast'?104:kind==='human'?66:74);
  const height=v?.height??g?.height??(kind==='beast'?84:kind==='human'?94:112);
  return {v,kind,width,height,name:creature?.name??g?.name};
}

/** Clearance applies to a whole body even when its feet fly above
 * the ground. A line of fire to a head inside a slab is never possible. */
export function intersectsDeck(site:FieldSite,x:number,z:number,r:number,h:number,lift=0){
  const y=site.height(x,z)-site.origin.level+lift;
  return !!site.lanes?.decks.some(d=>insideLane(d,x,z,r)&&y<d.y+.04&&y+h>d.y-d.h-.04);
}
function free(site:FieldSite,x:number,prefer:number,r:number,peers:FieldXY[]=[],h=0,lift=0){
  let fallback:FieldXY|undefined;
  for(let i=0;i<75;i++){
    const z=prefer+Math.ceil(i*.5)*.64*(i%2?1:-1);
    if(Math.abs(z)>13.75||site.solid(x,z,r)||h&&intersectsDeck(site,x,z,r,h,lift))continue;
    fallback??={x,z};
    if(peers.every(p=>Math.hypot(p.x-x,p.z-z)>=r+1))return {x,z};
  }
  return fallback??{x,z:prefer};
}
function soldier(site:FieldSite,id:string,species:string,template:Template,trigger:string,delay:number,
  left:number,slot:number,peers:FieldXY[]){
  const w=site.blueprint!,arena=w.bossArena;
  const {v,kind,width,height,name}=profile(species);
  const rear=trigger==='extract',guard=trigger==='support';
  const bounds=rear?{minX:arena.x+arena.width*.7,maxX:w.extraction.x-140}:
    {minX:w.spawn.x+width/2,maxX:arena.x-width/2-40};
  const center=left+width/2;
  const x=fieldX(guard?center:resolveNearestSafeGroundX(w,center,bounds,width/2+28)??center);

  const ranged=v?v.attackStyle==='ranged':kind!=='beast'&&!species.includes('initiate');
  const y=v?.mobility==='flying'?(92+(id.length%4)*14)*U:0;
  const p=free(site,x,[-.1,-3.6,3.54,-6.8,6.6][slot%5],Math.max(.39,width*U*.4),peers,height*U,y);
  return {...p,y,id,species,kind,name:name??(kind==='beast'?'Coureur':kind==='human'?'Garde':'Exilé'),
    width:width*U,height:height*U,speed:template.moveSpeed*U*(v?.speedScale??1),
    max:template.health*hunter.enemyHealthMultiplier*(v?.healthScale??1),
    damage:template.damage*hunter.enemyDamageMultiplier*(v?.damageScale??1),
    fixed:v?.mobility==='stationary',trigger,delay:Math.round(delay*60),patrol:(guard?arena.width:rear?260:190)*U,
    cooldown:.55+(id.length*.17+left*.013)%.85,ranged,predator:v?.aggression==='predator'};
}
export type Patrol=ReturnType<typeof soldier>;
function assemble(site:FieldSite,m:MissionId,visit:number){
  const mission=MISSION_BY_ID[m],w=site.blueprint!,arena=w.bossArena;
  const count=(kind:'scan'|'recover'|'hunt')=>mission.objectives.find(o=>o.kind===kind)?.targetCount??0;
  function beacon(id:string,left:number,above:number,z:number,r=.57):Beacon{
    const x=fieldX(left),p=free(site,x,z,r);
    return {...p,id,y:above*U};
  }
  const n=count('scan');
  const traces=Array.from({length:n},(_,i)=>beacon('trace-'+(i+1),
    w.width*(n===1?.24:.11+.26*i/(n-1)),i%2?w.floorY-395:36,i%2?-4:0));
  const minX=w.width*.44;
  const relics=safeObjectiveGroundPositions(w,count('recover'),{minX,maxX:Math.max(minX,arena.x-420)})
    .map((x,i)=>beacon('technology-'+(i+1),x,34,0));
  const consoles=m!=='volcano-bad-blood'?[]:[.2,.5,.8].map((t,i)=>
    beacon('purge-'+'abc'[i],arena.x+t*arena.width,46,i%2?3.5:-3.5));
  const extraction=beacon('exit',w.extraction.x,0,0);
  const species=ECOLOGY_V8_BOSS_ENEMY_IDS[m]??'boss-'+m;
  const {v}=profile(species),beast=mission.boss.silhouette==='beast';
  const width=v?Math.max(156,Math.round(v.width*1.38)):beast?168:106;
  const height=v?Math.max(142,Math.round(v.height*1.32)):beast?142:154;
  const left=arena.x+Math.min(arena.width*.48,arena.width-width-60);
  const boss={...free(site,fieldX(left+width/2),0,width*U*.42,[],height*U),species,
    max:mission.boss.maxHealth*hunter.enemyHealthMultiplier,speed:mission.boss.moveSpeed*U,
    width:width*U,height:height*U,lo:fieldX(arena.x+30+width/2),hi:fieldX(arena.x+arena.width-30-width/2)};
  const waves=mission.enemyWaves;
  const deck=isEnemyV7RosterEncounter(m,visit)?[]:createEcologyEncounterDeck(m,visit,waves.reduce((n,v)=>n+v.count,0));
  const force:Patrol[]=[];
  for(const wave of waves)for(let i=0;i<wave.count;i++){
    const k=force.length,entry=ecologyEncounterEnemyAt(deck,k)??enemyV7ForWave(wave.id,i);
    // Keep the 120-unit spawn jitter, repeatable across a reload.
    const jitter=((Math.imul(visit+1,79)+w.wind.seed+(k+3)*47)>>>0)%120;
    const start=(wave.trigger==='start'?.17:.4)+((i+k*.61)%wave.count)*.28/wave.count;
    force.push(soldier(site,wave.id+'-'+i,entry?.id??wave.archetype,wave,wave.triggerId??'start',
      i*wave.spawnDelaySeconds,Math.max(120,Math.min(w.width-220,w.width*start+jitter)),k,force));
  }
  const last=waves[waves.length-1],num=Math.max(2,Math.min(4,mission.threatLevel-1));
  const start=arena.x+arena.width*.7,end=w.extraction.x-140;
  for(let i=0;i<num;i++){
    const entry=ecologyEncounterEnemyAt(deck,force.length);
    force.push(soldier(site,'extraction-'+i,entry?.id??last.archetype,last,'extract',
      i*Math.max(.45,last.spawnDelaySeconds),start+(end-start)*(i+1)/(num+1),i,force));
  }
  if(m==='jungle-vey'||m==='ice-cryostalker'){
    const human=m==='jungle-vey';
    const stats=human?{health:150,damage:14,moveSpeed:90}:{health:70,damage:14,moveSpeed:190};
    for(let i=0;i<2;i++)force.push(soldier(site,'relief-'+i,human?'heavy':'cryostalker-runner',stats,
      'support',0,left+(i?270:-260),i,force));
  }
  const pillars=site.boxes.filter(b=>b.kind==='cover').flatMap((b,i)=>
    isArmorBreakPillarV1(w.covers[i],false)?[{...b,id:w.covers[i].id}]:[]);
  return {site,w,mission,arena,visit,pillars,traces,hunt:count('hunt'),relics,consoles,boss,force,extraction};
}
export type TrailPlan=ReturnType<typeof assemble>;
const plans=new WeakMap<TrailKey,TrailPlan>();
export function trailPlan(key:TrailKey){
  const old=plans.get(key);
  if(old&&old.mission.id===key.mission&&old.visit===key.visit)return old;
  const d=trailWorlds.find(p=>p.missionId===key.mission);
  const b=d&&starSystem(d.systemId)?.bodies.find(p=>p.id===d.bodyId);
  const site=b&&fieldAtlas(b)?.sites[0];
  if(site?.mission!==key.mission||!site?.blueprint)return;
  const plan=assemble(site,key.mission,key.visit);
  plans.set(key,plan);
  return plan;
}
