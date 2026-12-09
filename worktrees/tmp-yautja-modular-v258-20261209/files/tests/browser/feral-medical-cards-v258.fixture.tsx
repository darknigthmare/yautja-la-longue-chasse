/** Actual choice components and save writer, without the body renderer. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import HunterFeralMedicalChoicesV257 from "../../app/game/HunterFeralMedicalChoicesV257";
import HunterOfficialArsenalChoicesV251 from "../../app/game/HunterOfficialArsenalChoicesV251";
import { applyHunterOfficialVariantV181 } from "../../app/game/hunterOfficialVariantsV181";
import { clearFeralMedicalV257, feralMedicalCompatibleV257, feralMedicalSelectedV257, FERAL_MEDICAL_V257 } from "../../app/game/hunterFeralMedicalV257";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import type { HunterAppearance } from "../../app/game/types";

const KEY = "yautja-medical-cards-v258-fixture";
function initialSave() {
  const url = new URL(location.href);
  if (url.searchParams.has("reset")) {
    localStorage.removeItem(KEY); url.searchParams.delete("reset"); history.replaceState(null, "", url);
  }
  if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
  const save = defaultSave("2026-12-09T00:00:00.000Z");
  save.appearance = selectUserHunterVariant(save.appearance, "observations-hornhead");
  return save;
}
function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [draft, setDraft] = useState<HunterAppearance>(() => save.appearance);
  const [message, setMessage] = useState("");
  const apply = (referenceId: string, modelId?: string) => setDraft(current => applyHunterOfficialVariantV181(current, referenceId, modelId));
  const persist = () => {
    const result = writeSaveWithStatus({ ...save, appearance: draft }, localStorage, KEY);
    if (result.persisted) {
      const restored = loadSave(localStorage, KEY); setSave(restored); setDraft(restored.appearance);
    }
    setMessage(result.persisted ? "Choix enregistré" : "Écriture non confirmée");
  };
  return <main>
    <h1>Cartes Feral, Dek et Valkyrie · recette ciblée V258</h1>
    <p>Composants de choix réels et sauvegarde réelle ; cette recette n’exerce pas la Forge complète ni les gestes en chasse.</p>
    <section aria-label="Corps de contrôle">
      <button data-body-native onClick={() => setDraft(current => applyHunterMorphologyProfileV185(current, "classic-jungle-screen"))}>Corps natif</button>
      <button data-body-hornhead onClick={() => setDraft(current => selectUserHunterVariant(current, "observations-hornhead"))}>Corps Hornhead</button>
      <button data-confirm onClick={persist}>Enregistrer le choix</button>
      <button data-cancel onClick={() => setDraft(save.appearance)}>Annuler le brouillon</button>
      <p role="status" data-save-message>{message}</p>
    </section>
    <section data-medical-card>
      <h2>Dispositif médical Feral</h2>
      <HunterFeralMedicalChoicesV257 appearance={draft} referenceId={FERAL_MEDICAL_V257.referenceId} disabled={false}
        onApply={apply} onRemove={() => setDraft(current => clearFeralMedicalV257(current))} />
    </section>
    <section data-dek-card>
      <h2>Dek NECA</h2>
      <HunterOfficialArsenalChoicesV251 appearance={draft} referenceId="arme-necadek-neca-dek-fouet-de-razor-grass" disabled={false} onApply={apply} />
    </section>
    <section data-valkyrie-card>
      <h2>Valkyrie PHG</h2>
      <HunterOfficialArsenalChoicesV251 appearance={draft} referenceId="arme-phgvalkyrie-valkyrie-norse-hammer" disabled={false} onApply={apply} />
    </section>
    <output hidden data-state>{JSON.stringify({ savedAppearance: save.appearance, draft,
      inventory: save.inventory, loadout: save.loadout, gauntletV134: save.gauntletV134,
      medicalSelected: feralMedicalSelectedV257(draft), medicalCompatible: feralMedicalCompatibleV257(draft) })}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
