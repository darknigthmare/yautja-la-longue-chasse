/** Eye-level locomotion for the skinned islanders. The body looks down +Z;
 * a sidestep or a backward step need not point where the shoulders aim. */
import {Euler, Quaternion, Vector3, type Object3D} from "three";
import type {IslesBodyPoseV1} from "./islesActorPoseV1";

interface At {x:number; z:number; facing:number; scale?:number}
export interface IslesFootworkV1 {
  x:number; z:number; time:number;
  cycle:number; lateral:number; forward:number; pace:number;
}

// Integrate only observed travel. A discontinuity (teleport, returning from
// cover or a new observer) must never be played back as a very long step.
export function islesFootworkV1(previous:IslesFootworkV1|undefined,at:At,seconds:number,size=at.scale??1,build=1):IslesFootworkV1 {
  const scale=Math.max(.2,size);
  if(previous?.time===seconds)return previous;
  const dt=previous?seconds-previous.time:0;
  const dx=previous?(at.x-previous.x)/scale:0,dz=previous?(at.z-previous.z)/scale:0;
  const travel=Math.hypot(dx,dz);
  if(!previous||dt<=0||dt>.2||travel>dt*14){
    return {x:at.x,z:at.z,time:seconds,cycle:0,forward:0,lateral:0,pace:0};
  }
  const sin=Math.sin(at.facing),cos=Math.cos(at.facing);
  const localX=(dx*cos-dz*sin)/build,localZ=(dx*sin+dz*cos)/(1+(build-1)*.7);
  const run=Math.min(1,Math.max(0,(travel/dt-1.6)/3.2));
  // One cycle covers two supports. The sideways gait is narrower than
  // a sprint; the inner foot meets the outer foot without crossing it.
  const length=Math.hypot(localX/(.76+.28*run),localZ/(1.16+.73*run));
  const k=1-Math.exp(-dt*20);
  const pace=travel<1e-5?0:Math.min(1,travel/dt*1.7);
  const blend=(v:number,target:number)=>v+(target-v)*k;
  previous.cycle=(previous.cycle+length)%1;
  previous.lateral=blend(previous.lateral,length?localX/length:0);
  previous.forward=blend(previous.forward,length?localZ/length:0);
  previous.pace=blend(previous.pace,pace);
  previous.x=at.x;previous.z=at.z;previous.time=seconds;
  return previous;
}

const down=new Vector3(0,-1,0),restAxis=new Vector3(),legRotation=new Quaternion(),ankle=new Quaternion(),rotation=new Euler();
const offset=new Vector3(),undo=new Quaternion();
const signs=[-1,1] as const;

/** During support the sole travels backwards exactly as far as the pelvis
 * advanced. Solve the hip, knee and ankle with the real bone lengths and
 * the torso's rotation. Hunters are authored facing -Z, islanders +Z. */
export function plantIslesLegsV1(step:IslesFootworkV1,pose:IslesBodyPoseV1,front:1|-1,
  pelvis:Object3D,rest:number,legL:Object3D,shinL:Object3D,footL:Object3D,legR:Object3D,shinR:Object3D,footR:Object3D):void {
  const crouch=Math.min(1,Math.max(0,pose.crouch));
  const weight=Math.sin(step.cycle*2*Math.PI)*step.pace;
  const sway=-weight*.038;
  const lateral=front*step.lateral,travel=front*step.forward;
  const spread=.052+.09*crouch+.15*Math.abs(lateral);
  const legLength=shinL.position.length()+footL.position.length();
  const drop=.035+.44*crouch*crouch+.035*step.pace*Math.abs(weight);
  // A low centre of mass also keeps the farther ankle within reach.
  const lateralReach=spread+.25*Math.abs(lateral)+.038*step.pace;
  const support=Math.sqrt(Math.max(.12,(legLength-.006)**2-lateralReach**2-(.25*Math.abs(travel)+.058*crouch)**2));
  const height=Math.min(legLength-drop,support-Math.abs(legL.position.x*pelvis.rotation.z));
  pelvis.position.y=rest+height-legLength;
  pelvis.position.x=sway;
  undo.copy(pelvis.quaternion).invert();
  for(const sign of signs){
    const leg=sign<0?legL:legR,shin=sign<0?shinL:shinR,foot=sign<0?footL:footR;
    const phase=(step.cycle+(sign<0?0:.5))%1;
    const airborne=Math.max(0,2*phase-1);
    // The cubic recovery meets both contact points at stance speed.
    const delta=.25-phase+airborne*airborne*(3-2*airborne);
    const lift=Math.sin(airborne*Math.PI)**2*step.pace;
    offset.copy(leg.position).applyQuaternion(pelvis.quaternion).sub(leg.position);
    const x=sign*spread+lateral*delta-sway-offset.x, y=height-lift*(.10+.07*step.pace)+offset.y;
    const z=travel*delta+sign*.058*crouch-offset.z;
    const l1=shin.position.length(), l2=foot.position.length();
    const d=Math.min(l1+l2-.001,Math.hypot(x,y,z));
    const bend=front*Math.acos(Math.max(-1,Math.min(1,(d*d-l1*l1-l2*l2)/(2*l1*l2))));
    const hip=-Math.atan2(z,Math.hypot(x,y))-Math.atan2(l2*Math.sin(bend),l1+l2*Math.cos(bend));
    const abduction=Math.atan2(x,y);
    // Correct the small lateral deviations of the actual bind-pose bones.
    leg.quaternion.setFromEuler(rotation.set(hip,0,abduction,"ZXY"))
      .multiply(legRotation.setFromUnitVectors(restAxis.copy(shin.position).normalize(),down));
    ankle.setFromEuler(rotation.set(hip+bend,0,abduction,"ZXY"))
      .multiply(legRotation.setFromUnitVectors(restAxis.copy(foot.position).normalize(),down));
    shin.quaternion.copy(leg.quaternion).invert().multiply(ankle);
    leg.quaternion.premultiply(undo);
    foot.quaternion.copy(ankle).invert().multiply(legRotation.setFromEuler(rotation.set(front*.24*lift,front*sign*(.09+.13*crouch),0)));
  }
}
