import React from "react";
import { createRoot } from "react-dom/client";
import ShipBoardingEscapeV2 from "../../app/game/ShipBoardingEscapeV2";
import styles from "../../app/game/ShipBoardingV1.module.css";
import { defaultSave } from "../../app/game/save";
import { createShipBoardingV1 } from "../../app/game/systems/shipBoardingV1";
import { boardingCaptiveWitnessV10 } from "../../app/game/systems/shipBoardingCaptivesV10";
import { prepareBoardingReturnV2, type BoardingEscapeStateV2 } from "../../app/game/systems/shipBoardingResolutionV2";
import { captureShipBoardingResumeV4, resumeMatchesAuthoredRouteV4 } from "../../app/game/systems/shipBoardingResumeV4";

const scenario = new URLSearchParams(location.search).get("scenario") ?? "release";
const owner = "2026-12-08T10:00:00.000Z";
const save = defaultSave(owner);
const boarding = Array.from({ length: 64 }, (_, seed) => createShipBoardingV1({
  direction: "attack", shipClassId: "barge-ecorcheuse", seed: seed + 1, approach: "stealth",
})).find(ship => ship.errors.length === 0 && ship.captivesV10.length === 1)!;
if (!boarding) throw new Error("No authored captive available for the test fixture");
const world = boarding.level.world;
const contact = { tripId: "voyage-v159-4", contactId: "browser-qa-barge",
  routeId: "route-oseris-cinder", atLeg: 2, shipClassId: "barge-ecorcheuse", seed: boarding.briefing.seed };
const carry = scenario.startsWith("carry");
const hatch = scenario === "hatch";
const sourcePlayer = { x: hatch ? 0 : 148, y: world.floorY - 120,
  width: 64, height: 120, velocityY: 0, grounded: true };
// Reproducible actor poses inside the unchanged generated ship. This is a
// component QA fixture, not a played campaign encounter or a granted rescue.
const sourceCaptive = { ...boarding.captivesV10[0], x: hatch ? 24 : 160,
  y: world.floorY - 94, health: carry ? 0 : 60,
  status: carry ? "downed" as const : hatch ? "freed" as const : "restrained" as const,
  velocityX: 0, velocityY: 0, grounded: true };
const witness = boardingCaptiveWitnessV10("barge-ecorcheuse", [sourceCaptive]);
const crew = carry ? {
  runId: "boarding-v6:" + contact.tripId + ":" + contact.contactId,
  plan: { version: 1 as const, method: "ship" as const, team: "triad" as const,
    memberIds: ["karhek", "saketh"] as const },
  members: [
    { id: "karhek" as const, x: 180, y: world.floorY - 56, health: 0, maxHealth: 100,
      status: "downed" as const, order: "follow" as const },
    { id: "saketh" as const, x: 380, y: world.floorY - 56, health: 120, maxHealth: 120,
      status: "active" as const, order: "hold" as const },
  ],
} : undefined;
const geometry = {
  width: world.width, floorY: world.floorY, minY: world.minY ?? 0, player: sourcePlayer,
  platforms: world.platforms.map(({ id, x, y, width, height, collision }) => ({ id, x, y, width, height, collision })),
  climbables: world.climbables.map(({ id, kind, x, y, width, height }) => ({ id, kind, x, y, width, height })),
  hazards: world.hazards.map(({ id, kind, x, y, width, height, damagePerSecond, cycle }) =>
    ({ id, kind, x, y, width, height, damagePerSecond, cycle: cycle ?? null })),
};
const vitals = { health: 100, maxHealth: 100, energy: 100, maxEnergy: 100 };
const position = { x: sourcePlayer.x + sourcePlayer.width / 2, worldWidth: world.width };
const base = { outcome: "captured" as const, dishonour: 0, hostileAlertsV2: 0,
  exitVitalsV2: vitals, exitPositionV3: position, survivingHostilesV3: [],
  boardingCaptivesWitnessV10: witness, ...(crew ? { boardingCrewWitnessV6: crew } : {}) };
const initial = prepareBoardingReturnV2(boarding.briefing.decks, boarding.briefing.seed,
  "stealth", 0, vitals, [], position, 100, geometry.hazards, 0, crew, geometry, witness);
const firstCheckpoint = captureShipBoardingResumeV4(owner, contact, "stealth", "leave", base, initial);
const qa = {
  scenario, initial,
  samples: [] as { state: BoardingEscapeStateV2; valid: boolean; accepted: boolean; time: number }[],
  finished: [] as BoardingEscapeStateV2[], sounds: [] as string[], accept: true,
  fixture: { seed: boarding.briefing.seed, levelId: boarding.level.id, worldWidth: world.width,
    captiveId: sourceCaptive.id, checkpointValid: !!firstCheckpoint,
    authoredRouteValid: !!firstCheckpoint && resumeMatchesAuthoredRouteV4(firstCheckpoint, boarding.briefing.decks),
    platforms: geometry.platforms.length, ladders: geometry.climbables.length },
};
(window as unknown as { qa: typeof qa }).qa = qa;
if (!firstCheckpoint) throw new Error("Initial component fixture failed the real checkpoint validator");

createRoot(document.getElementById("root")!).render(
  <main className={styles.shell} data-qa-scenario={scenario}>
    <ShipBoardingEscapeV2 initial={initial} appearance={save.appearance} loadout={save.loadout}
      world={world} onSound={sound => qa.sounds.push(sound)}
      onFinish={state => qa.finished.push(JSON.parse(JSON.stringify(state)))}
      onCheckpoint={state => {
        const checked = captureShipBoardingResumeV4(owner, contact, "stealth", "leave", base, state);
        qa.samples.push({ state: JSON.parse(JSON.stringify(state)), valid: !!checked,
          accepted: qa.accept && !!checked, time: performance.now() });
        return qa.accept && !!checked;
      }} />
  </main>,
);
