import * as T from 'three';
import type {HomeworldCivilianRoleV72 as Role} from '../systems/homeworldIdentityV72';
import {civicCostume} from './civicCostumes';
import type {MobilityRoute} from '../systems/mobility/course';
import {depotParts} from './ConvoyYard';
import type {FieldLayout} from './fieldLayout';
import {skinFor} from './TrailPatterns';
import {fieldParts} from './FieldMeshes';
import {carved} from './civicEffigy';
import {hide,hasAnatomy,installHide,type Hide} from './yautjaBody';
import {headShapes,hasHead,installHead} from './yautjaHead';
import {restLocks,installLocks} from './yautjaLocks';
import {gearOf,installRig,hasRig,focus,yautja,hunterLook} from './yautjaHunter';
import {Crate,unpack,type Solid} from './shapeTransfer';

export type Rig={role:Role}|{look:string};
export type Statue={cast:string;style:'beast';detail:number}|{cast:string;style:'guard'|'bust'|'crowd'}|{cast:MobilityRoute|'practice';style:'depot'}|{cast:string;style:'site';layout:FieldLayout};
export const castParts=(s:Statue)=>s.style==='beast'?skinFor(s.cast,s.detail):s.style==='site'?fieldParts(s.layout):s.style==='depot'?
  depotParts(s.cast==='practice'?undefined:s.cast):carved(s.cast,s.style);
export type Sculpt=Rig|Statue;
export type SculptOrder={target:Sculpt;body:boolean;head:boolean};
const actor=(r:Rig)=>'role' in r?civicCostume(r.role).look:hunterLook(r.look);
export function prepared(r:Rig){
  const a=actor(r);
  return hasRig(a)&&hasHead(a.crown,a.jaws)&&hasAnatomy(a.build);
}
export function order(target:Sculpt):SculptOrder{
  if('cast' in target)return {target,body:false,head:false};
  const v=actor(target);
  return {target,body:!hasAnatomy(v.build),head:!hasHead(v.crown,v.jaws)};
}
function surfaces(a:ReturnType<typeof actor>,c:Crate){
  const b=hide(a.build);
  return {skin:c.pack(b.skin),hands:Object.entries(b.hands).map(([id,g])=>[id,c.pack(g)] as const)};
}
function faces(a:ReturnType<typeof actor>,c:Crate){
  const q=headShapes(a.crown,a.jaws);
  return {skin:c.pack(q.skin),under:c.pack(q.under),teeth:c.pack(q.teeth),spines:c.pack(q.spines),
    arms:Object.entries(q.arms).map(([id,g])=>[id,c.pack(g.flesh),c.pack(g.tusk)] as const)};
}
function strands(id:string,c:Crate){
  const h=restLocks(id);
  if(!h?.shape)return;
  return {calm:h.calm,strands:h.strands.map(s=>({...s,points:s.points.map(p=>p.toArray())})),
    flesh:c.pack(h.shape.flesh),bands:h.shape.bands&&c.pack(h.shape.bands)};
}
function prepareRig(r:Rig,job:SculptOrder,c:Crate){
  const attire='role' in r?civicCostume(r.role):undefined;
  const a=actor(r),model=yautja(a.id,undefined,attire),live=model.userData.live;
  focus(live,17);focus(live,53);focus(live,0);
  const clothes=gearOf(a,undefined,attire);
  model.traverse(o=>{
    if(o instanceof T.SkinnedMesh)o.skeleton.dispose();
    if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();
  });
  return {rig:r,body:job.body?surfaces(a,c):undefined,head:job.head?faces(a,c):undefined,
    hair:strands(a.id,c),kit:[...clothes].map(([id,g])=>[id,c.pack(g)] as const)};
}
export type Shipment=ReturnType<typeof prepareRig>|{stone:Solid[]};
export function bake(job:SculptOrder){
  const t=job.target,crate=new Crate();
  const data:Shipment='cast' in t?{stone:castParts(t).map(g=>crate.pack(g,false))}:prepareRig(t,job,crate);
  return {data,bytes:crate.bytes,transfers:crate.buffers};
}
/** A single message installs a complete appearance. Rebuild only the
 * cheap analytic volumes and animation graphs in the rendering thread. */
export function receive(data:Shipment){
  if('stone' in data)return data.stone.map(unpack);
  const a=actor(data.rig),{body,head,hair}=data;
  if(body&&!hasAnatomy(a.build)){
    const hands=Object.fromEntries(body.hands.map(([id,g])=>[id,unpack(g)])) as Hide['hands'];
    installHide(a.build,{skin:unpack(body.skin),hands});
  }
  if(head&&!hasHead(a.crown,a.jaws)){
    const arms=Object.fromEntries(head.arms.map(([id,flesh,tusk])=>[id,{flesh:unpack(flesh),tusk:unpack(tusk)}]));
    installHead(a.crown,a.jaws,{skin:unpack(head.skin),under:unpack(head.under),teeth:unpack(head.teeth),spines:unpack(head.spines),arms});
  }
  if(hair&&!restLocks(a.id)){
    installLocks(a.id,{strands:hair.strands.map(h=>({...h,points:h.points.map(p=>new T.Vector3(...p))})),
      calm:hair.calm,shape:{flesh:unpack(hair.flesh),bands:hair.bands&&unpack(hair.bands)}});
  }
  installRig(a,new Map(data.kit.map(([id,g])=>[id,unpack(g)])));
}
