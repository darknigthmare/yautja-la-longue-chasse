export interface FpsTargetingPointV1 { readonly x: number; readonly y: number }
export type FpsTargetingTriangleV1 = readonly [FpsTargetingPointV1, FpsTargetingPointV1, FpsTargetingPointV1];
export type FpsTargetingPhaseV1 = "off" | "searching" | "acquiring" | "locked";

export interface FpsTargetingInputV1 {
  /** Canvas backing-store dimensions and projected points, all in physical pixels. */
  readonly width: number;
  readonly height: number;
  /** Host simulation clock. Pass the same value during pause; never use a wall clock. */
  readonly seconds: number;
  readonly reticle: FpsTargetingPointV1;
  /** Authoritative projected firing point. The host keeps manual aim until its native lock commits.
   * When supplied but offscreen, do not substitute a different target or reticle. */
  readonly firePoint?: FpsTargetingPointV1;
  readonly worn: boolean;
  readonly jammed?: boolean;
  readonly laserActive: boolean;
  /** One native lock, already checked for LOS/range by the simulation. */
  readonly plasmaLock?: { readonly point: FpsTargetingPointV1; readonly progress: number } | null;
}

export interface FpsTargetingPoseV1 {
  readonly phase: FpsTargetingPhaseV1;
  /** The one authoritative centre shared by HUD and cannon; animation never moves it. */
  readonly aimPixels: FpsTargetingPointV1 | null;
  readonly aimNormalized: FpsTargetingPointV1 | null;
  readonly points: readonly [] | FpsTargetingTriangleV1;
  /** Complete closed triangle only for a native progress of exactly 1. */
  readonly triangle: FpsTargetingTriangleV1 | null;
  /** null means no lock measurement. This value never increases with seconds. */
  readonly progress: number | null;
}

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const off = (): FpsTargetingPoseV1 => ({ phase: "off", aimPixels: null, aimNormalized: null, points: [], triangle: null, progress: null });

/** Original targeting choreography, not a reconstruction certified from film pixels.
 * Three moving designation points surround ONE native aim point; they are not actors.
 * Stateless: target loss, mask removal and jamming cannot retain a phantom target.
 * The native acquisition duration (0.38s in huntPlasmaTargeting) remains untouched.
 */
export function resolveFpsTargetingPresentationV1(input: Readonly<FpsTargetingInputV1>): FpsTargetingPoseV1 {
  const { width, height } = input;
  if (!input.worn || input.jammed || !input.laserActive || !finite(width) || !finite(height) || width <= 0 || height <= 0) return off();
  const visible = (p: FpsTargetingPointV1) => finite(p.x) && finite(p.y) && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
  const native = input.plasmaLock;
  const lock = native && finite(native.progress) && native.progress >= 0 && native.progress <= 1 && visible(native.point) ? native : null;
  const point = input.firePoint !== undefined ? input.firePoint : lock?.point ?? input.reticle;
  if (!visible(point)) return off();
  const phase: FpsTargetingPhaseV1 = lock ? lock.progress === 1 ? "locked" : "acquiring" : "searching";
  const aimPixels = { x: point.x, y: point.y };
  const aimNormalized = { x: point.x / width, y: point.y / height };
  const scale = Math.min(width / 390, height / 520);
  const seconds = finite(input.seconds) && input.seconds >= 0 ? input.seconds % (Math.PI * 2) : 0;
  const remaining = 1 - (lock?.progress ?? 0);
  const makePoint = (i: number): FpsTargetingPointV1 => {
    const angle = -Math.PI / 2 + i * Math.PI * 2 / 3;
    const wobble = remaining * Math.sin(seconds * 3 + i * Math.PI * 2 / 3);
    const radius = (7 + remaining * (13 + 3 * Math.cos(seconds * 2 + i * 1.7))) * scale;
    return { x: point.x + Math.cos(angle + wobble * .38) * radius, y: point.y + Math.sin(angle + wobble * .38) * radius };
  };
  const points: FpsTargetingTriangleV1 = [makePoint(0), makePoint(1), makePoint(2)];
  return { phase, aimPixels, aimNormalized, points, triangle: phase === "locked" ? points : null, progress: lock?.progress ?? null };
}
