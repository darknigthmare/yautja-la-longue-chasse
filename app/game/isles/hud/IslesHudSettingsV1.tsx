"use client";
/**
 * HUD settings of The Isles (ISLES-HUD-AAA), shown in the pause menu:
 * Bio-mask or full layout (ISLES-HUD-BIOMASK-V2), contextual fading, readout scale and biomask lens effects. Native form
 * controls only, so keyboard, gamepad focus and assistive technology work as is.
 */
import {ISLES_HUD_SCALES_V1, setIslesHudPrefsV1, useIslesHudPrefsV1} from "./islesHudPrefsV1";
import styles from "./IslesHudSettingsV1.module.css";

/** The settings group. Changes apply immediately and are remembered on this device when storage allows it. */
export function IslesHudSettingsV1() {
  const prefs = useIslesHudPrefsV1();
  return <fieldset className={styles.settings} data-isles-hud-settings>
    <legend>Interface en chasse</legend>
    <div className={styles.segmented} role="radiogroup" aria-label="Disposition du HUD" data-isles-hud-layout-setting>
      {([["biomask", "Bio-mask épuré", "Cartes au besoin, tiroirs F1 à F4"], ["full", "HUD complet", "Tous les panneaux et boutons"]] as const).map(([value, label, hint]) =>
        <label key={value} className={styles.option}>
          <input type="radio" name="isles-hud-layout" value={value} checked={prefs.layout === value} onChange={() => setIslesHudPrefsV1({layout: value})}/>
          <span><b>{label}</b><small>{hint}</small></span>
        </label>)}
    </div>
    <div className={styles.segmented} role="radiogroup" aria-label="Lecture des relevés">
      {([["contextual", "Contextuelle", "Les relevés calmes s’atténuent"], ["always", "Toujours visible", "Aucune atténuation"]] as const).map(([value, label, hint]) =>
        <label key={value} className={styles.option}>
          <input type="radio" name="isles-hud-visibility" value={value} checked={prefs.visibility === value} onChange={() => setIslesHudPrefsV1({visibility: value})}/>
          <span><b>{label}</b><small>{hint}</small></span>
        </label>)}
    </div>
    <label className={styles.row}>Taille des relevés
      <select value={String(prefs.scale)} onChange={event => setIslesHudPrefsV1({scale: Number(event.target.value)})}>
        {ISLES_HUD_SCALES_V1.map(scale => <option key={scale} value={String(scale)}>{Math.round(scale * 100)} %</option>)}
      </select>
    </label>
    <label className={styles.check}>
      <input type="checkbox" checked={prefs.lens} onChange={event => setIslesHudPrefsV1({lens: event.target.checked})}/>
      Effets de lentille du biomask (vignette, balayage, teinte de vision)
    </label>
  </fieldset>;
}
