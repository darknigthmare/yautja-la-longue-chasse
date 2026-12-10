"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, type PointerEvent } from "react";
import type { HunterAppearance, Loadout } from "./types";
import { HunterRigPreview } from "./HunterRigPreview";
import HunterRearInspectionV180 from "./HunterRearInspectionV180";
import { hunterAppearanceHasMask } from "./userHunterVariants";
import { producedBodyStudiesFor } from "./producedBodyStudies";
import { sampleYautjaFaceV267, YAUTJA_FACE_DURATIONS_V267, type YautjaFaceCueV267 } from "./facialPerformanceV267";
import styles from "./HunterLookBasics.module.css";

/** Inspection owns only camera/expression state. It cannot unequip a mask,
 * change an outfit, charge a resource or overwrite campaign appearance. */
export default function HunterWorkshopInspectionV264({ appearance, loadout, gauntletVariantId, inspectFace = false }: {
  appearance: HunterAppearance; loadout?: Loadout; gauntletVariantId?: string; inspectFace?: boolean;
}) {
  const [view, setView] = useState<"right" | "left" | "rear">("right");
  const [bare, setBare] = useState(true);
  const [mask, setMask] = useState(false);
  const [detail, setDetail] = useState(false);
  const [cue, setCue] = useState<{ id: YautjaFaceCueV267; sequence: number }>({ id: "idle", sequence: 0 });
  const [elapsed, setElapsed] = useState(0);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [failedRear, setFailedRear] = useState<string | null>(null);
  const matchingRear = producedBodyStudiesFor(appearance).flatMap(study => study.views).find(asset => asset.view === "rear");
  const rear = matchingRear ?? producedBodyStudiesFor({ ...appearance, bodyBuildIdV180: "balanced" })
    .flatMap(study => study.views).find(asset => asset.view === "rear");
  const hasMask = hunterAppearanceHasMask(appearance);
  const facialControlsAvailable = Boolean(appearance.userVariant) || appearance.headStyleId !== "legacy-clan";
  const maskVisible = mask && hasMask && !inspectFace;
  useEffect(() => {
    if (cue.id === "idle") return;
    let request = 0, previous = 0, seconds = 0;
    const tick = (time: number) => {
      if (previous && !document.hidden) seconds += Math.min((time - previous) / 1000, .05);
      previous = time;
      setElapsed(seconds);
      if (seconds <= YAUTJA_FACE_DURATIONS_V267[cue.id]) request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [cue]);
  const trigger = (id: YautjaFaceCueV267) => {
    if (!facialControlsAvailable) return;
    setElapsed(0); setMask(false); if (view === "rear") setView("right");
    setCue(current => ({ id, sequence: current.sequence + 1 }));
  };
  const face = sampleYautjaFaceV267({ morph: appearance.bodyMorphId, cue: cue.id, cueAt: 0, now: elapsed,
    maskWorn: maskVisible });
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setGaze({ x: Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1)),
      y: Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1)) });
  };
  return <section className={styles.inspection} aria-label="Inspection du chasseur" data-workshop-inspection-v264>
    <div className={styles.inspectionStage} data-workshop-view={view} onPointerMove={follow} onPointerLeave={() => setGaze({ x: 0, y: 0 })}>
      {view === "rear" ? rear && failedRear !== rear.src
        ? <img className={styles.rearStudy} src={rear.src} alt={`${rear.label} · vue de dos`} onError={() => setFailedRear(rear.src)} />
        : <HunterRearInspectionV180 appearance={appearance} weaponIds={loadout?.weaponIds ?? []} size="100%" />
        : <div className={styles.inspectionRig} data-inspection-framing={detail ? "face" : "body"}
          data-inspection-anatomy={appearance.userVariant ? "modular" : "native"}><HunterRigPreview appearance={appearance} armorId={loadout?.armorId ?? "hunter"}
          weaponIds={bare ? [] : loadout?.weaponIds ?? []} gearIds={bare ? [] : loadout?.gearIds ?? []}
          gauntletVariantId={gauntletVariantId} size="100%" framing="contain" facing={view === "left" ? -1 : 1}
          showArmor={!bare} showNativeArmor={!bare} showGauntlet={!bare} maskWorn={maskVisible}
          bladesExtended={false} aiming={false} phase={elapsed * .08} facePerformance={{ ...face, gazeX: gaze.x, gazeY: gaze.y }}
          label={`Inspection ${view === "left" ? "gauche" : "droite"} du chasseur${bare ? ", armure déposée" : ""}`} /></div>}
    </div>
    <div className={styles.inspectionTools}>
      <p className={styles.inspectionEyebrow}>ÉTABLI DU CLAN · INSPECTION</p>
      <h3>Inspecter l’anatomie et ses raccords</h3>
      <div className={styles.segments} role="group" aria-label="Angle d’inspection">
        {([['left', 'Côté gauche'], ['right', 'Côté droit'], ['rear', 'Dos']] as const).map(([id, label]) =>
          <button key={id} type="button" className={styles.segment} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
      </div>
      {view === "rear" ? <p className={styles.inspectionNote}>{rear && failedRear !== rear.src
        ? `${matchingRear ? "Étude arrière de cette anatomie." : "Référence arrière du gabarit équilibré de cette famille ; la corpulence choisie n’a pas de dos distinct."} Reconstruction pour le jeu, non certifiée 1:1. Son dessin fixe conserve ses propres couleurs et sa tenue.`
        : "Cette anatomie n’a pas encore de sprite arrière chargé. Le plan de fixation reste consultable."}</p>
        : <>
          <div className={styles.segments} role="group" aria-label="Cadrage de l’inspection">
            <button type="button" className={styles.segment} aria-pressed={!detail} onClick={() => setDetail(false)}>Corps entier</button>
            <button type="button" className={styles.segment} aria-pressed={detail} onClick={() => setDetail(true)}>Visage et raccord</button>
          </div>
          <label className={styles.toggle}><input type="checkbox" checked={bare} onChange={event => setBare(event.target.checked)} />Armure et armes déposées</label>
          <label className={styles.toggle}><input type="checkbox" checked={maskVisible} disabled={!hasMask || inspectFace}
            onChange={event => setMask(event.target.checked)} />{inspectFace ? "Visage découvert pour les réglages" : "Biomask porté dans l’aperçu"}</label>
          <p className={styles.inspectionNote}>Le masque et l’équipement restent conservés.{facialControlsAvailable && " Déplace le pointeur pour vérifier le regard."}</p>
        </>}
      <div className={styles.segments} role="group" aria-label="Expressions du visage">
        <button type="button" className={styles.segment} disabled={!facialControlsAvailable} onClick={() => trigger("observe")}>Observer</button>
        <button type="button" className={styles.segment} disabled={!facialControlsAvailable} onClick={() => trigger("click")}>Cliqueter</button>
        <button type="button" className={styles.segment} disabled={!facialControlsAvailable} onClick={() => trigger("roar")}>Rugir</button>
      </div>
      <p className={styles.inspectionNote}>{facialControlsAvailable
        ? "Gestes faciaux de prévisualisation ; aucun son ni action de chasse déclenché."
        : "L’ancienne tête du clan est une illustration statique. Choisis « Tête de référence » dans Visage pour régler les mandibules, les crocs, les yeux et les expressions. La tête historique et tes réglages restent conservés."}</p>
    </div>
  </section>;
}
