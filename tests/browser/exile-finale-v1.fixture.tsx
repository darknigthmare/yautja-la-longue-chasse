import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import ExileFinaleV1, { ExileChronicleClosedV1 } from "../../app/game/ExileFinaleV1";
import { exileChronicleClosedV1 } from "../../app/game/systems/exileFinaleStateV1";
import { actExileFinaleV1, type ExileFinaleCommandV1 } from "../../app/game/systems/exileFinaleV1";
import type { SaveGame } from "../../app/game/types";

declare global { interface Window { exileSave: SaveGame; exileCommands: ExileFinaleCommandV1[] } }
window.exileCommands = [];

/** The view and the closure screen, wired as the game wires them; the save itself comes from a played inquiry. */
function Host() {
  const [save, setSave] = useState(window.exileSave), [live, setLive] = useState(false);
  if (exileChronicleClosedV1(save) && !live) return <main className="game-shell"><ExileChronicleClosedV1 save={save} busy={false} onMainMenu={() => undefined} /></main>;
  return <main className="game-shell"><section className="screen panel-screen"><div className="screen-safe">
    <ExileFinaleV1 save={save} onDuelLive={setLive} onClose={() => undefined} onCommand={command => {
      const change = actExileFinaleV1(window.exileSave, command, new Date().toISOString());
      if (!change.ok) return { ok: false, message: change.reason };
      window.exileCommands.push(command); window.exileSave = { ...window.exileSave, ...change.update }; setSave(window.exileSave);
      return { ok: true, message: change.message };
    }} /></div></section></main>;
}
createRoot(document.getElementById("root")!).render(<Host />);
