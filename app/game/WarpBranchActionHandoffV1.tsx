"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import type { SaveGame } from "./types";
import type { WarpEncounterBranch } from "./systems/warpBranchEncounterV165";
import type { WarpEpochsStateV165, WarpUpdateV165 } from "./systems/warpEpochsV165";
import {
  applyWarpBranchActionV1, warpActionSceneFromStateV1, type WarpActionEmitV1, type WarpActionSceneKindV1,
} from "./systems/warpBranchActionV1";
import WarpBranchActionV1 from "./WarpBranchActionV1";

/**
 * Lazy hand-off from the Warp panel to a branch scene played in real time.
 * Reads the scene from the live Warp state and applies every gesture with the
 * button reducer (`applyWarpBranchActionV1`) through the panel's `onApply`,
 * so the save receives exactly what the buttons would write, one step at a time.
 */
export default function WarpBranchActionHandoffV1({ sceneId, branch, state, identity, onApply, onExit }: {
  sceneId: WarpActionSceneKindV1;
  branch?: WarpEncounterBranch;
  state: WarpEpochsStateV165;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  onApply(update: WarpUpdateV165): boolean;
  onExit(): void;
}) {
  const scene = useMemo(() => warpActionSceneFromStateV1(state, sceneId, branch), [state, sceneId, branch]);
  // The newest state, so two gestures in quick succession never apply to a stale copy.
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const onEmit = useCallback((emit: WarpActionEmitV1) => {
    const update = applyWarpBranchActionV1(latest.current, emit);
    if (onApply(update) && update.changed) latest.current = update.state;
  }, [onApply]);
  return <div data-warp-action-handoff={sceneId}>
    <WarpBranchActionV1 scene={scene} identity={identity} onEmit={onEmit} onExit={onExit}
      tripOpen={!!state.activeWarpTripId} />
  </div>;
}
