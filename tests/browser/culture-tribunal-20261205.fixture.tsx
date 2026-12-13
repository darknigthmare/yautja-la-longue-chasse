import { useState } from "react";
import { createRoot } from "react-dom/client";
import HonorTribunalPanelV147, { type TribunalUpdateV147 } from "../../app/game/HonorTribunalPanelV147";
import { MISSIONS } from "../../app/game/data";
import {
  applyMissionResult, applyTribunalActionToSaveV147, defaultSave, loadSave,
  normalizeSave, SAVE_STORAGE_KEY, writeSaveWithStatus,
} from "../../app/game/save";
import { recordInfractionV147, type TribunalActionV147 } from "../../app/game/systems/honorTribunalV147";
import { createPlanetArrival } from "../../app/game/systems/planetArrival";
import type { PlanetArrivalRun } from "../../app/game/systems/planetArrivalRun";
import { settleTribunalReparationHuntV147 } from "../../app/game/systems/tribunalReparationHuntV147";
import { bindTribunalReparationDepartureV147 } from "../../app/game/systems/tribunalReparationSaveV147";
import { DEFAULT_SHIP_ID } from "../../app/game/shipCatalogue";
import type { MissionResult, SaveGame } from "../../app/game/types";
import styles from "../../app/game/JusticePanel.module.css";

const OWNER = "2026-12-05T05:00:00.000Z";
const SENTENCED = "2026-12-05T06:00:00.000Z";
const RETURNED = "2026-12-05T07:00:00.000Z";
const scenario = new URLSearchParams(location.search).get("scenario") ?? "unsupported";

/** Prepared entry states for isolated UI verification, not a played campaign. */
function prepare(): SaveGame {
  let save = defaultSave(OWNER);
  save.profile.honor = 6000;
  save.profile.rankId = "elite";
  save.profile.acquiredRankIdV166 = "elite";
  if (scenario === "relay") {
    const record = recordInfractionV147(null, {
      kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: SENTENCED,
      source: { owner: "hunt-v1", missionId: "jungle-vey", target: "local" }, witnesses: [],
      traces: [{ id: "mask-jungle-vey-local", kind: "mask-recording", label: "Constat local de Vey", shows: "act" }],
    });
    if (!record) throw new Error("Missing local record");
    return normalizeSave({ ...save, tribunalV147: record.tribunal });
  }
  const recorded = recordInfractionV147(null, {
    kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: SENTENCED,
    witnesses: [], traces: [{ id: "mask-local", kind: "mask-recording", label: scenario === "unsupported"
      ? "Le relevé montre une entrave, sans identifier l’auteur du coup"
      : "Le relevé montre une arme lâchée avant le coup mortel", shows: scenario === "unsupported" ? "constraint" : "act" }],
  })!;
  save = normalizeSave({ ...save, tribunalV147: recorded.tribunal });
  if (scenario !== "unsupported") {
    const actions: TribunalActionV147[] = [
      { type: "open-trial", infractionId: recorded.infractionId }, { type: "hear-accusation" },
      { type: "close-evidence" }, { type: "close-witnesses" }, { type: "hear-verdict" },
    ];
    for (const action of actions) {
      const applied = applyTribunalActionToSaveV147(save, action, SENTENCED);
      if (!applied.result.ok) throw new Error(applied.result.message);
      save = normalizeSave({ ...save, ...applied.update, updatedAt: SENTENCED });
    }
  }
  if (scenario === "ready") {
    const mission = MISSIONS[0];
    const arrival = createPlanetArrival({ ownerCreatedAt: save.createdAt, runId: "culture-tribunal-browser-return",
      missionId: mission.id, encounterRun: 0, personalShipId: DEFAULT_SHIP_ID, hunterPresetId: save.appearance.presetId });
    const run: PlanetArrivalRun = { version: 1, ownerCreatedAt: save.createdAt, runId: arrival.runId,
      startedAt: "2026-12-05T06:10:00.000Z", difficultyId: "hunter", configuration: JSON.parse(JSON.stringify({
        inventory: save.inventory, loadout: save.loadout, appearance: save.appearance,
        visualOptions: { screenShake: true, reducedGore: false, highContrastVision: false },
        gauntletVariantId: "standard", elapsedSeconds: 0,
      })) };
    save = { ...save, tribunalV147: bindTribunalReparationDepartureV147(save, arrival, run) };
    const result: MissionResult = {
      missionId: mission.id, difficultyId: "hunter", outcome: "success", score: 80,
      elapsedSeconds: 240, completedObjectiveIds: mission.objectives.map(objective => objective.id),
      honorEvents: mission.honorRules.map(rule => ({ id: `honor-rule:${rule.id}`, label: rule.label,
        kind: rule.condition === "target-scanned-before-strike" ? "scan" : "objective", value: rule.bonus })),
      trophyQuality: "blooded", trophyClaims: [{ id: "qa-tribunal-vey", definitionId: mission.trophy.id,
        targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId,
        condition: "intact", quality: "blooded" }],
      harvestEncounterRunV112: 0, kills: 1, scans: 1, secondWindUsed: false, completedAt: RETURNED,
    };
    save = settleTribunalReparationHuntV147(save, applyMissionResult(save, result), result, {
      ownerSaveCreatedAt: save.createdAt, missionId: mission.id, encounterRun: arrival.encounterRun,
      startedAt: run.startedAt, runId: run.runId,
    });
    if (save.tribunalV147?.reparation?.hunt?.outcome !== "success") throw new Error("The prepared modern hunt did not supply its receipt.");
  }
  return save;
}

const stored = localStorage.getItem(SAVE_STORAGE_KEY);
const start = stored ? loadSave(localStorage) : writeSaveWithStatus(prepare(), localStorage).save;
declare global { interface Window { __cultureTribunalRead: () => SaveGame; __cultureTribunalScenario: string } }
window.__cultureTribunalRead = () => loadSave(localStorage);
window.__cultureTribunalScenario = scenario;

function Fixture() {
  const [save, setSave] = useState(start);
  function commit(update: TribunalUpdateV147): boolean {
    const result = writeSaveWithStatus({ ...save, ...update, updatedAt: new Date().toISOString() }, localStorage);
    if (!result.persisted) return false;
    setSave(result.save);
    return true;
  }
  return <main className={styles.panel} data-embedded="true" data-culture-tribunal-fixture={scenario}>
    <HonorTribunalPanelV147 save={save} onCommit={commit} />
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
