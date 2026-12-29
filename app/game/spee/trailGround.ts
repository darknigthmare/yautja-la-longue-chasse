import {hazardPhaseAt} from '../systems/worldBlueprints';
import {huntCourseDepthAtV1,huntDangerTouchesV1,stepHuntCourseV1,type HuntDangerHitV1,type HuntDangerZoneV1,
  type HuntCourseFrameV1} from '../systems/huntCourseV1';
import {huntPlanetCodeBrokenV1,huntPlanetCodeV1,type HuntPlanetFactsV1} from '../systems/huntPlanetCodeV1';
import {courseX,deckBelow,insideLane} from './fieldLanes';
import {fieldX,FIELD_SCALE as U} from './fieldAtlas';
import {aim,hurt,type TrailFrame} from './trailFight';
import {hunter} from './trailPlan';
import {clamp,dt,finished,type Trail} from './trailState';

type Danger={id:string;kind:string;alert:boolean;x:number;y:number;z:number;w:number;h:number;d:number;progress:number};
export type TrailWeather={zones:Danger[];water:HuntCourseFrameV1['water'];veil:number};
const frames=new WeakMap<Trail,TrailWeather>();
export const trailWeather=(t:Trail)=>frames.get(t);
export function phaseNumber(f:TrailFrame):0|1|2|3{
  const {p,t}=f;
  if(t.entry===null||t.death!==null)return 0;
  const r=t.boss.hp/p.boss.max;
  return r<=.25?3:r<=.6?2:1;
}
export function promise(f:TrailFrame,facts:Partial<HuntPlanetFactsV1>){
  const {t}=f;
  if(t.broken)return;
  if(huntPlanetCodeBrokenV1(t.mission,{scanComplete:finished(t.traces),heard:0,hazardTouched:false,
    energyWeaponUsed:false,headLeftWounded:false,bossStruckFromRange:false,...facts})){
    t.broken=true;
    f.out.message=huntPlanetCodeV1(t.mission)?.broken;
  }
}
/** Resolve the authored support, even if an upper lane crosses a second
 * one at the same X. Bile stays where it landed as the Hydra re-aims. */
export function hazardBand(p:TrailFrame['p'],t:Trail,id:string,pool=0){
  if(['ambush','erupt','echo','ridge','leap'].includes(id))return {z:t.boss.depth,d:4.7};
  if(id.startsWith('bile:'))return {z:t.boss.pools[pool]??t.boss.aim.z,d:3.6};
  if(id.startsWith('lightning:')||id.startsWith('bloom:')){
    const name=id.substring(id.indexOf(':')+1);
    const d=p.site.lanes?.decks.find(d=>d.source.id===name);
    if(d)return {z:d.z,d:d.d};
  }
  return {z:0,d:29};
}
export function dangers(f:TrailFrame,v:{zones:readonly HuntDangerZoneV1[];hits:readonly HuntDangerHitV1[];
  damagePerSecond:number},scale=1){
  const {t,p,eye,input,out}=f;
  const frame=frames.get(t)!;
  const belt=(q:{z:number;d:number})=>Math.abs(eye.z-q.z)<q.d/2+.38;
  let pool=0,burns=0,touch=0;
  const foot=aim(p.site,eye);
  const player={x:courseX(eye.x)-36,y:p.w.floorY-foot.y/U-58,width:72,height:116};
  for(const z of v.zones){
    const band=hazardBand(p,t,z.id,pool);
    if(z.id.startsWith('bile:'))pool++;
    frame.zones.push({id:z.id,kind:z.kind,alert:z.phase==='telegraph',
      x:fieldX(z.x+z.width*.5),y:(p.w.floorY-z.y)*U,...band,w:z.width*U,h:z.height*U,progress:z.progress});
    if(v.damagePerSecond>0&&z.phase==='active'&&z.kind!=='lightning'&&
      huntDangerTouchesV1(z,player)){
      burns++;
      if(belt(band))touch++;
    }
  }
  if(input.safe)return;
  for(const h of v.hits)if(belt(hazardBand(p,t,h.id))){
    hurt(f,h.id,h.damage*scale*hunter.enemyDamageMultiplier,false);
    if(h.pushX!==0)out.push=h.pushX*U;
    out.alert=true;
    if(t.mission==='ocean-leviathan')promise(f,{hazardTouched:true});
  }
  // Timed pools of one signature have equal strength. The native
  // amount sums X/Y overlaps, retain only the matching depth slices.
  if(touch)t.damage+=v.damagePerSecond*touch/burns*hunter.enemyDamageMultiplier*scale*dt;
}
export function ground(f:TrailFrame){
  const {t,p,eye,input,out}=f,{w,site}=p,l=site.lanes!;
  const weather:TrailWeather={zones:[],water:[],veil:0};
  frames.set(t,weather);
  const x=courseX(eye.x),y=aim(site,eye).y-58*U;
  const ledge=deckBelow(l,eye.x,eye.z,y+.08);
  const floor=site.height(eye.x,eye.z)-site.origin.level;
  const deck=ledge&&Math.abs(ledge.y-y)<.09?ledge.source:null;
  const surface=w.surfaces.find(s=>x>=s.x&&x<=s.x+s.width);
  const grounded=!!deck||Math.abs(eye.high)<.08;
  const support=deck?.material??(grounded?(floor<-.16?'water':surface?.material??'soil'):null);
  const v=t.previous?clamp((eye.x-t.previous.x)/dt,-18,18):0;
  const player={x:x-36,y:w.floorY-y/U-116,width:72,height:116,grounded,velocityX:v/U};
  t.previous={x:eye.x,z:eye.z};
  t.pace=grounded&&!deck?surface?.movementMultiplier??1:1;
  let field:HuntCourseFrameV1|undefined;
  if(t.course){
    const step=stepHuntCourseV1(t.course,{deltaSeconds:dt,floorY:w.floorY,player,support,
      bossPhase:phaseNumber(f),quiet:t.entry!==null,
      scannedIds:p.traces.filter((_,i)=>t.traces[i]!==null).map(q=>q.id),
      scanComplete:finished(t.traces),recoverComplete:finished(t.relics)});
    t.course=step.state;field=step.frame;
    weather.water=field.water;
    t.pace*=field.movementMultiplier;
    if(step.events.length)out.message=step.events[0].text;
    if(t.course.missionId==='desert-sandmaw')promise(f,{heard:t.course.vibration});
    dangers(f,field);
  }
  let drag=1;
  for(const zone of l.hazards){
    const h=zone.source;
    if(field?.silencedHazards.includes(h.kind))continue;
    const phase=hazardPhaseAt(h,t.ticks*dt);
    if(phase!=='telegraph'&&phase!=='active')continue;
    weather.zones.push({x:zone.x,y:zone.y,z:zone.z,w:zone.w,d:zone.d,h:zone.h,
      progress:0,id:h.id,kind:h.kind,alert:phase==='telegraph'});
    if(phase==='telegraph'||!insideLane(zone,eye.x,eye.z,.4)||y>zone.y||y+116*U<zone.y-zone.h)continue;
    drag=Math.min(drag,h.movementMultiplier);
    if(h.revealsCloak&&input.hidden)out.alert=true;
    if(h.damagePerSecond>0&&!input.safe){
      t.damage+=h.damagePerSecond*dt;
      promise(f,{hazardTouched:true});
    }
  }
  t.pace=clamp(t.pace*drag,.1,1.5);
  if(input.energy)promise(f,{energyWeaponUsed:true});
  return {player,support,deck,onWater:huntCourseDepthAtV1(weather.water,w.floorY,player)>0||support==='water'||y<-.12};
}
export type Footing=ReturnType<typeof ground>;
