import { WAR_RTS_ICE_BALANCE_V243, type WarRtsStateV243, type WarRtsIceSurvivorV243 } from "./clanWarRtsIceMissionsV243";
import type { RtsWorkJobV241, RtsWorkSemanticV241 } from "./clanWarRtsWorkPresentationV241";
import type { CombatFrameV235, CombatTerrainV235 } from "./clanWarCombatArtV235";

/** Work follows a completed physical counter. Travel to an appui, a guard
 * order and an attached but stationary sled do not produce a tool cycle. */
export function iceWorkJobsV243(state: Pick<WarRtsStateV243, "units" | "missionV243">): RtsWorkJobV241[] {
  const mission = state.missionV243;
  if (!mission) return [];
  const jobs: RtsWorkJobV241[] = mission.orders.flatMap(order => {
    const role = order.operation === "probe" ? "W3-U24" : order.operation === "brace" ? "W3-U19" : null;
    if (!role) return [];
    const plate = mission.plates.find(item => item.id === order.targetId);
    const target = order.operation === "brace" ? mission.support : plate ? { x: plate.x + plate.width / 2, y: plate.y + plate.height / 2 } : null;
    if (!target) return [];
    const semantic: RtsWorkSemanticV241 = role === "W3-U24" ? "ice-probe" : "ice-brace";
    return [{ id: `${order.actionId}:${order.operation}`, progress: order.progress, working: order.phase === "working", target,
      workers: order.unitIds.flatMap(id => {
        const unit = state.units.find(candidate => candidate.id === id);
        return unit?.unitId === role && unit.side === "ally" && unit.status === "active" && unit.hp > 0 && !unit.path.length ? [{ id, semantic }] : [];
      }),
    }];
  });
  const sled = mission.sled;
  jobs.push({ id: `${sled.id}:traction`, progress: sled.distanceTravelled / WAR_RTS_ICE_BALANCE_V243.haulSpeed,
    working: sled.phase === "hauling" && sled.moving, target: { x: sled.x, y: sled.y },
    workers: sled.operatorIds.flatMap(id => {
      const unit = state.units.find(candidate => candidate.id === id);
      return unit?.unitId === "W3-U19" && unit.side === "ally" && unit.status === "active" && unit.hp > 0 ? [{ id, semantic: "cargo-haul" as const }] : [];
    }),
  });
  return jobs;
}

type Point = { x: number; y: number };
const finitePair = (pair: [number, number] | undefined) => !!pair && pair.every(Number.isFinite);
export const RTS_ICE_SLED_HEIGHT_V243 = 32;

/** Exact cropped-frame anchors, in unzoomed screen space. Both ends refer to
 * the images actually displayed, including a first-frame loading fallback. */
export function rtsIceTowLineV243(frame: CombatFrameV235 & { ropeAnchor?: [number, number] }, bodyReference: number,
  sled: CombatTerrainV235 & { hitchAnchor?: [number, number] }, relativeGround: Point) {
  if (!finitePair(frame.ropeAnchor) || !finitePair(sled.hitchAnchor) || !Number.isFinite(bodyReference) || bodyReference <= 0 || !Number.isFinite(relativeGround.x) || !Number.isFinite(relativeGround.y)) return null;
  const bodyScale = 68 / bodyReference, sledScale = RTS_ICE_SLED_HEIGHT_V243 / Math.max(1, sled.referenceHeight ?? sled.height);
  return { from: { x: (frame.ropeAnchor![0] - frame.pivot[0]) * bodyScale, y: (frame.ropeAnchor![1] - frame.pivot[1]) * bodyScale },
    to: { x: relativeGround.x + (sled.hitchAnchor![0] - sled.pivot[0]) * sledScale, y: relativeGround.y + (sled.hitchAnchor![1] - sled.pivot[1]) * sledScale } };
}

/** The passenger is a separate identified body, supported by one carrier.
 * referenceBodyHeight records upright anatomy scale, not a curled pose's box. */
export function rtsIcePatientPlacementV243(carrier: CombatFrameV235 & { passengerAnchor?: [number, number] }, carrierReference: number,
  patient: { frame: CombatFrameV235; referenceBodyHeight: number; supportAnchor?: [number, number] }) {
  if (!finitePair(carrier.passengerAnchor) || !finitePair(patient.supportAnchor) || !Number.isFinite(carrierReference) || !Number.isFinite(patient.referenceBodyHeight) || carrierReference <= 0 || patient.referenceBodyHeight <= 0) return null;
  const carrierScale = 68 / carrierReference, patientScale = 68 / patient.referenceBodyHeight;
  return { x: (carrier.passengerAnchor![0] - carrier.pivot[0]) * carrierScale - patient.supportAnchor![0] * patientScale,
    y: (carrier.passengerAnchor![1] - carrier.pivot[1]) * carrierScale - patient.supportAnchor![1] * patientScale,
    width: patient.frame.rect[2] * patientScale, height: patient.frame.rect[3] * patientScale };
}

export function rtsIcePatientPoseV243(patient: Pick<WarRtsIceSurvivorV243, "phase" | "facing" | "moving" | "motionSeconds">, reducedMotion: boolean) {
  return { visibleGroundBody: patient.phase === "stranded" || patient.phase === "waiting",
    facing: Math.cos(patient.facing) - Math.sin(patient.facing) < 0 ? "left" as const : "right" as const,
    seconds: !reducedMotion && patient.phase === "carried" && patient.moving ? Math.max(0, patient.motionSeconds) : 0 };
}
