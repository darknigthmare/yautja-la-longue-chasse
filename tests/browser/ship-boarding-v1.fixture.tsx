import React from "react";
import { createRoot } from "react-dom/client";
import { ShipBoardingV1 } from "../../app/game/ShipBoardingV1";
import { defaultSave } from "../../app/game/save";
import {
  shipBoardingToEncounterOutcomeV1, spaceBattleBoardingToShipBoardingV1, type ShipBoardingResultV1,
} from "../../app/game/systems/shipBoardingV1";

/**
 * Component host for browser QA of the on-foot boarding. The hunter is a
 * synthetic default save; ShipBoardingV1, HuntCanvas, the level and the assets
 * are real. The ship props come through the real space-battle adapter.
 * Query: ?direction=attack|defence&class=<space-battle class id>&seed=<int>.
 */
const query = new URLSearchParams(location.search);
const seed = Number(query.get("seed") ?? 20261205);
const shipClassId = query.get("class") ?? "barge-ecorcheuse";
const launch = spaceBattleBoardingToShipBoardingV1(query.get("direction") === "defence"
  ? { outcome: "boarding-defence", attackerShipClassId: shipClassId, seed }
  : { outcome: "boarding-attack", targetShipClassId: shipClassId, seed });
const save = defaultSave("2026-12-05T10:00:00.000Z");
const log = { completions: [] as ShipBoardingResultV1[], encounterOutcomes: [] as string[], exits: 0 };
(window as unknown as { __shipBoardingQa: typeof log }).__shipBoardingQa = log;

function Host() {
  const [done, setDone] = React.useState<string | null>(null);
  if (done) return <p data-ship-boarding-qa-done={done}>Retour à la passerelle : {done}</p>;
  return <ShipBoardingV1 {...launch} loadout={save.loadout} inventory={save.inventory} appearance={save.appearance}
    difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
    huntAccessibility={save.settings.huntAccessibility} reducedGore={save.settings.reducedGore}
    screenShake={false} highContrastVision={save.settings.highContrastVision}
    onComplete={(result) => {
      log.completions.push(result);
      log.encounterOutcomes.push(shipBoardingToEncounterOutcomeV1(result));
      setDone(result.outcome);
    }}
    onExit={() => { log.exits += 1; setDone("exit"); }} />;
}
createRoot(document.getElementById("root")!).render(<Host />);
