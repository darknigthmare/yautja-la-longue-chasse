/** The real workshop panel, on a real save written through the real store. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import WeaponCraftPanelV1 from "../../app/game/WeaponCraftPanelV1";
import { WEAPONS } from "../../app/game/data";
import { defaultSave, loadSave, normalizeSave, writeSaveWithStatus } from "../../app/game/save";
import { anatomyPartsV112 } from "../../app/game/systems/anatomyHarvestV112";
import { forgeWeaponCraftV1 } from "../../app/game/systems/weaponCraftV1";

const KEY = "weapon-craft-v1-fixture";
function initial() {
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-23T00:00:00.000Z"), lot = (speciesId: string, partId: string, count: number) => ({ speciesId, partId, label: anatomyPartsV112(speciesId).find(part => part.partId === partId)?.label ?? partId, count, qualityTotal: count * 60 });
  save.profile.honor = 640;
  save.inventory.unlockedWeaponIds = WEAPONS.map(weapon => weapon.id);
  save.inventory.weaponUpgrades = { ...save.inventory.weaponUpgrades, "plasma-caster": 2, wristblades: 1 };
  save.inventory.harvestV112!.archive = [lot("ancient-guardian", "component", 6), lot("oseris-iv--mist-pouncer", "hide", 5), lot("weyland-synth", "component", 7)];
  save.loadout.weaponIds = ["plasma-caster", "wristblades"];
  return normalizeSave(save);
}
function Fixture() {
  const [save, setSave] = useState(initial);
  return <main className="game-shell"><WeaponCraftPanelV1 save={save} disabled={false} onForge={(id, branch, step) => {
    const result = forgeWeaponCraftV1(save, id, branch, step);
    if (!result.ok || !writeSaveWithStatus(result.save, localStorage, KEY).persisted) return { ok: false, message: "Refusé" };
    setSave(loadSave(localStorage, KEY));
    return { ok: true, message: `« ${result.quote.rung?.name} » : pièce montée pour ${result.quote.honor} honneur.` };
  }} /></main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
