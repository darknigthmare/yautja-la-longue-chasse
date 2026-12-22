import React from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { createAmengiNativeHuntV1 } from "../../app/game/systems/amengiNativeHuntV1";
import { createQueenDescentActionV1 } from "../../app/game/systems/queenDescentActionV1";
import { MISSION_BY_ID } from "../../app/game/data";
import { warHeroActionMissionV116 } from "../../app/game/systems/clanWarHeroActionV116";

// The native missions are mounted unchanged. `?scene=` picks the route.
const scene = new URLSearchParams(location.search).get("scene") ?? "forge";
const save = defaultSave("2026-12-12T00:00:00.000Z");
const root = createRoot(document.getElementById("root")!);
const host = scene === "forge" ? { mission: warHeroActionMissionV116("Passage de contrôle"), level: undefined }
  : scene === "cinder" ? { mission: MISSION_BY_ID["volcano-bad-blood"], level: undefined }
  // The descent declares the run that selects its own xenomorph roster.
  : scene === "descente" ? createQueenDescentActionV1({ seed: 7 })
  : createAmengiNativeHuntV1(scene as Parameters<typeof createAmengiNativeHuntV1>[0], 1);
const leave = () => root.render(<p>Fin du contrôle</p>);
root.render(<HuntCanvas mission={host.mission} customLevel={host.level} encounterRun={"encounterRun" in host ? host.encounterRun : 1} loadout={save.loadout}
  inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
  controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
  reducedGore={true} screenShake={false} highContrastVision={false} onFinish={leave} onAbort={leave} />);
