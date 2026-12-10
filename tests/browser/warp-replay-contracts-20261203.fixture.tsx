import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import WarpEpochsPanelV165 from "../../app/game/WarpEpochsPanelV165";
import { exportSave, parseSaveImport } from "../../app/game/save";
import { isWarpContractSuccessorV165, warpAccessContextFromSaveV165 } from "../../app/game/systems/warpEpochsV165";
import type { SaveGame } from "../../app/game/types";

const input = document.getElementById("warp-fixture-input")?.textContent;
if (!input) throw new Error("Missing isolated Warp fixture.");
const { save: seed, caseId } = JSON.parse(input) as { save: SaveGame; caseId: string };
const key = "qa-warp-replay-contracts:" + caseId;
const shipContext = { personalShipAvailable: true };

function readInitial() {
  const serialized = localStorage.getItem(key) ?? exportSave(seed);
  const loaded = parseSaveImport(serialized);
  if (!loaded.save) throw new Error("Fixture load refused: " + loaded.failure);
  return loaded.save;
}

function Fixture() {
  const [save, setSave] = useState(readInitial);
  const [denyWrite, setDenyWrite] = useState(false);
  return <main>
    <p>Recette isolée du vrai panneau Warp. Préparation temporaire du banc développeur ; aucun profil de campagne n’est ouvert.</p>
    <label className="fixture-control"><input type="checkbox" checked={denyWrite} data-warp-fixture-deny
      onChange={event => setDenyWrite(event.target.checked)} /> Refuser l’écriture de test</label>
    <WarpEpochsPanelV165 save={save} shipContext={shipContext} onClose={() => {}}
      onPersist={next => {
        if (denyWrite || !isWarpContractSuccessorV165(save.warpEpochsV165, next,
          () => warpAccessContextFromSaveV165(save, shipContext))) return false;
        const serialized = exportSave({ ...save, warpEpochsV165: next });
        const loaded = parseSaveImport(serialized);
        if (!loaded.save || JSON.stringify(loaded.save.warpEpochsV165) !== JSON.stringify(next)) return false;
        try { localStorage.setItem(key, serialized); } catch { return false; }
        setSave(loaded.save);
        return true;
      }} />
    <output data-warp-fixture-save hidden>{JSON.stringify(save)}</output>
  </main>;
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing fixture root.");
createRoot(root).render(<Fixture />);
