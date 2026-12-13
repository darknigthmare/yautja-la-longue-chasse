/** Production colour UI, variant editor, renderer and durable save owner in a focused page. */
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterColorLibrary from "../../app/game/HunterColorLibrary";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import UserHunterVariantEditor from "../../app/game/UserHunterVariantEditor";
import { USER_HUNTER_VARIANTS, selectUserHunterVariant, userHunterVariantParts, userHunterVariantLayers } from "../../app/game/userHunterVariants";
import { userHunterPartNeedsComposedSurfaceV251 } from "../../app/game/userHunterPartCanvasV251";
import { mountedBodyProfileLayers } from "../../app/game/mountedBodyProfiles";
import { feralBackpackSelectedV253 } from "../../app/game/hunterFeralBackpackV253";
import { solveHunterRig } from "../../app/game/hunterRig";
import { normalizeHunterAppearanceV146, defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const KEY = "yautja-hunter-color-library-review";
const PREVIEW_FRAME = solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
function initialSave(): SaveGame {
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) {
    localStorage.removeItem(KEY); url.searchParams.delete("reset"); history.replaceState(null, "", url);
  }
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-07T08:00:00.000Z");
  const variant = USER_HUNTER_VARIANTS.find(row => row.id === url.searchParams.get("variant")) ?? USER_HUNTER_VARIANTS[0];
  return { ...save, appearance: selectUserHunterVariant(save.appearance, variant.id) };
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const current = useRef(save);
  const [disabled, setDisabled] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [changeCalls, setChangeCalls] = useState(0);
  const [status, setStatus] = useState("");
  const persist = (appearance: HunterAppearance) => {
    setChangeCalls(value => value + 1);
    if (disabled) { setStatus("Callback refusé pendant le verrouillage"); return; }
    const next = { ...current.current, appearance: normalizeHunterAppearanceV146(appearance) };
    const result = writeSaveWithStatus(next, localStorage, KEY);
    setStatus(result.persisted ? "Apparence enregistrée" : String(result.failure));
    if (result.persisted) {
      const restored = loadSave(localStorage, KEY); current.current = restored; setSave(restored);
    }
  };
  const parts = userHunterVariantParts(save.appearance);
  // Match this fixture's visible idle layers (all armor, mask on, no weapons or
  // mounted profile), including the registered native painted-surface owner.
  // Counting selected parts or the retired color-layer marker misses V251.
  const visibleLayers = mountedBodyProfileLayers(userHunterVariantLayers(save.appearance, PREVIEW_FRAME, true), PREVIEW_FRAME, null, 0)
    .filter(layer => !feralBackpackSelectedV253(save.appearance) || layer.part.slot !== "backpack");
  const expectedLayers = visibleLayers.map(layer => layer.renderKey).sort();
  // The head is drawn by the modular face surface (HunterFaceLayer), which paints its own colours and is not a V251 surface.
  const expectedPainted = visibleLayers.filter(layer => layer.part.slot !== "head" && userHunterPartNeedsComposedSurfaceV251(layer.part, save.appearance))
    .map(layer => layer.renderKey).sort();
  return <main data-library-fixture>
    <header className="fixture-header"><h1>Nuancier Yautja · vérification des interactions</h1>
      <label>Personnage observé
        <select data-fixture-variant value={save.appearance.userVariant?.variantId} disabled={disabled}
          onChange={event => persist(selectUserHunterVariant(save.appearance, event.target.value))}>
          {USER_HUNTER_VARIANTS.map(variant => <option value={variant.id} key={variant.id}>{variant.name}</option>)}
        </select>
      </label>
      <label><input type="checkbox" checked={disabled} data-fixture-disabled onChange={event => setDisabled(event.target.checked)} />Verrouiller les changements</label>
    </header>
    <div className="fixture-columns">
      <section data-fixture-library><HunterColorLibrary appearance={save.appearance} onChange={persist} disabled={disabled} /></section>
      <aside className="fixture-preview">
        <h2>Personnage conservé</h2>
        <div data-fixture-rig className="fixture-rig"><HunterRigPreview appearance={save.appearance} armorId={save.loadout.armorId}
          weaponIds={[]} gearIds={[]} framing="contain" size="100%" maskWorn pose="idle" phase={0} /></div>
        <p data-fixture-variant-name>{USER_HUNTER_VARIANTS.find(variant => variant.id === save.appearance.userVariant?.variantId)?.name}</p>
        <p role="status" data-fixture-status>{status}</p>
        <details data-fixture-editor onToggle={event => setEditorOpen(event.currentTarget.open)}>
          <summary>Pièces et couleurs locales</summary>
          {editorOpen && <UserHunterVariantEditor appearance={save.appearance} onChange={persist} disabled={disabled} />}
        </details>
      </aside>
    </div>
    <output hidden data-fixture-state data-expected-layers={JSON.stringify(expectedLayers)}
      data-expected-painted={JSON.stringify(expectedPainted)}>{JSON.stringify({ appearance: save.appearance,
      loadout: save.loadout, inventory: save.inventory, changeCalls, disabled, parts: parts.map(part => ({ id: part.id, slot: part.slot,
        placement: part.placement, bone: part.bone, z: part.z })), storage: localStorage.getItem(KEY) })}</output>
  </main>;
}

createRoot(document.querySelector("#root")!).render(<Fixture />);
