import { BOARDING_RETURN_CLIMB_SPEED_V7, stepBoardingReturnMotionV7,
  type BoardingReturnBodyV7, type BoardingReturnWorldV7,
} from "./shipBoardingReturnPhysicsV7";
import { appendPlatformMotionTraceV13, clampPlatformMotionTraceV13,
  type PlatformMotionTraceSegmentV13 } from "./platformMotionTraceV13";
import { planBoardingDeckNavigationV16 } from "./shipBoardingDeckNavigationV16";

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

export interface BoardingFollowerProfileV12 {
  speed:number;
  followDistance:number;
  hatchInset:number;
}

/**
 * Shared local navigation for a physically witnessed companion or freed prisoner.
 * No generated stairs, phantom lift, floor snapping, instant crew pickup or
 * special movement state exists. Navigation is derived from the exact world
 * handed off by HuntCanvas, so a V4 checkpoint needs no additional fields.
 *
 * V16 selects successive real deck transitions before this local movement.
 * If no supported route exists, the historical local movement still applies.
 */
export function stepBoardingFollowerNavigationV12(
  body:BoardingReturnBodyV7,
  hunter:BoardingReturnBodyV7,
  world:BoardingReturnWorldV7,
  dtRaw:number,
  profile:BoardingFollowerProfileV12,
  atHatch:boolean,
  trace?:PlatformMotionTraceSegmentV13[],
):BoardingReturnBodyV7 {
  const dt=clamp(Number.isFinite(dtRaw)?dtRaw:0,0,.15);
  if(!dt)return body;
  const speed=clamp(Number.isFinite(profile.speed)?profile.speed:0,0,185);
  const center=body.x+body.width/2;
  const hunterCenter=hunter.x+hunter.width/2;
  const feet=body.y+body.height,hunterFeet=hunter.y+hunter.height;
  const originalFollowTarget=atHatch?world.width-profile.hatchInset:
    clamp(hunterCenter-profile.followDistance,body.width/2,world.width-body.width/2);
  const route=planBoardingDeckNavigationV16(body,{
    centerX:originalFollowTarget,feetY:atHatch?world.floorY:hunterFeet,
    supportX:atHatch?originalFollowTarget:hunterCenter,
  },world);
  const targetFeet=route?.feetY??hunterFeet;
  const vertical=targetFeet-feet;
  // A ballistic jump is not a change of deck. Begin a new transition from
  // support, or finish an existing climb all the way to its target plane.
  const requiresLadder=body.grounded&&Math.abs(vertical)>48 ||
    body.climbing&&Math.abs(vertical)>.00001;
  const ladders=requiresLadder ? world.climbables.filter(zone=>
    zone.y<=Math.min(feet,hunterFeet)+32 &&
    zone.y+zone.height>=Math.max(feet,hunterFeet)-32) : [];
  const ladder=route?.kind==="ladder"?route.ladder:route?undefined:[...ladders].sort((a,b)=>{
    const score=(zone:typeof a)=>{
      const x=zone.x+zone.width/2;
      return Math.abs(x-center)+.3*Math.abs(x-hunterCenter);
    };
    return score(a)-score(b);
  })[0];
  const followTarget=route?.kind==="ladder"?route.exitX:
    route?.centerX??originalFollowTarget;
  const target=ladder?ladder.x+ladder.width/2:followTarget;
  const desiredCenter=clamp(center+clamp(target-center,-speed*dt,speed*dt),
    body.width/2,world.width-body.width/2);
  const aligned=!!ladder&&Math.abs(center-(ladder.x+ladder.width/2))<=
    Math.max(28,body.width/2+2,ladder.width/2+8);
  const climbUp=aligned&&vertical < -.00001;
  const climbDown=aligned&&vertical > .00001;
  // The shared solver uses its first nearby climbable. Keep every real solid
  // obstacle, but scope its ladder input to the observed route we selected;
  // an adjacent short ladder must not pull the prisoner off this route.
  const motionWorld=ladder?{...world,climbables:[ladder]}:world;

  if(climbUp||climbDown){
    const climbSpeed=climbUp?BOARDING_RETURN_CLIMB_SPEED_V7.up:
      BOARDING_RETURN_CLIMB_SPEED_V7.down;
    // End the climbing part at the target deck plane using elapsed motion,
    // then restore one-way collisions for the remaining frame. In particular,
    // descending past that plane before detaching would skip the whole deck.
    const climbDt=Math.min(dt,Math.abs(vertical)/climbSpeed);
    const first=stepBoardingReturnMotionV7(body,motionWorld,{
      desiredProgress:desiredCenter,dt:climbDt,jump:false,climbUp,climbDown,
    });
    const climbed=first.body;
    if(trace)appendPlatformMotionTraceV13(trace,first.trace,0,climbDt/dt);
    const remaining=dt-climbDt;
    if(remaining<=.00000001){
      if(trace&&remaining>0)trace.push({
        from:{x:climbed.x,y:climbed.y},to:{x:climbed.x,y:climbed.y},
        startTime:climbDt/dt,endTime:1,
      });
      return climbed;
    }
    const reachedDeck=Math.abs(climbed.y+climbed.height-targetFeet)<=.00001;
    const nextCenter=climbed.x+climbed.width/2;
    // Detach without a jump impulse: the body may already be grounded on a
    // solid deck. Its position and velocity still belong to the same solver.
    const departing=reachedDeck?{...climbed,climbing:false}:climbed;
    const last=stepBoardingReturnMotionV7(departing,motionWorld,{
      desiredProgress:nextCenter+clamp(
        (reachedDeck?followTarget:target)-nextCenter,-speed*remaining,speed*remaining),
      dt:remaining,jump:false,
      climbUp:!reachedDeck&&climbUp,climbDown:!reachedDeck&&climbDown,
    });
    if(trace)appendPlatformMotionTraceV13(trace,last.trace,climbDt/dt,remaining/dt);
    return last.body;
  }

  // If a *low, actual* wall blocks the corridor, attempt a real ballistic
  // jump using the shared solver. It can fail on tall solid geometry; failing
  // never teleports the prisoner past the obstacle.
  let jump=false;
  if(!ladder&&body.grounded&&Math.abs(target-center)>3){
    const preview=stepBoardingReturnMotionV7(body,motionWorld,{
      desiredProgress:desiredCenter,dt,jump:false,climbUp:false,climbDown:false,
    });
    jump=preview.hitWall&&Math.abs(preview.progress-center)<4;
  }
  // Release the grip, preserving momentum and support. Using the jump button
  // to release a grounded climber would launch a new, unintended jump.
  const departing=body.climbing?{...body,climbing:false}:body;
  const moved=stepBoardingReturnMotionV7(departing,motionWorld,{
    desiredProgress:desiredCenter,dt,jump,climbUp,climbDown,
  });
  if(trace)appendPlatformMotionTraceV13(trace,moved.trace);
  return moved.body;
}

/** Physical blocker on either approach direction; upper-deck guards do not
 * block a lower-deck prisoner and a repelled/evaded guard stays alive. */
export function blockBoardingFollowerByHostilesV12(
  before:BoardingReturnBodyV7,
  after:BoardingReturnBodyV7,
  world:BoardingReturnWorldV7,
  contacts:readonly {id:string;at:number;status:string;yV9?:number;heightV9?:number}[],
  trace?:PlatformMotionTraceSegmentV13[],
):BoardingReturnBodyV7 {
  const from=before.x+before.width/2,to=after.x+after.width/2;
  if(Math.abs(to-from)<.00001)return after;
  const dir=Math.sign(to-from);
  let stop=to;
  for(const guard of contacts){
    if(guard.status!=="active")continue;
    if(guard.yV9!==undefined&&guard.heightV9!==undefined){
      const inRange=(b:BoardingReturnBodyV7)=>
        Math.abs(b.y+b.height/2-guard.yV9!)<=
          (b.height+guard.heightV9!)/2+18;
      if(!inRange(before)&&!inRange(after))continue;
    }
    const limit=guard.at-dir*24;
    if(dir>0&&from<=limit&&stop>limit)stop=Math.min(stop,limit);
    if(dir<0&&from>=limit&&stop<limit)stop=Math.max(stop,limit);
  }
  if(Math.abs(stop-to)<.00001)return after;
  const x=clamp(stop-after.width/2,0,world.width-after.width);
  if(trace)trace.splice(0,trace.length,...clampPlatformMotionTraceV13(
    trace,dir>0?{maxX:x}:{minX:x}));
  return {...after,x,velocityX:0};
}
