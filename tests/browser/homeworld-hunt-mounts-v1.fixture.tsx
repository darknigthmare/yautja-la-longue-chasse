import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { homeworldRegionHunterFromSaveV1 } from "../../app/game/HomeworldRegionHuntV1";
import { defaultSave } from "../../app/game/save";
import { createHomeworldRegionHuntV1 } from "../../app/game/systems/homeworldRegionHuntV1";
import { homeworldHuntRiderForRegionV1 } from "../../app/game/systems/homeworldHuntMountV1";

/**
 * QA fixture (2026-12-06) for mounted sections of the Homeworld region hunts: a real regional
 * hunt (createHomeworldRegionHuntV1) with a rider chosen by homeworldHuntRiderForRegionV1 from a
 * QA registry fragment (one recruited mount, BOND 60) and the licence held. Nothing else is overridden.
 * Query: ?region=<id>&seed=<int>&mount=<mountId>. Exposes the live state (`__HUNT_QA_EXPOSE__`).
 */
(window as unknown as { __HUNT_QA_EXPOSE__: boolean }).__HUNT_QA_EXPOSE__ = true;
const HuntCanvas = lazy(() => import("../../app/game/HuntCanvas"));
const query = new URLSearchParams(location.search);
const regionId = query.get("region") ?? "cold-crown";
const mountId = query.get("mount") ?? "ice_fang";
const rider = homeworldHuntRiderForRegionV1({ mounts: [{ id: mountId, bond: 60, injury: 0, fatigue: 0 } as never] }, true, regionId);
const hunt = createHomeworldRegionHuntV1({ regionId, seed: Number(query.get("seed") ?? 20261206), rider })!;
const save = defaultSave("2026-12-06T10:00:00.000Z");
const hunter = homeworldRegionHunterFromSaveV1(save);
(window as unknown as { __qaMount: unknown }).__qaMount = { errors: hunt.errors, rider, mounts: hunt.level.mounts ?? null };

function Host() {
  if (hunt.errors.length > 0 || !hunt.level.mounts) return <pre data-qa-level-errors>{hunt.errors.join("\n") || "no mounts"}</pre>;
  return <div style={{ height: "100vh" }}><Suspense fallback={<p>Chargement…</p>}>
    <HuntCanvas mission={hunt.mission} customLevel={hunt.level} encounterRun={hunt.encounterRun} loadout={hunter.loadout}
      inventory={hunter.inventory} appearance={hunter.appearance} difficulty={hunter.difficulty}
      controlBindings={hunter.controlBindings} huntAccessibility={hunter.huntAccessibility} reducedGore={false}
      screenShake={false} highContrastVision={false} onFinish={() => {}} onAbort={() => {}} />
  </Suspense></div>;
}
createRoot(document.getElementById("root")!).render(<Host />);
