import type {HomeworldInteriorPropV64 as Fixture,HomeworldInteriorV64 as Room} from '../systems/homeworldInteriorsV64';
import {homeworldRegionInteriorPropsV68 as furniture,HOMEWORLD_REGION_INTERIOR_V68 as plan} from '../systems/homeworldRegionsV68';
import {HOMEWORLD_PROP_ART_V64 as assets} from '../systems/homeworldArtV64';
import {houseForBuildingV149} from '../systems/residenceV149';
import {byRegion,towns,type RegionId} from './regionalLand';
import type {SpeeState} from './simulation';

type Detail={regional:{accent:number;district:number;model:number;role:string;home?:string}};
const propKinds:Partial<Record<keyof typeof assets,Fixture['kind']>>={
  bench:'bench',cot:'rest-cot',table:'meal-table',workshop:'forge',console:'console',
};
/** Reuse the capital's stonework without reusing its furniture, access
 * conditions or NPC points. Dimensions and anchors come from V68. */
export function lodgeRoom(id:RegionId,buildingId:string):Room&Detail{
  const t=byRegion.get(id)!,r=t.r;
  const model=r.buildings.findIndex(d=>d.id===buildingId),building=r.buildings[model];
  const props=furniture(buildingId).map(({artId,id,x,y}):Fixture=>{
    const support=assets[artId],{width,depth}=support.footprintWorld;
    return {id,x,y,kind:propKinds[artId]!,width,height:support.heightWorld,halfWidth:width/2,halfDepth:depth/2};
  });
  const domestic=building.role==='residence',home=houseForBuildingV149(id,buildingId);
  return {buildingId:id+'/'+buildingId,kind:domestic?'domestic':'civic',variant:domestic?'rest':'civic',
    title:home?.title??building.label,description:r.village,
    width:plan.width,depth:plan.depth,spawn:plan.entry,exit:plan.entry,points:[],props,
    regional:{accent:parseInt(r.accent.slice(1),16),district:towns.indexOf(t),model,role:building.role,home:home?.id}};
}
export function localHall(s:SpeeState){
  const q=s.provinces!,id=q.inside!.id;
  return lodgeRoom(id,q.trips[id]!.run.buildingId!);
}
export const provinceOf=(r:Room)=>(r as Room&Partial<Detail>).regional;
export {plan as lodgePlan};
