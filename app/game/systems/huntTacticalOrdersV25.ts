/**
 * V25 — real field formations, not a second ally class, perk or saved
 * stat. Positions are goals for the existing collision/AI simulation:
 * never snap a companion to a marker or board a remote hunter.
 */
export const HUNT_TACTICAL_ORDERS_V25 = [
  "follow", "hold", "guard", "regroup", "extract",
] as const;
export type HuntTacticalOrderV25 = typeof HUNT_TACTICAL_ORDERS_V25[number];

export const HUNT_TACTICAL_LABELS_V25: Readonly<Record<HuntTacticalOrderV25,string>> = {
  follow: "Suivre",
  hold: "Tenir",
  guard: "Couvrir",
  regroup: "Regrouper",
  extract: "Extraction",
};

export const validHuntTacticalOrderV25 = (order: unknown): order is HuntTacticalOrderV25 =>
  typeof order === "string" && (HUNT_TACTICAL_ORDERS_V25 as readonly string[]).includes(order);

export type TacticalGoalV25 = {
  x: number;
  advance: boolean;
  /** A defensive posture cannot start a chase from old AI memory. */
  defensiveOnly: boolean;
  /** True only when the extraction sequence has actually begun. */
  extractionGoal: boolean;
};

/**
 * Uses physical world coordinates. A guard stays ahead of the leader to
 * intercept real danger; regroup retires behind them; extract moves toward
 * the real beacon only in the actual extraction phase.
 *
 * The existing follow offsets and final near-beacon formation are preserved
 * to avoid moving existing checkpoints or the normal field AI.
 */
export function huntTacticalGoalV25(input: {
  order: HuntTacticalOrderV25;
  memberIndex: number;
  leaderCenterX: number;
  leaderFacing: -1 | 1;
  extractionX: number;
  extracting: boolean;
}): TacticalGoalV25 {
  const {order,memberIndex,leaderCenterX,leaderFacing,extractionX,extracting}=input;
  const nearExtraction = extracting && Math.abs(leaderCenterX - extractionX) < 230;
  const standardX = nearExtraction
    ? extractionX + (memberIndex === 0 ? -55 : 55)
    : leaderCenterX - leaderFacing * (100 + memberIndex * 95);
  if(order==="hold") return {
    x:standardX, advance:false, defensiveOnly:false, extractionGoal:false,
  };
  if(order==="guard") return {
    x:leaderCenterX + leaderFacing * (75 + memberIndex * 55),
    advance:true, defensiveOnly:true, extractionGoal:false,
  };
  if(order==="regroup") return {
    x:leaderCenterX - leaderFacing * (55 + memberIndex * 50),
    advance:true, defensiveOnly:true, extractionGoal:false,
  };
  if(order==="extract" && extracting) return {
    x:extractionX + (memberIndex === 0 ? -50 : 50),
    advance:true, defensiveOnly:true, extractionGoal:true,
  };
  // A legacy or corrupted checkpoint cannot order an early instant evacuation:
  // outside extraction, the actor regroups physically near the leader.
  if(order==="extract") return {
    x:leaderCenterX - leaderFacing * (75 + memberIndex * 55),
    advance:true, defensiveOnly:true, extractionGoal:false,
  };
  return {
    x:standardX, advance:true, defensiveOnly:false, extractionGoal:false,
  };
}

/**
 * A guard may defend the immediate player bubble, but the regroup/extraction
 * poses only react to an active enemy strike already aimed at the squad.
 * No opportunistic kills, passive scans or invisible aggro.
 */
export function huntTacticalMayTargetV25(input:{
  order:HuntTacticalOrderV25;
  immediateThreat:boolean;
  distanceToLeader:number;
}): boolean {
  const {order,immediateThreat,distanceToLeader}=input;
  if(order==="regroup" || order==="extract") return immediateThreat;
  if(order==="guard") return immediateThreat || distanceToLeader <= 170;
  return true;
}

/** Preserve a holding actor's fixed position while the leader moves. */
export function huntTacticalShouldChaseV25(order:HuntTacticalOrderV25): boolean {
  return order==="follow";
}
