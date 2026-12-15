import { sweptProjectileImpactTime } from "./huntSystems";
import { overlapsSolidPlatform } from "./platformCollision";
import { planBoardingDeckNavigationV16 } from "./shipBoardingDeckNavigationV16";
import type { BoardingCaptiveActorV10 } from "./shipBoardingCaptivesV10";
import { isHazardActive, type WorldBlueprint, type WorldRect } from "./worldBlueprints";

export interface BoardingProtectionEnemyV17 extends WorldRect {
  id: string;
  active: boolean;
  alive: boolean;
  health: number;
}
export interface BoardingProtectionProjectileV17 {
  id: number | string;
  x: number; y: number;
  velocityX: number; velocityY: number;
  radius: number;
  hostile: boolean;
  damage: number;
  life: number;
  coverGraceSeconds?: number;
}
export interface BoardingProtectionContextV17 {
  enemies: readonly BoardingProtectionEnemyV17[];
  projectiles: readonly BoardingProtectionProjectileV17[];
  brokenCoverIds?: ReadonlySet<string>;
  /** Original insertion centre, only while the returning hunter stands at the hatch. */
  hatchX?: number;
  /** Optional live sabotage areas, already expressed in native world space. */
  unsafeAreas?: readonly WorldRect[];
}
export interface BoardingProtectionIntentV17 {
  kind: "seek-cover" | "shelter" | "brace";
  centerX: number;
  feetY: number;
  coverId: string | null;
  threatId: string;
  threatKind: "projectile" | "hostile";
}

type Point = { x: number; y: number };
type Blocker = WorldRect & { id: string; structural: boolean };
interface Threat extends Point {
  id: string;
  kind: "projectile" | "hostile";
  urgency: number;
  end?: Point;
  radius?: number;
  ignoredCoverIds?: readonly string[];
}
const MAX_COVER_TRAVEL = 220;
const MAX_ENEMY_RANGE = 520;
const MAX_PROJECTILE_RANGE = 640;
const MAX_LEADER_REPORT_RANGE = 460;
const COVER_GAP = 8;
const EPS = .00001;
const center = (body: WorldRect): Point => ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
const eye = (body: WorldRect): Point => ({ x: body.x + body.width / 2, y: body.y + Math.min(12, body.height / 4) });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const validRect = (body: WorldRect) => [body.x, body.y, body.width, body.height].every(Number.isFinite) &&
  body.width > 0 && body.height > 0;
const overlaps = (a: WorldRect, b: WorldRect) => a.x < b.x + b.width - EPS &&
  a.x + a.width > b.x + EPS && a.y < b.y + b.height - EPS && a.y + a.height > b.y + EPS;
const stableId = (a: { id: string }, b: { id: string }) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

function nativeBlockers(world: WorldBlueprint, broken: ReadonlySet<string> | undefined): Blocker[] {
  return [
    ...(world.covers ?? []).map(cover => ({ ...cover, structural: false })),
    ...world.platforms.filter(platform => platform.collision === "solid")
      .map(platform => ({ ...platform, structural: true })),
  ].filter(blocker => !broken?.has(blocker.id) && validRect(blocker));
}

function clearSight(from: Point, to: Point, blockers: readonly Blocker[]): boolean {
  return !blockers.some(blocker => sweptProjectileImpactTime(from, to, 0, blocker) !== null);
}

/** Use the same sweep as hostile fire. The observed trajectory (or a visible
 * guard's chest line) must hit this actual cover before the unchanged actor.
 * An exposed head or a shot arriving from another angle remains vulnerable. */
function shieldsBody(blocker: Blocker, body: WorldRect, threat: Threat): boolean {
  if (threat.ignoredCoverIds?.includes(blocker.id)) return false;
  const end = threat.end ?? center(body), radius = threat.radius ?? 0;
  const bodyTime = sweptProjectileImpactTime(threat, end, radius, body);
  const coverTime = sweptProjectileImpactTime(threat, end, radius, blocker);
  return bodyTime !== null && coverTime !== null && coverTime <= bodyTime;
}

function observedThreats(
  captive: BoardingCaptiveActorV10, player: WorldRect, context: BoardingProtectionContextV17,
  blockers: readonly Blocker[],
): Threat[] {
  const at = center(captive);
  const near = { x: captive.x - 12, y: captive.y - 12,
    width: captive.width + 24, height: captive.height + 24 };
  const threats: Threat[] = [];
  for (const shot of context.projectiles) {
    if (!shot.hostile || ![shot.x, shot.y, shot.velocityX, shot.velocityY,
      shot.radius, shot.damage, shot.life].every(Number.isFinite) ||
      shot.radius < 0 || shot.damage <= 0 || shot.life <= 0 ||
      distance(shot, at) > MAX_PROJECTILE_RANGE) continue;
    const horizon = Math.min(.8, shot.life);
    const end = { x: shot.x + shot.velocityX * horizon, y: shot.y + shot.velocityY * horizon };
    // A passing, receding, expired or friendly projectile supplies no intent.
    if (distance(shot, end) < EPS) continue;
    const contact = sweptProjectileImpactTime(shot, end, shot.radius, near);
    if (contact === null) continue;
    const ignoredCoverIds: string[] = [];
    const first = blockers.map(blocker => {
      // Match the native launch grace: it permits exiting the containing
      // cover, never shooting through another obstacle along the path.
      if ((shot.coverGraceSeconds ?? 0) > 0 &&
          sweptProjectileImpactTime(shot, shot, shot.radius, blocker) !== null && !blocker.structural) {
        ignoredCoverIds.push(blocker.id);
        return { blocker, time: null };
      }
      return { blocker, time: sweptProjectileImpactTime(shot, end, shot.radius, blocker) };
    }).filter((hit): hit is { blocker: Blocker; time: number } => hit.time !== null)
      .sort((a, b) => a.time - b.time || stableId(a.blocker, b.blocker))[0];
    // Incoming fire hitting the adjacent shelter is still a local danger
    // cue. A projectile blocked in a remote compartment is not perceived.
    if (first && first.time <= contact &&
        Math.abs(center(first.blocker).x - at.x) > captive.width / 2 + first.blocker.width / 2 + 96) continue;
    threats.push({ id: String(shot.id), kind: "projectile", x: shot.x, y: shot.y,
      end: { x: shot.x + shot.velocityX * Math.min(2, shot.life),
        y: shot.y + shot.velocityY * Math.min(2, shot.life) },
      radius: shot.radius, ignoredCoverIds, urgency: contact * horizon });
  }
  for (const enemy of context.enemies) {
    if (!enemy.active || !enemy.alive || !Number.isFinite(enemy.health) || enemy.health <= 0 ||
        !validRect(enemy)) continue;
    const source = center(enemy);
    const range = distance(source, at);
    if (range > MAX_ENEMY_RANGE ||
        Math.abs(source.y - at.y) > (enemy.height + captive.height) / 2 + 60) continue;
    // Nearby companions can react to what their hunter can actually see.
    // This also keeps shelter stable while the hunter watches the threat;
    // no remembered enemy, hidden timer or checkpoint field is introduced.
    const visible = clearSight(eye(captive), source, blockers) ||
      distance(center(player), at) <= MAX_LEADER_REPORT_RANGE &&
      clearSight(eye(player), eye(captive), blockers) && clearSight(eye(player), source, blockers);
    if (!visible) continue;
    threats.push({ id: enemy.id, kind: "hostile", ...source, urgency: 1 + range / MAX_ENEMY_RANGE });
  }
  return threats.sort((a, b) => a.urgency - b.urgency || stableId(a, b));
}

/** Stateless, same-deck intent for the authored original captive. Every move
 * is still made by the native swept solver. "Shelter" describes geometry;
 * it confers no damage immunity and never changes the 48 x 94 actor collider.
 * "Brace" is a presentation cue only: ordinary escort movement continues.
 */
export function planBoardingCaptiveProtectionV17(
  captive: BoardingCaptiveActorV10, world: WorldBlueprint, player: WorldRect,
  elapsed: number, context: BoardingProtectionContextV17,
): BoardingProtectionIntentV17 | null {
  if (captive.status !== "freed" || captive.health <= 0 || !captive.grounded ||
      !validRect(captive) || !validRect(player) || !Number.isFinite(elapsed) ||
      !Number.isFinite(world.width) || !Number.isFinite(world.floorY)) return null;
  const blockers = nativeBlockers(world, context.brokenCoverIds);
  const threats = observedThreats(captive, player, context, blockers);
  if (!threats.length) return null;
  const threat = threats[0], at = center(captive), feetY = captive.y + captive.height;
  const base = { centerX: at.x, feetY, coverId: null,
    threatId: threat.id, threatKind: threat.kind };
  const hazards = [
    ...world.hazards.filter(hazard => hazard.damagePerSecond > 0 && isHazardActive(hazard, elapsed)),
    ...(context.unsafeAreas ?? []),
  ].filter(validRect);
  const body = { ...captive, climbing: false };
  const candidates: Array<{ coverId: string; centerX: number; travel: number }> = [];
  for (const blocker of blockers) {
    const blockerCenter = center(blocker);
    // A ceiling, high gantry or distant hull panel cannot be a nearby refuge.
    if (blocker.y >= feetY || blocker.y + blocker.height <= captive.y ||
        Math.abs(blockerCenter.x - at.x) > MAX_COVER_TRAVEL + blocker.width / 2 + captive.width / 2) continue;
    const side = threat.x < blockerCenter.x ? 1 : -1;
    const behind = side > 0 ? blocker.x + blocker.width + captive.width / 2 + COVER_GAP
      : blocker.x - captive.width / 2 - COVER_GAP;
    // Staying behind a real adjacent cover is preferable to shuffling to a
    // magic marker. Both options are recomputed from current geometry.
    for (const centerX of [at.x, behind]) {
      const travel = Math.abs(centerX - at.x);
      if (travel > MAX_COVER_TRAVEL ||
          Math.abs(centerX - blockerCenter.x) > blocker.width / 2 + captive.width / 2 + 96) continue;
      const target = { ...captive, x: centerX - captive.width / 2 };
      if (target.x < 0 || target.x + target.width > world.width ||
          overlaps(target, blocker) || overlapsSolidPlatform(target, world.platforms) ||
          !threats.every(item => shieldsBody(blocker, target, item))) continue;
      const route = planBoardingDeckNavigationV16(body, { centerX, feetY, supportX: centerX }, world);
      if (route?.kind !== "walk" || Math.abs(route.feetY - feetY) > EPS ||
          Math.abs(route.centerX - centerX) > EPS) continue;
      const corridor = { x: Math.min(captive.x, target.x), y: captive.y,
        width: captive.width + travel, height: captive.height };
      // Do not exchange incoming fire for a known active jet, fire or leak.
      // Starting inside a hazard still permits a route out of that hazard.
      if (hazards.some(hazard => overlaps(target, hazard) ||
          overlaps(corridor, hazard) && !overlaps(captive, hazard))) continue;
      candidates.push({ coverId: blocker.id, centerX, travel });
    }
  }
  candidates.sort((a, b) => a.travel - b.travel || stableId({ id: a.coverId }, { id: b.coverId }) || a.centerX - b.centerX);
  const choice = candidates[0];
  if (!choice) return { ...base, kind: "brace" };
  return { ...base, centerX: choice.centerX, coverId: choice.coverId,
    kind: choice.travel <= 2 ? "shelter" : "seek-cover" };
}
