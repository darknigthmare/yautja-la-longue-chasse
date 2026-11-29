"use client";

import { useState } from "react";
import HunterChromaticForgeV113 from "../game/HunterChromaticForgeV113";
import HunterLookBasics from "../game/HunterLookBasics";
import HunterPieceForgeV146, { type CustomizationApplyV146 } from "../game/HunterPieceForgeV146";
import HunterRigPreview from "../game/HunterRigPreview";
import type { HunterChromaticsV113 } from "../game/hunterChromaticsV113";
import { HUNTER_SKIN_TONES } from "../game/hunterSkinTones";
import { normalizeHunterAppearanceV146 } from "../game/save";
import { commitHunterChromaticsV116 } from "../game/systems/hunterChromaticPersistenceV116";
import type { HunterAppearance, SaveGame } from "../game/types";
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
  const maskWorn = showMask && appearance.biomaskId !== null;
  const canAim = maskWorn && save.loadout.weaponIds.includes("plasma-caster");

  return <div className={styles.forgeLab} data-dev-appearance-exercise>
    <div className={`${styles.forgePreview} ${styles.appearancePreview}`} data-dev-appearance-preview>
      <HunterRigPreview appearance={appearance} armorId={save.loadout.armorId}
        weaponIds={save.loadout.weaponIds} gearIds={save.loadout.gearIds}
        maskWorn={maskWorn} aiming={aiming && canAim} size={280} />
      <button type="button" aria-pressed={maskWorn} disabled={disabled || !appearance.biomaskId}
        onClick={() => { setShowMask(value => !value); setAiming(false); }}>Porter le biomasque dans l’aperçu</button>
      <button type="button" aria-pressed={aiming && canAim} disabled={disabled || !canAim}
        onClick={() => setAiming(value => !value)}>Viser dans l’aperçu</button>
    </div>
    <div className={styles.appearanceEditors}>
      <HunterLookBasics appearance={save.appearance} skinOptions={HUNTER_SKIN_TONES} disabled={disabled}
        editorLinks={{ chromatics: "#dev-hunter-pigments", pieces: "#dev-hunter-pieces" }}
        onChange={next => {
          if (disabled) return;
          replaceSave({ ...readSave(), appearance: normalizeHunterAppearanceV146(next) });
        }} />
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
          onPreview={setDraftPieces} onCommit={commitPieces} />
      </div>
    </div>
  </div>;
}
