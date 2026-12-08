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

const STORAGE_KEY = "yautja-lot16-browser-fixture";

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
  if (url.searchParams.get("scenario") === "v251-native-masks") {
    // Fixture progression unlocks spots and marbled through the real honor rule;
    // the other three motifs remain subject to their existing campaign gates.
    save.profile.honor = 150;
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
  const [aiming, setAiming] = useState(false);
  const [aimPitch, setAimPitch] = useState(0);
  const [framing, setFraming] = useState<"none" | "contain">("contain");
  const [frameWidth, setFrameWidth] = useState<number | null>(null);
  const [comparison, setComparison] = useState(false);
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
    <header className="fixture-header"><h1>Personnalisation et arsenal · contrôle LOT16</h1>
      <p>Composants de production sur une campagne de contrôle isolée.</p>
      <nav aria-label="Écran de contrôle">
        {([ ["forge", "Forge"], ["look", "Établi"], ["arsenal", "Arsenal"] ] as const).map(([id, label]) =>
          <button key={id} type="button" data-lot16-screen={id} aria-pressed={screen === id}
            onClick={() => setScreen(id)}>{label}</button>)}
      </nav>
    </header>
    <main className="fixture-columns">
      <section data-lot16-editor>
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
        <section data-lot16-rig><h2>Aperçu du chasseur équipé</h2>
          <button type="button" data-lot16-facing onClick={() => setFacing(value => value === 1 ? -1 : 1)}>Changer de côté</button>
          <label><input type="checkbox" data-lot16-aiming checked={aiming}
            onChange={event => setAiming(event.target.checked)} /> Visée de contrôle</label>
          <label>Inclinaison de visée <select data-lot16-aim-pitch value={aimPitch}
            onChange={event => setAimPitch(Number(event.target.value))}>
            <option value="0">Horizontale</option><option value="-0.45">Vers le haut</option>
            <option value="0.45">Vers le bas</option>
          </select></label>
          <label>Cadrage de contrôle <select data-lot16-framing value={framing}
            onChange={event => setFraming(event.target.value as "none" | "contain")}>
            <option value="contain">Aperçu contenu</option><option value="none">Cadrage précédent</option>
          </select></label>
          <label>Largeur du cadre <select data-lot16-frame-width value={frameWidth ?? "auto"}
            onChange={event => setFrameWidth(event.target.value === "auto" ? null : Number(event.target.value))}>
            <option value="auto">Automatique</option><option value="220">220 px</option>
            <option value="300">300 px</option><option value="440">440 px</option>
          </select></label>
          <div data-lot16-frame style={{ width: frameWidth ?? "100%", maxWidth: "100%", height: 440,
            overflow: "hidden", position: "relative", background: "#101b16" }}>
            <HunterRigPreview appearance={visible} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
              gearIds={save.loadout.gearIds} size={framing === "contain" ? "100%" : "min(88%, 440px)"}
              framing={framing} facing={facing} aiming={aiming}
              aimAngle={facing === 1 ? aimPitch : Math.PI - aimPitch} bladesExtended />
          </div>
        </section>
        <section data-lot16-study><ProducedBodyStudy appearance={visible} /></section>
      </aside>
    </main>
    <button type="button" data-lot16-comparison-toggle onClick={() => setComparison(value => !value)}>
      Comparer les cadrages
    </button>
    {comparison && <section data-lot16-comparison style={{ padding: 20, background: "#101b16", width: 680,
      maxWidth: "100%", boxSizing: "border-box", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 20 }}>
      {(["none", "contain"] as const).map(mode => <div key={mode}>
        <h2 style={{ fontSize: 18 }}>{mode === "none" ? "Cadrage précédent" : "Cadrage complet"}</h2>
        <div data-lot16-comparison-frame={mode} style={{ width: "100%", height: 440, overflow: "hidden",
          position: "relative", border: "1px solid #53634f", boxSizing: "border-box" }}>
          <HunterRigPreview appearance={visible} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
            gearIds={save.loadout.gearIds} size={mode === "contain" ? "100%" : "min(88%, 440px)"}
            framing={mode} facing={facing} aiming={aiming}
            aimAngle={facing === 1 ? aimPitch : Math.PI - aimPitch} bladesExtended />
        </div>
      </div>)}
    </section>}
    <p role="status" data-lot16-write>{message}</p>
    <output hidden data-lot16-state>{JSON.stringify({ appearance: save.appearance, preview: visible, loadout: save.loadout, inventory: save.inventory, facing, aiming, aimPitch, framing, frameWidth })}</output>
  </>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
