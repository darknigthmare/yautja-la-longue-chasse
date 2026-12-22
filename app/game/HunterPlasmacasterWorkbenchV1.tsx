"use client";

import { useEffect, useId, useState } from "react";
import { HunterRigPreview } from "./HunterRigPreview";
import ModularWeaponInspector from "./ModularWeaponInspector";
import { modularWeaponKit } from "./modularWeapons";
import { producedArsenalCasterIncludesMount, producedArsenalVisualFor, selectedProducedArsenal } from "./producedArsenal";
import { casterEnergyColorV1 } from "./hunterCasterColorsV188";
import { setCasterMountV188, type CasterAssemblyV188 } from "./hunterAssembliesV188";
import { CASTER_PREVIEW_DURATION_V1, CASTER_WORKSHOP_MODELS_V1, CASTER_WORKSHOP_PALETTES_V1,
  casterPigmentInputV1, casterWorkshopSelectionV1, clearCasterPigmentsV1, sampleCasterPreviewV1, sampleCasterPairPreviewV2,
  setCasterPigmentsV1, setWolfCasterPairV2 } from "./hunterPlasmacasterWorkshopV1";
import type { HunterLookField } from "./hunterLookAppearance";
import type { HunterAppearance, Loadout } from "./types";
import type { HunterRigPose } from "./hunterRig";
import { hunterAppearanceHasMask } from "./userHunterVariants";
import styles from "./HunterPlasmacasterWorkbenchV1.module.css";

export default function HunterPlasmacasterWorkbenchV1({ appearance, loadout, disabled = false, onChange }: {
  appearance: HunterAppearance; loadout?: Loadout; disabled?: boolean;
  onChange: (appearance: HunterAppearance, field: HunterLookField) => void;
}) {
  const id = useId();
  const [facing, setFacing] = useState<1 | -1>(1);
  const [aimDegrees, setAimDegrees] = useState(-12);
  const [pose, setPose] = useState<HunterRigPose>("idle");
  const [debug, setDebug] = useState(false);
  const [mask, setMask] = useState(true);
  const [partsOpen, setPartsOpen] = useState(false);
  const [playback, setPlayback] = useState({ time: 1.1, playing: false });
  const [reducedMotion, setReducedMotion] = useState(false);
  const entry = selectedProducedArsenal(appearance, "plasma-caster");
  const visual = producedArsenalVisualFor(appearance, "plasma-caster");
  const kit = visual ? modularWeaponKit(visual.id) : null;
  const isWolf = entry?.id === "wolf-plasma-caster-avpr";
  const pairMode = isWolf ? appearance.assembliesV188?.caster?.wolfPairV2?.fireMode : undefined;
  const hasSeparateMount = !visual || !producedArsenalCasterIncludesMount(visual) || !!kit?.includesMount;
  const hasArticulatedDeployment = hasSeparateMount;
  const sample = sampleCasterPreviewV1(playback.time);
  const visiblePhase = hasArticulatedDeployment ? sample.phase
    : sample.phase === "Replié" || sample.phase === "Repli" ? "Position d’attente"
    : sample.phase === "Déploiement" ? "Mise en visée" : sample.phase;
  const energy = casterEnergyColorV1(appearance, "#80dfff");
  const sourceModels = CASTER_WORKSHOP_MODELS_V1.filter(model => !model.id.startsWith("user-"));
  const customModels = CASTER_WORKSHOP_MODELS_V1.filter(model => model.id.startsWith("user-"));
  const updateAssemblies = (assemblies: HunterAppearance["assembliesV188"]) => {
    if (!disabled) onChange({ ...appearance, presetId: "custom", assembliesV188: assemblies }, "assembliesV188");
  };
  const seek = (time: number) => setPlayback({ time, playing: false });
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReducedMotion(preference.matches); if (preference.matches) setPlayback(value => ({ ...value, playing: false })); };
    const pause = () => { if (document.hidden) setPlayback(value => ({ ...value, playing: false })); };
    update(); preference.addEventListener("change", update); document.addEventListener("visibilitychange", pause);
    return () => { preference.removeEventListener("change", update); document.removeEventListener("visibilitychange", pause); };
  }, []);
  useEffect(() => {
    if (!playback.playing || reducedMotion) return;
    let request = 0, last = 0;
    const tick = (time: number) => {
      if (document.hidden) return;
      const delta = last ? Math.min(.05, (time - last) / 1000) : 0;
      if (last) setPlayback(value => {
        const next = Math.min(CASTER_PREVIEW_DURATION_V1, value.time + delta);
        return { time: next, playing: next < CASTER_PREVIEW_DURATION_V1 };
      });
      last = time; request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick); return () => cancelAnimationFrame(request);
  }, [playback.playing, reducedMotion]);

  return <section className={styles.workbench} aria-labelledby={`${id}-title`} data-caster-workbench-v1>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Forge du clan</p><h3 id={`${id}-title`}>Plasmacaster</h3></div>
      <span className={styles.badge}>{kit ? `${kit.parts.length} pièces séparées` : visual ? "Modèle complet" : "Support articulé"}</span>
    </header>
    <p className={styles.intro}>Choisis la silhouette, règle ses matières et examine le mouvement du canon sur ton chasseur.</p>
    <div className={styles.layout}>
      <div className={styles.scene}>
        <div className={styles.sceneCaption}><span>Banc d’essai</span><strong data-caster-preview-phase>{visiblePhase}</strong></div>
        <div className={styles.hunter}>
          <HunterRigPreview appearance={appearance} armorId={loadout?.armorId ?? "hunter"} weaponIds={["plasma-caster"]}
            framing="contain" size="100%" maskWorn={mask && hunterAppearanceHasMask(appearance)} facing={facing} pose={pose} speed={pose === "run" ? 200 : 0}
            phase={playback.time * .5} aiming={sample.deployment > .1} aimAngle={facing > 0 ? aimDegrees * Math.PI / 180 : Math.PI - aimDegrees * Math.PI / 180}
            casterDeployment={sample.deployment} casterCharge={sample.charge} recoil={sample.recoil} debugBones={debug}
            casterPairPreviewV2={pairMode ? sampleCasterPairPreviewV2(playback.time, pairMode) : undefined}
            label={`Essai du plasmacaster : ${entry?.label ?? "assemblage standard"}`} />
        </div>
        <div className={styles.timeline}>
          <button type="button" disabled={reducedMotion} aria-label={playback.playing ? "Suspendre l’essai du canon" : "Lancer le cycle du canon"}
            onClick={() => setPlayback(value => value.playing ? { ...value, playing: false } : { time: 0, playing: true })}>
            {playback.playing ? "Pause" : "Tester le cycle"}</button>
          <label>Instant de l’essai<input aria-label="Instant de l’essai du canon" type="range" min={0} max={CASTER_PREVIEW_DURATION_V1}
            step={.01} value={playback.time} onChange={event => seek(Number(event.target.value))} /></label>
        </div>
        <div className={styles.actions} role="group" aria-label="Étapes du canon">
          {[[hasArticulatedDeployment ? "Replié" : "Au repos", 0], [hasArticulatedDeployment ? "Déployé" : "En visée", 1.1], ["Chargé", 2.35], ["Tir", 2.42]] .map(([label, time]) =>
            <button type="button" key={label} onClick={() => seek(Number(time))}>{label}</button>)}
        </div>
        {!hasArticulatedDeployment && <p className={styles.note}>Le repli articulé reste indisponible sur ce modèle complet. L’essai permet d’examiner sa visée, sa charge et son tir.</p>}
        {reducedMotion && <p className={styles.note}>Animation réduite : les étapes et le curseur restent disponibles.</p>}
      </div>
      <div className={styles.settings}>
        <label className={styles.control}>Modèle de canon
          <select data-caster-model disabled={disabled} value={entry?.id ?? ""} onChange={event => {
            if (disabled) return;
            const selections = casterWorkshopSelectionV1(appearance.producedArsenalSelections, event.target.value);
            onChange({ ...appearance, presetId: "custom", producedArsenalSelections: selections }, "producedArsenalSelections");
          }}>
            <option value="">Assemblage standard du clan</option>
            <optgroup label="Modèles de la collection">{sourceModels.map(model => <option value={model.id} key={model.id}>{model.label}</option>)}</optgroup>
            <optgroup label="Créations et références personnelles">{customModels.map(model => <option value={model.id} key={model.id}>{model.label}</option>)}</optgroup>
          </select>
        </label>
        {isWolf && <label className={styles.control}>Configuration de Wolf
          <select data-caster-pair-v2 disabled={disabled} value={pairMode ?? "single"}
            onChange={event => updateAssemblies(setWolfCasterPairV2(appearance.assembliesV188,
              event.target.value as "single" | "alternate" | "salvo"))}>
            <option value="single">Un canon</option>
            <option value="alternate">Deux canons · tirs alternés</option>
            <option value="salvo">Deux canons · salve</option>
          </select>
        </label>}
        {!pairMode && <label className={styles.control}>Fixation
          <select data-caster-mount disabled={disabled || !!pairMode} value={appearance.assembliesV188?.caster?.mountSide ?? "reference"}
            onChange={event => updateAssemblies(setCasterMountV188(appearance.assembliesV188, event.target.value as CasterAssemblyV188["mountSide"]))}>
            <option value="reference">Fixation du modèle</option><option value="left">Épaule gauche</option><option value="right">Épaule droite</option>
          </select>
        </label>}
        {pairMode && <p className={styles.note}>Un canon sur chaque épaule. {pairMode === "salvo"
          ? "La salve exige deux canons prêts et l’énergie des deux tirs."
          : "Chaque tir passe d’un canon à l’autre ; leur chauffe reste indépendante."}</p>}
        {loadout && !loadout.weaponIds.includes("plasma-caster") && <p className={styles.note}>Le modèle est conservé dans ta tenue. Équipe le plasmacaster à l’armurerie pour l’emporter en chasse.</p>}
        <fieldset className={styles.pigments} disabled={disabled}><legend>Matières et énergie</legend>
          <div className={styles.swatches}>
            {([["base", "Socle", "#484c49"], ["articulation", "Articulations", "#717772"],
              ["cannon", hasSeparateMount ? "Canon" : "Teinte générale", "#7b8179"], ["energy", "Plasma", energy]] as const).map(([zone, label, fallback]) =>
              <label key={zone} className={styles.swatch}>{label}<input type="color" aria-label={`Couleur ${label.toLowerCase()} du plasmacaster`}
                disabled={!hasSeparateMount && (zone === "base" || zone === "articulation")}
                value={appearance.assembliesV188?.caster?.colors?.[zone] ?? fallback} onChange={event => {
                  const color = casterPigmentInputV1(event.target.value);
                  if (color) updateAssemblies(setCasterPigmentsV1(appearance.assembliesV188, { [zone]: color }));
                }} /></label>)}
          </div>
          {!hasSeparateMount && <p className={styles.note}>Sur cette pièce complète, la teinte couvre l’ensemble du modèle.</p>}
          <div className={styles.actions}>{CASTER_WORKSHOP_PALETTES_V1.map(palette => <button key={palette.id} type="button"
            onClick={() => updateAssemblies(setCasterPigmentsV1(appearance.assembliesV188, palette.colors))}>{palette.label}</button>)}</div>
          <button type="button" className={styles.restore} onClick={() => updateAssemblies(clearCasterPigmentsV1(appearance.assembliesV188))}>
            Retirer les teintes de cet assemblage
          </button>
          <p className={styles.note}>Le plasma et le laser de visée gardent chacun leur couleur. Les palettes de l’atelier sont des personnalisations.</p>
        </fieldset>
        <details className={styles.details}><summary>Orientation et posture d’essai</summary>
          <label className={styles.control}>Visée : {aimDegrees}°<input type="range" min={-60} max={35} step={1} value={aimDegrees}
            onChange={event => setAimDegrees(Number(event.target.value))} /></label>
          <div className={styles.actions} role="group" aria-label="Sens d’inspection">
            <button type="button" aria-pressed={facing === 1} onClick={() => setFacing(1)}>Vers la droite</button>
            <button type="button" aria-pressed={facing === -1} onClick={() => setFacing(-1)}>Vers la gauche</button>
          </div>
          <label className={styles.control}>Posture<select value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
            <option value="idle">À l’arrêt</option><option value="run">En course</option><option value="climb">En escalade</option>
          </select></label>
          <label className={styles.toggle}><input type="checkbox" checked={mask} onChange={event => setMask(event.target.checked)} /> Biomask dans l’aperçu</label>
          <label className={styles.toggle}><input type="checkbox" checked={debug} onChange={event => setDebug(event.target.checked)} /> Voir les points d’articulation</label>
        </details>
      </div>
    </div>
    {kit && <details className={styles.details} onToggle={event => setPartsOpen(event.currentTarget.open)}>
      <summary>Examiner le canon et ses pièces séparées</summary>
      {partsOpen && <ModularWeaponInspector visualId={kit.visualId} upgradeLevel={0} />}
    </details>}
    {entry && <details className={styles.details}><summary>Référence du modèle</summary>
      <p>{entry.label}</p><p>{entry.note}</p>
      {entry.sourceUrls.slice(0, 3).map((url, index) => <a key={url} href={url} target="_blank" rel="noreferrer">Référence {index + 1}</a>)}
    </details>}
  </section>;
}
