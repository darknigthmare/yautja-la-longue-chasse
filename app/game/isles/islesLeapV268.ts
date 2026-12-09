import { footprintV1, type IslesActorV1, type IslesMovementTuningV1 } from "./islesMovementV1";
import type { IslesMapV1 } from "./islesMapV1";

export interface IslesLeapPreviewV268 { valid:boolean; reason:string; landing:{x:number;y:number;z:number}|null; points:{x:number;y:number;z:number}[]; speed:number; up:number }
export function islesLeapImpulseV268(charge:number): {speed:number;up:number} {
  const q=Math.max(0,Math.min(1,Number.isFinite(charge)?charge:0));return {speed:10+8*q,up:9+5*q};
}
/** Probe the same column footprints as real movement; no target behind a wall or outside the map. */
export function previewIslesLeapV268(actor:IslesActorV1,map:IslesMapV1,m:IslesMovementTuningV1,charge:number,direction?:{x:number;z:number},load?:{movementMultiplier:number;jumpMultiplier:number}):IslesLeapPreviewV268 {
  const impulse=islesLeapImpulseV268(charge),speed=impulse.speed*(load?.movementMultiplier??1),up=impulse.up*(load?.jumpMultiplier??1),d=direction&&Math.hypot(direction.x,direction.z)>1e-4?direction:{x:Math.sin(actor.facing),z:Math.cos(actor.facing)};
  const length=Math.hypot(d.x,d.z),dx=d.x/length,dz=d.z/length;
  const points=[{x:actor.x,y:actor.y,z:actor.z}];
  const out=(valid:boolean,reason:string,landing:IslesLeapPreviewV268["landing"]):IslesLeapPreviewV268=>({valid,reason,landing,points,speed,up});
  if(actor.swimming||actor.wading)return out(false,"Le bond demande un appui sec.",null);
  let previousY=actor.y;
  for(let i=1;i<=200;i++){
    const t=i/100,x=actor.x+dx*speed*t,z=actor.z+dz*speed*t,y=actor.y+up*t-.5*m.gravity*t*t;
    if(x<m.radius||z<m.radius||x>map.width*map.tileMeters-m.radius||z>map.depth*map.tileMeters-m.radius)return out(false,"Hors de la zone de chasse.",null);
    const floor=footprintV1(map,x,z,m.radius);
    if(floor.top>y+.05){
      if(up-m.gravity*t<0&&previousY>=floor.top-.15){const landing={x,y:floor.top,z};points.push(landing);return out(!floor.allDeep,floor.allDeep?"Réception dans l’eau.":"Réception libre.",landing);}
      return out(false,"Trajectoire bloquée par le relief.",null);
    }
    if(i%4===0)points.push({x,y,z});previousY=y;
  }
  return out(false,"Réception hors de portée.",null);
}
