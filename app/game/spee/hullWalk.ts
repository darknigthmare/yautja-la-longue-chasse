import type {SpeeState,Controls} from './simulation';
import type {ShipPart} from './starDamage';
import {clipDive,diveAction,stepDive,validDive,type Dive} from './hullDive';
import {clanRoom} from './clanDeck';
import {crewCanFly,fullSuit} from './shipLife';
import {airReserve,burn,clipRail,stepRail,interactOnRail,validRail,type Rail} from './hullRail';

// Carrier-local metres. Origin at the dorsal maintenance lift. The belt
// fairlead is at the same height as the harness when standing on the deck.
export const tether=19,airSeconds=150,checkTime=3;
export const stations=[
  {name:'Optique',x:0,y:0,z:-11},
  {name:'Bouclier',x:-10,y:3,z:4},
  {name:'Propulsion',x:10,y:0,z:6},
] as const;
export type HullWalk={
  x:number;y:number;z:number;vx:number;vy:number;vz:number;
  rail?:Rail;dive?:Dive;
  boots:boolean;reel:boolean;air:number;check:number|null;progress:number;
};
export function circuit(part?:ShipPart){
  return !part?-1:part==='shield'?1:part==='eyes'||part==='gunPort'||part==='gunStarboard'?0:2;
}
export function reach(p:HullWalk,q?:typeof stations[number]){
  return Math.hypot(p.x-(q?.x??0),p.y-(q?.y??0),p.z-(q?.z??0));
}
export const contact=(p:HullWalk)=>stations.findIndex(q=>reach(p,q)<1.9);
export const speedOf=(p:HullWalk)=>Math.hypot(p.vx,p.vy,p.vz);
export function obstruction(s:SpeeState){
  if(!s.underway||!crewCanFly(s.space))return 'Demande la relève en vol libre';
  if(s.space?.voyage?.jump||s.space?.interstellar?.leg)return 'Attends la fin du saut';
  if(!s.mask||s.shipLife?.cycle||s.shipLife?.pressure!==0)return 'Décompresse le sas';
  if(!s.shipLife.seal)return 'Pose le joint de secours';
  if(s.phase!=='hangar'||clanRoom(s.player.x,s.player.z)!=='caisson'||s.player.y>.01)return 'Rejoins le caisson';
}
export function exitToHull(s:SpeeState){
  if(s.hullWalk||obstruction(s))return false;
  s.hullWalk={x:0,y:0,z:0,vx:0,vy:0,vz:0,boots:true,reel:false,air:fullSuit(s.shipLife!),check:null,progress:0};
  s.yaw=0;s.pitch=-.22;s.vertical=0;
  return true;
}
export function validHullWalk(s:SpeeState){
  const p=s.hullWalk;
  return !!p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===11+Number(p.rail!==undefined)+Number(p.dive!==undefined)&&
    !obstruction(s)&&[p.x,p.y,p.z,p.vx,p.vy,p.vz,p.air,p.progress].every(Number.isFinite)&&
    p.air>=0&&p.air<=fullSuit(s.shipLife!)&&
    typeof p.boots==='boolean'&&typeof p.reel==='boolean'&&(!p.reel||!p.boots)&&
    (p.dive!==undefined?validDive(p,s.shipLife!):p.y>=0&&speedOf(p)<=7.001&&(!p.boots||p.y===0&&p.vy===0)&&
    (p.rail!==undefined?validRail(p,s.shipLife!):reach(p)<=tether+.0001&&
    (p.air>8||p.reel)&&
    (p.check===null?p.progress===0:!p.reel&&p.check>=0&&p.check===contact(p)&&
      !((s.shipLife!.aligned??0) & (1<<p.check))&&p.progress>=0&&p.progress<checkTime)));
}
function cancel(p:HullWalk){p.check=null;p.progress=0;}
function inside(s:SpeeState){
  delete s.hullWalk;s.yaw=-Math.PI/2;s.pitch=-.09;
}
export function retract(p:HullWalk){
  p.reel=true;p.boots=false;cancel(p);
  if(p.rail)delete p.rail.anchor;
}
export function nextRelay(s:SpeeState){
  return stations.findIndex((_,i)=>!((s.shipLife?.aligned??0)&(1<<i)));
}
export type HullAction='use'|'reel'|'boots'|'steady'|'port'|'starboard'|'dive';
export function hullAction(s:SpeeState,action:HullAction,fault?:ShipPart,repair?:(part?:ShipPart)=>string|undefined){
  const p=s.hullWalk,h=s.shipLife;
  if(!p||!h||p.reel)return;
  if(action==='reel'){retract(p);return 'Retour sur longe';}
  if(action==='dive')return clipDive(s,fault);
  if(p.dive)return diveAction(s,action,repair);
  if(action==='port'||action==='starboard')return clipRail(s,action==='port'?-1:1);
  if(action==='steady'){p.vx=p.vy=p.vz=0;return 'Dérive annulée';}
  if(action==='boots'){
    if(p.y>.5)return 'Descends à moins de 50 cm de la coque';
    p.boots=!p.boots;p.y=p.vx=p.vy=p.vz=0;cancel(p);
    if(p.rail){if(p.boots)delete p.rail.anchor;else p.rail.anchor=p.x;}
    return p.boots?'Semelles verrouillées':'Propulseurs de combinaison actifs';
  }
  if(action!=='use')return;
  if(p.rail)return interactOnRail(s,repair);
  if(reach(p)<1.6){inside(s);return 'Retour dans le caisson. Passe au sas pour repressuriser.';}
  const i=contact(p);
  if(i<0)return 'Approche-toi d’un relais';
  if(speedOf(p)>.35)return 'Stabilise la combinaison';
  if(!((h.aligned??0)&(1<<i))){
    if(p.check===null){p.check=i;p.progress=0;}
    return 'Alignement en cours';
  }
  if(circuit(fault)!==i)return 'Relais opérationnel';
  if(!h.patches)return 'Renfort requis aux machines';
  const restored=repair?.();
  if(!restored)return 'Intervention impossible';
  h.patches--;h.repairs++;
  return 'Réparation extérieure · '+restored;
}
export function moveOnHull(s:SpeeState,c:Controls,dt:number){
  const p=s.hullWalk!,r=reach(p);
  p.air=Math.max(0,p.air-dt);
  if(p.dive){
    if(stepDive(s,c,dt))inside(s);
    return;
  }
  if(p.rail){
    if(stepRail(p,s.shipLife!,c,s.yaw,dt)){inside(s);return;}
    if(!p.reel&&p.air<=airReserve(p))retract(p);
    return;
  }
  if(p.air<=8&&!p.reel)retract(p);
  if(p.reel){
    const step=5*dt;
    if(r<=step+.03){inside(s);return;}
    const v=-5/r;
    p.vx=p.x*v;p.vy=p.y*v;p.vz=p.z*v;
  }else{
    const thrust=c.forward*Math.sin(s.yaw)+c.right*Math.cos(s.yaw);
    const side=-c.forward*Math.cos(s.yaw)+c.right*Math.sin(s.yaw);
    const n=Math.max(1,Math.hypot(thrust,side,p.boots?0:c.lift));
    if(p.boots){
      const k=(c.sprint?5:3)/n;
      p.vx=thrust*k;p.vz=side*k;
    }else burn(p,c,thrust,side,dt);
  }
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;
  if(p.y<0){p.y=0;p.vy=0;}
  const length=reach(p);
  if(length>tether){
    // A taut line cancels only the outward velocity. Motion tangential
    // to the hull is preserved, including at the end of a jet burn.
    const a=p.x/length,b=p.y/length,d=p.z/length;
    const out=Math.max(0,a*p.vx+b*p.vy+d*p.vz);
    p.x=a*tether;p.y=b*tether;p.z=d*tether;
    p.vx-=out*a;p.vy-=out*b;p.vz-=out*d;
  }
  if(p.check!==null){
    if(contact(p)!==p.check||speedOf(p)>.35)cancel(p);
    else if((p.progress+=dt)>=checkTime-1e-8){
      const h=s.shipLife!;
      h.aligned=(h.aligned??0)|(1<<p.check);cancel(p);
      if(h.aligned===7&&h.job!==null&&s.time-h.job>=10){h.job=null;h.patches++;}
    }
  }
}
