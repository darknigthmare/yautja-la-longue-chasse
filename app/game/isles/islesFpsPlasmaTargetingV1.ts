import { stepHuntPlasmaLock } from "../systems/huntPlasmaTargeting.ts";
import { ISLES_HUNT_PIXELS_PER_METRE_V268 } from "./islesEquipmentV268.ts";

export interface IslesFpsPlasmaPointV1 { readonly x:number; readonly y:number; readonly z:number }
export interface IslesFpsPlasmaTargetV1 extends IslesFpsPlasmaPointV1 {
  readonly id:string; readonly radius?:number; readonly dead?:boolean; readonly active?:boolean;
}
export interface IslesFpsPlasmaLockV1 {
  readonly targetId:string; readonly point:IslesFpsPlasmaPointV1; readonly progress:number;
}
export interface IslesFpsPlasmaTargetingInputV1 {
  readonly enabled:boolean;
  /** Actual FPS eye and ray hit in metres; targets retain the host's feet coordinates. */
  readonly origin:IslesFpsPlasmaPointV1; readonly aimPoint:IslesFpsPlasmaPointV1;
  /** Only the body actually intersected by the FPS ray can enter acquisition. */
  readonly targetId:string|null; readonly targets:readonly IslesFpsPlasmaTargetV1[];
  readonly maximumRange:number; readonly deltaSeconds:number; readonly stabilized?:boolean;
  readonly clear:(from:IslesFpsPlasmaPointV1,to:IslesFpsPlasmaPointV1)=>boolean;
}
const finitePoint=(point:IslesFpsPlasmaPointV1)=>!!point&&[point.x,point.y,point.z].every(Number.isFinite);

/** Adapt the real 3D ray plane to the native lock's pixels. Its acquisition and
 * maintenance rules remain in stepHuntPlasmaLock; no second timer or nearest search.
 */
export function stepIslesFpsPlasmaLockV1(previous:IslesFpsPlasmaLockV1|null,
  input:Readonly<IslesFpsPlasmaTargetingInputV1>):IslesFpsPlasmaLockV1|null {
  if(!input.enabled||!input.targetId||!finitePoint(input.origin)||!finitePoint(input.aimPoint)||
    !Number.isFinite(input.maximumRange)||input.maximumRange<=0)return null;
  const target=input.targets.find(candidate=>candidate.id===input.targetId);
  if(!target||target.dead||target.active===false||!finitePoint(target))return null;
  const origin=input.origin,point={x:target.x,y:target.y+1,z:target.z};
  const dx=input.aimPoint.x-origin.x,dy=input.aimPoint.y-origin.y,dz=input.aimPoint.z-origin.z;
  const length=Math.hypot(dx,dy,dz);if(length<=1e-8)return null;
  const forward={x:dx/length,y:dy/length,z:dz/length};
  const tx=point.x-origin.x,ty=point.y-origin.y,tz=point.z-origin.z;
  const along=tx*forward.x+ty*forward.y+tz*forward.z;if(along<=0)return null;
  const normal={x:tx-forward.x*along,y:ty-forward.y*along,z:tz-forward.z*along};
  const perpendicular=Math.hypot(normal.x,normal.y,normal.z);
  const transverse=perpendicular>1e-8?{x:normal.x/perpendicular,y:normal.y/perpendicular,z:normal.z/perpendicular}:{x:0,y:0,z:0};
  const px=ISLES_HUNT_PIXELS_PER_METRE_V268;
  const radius=Number.isFinite(target.radius)?Math.max(.05,target.radius!):.55;
  const diameter=radius*2*px;
  const center={x:along*px,y:perpendicular*px};
  const fromNative=(p:{x:number;y:number}):IslesFpsPlasmaPointV1=>({
    x:origin.x+(forward.x*p.x+transverse.x*p.y)/px,
    y:origin.y+(forward.y*p.x+transverse.y*p.y)/px,
    z:origin.z+(forward.z*p.x+transverse.z*p.y)/px,
  });
  const retained=previous?.targetId===target.id&&Number.isFinite(previous.progress)&&previous.progress>=0&&previous.progress<=1
    ?{targetId:target.id,point:center,progress:previous.progress}:null;
  const lock=stepHuntPlasmaLock(retained,{origin:{x:0,y:0},aimPoint:{x:length*px,y:0},
    maximumRange:input.maximumRange*px,deltaSeconds:Number.isFinite(input.deltaSeconds)?Math.max(0,input.deltaSeconds)*(input.stabilized?1.4:1):0,
    targets:[{id:target.id,x:center.x-diameter/2,y:center.y-diameter*.42,width:diameter,height:diameter,active:true,alive:true}],
    isBlocked:(from,to)=>!input.clear(fromNative(from),fromNative(to))});
  return lock?{targetId:lock.targetId,point,progress:lock.progress}:null;
}
