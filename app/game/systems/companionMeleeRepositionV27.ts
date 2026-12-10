import { overlapsSolidPlatform, resolvePlatformMotion,
  type PlatformMotionBody, type PlatformMotionResult } from './platformCollision';
import { companionMeleeCorridorClearV271, companionStrikeInReachV27,
  type CompanionMeleeFriendV271, type HuntCloseCombatKitV27 } from './companionCloseCombatV27';
import { huntStructuralBarrierV94 } from './huntStructuralBarrierV94';
import { calculateLineOfSightOcclusion } from './huntSystems';
import type { WorldBlueprint, WorldPlatform, WorldRect } from './worldBlueprints';

export const COMPANION_GRAVITY_V27 = 1_850;
const STEP = 1 / 60;
const JUMP_SPEED = 940;
const MAX_RETREAT = 96;
const EPSILON = 1e-6;
const center = (body: WorldRect) => ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
const intersects = (a: WorldRect, b: WorldRect) => a.x < b.x + b.width && a.x + a.width > b.x &&
  a.y < b.y + b.height && a.y + a.height > b.y;

/** Temporary collision geometry only. No actor is moved or added to the world/save. */
export function companionActorPlatformsV27(bodies: readonly WorldRect[]): WorldPlatform[] {
  return bodies.map((body, index) => ({ x: body.x, y: body.y, width: body.width, height: body.height,
    id: `companion-body-${index}`, material: 'soil', routeId: 'ground', collision: 'solid',
    noiseMultiplier: 0, trackPersistence: 0 }));
}

/** The live flight uses the same bounded gravity steps as its route probe. */
export function resolveCompanionLeapMotionV27(body: PlatformMotionBody, delta: number,
  platforms: readonly WorldPlatform[], world: Pick<WorldBlueprint, 'width' | 'floorY' | 'platforms'>): PlatformMotionResult {
  const { floorY } = world;
  let probe = { ...body };
  let result = resolvePlatformMotion(probe, { x: probe.x, y: probe.y }, platforms, floorY);
  let remaining = Math.max(0, Math.min(.1, delta)), hitWall = false, hitCeiling = false;
  while (remaining > EPSILON) {
    const tick = Math.min(STEP, remaining);
    probe.velocityY = Math.min(1_250, probe.velocityY + COMPANION_GRAVITY_V27 * tick);
    result = resolvePlatformMotion(probe,
      { x: Math.max(0, Math.min(world.width - body.width, probe.x + probe.velocityX * tick)),
        y: probe.y + probe.velocityY * tick }, platforms, floorY);
    hitWall ||= result.hitWall; hitCeiling ||= result.hitCeiling;
    probe = { ...probe, ...result };
    remaining -= tick;
    const worldSupport = result.grounded && resolvePlatformMotion(probe,
      { x: probe.x, y: probe.y }, world.platforms, floorY).grounded;
    if (worldSupport) {
      // Only real world support ends the flight. A transient actor contact keeps
      // its swept horizontal motion so the escort can physically step off it.
      result.velocityX = 0;
      break;
    }
  }
  return { ...result, hitWall, hitCeiling };
}

export type CompanionMeleeRepositionV27 =
  | { kind: 'retreat'; goalX: number }
  | { kind: 'leap'; goalX: number; velocityX: number; velocityY: number };

/** A moving actor can interrupt a jump. Step off its edge without losing the
 * live actor sweep or falling into an occupied/damaging drop column. */
export function companionSupportExitV27(body: PlatformMotionBody, committedGoalX: number,
  obstacles: readonly WorldRect[], world: WorldBlueprint): number | null {
  const self = center(body);
  const supports = obstacles.filter(other => Math.abs(body.y + body.height - other.y) < EPSILON &&
    body.x < other.x + other.width && body.x + body.width > other.x);
  if (!supports.length) return null;
  const direction = Math.sign(committedGoalX - self.x) || Math.sign(body.velocityX) || 1;
  const outside = (bodies: readonly WorldRect[]) => direction > 0
    ? Math.max(...bodies.map(other => other.x + other.width)) + body.width / 2 + 8
    : Math.min(...bodies.map(other => other.x)) - body.width / 2 - 8;
  let exitX = outside(supports);
  // Only extend across the local group directly occupying the intended drop.
  for (let attempt = 0; attempt <= obstacles.length; attempt += 1) {
    if (exitX < body.width / 2 || exitX > world.width - body.width / 2 ||
        Math.abs(exitX - self.x) > 160) return null;
    const drop = { x: exitX - body.width / 2, y: body.y,
      width: body.width, height: world.floorY - body.y };
    const occupied = obstacles.filter(other => intersects(drop, other));
    if (occupied.length) { exitX = outside(occupied); continue; }
    const route = { x: Math.min(body.x, drop.x), y: body.y,
      width: Math.abs(body.x - drop.x) + body.width, height: world.floorY - body.y };
    if (world.hazards.some(hazard => hazard.damagePerSecond > 0 && intersects(route, hazard))) return null;
    const platforms = [...world.platforms, ...companionActorPlatformsV27(obstacles)];
    const next = resolvePlatformMotion({ ...body, velocityX: exitX - self.x, velocityY: 0 },
      { x: drop.x, y: body.y }, platforms, world.floorY);
    return Math.abs(next.x - drop.x) < EPSILON && Math.abs(next.y - body.y) < EPSILON ? exitX : null;
  }
  return null;
}

/**
 * A local floor manoeuvre, not a pathfinder. Test at most two takeoffs and one
 * landing with the existing jump strength/speed. A short retreat is offered
 * only after its whole route and subsequent flight have been checked.
 */
export function companionMeleeRepositionV27(input: {
  body: PlatformMotionBody & { grounded: boolean };
  target: WorldRect;
  kit: HuntCloseCombatKitV27;
  friends: readonly CompanionMeleeFriendV271[];
  obstacles: readonly WorldRect[];
  world: WorldBlueprint;
  covers?: WorldBlueprint['covers'];
}): CompanionMeleeRepositionV27 | null {
  const { body, target, kit, friends, obstacles, world } = input;
  const self = center(body), hostile = center(target);
  if (!body.grounded || Math.abs(body.y + body.height - world.floorY) > 2 ||
      Math.abs(target.y + target.height - world.floorY) > 2 ||
      companionMeleeCorridorClearV271(self, hostile, friends)) return null;
  const direction = Math.sign(hostile.x - self.x);
  if (!direction) return null;
  const blockers = friends.filter(friend =>
    !companionMeleeCorridorClearV271(self, hostile, [friend]));
  if (!blockers.length) return null;
  const verticalGap = world.floorY - body.height / 2 - hostile.y;
  const reachX = Math.sqrt(Math.max(0, kit.reach ** 2 - verticalGap ** 2)) - 8;
  if (reachX < (body.width + target.width) / 2 + 8) return null;
  const landingX = hostile.x + direction * reachX;
  const takeoffX = direction > 0
    ? Math.min(...blockers.map(friend => friend.x)) - body.width / 2 - 60
    : Math.max(...blockers.map(friend => friend.x + friend.width)) + body.width / 2 + 60;
  const actorPlatforms = companionActorPlatformsV27(obstacles);
  const platforms = [...world.platforms, ...actorPlatforms];
  const launchPoints = [self.x, takeoffX].filter((x, index, list) =>
    list.indexOf(x) === index && x >= body.width / 2 && x <= world.width - body.width / 2 &&
    (x - self.x) * direction <= EPSILON && Math.abs(x - self.x) <= MAX_RETREAT &&
    Math.abs(hostile.x - x) <= 240);
  if (landingX < body.width / 2 || landingX > world.width - body.width / 2) return null;

  for (const launchX of launchPoints) {
    const launchBody = { ...body, x: launchX - body.width / 2, y: world.floorY - body.height };
    const landingBody = { ...launchBody, x: landingX - body.width / 2 };
    if (overlapsSolidPlatform(launchBody, platforms) || overlapsSolidPlatform(landingBody, platforms)) continue;
    // Keep the entire optional detour above safe floor. If a moving actor
    // interrupts the flight, falling short cannot drop the escort into a hazard.
    const routeBounds = { x: Math.min(self.x, launchX, landingX) - body.width / 2,
      y: world.floorY - body.height - JUMP_SPEED ** 2 / (2 * COMPANION_GRAVITY_V27),
      width: Math.max(self.x, launchX, landingX) - Math.min(self.x, launchX, landingX) + body.width,
      height: body.height + JUMP_SPEED ** 2 / (2 * COMPANION_GRAVITY_V27) };
    if (world.hazards.some(hazard => hazard.damagePerSecond > 0 && intersects(routeBounds, hazard))) continue;
    const retreat = resolvePlatformMotion({ ...body, velocityX: launchX - self.x, velocityY: 0 },
      { x: launchBody.x, y: body.y }, platforms, world.floorY);
    if (Math.abs(retreat.x - launchBody.x) > EPSILON || Math.abs(retreat.y - launchBody.y) > EPSILON) continue;
    const duration = 2 * JUMP_SPEED / COMPANION_GRAVITY_V27;
    const velocityX = (landingX - launchX) / duration;
    if (Math.abs(velocityX) > 400) continue;
    let probe = { ...launchBody, velocityX, velocityY: -JUMP_SPEED };
    let landing: PlatformMotionResult | undefined;
    for (let tick = 0; tick < 72; tick += 1) {
      const next = resolveCompanionLeapMotionV27(probe, STEP, platforms, world);
      const worldOnly = resolveCompanionLeapMotionV27(probe, STEP, world.platforms, world);
      // Reject any actor contact, including a brief landing followed by a slide.
      const touchedActor = (['x', 'y', 'velocityX', 'velocityY'] as const)
        .some(key => Math.abs(next[key] - worldOnly[key]) > EPSILON);
      if (touchedActor || next.hitWall || next.hitCeiling ||
          next.x < 0 || next.x + body.width > world.width ||
          next.y < (world.minY ?? 0) - 400) break;
      probe = { ...probe, ...next };
      if (next.grounded) {
        if (Math.abs(next.y + body.height - world.floorY) <= EPSILON) landing = next;
        break;
      }
    }
    if (!landing) continue;
    const arrival = center({ ...body, ...landing });
    if (!companionStrikeInReachV27(kit, arrival, hostile) ||
        !companionMeleeCorridorClearV271(arrival, hostile, friends) ||
        huntStructuralBarrierV94(arrival, hostile, world.platforms) ||
        calculateLineOfSightOcclusion(arrival, hostile, input.covers ?? world.covers) >= .9) continue;
    return Math.abs(launchX - self.x) > EPSILON
      ? { kind: 'retreat', goalX: launchX }
      : { kind: 'leap', goalX: arrival.x, velocityX, velocityY: -JUMP_SPEED };
  }
  return null;
}
