import type {HomeworldCivilianRoleV72 as Role} from '../systems/homeworldIdentityV72';
import {homeworldFurnitureFootprintV72} from '../systems/homeworldFurnitureV72';
import {homeworldInteriorDecorBoundsV76} from '../systems/homeworldInteriorDecorV76';
import {homeworldCntlipHostV77} from '../systems/homeworldCntlipPhysicalV77';
import {homeworldStreetDecorPolygonV83} from '../systems/homeworldStreetDecorV83';
import {homeworldPortNativePolygonV84} from '../systems/homeworldPortPublicComplexV84';
import {homeworldInteriorPointPropV64,type HomeworldInteriorV64} from '../systems/homeworldInteriorsV64';

type Point={x:number;y:number};
type Bounds={left:number;right:number;top:number;bottom:number};
export type Fixture=Bounds&{id:string;kind:string;solid:boolean;path?:readonly Point[]};
type Occupant=Point&{id:string;role?:Role;label:string;facing:number;point?:boolean};
const corners=(p:{x:number;y:number;halfWidth:number;halfDepth:number})=>
  ({left:p.x-p.halfWidth,right:p.x+p.halfWidth,top:p.y-2*p.halfDepth,bottom:p.y});
function outlined(id:string,kind:string,path:readonly Point[]):Fixture{
  const x=path.map(t=>t.x),z=path.map(t=>t.y);
  return {id,kind,solid:true,left:Math.min(...x),right:Math.max(...x),top:Math.min(...z),bottom:Math.max(...z),path};
}
type Layout={objects:Fixture[];people:Occupant[]};
const known=new WeakMap<HomeworldInteriorV64,Layout>();

/** One shared unprojected plan for the relief map, camera and meshes.
 * The player still uses the campaign's exact collision functions. */
export function roomLayout(r:HomeworldInteriorV64):Layout{
  const prior=known.get(r);if(prior)return prior;
  const objects:Fixture[]=[],people:Occupant[]=[];
  for(const p of r.partitions??[])objects.push({id:p.id,kind:'wall',solid:true,left:p.x,right:p.x+p.width,top:p.y,bottom:p.y+p.depth});
  for(const p of r.props)objects.push({id:p.id,kind:p.kind,solid:true,...corners(p)});
  for(const p of [...r.furniture??[],...r.publicFittingsV82?.furniture??[]])
    objects.push({id:p.id,kind:p.artId,solid:true,...homeworldFurnitureFootprintV72(p)});
  for(const p of [...r.orientedDecorV76??[],...r.monumentDecorV81??[],...r.publicFittingsV82?.decor??[]])
    objects.push({id:p.id,kind:p.artId,solid:p.solid,...homeworldInteriorDecorBoundsV76(p)});
  for(const item of r.publicComplexV83?.nativeProps??[])objects.push(outlined(item.id,item.artId,homeworldStreetDecorPolygonV83(item)));
  for(const item of r.portComplexV84?.nativeProps??[])objects.push(outlined(item.id,item.artId,homeworldPortNativePolygonV84(item)));
  for(const v of r.points){
    const p=homeworldInteriorPointPropV64(v);
    if(p)objects.push({id:p.id,kind:p.artId??'evidence',solid:true,...corners(p)});
    else people.push({id:v.pointId,x:v.x,y:v.y,facing:0,label:v.pointId,point:true});
  }
  for(const v of r.monumentInhabitantsV81??[])people.push({...v});
  const host=homeworldCntlipHostV77(r);
  if(host)people.push({...host,label:host.name,facing:host.approach.x<host.x?-1:1});
  const plan={objects,people};known.set(r,plan);return plan;
}
