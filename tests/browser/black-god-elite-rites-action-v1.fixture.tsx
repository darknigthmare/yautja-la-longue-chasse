import React from "react";
import { createRoot } from "react-dom/client";
import BlackGodPanelV162 from "../../app/game/BlackGodPanelV162";
import EliteClanRites from "../../app/game/EliteClanRites";
import { MISSIONS } from "../../app/game/data";
import { defaultSave } from "../../app/game/save";
import { recordBlackGodTrialV162 } from "../../app/game/systems/blackGodV162";
import { commitEliteRecognition } from "../../app/game/systems/eliteRecognitionV174";
import type { SaveGame } from "../../app/game/types";

/**
 * Component host for browser QA of the Black God trial and the Elite clan rites played in real time.
 * Saves are synthetic: a default save promoted to Elder with 40 000 honour (Black God access rule) or
 * to Elite with the eight hunts completed (rites access rule). The panels, choosers, lazy hand-offs,
 * HuntCanvas, the arena runtime, the reducers and the register writes are real. Query: ?mode=black-god|elite.
 */
const query = new URLSearchParams(location.search);
const mode = query.get("mode") ?? "black-god";
const owner = "2026-12-06T10:00:00.000Z";
const log = { writes: [] as unknown[], messages: [] as string[] };
(window as unknown as { __qa: typeof log }).__qa = log;

function base(): SaveGame {
  const save = defaultSave(owner);
  delete (save as { prologue?: unknown }).prologue;
  save.settings = { ...save.settings, screenShake: false };
  return save;
}

function BlackGodHost() {
  const [save, setSave] = React.useState(() => {
    const s = base();
    s.profile = { ...s.profile, hunterName: "Kha’ra", honor: 40_000, rankId: "elder" };
    return s;
  });
  return <main style={{ maxWidth: 1100, margin: "0 auto" }}>
    <BlackGodPanelV162 save={save} disabled={false}
      onTrialEnd={(run) => {
        const change = recordBlackGodTrialV162(save, run, new Date().toISOString());
        if (!change.ok) { log.messages.push(change.reason); return { ok: false, message: change.reason }; }
        log.writes.push({ run: { phase: run.phase, wounds: run.wounds, attempt: run.attempt }, state: change.state });
        setSave({ ...save, blackGodV162: change.state });
        return { ok: true, message: change.message };
      }}
      onSacrifice={() => ({ ok: false, message: "Non testé ici." })} />
  </main>;
}

function EliteHost() {
  const [save, setSave] = React.useState(() => {
    const s = base();
    s.profile = { ...s.profile, rankId: "elite", honor: 6000 };
    for (const mission of MISSIONS) s.missionProgress[mission.id] = { ...s.missionProgress[mission.id], status: "completed", completions: 1 };
    return s;
  });
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: 12 }}>
    <EliteClanRites save={save} suspended={false} onClose={() => {}} onOpenRecognition={() => {}}
      onCommand={(command) => {
        const result = commitEliteRecognition(save, command);
        log.messages.push(result.message);
        if (result.ok) { log.writes.push({ command: { ...command, operation: { ...command.operation, trace: undefined } }, state: result.state });
          setSave({ ...save, eliteRecognitionV174: result.state }); }
        return { ok: result.ok, message: result.message };
      }} />
  </main>;
}

createRoot(document.getElementById("root")!).render(mode === "elite" ? <EliteHost /> : <BlackGodHost />);
