import {HOMEWORLD_NPC_ROLES_V72,type HomeworldCivilianRoleV72 as Role} from '../systems/homeworldIdentityV72';
import {cityDoors,type CityDoor,type CitySpot} from './civicDoors';
import {consul} from './civicInquiry';
import {roomLayout} from './civicFixtures';

export function roleOf(id:string,role?:Role):Role{
  const actor=consul(id);
  return actor?HOMEWORLD_NPC_ROLES_V72[actor.id]:role??'guard';
}
const cache=new WeakMap<CityDoor,Role[]>();
/** Look toward any street. Only boots approaching an entrance should
 * schedule the cast. Keep the nearest and a nearby destination warm.
 * No interior, skeleton, texture or scene node is instantiated here. */
export function approaching(at:CitySpot,selected:string|undefined,request:(role:Role,cost:number)=>void){
  let nearest:CityDoor|undefined,dest:CityDoor|undefined,range=28**2,next=62**2;
  for(const d of cityDoors){
    const dd=(d.x-at.x)**2+(d.z-at.z)**2;
    if(dd<range){nearest=d;range=dd;}
    if(dd<next&&d.id===selected){next=dd;dest=d;}
  }
  if(nearest)queue(nearest,Math.sqrt(range),request);
  if(dest&&dest!==nearest)queue(dest,Math.sqrt(next)+10,request);
}
function queue(d:CityDoor,cost:number,request:(role:Role,cost:number)=>void){
  let roles=cache.get(d);
  if(!roles){
    roles=Array.from(new Set(roomLayout(d.room).people.map(p=>roleOf(p.id,p.role))));
    cache.set(d,roles);
  }
  for(let i=0;i<roles.length;i++)request(roles[i],cost+9*i);
}
