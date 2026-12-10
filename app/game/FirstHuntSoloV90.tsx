"use client";

import type { TrainingArchetypeKeyV214 } from "./trainingArchetypesV214";
import { TRIAD_SIGNALS } from "./triadRoleSignals";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import type { ControlBindings } from "./systems/controlBindings";
import { sampleYouthControls, YOUTH_CONTROL_ACTIONS, type YouthTouchAction } from "./systems/youthControls";
import { controlActionShortcut } from "./controlBindingLabels";
import { type YouthArtBank } from "./youthTrainingRendering";
import { GameAudio } from "./sound";
import YautjaTranslationV67 from "./YautjaTranslationV67";
import { drawFirstHuntSoloV90, loadTrainingArtV90 } from "./firstHuntSoloV90Rendering";
import { normalizeSoloV90State, stepSoloV90, soloV90NeedsImmediateCheckpoint, soloV90Objective, soloV90ObservationPostReady, soloV90RoleBoardReady, soloV90PartnerActivity, soloV90PartnerActivities, soloV90RehearsalPending, soloV90AcceptedPlan, soloV90SupportIndex, SOLO_V90_REHEARSAL, soloV92Evaluation, SOLO_V92_EVASION, type SoloV90State, type SoloV90Receipt, type SoloV90RolePlan } from "./systems/firstHuntSoloV90";
import styles from "./FirstHuntSoloV90.module.css";

export interface FirstHuntSoloV90Props {
  trainingKey?: TrainingArchetypeKeyV214;
  checkpoint: unknown; bindings: ControlBindings; externallyPaused?: boolean; reducedMotion?: boolean; persistenceError?: string | null;
  soundEnabled?: boolean; masterVolume?: number; effectsVolume?: number;
  onCheckpoint(state: SoloV90State): boolean;
  onProgress(receipts: readonly SoloV90Receipt[], state: SoloV90State): Promise<boolean>;
  onExit(): void | Promise<void>; onReturnToCity(): Promise<boolean>; onOpenSettings?(): void;
  templeBeforeCombat?: boolean;
  onEnterTemple?(): boolean;
}
const BUTTONS = [["left", "←"], ["right", "→"], ["jump", "Saut"], ["dodge", "Esquive"], ["blade", "Lame / Signal"], ["interact", "Interagir"]] as const;
/** The owner commits every receipt before simulation resumes. A rejected checkpoint stays mounted. */
export default function FirstHuntSoloV90(props: FirstHuntSoloV90Props) {
  const [initial] = useState(() => normalizeSoloV90State(props.checkpoint));
  const stateRef = useRef(initial), latest = useRef(props), canvasRef = useRef<HTMLCanvasElement>(null), panelRef = useRef<HTMLDivElement>(null);
  const codes = useRef(new Set<string>()), release = useRef(new Set<string>()), touch = useRef(new Set<YouthTouchAction>());
  const pausedRef = useRef(false), mounted = useRef(false), busy = useRef(false);
  const neutralRequired = useRef(true), roleSelection = useRef<SoloV90RolePlan | null>(null);
  const audioRef = useRef<GameAudio | null>(null);
  const pending = useRef<{ state: SoloV90State; receipts: readonly SoloV90Receipt[] } | null>(null);
  const [state, setState] = useState(initial), [bank, setBank] = useState<YouthArtBank | null>(null);
  const [artError, setArtError] = useState(""), [saveError, setSaveError] = useState(""), [loadAttempt, setLoadAttempt] = useState(0);
  const [paused, setPaused] = useState(false), [pendingUi, setPendingUi] = useState(false), [saving, setSaving] = useState(false), [touchUi, setTouchUi] = useState(false);
  const templeHandoff = props.templeBeforeCombat === true && state?.phase === "observe" && !pendingUi;
  useEffect(() => { latest.current = props; }, [props]);
  const clear = useCallback(() => { neutralRequired.current = true; for (const code of codes.current) release.current.add(code); codes.current.clear(); touch.current.clear(); roleSelection.current = null; }, []);
  const checkpoint = useCallback(() => {
    if (pending.current || !stateRef.current) return false;
    try { if (latest.current.onCheckpoint(stateRef.current)) { stateRef.current = { ...stateRef.current, replay: [] }; setSaveError(""); return true; } } catch { /* Retain the current physical state and command trace for retry. */ }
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
        stateRef.current = { ...item.state, replay: [] };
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
    loadTrainingArtV90(props.trainingKey).then(result => { if (active) { setBank(result); setArtError(""); } }).catch(error => { if (active) { setBank(null); setArtError(error instanceof Error ? error.message : "Images indisponibles."); } });
    return () => { active = false; };
  }, [loadAttempt, props.trainingKey]);
  useEffect(() => {
    if (props.externallyPaused || paused || pendingUi || artError) clear();
    if ((paused || pendingUi || artError || templeHandoff || state?.phase === "complete") && !props.externallyPaused) {
      panelRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }
  }, [props.externallyPaused, paused, pendingUi, saveError, artError, templeHandoff, state?.phase, clear]);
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
      if (sample.neutral && !latest.current.externallyPaused && !pausedRef.current && !pending.current) neutralRequired.current = false;
      if (pad && !sample.neutral && !padActive) void audioRef.current?.unlock(); padActive = !!pad && !sample.neutral;
      if (sample.pause && !padPause) { if (pausedRef.current) resume(); else pause(); } padPause = sample.pause;
      const awaitingTemple = latest.current.templeBeforeCombat && stateRef.current?.phase === "observe";
      const blocked = pausedRef.current || latest.current.externallyPaused === true || awaitingTemple === true ||
        !!pending.current || busy.current || neutralRequired.current || release.current.size > 0 || document.hidden || !bank;
      audioRef.current?.setMuted(blocked || latest.current.soundEnabled === false);
      const elapsed = previous ? Math.min(100, Math.max(0, time - previous)) : 0; previous = time;
      let changed = false;
      if (blocked) { accumulated = 0; stateRef.current = stepSoloV90(stateRef.current!, {}, { assetsReady: !!bank, pageVisible: !document.hidden, paused: true }).state; }
      else {
        accumulated += elapsed; let steps = 0;
        while (accumulated >= 1000 / 60 && steps++ < 6) {
          accumulated -= 1000 / 60; const prior = stateRef.current!;
          const rolePlan = roleSelection.current ?? undefined;
          roleSelection.current = null;
          const output = stepSoloV90(prior, { move: sample.actions.move, jump: sample.actions.jump, dodge: sample.actions.dodge,
            interact: sample.actions.interact, command: sample.actions.blade, rolePlan }, { assetsReady: true, pageVisible: true, paused: false });
          stateRef.current = output.state; changed ||= output.state.phase !== prior.phase;
          // Existing sounds follow physical simulation events; a receipt's
          // objective/victory cue belongs to its durable confirmation above.
          const next = output.state, audio = audioRef.current;
          if (prior.player.vy === 0 && next.player.vy < -10) audio?.jump();
          if (next.attackTimer === 18 && prior.attackTimer !== 18) audio?.slash();
          if (next.health < prior.health) audio?.hit();
          if (next.observedCycles > prior.observedCycles) audio?.scan();
          if (next.roleMode !== prior.roleMode || next.formationPlan !== prior.formationPlan ||
              next.formationRefusedAt !== prior.formationRefusedAt ||
              next.formationRehearsedAt !== prior.formationRehearsedAt) audio?.ui();
          if (next.drone.mode === "telegraph" && prior.drone.mode !== "telegraph") audio?.enemyAlert();
          if (next.health === 0 && prior.health > 0) audio?.defeat();
          if (next.evasion?.ticks === SOLO_V92_EVASION.duration && !prior.evasion?.ticks) audio?.ui();
          if (output.receipts.length) { pending.current = output; audio?.setMuted(true); setPendingUi(true); accumulated = 0; clear(); void submit(); break; }
          if (soloV90NeedsImmediateCheckpoint(prior, output.state)) {
            lastSaveTick = output.state.tick;
            if (!checkpoint()) { accumulated = 0; break; }
          }
        }
      }
      const current = stateRef.current!;
      // Keep the vertical gameplay scale on portrait screens; show less world horizontally instead of shrinking actors into a letterboxed strip.
      const logicalWidth = Math.max(320, Math.min(960, Math.round(540 * canvas.clientWidth / Math.max(1, canvas.clientHeight))));
      if (canvas.width !== logicalWidth) canvas.width = logicalWidth;
      drawFirstHuntSoloV90(ctx, current, bank, latest.current.reducedMotion === true);
      Object.assign(canvas.dataset, { soloPhase: current.phase, soloResult: String(current.result), soloTick: String(current.tick), soloAssets: String(!!bank), soloPaused: String(blocked), soloState: JSON.stringify(current) });
      if (!blocked && !pending.current && (changed || current.tick - lastSaveTick >= 120)) { lastSaveTick = current.tick; checkpoint(); }
      if (changed || time - lastUi > 90) { lastUi = time; setState(current); }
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
  const enterTemple = () => {
    if (busy.current || pending.current || latest.current.externallyPaused) return;
    clear();
    if (!latest.current.onEnterTemple?.()) setSaveError("Le départ attend une sauvegarde confirmée. Réessaie au seuil.");
  };
  const chooseRoles = (plan: SoloV90RolePlan) => {
    if (!stateRef.current || !soloV90RoleBoardReady(stateRef.current) ||
        pausedRef.current || pending.current || busy.current || props.externallyPaused) return;
    roleSelection.current = plan;
    canvasRef.current?.focus();
  };
  const objective = state ? soloV90Objective(state) : null;
  const evaluation = state ? soloV92Evaluation(state) : null;
  const partnerActivity = state ? soloV90PartnerActivity(state) : undefined;
  const rehearsalPending = state ? soloV90RehearsalPending(state) : false;
  const partners = soloV90PartnerActivities(state ?? {});
  const [first, second] = partners;
  const support = partners[soloV90SupportIndex(state ?? {})];
  const acceptedPlan = soloV90AcceptedPlan(state ?? {});
  const alternateSpeech = state?.roster ? (
    state.phase === "briefing" ? "Yena lit les appuis, Tov éprouve le verrou. Retrouve-les dans la galerie." :
    state.phase === "assemble" ? partnerActivity?.id === "yena" ? "Yena : regarde l’appui avant de demander l’ouverture."
      : partnerActivity?.id === "tov" ? "Tov : j’attends que Yena soit à couvert avant de relâcher la charge."
      : rehearsalPending ? "Yena : je préfère mener l’approche. Répétons si tu veux me faire tenir le verrou."
      : "Tov : donne le signal et attends que nous soyons chacun à notre poste." :
    state.phase === "observe" ? "Yena : observe les trois retraits au repère avant d’avancer." :
    state.phase === "return" && state.result === "assisted" ? "Tov : je viens te chercher. Nous revenons ensemble." : ""
  ) : "";
  const spoken = alternateSpeech || (state?.phase === "briefing" ? state.partnerObservations
    ? "Saar est au mécanisme et Vek lit la piste. Retrouve-les dans la galerie avant de rejoindre le repère central."
    : "Saar et Vek se préparent à leurs deux postes. Choisis leur répartition au repère central. Tu tiens la frappe et peux décider le repli."
    : state?.phase === "arsenal" ? "Le vétéran : vérifie chaque outil du prêt. Ces outils restent ceux de cette galerie ; leur contrôle ne devient pas une dotation personnelle."
    : state?.phase === "assemble" ? partnerActivity?.id === "saar"
      ? "Saar : je montre quand retenir le verrou et quand l’ouvrir."
      : partnerActivity?.id === "vek"
        ? "Vek : compare la trace profonde, la déviation et le dernier appui."
        : rehearsalPending
          ? "Vek : je refuse de prendre le verrou sans avoir répété l’appel avec vous. Je peux prendre l’approche dès maintenant."
          : "Saar : donne le signal lorsque tu es prêt. Nous allons à nos postes à pied. Attends Vek avant de confirmer la formation."
    : state?.phase === "observe" ? "Vek : lis l’annonce, la charge puis le retrait. Regarde trois cycles depuis ce repère avant d’engager le combat."
    : state?.phase === "return" ? state.result === "assisted" ? "Saar : reste là. Je viens à ton côté. Nous rentrons ensemble ; une blessure ne disparaît pas parce que l’exercice est fini." : "Le vétéran attend notre retour. Gardons le même résultat dans le rapport, qu’il s’agisse d’une réussite ou d’un repli."
    : state?.phase === "debrief" ? state.result === "success" ? "Les trois contributions sont reçues. Décris aussi tes blessures. Cette réussite prépare la chasse ; elle ne t’attribue aucune marque." : "Vous êtes revenus ensemble. Le repli est consigné, les blessures aussi. Personne ne transforme cette tentative en victoire." : "");
  const modal = !state || !!artError || paused || templeHandoff || pendingUi && !!saveError || state?.phase === "complete" && !pendingUi;
  const dialogTitle = templeHandoff ? "La triade est prête" : state?.phase === "complete" ? "Évaluation terminée" : "Pause et sauvegarde";
  const notice = state && soloV90ObservationPostReady(state) ? "VUE DE DÉMONSTRATION · Ta position reste au repère. Maintiens Interaction pour lire le cycle ; marcher reprend ta caméra." : state?.phase === "return" && state.result === "assisted" ? `EXTRACTION AIDÉE · ${support.name} doit t’atteindre avant de marcher. Vitalité conservée à zéro.` : state?.phase === "combat" && state.drone.mode === "telegraph" ? "CHARGE ANNONCÉE · saute, recule ou esquive au bon moment ; frappe pendant le retrait." : "";
  return <section className={styles.screen} data-solo-v90 data-solo-step={state?.phase ?? "invalid"}>
    <header className={styles.header} inert={modal && !props.externallyPaused ? true : undefined}><strong>CAMPAGNE · PRÉPARATION DE TRIADE · COMBAT DE SEUIL</strong><div><button type="button" onClick={pause} disabled={!state || pendingUi}>Pause</button><button type="button" onClick={() => setTouchUi(v => !v)} aria-pressed={touchUi}>Tactile</button></div></header>
    <div className={styles.objective}><h1>{objective?.title ?? "Checkpoint non pris en charge"}</h1><p>{objective?.instruction ?? "La partie est conservée. Aucun état neuf ne remplace ce checkpoint."}</p>{state && <div className={styles.measure}><span>{state.player.x < 1200 ? "Vestibule du témoin" : state.player.x < 2200 ? "Galerie de préparation" : "Combat de seuil"}</span><span>{evaluation?.result ?? "Tentative en cours"}</span><span>Contributions {state.contributions.player} / {first.name} {state.contributions[first.id]} / {second.name} {state.contributions[second.id]}</span><span>Vitalité {state.health}/6</span>{saving && <span role="status">Enregistrement…</span>}</div>}</div>
    {state?.phase === "assemble" && state.partnerObservations && <div className={styles.measure}
      role="group" aria-label="Activités des partenaires">
      {partners.map(activity => <span key={activity.id} data-solo-v90-activity={activity.id}
        data-observed={state.partnerObservations?.[activity.id] !== undefined}>
        {activity.name} · {state.partnerObservations?.[activity.id] !== undefined ? "activité observée" : "rendez-vous à faire"}
      </span>)}
    </div>}
    {state?.phase === "assemble" && state.formationRefusedAt !== undefined &&
      <div className={styles.measure} data-solo-v90-rehearsal={state.formationRehearsedAt !== undefined ? "complete" : rehearsalPending ? "pending" : "alternate"}>
        <span>{state.formationRehearsedAt !== undefined ? "Répétition commune terminée" : rehearsalPending
          ? state.roster ? "Répartition refusée par Yena" : "Préférence refusée par Vek"
          : state.roster ? "Poste d’approche accepté par Yena" : "Poste d’approche accepté par Vek"}</span>
        {rehearsalPending && state.scan > 0 && <span>Signaux joués {Math.floor(state.scan / (SOLO_V90_REHEARSAL.ticks / 3))}/3</span>}
      </div>}
    {state?.formationPlan && ["assemble", "observe", "combat"].includes(state.phase) &&
      <ul className={styles.triadRoles} aria-label="Composition de la triade">
        {TRIAD_SIGNALS.map((signal, index) => <li key={signal.id}>
          <img src={signal.src} width={25} height={25} alt="" />
          <span>{signal.label} · {index === 2 ? "Toi" : partners[state.formationPlan === "complementary" ? 1 - index : index].name}</span>
        </li>)}
      </ul>}
    {state && soloV90RoleBoardReady(state) && !modal && <div className={styles.rolePlan} role="group" aria-label="Répartition des trois postes">
      <button type="button" data-solo-v90-plan="preference" aria-pressed={state.formationPlan === "preference"}
        disabled={!!props.externallyPaused || pendingUi || !bank || rehearsalPending && acceptedPlan !== "preference"} onClick={() => chooseRoles("preference")}>
        Par préférence · {first.name} approche, {second.name} ouvre
      </button>
      <button type="button" data-solo-v90-plan="complementary" aria-pressed={state.formationPlan === "complementary"}
        disabled={!!props.externallyPaused || pendingUi || !bank || rehearsalPending && acceptedPlan !== "complementary"} onClick={() => chooseRoles("complementary")}>
        Par complémentarité · {second.name} approche, {first.name} ouvre
      </button>
    </div>}
    <div className={styles.view} inert={modal && !props.externallyPaused ? true : undefined}><canvas ref={canvasRef} width={960} height={540} tabIndex={0} aria-label="Galerie jouable de préparation : marche, saut, postes de triade, lecture du drone, combat, repli et retour réel." />{spoken && !modal && <p className={styles.spoken}><YautjaTranslationV67 text={spoken} paused={paused || !!props.externallyPaused || pendingUi} reducedMotion={props.reducedMotion} /></p>}{notice && !modal && <p className={styles.notice} role="status">{notice}</p>}</div>
    {touchUi && <div className={styles.controls} aria-label="Commandes tactiles de la préparation de triade">{BUTTONS.map(([action, label]) => <button type="button" key={action} data-solo-action={action} disabled={!!modal || !!props.externallyPaused || pendingUi} onPointerDown={e => setTouch(action, true, e)} onPointerUp={() => setTouch(action, false)} onPointerCancel={() => setTouch(action, false)} onLostPointerCapture={() => setTouch(action, false)} onBlur={() => setTouch(action, false)} onKeyDown={e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); setTouch(action, true); } }} onKeyUp={e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); setTouch(action, false); } }}>{label}</button>)}</div>}
    <p className={styles.keys}>Marcher {controlActionShortcut(YOUTH_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(YOUTH_CONTROL_ACTIONS.right, props.bindings)} · Saut {controlActionShortcut(YOUTH_CONTROL_ACTIONS.jump, props.bindings)} · Esquive {controlActionShortcut(YOUTH_CONTROL_ACTIONS.dodge, props.bindings)} · Lame / Signal {controlActionShortcut(YOUTH_CONTROL_ACTIONS.blade, props.bindings)} · Interagir {controlActionShortcut(YOUTH_CONTROL_ACTIONS.interact, props.bindings)} · Manette : croix/stick, A, B, Y, LB</p>
    {modal && !props.externallyPaused && <div className={styles.overlay}><div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-label={dialogTitle} onKeyDown={e => {
      if (e.key === "Escape" && paused && !pendingUi) { e.preventDefault(); resume(); }
      if (e.key === "Tab") { const nodes = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")); if (!nodes.length) return; const first = nodes[0], last = nodes[nodes.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    }}><h2>{templeHandoff ? dialogTitle : state?.phase === "complete" ? "Évaluation conservée" : "Préparation de triade · Combat de seuil"}</h2>
      {!state ? <p>Le checkpoint est invalide ou appartient à une version non prise en charge. Reviens au menu pour consulter les sauvegardes ; il n’a pas été écrasé.</p> : state.phase === "complete" ? <p>Le vétéran reçoit uniquement le résultat observé de cet entraînement, les contributions et les blessures. Tu restes Young Blood : la vraie épreuve Quatza-Rij, le retour de reconnaissance et le marquage Blooded ne sont pas validés ici.</p> : templeHandoff ? <p>Les trois postes sont consignés. Rejoins le Temple avec Saar et Vek, puis reprends l’exercice du seuil au retour.</p>
        : <p>Les mécanismes, les compagnons et le combat sont arrêtés. Relâche les commandes avant la reprise.</p>}
      {evaluation && !templeHandoff && <dl aria-label="Évaluation factuelle de la triade" data-solo-v92-evaluation><dt>Issue observée</dt><dd>{evaluation.result}</dd><dt>Coups portés par la formation</dt><dd>Jeune {evaluation.contributions.player} · {first.name} {evaluation.contributions[first.id]} · {second.name} {evaluation.contributions[second.id]}</dd><dt>Vitalité au retour</dt><dd>{evaluation.health}/6 · {evaluation.injury}</dd><dt>Remise au vétéran</dt><dd>{evaluation.reported ? "Rapport enregistré" : "Rapport à remettre en personne"}</dd></dl>}
      {(saveError || props.persistenceError) && <p className={styles.error} role="alert">{saveError || props.persistenceError}</p>}{artError && <p className={styles.error} role="alert">{artError}</p>}
      <nav>{!state ? <button type="button" onClick={() => void props.onExit()}>Retour au menu</button> : <>
        {artError && <button type="button" onClick={() => { setArtError(""); setLoadAttempt(a => a + 1); }}>Recharger les images</button>}
        {pendingUi ? <button type="button" disabled={saving} onClick={() => void submit()}>Réessayer l’enregistrement</button> : state.phase === "complete" ? <button type="button" disabled={saving} data-solo-return onClick={() => void leave(true)}>Revenir dans la cité</button> : templeHandoff
          ? <button type="button" data-solo-v90-enter-temple disabled={!!artError || saving || !props.onEnterTemple} onClick={enterTemple}>Entrer au Temple avec la triade</button>
          : <button type="button" disabled={!!artError || saving} onClick={resume}>Reprendre</button>}
        {!pendingUi && <button type="button" disabled={saving} onClick={() => void leave(false)}>Sauvegarder et quitter</button>}
        {props.onOpenSettings && !pendingUi && <button type="button" onClick={() => { if (checkpoint()) props.onOpenSettings?.(); }}>Réglages</button>}
      </>}</nav>
    </div></div>}
  </section>;
}
