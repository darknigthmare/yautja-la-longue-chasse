/** Browser fixture using the production editors, arsenal, rig and durable campaign writer. */
import { useCallback, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterLookBasics from "../../app/game/HunterLookBasics";
import HunterPieceForgeV146 from "../../app/game/HunterPieceForgeV146";
import ProducedArsenalSection from "../../app/game/ProducedArsenalSection";
import ProducedBodyStudy from "../../app/game/ProducedBodyStudy";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { HUNTER_SKIN_TONES } from "../../app/game/hunterSkinTones";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { applyPhgBodyReferenceV177 } from "../../app/game/phgCustomizationReferencesV177";
import { equipProducedArsenal } from "../../app/game/producedArsenal";
import { defaultSave, loadSave, normalizeSave, writeSaveWithStatus } from "../../app/game/save";
import { WEAPONS, GEAR } from "../../app/game/data";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const STORAGE_KEY = "yautja-lot14-browser-fixture";

function initialSave(): SaveGame {
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) {
    localStorage.removeItem(STORAGE_KEY);
    url.searchParams.delete("reset");
    history.replaceState(null, "", url);
  }
  if (localStorage.getItem(STORAGE_KEY)) return loadSave(localStorage, STORAGE_KEY);
  const save = defaultSave("2026-12-05T00:00:00.000Z");
  // Fixture inventory only: no campaign or unlock code is replaced.
  save.inventory.unlockedWeaponIds = WEAPONS.map(weapon => weapon.id);
  save.inventory.unlockedGearIds = GEAR.map(gear => gear.id);
  save.loadout.weaponIds = ["wristblades", "heavy-melee"];
  save.appearance = {
    ...applyHunterMorphologyProfileV185(save.appearance, "elder-greyback-screen"),
    bodyBuildIdV180: "balanced",
    piecesV146: { chest: { primary: "#456789", secondary: null, accent: null, light: null } },
    producedArsenalSelections: { "heavy-melee": "scarface-maul" },
    assembliesV188: {
      wristblades: [
        { side: "left", housingId: "left-source-housing", bladeIds: ["left-source-blade"], colors: { edge: "#ad8234" } },
        { side: "right", housingId: "right-source-housing", bladeIds: ["right-source-first", "right-source-second"],
          bladeStaggerMs: [35, 90], colors: { housing: "#335577", blade: "#789abc", edge: "#abcdef" } },
      ],
      dreadColors: { hair: "#222222", ornament: "#ad8234" },
    },
  };
  if (url.searchParams.get("scenario") === "assemblies") {
    save.loadout.weaponIds = ["wristblades", "plasma-caster"];
    save.appearance = { ...save.appearance, assembliesV188: {
      ...save.appearance.assembliesV188,
      caster: { baseId: "authored-shoulder-base", articulationIds: ["authored-joint", "caster-articulation-3"],
        cannonSegmentIds: ["authored-barrel", "caster-cannon-3"], mountSide: "left",
        colors: { base: "#123456", articulation: "#abcdef", cannon: "#443322", energy: "#00ffcc" } },
      backpack: { modelId: "field-pack", state: "open", contents: {
        main: [{ itemId: "authored-medicomp", kind: "medicomp" }, { itemId: "authored-trap", kind: "trap" }],
        side: [{ itemId: "authored-cell", kind: "cell" }],
      }, colors: { shell: "#112233", lid: "#334455", straps: "#556677", interior: "#778899" } },
    } };
  }
  if (url.searchParams.get("scenario") === "super-colossal") {
    save.appearance = { ...applyHunterMorphologyProfileV185(save.appearance, "super-berserker-screen"), bodyBuildIdV180: "colossal" };
  } else if (url.searchParams.get("scenario") === "feral-powerful") {
    save.appearance = { ...save.appearance, bodyMorphId: "feral", bodyBuildIdV180: "powerful", morphologyProfileIdV185: "feral-prey-screen" };
  } else if (url.searchParams.get("scenario") === "phg") {
    save.appearance = applyPhgBodyReferenceV177(save.appearance, "valkyrie");
  }
  return normalizeSave(save);
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const current = useRef(save);
  const [draft, setDraft] = useState<HunterAppearance | null>(null);
  const [screen, setScreen] = useState<"look" | "forge" | "arsenal">("forge");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [message, setMessage] = useState("");
  const preview = useCallback((appearance: HunterAppearance | null) => setDraft(appearance), []);
  const persist = useCallback((next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, STORAGE_KEY);
    setMessage(result.persisted ? "Campagne de contrôle enregistrée" : String(result.failure));
    if (result.persisted) {
      const restored = loadSave(localStorage, STORAGE_KEY);
      current.current = restored;
      setSave(restored);
    }
    return result.persisted;
  }, []);
  const visible = draft ?? save.appearance;
  return <>
    <header className="fixture-header"><h1>Personnalisation et arsenal · contrôle LOT14</h1>
      <p>Composants de production sur une campagne de contrôle isolée.</p>
      <nav aria-label="Écran de contrôle">
        {([ ["forge", "Forge"], ["look", "Établi"], ["arsenal", "Arsenal"] ] as const).map(([id, label]) =>
          <button key={id} type="button" data-lot14-screen={id} aria-pressed={screen === id}
            onClick={() => setScreen(id)}>{label}</button>)}
      </nav>
    </header>
    <main className="fixture-columns">
      <section data-lot14-editor>
        {screen === "forge" && <HunterPieceForgeV146 save={save} onPreview={preview}
          onCommit={apply => { const next = apply(current.current); return next ? persist(next) : false; }} />}
        {screen === "look" && <HunterLookBasics appearance={save.appearance} skinOptions={HUNTER_SKIN_TONES}
          onChange={appearance => persist({ ...current.current, appearance })} />}
        {screen === "arsenal" && <ProducedArsenalSection save={save} onEquip={id => {
          const result = equipProducedArsenal(current.current, id);
          return result.ok ? persist(result.save) : false;
        }} />}
      </section>
      <aside>
        <section data-lot14-rig><h2>Aperçu du chasseur équipé</h2>
          <button type="button" data-lot14-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
          <HunterRigPreview appearance={visible} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
            gearIds={save.loadout.gearIds} size={440} facing={facing} bladesExtended />
        </section>
        <section data-lot14-study><ProducedBodyStudy appearance={visible} /></section>
      </aside>
    </main>
    <p role="status" data-lot14-write>{message}</p>
    <output hidden data-lot14-state>{JSON.stringify({ appearance: save.appearance, preview: visible, loadout: save.loadout, inventory: save.inventory, facing })}</output>
  </>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
