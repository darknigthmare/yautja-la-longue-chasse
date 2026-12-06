import React from "react";
import { createRoot } from "react-dom/client";
import WarpEpochsPanelV165 from "../../app/game/WarpEpochsPanelV165";
import { defaultSave } from "../../app/game/save";
import * as W from "../../app/game/systems/warpEpochsV165";
import type { WarpEpochsStateV165, WarpUpdateV165 } from "../../app/game/systems/warpEpochsV165";

/**
 * Component host for browser QA of the Warp branches played in real time.
 * A synthetic default save carries a Warp state prepared with the real
 * reducers (no shortcut written by hand); the panel, the chooser, the lazy
 * hand-off, the canvas scene and every write go through the real code.
 * Query: ?scenario=w01-cliff | w02-survey | w03-harbor | w03-duel | w04-plains | w04-duel | w05-flight | w05-duel
 */
const OWNER = "2026-12-06T10:00:00.000Z";
const FULL = { blooded: true, personalShip: true, adjutant: true };
const ok = (u: WarpUpdateV165) => { if (!u.accepted) throw new Error(u.message); return u.state; };
function ready(branch: W.WarpBranchIdV165) {
  let s = W.createWarpEpochsV165(OWNER);
  s = ok(W.startWarpCommonQuestV165(s, FULL, "stabilite"));
  for (const c of W.WARP_COMPONENTS_V165) s = ok(W.verifyWarpComponentV165(s, c.id, "reparer"));
  s = ok(W.installWarpModuleV165(s, "marge"));
  return ok(W.departWarpV165(ok(W.selectWarpBranchV165(s, branch)), FULL));
}
const depart = (s: WarpEpochsStateV165) => ok(W.departWarpV165(s, FULL));
function scenario(name: string): WarpEpochsStateV165 {
  switch (name) {
    case "w01-cliff": {
      let s = ready("W-01");
      s = ok(W.advanceWarpFjordW01(s, { kind: "observe", route: "quai", at: 11 }));
      s = depart(ok(W.advanceWarpFjordW01(s, { kind: "report", route: "grotte", at: 0 })));
      for (const [kind, at] of [["sounded", 4], ["entered", 8], ["copied", 14], ["returned", 0]] as const) s = ok(W.advanceWarpFortressW01(s, { kind, at }));
      return depart(s);
    }
    case "w02-survey": return ready("W-02");
    case "w03-harbor": return ready("W-03");
    case "w03-duel": {
      let s = ready("W-03");
      for (const [kind, at] of [["observed", 4], ["copied", 13], ["returned", 0]] as const) s = ok(W.advanceWarpHarborW03(s, { kind, at }));
      return depart(s);
    }
    case "w04-plains": return ok(W.advanceWarpPlainsW04(ready("W-04"), { kind: "observed", at: 4, crouched: false }));
    case "w04-duel": {
      let s = ready("W-04");
      s = ok(W.advanceWarpPlainsW04(s, { kind: "observed", at: 4, crouched: false }));
      s = ok(W.advanceWarpPlainsW04(s, { kind: "tracked", at: 12, crouched: true }));
      return depart(ok(W.advanceWarpPlainsW04(s, { kind: "returned", at: 0, crouched: false })));
    }
    case "w05-duel": {
      let s = ready("W-05");
      for (const a of [{ kind: "observed", at: 4 }, { kind: "powered", at: 8 }, { kind: "logged", at: 12, dial: "anneau" }, { kind: "launched", at: 18 },
        { kind: "cloud", at: 18, lane: "bas" }, { kind: "wake", at: 18, lane: "haut" }, { kind: "ridge", at: 18, lane: "milieu" },
        { kind: "landed", at: 18, lane: "bas" }, { kind: "returned", at: 0 }] as const) s = ok(W.advanceWarpAirfieldW05(s, a));
      return depart(s);
    }
    case "w05-flight": {
      let s = ready("W-05");
      for (const a of [{ kind: "observed", at: 4 }, { kind: "powered", at: 8 }, { kind: "logged", at: 12, dial: "anneau" }, { kind: "launched", at: 18 }] as const) s = ok(W.advanceWarpAirfieldW05(s, a));
      return s;
    }
    default: return ready("W-01");
  }
}
const query = new URLSearchParams(location.search);
const base = defaultSave(OWNER);
delete (base as { prologue?: unknown }).prologue;
const log = { writes: [] as WarpEpochsStateV165[] };
(window as unknown as { __warpActionQa: typeof log }).__warpActionQa = log;

function Host() {
  const [save, setSave] = React.useState(() => ({ ...base, warpEpochsV165: scenario(query.get("scenario") ?? "w01-fjord") }));
  return <main style={{ maxWidth: 1040, margin: "0 auto", padding: 12 }}>
    <WarpEpochsPanelV165 save={save} shipContext={{ personalShipAvailable: true }}
      onPersist={state => { log.writes.push(state); setSave(previous => ({ ...previous, warpEpochsV165: state })); return true; }} onClose={() => {}} />
  </main>;
}
createRoot(document.getElementById("root")!).render(<Host />);
