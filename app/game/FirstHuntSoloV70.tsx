"use client";

import type { TrainingArchetypeKeyV214 } from "./trainingArchetypesV214";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import type { ControlBindings } from "./systems/controlBindings";
import { sampleYouthControls, YOUTH_CONTROL_ACTIONS, type YouthTouchAction } from "./systems/youthControls";
import { controlActionShortcut } from "./controlBindingLabels";
import { type YouthArtBank } from "./youthTrainingRendering";
import { GameAudio } from "./sound";
import YautjaTranslationV67 from "./YautjaTranslationV67";
import { SOLO_V70_GALLERY_M017, SOLO_V70_ROYAL_M017, SOLO_V70_RESCUE_M017, soloV70RoyalStatusM017, soloV70PurgeRemainingM017 } from "./systems/firstHuntSoloV70DepthsM017";
import { drawFirstHuntSoloV70, loadTempleArtV70 } from "./firstHuntSoloV70Rendering";
import { templeMechanismSoundM017 } from "./systems/templeMechanismsM017";
import { normalizeSoloV70State, stepSoloV70, soloV70NeedsImmediateCheckpoint, soloV70Objective, soloV70Room, SOLO_V70_DEPTHS_M017, soloV70DepthDoorOpeningM017, type SoloV70State, type SoloV70Receipt, soloV70ReconnectionPreview, soloV70NefDeploymentM017, soloV70TrioPresent } from "./systems/firstHuntSoloV70";
import { stepSoloV70WithActorsM017, TEMPLE_ACTOR_LABELS_M017, type TempleActorsM017 } from "./systems/templeActorsM017";
import { drawTempleActorBodiesM017, drawTempleActorsM017 } from "./templeActorsM017Rendering";
import styles from "./FirstHuntSoloV70.module.css";

export interface FirstHuntSoloV70Props {
  trainingKey?: TrainingArchetypeKeyV214;
  checkpoint: unknown; bindings: ControlBindings; externallyPaused?: boolean; reducedMotion?: boolean; persistenceError?: string | null;
  soundEnabled?: boolean; masterVolume?: number; effectsVolume?: number;
  onCheckpoint(state: SoloV70State): boolean;
  onProgress(receipts: readonly SoloV70Receipt[], state: SoloV70State): Promise<boolean>;
  onExit(): void | Promise<void>; onReturnToCity(): Promise<boolean>; onOpenSettings?(): void;
  continueTriad?: boolean;
}
const BUTTONS = [
  ["left", "←", "Marcher à gauche"], ["right", "→", "Marcher à droite"], ["jump", "Saut", "Sauter"],
  ["blade", "Lame / Signal", "Lame ou signal de triade"], ["interact", "Interagir", "Interagir"],
] as const;

function TempleReport({ state, continueTriad }: { state: SoloV70State; continueTriad?: boolean }) {
  const sectors = state.visited.filter(Boolean).length;
  const extension = state.depthsM017?.extension;
  return <>
    <p>{`Le vétéran reçoit le relevé de ${sectors} secteurs et de ${state.configuration} configurations.`}</p>
    <ul aria-label="Preuves rapportées au vétéran" data-temple-report>
      <li>Drone neutralisé et vanne locale isolée.</li>
      {state.riteAdmission?.sealedEnergy && <li>Trois émetteurs scellés.</li>}
      {state.depthsM017?.relay && <li>Volet de la Descente ouvert sur les deux appuis.</li>}
      {extension?.observations["eggs-observed"] && <li>Traces relevées près des œufs.</li>}
      {extension?.gallery?.screened && <li>Éclosion confinée dans la Galerie des Coques.</li>}
      {extension?.observations["resin-anchor"] && <li>Ancre de rappel en place au Puits de Résine.</li>}
      {extension?.observations["containment-screen"] && <li>Grille de secours verrouillée.</li>}
      {extension?.observations["royal-lock"] && <li>Loge de la reine captive isolée.</li>}
      {extension?.rescue?.delivered && <li>Saar porté jusqu’au refuge avec Vek.</li>}
      {extension?.observations["vent-purge"] && <li>Conduite du sas purgée.</li>}
      {state.depthsM017?.huntThreshold && <li>Triade réunie au seuil de chasse.</li>}
    </ul>
    <p>Le rang reste Young Blood. {continueTriad
      ? "Reprends l’exercice de triade au poste d’observation avant la chasse du Quatza-Rij."
      : "Retrouve la suite du rite dans le dossier de campagne de la cité."}</p>
  </>;
}
/** The owner commits every receipt before simulation resumes. A rejected checkpoint stays mounted. */
export default function FirstHuntSoloV70(props: FirstHuntSoloV70Props) {
  const [initial] = useState(() => normalizeSoloV70State(props.checkpoint));
  const stateRef = useRef(initial), latest = useRef(props), canvasRef = useRef<HTMLCanvasElement>(null), panelRef = useRef<HTMLDivElement>(null);
  const codes = useRef(new Set<string>()), release = useRef(new Set<string>()), touch = useRef(new Set<YouthTouchAction>());
  const pausedRef = useRef(false), mounted = useRef(false), busy = useRef(false);
  const audioRef = useRef<GameAudio | null>(null);
  // R2-M017 autonomous actors: transient, rebuilt from their seed after a reload; never saved.
  const actorsRef = useRef<TempleActorsM017 | null>(null);
  const [actorsUi, setActorsUi] = useState<TempleActorsM017 | null>(null);
  const pending = useRef<{ state: SoloV70State; receipts: readonly SoloV70Receipt[] } | null>(null);
  const [state, setState] = useState(initial), [bank, setBank] = useState<YouthArtBank | null>(null);
  const [artError, setArtError] = useState(""), [saveError, setSaveError] = useState(""), [loadAttempt, setLoadAttempt] = useState(0);
  const [paused, setPaused] = useState(false), [pendingUi, setPendingUi] = useState(false), [saving, setSaving] = useState(false), [touchUi, setTouchUi] = useState(false);
  useEffect(() => { latest.current = props; }, [props]);
  const clear = useCallback(() => { for (const code of codes.current) release.current.add(code); codes.current.clear(); touch.current.clear(); }, []);
  const checkpoint = useCallback(() => {
    if (pending.current || !stateRef.current) return false;
    // The final receipt has already committed the immutable snapshot. The
    // parent still verifies the durable save before letting the player leave.
    if (stateRef.current.phase === "complete") return true;
    try { if (latest.current.onCheckpoint(stateRef.current)) { setSaveError(""); return true; } } catch { /* Retain the current physical state for retry. */ }
    clear(); pausedRef.current = true; setPaused(true); setSaveError("Sauvegarde refusée. Cette scène reste ouverte ; réessaie sans perdre tes actions."); return false;
  }, [clear]);
  const pause = useCallback(() => { clear(); pausedRef.current = true; setPaused(true); if (!pending.current) checkpoint(); }, [clear, checkpoint]);
  const resume = useCallback(() => {
    if (pending.current || latest.current.externallyPaused || !checkpoint()) return;
    clear(); pausedRef.current = false; setPaused(false); requestAnimationFrame(() => canvasRef.current?.focus());
  }, [clear, checkpoint]);
  const submit = useCallback(async () => {
    const item = pending.current; if (!item || busy.current) return;
    busy.current = true; setSaving(true); setSaveError("");
    try {
      if (!await latest.current.onProgress(item.receipts, item.state)) { if (mounted.current) setSaveError("Étape non enregistrée. Le résultat reste ici : réessaie l’écriture."); return; }
      if (pending.current === item) pending.current = null;
      if (mounted.current) {
        setPendingUi(false); clear();
        if (!pausedRef.current && !latest.current.externallyPaused) {
          audioRef.current?.setMuted(latest.current.soundEnabled === false);
          if (item.state.phase === "complete") audioRef.current?.victory(); else audioRef.current?.objective();
          canvasRef.current?.focus();
        }
      }
    } catch { if (mounted.current) setSaveError("Écriture interrompue. Le résultat attend toujours sa confirmation."); }
    finally { busy.current = false; if (mounted.current) setSaving(false); }
  }, [clear]);
  useEffect(() => {
    mounted.current = true; const audio = new GameAudio(); audioRef.current = audio;
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    const id = requestAnimationFrame(() => { setTouchUi(window.matchMedia("(pointer: coarse)").matches); canvasRef.current?.focus(); });
    return () => { mounted.current = false; document.body.style.overflow = overflow; cancelAnimationFrame(id); audio.dispose(); audioRef.current = null; };
  }, []);
  useEffect(() => { audioRef.current?.setMix({ master: props.masterVolume ?? 1, effects: props.effectsVolume ?? 1, music: 0, muted: props.soundEnabled === false || !!props.externallyPaused || paused || pendingUi || !!artError || !bank }); }, [props.masterVolume, props.effectsVolume, props.soundEnabled, props.externallyPaused, paused, pendingUi, artError, bank]);
  useEffect(() => {
    let active = true;
    loadTempleArtV70(Boolean(initial?.depthsM017?.extension), Boolean(initial?.depthsM017?.extension?.gallery),
      Boolean(initial?.depthsM017?.extension?.royal), props.trainingKey).then(result => { if (active) { setBank(result); setArtError(""); } }).catch(error => { if (active) { setBank(null); setArtError(error instanceof Error ? error.message : "Images indisponibles."); } });
    return () => { active = false; };
  }, [loadAttempt, initial, props.trainingKey]);
  useEffect(() => {
    if (props.externallyPaused || paused || pendingUi || artError) clear();
    if ((paused || pendingUi || artError || state?.phase === "complete") && !props.externallyPaused) panelRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [props.externallyPaused, paused, pendingUi, saveError, artError, state?.phase, clear]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (latest.current.externallyPaused || (e.target instanceof HTMLElement && e.target.closest("button,input,select,textarea"))) return;
      if (latest.current.bindings[YOUTH_CONTROL_ACTIONS.pause].includes(e.code)) { e.preventDefault(); if (!e.repeat) { if (pausedRef.current) resume(); else pause(); } return; }
      if (Object.values(YOUTH_CONTROL_ACTIONS).some(action => latest.current.bindings[action].includes(e.code))) { e.preventDefault(); if (!release.current.has(e.code)) { codes.current.add(e.code); void audioRef.current?.unlock(); } }
    };
    const up = (e: KeyboardEvent) => { codes.current.delete(e.code); release.current.delete(e.code); };
    const blur = () => pause(), hidden = () => { if (document.hidden) pause(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur); window.addEventListener("pagehide", blur); document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); window.removeEventListener("pagehide", blur); document.removeEventListener("visibilitychange", hidden); };
  }, [pause, resume]);
  useEffect(() => {
    const canvas = canvasRef.current, ctx = canvas?.getContext("2d"); if (!canvas || !ctx || !stateRef.current) return;
    let raf = 0, previous = 0, accumulated = 0, lastUi = 0, lastSaveTick = stateRef.current.tick, padPause = false, hadPad = false, padActive = false;
    const loop = (time: number) => {
      let pad: Gamepad | null = null; try { pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected && p.mapping === "standard") ?? null; } catch { /* Keyboard/touch remain usable. */ }
      if (hadPad && !pad) pause(); hadPad = !!pad;
      const sample = sampleYouthControls(codes.current, touch.current, latest.current.bindings, pad);
      if (pad && !sample.neutral && !padActive) void audioRef.current?.unlock(); padActive = !!pad && !sample.neutral;
      if (sample.pause && !padPause) { if (pausedRef.current) resume(); else pause(); } padPause = sample.pause;
      const blocked = pausedRef.current || latest.current.externallyPaused === true || !!pending.current || busy.current || release.current.size > 0 || document.hidden || !bank;
      audioRef.current?.setMuted(blocked || latest.current.soundEnabled === false);
      const elapsed = previous ? Math.min(100, Math.max(0, time - previous)) : 0; previous = time;
      let changed = false;
      if (blocked) { accumulated = 0; stateRef.current = stepSoloV70(stateRef.current!, {}, { assetsReady: !!bank, pageVisible: !document.hidden, paused: true }).state; }
      else {
        accumulated += elapsed; let steps = 0;
        while (accumulated >= 1000 / 60 && steps++ < 6) {
          accumulated -= 1000 / 60; const prior = stateRef.current!;
          const output = stepSoloV70WithActorsM017(stateRef.current!, actorsRef.current, { move: sample.actions.move, jump: sample.actions.jump, interact: sample.actions.interact, command: sample.actions.blade }, { assetsReady: true, pageVisible: true, paused: false });
          stateRef.current = output.state; actorsRef.current = output.actors;
          if (output.events.includes("alert") || output.events.includes("windup")) audioRef.current?.enemyAlert();
          if (output.events.includes("swing") && output.state.attackTimer !== 18) audioRef.current?.slash(); changed ||= output.state.phase !== prior.phase;
          // Existing sounds follow physical simulation events; a receipt's
          // objective/victory cue belongs to its durable confirmation above.
          const next = output.state, audio = audioRef.current;
          if (prior.player.vy === 0 && next.player.vy < -10) audio?.jump();
          if (next.attackTimer === 18 && prior.attackTimer !== 18) audio?.slash();
          if (next.health < prior.health) audio?.hit();
          if (next.signs > prior.signs) audio?.scan();
          const mechanism = templeMechanismSoundM017(prior, next);
          if (mechanism) audio?.templeMechanismM017(mechanism);
          else if (next.room !== prior.room || next.companionMode !== prior.companionMode ||
              next.valveTimer > prior.valveTimer || next.depthsM017?.huntThreshold !== prior.depthsM017?.huntThreshold) audio?.ui();
          if (next.drone.mode === "telegraph" && prior.drone.mode !== "telegraph") audio?.enemyAlert();
          if (next.room === SOLO_V70_ROYAL_M017.room &&
              soloV70RoyalStatusM017(next.depthsM017?.extension, next.tick)?.stage === "warning" &&
              (prior.room !== next.room || soloV70RoyalStatusM017(prior.depthsM017?.extension, prior.tick)?.stage !== "warning")) audio?.enemyAlert();
          if (prior.depthsM017?.extension?.rescue?.pickedUp !== next.depthsM017?.extension?.rescue?.pickedUp ||
              prior.depthsM017?.extension?.rescue?.delivered !== next.depthsM017?.extension?.rescue?.delivered) audio?.ui();
          if (next.failedAt !== null && prior.failedAt === null) audio?.defeat();
          if (output.receipts.length) { pending.current = output; audio?.setMuted(true); setPendingUi(true); accumulated = 0; clear(); void submit(); break; }
          if (soloV70NeedsImmediateCheckpoint(prior, output.state)) {
            lastSaveTick = output.state.tick;
            if (!checkpoint()) { accumulated = 0; break; }
          }
        }
      }
      const current = stateRef.current!;
      // Keep the vertical gameplay scale on portrait screens; show less world horizontally instead of shrinking actors into a letterboxed strip.
      const logicalWidth = Math.max(320, Math.min(960, Math.round(540 * canvas.clientWidth / Math.max(1, canvas.clientHeight))));
      if (canvas.width !== logicalWidth) canvas.width = logicalWidth;
      // Crawler bodies go under the triad (hook), their telegraph and label over everything.
      drawFirstHuntSoloV70(ctx, current, bank, latest.current.reducedMotion === true,
        (world) => drawTempleActorBodiesM017(world, current, actorsRef.current, latest.current.reducedMotion === true));
      if (bank) drawTempleActorsM017(ctx, current, actorsRef.current, latest.current.reducedMotion === true, { bodies: false });
      Object.assign(canvas.dataset, { soloPhase: current.phase, soloRoom: String(current.room), soloTick: String(current.tick), soloAssets: String(!!bank), soloPaused: String(blocked), soloState: JSON.stringify(current), soloActorsM017: JSON.stringify(actorsRef.current?.actors ?? []) });
      if (!blocked && !pending.current && (changed || current.tick - lastSaveTick >= 120)) { lastSaveTick = current.tick; checkpoint(); }
      if (changed || time - lastUi > 90) { lastUi = time; setState(current); setActorsUi(actorsRef.current); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [bank, checkpoint, clear, pause, resume, submit]);
  const setTouch = (action: YouthTouchAction, on: boolean, event?: PointerEvent<HTMLButtonElement>) => {
    if (on) { if (pausedRef.current || pending.current || props.externallyPaused) return; if (event) { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); } touch.current.add(action); void audioRef.current?.unlock(); }
    else touch.current.delete(action);
  };
  const leave = async (city: boolean) => {
    clear(); if (!checkpoint() || busy.current) return; busy.current = true; setSaving(true);
    try { if (city) { if (!await latest.current.onReturnToCity()) setSaveError("Le retour attend une sauvegarde valide."); } else await latest.current.onExit(); }
    catch { setSaveError("Le départ a échoué. La scène reste disponible."); }
    finally { busy.current = false; if (mounted.current) setSaving(false); }
  };
  const objective = state ? soloV70Objective(state) : null;
  const spoken = state?.phase === "briefing" ? "Vek entre avec toi ; Saar, l’aîné qui a instruit la cohorte, vous accompagne en observateur. Les outils ouvrent la route ; seules des chasses réelles et le retour de tous achèveront le rite." : state?.phase === "debrief" ? state.depthsM017?.extension?.royal && state.depthsM017.extension.observations["royal-lock"]
    ? (state.depthsM017.extension.rescue?.delivered
      ? "Saar a rejoint le refuge. Vous avez purgé le sas et franchi le seuil ensemble. Nomme les chasses qui restent."
      : "La loge de la reine captive est isolée, la conduite est purgée et le seuil a été franchi ensemble. Nomme les chasses qui restent.")
    : "Le drone de la vanne est tombé. Les profondeurs sont fermées, elles ne sont pas purgées. Nomme précisément ce qui reste." : state?.phase === "recognition" ? state.depthsM017?.extension?.royal && state.depthsM017.extension.observations["royal-lock"]
    ? "Le clan reçoit votre ouverture. La reine reste captive et chaque chasse individuelle reste à accomplir. Votre rang demeure Young Blood."
    : "Le clan reçoit votre ouverture. La reine et chaque chasse individuelle restent devant vous. Votre rang demeure Young Blood." : "";
  const preview = state ? soloV70ReconnectionPreview(state) : null;
  const nefDeploying = state ? soloV70NefDeploymentM017(state) !== null : false;
  const modal = !state || !!artError || paused || pendingUi && !!saveError || state?.phase === "complete" && !pendingUi;
  const notice = state?.failedAt !== null && state?.failedAt !== undefined ? "La triade attend au point sûr. Relâche puis presse Interaction pour réessayer sans perdre les preuves." : state?.phase === "drone" && state.drone.mode === "telegraph" ? "CHARGE ANNONCÉE — saute ou écarte-toi avant de frapper pendant le retrait." : state?.phase === "quarantine" && state.valveTimer ? `VANNE OUVERTE · ${(state.valveTimer / 60).toFixed(1)} s pour atteindre la seconde.` : "";
  const depthOpening = state && state.room === SOLO_V70_DEPTHS_M017.descent.room ? soloV70DepthDoorOpeningM017(state) : null;
  const purgeRemaining = state && state.room === 14 ? soloV70PurgeRemainingM017(state) : 0;
  const extension = state?.depthsM017?.extension;
  const royal = state?.room === SOLO_V70_ROYAL_M017.room ? soloV70RoyalStatusM017(extension, state.tick) : undefined;
  const rescue = state?.room === SOLO_V70_RESCUE_M017.room ? extension?.rescue : undefined;
  const rescueStage = rescue && (rescue.delivered ? "safe" : rescue.pickedUp ? "carrying" : "wounded");
  const regrouping = state && !modal && state.companionMode === "follow" && !soloV70TrioPresent(state);
  return <section className={styles.screen} data-solo-v70 data-solo-step={state?.phase ?? "invalid"}
    data-temple-actors-m017={actorsUi?.actors.map(actor => `${actor.id}:${actor.mode}:${actor.hp}`).join(" ")}
    data-temple-rescue={rescueStage}
    data-temple-royal={royal?.stage}
    data-temple-royal-remaining={royal && "remaining" in royal ? royal.remaining : undefined}
    data-temple-gallery={state?.room === SOLO_V70_GALLERY_M017.room && extension?.gallery
      ? extension.gallery.screened ? "screened" : extension.gallery.openedAt !== null ? "open"
        : extension.observations["eggs-observed"] ? "warning" : "dormant"
      : undefined}
    data-temple-purge={extension && (extension.observations['vent-purge'] ? "purged" : purgeRemaining ? "open" : "closed")}
    data-temple-hunt-threshold={state?.depthsM017 && (state.depthsM017.huntThreshold ? "triad-confirmed" : "pending")}
    data-temple-depth-gate={state?.depthsM017 && (depthOpening ? "moving" : state.depthsM017.relay ? "open" : "sealed")}
    data-temple-energy={state?.riteAdmission && (state.riteAdmission.sealedEnergy ? "sealed" : "carried")}
    data-temple-nef={preview ? "warning" : nefDeploying ? "moving" : state?.reconnectionVariant && state.configuration >= 2 ? "deployed" : "off"} data-temple-threshold={state?.riteAdmission && (state.riteAdmission.threshold ? "triad-confirmed" : "pending")}>
    <header className={styles.header} inert={modal && !props.externallyPaused ? true : undefined}><strong>CAMPAGNE · TEMPLE DES TROIS OMBRES · ACTE I</strong><div><button type="button" onClick={pause} disabled={!state || pendingUi}>Pause</button><button type="button" onClick={() => setTouchUi(v => !v)} aria-pressed={touchUi}>Tactile</button></div></header>
    <div className={styles.objective}><h1>{objective?.title ?? "Checkpoint non pris en charge"}</h1><p>{objective?.instruction ?? "La partie est conservée. Aucun état neuf ne remplace ce checkpoint."}</p>{state && <div className={styles.measure}><span>{soloV70Room(state.room).name}</span><span>{soloV70Room(state.room).level} · Configuration {state.configuration}</span><span>Secteurs {state.visited.filter(Boolean).length}/{state.visited.length}</span><span>Vitalité {state.health}/6</span>{state.riteAdmission?.sealedEnergy && <span>3 émetteurs scellés</span>}{state.milestones['belvedere-serviced'] && <span>Belvédère · {state.belvedereLever ? 'mécanismes' : 'hauteurs'}</span>}{state.riteAdmission?.threshold && <span>{state.depthsM017 ? 'Vanne · 3/3' : 'Triade au seuil · 3/3'}</span>}{state.depthsM017?.huntThreshold && <span>Seuil de chasse · 3/3</span>}{saving && <span role="status">Enregistrement…</span>}</div>}</div>
    {regrouping && !rescueStage && <p role="status">Attends Saar et Vek avant de franchir une porte.</p>}
    {rescueStage === "carrying" && <p role="status">Saar est porté. Vek escorte la triade.</p>}
    {rescueStage === "safe" && <p role="status">Saar a rejoint le refuge.</p>}
    {royal?.stage === "warning" && <p role="status">Le glyphe annonce un balayage au sol.</p>}
    {royal?.stage === "strike" && <p role="status">Balayage. Gagne le couvert haut.</p>}
    {preview && <p data-temple-nef-countdown>Passerelles dans {Math.ceil(preview.remainingTicks / 60)} s.</p>}
    {!!purgeRemaining && <p role="status" data-temple-purge-countdown>Conduite ouverte · {Math.ceil(purgeRemaining / 60)} s.</p>}
    {!!depthOpening && <p role="status" data-temple-depth-countdown>Rotation du volet · {(depthOpening / 60).toFixed(1)} s.</p>}
    {nefDeploying && <p role="status">Passerelles en mouvement. Commande haute verrouillée.</p>}
    <div className={styles.view} inert={modal && !props.externallyPaused ? true : undefined}><canvas ref={canvasRef} width={960} height={540} tabIndex={0} aria-label="Terrain jouable du Temple des Trois Ombres. Déplacement, saut, plaques de triade, mécanismes, portes et combat physique." />{spoken && !modal && <p className={styles.spoken}><YautjaTranslationV67 text={spoken} paused={paused || !!props.externallyPaused || pendingUi} reducedMotion={props.reducedMotion} /></p>}{notice && !modal && <p className={styles.notice} role="status">{notice}</p>}{!modal && actorsUi?.actors.some(actor => actor.mode === "windup") && <p className={styles.notice} role="status" data-temple-actor-warning>Un rampant se ramasse : BOND ANNONCÉ — saute ou frappe avec la Lame.</p>}{!modal && actorsUi && <p className={styles.spoken} data-temple-actors-status>Rampants des conduits · {actorsUi.actors.map(actor => TEMPLE_ACTOR_LABELS_M017[actor.mode]).join(" · ")}</p>}</div>
    {touchUi && <div className={styles.controls} aria-label="Commandes tactiles du Temple des Trois Ombres">{BUTTONS.map(([action, label, accessibleLabel]) => <button type="button" key={action} aria-label={accessibleLabel} data-solo-action={action} disabled={!!modal || !!props.externallyPaused || pendingUi} onPointerDown={e => setTouch(action, true, e)} onPointerUp={() => setTouch(action, false)} onPointerCancel={() => setTouch(action, false)} onLostPointerCapture={() => setTouch(action, false)} onBlur={() => setTouch(action, false)} onKeyDown={e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); setTouch(action, true); } }} onKeyUp={e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); setTouch(action, false); } }}>{label}</button>)}</div>}
    <p className={styles.keys}>Marcher {controlActionShortcut(YOUTH_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(YOUTH_CONTROL_ACTIONS.right, props.bindings)} · Saut {controlActionShortcut(YOUTH_CONTROL_ACTIONS.jump, props.bindings)} · Lame / Signal {controlActionShortcut(YOUTH_CONTROL_ACTIONS.blade, props.bindings)} · Interagir {controlActionShortcut(YOUTH_CONTROL_ACTIONS.interact, props.bindings)} · Manette : croix/stick, A, Y, LB</p>
    {modal && !props.externallyPaused && <div className={styles.overlay}><div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-label={state?.phase === "complete" ? "Évaluation terminée" : "Pause et sauvegarde"} onKeyDown={e => {
      if (e.key === "Escape" && paused && !pendingUi) { e.preventDefault(); resume(); }
      if (e.key === "Tab") { const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")); if (!nodes.length) return; const first = nodes[0], last = nodes[nodes.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    }}><h2>{state?.phase === "complete" ? "Évaluation conservée" : "Le Temple des Trois Ombres · Acte I"}</h2>
      {!state ? <p>Le checkpoint est invalide ou appartient à une version non prise en charge. Reviens au menu pour consulter les sauvegardes ; il n’a pas été écrasé.</p> : state.phase === "complete" ? <TempleReport state={state} continueTriad={props.continueTriad} /> : <p>Les mécanismes, les compagnons et le combat sont arrêtés. Relâche les commandes avant la reprise.</p>}
      {(saveError || props.persistenceError) && <p className={styles.error} role="alert">{saveError || props.persistenceError}</p>}{artError && <p className={styles.error} role="alert">{artError}</p>}
      <nav>{!state ? <button type="button" onClick={() => void props.onExit()}>Retour au menu</button> : <>
        {artError && <button type="button" onClick={() => { setArtError(""); setLoadAttempt(a => a + 1); }}>Recharger les images</button>}
        {pendingUi ? <button type="button" disabled={saving} onClick={() => void submit()}>Réessayer l’enregistrement</button> : state.phase === "complete" ? <button type="button" disabled={saving} data-solo-return onClick={() => void leave(true)}>{props.continueTriad ? "Reprendre l’exercice de triade" : "Revenir dans la cité"}</button> : <button type="button" disabled={!!artError || saving} onClick={resume}>Reprendre</button>}
        {!pendingUi && <button type="button" disabled={saving} onClick={() => void leave(false)}>Sauvegarder et quitter</button>}
        {props.onOpenSettings && !pendingUi && <button type="button" onClick={() => { if (checkpoint()) props.onOpenSettings?.(); }}>Réglages</button>}
      </>}</nav>
    </div></div>}
  </section>;
}
