import { boardingReturnHazardDamageV7, stepBoardingReturnMotionV7,
  type BoardingReturnBodyV7 } from "./shipBoardingReturnPhysicsV7";
import type { BoardingCrewActorV6, BoardingCrewStepV6 } from "./shipBoardingCrewV6";
import { blockBoardingFollowerByHostilesV12, stepBoardingFollowerNavigationV12 }
  from "./shipBoardingFollowerNavigationV12";
import { clampPlatformMotionTraceV13, type PlatformMotionTraceSegmentV13 }
  from "./platformMotionTraceV13";

const clamp=(x:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,x));

/** Native 2D escort: original ship platforms and ladder geometry, no snap-to-
 * player fallback. When a route is physically blocked, the actor remains
 * stranded and the hunter must find a way through or explicitly leave them.
 */
export function stepBoardingCrewPhysicsV8(
  crew:readonly BoardingCrewActorV6[], input:BoardingCrewStepV6,
):readonly BoardingCrewActorV6[] {
  const world=input.physicalWorldV8, hunter=input.physicalHunterV8;
  if(!world||!hunter||!Number.isFinite(input.dt)||input.dt<=0||input.dt>.15)return crew;
  let carrying=crew.some(m=>m.status==="carried");
  const hunterX=hunter.x+hunter.width/2,hunterFeet=hunter.y+hunter.height;
  return crew.map(member=>{
    if(member.status==="embarked"||member.status==="left-behind"||!member.physicalBodyV8)return member;
    const next={...member},start=member.physicalBodyV8;
    let body:BoardingReturnBodyV7=start;
    const trace:PlatformMotionTraceSegmentV13[]=[];
    const center=start.x+start.width/2,feet=start.y+start.height;
    if(input.recall&&next.status==="active")next.order="follow";
    if(input.carry&&next.status==="downed"&&!carrying&&
        Math.abs(center-hunterX)<=68&&Math.abs(feet-hunterFeet)<=92){
      next.status="carried";next.order="follow";carrying=true;
    }
    if(next.status==="carried"){
      body={...body,
        x:clamp(hunterX-body.width/2-24,0,world.width-body.width),
        y:clamp(hunter.y+hunter.height-body.height,world.minY,world.floorY-body.height),
        grounded:hunter.grounded,climbing:hunter.climbing,
        velocityX:hunter.velocityX,velocityY:hunter.velocityY};
    }else{
      if(next.status==="active"&&next.order==="follow"){
        body=stepBoardingFollowerNavigationV12(body,hunter,world,input.dt,{
          speed:next.health<next.maxHealth*.3?100:185,
          followDistance:64,hatchInset:58,
        },input.atHatch,trace);
      }else{
        const resting=next.status==="downed"?{...body,climbing:false}:body;
        const moved=stepBoardingReturnMotionV7(resting,world,{
          desiredProgress:center,dt:input.dt,jump:false,climbUp:false,climbDown:false,
        });
        body=moved.body;trace.push(...moved.trace);
      }
      const destination=body.x+body.width/2,direction=Math.sign(destination-center);
      let barrierX=destination;
      for(const h of input.hazards){
        if(input.cleared.includes(h.id)||h.kind!=="bulkhead"&&h.kind!=="security")continue;
        const limit=h.at-direction*22;
        if(direction>0&&center<=limit&&barrierX>limit)barrierX=Math.min(barrierX,limit);
        if(direction<0&&center>=limit&&barrierX<limit)barrierX=Math.max(barrierX,limit);
      }
      if(barrierX!==destination){
        body={...body,x:clamp(barrierX-body.width/2,0,world.width-body.width),velocityX:0};
        trace.splice(0,trace.length,...clampPlatformMotionTraceV13(
          trace,direction>0?{maxX:body.x}:{minX:body.x}));
      }
      body=blockBoardingFollowerByHostilesV12(start,body,world,input.contacts,trace);
    }
    next.physicalBodyV8=body;
    next.at=body.x+body.width/2;
    if(next.status==="active"){
      const damage=boardingReturnHazardDamageV7(world,start,body,
        input.nativeElapsed,input.dt,next.damageRemainderV8??0,trace);
      let accumulated=damage.damage+damage.residual;
      if(input.sabotageArmed||input.reactorDisarmed)for(const breach of input.breaches){
        if(input.sealedBreaches.includes(breach.id))continue;
        const from=Math.min(center,next.at),to=Math.max(center,next.at);
        const crossed=Math.max(0,Math.min(to,breach.to)-Math.max(from,breach.from));
        const length=Math.abs(next.at-center);
        const exposure=length>0?input.dt*crossed/length:
          next.at>=breach.from&&next.at<=breach.to?input.dt:0;
        accumulated+=exposure*breach.damagePerSecond;
      }
      const whole=Math.floor(accumulated);
      next.damageRemainderV8=accumulated-whole;
      next.health=Math.max(0,next.health-whole);
      if(next.health===0)next.status="downed";
    }
    const actuallyAtHatch=input.atHatch&&Math.abs(next.at-input.distance)<=90&&
      (next.status==="carried"||body.grounded&&
        Math.abs(body.y+body.height-world.floorY)<=3);
    if(actuallyAtHatch&&input.interact&&
        (next.status==="active"||next.status==="carried"))next.status="embarked";
    if(input.atHatch&&input.leave&&next.status!=="embarked")next.status="left-behind";
    return next;
  });
}
