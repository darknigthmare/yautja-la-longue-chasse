import manifest from "./data/canopyDeploymentV257.json";

export interface CanopyDeploymentPoseV257 {
  readonly id: string;
  readonly label: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sha256: string;
}

export const CANOPY_DEPLOYMENT_POSES_V257: readonly CanopyDeploymentPoseV257[] = Object.freeze(
  manifest.poses.map(pose => Object.freeze({ ...pose })),
);
export const CANOPY_DEPLOYMENT_STEP_MS_V257 = manifest.frameDurationMs;

/** Exactly five immutable sources. Retry URLs survive closing and reopening the study. */
const latestAttempt = new Map(CANOPY_DEPLOYMENT_POSES_V257.map(pose => [pose.src, 0]));

export function canopySourceAttemptV257(src: string): number | undefined {
  return latestAttempt.get(src);
}

export function canopySourceUrlV257(src: string, attempt: number): string | null {
  if (!latestAttempt.has(src) || !Number.isSafeInteger(attempt) || attempt < 0) return null;
  return attempt ? `${src}?canopyRetryV257=${attempt}` : src;
}

export function retryCanopySourceV257(src: string): number | undefined {
  const previous = latestAttempt.get(src);
  if (previous === undefined || previous >= Number.MAX_SAFE_INTEGER) return undefined;
  const next = previous + 1;
  latestAttempt.set(src, next);
  return next;
}

export function canopyNativeDimensionsMatchV257(
  pose: CanopyDeploymentPoseV257,
  width: number,
  height: number,
): boolean {
  return width === pose.width && height === pose.height && width === 1536 && height === 1024;
}
