/** Isolated real galleries: no game scene or rig to confound source residency. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import ProducedArsenalSection from "../../app/game/ProducedArsenalSection";
import HunterOfficialVariantArchiveV181 from "../../app/game/HunterOfficialVariantArchiveV181";
import { PRODUCED_ARSENAL, equipProducedArsenal } from "../../app/game/producedArsenal";
import { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181, applyHunterOfficialVariantV181 } from "../../app/game/hunterOfficialVariantsV181";
import { hunterOfficialArsenalLinksV251 } from "../../app/game/hunterOfficialArsenalLinksV251";
import { applyHunterMorphologyProfileV185, hunterPartMatchesMorphologyV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { defaultSave, loadSave, normalizeSave, writeSaveWithStatus } from "../../app/game/save";
import { WEAPONS, GEAR } from "../../app/game/data";
import type { HunterAppearance, SaveGame } from "../../app/game/types";

const STORAGE_KEY = "yautja-bounded-gallery-v252-fixture";
const profileChoices = [
  { id: "feral-prey-screen", label: "Feral" }, { id: "assassin-upgrade-screen", label: "Assassin" },
] as const;
const expected = {
  arsenal: PRODUCED_ARSENAL.map(entry => ({ id: entry.id, asset: entry.defaultAssetId, family: entry.binding.id })),
  archive: HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.flatMap(reference => {
    const links = hunterOfficialArsenalLinksV251(reference.id);
    return links.length ? [{ id: reference.id, models: links.map(link => ({ id: link.entry.id,
      assets: link.visuals.map(visual => ({ id: visual.id, src: visual.src, width: visual.width, height: visual.height })) })) }] : [];
  }),
  profiles: Object.fromEntries(profileChoices.map(profile => [profile.id,
    HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.filter(reference => hunterPartMatchesMorphologyV185(reference, profile.id)).map(reference => reference.id)])),
};

function initialSave() {
  if (localStorage.getItem(STORAGE_KEY)) return loadSave(localStorage, STORAGE_KEY);
  const save = defaultSave("2026-12-08T00:00:00.000Z");
  save.inventory.unlockedWeaponIds = WEAPONS.map(weapon => weapon.id);
  save.inventory.unlockedGearIds = GEAR.map(gear => gear.id);
  save.profile.honor = 5000;
  save.loadout.weaponIds = ["wristblades", "heavy-melee"];
  save.appearance.producedArsenalSelections = { "heavy-melee": "scarface-maul" };
  return normalizeSave(save);
}

function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [draft, setDraft] = useState<HunterAppearance | null>(null);
  const [screen, setScreen] = useState(() => new URLSearchParams(location.search).get("screen") === "archive" ? "archive" : "arsenal");
  const [message, setMessage] = useState("");
  const persist = (next: SaveGame) => {
    const result = writeSaveWithStatus(next, localStorage, STORAGE_KEY);
    setMessage(result.persisted ? "Campagne de contrôle enregistrée" : String(result.failure));
    if (result.persisted) setSave(loadSave(localStorage, STORAGE_KEY));
    return result.persisted;
  };
  return <>
    <header><h1>Galeries de personnalisation · contrôle V252</h1>
      <nav aria-label="Galerie de contrôle">
        <button type="button" data-gallery-screen="arsenal" aria-pressed={screen === "arsenal"}
          onClick={() => setScreen("arsenal")}>Arsenal</button>
        <button type="button" data-gallery-screen="archive" aria-pressed={screen === "archive"}
          onClick={() => setScreen("archive")}>Catalogue</button>
      </nav>
      <div hidden={!new URLSearchParams(location.search).has("profile-switch")} role="group" aria-label="Profil de contrôle">
        {profileChoices.map(profile => <button key={profile.id} type="button" data-gallery-profile-v252={profile.id}
          onClick={() => setDraft(current => applyHunterMorphologyProfileV185(current ?? save.appearance, profile.id))}>
          {profile.label}
        </button>)}
      </div>
    </header>
    <main data-gallery-fixture-v252>
      {screen === "arsenal" ? <ProducedArsenalSection save={save} onEquip={id => {
        const result = equipProducedArsenal(save, id);
        return result.ok && persist(result.save);
      }} /> : <>
        <HunterOfficialVariantArchiveV181 appearance={draft ?? save.appearance}
          onApply={(id, modelId) => setDraft(current => applyHunterOfficialVariantV181(current ?? save.appearance, id, modelId))} />
        <div className="fixture-actions">
          <button type="button" data-gallery-cancel onClick={() => setDraft(null)}>Annuler</button>
          <button type="button" data-gallery-save onClick={() => {
            if (draft && persist({ ...save, appearance: draft })) setDraft(null);
          }}>Enregistrer le choix</button>
        </div>
      </>}
    </main>
    <p role="status">{message}</p>
    <output hidden data-gallery-expected-v252>{JSON.stringify(expected)}</output>
    <output hidden data-gallery-state-v252>{JSON.stringify({ appearance: save.appearance,
      preview: draft ?? save.appearance, loadout: save.loadout, inventory: save.inventory })}</output>
  </>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
