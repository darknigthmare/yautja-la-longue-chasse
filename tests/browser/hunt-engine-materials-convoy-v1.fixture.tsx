import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { homeworldRegionHunterFromSaveV1 } from "../../app/game/HomeworldRegionHuntV1";
import { defaultSave } from "../../app/game/save";
import { createHomeworldRegionHuntV1 } from "../../app/game/systems/homeworldRegionHuntV1";
import {
  validateHuntCustomLevelV1, type HuntCustomBossMotionV1, type HuntCustomLevelV1, type HuntCustomMaterialThemeV1,
} from "../../app/game/systems/huntCustomLevelV1";

/**
 * QA fixture (2026-12-06) for the hosted-level V1.1 engine extensions while the Homeworld data does not
 * carry them yet: a real regional hunt level (createHomeworldRegionHuntV1) with QA-only overrides —
 * `materials` (?look=<theme>), a water strip over the arena (?water=1) and a boss motion (?motion=flying|swimming).
 * Query: ?region=<id>&seed=<int>&look=<theme>&motion=<mode>&water=1. HuntCanvas, assets and the runtime are real.
 */
const HuntCanvas = lazy(() => import("../../app/game/HuntCanvas"));
const query = new URLSearchParams(location.search);
const regionId = query.get("region") ?? "pillar-jungle";
const hunt = createHomeworldRegionHuntV1({ regionId, seed: Number(query.get("seed") ?? 20261206) })!;
const save = defaultSave("2026-12-06T10:00:00.000Z");
const hunter = homeworldRegionHunterFromSaveV1(save);
const look = query.get("look") as HuntCustomMaterialThemeV1 | null;
const motion = query.get("motion") as HuntCustomBossMotionV1["mode"] | null;
const arena = hunt.level.world.bossArena;
const band = { x: Math.round(arena.x + arena.width * 0.3), width: Math.round(arena.width * 0.45) };
const level: HuntCustomLevelV1 = {
  ...hunt.level,
  id: `${hunt.level.id}-qa`,
  ...(look ? { materials: { ledge: look, ...(look === "sandstone" ? { cover: "volcanic-glass" as const } : {}) } } : {}),
  ...(query.get("water") === "1" ? { terrain: { waters: [{ id: "qa-arena-water", x: band.x, width: band.width, depth: 90 }] } } : {}),
  ...(motion ? { bossMotion: motion === "swimming" ? { mode: "swimming", waterBand: band } : { mode: "flying" } } : {}),
};
const errors = validateHuntCustomLevelV1(level, { ...hunt.host, waveIds: hunt.mission.enemyWaves.map((wave) => wave.id) });
(window as unknown as { __qaLevel: unknown }).__qaLevel = { errors, band, arena };

function Host() {
  if (errors.length > 0) return <pre data-qa-level-errors>{errors.join("\n")}</pre>;
  return <div style={{ height: "100vh" }}><Suspense fallback={<p>Chargement…</p>}>
    <HuntCanvas mission={hunt.mission} customLevel={level} encounterRun={hunt.encounterRun} loadout={hunter.loadout}
      inventory={hunter.inventory} appearance={hunter.appearance} difficulty={hunter.difficulty}
      controlBindings={hunter.controlBindings} huntAccessibility={hunter.huntAccessibility} reducedGore={false}
      screenShake={false} highContrastVision={false} onFinish={() => {}} onAbort={() => {}} />
  </Suspense></div>;
}
createRoot(document.getElementById("root")!).render(<Host />);
