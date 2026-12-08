import { stepBoardingReturnMotionV7,
  type BoardingReturnBodyV7, type BoardingReturnWorldV7,
} from "./shipBoardingReturnPhysicsV7";

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

/**
 * Return-phase navigation for a physically witnessed, freed prisoner.
 * No generated stairs, phantom lift, floor snapping, instant crew pickup or
 * special movement state exists. Navigation is derived from the exact world
 * handed off by HuntCanvas, so a V4 checkpoint needs no additional fields.
 *
 * This is cautious local navigation, NOT a global multi-deck pathfinder:
 * inaccessible decks remain inaccessible until the hunter finds a route.
 */
export function stepBoardingCaptiveNavigationV11(
  body:BoardingReturnBodyV7,
  hunter:BoardingReturnBodyV7,
  world:BoardingReturnWorldV7,
  dtRaw:number,
  speedRaw:number,
  atHatch:boolean,
):BoardingReturnBodyV7 {
  const dt=clamp(Number.isFinite(dtRaw)?dtRaw:0,0,.15);
  if(!dt)return body;
  const speed=clamp(Number.isFinite(speedRaw)?speedRaw:0,0,140);
  const center=body.x+body.width/2;
  const hunterCenter=hunter.x+hunter.width/2;
  const feet=body.y+body.height,hunterFeet=hunter.y+hunter.height;
  const vertical=hunterFeet-feet;
  const requiresLadder=Math.abs(vertical)>48;
  const ladders=requiresLadder ? world.climbables.filter(zone=>
    zone.y<=Math.min(feet,hunterFeet)+32 &&
    zone.y+zone.height>=Math.max(feet,hunterFeet)-32) : [];
  const ladder=[...ladders].sort((a,b)=>{
    const score=(zone:typeof a)=>{
      const x=zone.x+zone.width/2;
      return Math.abs(x-center)+.3*Math.abs(x-hunterCenter);
    };
    return score(a)-score(b);
  })[0];
  const target=ladder?ladder.x+ladder.width/2:
    atHatch?world.width-52:clamp(hunterCenter-62,body.width/2,world.width-body.width/2);
  const desiredCenter=clamp(center+clamp(target-center,-speed*dt,speed*dt),
    body.width/2,world.width-body.width/2);
  const aligned=!!ladder&&Math.abs(center-(ladder.x+ladder.width/2))<=
    Math.max(28,ladder.width/2+8);
  const climbUp=aligned&&vertical < -48;
  const climbDown=aligned&&vertical > 48;

  // If a *low, actual* wall blocks the corridor, attempt a real ballistic
  // jump using the shared solver. It can fail on tall solid geometry; failing
  // never teleports the prisoner past the obstacle.
  let jump=false;
  if(!ladder&&body.grounded&&Math.abs(target-center)>3){
    const preview=stepBoardingReturnMotionV7(body,world,{
      desiredProgress:desiredCenter,dt,jump:false,climbUp:false,climbDown:false,
    });
    jump=preview.hitWall&&Math.abs(preview.progress-center)<4;
  }
  // Release an actual ladder without snapping the body to a platform.
  if(body.climbing&&!climbUp&&!climbDown)jump=true;
  return stepBoardingReturnMotionV7(body,world,{
    desiredProgress:desiredCenter,dt,jump,climbUp,climbDown,
  }).body;
}

/** Physical blocker on either approach direction; upper-deck guards do not
 * block a lower-deck prisoner and a repelled/evaded guard stays alive. */
export function blockBoardingCaptiveByHostilesV11(
  before:BoardingReturnBodyV7,
  after:BoardingReturnBodyV7,
  world:BoardingReturnWorldV7,
  contacts:readonly {id:string;at:number;status:string;yV9?:number;heightV9?:number}[],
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
  return {...after,x:clamp(stop-after.width/2,0,world.width-after.width),
    velocityX:0};
}


/** Display-only observation, never a promise that the route is navigable.
 * The body may still be separated by a solid wall, door or hostile. */
export function boardingCaptiveRouteHintV11(
  body:BoardingReturnBodyV7,
  hunter:BoardingReturnBodyV7,
  world:BoardingReturnWorldV7,
):"same-deck"|"direct-ladder"|"no-direct-ladder" {
  const feet=body.y+body.height,hunterFeet=hunter.y+hunter.height;
  if(Math.abs(feet-hunterFeet)<=48)return "same-deck";
  return world.climbables.some(zone=>
    zone.y<=Math.min(feet,hunterFeet)+32 &&
    zone.y+zone.height>=Math.max(feet,hunterFeet)-32)
    ? "direct-ladder" : "no-direct-ladder";
}
