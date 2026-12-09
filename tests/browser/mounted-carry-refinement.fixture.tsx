/** Isolated saved loadouts, rendered by the production mounted component and collection editor. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import UserMountedAnimationWorkbench from "../../app/game/UserMountedAnimationWorkbench";
import UserHunterVariantEditor from "../../app/game/UserHunterVariantEditor";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";
import type { SaveGame, WeaponId } from "../../app/game/types";

const KEY = "yautja-mounted-carry-review-20261206";
const initial = () => {
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-06T00:00:00.000Z");
  // Isolated fixture inventory: normal save validation still enforces unlocks
  // and carrying capacity. Production appearance selection grants no item.
  save.inventory.unlockedWeaponIds = [...new Set<WeaponId>([...save.inventory.unlockedWeaponIds,
    "smart-disc", "yautja-bow", "polearm", "sword"])];
  save.inventory.unlockedArmorIds = [...new Set([...save.inventory.unlockedArmorIds, "berserker" as const])];
  save.inventory.armorUpgrades.berserker = 2;
  save.loadout.armorId = "berserker";
  return save;
};
function Fixture() {
  const [save, setSave] = useState(initial);
  const [mode, setMode] = useState<"mounted" | "editor">("mounted");
  const [mountId, setMountId] = useState("series02-rhino-rider");
  const persist = (next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, KEY);
    if (!result.persisted) throw new Error("Review save failed");
    setSave(loadSave(localStorage, KEY));
  };
  const choose = (kind: "native" | "rhino" | "biomech" | "bow" | "empty") => {
    const id = kind === "rhino" || kind === "biomech" ? `series02-${kind}-rider` : null;
    const appearance = selectUserHunterVariant(save.appearance, id);
    appearance.producedArsenalSelections = kind === "rhino" ? { polearm: "user-series02-rhino-rider-weapon-1" }
      : kind === "biomech" ? { polearm: "user-series02-biomech-rider-weapon-1", sword: "user-series02-biomech-rider-weapon-2" } : undefined;
    const weapons: [WeaponId, WeaponId] = kind === "rhino" ? ["polearm", "plasma-caster"]
      : kind === "biomech" ? ["polearm", "sword"] : kind === "bow" ? ["yautja-bow", "smart-disc"]
        : kind === "empty" ? ["plasma-caster", "wristblades"] : ["combistick", "smart-disc"];
    persist({ ...save, appearance, loadout: { ...save.loadout, weaponIds: weapons } });
    setMountId(kind === "biomech" ? "series02-biomech-rider" : "series02-rhino-rider");
  };
  return <main style={{ maxWidth: 820, margin: "0 auto" }}>
    <h1>Portage en selle et biomask animé</h1>
    <nav style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {(["native", "rhino", "biomech", "bow", "empty"] as const).map(kind => <button key={kind} data-qa-carry={kind} onClick={() => choose(kind)}>{kind}</button>)}
      <button data-qa-editor onClick={() => setMode("editor")}>Collection</button>
    </nav>
    {mode === "mounted" ? <UserMountedAnimationWorkbench key={mountId} appearance={save.appearance} loadout={save.loadout} initialMountId={mountId} />
      : <UserHunterVariantEditor appearance={save.appearance} loadout={save.loadout} onChange={appearance => persist({ ...save, appearance })} />}
    <output data-carry-saved-state style={{ display: "none" }}>{JSON.stringify({ appearance: save.appearance, loadout: save.loadout })}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
