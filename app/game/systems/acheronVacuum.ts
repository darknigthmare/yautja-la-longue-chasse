import type { WorldBlueprint } from "./worldBlueprints";

export const ACHERON_VACUUM_MISSION = "ruins-ancient-guardian";

interface Point {
  x: number;
  y: number;
}

interface Body extends Point {
  width: number;
  height: number;
}

interface Support extends Point {
  width: number;
}

interface VacuumSignalInput {
  receiver: Body;
  hunter: Body;
  grounded: boolean;
  speed: number;
  recentImpact: number;
  directContact?: boolean;
  energyEmission: number;
  energyObstructed: boolean;
  floorY: number;
  platforms: readonly Support[];
}

export type AcheronSignalKind = "vibration" | "energy" | "contact";

export interface AcheronSignal {
  kind: AcheronSignalKind;
  strength: number;
}

export const ACHERON_SIGNAL_LABELS: Readonly<Record<AcheronSignalKind, string>> = {
  vibration: "Vibration repérée par la sentinelle",
  energy: "Signature énergétique repérée",
  contact: "Contact direct",
};

const ATTACHMENT_TOLERANCE = 5;
const FLOOR = Symbol("continuous floor");

const clampUnit = (value: number) => Math.max(0, Math.min(1, value));

function contactSupport(body: Body, floorY: number, platforms: readonly Support[]) {
  const x = body.x + body.width / 2;
  const y = body.y + body.height;
  return platforms.find((platform) =>
    Math.abs(platform.y - y) <= ATTACHMENT_TOLERANCE &&
    x >= platform.x && x <= platform.x + platform.width
  ) ?? (Math.abs(floorY - y) <= ATTACHMENT_TOLERANCE ? FLOOR : null);
}

export function acheronReceivedSignal(input: VacuumSignalInput): AcheronSignal | null {
  const { hunter, receiver } = input;
  const dx = hunter.x + hunter.width / 2 - receiver.x - receiver.width / 2;
  const dy = hunter.y + hunter.height / 2 - receiver.y - receiver.height / 2;
  if (input.directContact || (
    Math.abs(dx) <= (hunter.width + receiver.width) / 2 &&
    Math.abs(dy) <= (hunter.height + receiver.height) / 2
  )) {
    return { kind: "contact", strength: 1 };
  }

  const hunterSupport = input.grounded
    ? contactSupport(hunter, input.floorY, input.platforms)
    : null;
  const sameSupport = hunterSupport !== null &&
    hunterSupport === contactSupport(receiver, input.floorY, input.platforms);
  const footfall = clampUnit((Math.abs(input.speed) - 58) / 215);
  const vibration = sameSupport
    ? Math.max(footfall, clampUnit(input.recentImpact)) * clampUnit(1 - Math.abs(dx) / 640)
    : 0;
  const energy = input.energyObstructed
    ? 0
    : clampUnit(input.energyEmission) * clampUnit(1 - Math.hypot(dx, dy) / 920);

  if (energy >= 0.16 && energy > vibration) return { kind: "energy", strength: energy };
  if (vibration >= 0.16) return { kind: "vibration", strength: vibration };
  return null;
}

const GUARDIAN_ARENA_ROWS = [
  { id: "rn-arena-bridge", label: "Pont d’obsidienne", climbable: "rn-chain-arena" },
  { id: "rn-arena-tier", label: "Gradin du noyau", climbable: null },
] as const;
const GUARDIAN_ARENA_ROW_SECONDS = 6;
const GUARDIAN_ARENA_WARNING_SECONDS = 2;
export const GUARDIAN_ARENA_MAX_SECONDS = GUARDIAN_ARENA_ROWS.length * GUARDIAN_ARENA_ROW_SECONDS;

export function guardianArenaView(seconds: number) {
  const removed = Math.floor(seconds / GUARDIAN_ARENA_ROW_SECONDS);
  const next = GUARDIAN_ARENA_ROWS[removed];
  const remaining = (removed + 1) * GUARDIAN_ARENA_ROW_SECONDS - seconds;
  return {
    removed,
    warning: next && remaining <= GUARDIAN_ARENA_WARNING_SECONDS ? { ...next, remaining } : null,
  };
}

/** Only the two upper rows collapse. The floor and the arena dais support the exit. */
export function applyGuardianArenaCollapse(world: WorldBlueprint, seconds: number): WorldBlueprint {
  if (world.missionId !== ACHERON_VACUUM_MISSION) return world;
  const removed = GUARDIAN_ARENA_ROWS.slice(0, guardianArenaView(seconds).removed);
  if (!removed.some(row => world.platforms.some(platform => platform.id === row.id))) return world;
  const platformPresent = (id: string) => !removed.some(row => row.id === id);
  const waypointPresent = (id: string) => platformPresent(id) && !removed.some(row => row.climbable === id);
  return {
    ...world,
    platforms: world.platforms.filter(platform => platformPresent(platform.id)),
    climbables: world.climbables.filter(climbable => waypointPresent(climbable.id)),
    routes: world.routes.map(route => ({
      ...route,
      waypointIds: route.waypointIds.filter(waypointPresent),
    })),
  };
}
