"use client";

import { Suspense, lazy, useState } from "react";
import { ClanShipSpaceBattleV1, type ClanShipSpaceBattleV1Props } from "./ClanShipSpaceBattleV1";
import type { ShipBoardingV1Props } from "./ShipBoardingV1";
import type { SpaceBattleBoardingResultV1, SpaceBattleResultV1 } from "./systems/clanShipSpaceBattleV1";
import { spaceBattleBoardingToShipBoardingV1, type ShipBoardingResultV1 } from "./systems/shipBoardingV1";
import {
  spaceRouteIncidentBattleReportV1, spaceRouteIncidentPilotViewV1,
  type SpaceRouteIncidentBattleReportV1, type SpaceRouteIncidentPilotV1,
} from "./systems/spaceRouteIncidentBattleV1";

// On-foot boarding (hunt engine on a ship-interior level), loaded only when the dogfight ends in a boarding.
const ShipBoardingV1 = lazy(() => import("./ShipBoardingV1").then((module) => ({ default: module.ShipBoardingV1 })));

/** The hunter and settings the on-foot boarding needs, taken from the campaign save by the owner. */
export type SpaceRouteIncidentHunterV1 = Pick<ShipBoardingV1Props, "loadout" | "inventory" | "appearance" | "difficulty"
  | "controlBindings" | "huntAccessibility" | "reducedGore" | "screenShake" | "highContrastVision" | "onSound">;

/**
 * Hand-off from a combat route incident to the real-time space battle, then —
 * when the battle ends with grapples locked — to the on-foot boarding
 * (attacking the hostile hull or defending one's own ship). Covers the
 * viewport. `onComplete` fires once with the single report of the whole
 * engagement (`systems/spaceRouteIncidentBattleV1.ts`); `onExit` fires when
 * the player leaves from the battle briefing, before any fighting, and reports
 * nothing. Casting off from an attack boarding's briefing is a retreat; a
 * defence boarding that cannot be played (its only exit is the level-error
 * screen) reports nothing and leaves the incident pending.
 *
 * Load it lazily inside `Suspense`: it pulls the battle canvas.
 *
 * @example
 * const SpaceRouteIncidentBattleHandoffV1 = lazy(() => import("./SpaceRouteIncidentBattleHandoffV1"));
 * <SpaceRouteIncidentBattleHandoffV1 pilot={pilot} hunter={hunter} onComplete={settle} onExit={close} />
 */
export default function SpaceRouteIncidentBattleHandoffV1({ pilot, hunter, suspended = false, pilotAssist,
  initialHullPercent, onComplete, onExit }: {
  pilot: SpaceRouteIncidentPilotV1;
  hunter: SpaceRouteIncidentHunterV1;
  /** V161 physical instance, read from the campaign's durable hull journal. */
  initialHullPercent?: number;
  /** Freezes the battle while the owning screen is suspended (settings, modal). */
  suspended?: boolean;
  /** Scripted helm for QA captures; see `ClanShipSpaceBattleV1`. */
  pilotAssist?: ClanShipSpaceBattleV1Props["pilotAssist"];
  onComplete(report: SpaceRouteIncidentBattleReportV1): void;
  onExit(): void;
}) {
  const [boarding, setBoarding] = useState<SpaceBattleBoardingResultV1 | null>(null);
  const conclude = (battle: SpaceBattleResultV1, fought: ShipBoardingResultV1 | null) => {
    // Only the actual on-screen battle supplies this opt-in hull observation.
    // The full report is written atomically with the sourced incident choice.
    const report = spaceRouteIncidentBattleReportV1(battle, fought, { observeHull: true });
    // An unreadable result cannot name a choice: the incident stays pending with its two buttons.
    if (report) onComplete(report); else onExit();
  };
  return <div data-space-route-incident-battle={pilot.incidentId} data-stage={boarding ? boarding.outcome : "battle"}
    style={{ position: "fixed", inset: 0, zIndex: 2147483000, overflow: "auto", background: "#05080a" }}>
    {boarding
      ? <Suspense fallback={<p role="status">{spaceRouteIncidentPilotViewV1(pilot).loading}</p>}>
        <ShipBoardingV1 {...spaceBattleBoardingToShipBoardingV1(boarding)} {...hunter} suspended={suspended}
          onComplete={(result) => conclude(boarding, result)}
          onExit={() => conclude(boarding, null)} />
      </Suspense>
      : <ClanShipSpaceBattleV1 seed={pilot.seed} encounterId={pilot.encounterId} enemyName={pilot.enemyName}
        initialHullPercent={initialHullPercent}
        suspended={suspended} pilotAssist={pilotAssist}
        onComplete={(result) => conclude(result, null)} onExit={onExit} onBoarding={setBoarding} />}
  </div>;
}
