import * as T from 'three';
import {ShotSkin} from './shotSkin';
import {setShipFlying} from './models';

/** Obstruction of the shoulder camera by the parked shuttle. The cruise
 * skin cannot be reused here: the gear, door and landing vanes have moved. */
export class LandingCamera {
  private skin?:ShotSkin;
  private reach=Infinity;
  private readonly head=new T.Vector3(0,1.88,0);
  private readonly from=new T.Vector3();
  private readonly to=new T.Vector3();
  private readonly vertical=new T.Vector3(0,1,0);
  release(){this.reach=Infinity;}
  dispose(){this.release();this.skin=undefined;}

  /** All vectors are expressed in the floating surface chart. The input
   * camera is an offset from the same target as ExoView. Clamp instantly
   * on entry, ease out when the view clears. Never turn the hunter. */
  clip(cam:T.Vector3,at:T.Vector3,parked:T.Vector3,yaw:number,model:T.Group,dt:number,still=false){
    if(parked.distanceToSquared(at)>((32+cam.length())**2)){this.release();return false;}
    if(!this.skin){
      setShipFlying(model,false,true);
      this.skin=new ShotSkin(model);
    }
    const a=this.from.subVectors(at,parked).add(this.head).applyAxisAngle(this.vertical,yaw);
    const b=this.to.subVectors(at,parked).add(cam).applyAxisAngle(this.vertical,yaw);
    const len=cam.distanceTo(this.head);
    const hit=this.skin.sweep(a,b,.31);
    const limit=hit?Math.max(0,hit.fraction*len-.08):len;
    if(limit<=this.reach||still)this.reach=limit;
    else this.reach+=(limit-this.reach)*(1-Math.exp(-dt*12));
    if(this.reach<.87){cam.copy(this.head);return true;}
    if(this.reach<len)cam.lerp(this.head,1-this.reach/len);
    return false;
  }
}
