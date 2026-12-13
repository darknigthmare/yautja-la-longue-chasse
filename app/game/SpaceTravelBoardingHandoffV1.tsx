"use client";

import { useState } from "react";
import { ShipBoardingV1, type ShipBoardingV1Props } from "./ShipBoardingV1";
import type { ShipBoardingResultV1 } from "./systems/shipBoardingV1";
import type { ShipBoardingResumeV4 } from "./systems/shipBoardingResumeV4";
import { inspectShipBoardingNativeResumeV13, type ShipBoardingSavedResumeV13 } from "./systems/shipBoardingNativeResumeV13";
import { inspectShipBoardingNativeResumeV14, type BoardingNativeConfigurationV14 } from "./systems/shipBoardingNativeResumeV14";
import type { BoardingNativeTerminalSupportsV14 } from "./systems/shipBoardingSupportCampaignV14";
import type { HuntPersistencePayload } from "./HuntCanvas";
import type { BoardingApproachV2, BoardingEscapeStateV2 } from "./systems/shipBoardingResolutionV2";
import { resumeMatchesAuthoredRouteV4 } from "./systems/shipBoardingResumeV4";
import { sameBoardingWorldV7 } from "./systems/shipBoardingReturnPhysicsV7";
import { matchingAuthoredBoardingCaptivesV10 } from "./systems/shipBoardingCaptivesV10";
import { createIntegratedShipBoardingV14 } from "./systems/shipBoardingLayoutV14";
import { spaceTravelBoardingLaunchV1, type SpaceTravelContactV1 } from "./systems/spaceTravelBoardingV1";

/** The hunter and settings the on-foot boarding needs, taken from the campaign save by the owner. */
export type SpaceTravelBoardingHunterV1 = Pick<ShipBoardingV1Props, "loadout" | "inventory" | "appearance" | "difficulty"
  | "controlBindings" | "huntAccessibility" | "reducedGore" | "screenShake" | "highContrastVision"
  | "supportSortieV2" | "fieldSupplyFlightV3" | "biomaskFlightV2" | "reducedMotion" | "personalShipId" | "onSound" | "playerShipId" | "boardingCrewCandidatesV6">;

/**
 * Hand-off from a space-route contact to the on-foot boarding: boarding a ship
 * met on the way (attack) or defending one's own ship (defence). Covers the
 * viewport. `onComplete` fires once with the boarding's result; `onExit`
 * (attack only) leaves the briefing or a confirmed suspended native encounter,
 * and reports no result.
 *
 * Load it lazily inside `Suspense`: it pulls the hunt runtime.
 *
 * @example
 * const SpaceTravelBoardingHandoffV1 = lazy(() => import("./SpaceTravelBoardingHandoffV1"));
 * <SpaceTravelBoardingHandoffV1 contact={contact} hunter={hunter} onComplete={settle} onExit={close} />
 */
export default function SpaceTravelBoardingHandoffV1({ contact, hunter, onComplete, onExit,
  resume, onCheckpoint, onNativeCheckpoint, onNativeCheckpointV14, onNativeResult }: {
  contact: SpaceTravelContactV1;
  hunter: SpaceTravelBoardingHunterV1;
  onComplete(result: ShipBoardingResultV1): void;
  onExit(): void;
  resume?: ShipBoardingSavedResumeV13 | null;
  onCheckpoint?(state: BoardingEscapeStateV2,
    decision: ShipBoardingResumeV4["decision"], base: ShipBoardingResultV1): boolean;
  onNativeCheckpoint?(base: ShipBoardingResultV1, persistence: HuntPersistencePayload): boolean;
  onNativeCheckpointV14?(approach: BoardingApproachV2, configuration: BoardingNativeConfigurationV14,
    base: ShipBoardingResultV1 | null, persistence: HuntPersistencePayload): boolean;
  onNativeResult?(result: ShipBoardingResultV1, reports?: BoardingNativeTerminalSupportsV14): boolean;
}) {
  // Newly persisted frames are not new mount instructions. The current native
  // instance owns its live actors until the player explicitly leaves this host.
  const [entryResume] = useState(resume ?? null);
  const authored = entryResume && contact.direction === "attack" ? createIntegratedShipBoardingV14({
    direction: contact.direction, shipClassId: contact.shipClassId, seed: contact.seed,
    enemyName: contact.shipName, approach: entryResume.approach,
  }, entryResume.version === 3 ? entryResume.nativeV14.snapshot.checkpoint
    : entryResume.version === 2 ? entryResume.nativeV13.snapshot.checkpoint : undefined, entryResume.version === 1) : null;
  const bindingMatches = entryResume && entryResume.tripId === contact.tripId && entryResume.contactId === contact.contactId &&
    entryResume.routeId === contact.routeId && entryResume.atLeg === contact.atLeg && entryResume.seed === contact.seed &&
    entryResume.shipClassId === contact.shipClassId;
  const restored = entryResume && authored && bindingMatches &&
    (entryResume.version === 3
      ? inspectShipBoardingNativeResumeV14(entryResume, entryResume.ownerCreatedAt).status === "valid"
      : (entryResume.version === 2
        ? inspectShipBoardingNativeResumeV13(entryResume, entryResume.ownerCreatedAt).status === "valid"
        : resumeMatchesAuthoredRouteV4(entryResume, authored.briefing.decks) &&
          (!entryResume.escape.returnWorldV7 || sameBoardingWorldV7(entryResume.escape.returnWorldV7, authored.level.world))) &&
        matchingAuthoredBoardingCaptivesV10(
          entryResume.baseResult.boardingCaptivesWitnessV10, authored.captivesV10))
    ? entryResume : null;
  if (entryResume && !restored) return <div role="alert" data-boarding-resume-incompatible
    style={{ position: "fixed", inset: 0, zIndex: 2147483000,
      overflow: "auto", padding: 32, background: "#05080a", color: "#ecf4ed" }}>
    <h2>Le plan du vaisseau ne correspond pas au point de reprise</h2>
    <p>La progression enregistrée n’a pas été modifiée et aucune récompense n’a été validée.
      {entryResume.version === 3
        ? " Retourne à la carte ; ce point de reprise reste conservé et nécessite une version compatible des ponts pour continuer."
        : " Retourne à la carte, puis abandonne explicitement ce point de reprise pour recommencer l’abordage si la version des ponts a changé."}</p>
    <button type="button" onClick={onExit}>Retour à la carte spatiale</button>
  </div>;
  return <div data-space-travel-boarding={contact.direction} data-contact-id={contact.contactId}
    style={{ position: "fixed", inset: 0, zIndex: 2147483000, overflow: "auto", background: "#05080a" }}>
    <ShipBoardingV1 {...spaceTravelBoardingLaunchV1(contact)} {...hunter}
      boardingRunIdV6={"boarding-v6:" + contact.tripId + ":" + contact.contactId}
      resume={restored} onEscapeCheckpoint={onCheckpoint} onNativeCheckpoint={onNativeCheckpoint}
      onNativeCheckpointV14={onNativeCheckpointV14}
      onNativeResult={onNativeResult}
      onComplete={onComplete} onExit={onExit} />
  </div>;
}
