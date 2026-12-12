import type { SaveGame } from "../types";
import { HOMEWORLD_INTERIORS_V64, nearestHomeworldInteriorTargetV64 } from "./homeworldInteriorsV64";
import { resolveHomeworldLocationV77 } from "./homeworldLocationV77";
import { nearbyShipInterior25dInteraction } from "./shipInterior25d";

export interface BiomaskWorkshopObservationV2 { roomId: string; x: number; y: number }
export type BiomaskWorkshopObserverV2 = () => BiomaskWorkshopObservationV2 | null;
export type BiomaskWorkshopPresenceV2 = {
  kind: "ship-armory" | "homeworld-forge" | "remote";
  inInteractionRange: boolean;
};
const REMOTE: BiomaskWorkshopPresenceV2 = { kind: "remote", inInteractionRange: false };

/** The city save records the actual actor. Opening a menu never grants workshop presence. */
export function homeworldBiomaskWorkshopPresenceV2(save: Pick<SaveGame, "createdAt" | "homeworld">): BiomaskWorkshopPresenceV2 {
  const position = save.homeworld.locationV77;
  if (!position || position.ownerCreatedAt !== save.createdAt || position.interiorId !== "deep-forge" || !position.local) return REMOTE;
  const resolved = resolveHomeworldLocationV77(position, save.createdAt);
  if (!resolved.restored || resolved.interiorId !== "deep-forge") return REMOTE;
  const room = HOMEWORLD_INTERIORS_V64.find(candidate => candidate.buildingId === "deep-forge");
  const target = room ? nearestHomeworldInteriorTargetV64(room, resolved.actor) : null;
  return target?.kind === "point" && target.pointId === "forge-service"
    ? { kind: "homeworld-forge", inInteractionRange: true } : REMOTE;
}

/** Re-read the still-mounted ship actor, including when its service overlay pauses walking. */
export function shipBiomaskWorkshopPresenceV2(observation: BiomaskWorkshopObservationV2 | null): BiomaskWorkshopPresenceV2 {
  if (!observation || observation.roomId !== "wall-armory" || !Number.isFinite(observation.x) || !Number.isFinite(observation.y)) return REMOTE;
  const target = nearbyShipInterior25dInteraction("wall-armory", observation);
  return target?.type === "service" && target.station.id === "wall-armory"
    ? { kind: "ship-armory", inInteractionRange: true } : REMOTE;
}
