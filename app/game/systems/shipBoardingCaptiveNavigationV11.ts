import type { BoardingReturnBodyV7, BoardingReturnWorldV7 } from "./shipBoardingReturnPhysicsV7";
import { stepBoardingFollowerNavigationV12 } from "./shipBoardingFollowerNavigationV12";
import type { PlatformMotionTraceSegmentV13 } from "./platformMotionTraceV13";

export { blockBoardingFollowerByHostilesV12 as blockBoardingCaptiveByHostilesV11 }
  from "./shipBoardingFollowerNavigationV12";

/** The same local physical route as the crew, with the original civilian
 * speed cap, trailing distance and hatch target. No extra save state exists.
 */
export function stepBoardingCaptiveNavigationV11(
  body:BoardingReturnBodyV7,
  hunter:BoardingReturnBodyV7,
  world:BoardingReturnWorldV7,
  dt:number,
  speed:number,
  atHatch:boolean,
  trace?:PlatformMotionTraceSegmentV13[],
):BoardingReturnBodyV7 {
  return stepBoardingFollowerNavigationV12(body,hunter,world,dt,{
    speed:Math.min(140,Number.isFinite(speed)?speed:0),
    followDistance:62,hatchInset:52,
  },atHatch,trace);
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
