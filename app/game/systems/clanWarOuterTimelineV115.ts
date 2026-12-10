import type {WarOuterMissionV115} from "./clanWarOperationsV115";

/** The exercise's existing clocks, reconstructed without adding save fields.
 * A command remembers the deadline immediately before it. That causal chain
 * works for either halt/incident order and keeps original archives readable. */
interface OuterDeadlineEvent {
  kind:"reroute"|"recon"|"incident"|"pace";
  at:number; originalDueAt:number; changeMs:number;
}
export interface WarOuterPauseV115 {
  kind:"reroute"|"recon"|"detour";
  orderedAt:number; startsAt:number; endsAt:number; reason:string;
}
function deadlineEvents(order:WarOuterMissionV115):OuterDeadlineEvent[] {
  return [
    ...(order.routeDiversion?[{kind:"reroute" as const,at:order.routeDiversion.changedAt,
      originalDueAt:order.routeDiversion.originalDueAt,changeMs:5000}]:[]),
    ...(order.reconHalt?[{kind:"recon" as const,at:order.reconHalt.orderedAt,
      originalDueAt:order.reconHalt.originalDueAt,changeMs:order.reconHalt.extraMs}]:[]),
    ...(order.routeIncident?[{kind:"incident" as const,at:order.routeIncident.orderedAt,
      originalDueAt:order.routeIncident.originalDueAt,
      changeMs:order.routeIncident.kind==="detour"?10000:0}]:[]),
    ...(order.forcedPace?[{kind:"pace" as const,at:order.forcedPace.orderedAt,
      originalDueAt:order.forcedPace.originalDueAt,changeMs:-order.forcedPace.savedMs}]:[]),
  ].sort((a,b)=>a.at-b.at||a.originalDueAt-b.originalDueAt||a.changeMs-b.changeMs);
}
export function warOuterOriginalDeadlineV115(order:WarOuterMissionV115):number {
  // Acceleration is exclusive with every other deadline-changing command.
  // Its pre-acceleration clock is later than the accelerated clock by design.
  if(order.forcedPace)return order.forcedPace.originalDueAt;
  const events=deadlineEvents(order);
  return events.length?Math.min(...events.map(event=>event.originalDueAt)):
    order.recall?.originalDueAt??order.dueAt;
}
/** Called after the existing shape/source checks, never instead of them. */
export function warOuterTimelineIsCoherentV115(order:WarOuterMissionV115):boolean {
  try {
    const events=deadlineEvents(order),original=warOuterOriginalDeadlineV115(order);
    if(order.forcedPace&&events.some(event=>event.kind!=="pace"))return false;
    let deadline=original;
    if(!Number.isSafeInteger(original)||original<=order.startedAt)return false;
    for(const event of events){
      if(!Number.isSafeInteger(event.at)||!Number.isSafeInteger(event.originalDueAt)||
        !Number.isSafeInteger(event.changeMs)||event.originalDueAt!==deadline||
        event.at<order.startedAt||event.at>=deadline||
        (order.recall&&event.at>order.recall.orderedAt))return false;
      deadline+=event.changeMs;
      if(!Number.isSafeInteger(deadline)||deadline<=event.at||
        deadline-order.startedAt>86400000)return false;
    }
    return deadline===(order.recall?.originalDueAt??order.dueAt);
  }catch{return false;}
}
/** Old archives could contain overlapping commands. Their paid maneuver
 * durations are performed in order, never double-subtracted in one instant.
 * New commands reject this overlap, but old bytes need no migration. */
export function warOuterPausesV115(order:WarOuterMissionV115):WarOuterPauseV115[] {
  let availableAt=order.startedAt;
  return deadlineEvents(order).filter(event=>event.changeMs>0).map<WarOuterPauseV115>(event=>{
    const startsAt=Math.max(event.at,availableAt),endsAt=startsAt+event.changeMs;
    availableAt=endsAt;
    return {
      kind:event.kind==="reroute"?"reroute":event.kind==="recon"?"recon":"detour",
      orderedAt:event.at,startsAt,endsAt,
      reason:event.kind==="reroute"?"Réorientation de l'itinéraire":
        event.kind==="recon"?"Halte de reconnaissance":"Détour du passage",
    };
  });
}
export function warOuterPausedMillisecondsV115(order:WarOuterMissionV115,now:number):number {
  return warOuterPausesV115(order).reduce((sum,pause)=>sum+
    Math.max(0,Math.min(pause.endsAt-pause.startsAt,now-pause.startsAt)),0);
}
/** One duration formula shared by the dispatch reducer and its public briefing. */
export function warOuterDispatchDurationV115(
  passageCount:number,routeCost:number,primaryCost:number,escorted:boolean,
):number {
  return Math.max(20000,30000+passageCount*10000+
    Math.max(0,routeCost-primaryCost)*2000-(escorted?10000:0));
}
