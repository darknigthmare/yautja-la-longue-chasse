import type { City, GroundPoint } from './osm.ts';
import { bridgeSolids } from './bridgeCollision.ts';

export const BRIDGE_PAD = Object.freeze({ x:554, z:-554 });
export const BRIDGE_EXIT = Object.freeze({ x:724, z:-760 });
export const BRIDGE_CROSSING = Object.freeze({ x:636, z:-658 });
export const BRIDGE_ROAD_ID = 'w92627405.0';
export type BridgeStop = 'ramp'|'deck'|'beacon'|'exit';
export type BridgePoint = GroundPoint & { y:number };
export type Station = BridgePoint & { nx:number; ny:number; nz:number };
export type Pier = GroundPoint & { bottom:number; top:number; radius:number };

type Elevation = (x:number,z:number)=>number;
function sections(path:GroundPoint[],height:Elevation,width:number):Station[] {
  const normals=path.slice(1).map((b,i)=>{
    const a=path[i],x=b.x-a.x,z=b.z-a.z,length=Math.hypot(x,z);
    return {x:z/length,z:-x/length};
  });
  // This vertical alignment is a game design on the historical centreline.
  // Match the elevation and cross slope of both approaches at the abutments.
  const profile=[0,20.36,21.64,25.30,26.12,26.30,0];
  return path.map(({x,z},i)=>{
    const a=normals[i-1]??normals[0], b=normals[i]??a;
    const k=1+a.x*b.x+a.z*b.z,nx=(a.x+b.x)/k,nz=(a.z+b.z)/k;
    const end=i===0||i===path.length-1, r=width/2;
    const ny=end?(height(x+nx*r,z+nz*r)-height(x-nx*r,z-nz*r))/width:0;
    return {x,z,nx,nz,ny,y:end?height(x,z)+.06:profile[i]};
  });
}

export function createBridge(city:City,height:Elevation) {
  const road=city.roads.find(r=>r.id===BRIDGE_ROAD_ID);
  if(!road || road.line.length!==7) throw new Error('Tracé du boulevard du Larvotto absent ou modifié');
  const width=road.width, thickness=.85, railWidth=.18, railHeight=1.25;
  const points=sections(road.line,height,width);
  const piers:Pier[]=[2,4,5].map(i=>{
    const {x,y,z}=points[i];
    // Embed the flat cap into the inclined soffit, including its uphill rim.
    return {x,z,bottom:height(x,z)-.45,top:y-thickness+.12,radius:.76};
  });
  const solids=bridgeSolids(points,piers,width,thickness,railWidth,railHeight);
  const ground=(x:number,z:number)=>({x,z,y:height(x,z)});
  const pad=ground(BRIDGE_PAD.x,BRIDGE_PAD.z), ramp=ground(pad.x,pad.z+8);
  const exit=ground(BRIDGE_EXIT.x,BRIDGE_EXIT.z);
  const beacon=ground(BRIDGE_CROSSING.x,BRIDGE_CROSSING.z);
  const deck={...BRIDGE_CROSSING,y:solids.deckY(beacon.x,beacon.z)};
  const axis=points.map(({x,z})=>({x,z,y:solids.deckY(x,z,.001)}));
  const front=ground(632.3,-598),east=ground(649,-658);
  const approach=[ramp,ground(570,-546),front];
  const ascent=[...approach,...axis.slice(0,3),deck];
  const descent=[deck,...axis.slice(3),ground(628,-757),ground(636,-757),
    ground(636,-750),ground(642,-745),ground(649,-690),east,beacon];
  const lower=[...approach,ground(649,-598),east,beacon];
  const routes=new Map<string,readonly BridgePoint[]>();
  function link(from:BridgeStop,to:BridgeStop,path:BridgePoint[]) {
    routes.set(from+'-'+to,Object.freeze(path));
    routes.set(to+'-'+from,Object.freeze([...path].reverse()));
  }
  link('ramp','deck',ascent);
  link('deck','beacon',descent);
  link('beacon','exit',[beacon,east,exit]);
  link('ramp','beacon',lower);
  link('ramp','exit',[...lower.slice(0,-1),exit]);
  link('deck','exit',[...descent.slice(0,-1),exit]);
  function route(from:BridgeStop,to:BridgeStop):readonly BridgePoint[] {
    return routes.get(from+'-'+to)??[];
  }
  return {...solids,roadId:BRIDGE_ROAD_ID,width,thickness,railWidth,railHeight,points,piers,
    pad,ramp,exit,beacon,deck,route};
}

export type Bridge = ReturnType<typeof createBridge>;
