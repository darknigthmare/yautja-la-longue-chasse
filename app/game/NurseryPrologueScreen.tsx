"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { trainingNurseryArtV214, trainingYouthArtV214 } from "./trainingActorArtV214";
import type { TrainingArchetypeKeyV214 } from "./trainingArchetypesV214";
import { drawNurseryScene, type NurseryArtBank } from "./nurseryRendering";
import { loadNurserySceneArtV4, type NurseryArtScopeV4 } from './nurserySceneArtV4';
import { advanceChildhoodGestureV4, childhoodGestureForCommandV4, childhoodPartnerMayMoveV4, type ChildhoodGestureV4 } from './systems/childhoodGestureV4';
import { nurseryVictoryDrawingTicksV71 } from "./systems/nurseryVictoryCompositionV71";
import { controlActionShortcut } from "./controlBindingLabels";
import { GameAudio } from "./sound";
import { NurseryCrowdAudio } from "./nurseryAudio";
import type { ControlBindings } from "./systems/controlBindings";
import { NURSERY_CONTROL_ACTIONS, sampleNurseryControls, type NurseryTouchAction } from "./systems/nurseryControls";
import { advanceNurseryFrame, createNurseryFrameAdapter, createNurseryPrologue, enableNurseryCohort, enableNurseryOpening, getNurseryPresentation,
  normalizeNurseryCheckpoint, type NurseryCompletionReceipt, type NurseryState } from "./systems/nurseryPrologue";
import { nurseryOpeningCue } from "./systems/nurseryOpening";
import { actBirthPreludeV1, birthProfileForPreludeV1, birthMovementBlockV2, enableBirthPreludeV1, replayBirthPreludeV1, type BirthCommandV1 } from "./systems/birthOriginsV1";
import { drawBirthClanV2 } from "./birthClanRenderingV2";
import { drawChildhoodChapterV3 } from './childhoodChapterRenderingV3';
import { actChildhoodChaptersV3, childhoodActionBlockV3, childhoodBackdropSrcV3, childhoodCanReportV3, childhoodCommandAllowedV3, childhoodMoveBlockV3, childhoodSceneV3,
  replayChildhoodChaptersV3, type ChildhoodCommandV3 } from './systems/childhoodChaptersV3';
import { childhoodForkBitV5, childhoodRouteV5 } from './systems/childhoodRoutesV5';
import { childhoodPrepareBlockV5, childhoodChangeRouteBlockV5 } from './systems/childhoodFieldV5';
import type { HunterAppearance } from "./types";
import type { OriginIdV151 } from "./systems/originsV151";
import { NURSERY_COHORT_CHOICES, NURSERY_COHORT_STOPS, nurseryCohortInteraction } from "./systems/nurseryCohortV172";
import styles from "./NurseryPrologueScreen.module.css";
import YautjaTranslationV67 from "./YautjaTranslationV67";
import { enableNurseryContinuityV72, nurseryStoryCardV72, skipNurseryContextV72, type NurseryStoryCardV72 } from "./systems/nurseryContinuityV72";

export interface NurseryPrologueScreenProps {
  originId?: OriginIdV151;
  appearance?: Partial<HunterAppearance>;
  trainingKey?: TrainingArchetypeKeyV214;
  checkpoint?: unknown;
  hunterName?: string;
  readyMode?: "hold" | "press";
  bindings: ControlBindings;
  nextChapterReady: boolean;
  reducedMotion?: boolean;
  soundEnabled?: boolean;
  masterVolume?: number;
  effectsVolume?: number;
  persistenceError?: string | null;
  externallyPaused?: boolean;
  onCheckpoint(state: NurseryState): boolean;
  onComplete(receipt: NurseryCompletionReceipt, state: NurseryState): Promise<boolean>;
  onExit(): void | Promise<void>;
}
const PHASE_LABELS: Record<NurseryState["phase"], string> = {
  loading: "Chargement de la nurserie.", prompt: "Le prologue commence avant la première chasse.", arrival: "Cinématique : le clan explique le sens du duel de jeunesse.",
  opening: "Pourquoi nous combattons. Saar et la cohorte contiennent la bête d’exercice dans la cour.",
  ready: "Le maître de jeunesse attend votre geste d’acceptation.", duel: "Duel d’entraînement non létal. Vous êtes le Youngling à gauche au départ.",
  defeat: "Vous êtes à terre. Le duel est terminé. Vous pouvez réessayer.", ko: "Votre adversaire est à terre. Le duel est terminé.",
  "village-reveal": "Dans l’arène du village, le jeune victorieux lève le bras ; son rival reste au sol après le duel d’entraînement non létal.",
  "moon-title": "La caméra découvre la lune rouge. Yautja: The Long Hunt.", complete: "La nurserie est terminée. Enregistrement en cours.",
  debrief: "Le maître arrête l'exercice. Le rival est soigné et récupère ; les deux jeunes vont quitter l'arène ensemble.",
  cohort: "Le filet et les visages. Récupère ton outil, ferme la barrière et fais le point avec la cohorte.",
  walkout: "Les deux jeunes quittent à pied la nurserie par le passage du village.",
  journey: "Une ellipse distingue l'enfance de la formation Unblooded, puis l'escorte vers la cité.",
  reception: "Avant d'entrer dans la cité, écouter les consignes : rencontrer le chef des Chasses puis l'instructeur des terrasses.",
  "clan-entry": "Le nom est annoncé. Le voile s'ouvre et l'Unblooded rejoint à pied la cérémonie du chef.",
  "clan-departure": "L'audience est terminée. L'Unblooded quitte à pied le hall pour la cité ; la fin reste à enregistrer.",
};
const TOUCH_ACTIONS = [
  ["left", "←", "Se déplacer à gauche"], ["right", "→", "Se déplacer à droite"],
  ["light", "Poing", "Donner un coup de poing"], ["blade", "Lame", "Attaquer avec la lame ramassée"],
  ["dodge", "Esquive", "Esquiver"], ["throw", "Projection", "Projeter l’adversaire proche"], ["pickup", "Ramasser", "Ramasser la lame au sol"],
] as const;

/** The scene owns presentation/input only. Campaign proof and storage belong to the parent. */
export default function NurseryPrologueScreen(props: NurseryPrologueScreenProps) {
  const [initial] = useState(() => enableBirthPreludeV1(enableNurseryOpening(enableNurseryCohort(enableNurseryContinuityV72(
    normalizeNurseryCheckpoint(props.checkpoint) ?? createNurseryPrologue({ readyMode: props.readyMode }),
  ))), props.originId, props.appearance, 'routes-v5'));
  const adapterRef = useRef(createNurseryFrameAdapter(initial));
  const latestRef = useRef(props);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const audioRef = useRef<GameAudio | null>(null);
  const crowdRef = useRef<NurseryCrowdAudio | null>(null);
  const codesRef = useRef(new Set<string>());
  const releaseCodesRef = useRef(new Set<string>());
  const touchRef = useRef(new Set<NurseryTouchAction>());
  const armedRef = useRef(false);
  const pausedRef = useRef(false);
  const mountedRef = useRef(true);
  const completionRef = useRef<{ receipt: NurseryCompletionReceipt; state: NurseryState } | null>(null);
  const completionBusyRef = useRef(false);
  const [sceneArt, setSceneArt] = useState<{ scope: NurseryArtScopeV4; bank: NurseryArtBank } | null>(null);
  const [artError, setArtError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [phase, setPhase] = useState(initial.phase);
  const [birthProgress, setBirthProgress] = useState(initial.opening?.birthPreludeV1);
  const birthProfile = useMemo(() => birthProfileForPreludeV1(props.originId, props.trainingKey, birthProgress), [props.originId, props.trainingKey, birthProgress]);
  const [foyerBackdrop, setFoyerBackdrop] = useState<{ src: string; image: HTMLImageElement } | null>(null);
  const birthVisualRef = useRef({ clan: '', x: 0, stamp: 0, tick: 0 });
  const childhoodVisualRef = useRef({ scene: '', x: 0, allyX: null as number | null, lane: 0, allyLane: 0, stamp: 0, tick: 0 });
  const childhoodGestureRef = useRef<ChildhoodGestureV4 | null>(null);
  const birthView = birthProfile && birthProgress ? replayBirthPreludeV1(birthProfile, birthProgress) : null;
  const birthPending = !!birthProgress && !birthView?.continued && (phase === "loading" || phase === "prompt");
  const childhoodProgress = birthProgress?.version === 2 ? birthProgress.chaptersV3 : undefined;
  const childhoodView = birthProgress?.version === 2 && childhoodProgress ? replayChildhoodChaptersV3(birthProgress.identity, childhoodProgress) : null;
  const childhoodPending = Boolean(birthView?.continued && childhoodView && childhoodView.phase !== 'complete' && phase === 'prompt');
  const childhoodScene = birthProgress?.version === 2 && childhoodView ? childhoodSceneV3(birthProgress.identity, childhoodView) : null;
  const childhoodRoute = childhoodView?.fieldV5 && childhoodScene ? childhoodRouteV5(childhoodScene.clanId) : null;
  const foyerBackdropSrc = birthPending ? birthProfile?.clan?.imageSrc
    : childhoodPending && birthProgress?.version === 2 ? childhoodBackdropSrcV3(birthProgress.identity.clanId) : undefined;
  const currentBackdrop = foyerBackdrop && foyerBackdrop.src === foyerBackdropSrc ? foyerBackdrop.image : null;
  const clanBackdrop = birthPending ? currentBackdrop : null, chapterBackdrop = childhoodPending ? currentBackdrop : null;
  const birthTrainingKey = birthProfile?.identity
    ? `${birthProfile.identity.body}-${birthProfile.identity.build}` as TrainingArchetypeKeyV214 : props.trainingKey;
  useEffect(() => {
    if (!foyerBackdropSrc) return;
    let active = true;
    const image = new Image();
    image.onload = () => { if (active && image.naturalWidth > 0) setFoyerBackdrop({ src: foyerBackdropSrc, image }); };
    image.onerror = () => { if (active) setFoyerBackdrop(null); };
    image.src = foyerBackdropSrc;
    return () => { active = false; image.onload = null; image.onerror = null; image.src = ''; };
  }, [foyerBackdropSrc]);
  const artScope: NurseryArtScopeV4 = birthProgress?.version === 2 && (phase === 'loading' || phase === 'prompt') &&
    (!birthView?.continued || childhoodView && childhoodView.phase !== 'complete') ? 'foyer' : 'complete';
  // A partial bank never opens the subsequent duel or audience. Old checkpoints
  // starting in those phases still request their original complete bank.
  const bank = sceneArt?.scope === artScope ? sceneArt.bank : null;
  const [cohortCheckpoint, setCohortCheckpoint] = useState(initial.cohortV172);
  const cohort = phase === "cohort" ? cohortCheckpoint : undefined;
  const [openingCue, setOpeningCue] = useState(() => initial.opening && nurseryOpeningCue(initial.opening));
  const opening = phase === "opening" ? openingCue : undefined;
  const [readyProgress, setReadyProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pressReady, setPressReady] = useState(initial.readyMode === "press");
  const [showTouch, setShowTouch] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reducedByOs, setReducedByOs] = useState(false);
  const [awaitingChapter, setAwaitingChapter] = useState(false);
  const [releaseRequired, setReleaseRequired] = useState(false);
  const [storyCard, setStoryCard] = useState<NurseryStoryCardV72 | null>(() => nurseryStoryCardV72(initial, props.hunterName));
  const [storyReady, setStoryReady] = useState(false);
  const effectivePaused = paused || props.externallyPaused === true;
  const reducedMotion = props.reducedMotion === true || reducedByOs;

  useEffect(() => { latestRef.current = props; }, [props]);
  const clearInput = useCallback(() => { for (const code of codesRef.current) releaseCodesRef.current.add(code); codesRef.current.clear(); touchRef.current.clear(); armedRef.current = false; }, []);
  const checkpoint = useCallback(() => {
    const state = adapterRef.current.state;
    if (state.phase === "complete") return false;
    try {
      const saved = latestRef.current.onCheckpoint(state);
      if (!saved) { pausedRef.current = true; setPaused(true); setSaveError("Le point de reprise n’a pas pu être enregistré. La scène reste ouverte."); }
      else setSaveError("");
      return saved;
    } catch { pausedRef.current = true; setPaused(true); setSaveError("L’enregistrement du prologue a échoué. La scène reste ouverte."); return false; }
  }, []);
  const birthAct = useCallback((command: BirthCommandV1) => {
    if (pausedRef.current || latestRef.current.externallyPaused) return;
    const state = adapterRef.current.state;
    const profile = birthProfileForPreludeV1(latestRef.current.originId, latestRef.current.trainingKey, state.opening?.birthPreludeV1);
    if (state.phase !== "prompt" || !profile || !state.opening?.birthPreludeV1) return;
    const progress = actBirthPreludeV1(profile, state.opening.birthPreludeV1, command);
    if (!progress) return;
    const next = { ...state, opening: { ...state.opening, birthPreludeV1: progress } };
    let saved = false;
    try { saved = latestRef.current.onCheckpoint(next); } catch { /* Keep the last confirmed route. */ }
    if (!saved) { setSaveError("Le geste n’a pas pu être enregistré. Ton dernier appui est conservé."); return; }
    adapterRef.current = createNurseryFrameAdapter(next); setBirthProgress(progress); setSaveError("");
    if (command === "continue") clearInput();
    canvasRef.current?.focus();
  }, [clearInput]);
  const childhoodAct = useCallback((command: ChildhoodCommandV3) => {
    if (pausedRef.current || latestRef.current.externallyPaused) return;
    const state = adapterRef.current.state, birth = state.opening?.birthPreludeV1;
    if (state.phase !== 'prompt' || birth?.version !== 2 || !birth.chaptersV3 || !state.opening) return;
    const profile = birthProfileForPreludeV1(latestRef.current.originId, latestRef.current.trainingKey, birth);
    if (!profile || !replayBirthPreludeV1(profile, birth)?.continued) return;
    const chaptersV3 = actChildhoodChaptersV3(birth.identity, birth.chaptersV3, command); if (!chaptersV3) return;
    const progress = { ...birth, chaptersV3 }, next = { ...state, opening: { ...state.opening, birthPreludeV1: progress } };
    let saved = false;
    try { saved = latestRef.current.onCheckpoint(next); } catch { /* The confirmed position and carried object remain authoritative. */ }
    if (!saved) { setSaveError('Le geste n’a pas pu être enregistré. Ta position, la charge et ton partenaire restent au dernier point confirmé.'); return; }
    const before = replayChildhoodChaptersV3(birth.identity, birth.chaptersV3), after = replayChildhoodChaptersV3(birth.identity, chaptersV3);
    childhoodGestureRef.current = before && after ? childhoodGestureForCommandV4(childhoodSceneV3(birth.identity, before), before, after, command) : null;
    adapterRef.current = createNurseryFrameAdapter(next); setBirthProgress(progress); setSaveError('');
    if (command === 'continue' || command === 'begin') clearInput();
    canvasRef.current?.focus();
  }, [clearInput]);
  const pause = useCallback(() => {
    clearInput();
    // A terminal receipt may still need storage retry; never hide that button behind an unresumable pause.
    if (adapterRef.current.state.phase === "complete") return;
    pausedRef.current = true; setPaused(true); checkpoint();
  }, [checkpoint, clearInput]);
  const resume = useCallback(() => {
    if (latestRef.current.externallyPaused || !checkpoint()) return;
    clearInput(); pausedRef.current = false; setPaused(false);
    requestAnimationFrame(() => { if (mountedRef.current && !pausedRef.current && !latestRef.current.externallyPaused) canvasRef.current?.focus(); });
  }, [checkpoint, clearInput]);
  const submitCompletion = useCallback(async () => {
    if (!completionRef.current || completionBusyRef.current) return;
    completionBusyRef.current = true; setSaving(true); setSaveError("");
    const { receipt, state } = completionRef.current;
    try {
      const ok = await latestRef.current.onComplete(receipt, state);
      if (!ok && mountedRef.current) setSaveError("La fin du prologue n’a pas pu être enregistrée. Réessayez sans rejouer le duel.");
    } catch { if (mountedRef.current) setSaveError("La fin du prologue n’a pas pu être enregistrée. Réessayez sans rejouer le duel."); }
    finally { completionBusyRef.current = false; if (mountedRef.current) setSaving(false); }
  }, []);
  const exit = async () => { clearInput(); if (checkpoint()) await latestRef.current.onExit(); };

  useEffect(() => {
    mountedRef.current = true;
    const audio = new GameAudio(); audioRef.current = audio;
    const crowd = new NurseryCrowdAudio(); crowdRef.current = crowd;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedByOs(media.matches);
    const initialFrame = requestAnimationFrame(() => { updateMotion(); setShowTouch(window.matchMedia("(pointer: coarse)").matches); });
    media.addEventListener("change", updateMotion);
    canvasRef.current?.focus();
    return () => { mountedRef.current = false; cancelAnimationFrame(initialFrame); media.removeEventListener("change", updateMotion); audio.dispose(); audioRef.current = null; crowd.dispose(); crowdRef.current = null; };
  }, []);
  useEffect(() => {
    const muted = props.soundEnabled === false || effectivePaused;
    audioRef.current?.setMix({ master: props.masterVolume ?? 1, effects: props.effectsVolume ?? 1, music: 0, muted });
    crowdRef.current?.setVolume((props.masterVolume ?? 1) * (props.effectsVolume ?? 1));
    crowdRef.current?.setEnabled(!muted);
  }, [props.soundEnabled, props.masterVolume, props.effectsVolume, effectivePaused]);
  useEffect(() => {
    let active = true; const controller = new AbortController();
    loadNurserySceneArtV4(trainingNurseryArtV214(birthTrainingKey), trainingYouthArtV214(birthTrainingKey).actors.player, artScope, controller.signal).then(result => {
      if (active) { setSceneArt({ scope: artScope, bank: result }); setArtError(""); }
    }).catch(error => { if (active) { setSceneArt(null); setArtError(error instanceof Error ? error.message : "Les images de la nurserie n’ont pas pu être chargées."); } });
    return () => { active = false; controller.abort(); };
  }, [loadAttempt, birthTrainingKey, artScope]);
  useEffect(() => {
    if (effectivePaused) {
      clearInput();
      if (!props.externallyPaused) panelRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }
  }, [effectivePaused, props.externallyPaused, clearInput]);

  useEffect(() => {
    if (!props.externallyPaused) return;
    const frame = requestAnimationFrame(() => checkpoint());
    return () => cancelAnimationFrame(frame);
  }, [props.externallyPaused, checkpoint]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target !== canvasRef.current) return;
      if (event.code === "Escape" || latestRef.current.bindings[NURSERY_CONTROL_ACTIONS.pause].includes(event.code)) {
        event.preventDefault(); pause(); return;
      }
      if (["Tab", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight"].includes(event.code)) return;
      event.preventDefault(); codesRef.current.add(event.code); void audioRef.current?.unlock(); void crowdRef.current?.unlock();
    };
    const keyUp = (event: KeyboardEvent) => { codesRef.current.delete(event.code); releaseCodesRef.current.delete(event.code); };
    const blurred = () => pause();
    const visibility = () => { if (document.hidden) pause(); };
    window.addEventListener("keydown", keyDown); window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blurred); window.addEventListener("pagehide", blurred);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blurred); window.removeEventListener("pagehide", blurred);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [pause]);

  useEffect(() => {
    const canvas = canvasRef.current; const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0, lastUi = 0, lastCheckpointTick = adapterRef.current.state.tick, previousPadPause = false, hadPad = false, padWasActive = false;
    let birthMove = 0, birthConfirm = false, birthAlternate = false, birthWait = false, chapterSignal = false, chapterPrepare = false, chapterRoute = false;
    const render = (timestamp: number) => {
      let pad: Gamepad | null = null;
      try { pad = Array.from(navigator.getGamepads?.() ?? []).find(candidate => candidate?.connected && candidate.mapping === "standard") ?? null; } catch { /* Keyboard and touch remain available. */ }
      if (hadPad && !pad) pause();
      hadPad = Boolean(pad);
      const currentBirth = adapterRef.current.state.opening?.birthPreludeV1;
      const currentBirthProfile = birthProfileForPreludeV1(latestRef.current.originId, latestRef.current.trainingKey, currentBirth);
      const currentBirthView = currentBirthProfile && currentBirth ? replayBirthPreludeV1(currentBirthProfile, currentBirth) : null;
      const birthBlocks = !!currentBirth && !currentBirthView?.continued && adapterRef.current.state.phase === "prompt";
      const currentChildhoodView = currentBirth?.version === 2 && currentBirth.chaptersV3
        ? replayChildhoodChaptersV3(currentBirth.identity, currentBirth.chaptersV3) : null;
      const childhoodBlocks = Boolean(currentBirthView?.continued && currentChildhoodView && currentChildhoodView.phase !== 'complete' && adapterRef.current.state.phase === 'prompt');
      const sample = sampleNurseryControls(codesRef.current, touchRef.current, latestRef.current.bindings, pad,
        adapterRef.current.state.phase === "prompt" && !birthBlocks && !childhoodBlocks && codesRef.current.size > 0);
      if (pad && !sample.neutral && !padWasActive) { void audioRef.current?.unlock(); void crowdRef.current?.unlock(); }
      padWasActive = Boolean(pad) && !sample.neutral;
      if (sample.pause && !previousPadPause) { if (pausedRef.current) resume(); else pause(); }
      previousPadPause = sample.pause;
      const blocked = pausedRef.current || latestRef.current.externallyPaused === true;
      if (blocked) armedRef.current = false;
      else if (sample.neutral && releaseCodesRef.current.size === 0) armedRef.current = true;
      if (childhoodBlocks && bank && !blocked && armedRef.current && currentChildhoodView) {
        const move = sample.actions.move ?? 0, confirm = !!sample.actions.confirm, alternate = !!sample.actions.blade,
          wait = !!sample.actions.dodge, signal = !!sample.actions.pickup, prepare = !!sample.actions.light, route = !!sample.actions.throw;
        if (currentChildhoodView.phase === 'briefing') { if (confirm && !birthConfirm) childhoodAct('begin'); }
        else if (currentChildhoodView.phase === 'debrief') { if (confirm && !birthConfirm) childhoodAct('continue'); }
        else {
          if (move && move !== birthMove) childhoodAct(move < 0 ? 'left' : 'right');
          if (confirm && !birthConfirm) childhoodAct(currentChildhoodView.phase === 'return' ? 'report' : 'act');
          if (alternate && !birthAlternate) childhoodAct('observe');
          if (wait && !birthWait) childhoodAct('wait');
          if (signal && !chapterSignal) childhoodAct('signal');
          if (currentChildhoodView.fieldV5 && prepare && !chapterPrepare) childhoodAct('prepare-route');
          if (currentChildhoodView.fieldV5 && route && !chapterRoute) childhoodAct('change-route');
        }
        birthMove = move; birthConfirm = confirm; birthAlternate = alternate; birthWait = wait; chapterSignal = signal; chapterPrepare = prepare; chapterRoute = route;
      } else if (birthBlocks && bank && !blocked && armedRef.current && currentBirthView) {
        const move = sample.actions.move ?? 0, confirm = !!sample.actions.confirm, alternate = !!sample.actions.blade, wait = !!sample.actions.dodge;
        if (currentBirthView.choice === null) {
          if (alternate && !birthAlternate) birthAct("choose-b");
          else if (confirm && !birthConfirm) birthAct("choose-a");
        } else if (currentBirthView.complete) {
          if (confirm && !birthConfirm) birthAct("continue");
        } else {
          if (move && move !== birthMove) birthAct(move < 0 ? "left" : "right");
          if (confirm && !birthConfirm) birthAct("act");
          if (alternate && !birthAlternate && currentBirthProfile?.clan) birthAct("prepare");
          if (wait && !birthWait && currentBirthProfile?.clan) birthAct("wait");
        }
        birthMove = move; birthConfirm = confirm; birthAlternate = alternate; birthWait = wait;
      } else { birthMove = 0; birthConfirm = false; birthAlternate = false; birthWait = false; chapterSignal = false; chapterPrepare = false; chapterRoute = false; }
      const result = advanceNurseryFrame(adapterRef.current, armedRef.current && !birthBlocks && !childhoodBlocks ? sample.actions : {}, {
        assetsReady: bank !== null, pageVisible: !document.hidden, paused: blocked || !armedRef.current || birthBlocks || childhoodBlocks,
        nextChapterReady: latestRef.current.nextChapterReady,
      }, timestamp);
      adapterRef.current = result.adapter;
      const presentation = getNurseryPresentation(result.state);
      const drawBirthView = currentBirthProfile && result.state.opening?.birthPreludeV1
        ? replayBirthPreludeV1(currentBirthProfile, result.state.opening.birthPreludeV1) : null;
      const drawBirth = result.state.opening?.birthPreludeV1;
      const drawChildhoodView = drawBirth?.version === 2 && drawBirth.chaptersV3 ? replayChildhoodChaptersV3(drawBirth.identity, drawBirth.chaptersV3) : null;
      if (childhoodBlocks && drawChildhoodView && drawBirth?.version === 2) {
        const visual = childhoodVisualRef.current, scene = childhoodSceneV3(drawBirth.identity, drawChildhoodView);
        if (visual.scene !== scene.id) { visual.scene = scene.id; visual.x = drawChildhoodView.x; visual.allyX = drawChildhoodView.allyX;
          visual.lane = drawChildhoodView.fieldV5?.lane ?? 0; visual.allyLane = drawChildhoodView.fieldV5?.allyLane ?? 0; visual.tick = 0; }
        const delta = Math.min(50, Math.max(0, timestamp - visual.stamp)); visual.stamp = timestamp;
        const lane = drawChildhoodView.fieldV5?.lane ?? 0, allyLane = drawChildhoodView.fieldV5?.allyLane ?? 0;
        const walking = Math.abs(drawChildhoodView.x - visual.x) > .015 || Math.abs(lane - visual.lane) > .015;
        if (childhoodGestureRef.current?.sceneId !== scene.id) childhoodGestureRef.current = null;
        const partnerMayMove = childhoodPartnerMayMoveV4(childhoodGestureRef.current, reducedMotion);
        const allyWalking = partnerMayMove && visual.allyX !== null && drawChildhoodView.allyX !== null &&
          (Math.abs(drawChildhoodView.allyX - visual.allyX) > .015 || Math.abs(allyLane - visual.allyLane) > .015);
        if (!blocked) {
          visual.tick += delta / 16.67;
          visual.x = reducedMotion ? drawChildhoodView.x : visual.x + Math.sign(drawChildhoodView.x - visual.x) * Math.min(Math.abs(drawChildhoodView.x - visual.x), delta / 150);
          visual.lane = reducedMotion ? lane : visual.lane + Math.sign(lane - visual.lane) * Math.min(Math.abs(lane - visual.lane), delta / 180);
          if (partnerMayMove && drawChildhoodView.allyX !== null && visual.allyX !== null) visual.allyX = reducedMotion ? drawChildhoodView.allyX : visual.allyX + Math.sign(drawChildhoodView.allyX - visual.allyX) * Math.min(Math.abs(drawChildhoodView.allyX - visual.allyX), delta / 150);
          if (partnerMayMove) visual.allyLane = reducedMotion ? allyLane : visual.allyLane + Math.sign(allyLane - visual.allyLane) * Math.min(Math.abs(allyLane - visual.allyLane), delta / 180);
        }
        childhoodGestureRef.current = advanceChildhoodGestureV4(childhoodGestureRef.current, delta / 16.67, blocked,
          reducedMotion || Math.abs(drawChildhoodView.x - visual.x) <= .015 && Math.abs(lane - visual.lane) <= .015);
        drawChildhoodChapterV3(ctx, drawBirth.identity, drawChildhoodView, bank, chapterBackdrop, visual.x, visual.allyX, walking, allyWalking, visual.tick, reducedMotion, childhoodGestureRef.current, visual.lane, visual.allyLane);
      } else if (birthBlocks && drawBirthView && currentBirthProfile) {
        if (currentBirthProfile.clan) {
          const visual = birthVisualRef.current;
          if (visual.clan !== currentBirthProfile.clan.id) { visual.clan = currentBirthProfile.clan.id; visual.x = drawBirthView.x; visual.tick = 0; }
          const delta = Math.min(50, Math.max(0, timestamp - visual.stamp)); visual.stamp = timestamp;
          const walking = Math.abs(drawBirthView.x - visual.x) > .015;
          if (!blocked) { visual.tick += delta / 16.67; visual.x = reducedMotion ? drawBirthView.x : visual.x + Math.sign(drawBirthView.x - visual.x) * Math.min(Math.abs(drawBirthView.x - visual.x), delta / 150); }
          drawBirthClanV2(ctx, currentBirthProfile, drawBirthView, bank, clanBackdrop, visual.x, walking, visual.tick, reducedMotion);
        } else {
        drawNurseryScene(ctx, { ...presentation, camera: { shot: "arena", progress: 1, blur: 0 },
          groundBlade: { ...presentation.groundBlade, visible: false }, opening: undefined, cohort: undefined,
          actors: [{ ...presentation.actors[0], x: 128 + drawBirthView.x * 88, facing: drawBirthView.facing,
            pose: "idle", holdsDetachedBlade: false }],
        }, bank, reducedMotion);
        const route = drawBirthView.choice === null ? null : currentBirthProfile.approaches[drawBirthView.choice];
        ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 18px sans-serif";
        route?.stations.forEach((station, index) => {
          ctx.fillStyle = index < drawBirthView.step ? "#9aad75" : index === drawBirthView.step ? "#ffc783" : "#856b57";
          const x = 128 + station * 88;
          ctx.fillRect(x - 25, 422, 50, 7); ctx.fillText(String(index + 1), x, 461);
        });
        ctx.restore();
        }
      // The loading→prompt frame can still carry the previous frame's route
      // flags. Never offer the foyer's partial bank to the village renderer.
      } else drawNurseryScene(ctx, presentation, artScope === 'complete' ? bank : null, reducedMotion);
      canvas.dataset.birthArt = birthBlocks && currentBirthProfile?.clan ? clanBackdrop?.complete && clanBackdrop.naturalWidth > 0 ? "plate" : "geometry" : "legacy";
      canvas.dataset.birthClan = birthBlocks ? currentBirthProfile?.clan?.id ?? "legacy-courtyard" : "none";
      canvas.dataset.birthPrepared = birthBlocks ? String(drawBirthView?.prepared ?? false) : "";
      canvas.dataset.birthWeather = birthBlocks ? String(drawBirthView?.weatherPhase ?? "") : "";
      canvas.dataset.birthOrigin = birthBlocks ? currentBirthProfile?.originId ?? "invalid" : "none";
      canvas.dataset.birthPosition = birthBlocks ? String(drawBirthView?.x ?? "") : "";
      canvas.dataset.birthStep = birthBlocks ? String(drawBirthView?.step ?? "") : "";
      canvas.dataset.childhoodScene = childhoodBlocks && drawChildhoodView && drawBirth?.version === 2 ? childhoodSceneV3(drawBirth.identity, drawChildhoodView).id : 'none';
      canvas.dataset.childhoodPhase = childhoodBlocks ? drawChildhoodView?.phase ?? '' : '';
      canvas.dataset.childhoodPosition = childhoodBlocks ? String(drawChildhoodView?.x ?? '') : '';
      canvas.dataset.childhoodTask = childhoodBlocks ? String(drawChildhoodView?.task ?? '') : '';
      canvas.dataset.childhoodAlly = childhoodBlocks ? String(drawChildhoodView?.allyX ?? '') : '';
      canvas.dataset.childhoodCargo = childhoodBlocks ? String(drawChildhoodView?.carrying ?? false) : '';
      canvas.dataset.childhoodWeather = childhoodBlocks ? String(drawChildhoodView?.weather ?? '') : '';
      canvas.dataset.childhoodRules = childhoodBlocks ? drawChildhoodView?.fieldV5 ? 'v5' : 'v3' : '';
      canvas.dataset.childhoodLane = childhoodBlocks ? String(drawChildhoodView?.fieldV5?.lane ?? 0) : '';
      canvas.dataset.childhoodAllyLane = childhoodBlocks ? String(drawChildhoodView?.fieldV5?.allyLane ?? '') : '';
      canvas.dataset.childhoodPrepared = childhoodBlocks ? String(drawChildhoodView?.fieldV5?.prepared ?? '') : '';
      canvas.dataset.childhoodVisualLane = childhoodBlocks ? childhoodVisualRef.current.lane.toFixed(3) : '';
      canvas.dataset.childhoodArt = childhoodBlocks ? chapterBackdrop?.complete && chapterBackdrop.naturalWidth > 0 ? 'plate' : 'geometry' : '';
      canvas.dataset.childhoodVisualX = childhoodBlocks ? childhoodVisualRef.current.x.toFixed(3) : '';
      canvas.dataset.childhoodVisualTick = childhoodBlocks ? String(Math.floor(childhoodVisualRef.current.tick)) : '';
      canvas.dataset.childhoodGesture = childhoodBlocks ? childhoodGestureRef.current?.kind ?? 'none' : '';
      canvas.dataset.childhoodGestureTick = childhoodBlocks ? String(Math.floor(childhoodGestureRef.current?.age ?? 0)) : '';
      canvas.dataset.nurseryArtScope = bank ? artScope : 'loading';
      canvas.dataset.nurseryLoadedImages = bank ? String(new Set([...bank.images.keys(), ...(bank.continuityImagesV72?.keys() ?? [])]).size) : '0';
      canvas.dataset.nurseryPhase = result.state.phase;
      canvas.dataset.nurseryTick = String(result.state.tick);
      canvas.dataset.nurseryPaused = String(blocked || !armedRef.current);
      canvas.dataset.nurseryAssets = String(bank !== null);
      canvas.dataset.nurseryPositions = `${result.state.player.x.toFixed(2)},${result.state.rival.x.toFixed(2)}`;
      canvas.dataset.nurseryPoses = `${presentation.actors[0].pose},${presentation.actors[1].pose}`;
      canvas.dataset.nurseryBlade = result.state.blade.holder ?? "ground";
      canvas.dataset.nurseryReadyTicks = String(result.state.readyTicks);
      canvas.dataset.nurseryShot = presentation.camera.shot;
      const victoryTick = nurseryVictoryDrawingTicksV71(presentation, reducedMotion);
      canvas.dataset.nurseryVictory = victoryTick === null ? "none" : "youngling-arm-raised-rival-ko";
      canvas.dataset.nurseryVictoryTick = victoryTick === null ? "" : String(victoryTick);
      const card = nurseryStoryCardV72(result.state, latestRef.current.hunterName);
      canvas.dataset.nurseryStory = card?.id ?? "none";
      canvas.dataset.nurseryCohort = presentation.cohort ? String(presentation.cohort.steps) : "none";
      canvas.dataset.nurseryCohortX = presentation.cohort ? String(presentation.cohort.x) : "";
      canvas.dataset.nurseryCohortChoice = presentation.cohort?.choice ?? "";
      canvas.dataset.nurseryOpening = presentation.opening?.stage ?? "none";
      canvas.dataset.nurseryOpeningX = presentation.opening ? String(presentation.opening.x) : "";
      canvas.dataset.nurseryOpeningMotion = presentation.opening?.motion ?? "none";
      canvas.dataset.nurseryOpeningTactic = presentation.opening?.tactic ?? "";
      canvas.dataset.nurseryOpeningPushes = presentation.opening ? String(presentation.opening.pushes) : "";
      canvas.dataset.nurseryWalkout = result.state.phase === "walkout" ? "native-younglings-walking-on-village-path" : "none";
      canvas.dataset.nurseryCeremony = presentation.camera.shot === "clan-hall" || presentation.camera.shot === "clan-corridor" ? "unblooded-after-ellipse" : "none";
      for (const event of result.events) {
        if (event.type === "phase" && event.phase === "arrival") crowdRef.current?.arrival();
        if (event.type === "hit") audioRef.current?.hit();
        if (event.type === "pickup") audioRef.current?.weaponSwitch();
        if (event.type === "opening") {
          if (event.cue === "tool") audioRef.current?.weaponSwitch();
          else audioRef.current?.hit();
        }
      }
      const phaseChanged = result.events.some(event => event.type === "phase");
      const storyChanged = result.events.some(event => event.type === "story");
      if (phaseChanged && ["prompt", "arrival", "opening", "duel", "cohort"].includes(result.state.phase)) { touchRef.current.clear(); canvas.focus(); }
      if (result.completion && !completionRef.current) {
        completionRef.current = { receipt: result.completion, state: result.state };
        void submitCompletion();
      } else if (result.state.phase !== "complete" && (phaseChanged || storyChanged || result.state.tick - lastCheckpointTick >= 120)) {
        lastCheckpointTick = result.state.tick; checkpoint();
      }
      if (phaseChanged || storyChanged || timestamp - lastUi >= 80) {
        lastUi = timestamp; setPhase(result.state.phase); setReadyProgress(presentation.readyGestureProgress);
        setCohortCheckpoint(result.state.cohortV172);
        const cue = presentation.opening && nurseryOpeningCue(presentation.opening);
        setOpeningCue(previous => previous?.prompt === cue?.prompt && previous?.action === cue?.action &&
          previous?.assisted === cue?.assisted ? previous : cue);
        setStoryCard(previous => previous?.id === card?.id ? previous : card);
        setStoryReady(result.state.continuityV72?.recap === true || result.state.phaseTick >= 24);
        setAwaitingChapter(presentation.awaitingNextChapter && !latestRef.current.nextChapterReady);
        setReleaseRequired(!blocked && (result.state.phase === "duel" || result.state.phase === "opening") && (!armedRef.current || !result.state.inputArmed));
      }
      frameId = requestAnimationFrame(render);
    };
    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [bank, artScope, clanBackdrop, chapterBackdrop, birthAct, childhoodAct, checkpoint, pause, reducedMotion, resume, submitCompletion]);

  const setTouch = (action: NurseryTouchAction, down: boolean, event?: ReactPointerEvent<HTMLButtonElement>) => {
    if (down) {
      if (effectivePaused) return;
      if (event) { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); }
      touchRef.current.add(action); void audioRef.current?.unlock(); void crowdRef.current?.unlock();
    } else touchRef.current.delete(action);
  };
  const pulseTouch = (action: NurseryTouchAction) => {
    if (effectivePaused) return;
    void audioRef.current?.unlock(); void crowdRef.current?.unlock(); touchRef.current.add(action);
    window.setTimeout(() => touchRef.current.delete(action), 80);
  };
  const touchButton = (action: NurseryTouchAction, label: string, title: string) => <button type="button" key={action} aria-label={title}
    data-nursery-action={action} onPointerDown={event => setTouch(action, true, event)} onPointerUp={event => setTouch(action, false, event)}
    onPointerCancel={() => setTouch(action, false)} onLostPointerCapture={() => setTouch(action, false)}
    onKeyDown={event => { if ((event.key === "Enter" || event.key === " ") && !event.repeat) { event.preventDefault(); setTouch(action, true); } }}
    onKeyUp={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setTouch(action, false); } }}
    onBlur={() => setTouch(action, false)}>{label}</button>;
  const changeReadyMode = () => {
    const value = !pressReady; setPressReady(value); clearInput();
    const reset = normalizeNurseryCheckpoint({ ...adapterRef.current.state, readyMode: value ? "press" : "hold" });
    if (reset) adapterRef.current = createNurseryFrameAdapter(reset);
    checkpoint();
  };
  const promptPhase = phase === "prompt" || phase === "ready" || phase === "defeat";
  const skipContext = () => {
    clearInput();
    const state = skipNurseryContextV72(adapterRef.current.state);
    adapterRef.current = createNurseryFrameAdapter(state); setStoryCard(nurseryStoryCardV72(state, latestRef.current.hunterName));
    setStoryReady(false); checkpoint(); canvasRef.current?.focus();
  };

  const cohortStop = cohort && cohort.steps !== 7 ? NURSERY_COHORT_STOPS[cohort.steps] : undefined;
  const cohortInteraction = cohort && nurseryCohortInteraction(cohort);
  const lastStop = cohort && NURSERY_COHORT_STOPS[cohort.steps - 1];
  const cohortReply = cohort?.choice ? NURSERY_COHORT_CHOICES[cohort.choice].reply : lastStop?.reply;
  const interlocutor = cohort?.choice === "review" ? "Harek" : cohort?.choice === "help" ? "Yena" : lastStop?.label;
  const namedInterlocutor = interlocutor === "Harek" || interlocutor === "Yena" || interlocutor === "Tov" || interlocutor === "Saar";

  return <section ref={rootRef} className={styles.screen} data-nursery-prologue data-nursery-hud="false" data-reduced-motion={reducedMotion}>
    <header className={styles.toolbar}><span>Prologue · La nurserie</span><div>
      <button type="button" onClick={pause} disabled={phase === "complete"}>Pause et commandes</button>
      <button type="button" aria-pressed={showTouch} onClick={() => setShowTouch(value => !value)}>Commandes tactiles</button>
    </div></header>
    <div className={styles.stage}>
      <canvas ref={canvasRef} width={960} height={540} tabIndex={0} aria-label={childhoodPending ? 'Sorties du foyer : marche entre les appuis, observe, transmets les signaux et reviens au guide.' : birthPending ? "Premiers gestes : déplace-toi jusqu’au repère éclairé puis agis avec Entrée ou A." : opening ? "L’incident dans la cour. Déplace-toi et appuie sur Entrée pour agir." : cohort ? "La cour de la cohorte. Déplacez-vous jusqu’aux repères et interagissez avec Entrée." : "Duel d’enfance de la nurserie, sans barre de vie. Commandes disponibles dans Pause et commandes."}
        onPointerDown={() => canvasRef.current?.focus()}
        onBlur={event => {
          const target = event.relatedTarget;
          const gameControl = target instanceof HTMLElement && target.hasAttribute("data-nursery-action");
          if ((adapterRef.current.state.phase === "duel" || adapterRef.current.state.phase === "opening") && !pausedRef.current && !latestRef.current.externallyPaused && !gameControl) pause();
        }} />
      {(!bank || phase === "loading") && <div className={styles.prompt} role="status"><p>{artError ? "Le prologue attend ses images." : artScope === 'foyer' ? 'Chargement du foyer et de ses jeunes…' : "Chargement de la nurserie et de l'accueil du clan…"}</p>{artError && <><p className={styles.error}>{artError}</p><button type="button" onClick={() => setLoadAttempt(value => value + 1)}>Réessayer le chargement</button><button type="button" onClick={() => void exit()}>Retour au menu</button></>}</div>}
      {birthPending && bank && birthProfile && <div className={styles.birthMemory} hidden={effectivePaused} data-birth-memory={birthProfile.originId}>
        <p className={styles.storyChapter}>Naissance · {birthProfile.clan?.name ?? "mémoire du foyer"}</p><h2>{birthProfile.title}</h2>
        <p>{birthProfile.birth}</p><p className={styles.birthUpbringing}>{birthProfile.upbringing}</p>
      </div>}
      {storyCard && bank && !birthPending && !childhoodPending && <div className={styles.story} hidden={effectivePaused} data-nursery-story-card={storyCard.id}>
        <p className={styles.storyChapter}>{storyCard.chapter}</p><h2>{storyCard.title}</h2>
        <p className={styles.storySpeaker}>{storyCard.speaker}</p>
        <p className={styles.storyText}><YautjaTranslationV67 text={storyCard.text} paused={effectivePaused} /></p>
        <p className={styles.storyObjective}>{storyCard.objective}</p>
        <div className={styles.storyActions}><button type="button" data-nursery-confirm data-nursery-story-continue
          disabled={!storyReady || storyCard.id === "city-exit" && !props.nextChapterReady} onClick={() => pulseTouch("confirm")}>{storyCard.button}</button>
          {phase === "prompt" && storyCard.id !== "duel-consent" && <button type="button" className={styles.storySkip} onClick={skipContext}>Passer le contexte · garder les consignes</button>}</div>
        <span className={styles.storyShortcut}>Entrée / Manette A · Lecture à votre rythme</span>
        {awaitingChapter && <p role="status">La cité se prépare. Votre point de reprise est conservé.</p>}
      </div>}
      {!effectivePaused && promptPhase && !storyCard && !birthPending && !childhoodPending && <div className={styles.prompt}>
        {phase === "prompt" && <><p className={styles.start}>La longue chasse commence ici.</p><p>Appuyez sur une touche · Manette A</p><button type="button" data-nursery-confirm onClick={() => pulseTouch("confirm")}>Entrer dans la nurserie</button></>}
        {phase === "ready" && <><p>Levez le bras pour entrer dans le duel.</p><p className={styles.readyContext}>Exercice surveillé · Tu es le jeune à gauche. Mets le rival à terre, puis l’exercice s’arrête.</p><p>{pressReady ? "Appuyez sur Entrée / A." : "Maintenez Entrée / A pendant 2 secondes."}</p>
          <div className={styles.readyMeter} aria-hidden="true"><span style={{ width: `${Math.round(readyProgress * 100)}%` }} /></div>
          {pressReady ? <button type="button" onClick={() => pulseTouch("ready")}>J’accepte l’épreuve</button> : touchButton("ready", "Maintenir : j’accepte", "Maintenir pendant deux secondes pour lever le bras et accepter le duel")}
          <label className={styles.option}><input type="checkbox" checked={pressReady} onChange={changeReadyMode} />Valider Prêt par une simple pression</label></>}
        {phase === "defeat" && <><p>Vous êtes à terre. Le duel est terminé.</p><p>Ce combat d’entraînement n’est pas létal : votre rival retient son coup final.</p><button type="button" data-nursery-retry onClick={() => pulseTouch("retry")}>Réessayer le duel</button></>}
      </div>}
      {phase === "moon-title" && !storyCard && <div className={styles.title}><h1>Yautja: The Long Hunt</h1><p>Un exercice s’achève. Ton apprentissage commence à peine.</p>{awaitingChapter && <p>Le chapitre suivant se prépare. Votre point de reprise est conservé.</p>}</div>}
      {phase === "complete" && <div className={styles.walkCaption}><strong>Vers la cité du clan</strong><p role="status">{saving ? "Enregistrement du prologue et de l'accueil…" : saveError ? "La fin reste à enregistrer. Vous pouvez réessayer sans rejouer le duel." : "Le passage vers la cité est prêt."}</p></div>}
      {phase === "walkout" && !effectivePaused && <div className={styles.walkCaption}><strong>Retour au village · à pied</strong><p>{cohortCheckpoint?.steps === 7 ? "La cour a retrouvé son calme. Vous rejoignez le passage du village." : "Le rival a récupéré. Vous rendez le matériel et quittez ensemble la nurserie."}</p></div>}
      {phase === "clan-entry" && !effectivePaused && <div className={styles.walkCaption}><strong>L’annonce est reçue · le voile s’ouvre</strong><p>L’Unblooded traverse le couloir pour rejoindre le hall d’audience.</p></div>}
      {phase === "clan-departure" && !effectivePaused && <div className={styles.walkCaption}><strong>L’audience s’achève · vers les allées de la cité</strong><p>Le jeune quitte le hall à pied. Les consignes personnelles restent à recevoir sur place.</p></div>}
      {paused && !props.externallyPaused && <div className={styles.backdrop}><div ref={panelRef} className={styles.pause} role="dialog" aria-modal="true" aria-label="Prologue en pause"
        onKeyDown={event => {
          if (event.key === "Escape") { event.preventDefault(); resume(); }
          if (event.key !== "Tab") return;
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]'));
          const first = buttons[0], last = buttons[buttons.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }}>
        <h2>Prologue en pause</h2><p>{childhoodPending ? 'Le parcours et les gestes sont arrêtés. Relâche tes commandes avant de reprendre.' : 'Le duel et la caméra sont arrêtés. Relâchez vos commandes avant de reprendre.'}</p>
        {childhoodPending ? <div className={styles.commandList}>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(NURSERY_CONTROL_ACTIONS.right, props.bindings)}</kbd><span>Appui voisin · stick ou croix</span></p>
          <p><kbd>Entrée</kbd><span>Agir, partir ou rendre compte · A</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.blade, props.bindings)}</kbd><span>Observer l’indice proche · Y</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.pickup, props.bindings)}</kbd><span>Transmettre un signal à portée · LB</span></p>
          {childhoodRoute && <>
            <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.light, props.bindings)}</kbd><span>Préparer le repère de bifurcation · X</span></p>
            <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.throw, props.bindings)}</kbd><span>Changer de voie à la bifurcation · RB</span></p>
          </>}
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.dodge, props.bindings)}</kbd><span>Faire halte et attendre · B</span></p>
        </div> : <div className={styles.commandList}>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(NURSERY_CONTROL_ACTIONS.right, props.bindings)}</kbd><span>Déplacement · stick ou croix</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.light, props.bindings)}</kbd><span>Poing · X</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.blade, props.bindings)}</kbd><span>Lame ramassée · Y</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.dodge, props.bindings)}</kbd><span>Esquive · B</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.throw, props.bindings)}</kbd><span>Projection au contact · RB</span></p>
          <p><kbd>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.pickup, props.bindings)}</kbd><span>Ramasser la lame proche · LB</span></p>
        </div>}
        <label className={styles.option}><input type="checkbox" checked={pressReady} onChange={changeReadyMode} />Prêt par une pression, sans maintien</label>
        <button type="button" onClick={resume} disabled={props.externallyPaused}>Reprendre le prologue</button>
        <button type="button" onClick={() => void exit()}>Enregistrer et revenir au menu</button>
      </div></div>}
    </div>
    {birthPending && bank && !effectivePaused && <div className={styles.cohort} data-birth-prelude-v1>
      <div><h2>Quelques saisons plus tard · {birthProfile?.guide}</h2>
        <p role="status">{birthView?.complete && childhoodProgress ? `${birthProfile?.guide} reconnaît les gestes de ce premier passage. Deux sorties du foyer restent à parcourir et à rapporter avant de rejoindre la cohorte interclans.` : birthView?.message ?? "Ce parcours ne correspond pas à l’origine de la chronique. Le point de reprise reste conservé."}</p>
        {birthView?.choice !== null && birthView?.choice !== undefined && !birthView.complete && birthProfile &&
          <p className={styles.cohortReply}>Repère {birthView.step + 1} : {birthProfile.approaches[birthView.choice].gestures[birthView.step]}.</p>}
      </div>
      <div className={styles.cohortControls}>
        {birthView?.choice === null && birthProfile && birthProfile.approaches.map((approach, index) =>
          <button type="button" key={approach.label} data-birth-choice={index} onClick={() => birthAct(index === 0 ? "choose-a" : "choose-b")}>{approach.label}</button>)}
        {birthView?.choice !== null && birthView && !birthView.complete && <>
          <button type="button" data-birth-move="left" disabled={birthView.x === 0 || !!birthProfile && !!birthMovementBlockV2(birthProfile, birthView, "left")} onClick={() => birthAct("left")}>←</button>
          <button type="button" data-birth-move="right" disabled={birthView.x === 8 || !!birthProfile && !!birthMovementBlockV2(birthProfile, birthView, "right")} onClick={() => birthAct("right")}>→</button>
          <button type="button" data-birth-act disabled={!birthProfile || birthView.x !== birthProfile.approaches[birthView.choice].stations[birthView.step]} onClick={() => birthAct("act")}>Accomplir le geste au repère</button>
          {birthProfile?.clan && <>
            <button type="button" data-birth-prepare disabled={birthView.prepared || birthView.x !== birthProfile.clan.featureX}
              onClick={() => birthAct("prepare")}>{birthProfile.clan.preparation}</button>
            <button type="button" data-birth-wait onClick={() => birthAct("wait")}>Observer et attendre</button>
          </>}
        </>}
        {birthView?.complete && <button type="button" data-birth-continue onClick={() => birthAct("continue")}>{childhoodProgress ? 'Poursuivre les sorties du foyer' : 'Rejoindre la nurserie'}</button>}
      </div>
      {birthProfile?.clan && birthView && !birthView.complete && <p className={styles.birthTerrain} role="status" data-birth-terrain>
        {birthMovementBlockV2(birthProfile, birthView, "right") ?? birthMovementBlockV2(birthProfile, birthView, "left") ??
          (birthView.prepared ? birthProfile.clan.prepared : `Appui marqué : ${birthProfile.clan.preparation}.`)}
        {birthProfile.clan.timed && ` ${birthProfile.clan.cycle[birthView.weatherPhase ?? 0]}.`}
      </p>}
      <p className={styles.cohortKeys}>Une pression par appui · {controlActionShortcut(NURSERY_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(NURSERY_CONTROL_ACTIONS.right, props.bindings)} ou stick · Entrée / A : premier choix et geste · touche Lame / Y : second choix{birthProfile?.clan && " puis préparer le passage · Esquive / B : observer et attendre"}.</p>
    </div>}
    {childhoodPending && bank && !effectivePaused && childhoodView && childhoodScene && birthProgress?.version === 2 && <div className={styles.cohort} data-childhood-chapters-v3={childhoodScene.id} data-childhood-routes-v5={Boolean(childhoodView.fieldV5)}>
      <div>
        <p className={styles.storyChapter}>Sortie {childhoodView.chapter + 1} sur 2 · {birthProfile?.clan?.name}</p>
        <h2>{childhoodScene.title}</h2><p role="status" data-childhood-message>{childhoodView.message}</p>
        {childhoodView.phase === 'field' && <p className={styles.cohortReply}>Repère {childhoodView.task + 1} : {childhoodScene.tasks[childhoodView.task]?.label}.</p>}
        {childhoodView.phase === 'return' && <p className={styles.cohortReply}>Retour à l’appui du guide{childhoodScene.ally ? ` avec ${childhoodScene.ally}` : ''}. Le compte rendu reste à accomplir.</p>}
      </div>
      <div className={styles.cohortControls}>
        {childhoodView.phase === 'briefing' && <button type="button" data-childhood-command="begin" onClick={() => childhoodAct('begin')}>Partir depuis la halte</button>}
        {['field', 'return'].includes(childhoodView.phase) && <>
          <button type="button" data-childhood-command="left" aria-label="Appui de gauche" disabled={!!childhoodMoveBlockV3(birthProgress.identity, childhoodView, 'left')} onClick={() => childhoodAct('left')}>←</button>
          <button type="button" data-childhood-command="right" aria-label="Appui de droite" disabled={!!childhoodMoveBlockV3(birthProgress.identity, childhoodView, 'right')} onClick={() => childhoodAct('right')}>→</button>
          {childhoodView.phase === 'field' && <button type="button" data-childhood-command="act" disabled={!!childhoodActionBlockV3(birthProgress.identity, childhoodView)} onClick={() => childhoodAct('act')}>{childhoodScene.tasks[childhoodView.task]?.label}</button>}
          {childhoodView.phase === 'field' && childhoodScene.tasks[childhoodView.task]?.kind === 'inspect' && <button type="button" data-childhood-command="observe" disabled={!childhoodCommandAllowedV3(birthProgress.identity, childhoodView, 'observe')} onClick={() => childhoodAct('observe')}>Observer l’indice proche</button>}
          {(childhoodScene.mode === 'relay' || childhoodScene.mode === 'escort') && <button type="button" data-childhood-command="signal" disabled={!childhoodCommandAllowedV3(birthProgress.identity, childhoodView, 'signal')} onClick={() => childhoodAct('signal')}>Transmettre le signal</button>}
          <button type="button" data-childhood-command="wait" onClick={() => childhoodAct('wait')}>{childhoodView.carrying ? 'Faire halte et reprendre souffle' : 'Observer et attendre'}</button>
          {childhoodView.phase === 'return' && <button type="button" data-childhood-command="report" disabled={!childhoodCanReportV3(childhoodView)} onClick={() => childhoodAct('report')}>Rendre compte au guide</button>}
        </>}
        {childhoodView.phase === 'debrief' && <button type="button" data-childhood-command="continue" onClick={() => childhoodAct('continue')}>{childhoodView.chapter === 0 ? 'Découvrir la seconde sortie' : 'Rejoindre la cohorte interclans'}</button>}
      </div>
      {childhoodRoute && ['field', 'return'].includes(childhoodView.phase) && <div className={styles.childhoodRoutes} data-childhood-route-status>
        <p><strong>{childhoodView.fieldV5?.lane ? childhoodRoute.alternate : childhoodRoute.main}</strong> · les deux voies se rejoignent aux repères de bifurcation.</p>
        <p>{childhoodForkBitV5(childhoodView.x) ? childhoodChangeRouteBlockV5(childhoodScene, childhoodView) ?? 'Les deux voies se rejoignent ici. Tu peux choisir ton passage.' : childhoodRoute.advice}</p>
        {childhoodForkBitV5(childhoodView.x) !== 0 && <div className={styles.childhoodRouteButtons}>
          <button type="button" data-childhood-command="prepare-route" disabled={!!childhoodPrepareBlockV5(childhoodScene, childhoodView)} onClick={() => childhoodAct('prepare-route')}>{childhoodRoute.preparation}</button>
          <button type="button" data-childhood-command="change-route" disabled={!!childhoodChangeRouteBlockV5(childhoodScene, childhoodView)} onClick={() => childhoodAct('change-route')}>Rejoindre {childhoodView.fieldV5?.lane ? childhoodRoute.main.toLocaleLowerCase('fr') : childhoodRoute.alternate.toLocaleLowerCase('fr')}</button>
        </div>}
      </div>}
      {['field', 'return'].includes(childhoodView.phase) && <p className={styles.birthTerrain} data-childhood-terrain>
        {childhoodView.phase === 'field' ? childhoodActionBlockV3(birthProgress.identity, childhoodView) ?? 'Le geste est possible depuis cet appui.' : childhoodCanReportV3(childhoodView) ? 'Le guide peut maintenant recevoir le retour.' : 'Le retour doit être parcouru avant son compte rendu.'}
        {' '}{childhoodScene.weather[childhoodView.weather]}{childhoodView.carrying && ` · Charge confiée : souffle ${childhoodView.stamina}/5.`}
      </p>}
      <p className={styles.cohortKeys}>Une pression par appui · Entrée / A : agir, partir ou rendre compte · {controlActionShortcut(NURSERY_CONTROL_ACTIONS.blade, props.bindings)} / Y : observer · {controlActionShortcut(NURSERY_CONTROL_ACTIONS.pickup, props.bindings)} / LB : signal · {controlActionShortcut(NURSERY_CONTROL_ACTIONS.dodge, props.bindings)} / B : halte.</p>
      {childhoodRoute && <p className={styles.cohortKeys}>{controlActionShortcut(NURSERY_CONTROL_ACTIONS.light, props.bindings)} / X : préparer le repère · {controlActionShortcut(NURSERY_CONTROL_ACTIONS.throw, props.bindings)} / RB : changer de voie à la bifurcation.</p>}
    </div>}
    {opening && bank && !effectivePaused && <div className={styles.cohort} data-nursery-opening-panel>
      <div>
        <h2>Pourquoi nous combattons</h2>
        <p role="status">{opening.prompt}</p>
        {opening.assisted && <p className={styles.cohortReply}>Saar a dû intervenir. L’exercice de reprise est réussi.</p>}
      </div>
      <div className={styles.cohortControls}>
        {touchButton("left", "←", "Marcher vers la gauche")}
        {touchButton("right", "→", "Marcher vers la droite")}
        <button type="button" data-nursery-action="confirm" data-nursery-opening-interact disabled={!opening.action}
          onClick={() => { pulseTouch("confirm"); canvasRef.current?.focus(); }}>{opening.action ?? "À portée au bon moment"}</button>
      </div>
      <p className={styles.cohortKeys}>
        {controlActionShortcut(NURSERY_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(NURSERY_CONTROL_ACTIONS.right, props.bindings)} ou stick · Entrée / A pour agir
      </p>
    </div>}
    {cohort && bank && !effectivePaused && <div className={styles.cohort} data-nursery-cohort-panel>
      <div>
        <h2>Le filet et les visages</h2>
        <p role="status">{cohortStop?.prompt}{cohort.steps === 6 && !cohort.choice && " · Avant de sortir, tu peux revenir auprès de Harek ou de Yena."}</p>
        {cohortReply && <div className={styles.cohortDialogue} aria-live="polite">
          {/* eslint-disable-next-line @next/next/no-img-element -- Native authored game portrait keeps its exact resource and dimensions. */}
          {namedInterlocutor && <img className={styles.cohortPortrait} src={`/game/portraits/cohorte/${interlocutor.toLowerCase()}.webp`}
            width={64} height={78} alt="" data-cohort-speaker={interlocutor} />}
          <p className={styles.cohortReply}>{cohortReply}</p>
        </div>}
      </div>
      <div className={styles.cohortControls}>
        {touchButton("left", "←", "Marcher vers la gauche")}
        {touchButton("right", "→", "Marcher vers la droite")}
        <button type="button" data-nursery-cohort-interact disabled={!cohortInteraction}
          onClick={() => pulseTouch("confirm")}>{cohortInteraction?.label ?? "Approche-toi d’un repère"}</button>
      </div>
      <p className={styles.cohortKeys}>
        {controlActionShortcut(NURSERY_CONTROL_ACTIONS.left, props.bindings)} / {controlActionShortcut(NURSERY_CONTROL_ACTIONS.right, props.bindings)} ou stick · Entrée / A pour interagir
      </p>
    </div>}
    <p className={styles.srOnly} aria-live="polite">{childhoodPending ? `${childhoodScene?.title}. ${childhoodView?.message}` : birthPending ? `${birthProfile?.title ?? "Premiers gestes"}. ${birthProfile?.birth ?? ""}` : storyCard ? `${storyCard.speaker}. ${storyCard.title}. ${storyCard.text} ${storyCard.objective}` : PHASE_LABELS[phase]}</p>
    {releaseRequired && <p className={styles.release} role="status">Relâchez les commandes pour commencer ou reprendre l’exercice.</p>}
    {(saveError || props.persistenceError) && <div role="alert" className={styles.saveError}><p>{props.persistenceError || saveError}</p>{phase === "complete" && <button type="button" disabled={saving} onClick={() => void submitCompletion()}>Réessayer l’enregistrement</button>}</div>}
    {showTouch && phase === "duel" && !effectivePaused && <div className={styles.touch} aria-label="Commandes tactiles du duel">{TOUCH_ACTIONS.map(([action, label, title]) => touchButton(action, label, title))}</div>}
  </section>;
}
