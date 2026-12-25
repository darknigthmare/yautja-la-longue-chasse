import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import QueenHuntPanelV163 from "../../app/game/QueenHuntPanelV163";
import { defaultSave, loadSaveWithStatus, replaceSaveWithStatus, writeSaveWithStatus } from "../../app/game/save";
import { queenContractDepartureRefusalV1, settleQueenContractV1 } from "../../app/game/systems/queenContractV1";
import { abandonQueenHuntContractV163, takeQueenHuntContractV163 } from "../../app/game/systems/queenHuntV163";
import type { SaveGame } from "../../app/game/types";

// The real panel, hunt and save writer, wired as GameClient does. `window.campaign()` reads the stored campaign.
const owner = "2026-12-23T00:00:00.000Z";
const first = defaultSave(owner);
delete (first as Partial<SaveGame>).prologue;
first.profile = { ...first.profile, rankId: "elite", honor: 5000 };
replaceSaveWithStatus(first);
Object.assign(window, { campaign: () => loadSaveWithStatus().save });

function Host() {
  const [save, setSave] = useState<SaveGame>(() => loadSaveWithStatus().save);
  const write = (patch: Partial<SaveGame>) => {
    const written = writeSaveWithStatus({ ...save, ...patch });
    if (written.persisted) setSave(written.save);
    return written.persisted;
  };
  return <QueenHuntPanelV163 access={{ allowed: true, missing: [] }} state={save.queenHuntV163 ?? null} busy={false}
    departureRefusal={queenContractDepartureRefusalV1(save)}
    onTake={(id) => { const update = takeQueenHuntContractV163(save.queenHuntV163, save, { personalShipAvailable: true }, id, "2026-12-23T10:00:00.000Z"); if (update.changed) write({ queenHuntV163: update.state }); }}
    onAbandon={() => save.queenHuntV163 && write({ queenHuntV163: abandonQueenHuntContractV163(save.queenHuntV163).state })}
    onSettle={(report) => { const update = settleQueenContractV1(save, report); return { settled: update.changed && write(update.patch), message: update.message }; }}
    onDescent={() => {}} onClose={() => {}}
    descentInPerson={{ seedKey: owner, onComplete: () => {}, hunter: { loadout: save.loadout, inventory: save.inventory, appearance: save.appearance,
      difficulty: save.settings.difficultyId, controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
      reducedGore: true, screenShake: false, highContrastVision: false } }} />;
}
createRoot(document.getElementById("root")!).render(<Host />);
