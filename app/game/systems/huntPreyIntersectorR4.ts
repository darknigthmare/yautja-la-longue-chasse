import { getWorldScreenAtX, worldScreensFor } from "../worldScreens";
import type { WristcompEntry } from "./huntWristcomp";

/**
 * SYS-01 R4: one physically connected, authored two-sector route for Vey.
 * Neither a teleport, a general path-finder, nor an interplanetary transfer.
 * Every endpoint and transition is derived from the existing V1 world atlas.
 */
export interface PreyIntersectorRouteR4 {
  version: 1;
  missionId: "jungle-vey";
  fromScreenId: "jungle-camp" | "jungle-arena";
  toScreenId: "jungle-camp" | "jungle-arena";
  connectionId: string;
  boundaryX: number;
  destinationX: number;
  direction: -1 | 1;
}

export interface PreyLastSeenR4 {
  version: 1;
  sectorId: "jungle-camp" | "jungle-arena";
  connectionId: string;
  worldX: number;
}

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** A single walk transition in the original authored graph; other doors are not assumed passable. */
function routeFromSector(fromId: string): PreyIntersectorRouteR4 | null {
  if (fromId !== "jungle-camp" && fromId !== "jungle-arena") return null;
  const layout = worldScreensFor("jungle-vey");
  const toId = fromId === "jungle-camp" ? "jungle-arena" : "jungle-camp";
  const from = layout.screens.find(item => item.id === fromId);
  const to = layout.screens.find(item => item.id === toId);
  const edge = layout.connections.find(item =>
    item.mode === "walk" &&
    (item.fromScreenId === fromId && item.toScreenId === toId ||
      item.fromScreenId === toId && item.toScreenId === fromId));
  if (!from || !to || !edge || from.endX !== to.startX && to.endX !== from.startX) return null;
  const direction: -1 | 1 = to.startX > from.startX ? 1 : -1;
  const waypoint = to.startX + (to.endX - to.startX) * (to.id === "jungle-arena" ? .57 : .45);
  if (waypoint < 0 || waypoint >= layout.worldWidth || Math.abs(waypoint - edge.transitionX) < 100) return null;
  return {
    version: 1, missionId: "jungle-vey",
    fromScreenId: fromId, toScreenId: toId, connectionId: edge.id,
    boundaryX: edge.transitionX, destinationX: waypoint, direction,
  };
}

export function intersectorRouteForPreyR4(
  missionId: string, actorCenterX: number,
): PreyIntersectorRouteR4 | null {
  if (missionId !== "jungle-vey" || !finite(actorCenterX)) return null;
  const sector = getWorldScreenAtX("jungle-vey", actorCenterX);
  const route = routeFromSector(sector.id);
  if (!route || (route.destinationX - actorCenterX) * route.direction <= 100) return null;
  return route;
}

/** Recheck all saved geometry against the source graph, not just a numeric range. */
export function validIntersectorRouteR4(raw: unknown): raw is PreyIntersectorRouteR4 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const item = raw as Record<string, unknown>;
  const canonical = typeof item.fromScreenId === "string" ? routeFromSector(item.fromScreenId) : null;
  return Boolean(canonical && Object.entries(canonical).every(([key, value]) => item[key] === value));
}

export function crossedIntersectorBoundaryR4(
  route: PreyIntersectorRouteR4, previousX: number, nextX: number,
): boolean {
  if (!validIntersectorRouteR4(route) || !finite(previousX) || !finite(nextX)) return false;
  return route.direction === 1
    ? previousX < route.boundaryX && nextX >= route.boundaryX
    : previousX >= route.boundaryX && nextX < route.boundaryX;
}

/** A single sector clue refers to a real visited corridor, never a new enemy. */
export function lastSeenPreyAfterRouteR4(
  route: PreyIntersectorRouteR4 | null, worldX: number,
): PreyLastSeenR4 | null {
  if (!route || !validIntersectorRouteR4(route) || !finite(worldX) ||
      Math.abs(worldX - route.destinationX) > 1.01) return null;
  const screen = getWorldScreenAtX("jungle-vey", worldX);
  if (screen.id !== route.toScreenId) return null;
  return {
    version: 1, sectorId: route.toScreenId, connectionId: route.connectionId, worldX: route.destinationX,
  };
}

export function normalizePreyLastSeenR4(raw: unknown): PreyLastSeenR4 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const x = raw as Record<string, unknown>;
  if (x.version !== 1 || !finite(x.worldX) ||
      typeof x.sectorId !== "string" || typeof x.connectionId !== "string") return null;
  for (const origin of ["jungle-camp", "jungle-arena"]) {
    const route = routeFromSector(origin);
    if (!route || route.toScreenId !== x.sectorId || route.connectionId !== x.connectionId) continue;
    const canonical = lastSeenPreyAfterRouteR4(route, x.worldX);
    if (canonical) return canonical;
  }
  return null;
}

export function preySectorLabelR4(sectorId: string): string | null {
  const route = routeFromSector(sectorId);
  const other = sectorId === "jungle-camp" || sectorId === "jungle-arena"
    ? worldScreensFor("jungle-vey").screens.find(item => item.id === sectorId)
    : null;
  return route && other ? other.label : null;
}


/** Physical last-known evidence. Accepted by the existing wristcomp signature codec. */
export const OLD_PREY_EVIDENCE_ID_R4 = "signature:prey-r4:trophy-vey" as const;

export interface OldPreyEvidenceScanR4 {
  missionId: string;
  targetId: string;
  phase: string;
  lastSeen: unknown;
  targetAlreadyScanned: boolean;
  hunter: { x: number; y: number };
  bossWidth: number;
  floorY: number;
  scanRange: number;
  elapsedSeconds: number;
}

/**
 * A historical clue may enter the wristcomp only after an actual nearby
 * biomask scan. The location is validated against the real world graph.
 * It is not a new enemy, not a live position and not an honor/trophy receipt.
 */
export function oldPreyEvidenceScanR4(input: OldPreyEvidenceScanR4): WristcompEntry | null {
  if (input.missionId !== "jungle-vey" || input.targetId !== "trophy-vey" ||
      input.phase !== "target" || input.targetAlreadyScanned ||
      !finite(input.hunter.x) || !finite(input.hunter.y) ||
      !finite(input.bossWidth) || input.bossWidth <= 0 || input.bossWidth > 500 ||
      !finite(input.floorY) || !finite(input.scanRange) ||
      input.scanRange <= 0 || input.scanRange > 1000 ||
      !finite(input.elapsedSeconds) || input.elapsedSeconds < 0) return null;
  const last = normalizePreyLastSeenR4(input.lastSeen);
  if (!last) return null;
  const x = last.worldX + input.bossWidth / 2;
  const y = input.floorY - 40;
  if (Math.hypot(input.hunter.x - x, input.hunter.y - y) > input.scanRange) return null;
  return {
    id: OLD_PREY_EVIDENCE_ID_R4,
    kind: "signature",
    label: "Ancienne piste de Vey — dernier passage vérifié",
    x, y, observedAt: input.elapsedSeconds,
  };
}
