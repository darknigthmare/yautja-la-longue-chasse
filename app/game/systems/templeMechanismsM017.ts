import {
  SOLO_V70_DEPTHS_M017, SOLO_V70_RECONNECTION, soloV70DepthDoorOpeningM017,
  soloV70NefDeploymentM017, soloV70ReconnectionPreview, type SoloV70State,
} from "./firstHuntSoloV70";

export type TempleMechanismSoundM017 = "warning" | "moving" | "latched";

/** Only transitions between played steps may sound, including after a resume. */
export function templeMechanismSoundM017(before: SoloV70State, after: SoloV70State): TempleMechanismSoundM017 | null {
  if (before.room !== after.room || after.tick <= before.tick) return null;
  if (after.room === SOLO_V70_RECONNECTION.room) {
    const movingBefore = soloV70NefDeploymentM017(before) !== null;
    const movingAfter = soloV70NefDeploymentM017(after) !== null;
    if (movingBefore !== movingAfter) return movingAfter ? "moving" : "latched";
    if (soloV70ReconnectionPreview(after) && !soloV70ReconnectionPreview(before)) return "warning";
  }
  if (after.room === SOLO_V70_DEPTHS_M017.descent.room) {
    const movingBefore = !!soloV70DepthDoorOpeningM017(before);
    const movingAfter = !!soloV70DepthDoorOpeningM017(after);
    if (movingBefore !== movingAfter) return movingAfter ? "moving" : "latched";
  }
  if (after.room === 5) {
    if (before.liftTicks === 0 && after.liftTicks > 0) return "moving";
    if (before.liftTicks > 0 && before.liftTicks < 100 && after.liftTicks === 100) return "latched";
  }
  return null;
}
