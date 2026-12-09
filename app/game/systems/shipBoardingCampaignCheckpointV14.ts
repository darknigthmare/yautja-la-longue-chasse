import type { SaveGame } from "../types";
import type { HuntPersistencePayload } from "../HuntCanvas";
import { pendingSpaceTravelContactV1, type SpaceTravelContactV1 } from "./spaceTravelBoardingV1";
import { spacePersonalShipV159 } from "./spaceRoutesV159";
import { matchingShipBoardingResumeV4 } from "./shipBoardingResumeV4";
import { boardingNativeResumeCanAdvanceV14, captureShipBoardingNativeResumeV14,
  type BoardingNativeConfigurationV14, type ShipBoardingNativeResumeV14 } from "./shipBoardingNativeResumeV14";
import type { BoardingApproachV2 } from "./shipBoardingResolutionV2";
import type { ShipBoardingResultV1 } from "./shipBoardingV1";

/** Prepare only the checkpoint belonging to the campaign's actual pending
 * contact. The owner must still confirm its normal SaveGame transaction before
 * returning true to Canvas; preparation alone never acknowledges durability. */
export function prepareShipBoardingNativeCheckpointV14(
  current: SaveGame, contact: SpaceTravelContactV1, approach: BoardingApproachV2,
  configuration: BoardingNativeConfigurationV14, baseResult: ShipBoardingResultV1 | null,
  persistence: HuntPersistencePayload,
): ShipBoardingNativeResumeV14 | null {
  const live = pendingSpaceTravelContactV1(current.spaceRoutesV159, spacePersonalShipV159(current));
  if (!live || live.direction !== "attack" || live.contactId !== contact.contactId ||
      live.tripId !== contact.tripId || live.routeId !== contact.routeId || live.atLeg !== contact.atLeg ||
      live.shipClassId !== contact.shipClassId || live.seed !== contact.seed) return null;
  const previous = matchingShipBoardingResumeV4(current.spaceBoardingResumeV4, current.createdAt, contact);
  if (current.spaceBoardingResumeV4 && !previous || previous && previous.version !== 3) return null;
  const checkpoint = captureShipBoardingNativeResumeV14(current.createdAt, contact, approach,
    configuration, baseResult, persistence);
  if (!checkpoint) return null;
  if (previous?.version === 3) {
    return boardingNativeResumeCanAdvanceV14(previous, checkpoint) ? checkpoint : null;
  }
  // The first acknowledgement gates the insertion itself. A stale sender may
  // not invent an already-played encounter after its previous lease disappeared.
  if (checkpoint.nativeV14.phase !== "hunt" || checkpoint.nativeV14.elapsed !== 0 ||
      JSON.stringify(configuration.loadout) !== JSON.stringify(current.loadout) ||
      JSON.stringify(configuration.inventory) !== JSON.stringify(current.inventory) ||
      JSON.stringify(configuration.appearance) !== JSON.stringify(current.appearance) ||
      configuration.difficulty !== current.settings.difficultyId) return null;
  return checkpoint;
}
