import { resolvePlatformMotionWithTraceV13 } from "./platformCollision";
import { clampPlatformMotionTraceV13, type PlatformMotionTraceV13 } from "./platformMotionTraceV13";
import type { WorldPlatform } from "./worldBlueprints";

/**
 * The real 2D ship world is copied from the OUTWARD HuntCanvas, never sampled
 * from a second procedural map. All x coordinates are reversed to match the
 * established V2 escape progress axis; y and physical dimensions stay exact.
 */
export interface BoardingReturnWorldSourceV7 {
  width: number;
  floorY: number;
  minY: number;
  player: {
    x: number; y: number; width: number; height: number;
    velocityY: number; grounded: boolean;
  };
  platforms: readonly {
    id: string; x: number; y: number; width: number; height: number;
    collision: "one-way" | "solid";
  }[];
  climbables: readonly {
    id: string; kind: string; x: number; y: number; width: number; height: number;
  }[];
  hazards: readonly {
    id: string; kind: string; x: number; y: number; width: number; height: number;
    damagePerSecond: number;
    cycle: { periodSeconds: number; activeSeconds: number; phaseSeconds: number } | null;
  }[];
}
export type BoardingReturnPlatformV7 = BoardingReturnWorldSourceV7["platforms"][number];
export type BoardingReturnClimbableV7 = BoardingReturnWorldSourceV7["climbables"][number];
export type BoardingReturnHazardV7 = BoardingReturnWorldSourceV7["hazards"][number];
export interface BoardingReturnWorldV7 {
  width: number; floorY: number; minY: number;
  platforms: readonly BoardingReturnPlatformV7[];
  climbables: readonly BoardingReturnClimbableV7[];
  hazards: readonly BoardingReturnHazardV7[];
}
export interface BoardingReturnBodyV7 {
  x: number; y: number; width: number; height: number;
  velocityX: number; velocityY: number;
  grounded: boolean; climbing: boolean;
}
const finite = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const rectValid = (r: {x:number;y:number;width:number;height:number}, width: number) =>
  finite(r.x, 0, width) && finite(r.y, -1200, 4000) &&
  finite(r.width, .001, width) && finite(r.height, .001, 1500) &&
  r.x + r.width <= width + .001;
const idValid = (id: unknown) => typeof id === "string" && id.length > 0 && id.length <= 160;

export function projectBoardingReturnWorldV7(
  source: BoardingReturnWorldSourceV7, width: number,
): { world: BoardingReturnWorldV7; body: BoardingReturnBodyV7 } | null {
  if (!source || !finite(width, 100, 100_000) || source.width !== width ||
      !finite(source.floorY, 100, 3000) || !finite(source.minY, -1200, source.floorY) ||
      !source.player || !rectValid(source.player, width) ||
      !finite(source.player.velocityY, -1500, 1500) ||
      typeof source.player.grounded !== "boolean" ||
      !Array.isArray(source.platforms) || source.platforms.length > 100 ||
      !Array.isArray(source.climbables) || source.climbables.length > 60 ||
      !Array.isArray(source.hazards) || source.hazards.length > 100) return null;
  const ids = new Set<string>();
  for (const feature of [...source.platforms, ...source.climbables, ...source.hazards]) {
    if (!feature || !idValid(feature.id) || ids.has(feature.id) ||
        !rectValid(feature, width)) return null;
    ids.add(feature.id);
  }
  if (!source.platforms.every(p => p.collision === "solid" || p.collision === "one-way") ||
      !source.climbables.every(z => idValid(z.kind)) ||
      !source.hazards.every(h => idValid(h.kind) &&
        finite(h.damagePerSecond, 0, 100) &&
        (h.cycle === null || !!h.cycle &&
          finite(h.cycle.periodSeconds, .001, 100_000) &&
          finite(h.cycle.activeSeconds, 0, h.cycle.periodSeconds) &&
          finite(h.cycle.phaseSeconds, -100_000, 100_000)))) return null;
  const reverse = <T extends {x:number;width:number}>(item:T):T =>
    ({...item, x: width - item.x - item.width});
  const body: BoardingReturnBodyV7 = {
    x: width - source.player.x - source.player.width,
    y: source.player.y, width: source.player.width,
    height: source.player.height,
    velocityX: 0, velocityY: source.player.velocityY,
    grounded: source.player.grounded, climbing: false,
  };
  if (body.y + body.height > source.floorY + .01 ||
      body.y < source.minY - 500) return null;
  return { world: {
    width, floorY: source.floorY, minY: source.minY,
    platforms: source.platforms.map(reverse),
    climbables: source.climbables.map(reverse),
    hazards: source.hazards.map(reverse),
  }, body };
}

/** A checkpoint may only claim the platform topology of the same originally
 * generated ship. Injury and actor coordinates are not part of this signature. */
export function sameBoardingWorldV7(
  projected: BoardingReturnWorldV7, source: Pick<BoardingReturnWorldSourceV7,
    "width" | "floorY" | "platforms" | "climbables" | "hazards"> & { minY?: number },
): boolean {
  const reverse = <T extends {x:number;width:number}>(item:T):T =>
    ({...item, x: source.width - item.x - item.width});
  // Authoring worlds carry material/AI metadata that never belongs to the
  // minimal return receipt. Compare the same selected physical fields, not
  // the extra source properties which would reject every honest checkpoint.
  const observed = {width:source.width, floorY:source.floorY,
    platforms:source.platforms.map(p => reverse({
      id:p.id,x:p.x,y:p.y,width:p.width,height:p.height,collision:p.collision,
    })),
    climbables:source.climbables.map(z => reverse({
      id:z.id,kind:z.kind,x:z.x,y:z.y,width:z.width,height:z.height,
    })),
    hazards:source.hazards.map(h => reverse({
      id:h.id,kind:h.kind,x:h.x,y:h.y,width:h.width,height:h.height,
      damagePerSecond:h.damagePerSecond,cycle:h.cycle ? {
        periodSeconds:h.cycle.periodSeconds,activeSeconds:h.cycle.activeSeconds,
        phaseSeconds:h.cycle.phaseSeconds,
      }:null,
    }))};
  return projected.width === observed.width && projected.floorY === observed.floorY &&
    projected.minY === (source.minY ?? 0) &&
    JSON.stringify(projected.platforms) === JSON.stringify(observed.platforms) &&
    JSON.stringify(projected.climbables) === JSON.stringify(observed.climbables) &&
    JSON.stringify(projected.hazards) === JSON.stringify(observed.hazards);
}

export interface BoardingReturnMotionInputV7 {
  desiredProgress: number;
  dt: number;
  jump: boolean;
  climbUp: boolean;
  climbDown: boolean;
}

/** Shared by the native return movement and followers completing a deck transition. */
export const BOARDING_RETURN_CLIMB_SPEED_V7 = { up: 210, down: 175 } as const;

export function stepBoardingReturnMotionV7(
  body: BoardingReturnBodyV7, world: BoardingReturnWorldV7,
  input: BoardingReturnMotionInputV7,
): {body: BoardingReturnBodyV7; progress: number; hitWall:boolean;trace:PlatformMotionTraceV13} {
  const dt = clamp(input.dt, 0, .15);
  if (!dt) return {body, progress:body.x+body.width/2, hitWall:false,trace:[]};
  const centerX = body.x + body.width / 2;
  const desiredCenter = clamp(input.desiredProgress, body.width/2,
    world.width - body.width/2);
  const desiredX = desiredCenter - body.width/2;
  const nearby = world.climbables.find(zone =>
    centerX >= zone.x - 42 && centerX <= zone.x + zone.width + 42 &&
    body.y + body.height >= zone.y - 20 &&
    body.y <= zone.y + zone.height + 20);
  let climbing = body.climbing;
  const wantsClimb = input.climbUp || input.climbDown;
  if (nearby && wantsClimb) climbing = true;
  if (!nearby || input.jump && climbing) climbing = false;
  let velocityY = body.velocityY;
  let targetY = body.y;
  let targetX = desiredX;
  if (climbing && nearby && wantsClimb) {
    // Same physical ladder/chain x, and one-way decks stay traversable while
    // climbing just as they do in the original HuntCanvas.
    const middle = nearby.x + nearby.width / 2 - body.width / 2;
    targetX = body.x + clamp(middle - body.x, -130 * dt, 130 * dt);
    velocityY = input.climbUp ? -BOARDING_RETURN_CLIMB_SPEED_V7.up : BOARDING_RETURN_CLIMB_SPEED_V7.down;
    targetY = clamp(body.y + velocityY * dt,
      world.minY, world.floorY - body.height);
  } else {
    if (input.jump && body.grounded) velocityY = -680;
    velocityY = Math.min(1400, velocityY + 1800 * dt);
    targetY = body.y + velocityY * dt;
    if (climbing && nearby && !wantsClimb) {
      // Holding a ladder without directional input does not snap to ground.
      targetY = body.y; velocityY = 0;
    }
  }
  const platforms: readonly WorldPlatform[] = world.platforms
    .filter(p=>!climbing || p.collision === "solid")
    .map(p=>({...p, material:"metal" as const, routeId:"ground" as const,
      noiseMultiplier:1, trackPersistence:0}));
  const solved = resolvePlatformMotionWithTraceV13(
    {...body,velocityY},
    {x:clamp(targetX,0,world.width-body.width),y:targetY},
    platforms,world.floorY);
  const moved=solved.motion;
  const y = Math.max(world.minY,moved.y);
  const actual:BoardingReturnBodyV7 = {
    ...body, x:clamp(moved.x,0,world.width-body.width),y,
    velocityX:moved.velocityX,velocityY:y===world.minY ? Math.max(0,moved.velocityY):moved.velocityY,
    grounded:moved.grounded,climbing:climbing && !!nearby &&
      y < world.floorY-body.height-.001,
  };
  const reachedEnd = actual.x >= world.width-actual.width-.001 &&
    input.desiredProgress >= world.width-actual.width/2-.001;
  return {body:actual, progress:reachedEnd?world.width:actual.x+actual.width/2,
    hitWall:moved.hitWall,trace:clampPlatformMotionTraceV13(solved.trace,{
      minX:0,maxX:world.width-body.width,minY:world.minY,
    })};
}

/** Portion of a linear body sweep spent overlapping a hazard. Testing the
 * bounding box of the path would invent contacts on diagonal movement. */
function hazardOverlapIntervalV7(
  before: BoardingReturnBodyV7, after: BoardingReturnBodyV7,
  hazard: BoardingReturnHazardV7,
): readonly [number, number] | null {
  let enter = 0, leave = 1;
  for (const [position, movement, size, low, high] of [
    [before.x, after.x - before.x, before.width, hazard.x, hazard.x + hazard.width],
    [before.y, after.y - before.y, before.height, hazard.y, hazard.y + hazard.height],
  ]) {
    if (Math.abs(movement) < 1e-12) {
      if (position + size <= low || position >= high) return null;
      continue;
    }
    const first = (low - size - position) / movement;
    const last = (high - position) / movement;
    enter = Math.max(enter, Math.min(first, last));
    leave = Math.min(leave, Math.max(first, last));
    if (enter >= leave) return null;
  }
  return [enter, leave];
}

/** Integrate the actual active part of a cycle, including either boundary of
 * a frame. A midpoint sample would skip or overcharge a switching machine. */
function activeHazardSecondsV7(
  start: number, end: number, cycle: BoardingReturnHazardV7["cycle"],
): number {
  if (!cycle) return end - start;
  const { periodSeconds: period, activeSeconds: active, phaseSeconds: phase } = cycle;
  const accumulated = (time: number) => {
    const shifted = time + phase;
    const cycles = Math.floor(shifted / period);
    return cycles * active + Math.min(shifted - cycles * period, active);
  };
  return clamp(accumulated(end) - accumulated(start), 0, end - start);
}

/** Damage follows the whole body through the existing hazard, weighted by
 * its time of exposure. Elevated decks and diagonal near misses stay safe. */
export function boardingReturnHazardDamageV7(
  world: BoardingReturnWorldV7,
  before: BoardingReturnBodyV7, after: BoardingReturnBodyV7,
  elapsed: number, dt: number, residual: number,
  trace?:PlatformMotionTraceV13,
): { damage:number; residual:number } {
  let total = residual;
  if (!Number.isFinite(dt) || dt <= 0) return { damage: 0, residual };
  // Legacy callers supplying only endpoints describe a linear sweep. Current
  // return movement supplies the exact native contacts and remaining slides.
  const segments=trace??[{
    from:{x:before.x,y:before.y},to:{x:after.x,y:after.y},startTime:0,endTime:1,
  }];
  for (const h of world.hazards) {
    if (h.damagePerSecond <= 0) continue;
    for(const segment of segments){
      const duration=segment.endTime-segment.startTime;
      if(duration<=0)continue;
      const overlap=hazardOverlapIntervalV7(
        {...before,...segment.from},{...before,...segment.to},h);
      if(!overlap)continue;
      total+=activeHazardSecondsV7(
        elapsed+(segment.startTime+overlap[0]*duration)*dt,
        elapsed+(segment.startTime+overlap[1]*duration)*dt,h.cycle)*h.damagePerSecond;
    }
  }
  const damage=Math.floor(total + 1e-9);
  return {damage,residual:Math.max(0, total-damage)};
}
