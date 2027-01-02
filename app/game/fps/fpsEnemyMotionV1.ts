import type {AiBrain, NoiseEvent} from "../systems/huntSystems";

interface Walker {
  x:number; width:number; height:number; facing:-1|1; velocityX:number;
  restrainedUntil:number; nettedUntilV275?:number; hitFlash:number;
  hitStunSeconds?:number; telegraph:number; authoredFallVelocityV1?:number; knockbackVelocityY?:number;
}
export interface FpsEnemyTravelV1 {
  x:number; facing:-1|1; time:number; phase:number; turnedAt:number;
}
// A visible instance owns its travel, independently of other enemies with
// the same portrait. Checkpoints, reinforcements and corpses own no gait.
const travelByBody=new WeakMap<Walker,FpsEnemyTravelV1>();
export function fpsEnemyTravelV1(body:Walker,seconds:number,grounded:boolean,reduced:boolean,stepLength:number){
  const last=travelByBody.get(body);
  if(reduced){travelByBody.delete(body);return;}
  if(last?.time===seconds)return last;
  const dt=last?seconds-last.time:0;
  if(!last||dt<=0||dt>.2||Math.abs(last.x-body.x)>Math.max(body.height*.9,dt*900)){
    const start={x:body.x,facing:body.facing,time:seconds,phase:0,turnedAt:-Infinity};
    travelByBody.set(body,start);
    return start;
  }
  if(last.facing!==body.facing)last.turnedAt=seconds;
  if(grounded&&Math.abs(body.velocityX)>18&&body.restrainedUntil<=seconds&&(body.nettedUntilV275??0)<=seconds&&
    !(body.hitFlash>0||(body.hitStunSeconds??0)>0||body.telegraph>0)){
    last.phase=(last.phase+Math.abs(last.x-body.x)/Math.max(1,stepLength))%1;
  }
  last.x=body.x;last.time=seconds;last.facing=body.facing;
  return last;
}

export function fpsEnemyGaitV1(id:string,body:Walker,seconds:number,grounded:boolean,reduced:boolean){
  const stride=body.height*(id==="common--spore-tick"?.46:id.includes("xeno")?.65:.52);
  return fpsEnemyTravelV1(body,seconds,grounded,reduced,stride);
}

export interface FpsEnemyCueV1 {
  seconds:number; grounded:boolean; reducedMotion:boolean;
  brain?:Pick<AiBrain,"mode"|"timeInMode"|"searchDirection">;
  action?:Pick<NoiseEvent,"kind"|"createdAtSeconds">;
  windup:number;
}
const unit=(t:number)=>Math.max(0,Math.min(1,t));
const ease=(t:number)=>unit(t)**2*(3-2*unit(t));

/** The eyes of a guard may follow a search order, never the position of a
 * concealed player. Only actual combat events can trigger a follow-through. */
export function fpsEnemyMotionV1(id:string,body:Walker,camera:-1|1,side:number,cue:FpsEnemyCueV1){
  const {seconds,grounded,reducedMotion,brain,action}=cue;
  const insect=id==="common--spore-tick", creature=insect||id.includes("xeno");
  const travel=fpsEnemyGaitV1(id,body,seconds,grounded,reducedMotion);
  const away=body.facing===camera;
  const held=body.restrainedUntil>seconds||(body.nettedUntilV275??0)>seconds;
  const hit=body.hitFlash>0||(body.hitStunSeconds??0)>0;
  const moving=grounded&&Math.abs(body.velocityX)>18&&!reducedMotion;
  // An elevated but stationary guard is not necessarily falling. Flying
  // patrols can also hold position when their target leaves the sector.
  const air=!grounded&&!reducedMotion&&Math.max(Math.abs(body.velocityX),Math.abs(body.knockbackVelocityY??0),
    Math.abs(body.authoredFallVelocityV1??0))>18;
  const turning=!!travel&&seconds-travel.turnedAt<.115;
  const age=seconds-(action?.createdAtSeconds??-Infinity);
  const shot=action?.kind==="weapon";
  const recover=(shot?.22:.32)*(insect?.8:1);
  const strike=age>=0&&age<recover&&(shot||action?.kind==="melee");
  const mode=brain?.mode;
  const searching=mode==="search"||mode==="suspicion"||mode==="coordinate";
  const look=searching&&brain&&!reducedMotion?Math.sin(brain.timeInMode*(creature?3.5:2.4))*brain.searchDirection*camera:0;
  const phase=hit?"impact":held?"held":body.telegraph>0?"windup":strike?(shot?"recoil":"lunge"):
    air?"air":turning?"turn":mode==="cover"?"cover":moving?"stride":searching?"scan":"guard";
  const beat=travel?.phase??0,progress=unit(1-body.telegraph/Math.max(.001,cue.windup));
  const quarter=Math.abs(side)>body.width*.30||phase==="turn"||phase==="impact"||phase==="held"||phase==="cover"||
    (phase==="scan"&&Math.abs(look)>.52)||(phase==="windup"&&progress<.45);
  const row=phase==="turn"?1:away?2:quarter?1:0;
  const col=phase==="windup"||(phase==="lunge"&&age<recover*.48)?2:
    phase==="lunge"||phase==="air"||(phase==="stride"&&beat>=.45)?1:0;
  const mirror=row===1&&(side!==0?side>0:phase==="scan"?look<0:camera===-1);
  const kick=phase==="recoil"?-.055*(1-ease(age/recover)):phase==="lunge"?.081*Math.sin(Math.PI*age/recover):
    phase==="windup"?-.029*Math.sin(progress*Math.PI):phase==="cover"?-.053:phase==="scan"?look*.026:0;
  return {phase,index:row*3+col,mirror,lean:reducedMotion||!grounded?0:kick*(mirror?-1:1)};
}
