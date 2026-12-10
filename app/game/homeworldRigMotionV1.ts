import type { HunterBodyMorphId } from "./types";
import type { HunterRigInput } from "./hunterRig";

const finite = (value: number | undefined, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
function identityPhase(id = "") {
  let hash = 2166136261;
  for (const character of id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}

/** A restrained idle breath for preserved single-pose portraits. This does not
 * declare additional source drawings or replace the native walking clips. */
export function homeworldIdleBreathV1(seconds = 0, actorId = "", reducedMotion = false): number {
  return reducedMotion ? 1 : 1 + Math.sin((Math.max(0, finite(seconds)) / 4.8 + (actorId ? identityPhase(actorId) : 0)) * Math.PI * 2) * .003;
}

/** Uses the owning scene's simulation clock and collision-resolved distance.
 * No wall-clock timer, no movement when only the player's facing changes. */
export function homeworldRigMotionV1(input: {
  seconds?: number; speed?: number; distanceWorld?: number; actorId?: string;
  morphId?: HunterBodyMorphId; reducedMotion?: boolean;
}): HunterRigInput {
  const seconds = Math.max(0, finite(input.seconds)), speed = Math.abs(finite(input.speed));
  const offset = input.actorId ? identityPhase(input.actorId) : 0;
  const stride = input.morphId === "young" ? 60 : input.morphId === "super" ? 104 : 84;
  if (input.reducedMotion) return { pose: "idle", phase: 0, speed: 0, facing: 1 };
  if (speed > 5) {
    const distance = input.distanceWorld === undefined ? seconds * speed : Math.max(0, finite(input.distanceWorld));
    return { pose: speed > 145 ? "run" : "walk", phase: distance / stride, speed, facing: 1 };
  }
  const phase = seconds / 4.8 + offset;
  // Independent, restrained attention shifts; legs remain at their ground sockets.
  const attention = Math.sin((seconds / 11 + offset) * Math.PI * 2);
  return { pose: "idle", phase, speed: 0, facing: 1,
    jointRotations: { head: attention * .024, armFrontLower: attention * .012, armBackLower: -attention * .01 } };
}
