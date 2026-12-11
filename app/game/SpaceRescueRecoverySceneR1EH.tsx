"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

import { useMemo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import HunterRigPreview from './HunterRigPreview';
import { HUNTER_RIG_CANVAS } from './hunterRig';
import { controlActionShortcut } from './controlBindingLabels';
import { DEFAULT_CONTROL_BINDINGS, matchesControlAction } from './systems/controlBindings';
import {
  RESCUE_RECOVERY_PRICE_R1EH, nextRescueRecoveryStepR1EH,
  rescueRecoveryWalkReturnRequiredR1EH, rescueRecoveryWalkTargetR1EH,
  type RescueRecoveryReadoutR1EH,
} from './systems/spaceRescueRecoveryR1EH';
import {
  RESCUE_WALK_METRICS_R1EE, isRescueWalkObservationR1EE, projectRescueWalkR1EE,
  rescueWalkCheckpointR1EE, rescueWalkLayoutR1EE, stepRescueWalkR1EE,
  type RescueWalkActorR1EE, type RescueWalkLayoutR1EE, type RescueWalkSpaceR1EE,
} from './systems/spaceRescueWalkR1EE';
import type { SpaceRoutesActionV159, SpaceRoutesResultV159 } from './systems/spaceRoutesV159';
import type { SaveGame } from './types';
import walkStyles from './SpaceRescueTransferSceneR1EE.module.css';
import styles from './SpaceRescueRecoverySceneR1EH.module.css';

export interface RescueRecoveryControlledR1EH {
  readout: RescueRecoveryReadoutR1EH | null;
  refusal?: string | null;
  onAction: (action: SpaceRoutesActionV159) => SpaceRoutesResultV159;
}

export interface SpaceRescueRecoverySceneR1EHProps {
  save: SaveGame;
  readout: RescueRecoveryReadoutR1EH;
  suspended?: boolean;
  onAction: (action: SpaceRoutesActionV159) => SpaceRoutesResultV159;
}

/** Planning never supplies a floor observation. Only ClanShipInterior can
 * begin boarding after the hunter reaches its actual paired threshold. */
export function SpaceRescueRecoveryPreparationR1EH({ controlled, clanMarks, suspended, onApproach }: {
  controlled: RescueRecoveryControlledR1EH;
  clanMarks: number;
  suspended: boolean;
  onApproach: () => void;
}) {
  const titleId = useId();
  const [message, setMessage] = useState('');
  const phase = controlled.readout?.phase;
  const prepared = phase === 'prepared';
  const cancelled = phase === 'cancelled';
  const act = (command: 'reserve' | 'cancel') => {
    if (suspended) return;
    const result = controlled.onAction({ kind: 'rescue-recovery', command });
    setMessage(result.message);
  };
  return <section className={styles.preparation} aria-labelledby={titleId} data-rescue-recovery-preparation>
    <p className={styles.eyebrow}>COTRE / RETOUR VERS TA COQUE</p>
    <h3 id={titleId}>Retrouver ton vaisseau au signal de détresse</h3>
    <p>Le cotre te ramène jusqu’au sas de ta coque. Tu traverses ensuite la liaison à pied ;
      le cotre repart à vide vers le clan. Ta coque conserve ses avaries et sa route.</p>
    {prepared ? <>
      <p><strong>Préparation payée : {RESCUE_RECOVERY_PRICE_R1EH} marques.</strong> Le cotre et son équipage t’attendent au seuil du hangar.</p>
      <div className={styles.actions}>
        <button type="button" disabled={suspended} data-rescue-recovery-approach onClick={onApproach}>Marcher au seuil du cotre</button>
        <button type="button" disabled={suspended} data-rescue-recovery-cancel onClick={() => act('cancel')}>Annuler la préparation sans remboursement</button>
      </div>
      <p>Le guidage fait marcher le chasseur. Confirme l’embarquement une fois arrivé au seuil.</p>
    </> : <>
      {cancelled && <p>La préparation précédente a été annulée. Un nouveau départ exige une nouvelle réservation.</p>}
      <p><strong>{RESCUE_RECOVERY_PRICE_R1EH} marques</strong> pour préparer ce trajet. Solde disponible : <strong>{clanMarks}</strong> marques.</p>
      {controlled.refusal && <p className={styles.notice} role="status">{controlled.refusal}</p>}
      <button type="button" disabled={suspended || !!controlled.refusal || clanMarks < RESCUE_RECOVERY_PRICE_R1EH}
        data-rescue-recovery-reserve onClick={() => act('reserve')}>Préparer mon retour — {RESCUE_RECOVERY_PRICE_R1EH} marques</button>
    </>}
    {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
  </section>;
}

type Direction = 'up' | 'down' | 'left' | 'right';
const freshKeys = (): Record<Direction, boolean> => ({ up: false, down: false, left: false, right: false });
const ACTOR_WIDTH = 124;
const ACTOR_FOOT = ACTOR_WIDTH * HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.width;
const WALL_HEIGHT = 115;
const INTERACTIVE = 'button,input,textarea,select,summary,[contenteditable="true"]';
const transferLabels = ['Sas de ta coque', 'Seuil de la coque', 'Entrée de la liaison', 'Passage étanche', 'Sortie de la liaison', 'Seuil du cotre', 'Cabine du cotre'];
const receptionLabels = ['Cabine du cotre', 'Passerelle du hangar', 'Seuil du Clan Ship'];

export default function SpaceRescueRecoverySceneR1EH(props: SpaceRescueRecoverySceneR1EHProps) {
  const { readout } = props;
  const space = readout.player.space;
  if ((readout.phase === 'clan-passage' || readout.phase === 'source-passage') && space) {
    return <RecoveryWalk key={`${readout.actorId}:${space}`} {...props} space={space} />;
  }
  return <RecoveryFlight {...props} />;
}

function RecoveryFlight({ readout, suspended = false, onAction }: SpaceRescueRecoverySceneR1EHProps) {
  const titleId = useId();
  const [message, setMessage] = useState('');
  const next = nextRescueRecoveryStepR1EH(readout);
  const flight = readout.flight;
  const source = readout.player.location === 'source';
  const position = 50 + 460 * flight.legsFromBase / flight.legsRequired;
  const pilot = flight.pilot;
  const phase = readout.phase === 'to-source' ? 'Rejoindre le signal de ta coque'
    : readout.phase === 'returning-empty' ? 'Le cotre regagne le clan à vide'
      : readout.phase === 'closed-returned' ? 'Retour dans ta coque confirmé' : 'Cotre préparé au hangar';
  const dockingLabels: Record<string, string> = {
    survey: 'Sas à reconnaître', approach: 'Approche du sas', contact: 'Colliers en contact',
    clamped: 'Pinces verrouillées', sealed: 'Joint posé', equalized: 'Pression équilibrée',
    open: 'Trappes ouvertes', clear: 'Liaison dégagée',
  };
  return <section className={styles.flight} aria-labelledby={titleId} inert={suspended}
    data-rescue-recovery-scene data-recovery-phase={readout.phase} data-recovery-player-location={readout.player.location}>
    <p className={styles.eyebrow}>RÉCUPÉRATION / COTRE DU CLAN</p>
    <h2 id={titleId}>{phase}</h2>
    <p>{source ? 'Tu as retrouvé le sas de ta coque. Attends que l’équipage referme la liaison et confirme le retour du cotre.'
      : 'Tu es à bord du cotre. Chaque manœuvre confirme une étape du trajet jusqu’à la même coque.'}</p>
    <svg className={styles.flightView} viewBox="0 0 560 220" role="img"
      aria-label={`Cotre au secteur ${flight.legsFromBase} sur ${flight.legsRequired}. ${source ? 'Le chasseur reste dans sa coque.' : 'Le chasseur est à bord du cotre.'}`}>
      <title>{`Trajet du cotre : secteur ${flight.legsFromBase} sur ${flight.legsRequired}`}</title>
      <rect x="1" y="1" width="558" height="218" rx="12" fill="#0e252a" stroke="#5d8979" />
      <path d="M50 110H510" stroke="#6e9a87" strokeWidth="3" strokeDasharray="8 8" />
      {Array.from({ length: flight.legsRequired + 1 }, (_, index) => <g key={index}>
        <path d={`M${50 + 460 * index / flight.legsRequired} 88v44`} stroke="#a4bcaa" />
        <text x={50 + 460 * index / flight.legsRequired} y="158" fill="#d5e0d1" textAnchor="middle" fontSize="12">{index}</text>
      </g>)}
      <circle cx="50" cy="110" r="17" fill="#31564c" stroke="#c6d9bb" />
      <path d="M492 100H526V122H492Z" fill="#665d43" stroke="#e1cfa0" />
      <g transform={`translate(${position} ${110 - (pilot?.lateral ?? 0) * 22})`} data-recovery-cutter>
        <path d={flight.phase === 'inbound' ? 'M-19 0L17 -10 10 0 17 10Z' : 'M19 0L-17 -10 -10 0 -17 10Z'} fill="#a4dfbf" stroke="#f1f2cf" strokeWidth="2" />
      </g>
      <text x="50" y="190" fill="#dfdbc3" textAnchor="middle" fontSize="13">CLAN</text>
      <text x="488" y="190" fill="#dfdbc3" textAnchor="middle" fontSize="13">TA COQUE</text>
    </svg>
    <dl className={styles.metrics}>
      <div><dt>Ta présence</dt><dd>{source ? 'Sas de ta coque' : 'Cabine du cotre'}</dd></div>
      <div><dt>Carburant du cotre</dt><dd>{flight.fuelRemaining}</dd></div>
      <div><dt>État du cotre</dt><dd>{pilot?.integrityPercent ?? 100} %</dd></div>
      <div><dt>Liaison</dt><dd>{flight.docking ? dockingLabels[flight.docking.phase] ?? 'En préparation' : 'Pas encore établie'}</dd></div>
    </dl>
    {next && <button type="button" disabled={suspended} data-rescue-recovery-flight-step onClick={() => {
      if (suspended) return;
      const result = onAction({ kind: 'rescue-recovery', command: 'flight-step' });
      setMessage(result.message);
    }}>{next.label}</button>}
    {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
    <p className={styles.note}>Le voyage et les avaries de ta coque sont conservés. Le cotre ne la remorque pas.</p>
  </section>;
}

/** Same floor and swept collision engine as E. H owns only its observed
 * reverse passage and never gives the flight planner authority to walk. */
function RecoveryWalk({ save, readout, suspended = false, onAction, space }:
  SpaceRescueRecoverySceneR1EHProps & { space: RescueWalkSpaceR1EE }) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  const checkpoint = readout.player.checkpoint;
  const initial: RescueWalkActorR1EE = { ...rescueWalkCheckpointR1EE(space, checkpoint)!, facing: -1 };
  const titleId = useId(), helpId = useId(), hatchId = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ actor: initial, moving: false, phase: 0 });
  const frameRef = useRef(frame);
  const keys = useRef(freshKeys());
  const checkpointRef = useRef(checkpoint);
  const pendingRef = useRef<number | null>(null);
  const failedRef = useRef(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState(space === 'reception' && rescueRecoveryWalkReturnRequiredR1EH(readout)
    ? 'Regagne le seuil du clan à droite pour annuler avant le départ.'
    : 'Marche vers la gauche jusqu’au prochain seuil éclairé.');
  const [viewport, setViewport] = useState({ width: 1100, height: 420 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const timers = useRef(new Set<number>());
  const latest = useRef({ readout, suspended, onAction });
  const bindings = save.settings.controlBindings ?? DEFAULT_CONTROL_BINDINGS;
  const bindingsRef = useRef(bindings);
  const baseLayout = rescueWalkLayoutR1EE(space);
  const closed = space === 'transfer' && readout.flight.docking?.phase !== 'open';
  const layout: RescueWalkLayoutR1EE = closed ? {
    ...baseLayout, solids: [...baseLayout.solids,
      { id: 'closed-cutter-door', kind: 'gate', x: 1020, y: 410, width: 34, depth: 180 }],
  } : baseLayout;
  const layoutRef = useRef(layout);
  const blocked = suspended || failed;
  const atSource = space === 'transfer' && checkpoint === 0 && isRescueWalkObservationR1EE(space, 0, frame.actor);
  const atClan = space === 'reception' && checkpoint === 2 && isRescueWalkObservationR1EE(space, 2, frame.actor);
  const atCutter = space === 'reception' && checkpoint === 0 && isRescueWalkObservationR1EE(space, 0, frame.actor);
  const returnRequired = rescueRecoveryWalkReturnRequiredR1EH(readout);
  const walkTarget = rescueRecoveryWalkTargetR1EH(readout);
  const nextFlight = nextRescueRecoveryStepR1EH(readout);
  const labels = space === 'transfer' ? transferLabels : receptionLabels;

  const publish = useCallback((next: typeof frame) => { frameRef.current = next; setFrame(next); }, []);
  const stop = useCallback(() => {
    keys.current = freshKeys();
    if (frameRef.current.moving) publish({ ...frameRef.current, moving: false });
  }, [publish]);

  useLayoutEffect(() => {
    latest.current = { readout, suspended, onAction };
    layoutRef.current = layout;
    bindingsRef.current = bindings;
  });
  useLayoutEffect(() => {
    let restoredFrame: number | undefined;
    if (pendingRef.current === checkpoint) pendingRef.current = null;
    else if (checkpointRef.current !== checkpoint) {
      const restored = rescueWalkCheckpointR1EE(space, checkpoint);
      keys.current = freshKeys();
      if (restored) {
        frameRef.current = { actor: restored, phase: 0, moving: false };
        restoredFrame = requestAnimationFrame(() => publish(frameRef.current));
      }
    }
    checkpointRef.current = checkpoint;
    return () => { if (restoredFrame !== undefined) cancelAnimationFrame(restoredFrame); };
  }, [checkpoint, publish, space]);
  useLayoutEffect(() => {
    stop();
    if (!suspended) rootRef.current?.focus({ preventScroll: true });
  }, [space, stop, suspended]);
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const resize = () => {
      const box = element.getBoundingClientRect();
      setViewport(before => before.width === box.width && before.height === box.height ? before : { width: box.width, height: box.height });
    };
    resize();
    const observer = new ResizeObserver(resize); observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const handle = (event: KeyboardEvent, held: boolean) => {
      if (held && (latest.current.suspended || failedRef.current || document.hidden || event.defaultPrevented ||
          event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.isComposing ||
          !rootRef.current?.contains(document.activeElement))) return;
      if (held && event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
      const actions = [['hunt.moveLeft', 'left'], ['hunt.moveRight', 'right'], ['hunt.moveUp', 'up'], ['hunt.moveDown', 'down']] as const;
      const direction = actions.find(([action]) => matchesControlAction(action, event, bindingsRef.current))?.[1];
      if (!direction) return;
      keys.current[direction] = held;
      if (rootRef.current?.contains(document.activeElement)) { event.preventDefault(); event.stopPropagation(); }
    };
    const down = (event: KeyboardEvent) => handle(event, true), up = (event: KeyboardEvent) => handle(event, false);
    const visibility = () => { if (document.hidden) stop(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    window.addEventListener('blur', stop); window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', visibility);
    const activeTimers = timers.current;
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('blur', stop); window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', visibility);
      for (const timer of activeTimers) window.clearTimeout(timer);
      activeTimers.clear(); keys.current = freshKeys();
    };
  }, [stop]);
  useEffect(() => {
    let request = 0, previous = 0;
    const tick = (time: number) => {
      const seconds = previous ? Math.min((time - previous) / 1000, RESCUE_WALK_METRICS_R1EE.maxFrameSeconds) : 0;
      previous = time;
      const host = latest.current;
      const focus = document.activeElement;
      const active = !host.suspended && !failedRef.current && !document.hidden && document.hasFocus() &&
        !!rootRef.current?.contains(focus) && !(focus instanceof Element && focus.closest(INTERACTIVE));
      const current = frameRef.current;
      if (!active) {
        if (current.moving) stop();
      } else {
        const confirmed = checkpointRef.current;
        const direction = { x: Number(keys.current.right) - Number(keys.current.left), y: Number(keys.current.down) - Number(keys.current.up) };
        let actor = stepRescueWalkR1EE(layoutRef.current, current.actor, direction, seconds);
        const anchors = layoutRef.current.checkpoints;
        const mustFinish = rescueRecoveryWalkReturnRequiredR1EH(host.readout);
        const onlyForward = mustFinish && space === 'reception';
        const onlyBackward = mustFinish && space === 'transfer';
        const lower = anchors[confirmed - 1], upper = anchors[confirmed + 1];
        const skipsLower = onlyForward ? actor.x < anchors[confirmed].x : lower && actor.x <= lower.x && !isRescueWalkObservationR1EE(space, confirmed - 1, actor);
        const skipsUpper = onlyBackward ? actor.x > anchors[confirmed].x : upper && actor.x >= upper.x && !isRescueWalkObservationR1EE(space, confirmed + 1, actor);
        if (skipsLower || skipsUpper) actor = stepRescueWalkR1EE(layoutRef.current, current.actor, { x: 0, y: direction.y }, seconds);
        const crossed = lower && current.actor.x > lower.x && actor.x <= lower.x && isRescueWalkObservationR1EE(space, confirmed - 1, actor)
          ? confirmed - 1 : upper && current.actor.x < upper.x && actor.x >= upper.x && isRescueWalkObservationR1EE(space, confirmed + 1, actor)
            ? confirmed + 1 : null;
        if (crossed !== null) {
          const result = host.onAction({ kind: 'rescue-recovery', command: 'walk', direction: crossed > confirmed ? 1 : -1,
            observation: { space, x: actor.x, y: actor.y } });
          if (!result.accepted || !result.changed) {
            setMessage(result.message);
            failedRef.current = true; setFailed(true); keys.current = freshKeys();
            publish({ actor: rescueWalkCheckpointR1EE(space, confirmed)!, phase: current.phase, moving: false });
            request = requestAnimationFrame(tick); return;
          }
          checkpointRef.current = crossed; pendingRef.current = crossed;
          // A terminal threshold needs an explicit confirmation. Stop at the
          // actual observed feet so a held key cannot immediately carry the
          // hunter outside its narrow interaction envelope.
          if (crossed === 0 || space === 'reception' && crossed === 2) keys.current = freshKeys();
          setMessage(crossed === 0 ? space === 'transfer' ? 'Tu as atteint le sas de ta coque. Confirme ton retour depuis ce seuil.'
            : 'Tu es à bord du cotre. Le trajet vers ta coque peut commencer.' : `Seuil enregistré : ${labels[crossed]}.`);
        }
        const moved = Math.hypot(actor.x - current.actor.x, actor.y - current.actor.y);
        if (moved > 0 || current.moving) publish({ actor, phase: (current.phase + moved / 150) % 1, moving: moved > .001 });
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [labels, publish, space, stop]);

  const command = (command: 'confirm-source' | 'cancel' | 'flight-step') => {
    if (blocked || command === 'confirm-source' && !atSource || command === 'cancel' && !atClan || command === 'flight-step' && !atCutter) return;
    stop();
    const result = latest.current.onAction({ kind: 'rescue-recovery', command });
    setMessage(result.message);
  };
  const touch = (direction: Direction, label: string, glyph: string) => {
    const release = (event: PointerEvent<HTMLButtonElement>) => {
      keys.current[direction] = false;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    };
    return <button type="button" className={walkStyles[direction]} aria-label={label} disabled={blocked}
      data-recovery-walk-direction={direction}
      onPointerDown={event => {
        if (event.button !== 0 || blocked) return;
        event.preventDefault(); stop(); rootRef.current?.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId); keys.current[direction] = true;
      }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={() => { keys.current[direction] = false; }}
      onClick={event => {
        if (event.detail !== 0 || blocked) return;
        stop(); rootRef.current?.focus({ preventScroll: true }); keys.current[direction] = true;
        const timer = window.setTimeout(() => { keys.current[direction] = false; timers.current.delete(timer); }, 160);
        timers.current.add(timer);
      }}>{glyph}</button>;
  };

  const worldHeight = WALL_HEIGHT + projectRescueWalkR1EE({ x: 0, y: baseLayout.depth }).y + 40;
  const zoom = Math.min(viewport.height / worldHeight, Math.max(.72, viewport.width / baseLayout.width));
  const feet = projectRescueWalkR1EE(frame.actor);
  const cameraX = baseLayout.width * zoom <= viewport.width ? (viewport.width / zoom - baseLayout.width) / 2
    : -Math.max(0, Math.min(baseLayout.width - viewport.width / zoom, feet.x - viewport.width / zoom * .55));
  const cameraY = Math.max(0, (viewport.height / zoom - worldHeight) / 2);
  const point = (x: number, y: number) => ({ x, y: WALL_HEIGHT + projectRescueWalkR1EE({ x, y }).y });
  const nextAnchor = baseLayout.checkpoints[walkTarget?.checkpoint ?? checkpoint];

  return <section ref={rootRef} className={walkStyles.scene} tabIndex={suspended ? -1 : 0}
    aria-labelledby={titleId} aria-describedby={helpId} inert={suspended} aria-hidden={suspended || undefined}
    data-rescue-recovery-scene data-recovery-phase={readout.phase} data-recovery-walk-space={space} data-recovery-walk-checkpoint={checkpoint}
    data-player-x={frame.actor.x.toFixed(3)} data-player-y={frame.actor.y.toFixed(3)} data-recovery-walk-frozen={failed}
    onBlur={event => { if (!(event.relatedTarget instanceof Element) || !rootRef.current?.contains(event.relatedTarget) || event.relatedTarget.closest(INTERACTIVE)) stop(); }}>
    <header className={walkStyles.heading}>
      <div><p className={walkStyles.eyebrow}>RÉCUPÉRATION / PASSAGE À PIED</p>
        <h2 id={titleId}>{space === 'reception' ? returnRequired ? 'Revenir au seuil du clan' : 'Embarquer depuis le hangar' : 'Regagner ta coque par le sas'}</h2></div>
      <span className={walkStyles.saved}>Dernier seuil enregistré : {labels[checkpoint]}</span>
    </header>
    <p id={helpId} className={walkStyles.help}>{space === 'reception'
      ? returnRequired ? 'Reviens à droite jusqu’au seuil du clan. Tu pourras y annuler cette préparation.'
        : 'Traverse la passerelle vers la gauche pour monter à bord du cotre.'
      : 'Le cotre tient le sas ouvert. Traverse la liaison vers la gauche pour retrouver ta coque.'}
      {' '}Déplacement : {controlActionShortcut('hunt.moveLeft', bindings)} / {controlActionShortcut('hunt.moveRight', bindings)} et les commandes haut / bas.</p>
    {returnRequired && <p className={walkStyles.notice} role="status">{space === 'reception'
      ? 'La limite de déplacement de cette préparation est atteinte. Regagne le seuil du clan à droite pour annuler avant le départ.'
      : 'La réserve de passage est engagée. Continue à gauche vers ta coque ; le cotre maintient le sas ouvert.'}</p>}
    <div ref={viewportRef} className={walkStyles.viewport} onPointerDown={event => {
      if (event.target instanceof Element && !event.target.closest(INTERACTIVE)) rootRef.current?.focus({ preventScroll: true });
    }}>
      <div className={walkStyles.world} style={{ width: baseLayout.width, height: worldHeight,
        transform: `scale(${zoom}) translate(${cameraX}px, ${cameraY}px)` }}>
        <svg className={walkStyles.plan} width={baseLayout.width} height={worldHeight} aria-hidden="true">
          <defs><pattern id={hatchId} width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18 18 0" stroke="#34534e" strokeWidth="1" /></pattern></defs>
          <rect x="24" y={point(0, 24).y} width={baseLayout.width - 48} height={projectRescueWalkR1EE({ x: 0, y: baseLayout.depth - 48 }).y} rx="10" fill="#142e30" stroke="#6e9a87" strokeWidth="2" />
          <path d={`M80 ${point(0, 500).y}H${baseLayout.width - 80}`} stroke="#88c8a9" strokeWidth="3" strokeDasharray="16 14" opacity=".55" />
          {layout.solids.map(solid => <g key={solid.id} data-recovery-walk-solid={solid.id}>
            <rect x={solid.x} y={point(0, solid.y).y} width={solid.width} height={projectRescueWalkR1EE({ x: 0, y: solid.depth }).y}
              fill={solid.kind === 'gate' ? '#b77b45' : solid.kind === 'fixture' ? '#31584d' : '#091b20'} stroke={solid.kind === 'gate' ? '#f0bd83' : '#668577'} strokeWidth="2" />
            {solid.kind === 'wall' && <rect x={solid.x + 2} y={point(0, solid.y).y + 2} width={Math.max(0, solid.width - 4)} height={Math.max(0, projectRescueWalkR1EE({ x: 0, y: solid.depth }).y - 4)} fill={`url(#${hatchId})`} />}
          </g>)}
          {baseLayout.checkpoints.map((anchor, index) => <g key={index} data-recovery-walk-threshold={index} opacity={index === walkTarget?.checkpoint || index === checkpoint ? 1 : .35}>
            <path d={`M${anchor.x} ${point(0, 440).y}V${point(0, 560).y}`} stroke={index >= checkpoint ? '#93d2ae' : '#e5c998'} strokeWidth="5" />
            <circle cx={anchor.x} cy={point(0, 500).y} r="12" fill="#102423" stroke="#c5e1c4" />
            <text x={anchor.x} y={point(0, 500).y + 4} textAnchor="middle" fill="#e6f4de" fontSize="12">{index}</text>
          </g>)}
          <text x="165" y={point(0, 210).y} textAnchor="middle" fill="#bdd5c8" fontSize="20">{space === 'transfer' ? 'TA COQUE' : 'COTRE'}</text>
          <text x={baseLayout.width - 165} y={point(0, 210).y} textAnchor="middle" fill="#bdd5c8" fontSize="20">{space === 'transfer' ? 'COTRE DU CLAN' : 'HANGAR DU CLAN'}</text>
          {space === 'transfer' && <text x="700" y={point(0, 355).y} textAnchor="middle" fill="#adc3b7" fontSize="17">LIAISON ÉTANCHE</text>}
        </svg>
        <div className={walkStyles.destination} aria-hidden="true" style={{ left: nextAnchor.x, top: point(0, nextAnchor.y).y }} />
        <div className={walkStyles.actor} data-recovery-walk-actor data-moving={frame.moving}
          style={{ left: feet.x, top: WALL_HEIGHT + feet.y, zIndex: Math.round(frame.actor.y) }}>
          <span className={walkStyles.shadow} aria-hidden="true" />
          <HunterRigPreview appearance={wornAppearance} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
            gearIds={save.loadout.gearIds} size={ACTOR_WIDTH} pose={frame.moving && !reducedMotion ? 'run' : 'idle'}
            phase={reducedMotion ? 0 : frame.phase} speed={frame.moving ? RESCUE_WALK_METRICS_R1EE.speed : 0} facing={frame.actor.facing}
            style={{ position: 'absolute', left: -ACTOR_WIDTH / 2, top: -ACTOR_FOOT }} />
          <span className={walkStyles.actorLabel}>TOI</span>
        </div>
      </div>
      {failed && <div className={walkStyles.veil}>Passage non enregistré · position du dernier seuil restaurée</div>}
    </div>
    <div className={walkStyles.controls}>
      <div className={walkStyles.dpad} aria-label="Déplacement tactile dans la liaison">
        {touch('up', 'Marcher vers le fond', '↑')}{touch('left', 'Marcher à gauche', '←')}
        {touch('down', 'Marcher vers l’avant', '↓')}{touch('right', 'Marcher à droite', '→')}
      </div>
      <div className={walkStyles.instructions}>
        <strong>{space === 'reception' ? returnRequired ? 'Seuil du Clan Ship →' : '← Cabine du cotre' : '← Sas de ta coque'}</strong>
        <span>Marche jusqu’aux seuils éclairés. Chaque franchissement confirmé conserve ta progression.</span>
      </div>
      {atClan && <button type="button" disabled={blocked} data-rescue-recovery-cancel onClick={() => command('cancel')}>Rester au clan — annuler sans remboursement</button>}
      {atSource && <button type="button" disabled={blocked} data-rescue-recovery-confirm-source onClick={() => command('confirm-source')}>Confirmer mon retour dans la coque</button>}
      {atCutter && nextFlight && <button type="button" disabled={blocked} data-rescue-recovery-flight-step onClick={() => command('flight-step')}>{nextFlight.label}</button>}
      {failed && <button type="button" disabled={suspended} data-recovery-walk-retry onClick={() => {
        failedRef.current = false; setFailed(false); stop(); rootRef.current?.focus({ preventScroll: true });
        setMessage('Position confirmée retrouvée. Marche de nouveau jusqu’au seuil pour réessayer la sauvegarde.');
      }}>Reprendre depuis le seuil enregistré</button>}
    </div>
    <p className={walkStyles.status} role="status" aria-live="polite">{message}</p>
    <p className={walkStyles.checkpointNote}>Après un rechargement, tu reprends au dernier seuil enregistré.</p>
  </section>;
}
