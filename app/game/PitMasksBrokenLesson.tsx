"use client";
/* eslint-disable @next/next/no-img-element -- exact native candidate poses, without image transformation. */
import { useEffect, useId, useReducer, useState, useSyncExternalStore } from "react";
import poses from "../../content/the-pit/les-masques-brises/poses.v209.json";
import {
  advancePitMasksBrokenLesson, getPitMasksBrokenLessonFrames, INITIAL_PIT_MASKS_LESSON,
  PIT_MASKS_LESSON_FRAME_MS, PIT_MASKS_LESSON_SURFACE,
  type PitMasksLessonEvent, type PitMasksLessonState,
} from "./systems/pitMasksBrokenLesson";
import styles from "./PitMasksBrokenLesson.module.css";

const frames = getPitMasksBrokenLessonFrames(poses);
const actions = frames.filter((frame, index) => index === 0 || frames[index - 1].actionId !== frame.actionId);
const reduceMotionQuery = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(notify: () => void) {
  const media = window.matchMedia(reduceMotionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
const reducedMotionSnapshot = () => window.matchMedia(reduceMotionQuery).matches;
const serverReducedMotionSnapshot = () => true;
const reduceLesson = (state: PitMasksLessonState, event: PitMasksLessonEvent) =>
  advancePitMasksBrokenLesson(state, event, frames.length);

export default function PitMasksBrokenLesson() {
  const headingId = useId();
  const frameId = useId();
  const [state, dispatch] = useReducer(reduceLesson, INITIAL_PIT_MASKS_LESSON);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; status: "ready" | "error" } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, serverReducedMotionSnapshot);
  const frame = frames[state.index];
  const imageKey = `${frame.src}:${attempt}`;
  const loadStatus = loaded?.key === imageKey ? loaded.status : "loading";

  useEffect(() => {
    const pause = () => dispatch({ type: "pause" });
    const visibilityChanged = () => { if (document.hidden) pause(); };
    const media = window.matchMedia(reduceMotionQuery);
    const preferenceChanged = () => { if (media.matches) pause(); };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", visibilityChanged);
    media.addEventListener("change", preferenceChanged);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", visibilityChanged);
      media.removeEventListener("change", preferenceChanged);
    };
  }, []);

  useEffect(() => {
    if (state.status !== "playing" || reducedMotion || loadStatus !== "ready" || document.hidden) return;
    const timer = window.setTimeout(() => dispatch({ type: "tick" }), PIT_MASKS_LESSON_FRAME_MS);
    return () => window.clearTimeout(timer);
  }, [state, reducedMotion, loadStatus]);

  const statusText = loadStatus === "error" ? "Cette pose de Silex est indisponible. Réessaie ou choisis un autre passage."
    : loadStatus === "loading" ? "Chargement de la pose…"
      : state.status === "complete" ? "Démonstration terminée. Tu peux revoir les gestes ou passer à la Fosse."
        : state.status === "playing" ? "Démonstration en cours."
          : state.status === "paused" ? "Démonstration en pause."
            : "Prêt à observer. Lance la démonstration ou avance image par image.";

  return <section className={styles.root} aria-labelledby={headingId} data-pit-masks-lesson
    data-lesson-status={state.status} data-lesson-frame={state.index} data-lesson-reduced-motion={reducedMotion}>
    <header>
      <p className={styles.eyebrow}>La leçon de Silex</p>
      <h3 id={headingId}>Préparer la pointe, reprendre sa garde</h3>
      <p>Observe les appuis au repos, en marche et en garde. Pour la Pointe de garde, Silex arme son geste, lance l’estoc puis ramène son arme.</p>
    </header>
    <div className={styles.layout}>
      <figure className={styles.figure}>
        <div id={frameId} className={styles.surface} data-lesson-surface data-lesson-load={loadStatus} aria-busy={loadStatus === "loading"}>
          <img key={imageKey} className={styles.image} data-lesson-image data-frame-path={frame.src}
            src={frame.src} width={frame.width} height={frame.height}
            alt={`Silex — ${frame.actionLabel} — ${frame.phase}`}
            style={{ width: `${frame.width / PIT_MASKS_LESSON_SURFACE.width * 100}%`, visibility: loadStatus === "ready" ? "visible" : "hidden" }}
            onLoad={event => {
              const image = event.currentTarget;
              if (image.naturalWidth === frame.width && image.naturalHeight === frame.height) {
                setLoaded({ key: imageKey, status: "ready" });
              } else {
                setLoaded({ key: imageKey, status: "error" });
                dispatch({ type: "pause" });
              }
            }}
            onError={() => { setLoaded({ key: imageKey, status: "error" }); dispatch({ type: "pause" }); }} />
          {loadStatus !== "ready" && <p className={styles.placeholder} aria-hidden="true">{loadStatus === "error" ? "Pose indisponible" : "Chargement…"}</p>}
        </div>
        <figcaption data-lesson-caption><strong>{frame.actionLabel}</strong> · {frame.phase} · image {state.index + 1} sur {frames.length}</figcaption>
      </figure>
      <div className={styles.instructions}>
        <div className={styles.actions} role="group" aria-label="Passages de la démonstration">
          {actions.map(action => <button key={action.actionId} type="button" data-lesson-action={action.actionId}
            aria-pressed={frame.actionId === action.actionId} aria-controls={frameId}
            onClick={() => dispatch({ type: "select", index: frames.indexOf(action) })}>{action.actionLabel}</button>)}
        </div>
        <p className={styles.status} role="status">{statusText}</p>
        {reducedMotion && <p data-lesson-reduced-notice>Le mouvement réduit est activé : utilise les commandes image par image.</p>}
        <div className={styles.controls} role="group" aria-label="Lecture de la démonstration">
          <button type="button" data-lesson-play aria-controls={frameId}
            disabled={reducedMotion || loadStatus !== "ready" || state.status === "playing"}
            onClick={() => { if (!document.hidden) dispatch({ type: "play" }); }}>
            {state.status === "complete" ? "Revoir la démonstration" : state.status === "paused" ? "Reprendre la démonstration" : "Voir la démonstration"}
          </button>
          <button type="button" data-lesson-pause aria-controls={frameId} disabled={state.status !== "playing"}
            onClick={() => dispatch({ type: "pause" })}>Mettre en pause</button>
          <button type="button" data-lesson-previous aria-controls={frameId} disabled={state.index === 0}
            onClick={() => dispatch({ type: "previous" })}>Image précédente</button>
          <button type="button" data-lesson-next aria-controls={frameId} disabled={state.index === frames.length - 1}
            onClick={() => dispatch({ type: "next" })}>Image suivante</button>
          {loadStatus === "error" && <button type="button" data-lesson-retry onClick={() => setAttempt(value => value + 1)}>Réessayer cette pose</button>}
        </div>
        <details className={styles.source}>
          <summary>Repérage de la leçon</summary>
          <p>Ces neuf poses de Silex sont des illustrations candidates ; leur validation artistique reste ouverte.</p>
          <a href={frame.src} target="_blank" rel="noreferrer">Ouvrir cette pose originale</a>
        </details>
      </div>
    </div>
  </section>;
}
