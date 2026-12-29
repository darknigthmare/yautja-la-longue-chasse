import {exoHuntBody,sameExoWorld} from './exoBestiary';
import {ruinBlocks,ruinHere} from './exoRuins';
import {makeTerrain,rangeTo,travel,wrap,type ExoPoint,type ExoTerrain} from './exoTerrain';
import type {SpaceLog} from './space';
import {maskReach,type MaskEnv,type MaskKit,type MaskSite} from './visor';

export type Hands={grounded:boolean;alive:boolean;busy:boolean;climbing?:boolean};
const contact=(terrain:ExoTerrain,p:MaskSite)=>{
  const portal=terrain.passage({...p,floor:p.height},p.below);
  return portal?.underground?terrain.sample(p)+portal.floor:terrain.footing(p);
};

/** Walk the same floors as the feet, including the gallery level. A chord
 * drawn through a wall or an excavation would allow a remote pickup. */
function reach(log:SpaceLog,t:ExoTerrain,p:MaskSite,bearing:number,distance:number){
  const n=Math.max(1,Math.ceil(distance/.16)),r=t.radius;
  const site=p.below?undefined:ruinHere(p,p,t),ship=log.exo?.ship;
  let from={lat:p.lat,lon:p.lon,floor:p.height},turn=0;
  for(let i=1;i<=n;i++){
    const to=travel(p,bearing,i*distance/n,r);
    const step=t.step(from,to,p.below);
    if(!step.allowed||step.underground!==p.below||Math.abs(step.height-p.height)>1.1||
       Math.abs(step.height-from.floor)>.42||site&&ruinBlocks(site,from,to,r)||
       ship&&!p.below&&rangeTo(to,ship,r).distance<6)return;
    from={lat:to.lat,lon:to.lon,floor:step.height};turn=to.turn;
  }
  return {...p,lat:from.lat,lon:from.lon,height:from.floor,heading:wrap(p.heading+turn)};
}

export function fieldOf(log:SpaceLog,kit:MaskKit,hands:Hands,drop=false,settle=false,impact?:ExoPoint){
  const e=log.exo,system=log.interstellar?.systemId;
  if(!e||!system)return;
  const point:MaskSite={system,body:e.body,lat:e.lat,lon:e.lon,heading:wrap(e.heading),height:e.floor,below:!!e.underground};
  const env:MaskEnv={...hands,point,grounded:hands.grounded&&e.onFoot};
  const anchor=kit.anchor,body=exoHuntBody(point);
  if(!body)return;
  // No terrain construction for the usual worn state or a distant signal.
  let t:ExoTerrain|undefined;
  const terrain=()=>t??=makeTerrain(body,log.exoDigs,system,log.exoGalleries);
  if(drop){
    for(const angle of [.5,-.5,0,1.3,-1.3]){
      const target=reach(log,terrain(),point,point.heading+angle,.82);
      if(target){env.drop=target;break;}
    }
    // A very narrow ledge still has the hunter's own footprint.
    env.drop??=reach(log,terrain(),point,point.heading,.045);
  }
  if(anchor&&sameExoWorld(point,anchor)){
    const {distance,bearing}=rangeTo(impact??point,anchor,body.radius);
    let blocked=point.below!==anchor.below;
    if(distance<=maskReach+1&&!blocked){
      const floor=contact(terrain(),anchor);
      if(settle)anchor.height=floor;
      const start=impact?{...point,lat:impact.lat,lon:impact.lon,height:terrain().footing(impact)}:point;
      const goal=reach(log,terrain(),start,bearing,distance);
      blocked=!goal||Math.abs(goal.height-floor)>.2;
    }
    env.nearby={distance:impact?distance:Math.hypot(distance,anchor.height-point.height),off:wrap(bearing-point.heading),blocked};
  }
  return env;
}
