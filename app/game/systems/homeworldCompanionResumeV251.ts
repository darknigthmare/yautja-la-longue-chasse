import type { OpenWorldStateV225 } from './homeworldOpenWorldV225';
import { createCompanionMotionV246, createCompanionTrailV246 } from './homeworldCompanionMotionV246';

/** A resumed departure keeps its immutable baseline and complete old command
 * stream. The live owner records this one-way transition as the next input;
 * reconstruction and settlement apply it at that same step, never at loading. */
export const COMPANION_RESUME_FLAG_V251 = 4096;

export function needsCompanionResumeV251(state: OpenWorldStateV225): boolean {
  return state.worldVersion === 231 && state.companionMotionVersion === undefined &&
    state.companions.length > 0 && !state.instancesV241?.activeZoneId &&
    (state.mode === 'foot' ? state.health > 0 : state.condition > 0);
}

/** Initial anchors are the actual remembered ground positions. A migration
 * neither rearranges the group nor grants a new companion, order or resource. */
export function resumeCompanionMotionV251(state: OpenWorldStateV225): OpenWorldStateV225 {
  if (!needsCompanionResumeV251(state)) return state;
  return { ...state, companionMotionVersion: 246,
    companionTrailV246: createCompanionTrailV246(state),
    companions: state.companions.map(actor => ({ ...actor,
      // Legacy presentation held this orientation. Do not copy the player's
      // gaze on the transition; accepted ground movement will turn the actor.
      motionV246: createCompanionMotionV246(actor) })) };
}
