import type {Vec3} from './solar';
import {V,add,sub,mul,norm,unit,cross,clamp,dot,seedOf,type StarSystem} from './starCatalog';
import type {StarFlight} from './starflight';

export type StarContact={
  id:string;label:string;role:string;position:Vec3;velocity:Vec3;
  state:'patrol'|'yield'|'escort'|'depart';
};
export const shipRadius=(role:string)=>role==='carrier'?175:role==='tug'?19:39;
const top=V(0,1,0);
function route(f:StarFlight,index:number,time:number){
  const n=seedOf(f.anchor+'-'+index);
  const theta=n%17+time*(index%2?-1:1)*(.039+n%13*.001);
  const side=unit(cross(Math.abs(f.gate.y)>.99?V(1):top,f.gate)),up=cross(f.gate,side);
  const radius=700+index*310;
  const centre=mul(f.gate,f.hold);
  const pt=add(add(centre,f.gate,radius*Math.cos(theta)),side,radius*Math.sin(theta));
  return add(pt,up,215*Math.sin(theta*2+index)+(index%2?175:-175));
}
export function localTraffic(f:StarFlight,s:StarSystem):StarContact[]{
  return s.pilots.map((p,i)=>{
    const position=route(f,i,f.time);
    return {...p,state:'patrol',position,velocity:sub(route(f,i,f.time+1),position)};
  });
}

// Traffic uses the registered anonymous contacts only. Closest approach is
// predicted in the anchor frame. No patrol has access to a player mission.
export function stepTraffic(f:StarFlight,dt:number){
  const hub=mul(f.gate,f.hold);
  const input=f.contacts.map((ship,i)=>{
    const target=route(f,i,f.time+3);
    const delta=sub(ship.position,f.position),v=sub(ship.velocity,f.velocity);
    const ahead=clamp(-dot(v,delta)/(dot(v,v)+1),0,3);
    const miss=add(delta,v,ahead),range=norm(delta);
    const personal=(f.skiff?210:460)+shipRadius(ship.role);
    let goal=target;
    if(norm(miss)<personal&&range<3600){
      ship.state='yield';
      const aside=norm(miss)<20?top:unit(miss);
      goal=add(ship.position,aside,900);
    }else if(ship.role==='patrol'&&range<1450&&norm(f.velocity)<130&&f.mode!=='docked'){
      ship.state='escort';
      const wing=unit(cross(f.forward,f.up));
      goal=add(add(f.position,f.forward,380),wing,f.skiff?320:600);
    }else{
      ship.state=f.mode==='docked'&&ship.role==='tender'?'depart':'patrol';
      if(ship.state==='depart')goal=add(goal,f.gate,1800);
    }
    let steer=sub(goal,ship.position);
    for(const other of f.contacts)if(other!==ship){
      const offset=sub(ship.position,other.position);
      const keep=shipRadius(ship.role)+shipRadius(other.role)+180;
      if(norm(offset)<keep)steer=add(steer,unit(offset),2.8*(keep-norm(offset)));
    }
    const max=ship.role==='carrier'?100:155;
    return mul(unit(steer),Math.min(max,norm(steer)/2.6));
  });
  f.contacts.forEach((ship,i)=>{
    ship.velocity=add(ship.velocity,sub(input[i],ship.velocity),1-Math.exp(-dt*1.35));
    const pos=add(ship.position,ship.velocity,dt),offset=sub(pos,hub);
    const keep=(f.hold?185:340)+shipRadius(ship.role);
    if(norm(offset)<keep){
      const normal=norm(offset)>.001?unit(offset):f.gate;
      ship.position=add(hub,normal,keep);
      ship.velocity=add(ship.velocity,normal,-Math.min(0,dot(ship.velocity,normal)));
    }else ship.position=pos;
    // Keep an arriving pilot clear of a patrol already crossing the gate.
    if(!f.leg){
      const delta=sub(ship.position,f.position),room=shipRadius(ship.role)+(f.skiff?24:236);
      if(norm(delta)<room){
        const normal=norm(delta)>.001?unit(delta):top;
        ship.position=add(f.position,normal,room);
        ship.velocity=add(ship.velocity,normal,-Math.min(0,dot(ship.velocity,normal)));
      }
    }
  });
}
