import {stepHuntPlasmaLock} from "../systems/huntPlasmaTargeting";

type Point={x:number;y:number;z:number};
export interface IslesPlasmaLockV284 {targetId:string;point:Point;progress:number}
/** Use the native acquisition clock on the radial/vertical plane through the
 * actual 3D target. Its distance is unchanged; visibility stays scene-owned.
 * The stabilizer speeds the clock, never the reach of the weapon. */
export function stepIslesPlasmaLockV284(previous:IslesPlasmaLockV284|null,input:{
  origin:Point;target:(Point&{id:string;radius?:number;health?:number;dead?:boolean})|null;
  dt:number;enabled:boolean;stabilized:boolean;maximumRange:number;clear:(a:Point,b:Point)=>boolean;
}):IslesPlasmaLockV284|null {
  const target=input.target;
  if(!input.enabled||!target||target.dead||target.health!==undefined&&target.health<=0||
    ![input.origin.x,input.origin.y,input.origin.z,target.x,target.y,target.z,input.maximumRange].every(Number.isFinite)||input.maximumRange<=0)return null;
  const PX=40,point={x:target.x,y:target.y+1,z:target.z};
  const center={x:Math.hypot(point.x-input.origin.x,point.z-input.origin.z)*PX,y:(point.y-input.origin.y)*PX};
  const diameter=Math.max(.2,Math.min(3,Number.isFinite(target.radius)?target.radius!*2:.9))*PX;
  const native=stepHuntPlasmaLock(previous?{targetId:previous.targetId,point:center,progress:previous.progress}:null,{
    origin:{x:0,y:0},aimPoint:center,maximumRange:input.maximumRange*PX,
    targets:[{id:target.id,x:center.x-diameter/2,y:center.y-diameter*.42,width:diameter,height:diameter,active:true,alive:true}],
    deltaSeconds:Number.isFinite(input.dt)?Math.max(0,input.dt)*(input.stabilized?1.4:1):0,
    isBlocked:()=>!input.clear(input.origin,point),
  });
  return native?{targetId:native.targetId,point,progress:native.progress}:null;
}
