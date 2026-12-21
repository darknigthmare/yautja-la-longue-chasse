"use client";

import { useState } from "react";
import HunterChromaticForgeV113 from "../game/HunterChromaticForgeV113";
import HunterLookBasics from "../game/HunterLookBasics";
import HunterPieceForgeV146, { type CustomizationApplyV146 } from "../game/HunterPieceForgeV146";
import BiomaskInspectionPreviewV1 from "../game/BiomaskInspectionPreviewV1";
import HunterAppearanceSyncPreviewV3 from "../game/HunterAppearanceSyncPreviewV3";
import { normalizeHunterAppearanceIdentityV3 } from "../game/systems/hunterAppearanceIdentityV3";
import HunterRearInspectionV180 from "../game/HunterRearInspectionV180";
import HunterOfficialAssemblyPickerV183 from "../game/HunterOfficialAssemblyPickerV183";
import HunterOfficialVariantArchiveV181 from "../game/HunterOfficialVariantArchiveV181";
import { applyHunterOfficialAssemblyV183, officialAssemblyByIdV183 } from "../game/hunterOfficialAssembliesV183";
import { applyHunterOfficialVariantV181, officialVariantByIdV181 } from "../game/hunterOfficialVariantsV181";
import { progressFromSaveV196 } from "../game/hunterAssembliesV188";
import TrainingBodyChoiceV214 from "../game/TrainingBodyChoiceV214";
import { trainingArchetypeV214, type TrainingArchetypeKeyV214 } from "../game/trainingArchetypesV214";
import type { HunterChromaticsV113 } from "../game/hunterChromaticsV113";
import { HUNTER_SKIN_TONES } from "../game/hunterSkinTones";
import { normalizeHunterAppearanceV146 } from "../game/save";
import { commitHunterChromaticsV116 } from "../game/systems/hunterChromaticPersistenceV116";
import type { HunterAppearance, SaveGame } from "../game/types";
import { hunterAppearanceHasMask } from "../game/userHunterVariants";
import styles from "./session.module.css";

interface Props {
  save: SaveGame;
  readSave: () => SaveGame;
  replaceSave: (next: SaveGame) => void;
  disabled: boolean;
  onNotify: (message: string) => void;
}

export default function DevAppearanceExercise({ save, readSave, replaceSave, disabled, onNotify }: Props) {
  const [draftPieces, setDraftPieces] = useState<HunterAppearance | null>(null);
  const [draftChromatics, setDraftChromatics] = useState<HunterChromaticsV113 | null>(null);
  const [showMask, setShowMask] = useState(true);
  const [aiming, setAiming] = useState(false);
  const [inspectBiomask, setInspectBiomask] = useState(false);
  const [view, setView] = useState<"right" | "left" | "rear">("right");
  const [trainingKey, setTrainingKey] = useState<TrainingArchetypeKeyV214>(() => trainingArchetypeV214(save.appearance).key);
  const appearance = {
    ...(draftPieces ?? save.appearance),
    ...(draftChromatics ? { chromaticsV113: draftChromatics } : {}),
  };
  const commitPieces = (apply: CustomizationApplyV146, message: string) => {
    if (disabled) return false;
    const next = apply(readSave());
    if (!next) return false;
    replaceSave(next);
    onNotify(message);
    return true;
  };
  const commitChromatics = (draft: HunterChromaticsV113) => {
    if (disabled) return false;
    const result = commitHunterChromaticsV116({
      current: readSave(),
      expectedOwnerCreatedAt: save.createdAt,
      draft,
      write: next => ({
        save: { ...next, appearance: normalizeHunterAppearanceV146(next.appearance) },
        persisted: true,
        failure: null,
      }),
      reconcile: () => ({ status: "retry", save: null, failure: null }),
    });
    if (!result.ok) return false;
    replaceSave(result.save);
    onNotify("Teintes et matières appliquées dans cet essai.");
    return true;
  };
  const applyReference = (id: string, ensemble: boolean, arsenalModelId?: string) => {
    if (disabled) return;
    if (ensemble ? !officialAssemblyByIdV183(id) : !officialVariantByIdV181(id)) return;
    const current = readSave();
    const next = ensemble ? applyHunterOfficialAssemblyV183(current.appearance, id) : applyHunterOfficialVariantV181(current.appearance, id, arsenalModelId);
    replaceSave({ ...current, appearance: normalizeHunterAppearanceV146(next) });
    setDraftPieces(null); setDraftChromatics(null);
    onNotify("Références appliquées dans cet essai. Les sprites absents ne sont pas créés et aucun équipement de combat n’est accordé.");
  };
  const maskWorn = showMask && hunterAppearanceHasMask(appearance);
  const canAim = !inspectBiomask && maskWorn && save.loadout.weaponIds.includes("plasma-caster");
  const inspectMask = (next: HunterAppearance) => {
    setInspectBiomask(true);
    setShowMask(hunterAppearanceHasMask(next));
    setAiming(false);
    setView(current => current === "rear" ? "right" : current);
  };

  return <div className={styles.forgeLab} data-dev-appearance-exercise>
    <div className={`${styles.forgePreview} ${styles.appearancePreview}`} data-dev-appearance-preview>
      <div className={styles.actions} role="group" aria-label="Angle de l’aperçu">
        <button type="button" disabled={disabled} aria-pressed={view === "right"} onClick={() => setView("right")}>Profil droit</button>
        <button type="button" disabled={disabled} aria-pressed={view === "left"} onClick={() => setView("left")}>Profil opposé</button>
        <button type="button" disabled={disabled} aria-pressed={view === "rear"}
          onClick={() => { setInspectBiomask(false); setView("rear"); }}>Dos · inspection</button>
      </div>
      {view === "rear" ? <HunterRearInspectionV180 appearance={appearance} weaponIds={save.loadout.weaponIds} size={280} /> :
        <BiomaskInspectionPreviewV1 appearance={appearance} armorId={save.loadout.armorId}
          enabled={inspectBiomask} onEnabledChange={setInspectBiomask} disabled={disabled}
          weaponIds={save.loadout.weaponIds} gearIds={save.loadout.gearIds}
          maskWorn={maskWorn} aiming={aiming && canAim} facing={view === "left" ? -1 : 1} size={280} />}
      <button type="button" aria-pressed={maskWorn} disabled={disabled || !hunterAppearanceHasMask(appearance)}
        onClick={() => { setShowMask(value => !value); setAiming(false); }}>Porter le biomasque dans l’aperçu</button>
      <button type="button" aria-pressed={aiming && canAim} disabled={disabled || !canAim}
        onClick={() => setAiming(value => !value)}>Viser dans l’aperçu</button>
    </div>
    <div className={styles.appearanceEditors}>
      <details className={styles.studySection} data-dev-shared-appearance>
        <summary>Jungle Hunter · comparer les vues et l’apparence partagée</summary>
        <HunterAppearanceSyncPreviewV3 appearance={appearance} loadout={save.loadout}
          identity={normalizeHunterAppearanceIdentityV3(save.appearanceIdentityV3, save.createdAt)}
          gauntletVariantId={save.gauntletV134?.equippedId ?? null} heavyWearV146={save.customizationV146?.heavyWear}
          profileLabel="Aperçu de la personnalisation, brouillons inclus" />
        <a href="/dev/jungle-hunter">Ouvrir l’atelier indépendant du Jungle Hunter</a>
      </details>
      <HunterLookBasics appearance={save.appearance} skinOptions={HUNTER_SKIN_TONES} disabled={disabled} badBlood
        assemblyProgressV188={progressFromSaveV196(save)}
        onInspectFace={() => { setInspectBiomask(true); setShowMask(false); setAiming(false); setView("right"); }}
        onInspectRear={() => { setInspectBiomask(false); setView("rear"); }} onInspectMask={inspectMask}
        editorLinks={{ chromatics: "#dev-hunter-pigments", pieces: "#dev-hunter-pieces" }}
        onChange={(next, field) => {
          if (disabled) return;
          const normalized = normalizeHunterAppearanceV146(next);
          replaceSave({ ...readSave(), appearance: normalized });
          if (field === "biomaskFitsV1") {
            inspectMask(normalized);
          }
        }} />
      <section className={styles.studySection} data-dev-official-appearance>
        <h3>Pièces et ensembles documentés</h3>
        <HunterOfficialAssemblyPickerV183 appearance={save.appearance} disabled={disabled} onApply={id => applyReference(id, true)} />
        <HunterOfficialVariantArchiveV181 appearance={save.appearance} disabled={disabled} onApply={(id, modelId) => applyReference(id, false, modelId)} />
      </section>
      <section className={styles.studySection} data-dev-training-portraits>
        <h3>Tenues d’apprentissage · portraits natifs</h3>
        <TrainingBodyChoiceV214 value={trainingKey} disabled={disabled} onChange={setTrainingKey} />
        <p>Cette sélection compare les portraits des gabarits d’apprentissage. Elle ne modifie ni ta tenue adulte ni une progression. Pour jouer l’enfance et la formation avec ce choix, crée une campagne depuis le menu du jeu.</p>
      </section>
      <div id="dev-hunter-pigments">
        <HunterChromaticForgeV113
          key={JSON.stringify(save.appearance.chromaticsV113 ?? null)}
          appearance={save.appearance}
          disabled={disabled}
          onPreview={setDraftChromatics}
          onCommit={commitChromatics}
        />
      </div>
      <div id="dev-hunter-pieces">
        <HunterPieceForgeV146 save={save} disabled={disabled}
          onPreview={setDraftPieces} onCommit={commitPieces}
          onInspectMask={inspectMask} />
      </div>
    </div>
  </div>;
}
