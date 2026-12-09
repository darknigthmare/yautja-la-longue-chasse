import {
  warRtsMissionTargetsV242, type WarRtsStateV242, type WarRtsTravelerV242,
} from "./clanWarRtsPassageMissionsV242";
import type { RtsWorkJobV241, RtsWorkSemanticV241 } from "./clanWarRtsWorkPresentationV241";
import type { CombatFrameV235, CombatTerrainV235 } from "./clanWarCombatArtV235";

/** Presentation consumes completed work counters. It neither advances a task
 * nor turns an approach, a watch order or a guard assignment into tool use. */
export function passageWorkJobsV242(state: Pick<WarRtsStateV242, "units" | "missionV242">, targets: ReturnType<typeof warRtsMissionTargetsV242>): RtsWorkJobV241[] {
  const mission = state.missionV242;
  if (!mission) return [];
  return mission.orders.flatMap(order => {
    const role = order.operation === "identify" ? "W3-U01" : order.operation === "disarm" || order.operation === "arm" ? "W3-U16" : null;
    if (!role) return [];
    const target = targets.find(candidate => candidate.id === order.targetId);
    if (!target) return [];
    const semantic: RtsWorkSemanticV241 = role === "W3-U01" ? "track-read" : "trap-work";
    return [{
      id: `${order.actionId}:${order.operation}`, progress: order.progress,
      working: order.phase === "working", target: { x: target.x, y: target.y },
      workers: order.unitIds.flatMap(id => {
        const unit = state.units.find(candidate => candidate.id === id);
        return unit?.unitId === role && unit.side === "ally" && unit.status === "active" && unit.hp > 0 && !unit.path.length ? [{ id, semantic }] : [];
      }),
    }];
  });
}

/** Human travelers remain outside the combat resolver and the selection roster.
 * Waiting holds the first walk frame; it is not a separately drawn idle cycle.
 * Walking follows distance-driven simulation time. */
export function rtsTravelerPoseV242(person: Pick<WarRtsTravelerV242, "phase" | "facing" | "moving" | "motionSeconds">, reducedMotion: boolean) {
  return {
    visibleBody: person.phase !== "arrived",
    facing: Math.cos(person.facing) - Math.sin(person.facing) < 0 ? "left" as const : "right" as const,
    seconds: reducedMotion || !person.moving || person.phase !== "walking" ? 0 : Math.max(0, person.motionSeconds),
    // This is a scene-scale choice, not a universal biological height claim.
    bodyHeight: 54,
  };
}

/** Match the visible center of the separate finite object to the palms in the
 * actual selected frame, including a temporarily held first-frame fallback. */
export function rtsCarriedPropPlacementV242(frame: CombatFrameV235, referenceBodyHeight: number, prop: CombatTerrainV235, bodyHeight = 68, propHeight = 10) {
  if (!frame.cargoAnchor) return null;
  const bodyScale = bodyHeight / Math.max(1, referenceBodyHeight);
  const bounds = prop.visibleBounds ?? [0, 0, prop.width, prop.height];
  const propScale = propHeight / Math.max(1, prop.referenceHeight ?? bounds[3] - bounds[1]);
  return {
    x: (frame.cargoAnchor[0] - frame.pivot[0]) * bodyScale - (bounds[0] + bounds[2]) / 2 * propScale,
    y: (frame.cargoAnchor[1] - frame.pivot[1]) * bodyScale - (bounds[1] + bounds[3]) / 2 * propScale,
    width: prop.width * propScale,
    height: prop.height * propScale,
  };
}
