/**
 * Source-independent, serializable layout contract shared by boarding levels,
 * the physical rendering layer and the briefing's deck plan.
 * The engine's physics remain owned by WorldBlueprint.
 */
export const SHIP_BOARDING_INTERIOR_V5_VERSION = 1 as const;
export type BoardingRoomKindV5 =
  | "airlock" | "crew" | "corridor" | "maintenance" | "hangar" | "cargo"
  | "medbay" | "armory" | "reactor" | "bridge" | "trophy" | "brig"
  | "engineering" | "extraction";
export type BoardingFixtureKindV5 =
  | "bulkhead" | "holo-console" | "cryopod" | "hunting-rack" | "trophy-case"
  | "reactor-core" | "med-table" | "cargo-crate" | "duct" | "shuttle"
  | "crew-locker" | "sensor" | "pressure-panel" | "tribal-glyph"
  | "bone-display" | "repair-rig" | "emergency-light" | "containment-capsule";
export interface BoardingRoomV5 {
  id: string;
  sourceDeck: string;
  kind: BoardingRoomKindV5;
  title: string;
  startX: number;
  width: number;
  deckLevel: "lower" | "upper" | "command";
  /** Encounter/theme metadata, not a fictional independent combat trigger. */
  resistance: "light" | "medium" | "heavy";
  atmosphere: "stable" | "low-pressure" | "contaminated";
  objectives: readonly string[];
}
export interface BoardingFixtureV5 {
  id: string;
  roomId: string;
  kind: BoardingFixtureKindV5;
  x: number;
  y: number;
  width: number;
  height: number;
  /** A drawing is scenery; only WorldBlueprint's collision shapes are solid. */
  collisionOwner: "visual" | "world-cover" | "world-platform" | "world-hazard";
}
export interface ShipInteriorPlanV5 {
  version: 1;
  classId: string;
  direction: "attack" | "defence";
  width: number;
  rooms: readonly BoardingRoomV5[];
  fixtures: readonly BoardingFixtureV5[];
  /** A sealed passage has a real floor pressure-plate primitive in HuntCanvas. */
  doorways: readonly { x: number; leftRoomId: string; rightRoomId: string; locked: boolean; plateId: string | null }[];
}
const roomKind = new Set<BoardingRoomKindV5>([
  "airlock", "crew", "corridor", "maintenance", "hangar", "cargo", "medbay", "armory",
  "reactor", "bridge", "trophy", "brig", "engineering", "extraction",
]);
const fixtureKind = new Set<BoardingFixtureKindV5>([
  "bulkhead", "holo-console", "cryopod", "hunting-rack", "trophy-case", "reactor-core",
  "med-table", "cargo-crate", "duct", "shuttle", "crew-locker", "sensor", "pressure-panel",
  "tribal-glyph", "bone-display", "repair-rig", "emergency-light", "containment-capsule",
]);
const bounded = (x: number, min: number, max: number) => Number.isFinite(x) && x >= min && x <= max;

/** Pure audit: a plan never claims collision for a visual-only bulkhead. */
export function validateShipInteriorPlanV5(plan: ShipInteriorPlanV5): string[] {
  const issues: string[] = [];
  if (plan.version !== 1 || !bounded(plan.width, 1280, 100000) || plan.rooms.length < 5)
    issues.push("invalid plan/version/width");
  const ids = new Set<string>();
  let cursor = 0;
  for (const room of plan.rooms) {
    if (ids.has(room.id) || !room.id || !room.title || !roomKind.has(room.kind) ||
        !bounded(room.width, 150, plan.width) || !bounded(room.startX, 0, plan.width) ||
        Math.abs(room.startX - cursor) > 0.01) issues.push("invalid room " + room.id);
    ids.add(room.id);
    cursor = room.startX + room.width;
  }
  if (Math.abs(cursor - plan.width) > 0.01)
    issues.push("plan rooms do not cover the complete hull");
  const fixtureIds = new Set<string>();
  for (const fixture of plan.fixtures) {
    const room = plan.rooms.find(entry => entry.id === fixture.roomId);
    if (!room || fixtureIds.has(fixture.id) || !fixtureKind.has(fixture.kind) ||
        !bounded(fixture.x, room.startX, room.startX + room.width) ||
        !bounded(fixture.y, 100, 624) || !bounded(fixture.width, 8, 400) ||
        !bounded(fixture.height, 8, 400) ||
        fixture.x + fixture.width > room.startX + room.width + 0.01 ||
        fixture.collisionOwner !== "visual" && fixture.collisionOwner !== "world-cover" &&
          fixture.collisionOwner !== "world-platform" && fixture.collisionOwner !== "world-hazard")
      issues.push("invalid fixture " + fixture.id);
    fixtureIds.add(fixture.id);
  }
  if (plan.doorways.length !== plan.rooms.length - 1)
    issues.push("missing internal doorways");
  plan.doorways.forEach((door, i) => {
    const current = plan.rooms[i];
    const next = plan.rooms[i + 1];
    if (!current || !next || typeof door.locked !== "boolean" ||
        (door.locked ? !door.plateId : door.plateId !== null) ||
        door.leftRoomId !== current.id || door.rightRoomId !== next.id ||
        Math.abs(door.x - (current.startX + current.width)) > 0.01)
      issues.push("invalid doorway #" + i);
  });
  return issues;
}
