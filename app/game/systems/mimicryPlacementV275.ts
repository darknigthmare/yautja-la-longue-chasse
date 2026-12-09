import type { WorldPoint } from "./worldBlueprints";

export interface DeviceWorldV275 {
  width: number; floorY: number;
  platforms: readonly { x: number; y: number; width: number; height: number; collision?: string }[];
  pits?: readonly { x: number; width: number }[];
}

/** Choose an actual supporting surface below the reticle. A gap is not a floor. */
export function mimicryLandingV275(world: DeviceWorldV275, point: WorldPoint): WorldPoint | null {
  const x = Math.max(8, Math.min(world.width - 8, point.x));
  const supports = world.platforms.filter(p => p.collision !== "none" &&
    x >= p.x + 4 && x <= p.x + p.width - 4 && p.y >= point.y - 8)
    .map(p => p.y);
  if (!world.pits?.some(p => x > p.x && x < p.x + p.width) && world.floorY >= point.y - 8)
    supports.push(world.floorY);
  if (!supports.length) return null;
  return { x, y: Math.min(...supports) - 5 };
}

/** A wall stops a throw horizontally; the device then drops onto a real support. */
export function settleDeviceV275(position:WorldPoint,delta:number,world:DeviceWorldV275):
  {position:WorldPoint;falling:boolean;lost:boolean} {
  const support=mimicryLandingV275(world,{x:position.x,y:position.y+4});
  if(!support)return {position,falling:false,lost:true};
  if(support.y-position.y<=3)return {position,falling:false,lost:false};
  return {position:{x:position.x,y:Math.min(support.y,position.y+Math.max(0,delta)*360)},falling:true,lost:false};
}

/** Swept, radius-aware collision, including one-way tops on a descending arc. */
export function mimicryFlightCollisionV275(from: WorldPoint, to: WorldPoint, world: DeviceWorldV275): WorldPoint | null {
  const dx = to.x - from.x, dy = to.y - from.y, radius = 4;
  let first = Infinity;
  const crossTop = (y: number, x: number, right: number) => {
    if (dy <= 0 || from.y > y - radius + .01 || to.y < y - radius) return;
    const t = (y - radius - from.y) / dy, hitX = from.x + dx * t;
    if (hitX >= x - radius && hitX <= right + radius) first = Math.min(first, t);
  };
  for (const p of world.platforms) {
    if (p.collision === "none") continue;
    crossTop(p.y, p.x, p.x + p.width);
    if (p.collision !== "solid") continue;
    let enter = 0, leave = 1;
    for (const [origin, delta, low, high] of [
      [from.x, dx, p.x - radius, p.x + p.width + radius],
      [from.y, dy, p.y - radius, p.y + p.height + radius],
    ]) {
      if (delta === 0) { if (origin <= low || origin >= high) { enter = 2; break; } }
      else { const a = (low - origin) / delta, b = (high - origin) / delta;
        enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b)); }
    }
    if (enter <= leave && enter >= 0 && enter <= 1) first = Math.min(first, enter);
  }
  if (dy > 0) {
    const t = (world.floorY - radius - from.y) / dy;
    const x = from.x + dx * t;
    if (t >= 0 && t <= 1 && !world.pits?.some(p => x > p.x && x < p.x + p.width)) first = Math.min(first, t);
  }
  if (!Number.isFinite(first)) return null;
  const t = Math.max(0, first - .001);
  return { x: from.x + dx * t, y: from.y + dy * t };
}
