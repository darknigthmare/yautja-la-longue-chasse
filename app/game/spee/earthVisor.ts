import type {PlanetFlight} from './planetFlight';
import {advanceGeo,inverseGeo} from './planetGeodesy';
import {footing} from './planetWalk';
import {surfaceHeight} from './planetSurface';
import {insideShip} from './planetRecall';
import {baseBlocks} from './fieldHabitat';
import {fieldKit} from './fieldKit';
import {fittingAt,supportAt} from './streetLayout';
import {trainBlocks} from './planetRide';
import {trunkAt} from './earthForest';
import {HUNTERS} from './yautjaRoster';
import {advanceMask,beginGesture,faceInfo,isOnline,maskKit,maskNotice,maskReach,maskReason,validMaskKit,
  type MaskEnv,type MaskKit,type MaskSite} from './visor';

export type FieldOwner={hunter:string;mask:MaskKit};
export function flightOwner(hunter:string,worn:boolean):FieldOwner{
  const owner={hunter,mask:maskKit(hunter)};
  if(!worn&&owner.mask.unit)owner.mask.unit.location='stowed';
  return owner;
}
export function localOwner(v:unknown){
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==2)return;
  const p=v as FieldOwner;
  if(HUNTERS.some(h=>p.hunter===h.id)&&validMaskKit(p.mask,p.hunter)&&
    (!p.mask.anchor||p.mask.anchor.system==='sol'&&!p.mask.anchor.practice)&&!p.mask.locker.length)return p;
}
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

/** WGS84 positions, altitudes above mean sea level. The same 42 cm body
 * clearance and streamed floors as terrestrial walking. An occupied railcar
 * or a tunnel rebuilt from a bookmark is never a resting surface. */
function reach(s:PlanetFlight,point:MaskSite,bearing:number,distance:number){
  const n=Math.max(1,Math.ceil(distance/.16)),kit=fieldKit().snapshot();
  let y=point.height,deck=!!s.deck;
  for(let i=1;i<=n;i++){
    const p=advanceGeo(point,bearing,distance*i/n);
    const at=footing(p,y,distance/n,deck);
    if(!at||Math.abs(at.altitude-point.height)>1.1||s.ship&&insideShip(s.ship,p)||
       trainBlocks(s,p,at.altitude)||baseBlocks(kit,p)||!at.deck&&(trunkAt(p,s.ship,kit.sites,.17)||fittingAt(p,.17))||
       supportAt(p,at.altitude))return;
    y=at.altitude;deck=!!at.deck;
    if(i===n)return {...point,lat:p.lat,lon:p.lon,height:y,heading:wrap(point.heading+p.heading-bearing),
      ...(deck?{deck:true as const}:{})};
  }
}
export function terrestrial(s:PlanetFlight,k:MaskKit,drop=false,settle=false):MaskEnv{
  const point:MaskSite={system:'sol',body:'earth',lat:s.lat,lon:s.lon,height:s.altitude,heading:wrap(s.heading),below:false};
  const moving=s.deck==='train'||s.deck==='tunnel';
  const env:MaskEnv={point,grounded:s.onFoot,alive:true,busy:s.speed>.12||s.auto||!!s.recall};
  if(drop&&!moving){
    for(const angle of [.5,-.5,0,1.3,-1.3]){
      const target=reach(s,point,s.heading+angle,.82);
      if(target){env.drop=target;break;}
    }
  }
  const p=k.anchor;
  if(p?.system==='sol'&&!p.practice){
    const {metres,heading}=inverseGeo(s,p);
    let blocked=moving;
    let height=p.height;
    if(metres<maskReach+1&&!moving){
      const target=reach(s,point,heading,metres);
      // DEM refinement or replacement changes the local zero. Ground
      // objects follow it. A roof cannot be grabbed from the ground.
      if(!p.deck)height=surfaceHeight(p.lat,p.lon);
      blocked=!target||!!target.deck!==!!p.deck||Math.abs(height-target.height)>.32;
      if(!blocked&&target&&settle)p.height=height=target.height;
    }
    env.nearby={distance:Math.hypot(metres,height-s.altitude),off:wrap(heading-s.heading),blocked};
  }
  return env;
}

export function terrestrialOrder(s:PlanetFlight,k:MaskKit,drop=false){
  if(drop&&(s.deck==='train'||s.deck==='tunnel'))return {ok:false,text:'Sortez à l’air libre pour poser le masque'};
  return beginGesture(k,terrestrial(s,k,drop,true),drop);
}
export function terrestrialInfo(s:PlanetFlight,k:MaskKit){
  return faceInfo(k,k.anchor?terrestrial(s,k):undefined);
}
export function syncTerrestrial(s:PlanetFlight,k:MaskKit){
  if(!s.onFoot)return;
  s.mask=isOnline(k);
  if(!s.mask)s.thermal=s.cloak=false;
}
export function terrestrialTick(s:PlanetFlight,k:MaskKit,seconds:number){
  const r=k.unit?.operation?advanceMask(k,terrestrial(s,k,false,true),seconds):undefined;
  syncTerrestrial(s,k);
  if(r)return {done:!k.unit?.operation,text:r.reason?maskReason(r.reason):maskNotice(r.events)};
}
