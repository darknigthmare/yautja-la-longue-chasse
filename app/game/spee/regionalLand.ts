import {HOMEWORLD_GEOMETRY_V64,homeworldBuildingFootprintV64,homeworldBuildingDoorwayV64} from '../systems/homeworldGeometryV64';
import {HOMEWORLD_PROP_ART_V64} from '../systems/homeworldArtV64';
import {HOMEWORLD_PASSAGE_BRIDGE_V67,homeworldPassageBridgeDepthV67} from '../systems/homeworldPassageV67';
import {
  HOMEWORLD_REGIONS_V68,HOMEWORLD_REGION_IDS_V68,HOMEWORLD_VILLAGE_WORLD_V68,
  REGION_WARD_IDS_V68,REGION_WARD_POSTS_V68,HOMEWORLD_REGION_TRAIL_V68,
  regionBridgesV68,regionCollisionV68,type HomeworldRegionIdV68,type RegionResidentVisitV68,
} from '../systems/homeworldRegionsV68';
import {
  OPEN_WORLD_V231,REGION_GATES_V231,regionDistrictsV231,terrainRoutesV231,
  type TerrainPointV231 as Point,
} from '../systems/homeworldTerrainV231';

export type RegionId=HomeworldRegionIdV68;
export type XZ={x:number;z:number};
export const U=HOMEWORLD_GEOMETRY_V64.adultMetres/HOMEWORLD_GEOMETRY_V64.adultHeight;
/** Capital marker V231 lies on the outer square of the already inhabited
 * city. Translation only, no rotation, scale fit or projection of the map. */
export const MILE_ZERO={x:-18,z:387} as const;
const c=OPEN_WORLD_V231.capital;
export const openPoint=(p:Point):XZ=>({x:MILE_ZERO.x+(p.x-c.x)*U,z:MILE_ZERO.z+(p.y-c.y)*U});
export const oldPoint=(x:number,z:number):Point=>({x:c.x+(x-MILE_ZERO.x)/U,y:c.y+(z-MILE_ZERO.z)/U});
export const provinces=regionDistrictsV231().map(d=>({...d,at:openPoint(d.center)}));
export const paths=terrainRoutesV231().map(r=>({...r,way:r.points.map(openPoint)}));

const W=HOMEWORLD_VILLAGE_WORLD_V68;
export const villageSize={width:W.width*U,depth:W.depth*U};
export const villageEntry={x:520,y:2800} as const;
export const spans={beam:HOMEWORLD_PASSAGE_BRIDGE_V67.width*U,deck:homeworldPassageBridgeDepthV67()*U};
export const villageDepth=(k:keyof typeof HOMEWORLD_PROP_ART_V64)=>
  k==='beacon'?2.37:k==='rock-plant'?1.68:k==='bench'?.67:k==='chest'?.89:k==='workshop'?1.35:1.04;
export function townPlan(id:RegionId){
  const r=HOMEWORLD_REGIONS_V68[id],gate=openPoint(REGION_GATES_V231[id]);
  // Fold the independent V68 exit corridors away from V232 ramps.
  // Keep the 231 anchors and every interior distance unchanged.
  const exit=id==='thermal-caves'?6:id==='pillar-jungle'?-38:0;
  const angle=Math.atan2(gate.z-MILE_ZERO.z,gate.x-MILE_ZERO.x)+exit*Math.PI/180;
  const a=Math.cos(angle),b=Math.sin(angle);
  const first=r.route[0],last=r.route.at(-1)!;
  // Unfold the 2D passage and settlement with the last point of the
  // passage identified with the entry beacon on the far side.
  const length=(last.x-first.x)*U;
  const local=(u:number,v:number):XZ=>({x:gate.x+a*u-b*v,z:gate.z+b*u+a*v});
  const axis=(x:number,z:number)=>((x-gate.x)*a+(z-gate.z)*b);
  const side=(x:number,z:number)=>((z-gate.z)*a-(x-gate.x)*b);
  const along=(p:Point)=>local((p.x-first.x)*U,(p.y-first.y)*U);
  const at=(p:Point)=>local(length+(p.x-villageEntry.x)*U,(p.y-villageEntry.y)*U);
  const passage=(x:number,z:number):Point=>({x:first.x+axis(x,z)/U,y:first.y+side(x,z)/U});
  const village=(x:number,z:number):Point=>({x:villageEntry.x+(axis(x,z)-length)/U,y:villageEntry.y+side(x,z)/U});
  const bridges=regionBridgesV68(id).map(v=>({from:(v.x-first.x)*U,to:(v.x-first.x)*U+v.modules*spans.beam,
    side:(v.y-first.y)*U,modules:v.modules}));
  const route=r.route.map((v,i)=>({name:v.name,i,at:along(v),u:(v.x-first.x)*U,v:(v.y-first.y)*U}));
  const doorways=r.buildings.map(building=>{
    const f=homeworldBuildingFootprintV64(building),door=homeworldBuildingDoorwayV64(building);
    return {building,at:at(door.approach),foot:f,front:at(door.threshold),mouth:door,
      width:(f.right-f.left)*U,depth:(f.bottom-f.top)*U,rise:building.height*U};
  });
  const fixtures=[...r.props,...REGION_WARD_IDS_V68.includes(id)?REGION_WARD_POSTS_V68.map(v=>({...v,artId:'beacon' as const})):[]].map(n=>{
    const f=HOMEWORLD_PROP_ART_V64[n.artId].footprintWorld;
    return {...n,at:at(n),w:f.width*U,d:f.depth*U,h:villageDepth(n.artId)};
  });
  const trail=HOMEWORLD_REGION_TRAIL_V68.map(p=>({x:(p.x-villageEntry.x)*U,z:(p.y-villageEntry.y)*U}));
  const mouth=at(villageEntry),hub=at({x:2000,y:2050}),field=at({x:7550,y:2100});
  return {r,id,gate,angle,a,b,local,axis,side,along,at,passage,village,bridges,length,route,doorways,fixtures,trail,mouth,hub,field};
}
export type Town=ReturnType<typeof townPlan>;
export const towns=HOMEWORLD_REGION_IDS_V68.map(townPlan);
export const byRegion=new Map(towns.map(r=>[r.id,r]));
export const outerM=2100;
const cell=48;
const index=new Map<number,Town[]>();
const key=(x:number,z:number)=>x*256+z;
for(const t of towns){
  for(let i=-1;i<17;i++){
    const u=i*40,p=t.local(u,0),radius=u>320?133:80;
    for(let x=Math.floor((p.x-radius)/cell);x<=Math.floor((p.x+radius)/cell);x++){
      for(let z=Math.floor((p.z-radius)/cell);z<=Math.floor((p.z+radius)/cell);z++){
        const id=key(x,z),all=index.get(id)??[];
        if(!all.includes(t))all.push(t);
        index.set(id,all);
      }
    }
  }
}
const none:Town[]=[];
export const nearRoads=(x:number,z:number)=>index.get(key(Math.floor(x/cell),Math.floor(z/cell)))??none;
export function onEstate(x:number,z:number,extra=0){
  for(const t of nearRoads(x,z)){
    const u=t.axis(x,z)-t.length,v=t.side(x,z);
    if(u>=-12-extra&&u<=186+extra&&v>=-65-extra&&v<=28+extra)return t;
  }
}
export function aboveVillage(x:number,z:number){
  const t=onEstate(x,z);
  if(!t)return 0;
  const p=t.village(x,z);
  for(const {foot:f,rise} of t.doorways)if(p.x>f.left&&p.x<f.right&&p.y>f.top&&p.y<f.bottom)return rise;
  for(const f of t.fixtures)if(Math.abs(p.x-f.x)*U<f.w*.5&&p.y<f.y&&(f.y-p.y)*U<f.d)return f.h;
  return 0;
}
export function villageBlocks(t:Town,a:XZ,b:XZ,tick:number,guest?:readonly RegionResidentVisitV68[]){
  // Leave room for disembarking on a roof and stepping away from an
  // approaching citizen. Only inward movement into a new volume is barred.
  const obstacle=regionCollisionV68(t.id,t.village(b.x,b.z),tick,guest);
  return !!obstacle&&obstacle!==regionCollisionV68(t.id,t.village(a.x,a.z),tick,guest);
}

export function waysideBlocked(a:XZ,b:XZ,guest?:readonly RegionResidentVisitV68[]){
  const t=onEstate(b.x,b.z);
  if(t&&villageBlocks(t,a,b,0,guest))return true;
  const half=spans.deck/2-.34;
  for(const town of nearRoads(a.x,a.z)){
    const u=town.axis(b.x,b.z);
    for(const bridge of town.bridges){
      if(u<=bridge.from||u>=bridge.to)continue;
      const before=Math.abs(town.side(a.x,a.z)-bridge.side);
      const after=Math.abs(town.side(b.x,b.z)-bridge.side);
      // Nobody steps through a railing, including from the bottom of
      // the ravine. Reach the deck at either of its two sill stones.
      if(before<=half&&after>half||before>=half&&after<half)return true;
    }
  }
  return false;
}
