import type { SaveGame } from "../types";
import { HOMEWORLD_INTERIORS_V64, nearestHomeworldInteriorTargetV64 } from "./homeworldInteriorsV64";
import { resolveHomeworldLocationV77 } from "./homeworldLocationV77";
import { nearbyShipInterior25dInteraction } from "./shipInterior25d";
import type { PlayerWorkshopPresenceV1 } from "./playerProstheticsV1";

export interface PlayerMedicalStationObservationV1 { roomId: string; x: number; y: number }
export type PlayerMedicalStationObserverV1 = () => PlayerMedicalStationObservationV1 | null;

/** Location is the actual persisted city actor; opening an interface grants no proximity. */
export function playerHomeworldWorkshopPresenceV1(save: Pick<SaveGame, "createdAt" | "homeworld">): PlayerWorkshopPresenceV1 {
  const position = save.homeworld.locationV77;
  if (!position || position.ownerCreatedAt !== save.createdAt || position.interiorId !== "clan-lodge" || !position.local)
    return { kind: "remote" };
  const resolved = resolveHomeworldLocationV77(position, save.createdAt);
  if (!resolved.restored || resolved.interiorId !== "clan-lodge") return { kind: "remote" };
  const room = HOMEWORLD_INTERIORS_V64.find(candidate => candidate.buildingId === "clan-lodge");
  const target = room ? nearestHomeworldInteriorTargetV64(room, resolved.actor) : null;
  return target?.kind === "point" && target.pointId === "medbay-service"
    ? { kind: "homeworld-interior", buildingId: "clan-lodge", pointId: "medbay-service", inInteractionRange: true }
    : { kind: "remote" };
}

/** Re-evaluates the native ship geometry on every request, including while its overlay suspends movement. */
export function playerShipWorkshopPresenceV1(observation: PlayerMedicalStationObservationV1 | null): PlayerWorkshopPresenceV1 {
  if (!observation || observation.roomId !== "medical-bay" || !Number.isFinite(observation.x) || !Number.isFinite(observation.y))
    return { kind: "remote" };
  const target = nearbyShipInterior25dInteraction("medical-bay", observation);
  return target?.type === "service" && target.station.id === "medical-bay"
    ? { kind: "ship", roomId: "medbay", atTreatmentStation: true }
    : { kind: "remote" };
}
