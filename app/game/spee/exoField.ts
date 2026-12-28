import {rangeTo,travel,type ExoPoint} from './exoTerrain';
import {techTuning,techLeft,type TechKind,type FieldKind,type ScoutOrder,type TechState} from './exoTech';
import type {Frame,Hands} from './exoHunt';
import hunting from './data/exoHuntTuning.json';

const {field,drone}=techTuning;
const spot=({lat,lon}:ExoPoint)=>({lat,lon});
const orders=['forward','follow','watch'] as const;
export type FieldAction=FieldKind|ScoutOrder;
export function isFieldAction(kind:TechKind):kind is FieldAction{
  return ['pod','mist','cuffs','jammer','kit','ember','relay',...orders].includes(kind);
}
export function scrambled(t:TechState,point:ExoPoint,radius:number){
  return !!t.field.jammer&&rangeTo(t.field.jammer,point,radius).distance<=field.jamM;
}
export function deploy(f:Frame,kind:FieldAction,h:Hands,said:(s:'used'|'taken'|'off')=>void,
  no:(r:Parameters<Hands['refuse']>[1])=>void,pay:(f:Frame,k:TechKind)=>boolean){
  const {hunt,e,terrain,world}=f,t=hunt.tech,s=hunt.save,now=s.tick,r=terrain.radius;
  const ahead=(d:number)=>spot(travel(e,e.heading,d,r));
  if(kind==='forward'||kind==='follow'||kind==='watch'){
    const a=t.falcon;
    if(!a||now>=a.until-drone.riseTicks)return no('falcon');
    if(!pay(f,kind))return no('charge');
    a.order=kind;a.goal=kind==='forward'?ahead(field.scoutM):undefined;
    return said('used');
  }
  const old=t.field[kind];
  if(old){
    if(kind==='cuffs'){
      const actor=old.id&&hunt.actors[old.id];
      if(actor&&actor.mode==='held'&&actor.until<=old.until)actor.until=now;
      delete t.field.cuffs;return said('off');
    }
    if(kind==='jammer'||kind==='relay'||kind==='ember'){
      if(rangeTo(old,e,r).distance>techTuning.pickM)return no('anchor');
      delete t.field[kind];
      // A partly drained emitter is spent. Never refill it by cycling pickup.
      if(kind==='jammer')t.used[kind]=Math.max(0,(t.used[kind]??1)-1);
      return said('taken');
    }
    return no('busy');
  }
  if(!techLeft(t,kind))return no('tech');
  const consumeDevice=()=>{
    if(!pay(f,kind))return false;
    t.used[kind]=(t.used[kind]??0)+1;said('used');return true;
  };
  if(kind==='pod'||kind==='cuffs'){
    const hit=h.aimAt(f,{range:kind==='pod'?field.podRange:4,halfArcDeg:kind==='pod'?9:36});
    if(!hit||hit.target.protection!=='worthy')return no('target');
    const {id,a}=hit.target,actor=hunt.actors[id];
    if(kind==='cuffs'){
      if(actor?.mode!=='held'||actor.until<=now||actor.until>=now+field.hold)return no('target');
      if(!consumeDevice())return no('charge');
      actor.until=now+field.hold;actor.dragged=undefined;
      t.field.cuffs={...spot(a),id,from:now,until:actor.until};
    }else{
      if(!consumeDevice())return no('charge');
      t.field.pod={...spot(a),id,from:now,until:now+field.podHold};
      h.wounded(f,'plasma',{range:field.podRange,halfArcDeg:9,damage:field.podDamage,noise:10},
        'plasma',[],'cosse',{...hit,cold:true});
      const caught=hunt.actors[id];
      if(caught&&a.energy>0){
        caught.until=caught.mode==='held'?Math.max(caught.until,now+field.podHold):now+field.podHold;
        caught.mode='held';caught.dragged=undefined;
      }
    }
    return;
  }
  if(kind==='mist'||kind==='kit'){
    const at=kind==='kit'?spot(e):ahead(field.fogRange);
    const reach=kind==='kit'?16:field.fogRadius;
    const here=s.takes.filter(q=>q.system===world.system&&q.body===world.body&&rangeTo(at,q,r).distance<=reach);
    if(kind==='mist'&&here.some(q=>q.value>0&&q.takenJd===null))return no('spoils');
    if(!consumeDevice())return no('charge');
    if(kind==='mist'){
      for(const q of here){
        t.melted.push({...spot(q),tick:now});
        h.emit(f,{type:'melt',at:spot(q)});
      }
      t.melted=t.melted.slice(-12);
    }else t.cleanUntil=Math.max(t.cleanUntil,now+field.kitTicks);
    hunt.tracks=hunt.tracks.filter(q=>rangeTo(at,q,r).distance>reach);
    t.field[kind]={...at,from:now,until:now+(kind==='kit'?40:150)};
    return;
  }
  const at=ahead(techTuning.setM);
  if(e.underground||terrain.builtOver(at,1)||Math.abs(terrain.sample(at)-e.floor)>1.5)return no('anchor');
  if(kind==='relay'&&s.charge>=hunting.mask.charge)return no('full');
  if(!consumeDevice())return no('charge');
  const duration=kind==='jammer'?field.jamTicks:kind==='relay'?field.relayTicks:field.emberTicks;
  t.field[kind]={...at,from:now,until:now+duration,...kind==='relay'&&{energy:48}};
}
export function tendField(f:Frame,h:Hands){
  const {hunt,e,terrain}=f,s=hunt.save,t=hunt.tech,r=terrain.radius,now=s.tick;
  const a=t.falcon;
  if(a&&a.until-now>drone.riseTicks&&(a.order==='follow'||a.goal)){
    const goal=a.order==='follow'?travel(e,e.heading,10,r):a.goal!;
    const to=rangeTo(a,goal,r);
    if(to.distance>.01)Object.assign(a,spot(travel(a,to.bearing,Math.min(to.distance,field.scoutMps/hunting.clock.hz),r)));
    else if(a.goal)delete a.goal;
  }
  for(const kind of Object.keys(t.field) as FieldKind[]){
    const q=t.field[kind]!,actor=q.id&&hunt.actors[q.id];
    if(q.until<=now||kind==='cuffs'&&(!actor||actor.mode!=='held'||actor.until<=now)){
      delete t.field[kind];h.emit(f,{type:'tech',kind,state:'off'});continue;
    }
    if(kind==='cuffs'&&actor&&actor.until<q.until)t.field.cuffs={...q,until:actor.until};
    if(kind==='relay'&&q.energy&&now%8===0&&rangeTo(e,q,r).distance<field.relayM){
      const gift=Math.min(q.energy,Math.max(0,hunting.mask.charge-s.charge),2);
      s.charge+=gift;
      t.field.relay={...q,energy:q.energy-gift,until:q.energy===gift?now+1:q.until};
    }
    if(kind==='ember'&&now%hunting.clock.hz===0&&rangeTo(e,q,r).distance<6)f.noise=Math.max(f.noise,12);
  }
}
