import React from "react";
import { createRoot } from "react-dom/client";
import QueenDescentScene from "../../app/game/QueenDescentScene";
import { defaultSave } from "../../app/game/save";
import { playQueenDescentV163, type QueenHuntStateV163 } from "../../app/game/systems/queenHuntV163";
import { settleQueenDescentActionV1, type QueenDescentActionResultV1 } from "../../app/game/systems/queenDescentActionV1";

/**
 * Component host for browser QA of the Descent played on foot. The hunter is a
 * synthetic default save promoted to Elite (the mode's legacy access rule);
 * QueenDescentScene, the lazy hand-off, QueenDescentActionV1, HuntCanvas, the
 * level, the assets and the settlement into the Queen Hunt register are real.
 * Query: ?owner=<ISO date used as campaign identity / seed key>.
 */
const query = new URLSearchParams(location.search);
const owner = query.get("owner") ?? "2026-12-05T10:00:00.000Z";
const save = defaultSave(owner);
delete (save as { prologue?: unknown }).prologue;
save.profile = { ...save.profile, rankId: "elite" };
const ship = { personalShipAvailable: true };
const log = { receipts: [] as QueenDescentActionResultV1[], messages: [] as string[], register: null as QueenHuntStateV163 | null };
(window as unknown as { __queenDescentQa: typeof log }).__queenDescentQa = log;

function Host() {
  const [register, setRegister] = React.useState<QueenHuntStateV163 | null>(null);
  const [message, setMessage] = React.useState("");
  const apply = (update: { changed: boolean; state: QueenHuntStateV163; message: string }) => {
    log.messages.push(update.message);
    setMessage(update.message);
    if (update.changed) { log.register = update.state; setRegister(update.state); }
  };
  return <main style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
    <QueenDescentScene state={register?.descent} locked={false} busy={false}
      onAction={(action, revision) => apply(playQueenDescentV163(register, save, ship, action, revision))}
      inPerson={{ seedKey: owner,
        hunter: { loadout: save.loadout, inventory: save.inventory, appearance: save.appearance, difficulty: save.settings.difficultyId,
          controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
          reducedGore: save.settings.reducedGore, screenShake: false, highContrastVision: save.settings.highContrastVision },
        onComplete: (receipt) => { log.receipts.push(receipt); apply(settleQueenDescentActionV1(register, save, ship, receipt)); } }} />
    <p role="status" data-queen-descent-qa-message>{message}</p>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Host />);
