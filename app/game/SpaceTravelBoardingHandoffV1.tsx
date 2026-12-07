"use client";

import { ShipBoardingV1, type ShipBoardingV1Props } from "./ShipBoardingV1";
import type { ShipBoardingResultV1 } from "./systems/shipBoardingV1";
import type { ShipBoardingResumeV4 } from "./systems/shipBoardingResumeV4";
import type { BoardingEscapeStateV2 } from "./systems/shipBoardingResolutionV2";
import { resumeMatchesAuthoredRouteV4 } from "./systems/shipBoardingResumeV4";
import { createShipBoardingV1 } from "./systems/shipBoardingV1";
import { spaceTravelBoardingLaunchV1, type SpaceTravelContactV1 } from "./systems/spaceTravelBoardingV1";

/** The hunter and settings the on-foot boarding needs, taken from the campaign save by the owner. */
export type SpaceTravelBoardingHunterV1 = Pick<ShipBoardingV1Props, "loadout" | "inventory" | "appearance" | "difficulty"
  | "controlBindings" | "huntAccessibility" | "reducedGore" | "screenShake" | "highContrastVision" | "onSound" | "playerShipId">;

/**
 * Hand-off from a space-route contact to the on-foot boarding: boarding a ship
 * met on the way (attack) or defending one's own ship (defence). Covers the
 * viewport. `onComplete` fires once with the boarding's result; `onExit`
 * (attack only) fires when the player casts off from the briefing, before any
 * fighting, and reports no result.
 *
 * Load it lazily inside `Suspense`: it pulls the hunt runtime.
 *
 * @example
 * const SpaceTravelBoardingHandoffV1 = lazy(() => import("./SpaceTravelBoardingHandoffV1"));
 * <SpaceTravelBoardingHandoffV1 contact={contact} hunter={hunter} onComplete={settle} onExit={close} />
 */
export default function SpaceTravelBoardingHandoffV1({ contact, hunter, onComplete, onExit,
  resume, onCheckpoint }: {
  contact: SpaceTravelContactV1;
  hunter: SpaceTravelBoardingHunterV1;
  onComplete(result: ShipBoardingResultV1): void;
  onExit(): void;
  resume?: ShipBoardingResumeV4 | null;
  onCheckpoint?(state: BoardingEscapeStateV2,
    decision: ShipBoardingResumeV4["decision"], base: ShipBoardingResultV1): boolean;
}) {
  const restored = resume && contact.direction === "attack" &&
    resumeMatchesAuthoredRouteV4(resume, createShipBoardingV1({
      direction: contact.direction, shipClassId: contact.shipClassId, seed: contact.seed,
      enemyName: contact.shipName, approach: resume.approach,
    }).briefing.decks) ? resume : null;
  return <div data-space-travel-boarding={contact.direction} data-contact-id={contact.contactId}
    style={{ position: "fixed", inset: 0, zIndex: 2147483000, overflow: "auto", background: "#05080a" }}>
    <ShipBoardingV1 {...spaceTravelBoardingLaunchV1(contact)} {...hunter}
      resume={restored} onEscapeCheckpoint={onCheckpoint}
      onComplete={onComplete} onExit={onExit} />
  </div>;
}
