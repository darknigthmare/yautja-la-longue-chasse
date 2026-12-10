import { createRoot } from "react-dom/client";
import { useState } from "react";
import HunterLookBasics from "../../app/game/HunterLookBasics";
import { HUNTER_SKIN_TONES, appearanceWithSkinTone } from "../../app/game/hunterSkinTones";
import { applyHunterLookChoice, type HunterLookField } from "../../app/game/hunterLookAppearance";
import { defaultSave, normalizeSave } from "../../app/game/save";
import type { HunterAppearance } from "../../app/game/types";

const KEY = "yautja-workshop-v264-isolated";
function Fixture() {
  const [save, setSave] = useState(() => {
    const raw = localStorage.getItem(KEY);
    try { return raw ? normalizeSave(JSON.parse(raw)) : defaultSave("2026-12-11T00:00:00.000Z"); }
    catch { return defaultSave("2026-12-11T00:00:00.000Z"); }
  });
  const change = (next: HunterAppearance, field: HunterLookField) => setSave(current => {
    const appearance = field === "skinId" ? appearanceWithSkinTone(current.appearance, next.skinId)
      : applyHunterLookChoice(current.appearance, field, next[field]);
    const result = normalizeSave({ ...current, appearance });
    localStorage.setItem(KEY, JSON.stringify(result));
    return result;
  });
  return <main>
    <HunterLookBasics appearance={save.appearance} skinOptions={HUNTER_SKIN_TONES} loadout={save.loadout}
      armorName="Chasseur" onChange={change} />
    <output data-workshop-state hidden>{JSON.stringify({ appearance: save.appearance, loadout: save.loadout })}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
