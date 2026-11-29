import { resolveNearestSafeGroundX, type WorldBlueprint } from "./worldBlueprints";

export interface HeritageFieldMarkerV152 {
  x: number;
  y: number;
}

/** Une balise est posée sur l’approche du terrain, à distance des dangers répertoriés. */
export function heritageFieldMarkerV152(world: WorldBlueprint): HeritageFieldMarkerV152 | null {
  const x = resolveNearestSafeGroundX(world, world.spawn.x + 660, {
    minX: world.spawn.x + 360,
    maxX: Math.min(world.spawn.x + 1_020, world.bossArena.x - 180),
  }, 100);
  return x === null ? null : { x, y: world.floorY };
}

export function canReadHeritageFieldMarkerV152(
  marker: HeritageFieldMarkerV152,
  actor: { x: number; y: number; width: number; height: number; grounded: boolean; climbing: boolean; health: number },
): boolean {
  return actor.health > 0 && actor.grounded && !actor.climbing &&
    Math.abs(actor.x + actor.width / 2 - marker.x) <= 78 && Math.abs(actor.y + actor.height - marker.y) <= 25;
}
