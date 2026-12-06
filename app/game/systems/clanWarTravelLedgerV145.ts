import type {WarOuterMissionV115} from "./clanWarOperationsV115";
import type {WarRulesV6} from "./clanWarBibleV6";
import {warOuterWeightedProgressV141} from "./clanWarOuterWeightedProgressV141";
import {warOuterPausesV115,warOuterPausedMillisecondsV115} from "./clanWarOuterTimelineV115";

/** Source-only travel ledger: one honest pending maneuver, never a fabricated
 * waypoint or remotely observed rival. This fixes V144's missing five-second
 * pause in both UI and V140/V141 physical-progress estimates. */
export function warOuterTravelLedgerV145(
 order:WarOuterMissionV115,now:number,rules:WarRulesV6,
){
 const route=warOuterWeightedProgressV141(order,now,rules);
 const pauses=warOuterPausesV115(order);
 const activePauses=route.phase==="outbound"?
  pauses.filter(p=>now>=p.startsAt&&now<p.endsAt):[];
 const clock=order.recall?Math.min(now,order.recall.orderedAt):now;
 const waited=warOuterPausedMillisecondsV115(order,clock);
 return {
  operationId:order.id,phase:route.phase,
  currentPassageId:route.currentPassageId,
  currentPassageName:route.currentPassageName,
  currentPassageProgress:route.currentPassageProgress,
  elapsedMs:route.elapsedMs,remainingMs:route.remainingMs,
  routeIds:[...order.routeIds],
  pauseReasons:activePauses.map(p=>p.reason),
  pausedMs:waited,workable:route.phase==="outbound"&&activePauses.length===0,
  hiddenEnemiesRevealed:false,
 };
}
