import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfaceHeight,surfacePoint} from './planetSurface.ts';
import {cityPaving,cityRoof} from './planetObstacles.ts';
import type {Kit,Station} from './fieldKit.ts';

export const bays={
  hall:{name:'Vestibule',x:0,z:0,iron:2,quartz:1,carbon:1,role:'Entrée au sud, commande du sas et atelier.'},
  store:{name:'Réserve',x:5,z:0,iron:3,quartz:0,carbon:1,role:'À l’est, double la capacité du coffre.'},
  grid:{name:'Générateur',x:-5,z:0,iron:2,quartz:2,carbon:1,role:'À l’ouest, convertit le carbone en énergie.'},
  forge:{name:'Forge',x:0,z:-5,iron:3,quartz:2,carbon:1,role:'Au nord, assemble des cellules de saut.'},
};
export type Bay=keyof typeof bays;
export type Habitat={rooms:Bay[];open:boolean;power:number};
export const bayKeys=Object.keys(bays) as Bay[];
export const baySize=5;
export const floorRise=.24,ceiling=3.54;
export const stockLimit=(site:Station)=>site.base?.rooms.includes('store')?48:24;
export function validBase(b:Habitat){
  return !!b&&typeof b==='object'&&Object.keys(b).length===3&&
    Array.isArray(b.rooms)&&b.rooms.length<=4&&b.rooms[0]==='hall'&&
    b.rooms.every(id=>bayKeys.includes(id))&&new Set(b.rooms).size===b.rooms.length&&
    typeof b.open==='boolean'&&Number.isInteger(b.power)&&b.power>=0&&b.power<=9&&
    (!b.power&&!b.rooms.includes('forge')||b.rooms.includes('grid'));
}
export function localPoint(site:LatLon,x:number,z:number){
  const pos=advanceGeo(site,Math.atan2(x,-z),Math.hypot(x,z));
  return {lat:pos.lat,lon:pos.lon};
}
export function inPlan(site:LatLon,p:LatLon){
  const r=inverseGeo(site,p);
  return {x:r.metres*Math.sin(r.heading),z:-r.metres*Math.cos(r.heading)};
}
export function insideShip(ship:LatLon&{heading:number},p:LatLon) {
  const path=inverseGeo(ship,p);
  const offset=path.heading-ship.heading;
  return Math.abs(path.metres*Math.sin(offset))<4.4&&Math.abs(path.metres*Math.cos(offset))<6.8;
}

export type Block={x:number;z:number;w:number;d:number;kind:'wall'|'door'|'console'|'rack'};
export type Room={key:Bay;x:number;z:number;walls:Block[];fittings:Block[];portals:Block[]};
const plans=new WeakMap<Habitat,{key:string;rooms:Room[]}>();
// x east, z south. These same rectangles drive walking, collision, sight,
// the rendered bulkheads and the occupancy checks when removing a room.
export function layout(base:Habitat){
  const key=base.rooms.join('.')+base.open;
  const cached=plans.get(base);
  if(cached?.key===key)return cached.rooms;
  const rooms:Room[]=base.rooms.map(id=>{
    const {x,z}=bays[id];
    const walls:Block[]=[],portals:Block[]=[],fittings:Block[]=[];
    for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const other=base.rooms.some(k=>bays[k].x===x+dx*5&&bays[k].z===z+dz*5);
      if(other&&id!=='hall')continue;
      const front=dz===1&&id==='hall';
      const wall=(shift:number,length:number,kind:Block['kind']='wall'):Block=>({
        x:x+dx*2.5+dz*shift,z:z+dz*2.5+dx*shift,w:dz?length:.19,d:dx?length:.19,kind});
      if(!front&&!other){walls.push(wall(0,5));continue;}
      for(const sign of [-1,1])walls.push(wall(sign*1.85,1.3));
      portals.push(wall(0,2.4));
      if(front&&!base.open)walls.push(wall(0,2.4,'door'));
    }
    const add=(cx:number,cz:number,w:number,d:number,kind:Block['kind'])=>
      fittings.push({x:x+cx,z:z+cz,w,d,kind});
    if(id==='hall')add(-1.85,1.79,.74,.87,'console');
    if(id==='store')for(const sign of [-1,1])add(.18,sign*1.98,3.54,.7,'rack');
    if(id==='grid')add(-1.54,0,1.3,1.3,'console');
    if(id==='forge')add(0,-1.82,3.12,.9,'console');
    return {key:id,x,z,walls,portals,fittings};
  });
  plans.set(base,{key,rooms});
  return rooms;
}
function overlaps(x:number,z:number,block:{x:number;z:number;w?:number;d?:number},radius:number){
  const u=Math.max(0,Math.abs(x-block.x)-(block.w??5)/2);
  const v=Math.max(0,Math.abs(z-block.z)-(block.d??5)/2);
  return u*u+v*v<=radius*radius;
}
function close(site:Station,p:LatLon,r:number){
  // Skip remote bases before solving the full inverse geodesic.
  if(Math.abs(site.lat-p.lat)*110000>r+9)return false;
  return inverseGeo(site,p).metres<=r+9;
}
export function roomAt(site:Station,p:LatLon):Bay|undefined{
  if(!site.base||!close(site,p,0))return;
  const {x,z}=inPlan(site,p);
  return layout(site.base).find(room=>overlaps(x,z,room,0))?.key;
}
export function doorway(site:Station,p:LatLon){
  const {x,z}=inPlan(site,p);
  return Math.abs(x)<1.76&&Math.abs(z-2.5)<.65;
}
export function nearHull(site:Station,p:LatLon,r=.42){
  if(!close(site,p,r))return false;
  if(!site.base)return inverseGeo(site,p).metres<=r+(site.outpost?1.07:.46);
  const {x,z}=inPlan(site,p);
  return layout(site.base).some(room=>room.walls.some(b=>overlaps(x,z,b,r))||
    room.fittings.some(b=>overlaps(x,z,b,r)));
}
export function baseBlocks(s:Kit,p:LatLon,r=.42){return s.sites.some(q=>nearHull(q,p,r));}
export function baseRoof(s:Kit,p:LatLon,r:number){
  let top:number|null=null;
  for(const site of s.sites){
    if(!close(site,p,r))continue;
    if(site.base){
      const {x,z}=inPlan(site,p);
      if(!layout(site.base).some(room=>overlaps(x,z,room,r)))continue;
    }else if(!nearHull(site,p,r))continue;
    top=Math.max(top??0,surfaceHeight(site.lat,site.lon)+(site.base?ceiling+floorRise:site.outpost?2.45:1.65));
  }
  return top;
}
export function walkSurface(s:Kit,p:LatLon){
  for(const site of s.sites){
    if(!site.base||!close(site,p,1))continue;
    const {x,z}=inPlan(site,p);
    const room=layout(site.base).find(room=>overlaps(x,z,room,0));
    const ramp=!room&&Math.abs(x)<=1.24&&z>=2.5&&z<=3.5;
    if(!room&&!ramp)continue;
    const h=surfaceHeight(site.lat,site.lon)+floorRise;
    const ground=surfaceHeight(p.lat,p.lon);
    return {site,room:room?.key,altitude:ramp?h+(ground-h)*(z-2.5):h};
  }
}
export function separated(a:Station,b:Station){
  const distance=inverseGeo(a,b).metres;
  if(distance<8)return false;
  if(distance>24||!a.base&&!b.base)return true;
  const centres=(q:Station)=>q.base?q.base.rooms.map(k=>localPoint(q,bays[k].x,bays[k].z)):[q];
  const second=centres(b);
  return centres(a).every(x=>second.every(y=>inverseGeo(x,y).metres>((a.base?3.7:1.1)+(b.base?3.7:1.1)+1.2)));
}

// Check each module and the outside of its access ramp before consuming
// anything. The generator and the forge share a single level floor.
export function canFit(site:Station,key:Bay,s:Kit,ship:LatLon){
  const {x,z}=bays[key],centre=localPoint(site,x,z);
  if(inverseGeo(centre,ship).metres<13.2||
     cityRoof(centre.lat,centre.lon,3.95)!==null||s.sites.some(q=>q.id!==site.id&&!separated(site,q)))return false;
  const h=surfaceHeight(site.lat,site.lon);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const p=localPoint(site,x+i*1.28,z+j*1.28);
    const terrain=surfacePoint(p.lat,p.lon);
    if(terrain.wet||terrain.shore<1.6||Math.abs(terrain.height-h)>.19||cityPaving(p.lat,p.lon))return false;
  }
  if(key==='hall')for(const u of [-1,0,1]){
    const p=localPoint(site,u,3.54),g=surfacePoint(p.lat,p.lon);
    if(g.wet||cityRoof(p.lat,p.lon,.75)!==null||cityPaving(p.lat,p.lon)||Math.abs(g.height-h)>.19)return false;
  }
  return true;
}
