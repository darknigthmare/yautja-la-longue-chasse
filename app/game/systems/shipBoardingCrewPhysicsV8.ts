import { boardingReturnHazardDamageV7, stepBoardingReturnMotionV7,
  type BoardingReturnBodyV7 } from "./shipBoardingReturnPhysicsV7";
import type { BoardingCrewActorV6, BoardingCrewStepV6 } from "./shipBoardingCrewV6";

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
      let desiredProgress=center,up=false,down=false,jump=false;
      if(next.status==="active"&&next.order==="follow"){
        const vertical=hunterFeet-feet;
        const usable=Math.abs(vertical)>46?world.climbables.filter(z=>
          z.y<=Math.max(feet,hunterFeet)+35&&
          z.y+z.height>=Math.min(feet,hunterFeet)-35):[];
        const ladders=[...usable].sort((a,b)=>
          (Math.abs(a.x+a.width/2-center)+Math.abs(a.x+a.width/2-hunterX)*.3)-
          (Math.abs(b.x+b.width/2-center)+Math.abs(b.x+b.width/2-hunterX)*.3));
        const ladder=ladders[0];
        // At the original hatch the normal 64-unit trailing formation
        // would leave the ally 96 units from the edge: outside the 90-unit
        // embark radius. Approach the *actual* hatch instead of stalling
        // forever beside it. There is still no instant boarding.
        const target=ladder?ladder.x+ladder.width/2:
          input.atHatch ? world.width-58 : clamp(hunterX-64,0,world.width);
        const speed=next.health<next.maxHealth*.3?100:185;
        desiredProgress=clamp(center+clamp(target-center,
          -speed*input.dt,speed*input.dt),body.width/2,world.width-body.width/2);
        const near=!!ladder&&Math.abs(center-(ladder.x+ladder.width/2))<=
          Math.max(34,ladder.width/2+8);
        up=near&&vertical < -46;
        down=near&&vertical>46;
        if(!ladder&&body.grounded&&Math.abs(desiredProgress-center)>1){
          const preview=stepBoardingReturnMotionV7(body,world,{
            desiredProgress,dt:input.dt,jump:false,climbUp:false,climbDown:false});
          jump=preview.hitWall&&Math.abs(preview.progress-center)<4;
        }
        // Release ladder at the correct height, then let the platform
        // collider determine an actual landing; no teleport to the catwalk.
        if(body.climbing&&!up&&!down)jump=true;
      }
      const moved=stepBoardingReturnMotionV7(body,world,{
        desiredProgress,dt:input.dt,jump,climbUp:up,climbDown:down});
      body=moved.body;
      const crossed=(barrier:number)=>center<barrier&&moved.progress>=barrier;
      let barrierX=moved.progress;
      for(const h of input.hazards){
        if(input.cleared.includes(h.id)||h.kind!=="bulkhead"&&h.kind!=="security")continue;
        if(crossed(h.at-22))barrierX=Math.min(barrierX,h.at-22);
      }
      for(const e of input.contacts){
        if(e.status!=="active")continue;
        // A genuine hostile on an UPPER deck does not become an invisible
        // obstacle to a companion walking below it. The original source
        // provides both enemy centre Y and body height when available.
        if(e.yV9!==undefined&&e.heightV9!==undefined){
          const nearAtStart=Math.abs(start.y+start.height/2-e.yV9) <=
            (start.height+e.heightV9)/2+18;
          const nearAtEnd=Math.abs(body.y+body.height/2-e.yV9) <=
            (body.height+e.heightV9)/2+18;
          if(!nearAtStart&&!nearAtEnd)continue;
        }
        if(crossed(e.at-24))barrierX=Math.min(barrierX,e.at-24);
      }
      if(barrierX<moved.progress)
        body={...body,x:clamp(barrierX-body.width/2,0,world.width-body.width),velocityX:0};
    }
    next.physicalBodyV8=body;
    next.at=body.x+body.width/2;
    if(next.status==="active"){
      const damage=boardingReturnHazardDamageV7(world,start,body,
        input.nativeElapsed,input.dt,next.damageRemainderV8??0);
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
