"use client";

import { useEffect, useRef, useState } from "react";
import MountedHunterPreview, { useMountedReducedMotion } from "./MountedHunterPreview";
import { HUNTER_BODY_OPTIONS_V178 } from "./hunterAppearanceControlsV178";
import { advanceMountedFrame, advanceMountedPlayback, createMountedPlayback, requestMountedAction, userHunterMountAnimation,
  USER_HUNTER_MOUNT_ANIMATIONS, MOUNTED_RIDER_TRANSITION_MS, mountedActionDuration, mountedActionIsOneShot,
  type MountedPlayback, type MountedRiderAction, type UserMountGaitId } from "./userHunterMountAnimations";
import type { HunterAppearance, HunterBodyMorphId, Loadout } from "./types";
import styles from "./MountedHunterPreview.module.css";

const labels: Record<MountedRiderAction, string> = { idle: "Au repos", walk: "Au pas", run: "Course",
  mount: "Montée en selle", dismount: "Descente", attack: "Attaque de la monture", hurt: "Réaction au choc" };

/** An instant action is finished, so enabling animation later cannot resume a half-mounted pose. */
function finishReducedMotionAction(state: MountedPlayback): MountedPlayback {
  const seatAmount = state.action === "dismount" ? 0 : 1;
  const duration = state.action === "mount" || state.action === "dismount" ? MOUNTED_RIDER_TRANSITION_MS
    : 0;
  if (state.seatAmount === seatAmount && state.elapsedMs >= duration) return state;
  return { ...state, seatAmount, transitionFrom: seatAmount, elapsedMs: Math.max(state.elapsedMs, duration) };
}

/** Inspection uses the exact production composition without writing the hunter or a mount ledger. */
export default function UserMountedAnimationWorkbench({ appearance, initialMountId, loadout, gauntletVariantId }: {
  readonly appearance: HunterAppearance; readonly initialMountId?: string; readonly loadout?: Loadout; readonly gauntletVariantId?: string;
}) {
  const [mountId, setMountId] = useState(initialMountId ?? USER_HUNTER_MOUNT_ANIMATIONS[0]?.id ?? "");
  const mount = userHunterMountAnimation(mountId) ?? USER_HUNTER_MOUNT_ANIMATIONS[0];
  const [body, setBody] = useState<HunterBodyMorphId | "selected">("selected");
  const [facing, setFacing] = useState<-1 | 1>(1);
  const [paused, setPaused] = useState(false);
  const [contacts, setContacts] = useState(false);
  const [state, setState] = useState(() => createMountedPlayback());
  const queued = useRef<UserMountGaitId>("idle");
  const reduced = useMountedReducedMotion();
  const frozen = paused || reduced;
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Settle on the external preference event, including while the playback is paused.
    // The initial state is already seated; requests made in reduced motion settle below.
    const finish = () => { if (query.matches) setState(finishReducedMotionAction); };
    query.addEventListener("change", finish);
    return () => query.removeEventListener("change", finish);
  }, []);
  useEffect(() => {
    if (frozen || !mount) return;
    let frame = 0, last = 0, accumulated = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (document.hidden) { last = 0; accumulated = 0; return; }
      accumulated += last ? Math.min(100, now - last) : 0;
      last = now;
      if (accumulated < 32) return;
      const dt = accumulated;
      accumulated = 0;
      setState(current => {
        const next = advanceMountedPlayback(current, dt);
        if (next.action === "mount" && next.elapsedMs >= MOUNTED_RIDER_TRANSITION_MS) return requestMountedAction(next, queued.current);
        if (mountedActionIsOneShot(next.action) && next.elapsedMs >= mountedActionDuration(mount, next.action)) return requestMountedAction(next, queued.current);
        return next;
      });
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [frozen, mount]);
  if (!mount) return <p role="status">Les animations de monture ne sont pas encore installées.</p>;
  const previewAppearance: HunterAppearance = body === "selected" ? appearance
    : { ...appearance, bodyMorphId: body, headStyleId: "reference", userVariant: undefined };
  const chooseAction = (action: MountedRiderAction) => {
    if (action === "idle" || action === "walk" || action === "run") queued.current = action;
    setState(current => {
      if (reduced) return finishReducedMotionAction(requestMountedAction(current, action));
      return requestMountedAction(current, action !== "mount" && action !== "dismount" && !mountedActionIsOneShot(action) && current.seatAmount < 1 ? "mount" : action);
    });
  };
  const actionTransition = (state.action === "mount" || state.action === "dismount") && state.elapsedMs < MOUNTED_RIDER_TRANSITION_MS;
  const hurt = state.action === "hurt" ? Math.sin(Math.min(1, state.elapsedMs / mountedActionDuration(mount, "hurt")) * Math.PI) : 0;
  const animationTime = mountedActionIsOneShot(state.action) ? state.elapsedMs : state.cycleMs;
  return <section className={styles.workbench} aria-label="Animations de monture et poses du cavalier" data-mounted-workbench>
    <h4>Monture et cavalier modulable</h4>
    <div className={styles.controls}>
      <label>Monture de référence
        <select data-mounted-select value={mount.id} onChange={event => { queued.current = "idle"; setMountId(event.target.value); setState(createMountedPlayback()); }}>
          {USER_HUNTER_MOUNT_ANIMATIONS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>Gabarit du cavalier à inspecter
        <select data-mounted-body value={body} onChange={event => setBody(event.target.value as HunterBodyMorphId | "selected")}>
          <option value="selected">Mon personnage et ses pièces choisies</option>
          {HUNTER_BODY_OPTIONS_V178.map(option => <option key={option.id} value={option.id}>{option.label} · gabarit d’origine</option>)}
        </select>
      </label>
    </div>
    <div className={styles.stage}>
      <MountedHunterPreview mount={mount} appearance={previewAppearance} action={state.action} cycleMs={animationTime}
        armorId={loadout?.armorId} gauntletVariantId={gauntletVariantId} weaponIds={loadout?.weaponIds} gearIds={loadout?.gearIds}
        seatAmount={state.seatAmount} hurtAmount={hurt} facing={facing} debugContacts={contacts} />
    </div>
    <div className={styles.caption}>
      <span data-mounted-action-label>{labels[state.action]}</span>
      <span>{frozen ? reduced ? "Mouvement réduit · pose fixe" : "En pause" : "Lecture des animations"}</span>
    </div>
    <div className={styles.buttons} role="group" aria-label="Allure de la monture">
      {(["idle", "walk", "run"] as const).map(action => <button key={action} type="button" data-mounted-action-control={action}
        aria-pressed={state.action === action} onClick={() => chooseAction(action)}>{labels[action]}</button>)}
      <button type="button" data-mounted-pause disabled={reduced} aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        {paused ? "Reprendre" : "Pause"}</button>
      <button type="button" data-mounted-direction onClick={() => setFacing(value => value === 1 ? -1 : 1)}>
        {facing === 1 ? "Voir vers la gauche" : "Voir vers la droite"}</button>
    </div>
    <div className={styles.buttons} role="group" aria-label="Mouvements montés">
      <button type="button" data-mounted-action-control="mount" disabled={state.seatAmount === 1 || actionTransition}
        onClick={() => chooseAction("mount")}>Monter en selle</button>
      <button type="button" data-mounted-action-control="dismount" disabled={state.seatAmount === 0 || actionTransition}
        onClick={() => chooseAction("dismount")}>Descendre</button>
      {mount.clips.some(clip => clip.id === "attack") && <button type="button" data-mounted-action-control="attack"
        disabled={state.seatAmount !== 1 || actionTransition} onClick={() => chooseAction("attack")}>Attaque de la monture</button>}
      <button type="button" data-mounted-action-control="hurt" disabled={state.seatAmount !== 1 || actionTransition}
        onClick={() => chooseAction("hurt")}>Réaction au choc</button>
      {frozen && <button type="button" data-mounted-next-frame onClick={() => setState(current => advanceMountedFrame(current, mount))}>
        Image suivante</button>}
    </div>
    <p className={styles.hint}>Les pièces de votre personnage suivent les articulations en selle. Le choix d’un gabarit ici sert à vérifier sa pose.</p>
    <details className={styles.review}>
      <summary>Repères et fidélité</summary>
      <label><input type="checkbox" checked={contacts} onChange={event => setContacts(event.target.checked)} />
        Afficher les contacts de selle, mains et pieds</label>
      <p>{mount.fidelityNote}</p>
      <p>Les allures et les actions dessinées utilisent leurs propres images. La montée, la descente et les réactions du cavalier suivent le squelette modulaire.
        Les contacts et les parties masquées restent à valider visuellement pour la fidélité 1:1.</p>
    </details>
  </section>;
}
