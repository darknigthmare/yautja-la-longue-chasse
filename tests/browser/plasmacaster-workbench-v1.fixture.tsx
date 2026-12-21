/** Uses the real editor, field reducer and save writer on an isolated campaign key. */
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterLookBasics from "../../app/game/HunterLookBasics";
import { applyHunterLookChoice } from "../../app/game/hunterLookAppearance";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import { HUNTER_SKIN_TONES } from "../../app/game/hunterSkinTones";
import type { SaveGame } from "../../app/game/types";

const KEY = "yautja-plasmacaster-workbench-v1-proof";
function initial(): SaveGame {
  if (new URL(location.href).searchParams.has("reset")) localStorage.removeItem(KEY);
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-11T00:00:00.000Z");
  save.loadout.weaponIds = ["wristblades", "plasma-caster"];
  save.appearance.producedArsenalSelections = { "plasma-caster": "wolf-plasma-caster-avpr" };
  return save;
}
function Fixture() {
  const [save, setSave] = useState(initial);
  const latest = useRef(save);
  const [result, setResult] = useState("Campagne de contrôle");
  const [refuseWrite, setRefuseWrite] = useState(false);
  return <main>
    <header><h1>Établi du clan</h1><p>Plasmacaster · contrôle du composant de production</p></header>
    <HunterLookBasics appearance={save.appearance} loadout={save.loadout}
      skinOptions={HUNTER_SKIN_TONES.map(tone => ({ id: tone.id, label: tone.label }))}
      onChange={(appearance, field) => {
        const next = { ...latest.current, appearance: applyHunterLookChoice(latest.current.appearance, field, appearance[field]) };
        const storage: Storage = refuseWrite ? { get length() { return localStorage.length; },
          getItem: localStorage.getItem.bind(localStorage), key: localStorage.key.bind(localStorage),
          clear() {}, setItem() { throw new Error("fixture-write-refused"); }, removeItem() {} } : localStorage;
        const written = writeSaveWithStatus(next, storage, KEY);
        setResult(written.persisted ? "Choix enregistré" : "Écriture refusée");
        if (written.persisted) { const restored = loadSave(localStorage, KEY); latest.current = restored; setSave(restored); }
      }} />
    <p role="status" data-caster-write-result>{result}</p>
    <label className="proof-option"><input type="checkbox" checked={refuseWrite} onChange={event => setRefuseWrite(event.target.checked)} /> Simuler un stockage indisponible</label>
    <output hidden data-caster-proof-state>{JSON.stringify(save)}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
