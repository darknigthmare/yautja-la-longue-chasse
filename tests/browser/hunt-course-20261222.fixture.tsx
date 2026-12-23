import React from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import type { MissionId } from "../../app/game/types";

// Hunts 4 to 8, mounted unchanged. `?mission=` picks one.
const mission = MISSION_BY_ID[(new URLSearchParams(location.search).get("mission") ?? "swamp-hydra") as MissionId];
const save = defaultSave("2026-12-22T00:00:00.000Z");
const root = createRoot(document.getElementById("root")!);
const leave = () => root.render(<p>Fin du contrôle</p>);
root.render(<HuntCanvas mission={mission} encounterRun={1} loadout={save.loadout} inventory={save.inventory}
  appearance={save.appearance} difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
  huntAccessibility={save.settings.huntAccessibility} reducedGore={true} screenShake={false} highContrastVision={false}
  onFinish={leave} onAbort={leave} />);
