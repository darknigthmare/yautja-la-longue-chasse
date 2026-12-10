/** Production rig and selection reducer. Only network failures belong to the QA server. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { defaultSave } from "../../app/game/save";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";

const initial = defaultSave("2026-12-10T00:00:00.000Z").appearance;
function Fixture() {
  const [appearance, setAppearance] = useState(() => selectUserHunterVariant(initial,
    new URL(location.href).searchParams.get("body") ?? "observations-spiked-tail"));
  const [visible, setVisible] = useState(true);
  return <>
    <h1>Reprise des pièces du chasseur</h1>
    <label>Corps <select data-body value={appearance.userVariant?.variantId}
      onChange={event => setAppearance(current => selectUserHunterVariant(current, event.target.value))}>
      <option value="observations-spiked-tail">Spiked Tail</option>
      <option value="observations-hornhead">Hornhead</option>
    </select></label>
    <button data-visible onClick={() => setVisible(value => !value)}>Afficher ou fermer l’aperçu</button>
    {visible && <HunterRigPreview appearance={appearance} weaponIds={[]} gearIds={[]} armorId="hunter"
      showArmor={false} showGauntlet={false} maskWorn={false} size={350} />}
    <output hidden data-appearance>{JSON.stringify(appearance)}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
