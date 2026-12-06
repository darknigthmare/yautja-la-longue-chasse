"use client";

import { Suspense, lazy, useState, type ReactNode } from "react";
import type { SaveGame } from "./types";
import type { WarpEncounterBranch } from "./systems/warpBranchEncounterV165";
import type { WarpEpochsStateV165, WarpUpdateV165 } from "./systems/warpEpochsV165";
import type { WarpActionSceneKindV1 } from "./systems/warpBranchActionV1";

const WarpBranchActionHandoffV1 = lazy(() => import("./WarpBranchActionHandoffV1"));

/**
 * Launch-time choice for one Warp branch scene (W-01 → W-05): play it in real
 * time, or keep the original button scene. The choice lives in component state
 * only — never in the save — and both versions write through the same reducer.
 * The button scene (`children`) stays the default rendering, so server markup
 * and the original flow are unchanged until the player picks the real-time version.
 */
export default function WarpBranchActionChooserV1({ sceneId, branch, state, identity, onApply, children }: {
  sceneId: WarpActionSceneKindV1;
  /** Encounter scenes only. */
  branch?: WarpEncounterBranch;
  state: WarpEpochsStateV165;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  /** The panel's own `apply` (persist + message); returns false when refused. */
  onApply(update: WarpUpdateV165): boolean;
  children: ReactNode;
}) {
  const [mode, setMode] = useState<"action" | "buttons">("buttons");
  if (mode === "action") {
    return <Suspense fallback={<p role="status">Ouverture du seuil en temps réel…</p>}>
      <WarpBranchActionHandoffV1 sceneId={sceneId} branch={branch} state={state} identity={identity}
        onApply={onApply} onExit={() => setMode("buttons")} />
    </Suspense>;
  }
  return <div data-warp-action-chooser={sceneId}>
    <div role="group" aria-label="Façon de jouer ce relevé" style={{ display: "flex", flexWrap: "wrap", gap: ".5rem", alignItems: "center", margin: ".5rem 0" }}>
      <button type="button" data-warp-action-mode="action" onClick={() => setMode("action")}>
        <strong>Jouer en temps réel</strong> <small>· ton chasseur au clavier, guetteurs et duel en direct</small>
      </button>
      <button type="button" data-warp-action-mode="buttons" aria-pressed="true">
        <strong>Version à boutons</strong> <small>· la scène d’origine, ci-dessous</small>
      </button>
    </div>
    {children}
  </div>;
}
