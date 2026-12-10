"use client";

import { useEffect, useState } from "react";
import { HunterRigPreview } from "./HunterRigPreview";
import { FALMER_MASK_ANIMATION, advanceFalmerPlayback, createFalmerPlayback, falmerMaskFrameOverride,
  requestFalmerMotion, selectedFalmerMask, stepFalmerFrame, type FalmerMaskMotion } from "./userFalmerMaskAnimation";
import { selectUserHunterPart, userHunterVariantById, type UserHunterPart } from "./userHunterVariants";
import type { HunterAppearance, Loadout } from "./types";
import styles from "./UserFalmerAnimationWorkbench.module.css";

interface Props {
  readonly appearance: HunterAppearance;
  readonly onChange: (appearance: HunterAppearance) => void;
  readonly disabled?: boolean;
  readonly loadout?: Loadout;
}

function useFalmerReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** The loop is a local inspection; only the explicit Equip buttons change the saved mask identity. */
export default function UserFalmerAnimationWorkbench(props: Props) {
  const part = selectedFalmerMask(props.appearance);
  const active = userHunterVariantById(props.appearance.userVariant?.variantId);
  return <section className={styles.workbench} aria-label="Ouverture et fermeture du biomask Falmer" data-falmer-workbench>
    <h4>Biomask Falmer articulé</h4>
    <div className={styles.buttons} role="group" aria-label="État du Falmer à conserver">
      {FALMER_MASK_ANIMATION.partIds.map((id, index) => <button key={id} type="button" data-falmer-equip={index === 0 ? "closed" : "open"}
        disabled={props.disabled || !active} aria-pressed={part?.id === id}
        onClick={() => props.onChange(selectUserHunterPart(props.appearance, "mask", id))}>
        {index === 0 ? "Équiper l’état fermé" : "Équiper l’état ouvert"}</button>)}
    </div>
    {part ? <FalmerAnimator key={part.id} {...props} part={part} />
      : <p className={styles.hint} role="status">{active
        ? "Équipe un état du Falmer pour voir son ouverture portée par ton personnage."
        : "Choisis une variante modulaire de la collection, puis équipe le Falmer pour examiner son ouverture."}</p>}
    <details className={styles.details}><summary>Référence et fidélité</summary>
      <p>{FALMER_MASK_ANIMATION.fidelityNote}</p>
      <p>La lecture conserve les pièces et l’état équipé. Les boutons « Équiper » enregistrent l’un des deux états d’origine.</p>
    </details>
  </section>;
}

function FalmerAnimator({ appearance, loadout, part }: Props & { readonly part: UserHunterPart }) {
  const [state, setState] = useState(() => createFalmerPlayback(part.id));
  const [paused, setPaused] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState({ retry: -1, status: "loading" as "loading" | "ready" | "error" });
  const reduced = useFalmerReducedMotion();
  const status = loaded.retry === retry ? loaded.status : "loading";
  const frozen = paused || reduced || status !== "ready";
  useEffect(() => {
    let active = true;
    const images: HTMLImageElement[] = [];
    Promise.all(FALMER_MASK_ANIMATION.frames.map(frame => new Promise<boolean>(resolve => {
      const picture = new Image();
      images.push(picture);
      picture.onload = () => resolve(picture.naturalWidth > 0);
      picture.onerror = () => resolve(false);
      picture.src = frame.src;
    }))).then(results => { if (active) setLoaded({ retry, status: results.every(Boolean) ? "ready" : "error" }); });
    return () => { active = false; for (const picture of images) { picture.onload = null; picture.onerror = null; } };
  }, [retry]);
  useEffect(() => {
    if (frozen || !state.playing) return;
    let handle = 0, previous = 0;
    const advance = (now: number) => {
      handle = requestAnimationFrame(advance);
      if (document.hidden) { previous = 0; return; }
      const elapsed = previous ? Math.min(100, now - previous) : 0;
      previous = now;
      if (elapsed) setState(current => advanceFalmerPlayback(current, elapsed));
    };
    handle = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(handle);
  }, [frozen, state.playing]);
  const frame = FALMER_MASK_ANIMATION.frames[state.frameIndex];
  const override = falmerMaskFrameOverride(part.id, state.frameIndex);
  const choose = (motion: FalmerMaskMotion) => {
    setState(current => requestFalmerMotion(current, motion));
    setPaused(false);
  };
  return <div data-falmer-status={status} data-falmer-frame={frame.id} data-falmer-frame-index={state.frameIndex}
    data-falmer-playing={!frozen && state.playing} data-falmer-equipped={part.id} data-falmer-facing={facing}>
    {status !== "ready" && <p role="status" className={styles.hint}>{status === "loading" ? "Chargement des positions du biomask…"
      : <>Une image du cycle n’a pas pu être chargée. Les pièces équipées sont conservées. <button type="button" data-falmer-retry
        onClick={() => setRetry(value => value + 1)}>Réessayer</button></>}</p>}
    <div className={styles.comparison} data-falmer-comparison>
      <div className={styles.worn} data-falmer-worn>
        <HunterRigPreview key={retry} appearance={appearance} armorId={loadout?.armorId ?? "hunter"}
          weaponIds={loadout?.weaponIds ?? []} gearIds={loadout?.gearIds ?? []} facing={facing} pose="idle" phase={0}
          userMaskFrame={override} maskWorn size="min(100%, 22rem)" framing="contain"
          label="Personnage modulaire portant le Falmer animé" />
      </div>
      <figure className={styles.detail}>
        <svg viewBox="72 0 124 126" role="img" aria-label="Détail du biomask dans la position courante" data-falmer-detail>
          <image href={frame.src} x={frame.placement.x} y={frame.placement.y}
            width={frame.placement.width} height={frame.placement.height} />
        </svg>
        <figcaption>{frame.kind === "original-endpoint" ? "État d’origine" : "Position intermédiaire dessinée"} · {state.frameIndex + 1}/8</figcaption>
      </figure>
    </div>
    <div className={styles.buttons} role="group" aria-label="Animation du biomask">
      <button type="button" data-falmer-action="open" disabled={status !== "ready"} onClick={() => choose("open")}>Ouvrir</button>
      <button type="button" data-falmer-action="close" disabled={status !== "ready"} onClick={() => choose("close")}>Fermer</button>
      <button type="button" data-falmer-action="cycle" disabled={status !== "ready"} onClick={() => choose("cycle")}>Ouvrir puis refermer</button>
      <button type="button" data-falmer-pause aria-pressed={paused} disabled={reduced || status !== "ready" || !state.playing}
        onClick={() => setPaused(value => !value)}>{paused ? "Reprendre" : "Pause"}</button>
      <button type="button" data-falmer-step disabled={status !== "ready"} onClick={() => {
        setState(current => stepFalmerFrame(current)); setPaused(true);
      }}>Image suivante</button>
      <button type="button" data-falmer-direction onClick={() => setFacing(value => value === 1 ? -1 : 1)}>
        {facing === 1 ? "Voir vers la gauche" : "Voir vers la droite"}</button>
    </div>
    <label className={styles.slider}>Position à inspecter
      <input type="range" min={0} max={FALMER_MASK_ANIMATION.frames.length - 1} step={1} value={state.frameIndex}
        data-falmer-slider aria-label="Position du Falmer" onChange={event => {
          setState(current => ({ ...current, frameIndex: Number(event.target.value), elapsedMs: 0, playing: false })); setPaused(true);
        }} />
    </label>
    <p className={styles.hint}>{reduced ? "Mouvement réduit · utilise les positions manuelles pour examiner le mécanisme."
      : frozen || !state.playing ? "Pose fixe · le personnage conserve ses pièces choisies." : "Lecture du mécanisme sur le personnage équipé."}</p>
  </div>;
}
