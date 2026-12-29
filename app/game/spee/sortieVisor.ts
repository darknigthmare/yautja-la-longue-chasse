import type {SpeeState} from './simulation';
import type {TerrainModel} from './terrainModel';
import {advanceGeo,inverseGeo} from './planetGeodesy';
import {geoToENU,enuToGeo,type Site} from './geo';
import {advanceMask,beginGesture,faceInfo,isOnline,maskNotice,maskReason,maskReach,type MaskEnv,type MaskSite} from './visor';

type Point=SpeeState['player'];
const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
const toGeo=(site:Site,x:number,z:number)=>enuToGeo({east:x,north:-z,up:0},site);
// Positions use the WGS84 tangent chart, with height kept separately in
// metres above the terrain datum. The surface model can refine underneath.
function siteAt(m:TerrainModel,p:Point,yaw:number):MaskSite{
  const {x,y,z}=p,here=toGeo(m.site,x,z);
  const ahead=toGeo(m.site,x+Math.sin(yaw),z-Math.cos(yaw));
  return {lat:here.lat,lon:here.lon,height:y+(m.elevation?.originMSL??0),heading:angle(inverseGeo(here,ahead).heading),
    system:'sol',body:'earth',below:false,...(m.site.fictional?{practice:true as const}:{})};
}

function project(site:Site,p:{lat:number;lon:number}){
  // Intersect this geodetic normal with the local up=0 plane. Using an
  // arbitrary altitude here would shift the contact at the edge of a map.
  const a=geoToENU({...p,altitude:site.altitude},site);
  const b=geoToENU({...p,altitude:site.altitude+1},site);
  const k=a.up/(b.up-a.up);
  return {x:a.east-k*(b.east-a.east),z:k*(b.north-a.north)-a.north};
}

export function droppedAt(m:TerrainModel,p:MaskSite){
  if(p.system!=='sol'||!!p.practice!==m.site.fictional||p.deck||
    inverseGeo(m.site,p).metres>Math.SQRT2*m.limit+1)return;
  const {x,z}=project(m.site,p);
  if(Math.abs(x)>m.limit||Math.abs(z)>m.limit)return;
  const ahead=project(m.site,advanceGeo(p,p.heading,1));
  return {x,y:m.floor(x,z),z,yaw:Math.atan2(ahead.x-x,z-ahead.z)};
}

function path(s:SpeeState,m:TerrainModel,dx:number,dz:number){
  const origin=s.player,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
  let floor=origin.y;
  for(let i=1;i<=n;i++){
    const x=origin.x+dx*i/n,z=origin.z+dz*i/n,y=m.floor(x,z,floor);
    if(Math.abs(y-floor)>.36||Math.abs(y-origin.y)>1.1||m.blocked(x,z,y)||
      s.insertion==='pod'&&Math.hypot(x-s.zone.x,z-s.zone.z)<1.9||
      s.ship.y<=y+3&&Math.abs(x-s.ship.x)<4.4&&Math.abs(z-s.ship.z)<6.8)return;
    floor=y;
    // Raised structures without a corresponding global floor cannot
    // receive a permanent item. The natural ground remains accessible.
    if(i===n&&Math.abs(m.height(x,z)-floor)<.05)return {x,y,z};
  }
}
function context(s:SpeeState,m:TerrainModel,drop:boolean):MaskEnv{
  const p=s.player,point=siteAt(m,p,s.yaw);
  const env:MaskEnv={point,grounded:!s.vertical&&Math.abs(m.floor(p.x,p.z,p.y)-p.y)<.06,
    alive:true,busy:s.auto||s.walkFrom!==-1};
  if(drop){
    for(const delta of [.5,-.5,0,1.3,-1.3]){
      const head=s.yaw+delta,hit=path(s,m,.82*Math.sin(head),-.82*Math.cos(head));
      if(hit){env.drop=siteAt(m,hit,s.yaw);break;}
    }
  }
  const a=s.survivor?.mask.anchor;
  if(a?.system==='sol'&&!!a.practice===!!point.practice&&!a.deck){
    const t=droppedAt(m,a);
    if(t){
      const dx=t.x-p.x,dz=t.z-p.z,distance=Math.hypot(dx,dz,t.y-p.y);
      const touch=distance<=maskReach+1?path(s,m,dx,dz):undefined;
      const blocked=distance<=maskReach+1&&(!touch||Math.abs(touch.y-t.y)>.15);
      env.nearby={distance,blocked,off:angle(Math.atan2(dx,-dz)-s.yaw)};
    }else{
      const remote=inverseGeo(point,a);
      env.nearby={distance:remote.metres,off:angle(remote.heading-point.heading),blocked:remote.metres<=maskReach};
    }
  }
  return env;
}

export function sortieOrder(s:SpeeState,m:TerrainModel|undefined,drop=false){
  if(!s.survivor||!m||m.site.id!==s.siteId||s.phase!=='foot'||s.location!=='earth')return;
  return beginGesture(s.survivor.mask,context(s,m,drop),drop);
}
export function sortieInfo(s:SpeeState,m?:TerrainModel){
  const k=s.survivor?.mask;
  if(k&&s.phase==='foot'&&s.location==='earth')return faceInfo(k,k.anchor&&m&&m.site.id===s.siteId?context(s,m,false):undefined);
}
export function syncSortie(s:SpeeState){
  if(s.phase!=='foot'||s.location!=='earth'||!s.survivor)return;
  s.mask=isOnline(s.survivor.mask);
  if(!s.mask)s.thermal=s.tracker=s.cloak=false;
}
export function sortieTick(s:SpeeState,m:TerrainModel|undefined,seconds:number){
  if(!s.survivor||s.phase!=='foot'||s.location!=='earth')return;
  const {mask:k}=s.survivor;
  const r=m&&m.site.id===s.siteId&&k.unit?.operation?advanceMask(k,context(s,m,false),seconds):undefined;
  syncSortie(s);
  if(r&&!k.unit?.operation){
    s.survivor.revision++;
    return r.reason?maskReason(r.reason):maskNotice(r.events);
  }
}
