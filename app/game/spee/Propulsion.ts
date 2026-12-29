import {MathUtils,Vector3,Vector4,Quaternion,type Object3D} from 'three';
import type {Controls} from './simulation';

export type Stick=Pick<Controls,'forward'|'right'|'lift'|'sprint'|'duel'>;
/** Signed acceleration in hull axes. +cruise is along the nose (-Z),
 * +side to starboard and +thrust through the roof. Exhaust goes opposite. */
export type Jets={cruise:number;side:number;thrust:number};
type Point=Pick<Vector3,'x'|'y'|'z'>;
const vector=new Vector3(),inverse=new Quaternion();
const quiet={cruise:0,side:0,thrust:0};
const amount=(n:number)=>Math.abs(n)<.016?0:MathUtils.clamp(n,-1,1);
const result=(power:number):Jets=>{
  const k=power/Math.max(1,vector.length());
  return {cruise:amount(-vector.z*k),side:amount(vector.x*k),thrust:amount(vector.y*k)};
};

/** The frame may be heliocentric, stellar or local ENU. The quaternion
 * describes the craft in that frame, never the offset chase camera. */
export function alongVelocity(velocity:Point,attitude:Quaternion,power:number){
  vector.copy(velocity);
  if(vector.lengthSq()<1e-10)return quiet;
  vector.normalize().applyQuaternion(inverse.copy(attitude).invert());
  return result(power);
}

/** Free space uses the ship's own axes. Planetary sidestep and lift stay
 * level with the horizon even when the pilot rolls or pitches the nose. */
export function pilotJets(c?:Stick,attitude?:Quaternion,heading=0,hover=0){
  if(!c)return quiet;
  const scale=c.sprint?1:.66;
  vector.set(c.right*scale,c.lift*scale+hover,0);
  if(attitude){
    vector.set(vector.x*Math.cos(heading),vector.y,c.right*scale*Math.sin(heading));
    vector.applyQuaternion(inverse.copy(attitude).invert());
  }
  vector.z-=c.forward*scale;
  return result(1);
}

/** Deck translation and mapped flights do not follow the pitch of the nose.
 * Compensation for gravity already includes the vertical input on mapped worlds. */
export function deckJets(c:Stick|undefined,attitude:Quaternion,heading:number,lift=0,braking?:Point):Jets{
  const k=c?.sprint?1:.66,forward=(c?.forward??0)*k,right=(c?.right??0)*k;
  const ca=Math.cos(heading),sa=Math.sin(heading);
  vector.set(ca*right+sa*forward,lift+(c?.lift??0)*k,sa*right-ca*forward);
  if(braking&&!forward&&!right){
    const ratio=Math.min(1/6,.78/Math.max(.001,Math.hypot(braking.x,braking.z)));
    vector.x=-braking.x*ratio;vector.z=-braking.z*ratio;
  }
  vector.applyQuaternion(inverse.copy(attitude).invert());
  return result(1);
}

export function spatialJets(velocity:Point,attitude:Quaternion,c:Stick|undefined,mode:string,
  heading:number|undefined,progress=0,pitch=0):Jets{
  switch(mode){
    case 'docked':return quiet;
    case 'brake':return alongVelocity(velocity,attitude,-Math.min(1,Math.hypot(velocity.x,velocity.y,velocity.z)/5));
    case 'transit':
    case 'jump':
      // Both legs follow a smoothstep displacement. The second half burns
      // against the trajectory, including a return with the nose pointing away.
      return alongVelocity(velocity,attitude,MathUtils.clamp((.5-progress)*8,-1,1));
    case 'boost':return {cruise:1,side:0,thrust:0};
    case 'coast':
    case 'manual':{
      if(!c)return quiet;
      // cruiseVelocity treats boost as a forward demand even with a neutral stick.
      const forward=c.sprint&&!c.duel&&c.forward>=0?1:c.forward;
      if(mode==='coast')return pilotJets({...c,forward});
      // In local orbit the horizontal and pitch axes follow the helm without
      // roll. Convert them to the rolled rig, independently of camera shake.
      const tilt=c.lift*Math.sin(pitch),h=heading??0;
      vector.set(c.right*Math.cos(h)-tilt*Math.sin(h),c.lift*Math.cos(pitch),
        c.right*Math.sin(h)+tilt*Math.cos(h));
      vector.applyQuaternion(inverse.copy(attitude).invert());
      vector.z-=forward;
      vector.multiplyScalar(c.sprint?1:.66);
      return result(1);
    }
    default:return alongVelocity(velocity,attitude,.62);
  }
}

/** Older guided poses output a brake demand separately from the axial drive. */
export function signedDrive(cruise:number,brake:number){
  return brake>=.016?-Math.sign(cruise||1)*brake:cruise;
}

const chamberLevels=new WeakMap<Object3D,Vector4>();
export function engineLamps(bank:Object3D){
  let lights=chamberLevels.get(bank);
  if(!lights){lights=new Vector4(0,0,0,0);chamberLevels.set(bank,lights);}
  return lights;
}
/** Levels used by the fire, point lights and chamber paint alike. */
export function chamberLevel(power:number,loss=0,time=0,i=0){
  const flicker=loss&&loss<1?.55+.45*Math.sin(time*23+i*2)*Math.sin(time*7.3):1;
  return MathUtils.clamp(power,0,1)*MathUtils.clamp(1-loss,0,1)*flicker;
}

/** Separate phase for Kwei's axial rotors and lift rings. On a vectored
 * installation both commands act on the same pair of turbines. */
export class Turbine{
  private stamp=-Infinity;
  get at(){return this.stamp;}
  cruise=0;thrust=0;
  aft=0;
  lift=0;
  combined=0;
  sample(time:number,cruise:number,thrust=0){
    const dt=time-this.stamp;
    this.stamp=time;this.cruise=cruise;this.thrust=thrust;
    if(dt>0&&dt<1){
      const step=11*dt,a=Math.max(0,cruise),b=Math.max(0,thrust);
      this.aft=(this.aft+step*a)%(2*Math.PI);
      this.lift=(this.lift+step*b)%(2*Math.PI);
      this.combined=(this.combined+step*Math.min(1,Math.hypot(a,b)))%(2*Math.PI);
    }
    return this;
  }
}
