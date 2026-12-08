import { resolvePlatformMotion, type PlatformMotionBody, type PlatformMotionResult } from "./platformCollision";
import type { WorldPlatform } from "./worldBlueprints";
import {
  freshPredatorLeapState, predatorLeapStaminaCost, stepPredatorLeap, suspendPredatorLeap,
  type PredatorLeapInput, type PredatorLeapResult, type PredatorLeapState,
} from "./predatorLeap";

const STEP = 1 / 120;
const EPSILON = 1e-8;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export interface PredatorLeapWorld {
  platforms: readonly WorldPlatform[];
  floorY: number;
  minX?: number;
  maxX: number;
  minY?: number;
  gravity?: number;
}
export interface PredatorLeapPoint { x: number; y: number }
export interface PredatorLeapPlan {
  valid: boolean;
  reason: "blocked" | "too-close" | "unreachable" | null;
  velocityX: number;
  velocityY: number;
  durationSeconds: number;
  staminaCost: number;
  points: readonly PredatorLeapPoint[];
  landing: PredatorLeapPoint | null;
}
export interface PredatorLeapMotion extends PlatformMotionResult { impactVelocity: number }

/** Use the ordinary swept actor box, subdividing gravity identically in preview and flight. */
export function advancePredatorLeapMotion(
  body: PlatformMotionBody, deltaSeconds: number, world: PredatorLeapWorld,
): PredatorLeapMotion {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0 || !Number.isFinite(world.maxX) ||
    !Number.isFinite(world.gravity ?? 1850) || (world.gravity ?? 1850) <= 0) {
    throw new RangeError("Leap motion requires finite bounds, positive gravity and non-negative seconds");
  }
  let result: PredatorLeapMotion = {
    x: body.x, y: body.y, velocityX: body.velocityX, velocityY: body.velocityY,
    grounded: false, hitWall: false, hitCeiling: false, impactVelocity: body.velocityY,
  };
  let remaining = deltaSeconds;
  while (remaining > EPSILON) {
    const dt = Math.min(STEP, remaining);
    const velocityY = result.velocityY + (world.gravity ?? 1850) * dt;
    const motion = resolvePlatformMotion({ ...body, ...result, velocityY }, {
      x: result.x + result.velocityX * dt, y: result.y + velocityY * dt,
    }, world.platforms, world.floorY);
    const boundedX = clamp(motion.x, world.minX ?? 0, Math.max(world.minX ?? 0, world.maxX));
    const boundedY = Math.max(world.minY ?? 0, motion.y);
    const hitWall = result.hitWall || motion.hitWall || boundedX !== motion.x;
    const hitCeiling = result.hitCeiling || motion.hitCeiling || boundedY !== motion.y;
    result = {
      ...motion, x: boundedX, y: boundedY,
      velocityX: boundedX !== motion.x ? 0 : motion.velocityX,
      velocityY: boundedY !== motion.y ? Math.max(0, motion.velocityY) : motion.velocityY,
      hitWall, hitCeiling, impactVelocity: velocityY,
    };
    remaining -= dt;
    // Stop at the first contact with a landing. Subsequent ordinary locomotion
    // owns the recovery: the preview cannot show a ledge already slid off.
    if (result.grounded) { result.velocityX = 0; break; }
  }
  return result;
}

export function planPredatorLeap(
  body: PlatformMotionBody,
  world: PredatorLeapWorld,
  options: { charge: number; facing: -1 | 1; aim?: PredatorLeapPoint | null; movementMultiplier?: number; jumpMultiplier?: number },
): PredatorLeapPlan {
  const charge = clamp(Number.isFinite(options.charge) ? options.charge : 0, 0, 1);
  const gravity = world.gravity ?? 1850;
  const movement = clamp(options.movementMultiplier ?? 1, 0.3, 1.4);
  const jump = clamp(options.jumpMultiplier ?? 1, 0.3, 1.4);
  const velocityY = -(660 + charge * 250) * jump;
  const maximumSpeed = (510 + charge * 240) * movement;
  const centreX = body.x + body.width / 2;
  const finiteAim = options.aim && Number.isFinite(options.aim.x) && Number.isFinite(options.aim.y) ? options.aim : null;
  let velocityX = options.facing * maximumSpeed;
  let desiredLanding: PredatorLeapPoint | null = null;
  let reason: PredatorLeapPlan["reason"] = null;
  if (finiteAim) {
    const x = clamp(finiteAim.x - body.width / 2, world.minX ?? 0, world.maxX);
    // A point near an authored platform chooses its walkable top. Everything
    // else chooses the floor; clicking sky never invents a floating support.
    const support = world.platforms.filter(platform =>
      finiteAim.x >= platform.x && finiteAim.x <= platform.x + platform.width &&
      Math.abs(finiteAim.y - platform.y) < 70,
    ).sort((a, b) => Math.abs(finiteAim.y - a.y) - Math.abs(finiteAim.y - b.y))[0];
    const y = (support?.y ?? world.floorY) - body.height;
    const discriminant = velocityY * velocityY + 2 * gravity * (y - body.y);
    if (discriminant < 0) reason = "unreachable";
    else {
      const duration = (-velocityY + Math.sqrt(discriminant)) / gravity;
      const requestedSpeed = duration > EPSILON ? (x - body.x) / duration : Infinity;
      velocityX = clamp(requestedSpeed, -maximumSpeed, maximumSpeed);
      desiredLanding = { x: x + body.width / 2, y: y + body.height };
      if (Math.abs(requestedSpeed) > maximumSpeed + 0.001) reason = "unreachable";
    }
  }
  const points: PredatorLeapPoint[] = [{ x: centreX, y: body.y + body.height }];
  let current = { ...body, velocityX, velocityY };
  let landing: PredatorLeapPoint | null = null;
  let durationSeconds = 0;
  for (let tick = 0; tick < 360; tick += 1) {
    const result = advancePredatorLeapMotion(current, STEP, world);
    current = { ...current, ...result };
    durationSeconds += STEP;
    if (tick % 6 === 0 || result.grounded) points.push({ x: result.x + body.width / 2, y: result.y + body.height });
    if (result.hitWall || result.hitCeiling) { reason ??= "blocked"; }
    if (result.grounded) {
      landing = { x: result.x + body.width / 2, y: result.y + body.height };
      break;
    }
  }
  if (!landing) reason ??= "unreachable";
  else if (Math.abs(landing.x - centreX) < body.width * 0.6) reason ??= "too-close";
  else if (desiredLanding && (Math.abs(landing.x - desiredLanding.x) > body.width * 0.5 || Math.abs(landing.y - desiredLanding.y) > 3)) reason ??= "blocked";
  return { valid: reason === null, reason, velocityX, velocityY, durationSeconds, staminaCost: predatorLeapStaminaCost(charge), points, landing };
}

interface LiveLeap { state: PredatorLeapState; preview: PredatorLeapPlan | null; aim?: PredatorLeapPoint | null }
const live = new WeakMap<object, LiveLeap>();
const runtime = (owner: object): LiveLeap => {
  let value = live.get(owner);
  if (!value) { value = { state: freshPredatorLeapState(), preview: null }; live.set(owner, value); }
  return value;
};
export function predatorLeapState(owner: object): Readonly<PredatorLeapState> { return runtime(owner).state; }
export function predatorLeapPreview(owner: object): PredatorLeapPlan | null { return runtime(owner).preview; }
export function interruptPredatorLeap(owner: object): void {
  const value = runtime(owner); value.state = suspendPredatorLeap(value.state); value.preview = null;
}
export function resetPredatorLeap(owner: object): void {
  live.set(owner, { state: freshPredatorLeapState({ requireRelease: true }), preview: null });
}
/** Planning is only performed while the command is held/released, never during an idle render. */
export function updatePredatorLeap(
  owner: object, input: PredatorLeapInput, body: PlatformMotionBody, world: PredatorLeapWorld,
  options: Omit<Parameters<typeof planPredatorLeap>[2], "charge">,
): PredatorLeapResult & { plan: PredatorLeapPlan | null } {
  const value = runtime(owner);
  // Release must commit exactly the trajectory that the player last saw.
  const releasePlan = value.state.phase === "aim" && !input.held
    ? planPredatorLeap(body, world, { ...options, aim: value.aim, charge: value.state.charge }) : null;
  const result = stepPredatorLeap(value.state, { ...input, landingValid: releasePlan?.valid ?? true });
  value.state = result.state;
  if (result.state.phase === "aim") value.aim = options.aim;
  value.preview = result.state.phase === "aim"
    ? planPredatorLeap(body, world, { ...options, charge: result.state.charge }) : null;
  return { ...result, plan: result.launch ? releasePlan : value.preview };
}
