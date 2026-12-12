/** Camera-only Isles presentation. All positions, movement and impacts still belong to the native simulation. */
export interface IslesFirstPersonPointV1 { x: number; y: number; z: number }
export interface IslesFirstPersonViewV1 {
  /** 0 looks towards world +Z; a positive yaw turns towards world +X. */
  yaw: number;
  /** Positive pitch looks upwards, in radians. */
  pitch: number;
  /** Vertical field of view, in degrees. Narrow values support the existing optical zoom. */
  fovDegrees: number;
  eyeHeight?: number;
}
export interface IslesFirstPersonBasisV1 {
  forward: IslesFirstPersonPointV1;
  right: IslesFirstPersonPointV1;
  up: IslesFirstPersonPointV1;
}
const finite = (n: number | undefined, fallback: number) => typeof n === "number" && Number.isFinite(n) ? n : fallback;
const bound = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** These are view controls, never a save payload or a replacement for actor-facing state. */
export function normalizeIslesFirstPersonV1(view: IslesFirstPersonViewV1): Required<IslesFirstPersonViewV1> {
  const yaw = finite(view.yaw, 0);
  return {
    yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
    pitch: bound(finite(view.pitch, 0), -Math.PI * 85 / 180, Math.PI * 85 / 180),
    fovDegrees: bound(finite(view.fovDegrees, 75), 12, 110),
    eyeHeight: bound(finite(view.eyeHeight, 1.9), .4, 3.2),
  };
}

export function islesFirstPersonBasisV1(yaw: number, pitch = 0): IslesFirstPersonBasisV1 {
  const v = normalizeIslesFirstPersonV1({yaw, pitch, fovDegrees: 75});
  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), sp = Math.sin(v.pitch), cp = Math.cos(v.pitch);
  return {
    forward: {x: sy * cp, y: sp, z: cy * cp},
    // Three cameras look down local -Z: when looking towards world +Z,
    // the camera's right is world -X. Using +X would mirror aim and strafing.
    right: {x: -cy, y: 0, z: sy},
    up: {x: -sy * sp, y: cp, z: -cy * sp},
  };
}

/** Ground-plane intentions relative to the look direction; pitch cannot make walking fly. */
export function islesFirstPersonMoveV1(rightInput: number, forwardInput: number, yaw: number): {x: number; z: number} {
  const right = bound(finite(rightInput, 0), -1, 1), forward = bound(finite(forwardInput, 0), -1, 1);
  const length = Math.max(1, Math.hypot(right, forward));
  const basis = islesFirstPersonBasisV1(yaw);
  return {
    x: (basis.right.x * right + basis.forward.x * forward) / length,
    z: (basis.right.z * right + basis.forward.z * forward) / length,
  };
}

/** The exact perspective-camera ray, shared by targeting and presentation.
 * NDC is +X right, +Y up, with (-1,-1)..(1,1) covering the viewport.
 */
export function islesFirstPersonRayV1(feet: IslesFirstPersonPointV1, view: IslesFirstPersonViewV1,
  aspect = 1, ndcX = 0, ndcY = 0): {origin: IslesFirstPersonPointV1; direction: IslesFirstPersonPointV1} {
  const normalized = normalizeIslesFirstPersonV1(view), basis = islesFirstPersonBasisV1(normalized.yaw, normalized.pitch);
  const tan = Math.tan(normalized.fovDegrees * Math.PI / 360);
  const viewportAspect = finite(aspect, 1), ratio = viewportAspect > 0 ? Math.min(Number.MAX_SAFE_INTEGER, viewportAspect) : 1;
  const x = bound(finite(ndcX, 0), -1, 1) * tan * ratio;
  const y = bound(finite(ndcY, 0), -1, 1) * tan;
  const direction = {
    x: basis.forward.x + basis.right.x * x + basis.up.x * y,
    y: basis.forward.y + basis.right.y * x + basis.up.y * y,
    z: basis.forward.z + basis.right.z * x + basis.up.z * y,
  };
  const magnitude = Math.hypot(direction.x, direction.y, direction.z);
  return {
    origin: {x: finite(feet.x, 0), y: finite(feet.y, 0) + normalized.eyeHeight, z: finite(feet.z, 0)},
    direction: {x: direction.x / magnitude, y: direction.y / magnitude, z: direction.z / magnitude},
  };
}

export function islesFirstPersonAimV1(feet: IslesFirstPersonPointV1, view: IslesFirstPersonViewV1,
  range = 80): IslesFirstPersonPointV1 {
  const ray = islesFirstPersonRayV1(feet, view), length = bound(finite(range, 80), 0, 2000);
  return {x: ray.origin.x + ray.direction.x * length, y: ray.origin.y + ray.direction.y * length,
    z: ray.origin.z + ray.direction.z * length};
}
