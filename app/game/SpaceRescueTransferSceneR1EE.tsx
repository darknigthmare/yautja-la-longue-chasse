"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

import { useMemo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import HunterRigPreview from './HunterRigPreview';
import SpaceRescueSafeReturnPanelR1E from './SpaceRescueSafeReturnPanelR1E';
import { HUNTER_RIG_CANVAS } from './hunterRig';
import { controlActionShortcut } from './controlBindingLabels';
import { DEFAULT_CONTROL_BINDINGS, matchesControlAction } from './systems/controlBindings';
import { rescueSortieReturnRequiredR1EB, type RescueSortieReadoutR1EB } from './systems/spaceRescueSortieR1EB';
import {
  RESCUE_WALK_METRICS_R1EE, isRescueWalkObservationR1EE, projectRescueWalkR1EE,
  reachedRescueWalkCheckpointR1EE, rescueWalkCheckpointR1EE, rescueWalkLayoutR1EE, stepRescueWalkR1EE,
  type RescueWalkLayoutR1EE, type RescueWalkSpaceR1EE,
} from './systems/spaceRescueWalkR1EE';
import type { SpaceRoutesActionV159, SpaceRoutesResultV159 } from './systems/spaceRoutesV159';
import type { SaveGame } from './types';
import styles from './SpaceRescueTransferSceneR1EE.module.css';

export interface SpaceRescueTransferSceneR1EEProps {
  save: SaveGame;
  readout: RescueSortieReadoutR1EB;
  suspended?: boolean;
  onAction: (action: SpaceRoutesActionV159) => SpaceRoutesResultV159;
  /** Called only after cancellation at the physically reached hull threshold
   * has been acknowledged by the campaign owner. */
  onReturnToDeck?: () => void;
}

type Direction = 'up' | 'down' | 'left' | 'right';
const freshKeys = (): Record<Direction, boolean> => ({ up: false, down: false, left: false, right: false });
const ACTOR_WIDTH = 124;
const ACTOR_FOOT = ACTOR_WIDTH * HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.width;
const WALL_HEIGHT = 115;
const INTERACTIVE = 'button,input,textarea,select,summary,[contenteditable="true"]';
const labels = ['Sas de ta coque', 'Seuil de la coque', 'Entrée de la liaison', 'Passage étanche', 'Sortie de la liaison', 'Seuil du cotre', 'Cabine du cotre'];

/** Native walking scene, with sparse journal checkpoints. A reload resumes at
 * the last crossed threshold; animation and unconfirmed floor coordinates are
 * intentionally not claimed as durable position. */
export default function SpaceRescueTransferSceneR1EE(props: SpaceRescueTransferSceneR1EEProps) {
  const player = props.readout.player;
  if (!player || player.stage === 'cancelled' || player.stage === 'received') return null;
  const space: RescueWalkSpaceR1EE = player.stage === 'reception' ? 'reception' : 'transfer';
  return <WalkScene key={`${player.actorId}:${space}`} {...props} space={space} />;
}

function WalkScene({ save, readout, suspended = false, onAction, onReturnToDeck, space }:
  SpaceRescueTransferSceneR1EEProps & { space: RescueWalkSpaceR1EE }) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  const player = readout.player!;
  const initial = rescueWalkCheckpointR1EE(space, player.checkpoint)!;
  const titleId = useId(), helpId = useId(), hatchId = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ actor: initial, moving: false, phase: 0 });
  const frameRef = useRef(frame);
  const keys = useRef(freshKeys());
  const checkpointRef = useRef(player.checkpoint);
  const pendingRef = useRef<number | null>(null);
  const failedRef = useRef(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('Marche jusqu’au prochain seuil éclairé. Ta position sera conservée à chaque seuil franchi.');
  const [viewport, setViewport] = useState({ width: 1100, height: 420 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const timers = useRef(new Set<number>());
  const latest = useRef({ readout, suspended, onAction, onReturnToDeck });
  const bindings = save.settings.controlBindings ?? DEFAULT_CONTROL_BINDINGS;
  const bindingsRef = useRef(bindings);
  const baseLayout = rescueWalkLayoutR1EE(space);
  const returnRequired = rescueSortieReturnRequiredR1EB(readout);
  const aboard = space === 'transfer' && player.checkpoint === 6;
  const closed = space === 'transfer' && readout.docking?.phase !== 'open';
  const layout: RescueWalkLayoutR1EE = closed ? {
    ...baseLayout, solids: [...baseLayout.solids,
      { id: 'closed-cutter-door', kind: 'gate', x: 1020, y: 410, width: 34, depth: 180 }],
  } : baseLayout;
  const layoutRef = useRef(layout);
  const blocked = suspended || failed;
  const atHullThreshold = space === 'transfer' && player.checkpoint === 0 &&
    isRescueWalkObservationR1EE('transfer', 0, frame.actor);
  const cutterPost = baseLayout.checkpoints[6];
  const atCutterPost = aboard && !!cutterPost && Math.hypot(frame.actor.x - cutterPost.x, frame.actor.y - cutterPost.y) <= 64;
  const checkpointLabel = space === 'reception'
    ? ['Passerelle du cotre', 'Seuil du hangar', 'Accueil du Clan Ship'][player.checkpoint]
    : labels[player.checkpoint];

  const publish = useCallback((next: typeof frame) => { frameRef.current = next; setFrame(next); }, []);
  const stop = useCallback(() => {
    keys.current = freshKeys();
    if (frameRef.current.moving) publish({ ...frameRef.current, moving: false });
  }, [publish]);

  useLayoutEffect(() => {
    latest.current = { readout, suspended, onAction, onReturnToDeck };
    layoutRef.current = layout;
    bindingsRef.current = bindings;
  });
  useLayoutEffect(() => {
    let restoredFrame: number | undefined;
    if (pendingRef.current === player.checkpoint) pendingRef.current = null;
    else if (checkpointRef.current !== player.checkpoint) {
      // An externally restored campaign resumes its last confirmed threshold.
      const restored = rescueWalkCheckpointR1EE(space, player.checkpoint);
      keys.current = freshKeys();
      if (restored) {
        frameRef.current = { actor: restored, phase: 0, moving: false };
        restoredFrame = requestAnimationFrame(() => publish(frameRef.current));
      }
    }
    checkpointRef.current = player.checkpoint;
    return () => { if (restoredFrame !== undefined) cancelAnimationFrame(restoredFrame); };
  }, [player.checkpoint, publish, space, stop]);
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
        const checkpoint = checkpointRef.current;
        const forwardOnly = rescueSortieReturnRequiredR1EB(host.readout);
        const direction = { x: Number(keys.current.right) - Number(keys.current.left), y: Number(keys.current.down) - Number(keys.current.up) };
        let actor = stepRescueWalkR1EE(layoutRef.current, current.actor, direction, seconds);
        const anchors = layoutRef.current.checkpoints;
        const mustFinishPassage = forwardOnly && space === 'transfer' && checkpoint > 0 && checkpoint < 6;
        const lower = mustFinishPassage || space === 'reception' ? anchors[checkpoint] : anchors[checkpoint - 1];
        const upper = anchors[checkpoint + 1];
        // A threshold must be observed inside its actual passage. An off-axis
        // walk cannot skip it and later claim a distant saved checkpoint.
        const skipsNext = upper && actor.x >= upper.x && !isRescueWalkObservationR1EE(space, checkpoint + 1, actor);
        const skipsPrevious = lower && actor.x <= lower.x && ((forwardOnly || space === 'reception') ||
          !isRescueWalkObservationR1EE(space, checkpoint - 1, actor));
        if (skipsNext || skipsPrevious) actor = stepRescueWalkR1EE(layoutRef.current, current.actor, { x: 0, y: direction.y }, seconds);
        const crossed = reachedRescueWalkCheckpointR1EE(space, checkpoint, current.actor, actor, forwardOnly);
        if (crossed !== null) {
          const observation = { space, x: actor.x, y: actor.y };
          const action: SpaceRoutesActionV159 = space === 'reception'
            ? { kind: 'rescue-sortie', command: 'player-reception-step', observation: { ...observation, space: 'reception' } }
            : { kind: 'rescue-sortie', command: 'player-transfer-step', direction: crossed > checkpoint ? 1 : -1,
              observation: { ...observation, space: 'transfer' } };
          const result = host.onAction(action);
          if (!result.accepted || !result.changed) {
            setMessage(result.message);
            failedRef.current = true; setFailed(true); keys.current = freshKeys();
            const confirmed = rescueWalkCheckpointR1EE(space, checkpoint)!;
            publish({ actor: confirmed, phase: current.phase, moving: false });
            request = requestAnimationFrame(tick); return;
          }
          checkpointRef.current = crossed; pendingRef.current = crossed;
          setMessage(space === 'reception'
            ? crossed === 1 ? 'Le seuil du hangar est enregistré. Continue à pied vers l’accueil.' : 'Ton arrivée au Clan Ship est confirmée.'
            : crossed === 6 ? 'Tu es dans la cabine du cotre. Rejoins le poste éclairé pour préparer le retour.'
              : `Passage enregistré : ${labels[crossed]}. Continue à pied vers le prochain seuil.`);
        }
        const moved = Math.hypot(actor.x - current.actor.x, actor.y - current.actor.y);
        if (moved > 0 || current.moving) publish({ actor, phase: (current.phase + moved / 150) % 1, moving: moved > .001 });
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [publish, space, stop]);

  const command = (action: SpaceRoutesActionV159) => {
    if (blocked) return;
    stop();
    const result = latest.current.onAction(action);
    setMessage(result.accepted ? 'Manœuvre confirmée. Poursuis les indications de l’équipage.' : result.message);
    if (result.accepted && action.kind === 'rescue-sortie' && action.command === 'player-transfer-cancel') onReturnToDeck?.();
  };
  const touch = (direction: Direction, label: string, glyph: string) => {
    const release = (event: PointerEvent<HTMLButtonElement>) => {
      keys.current[direction] = false;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    };
    return <button type="button" className={styles[direction]} aria-label={label} disabled={blocked}
      data-rescue-walk-direction={direction}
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
    : -Math.max(0, Math.min(baseLayout.width - viewport.width / zoom, feet.x - viewport.width / zoom * .45));
  const cameraY = Math.max(0, (viewport.height / zoom - worldHeight) / 2);
  const point = (x: number, y: number) => ({ x, y: WALL_HEIGHT + projectRescueWalkR1EE({ x, y }).y });
  const nextAnchor = baseLayout.checkpoints[Math.min(player.checkpoint + 1, baseLayout.checkpoints.length - 1)];

  return <section ref={rootRef} className={styles.scene} tabIndex={suspended ? -1 : 0}
    aria-labelledby={titleId} aria-describedby={helpId} inert={suspended} aria-hidden={suspended || undefined}
    data-rescue-transfer-scene-r1ee data-rescue-walk-space={space} data-rescue-walk-checkpoint={player.checkpoint}
    data-player-x={frame.actor.x.toFixed(3)} data-player-y={frame.actor.y.toFixed(3)} data-rescue-walk-frozen={failed}
    onBlur={event => { if (!(event.relatedTarget instanceof Element) || !rootRef.current?.contains(event.relatedTarget) || event.relatedTarget.closest(INTERACTIVE)) stop(); }}>
    <header className={styles.heading}>
      <div><p className={styles.eyebrow}>SECOURS / PASSAGE À PIED</p>
        <h2 id={titleId}>{space === 'reception' ? 'Débarquer au Clan Ship' : aboard ? 'À bord du cotre' : 'Rejoindre le cotre par le sas'}</h2></div>
      <span className={styles.saved}>Dernier seuil enregistré : {checkpointLabel}</span>
    </header>
    <p id={helpId} className={styles.help}>{space === 'reception'
      ? 'Le cotre est amarré. Traverse la passerelle à pied pour rejoindre le hangar.'
      : aboard ? 'Tu es dans la cabine. Rejoins le poste éclairé pour fermer la liaison et repartir avec le cotre.'
        : 'Traverse le passage éclairé. Les parois et les équipements délimitent le sol accessible.'}
      {' '}Déplacement : {controlActionShortcut('hunt.moveLeft', bindings)} / {controlActionShortcut('hunt.moveRight', bindings)} et les commandes haut / bas.</p>
    {returnRequired && !aboard && space === 'transfer' && player.checkpoint > 0 &&
      <p className={styles.notice} role="status">La réserve de manœuvres est engagée. Continue à pied vers le cotre ; le sas restera ouvert pendant ton passage.</p>}
    <div ref={viewportRef} className={styles.viewport} onPointerDown={event => {
      if (event.target instanceof Element && !event.target.closest(INTERACTIVE)) rootRef.current?.focus({ preventScroll: true });
    }}>
      <div className={styles.world} style={{ width: baseLayout.width, height: worldHeight,
        transform: `scale(${zoom}) translate(${cameraX}px, ${cameraY}px)` }}>
        <svg className={styles.plan} width={baseLayout.width} height={worldHeight} aria-hidden="true">
          <defs><pattern id={hatchId} width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18 18 0" stroke="#34534e" strokeWidth="1" /></pattern></defs>
          <rect x="24" y={point(0, 24).y} width={baseLayout.width - 48} height={projectRescueWalkR1EE({ x: 0, y: baseLayout.depth - 48 }).y} rx="10" fill="#142e30" stroke="#6e9a87" strokeWidth="2" />
          <path d={`M80 ${point(0, 500).y}H${baseLayout.width - 80}`} stroke="#88c8a9" strokeWidth="3" strokeDasharray="16 14" opacity=".55" />
          {layout.solids.map(solid => <g key={solid.id} data-rescue-walk-solid={solid.id}>
            <rect x={solid.x} y={point(0, solid.y).y} width={solid.width} height={projectRescueWalkR1EE({ x: 0, y: solid.depth }).y}
              fill={solid.kind === 'gate' ? '#b77b45' : solid.kind === 'fixture' ? '#31584d' : '#091b20'} stroke={solid.kind === 'gate' ? '#f0bd83' : '#668577'} strokeWidth="2" />
            {solid.kind === 'wall' && <rect x={solid.x + 2} y={point(0, solid.y).y + 2} width={Math.max(0, solid.width - 4)} height={Math.max(0, projectRescueWalkR1EE({ x: 0, y: solid.depth }).y - 4)} fill={`url(#${hatchId})`} />}
          </g>)}
          {baseLayout.checkpoints.map((anchor, index) => <g key={index} data-rescue-walk-threshold={index} opacity={index === player.checkpoint + 1 || index === player.checkpoint ? 1 : .35}>
            <path d={`M${anchor.x} ${point(0, 440).y}V${point(0, 560).y}`} stroke={index <= player.checkpoint ? '#93d2ae' : '#e5c998'} strokeWidth="5" />
            <circle cx={anchor.x} cy={point(0, 500).y} r="12" fill="#102423" stroke="#c5e1c4" />
            <text x={anchor.x} y={point(0, 500).y + 4} textAnchor="middle" fill="#e6f4de" fontSize="12">{index}</text>
          </g>)}
          <text x="165" y={point(0, 210).y} textAnchor="middle" fill="#bdd5c8" fontSize="20">{space === 'transfer' ? 'TA COQUE' : 'COTRE'}</text>
          <text x={baseLayout.width - 165} y={point(0, 210).y} textAnchor="middle" fill="#bdd5c8" fontSize="20">{space === 'transfer' ? 'COTRE DU CLAN' : 'HANGAR DU CLAN'}</text>
          {space === 'transfer' && <text x="700" y={point(0, 355).y} textAnchor="middle" fill="#adc3b7" fontSize="17">LIAISON ÉTANCHE</text>}
        </svg>
        <div className={styles.destination} aria-hidden="true" style={{ left: nextAnchor.x, top: point(0, nextAnchor.y).y }} />
        <div className={styles.actor} data-rescue-walk-actor data-moving={frame.moving}
          style={{ left: feet.x, top: WALL_HEIGHT + feet.y, zIndex: Math.round(frame.actor.y) }}>
          <span className={styles.shadow} aria-hidden="true" />
          <HunterRigPreview appearance={wornAppearance} armorId={save.loadout.armorId} weaponIds={save.loadout.weaponIds}
            gearIds={save.loadout.gearIds} size={ACTOR_WIDTH} pose={frame.moving && !reducedMotion ? 'run' : 'idle'}
            phase={reducedMotion ? 0 : frame.phase} speed={frame.moving ? RESCUE_WALK_METRICS_R1EE.speed : 0} facing={frame.actor.facing}
            style={{ position: 'absolute', left: -ACTOR_WIDTH / 2, top: -ACTOR_FOOT }} />
          <span className={styles.actorLabel}>TOI</span>
        </div>
      </div>
      {failed && <div className={styles.veil}>Passage non enregistré · position du dernier seuil restaurée</div>}
    </div>
    <div className={styles.controls}>
      <div className={styles.dpad} aria-label="Déplacement tactile dans le sas">
        {touch('up', 'Marcher vers le fond', '↑')}{touch('left', 'Marcher à gauche', '←')}
        {touch('down', 'Marcher vers l’avant', '↓')}{touch('right', 'Marcher à droite', '→')}
      </div>
      <div className={styles.instructions}>
        <strong>{space === 'reception' ? 'Marche vers le hangar →' : aboard ? 'Poste du cotre' : 'Cotre du clan →'}</strong>
        <span>Les directions font marcher le personnage. Le franchissement des seuils s’enregistre automatiquement.</span>
      </div>
      {atHullThreshold && <button type="button" disabled={blocked} data-rescue-transfer-cancel
        onClick={() => command({ kind: 'rescue-sortie', command: 'player-transfer-cancel' })}>Quitter la liaison au sas</button>}
      {failed && <button type="button" disabled={suspended} data-rescue-walk-retry onClick={() => {
        failedRef.current = false; setFailed(false); stop(); rootRef.current?.focus({ preventScroll: true });
        setMessage('Position confirmée retrouvée. Marche de nouveau jusqu’au seuil pour réessayer la sauvegarde.');
      }}>Reprendre depuis le seuil enregistré</button>}
    </div>
    <p className={styles.status} role="status" aria-live="polite">{message}</p>
    {aboard && <SpaceRescueSafeReturnPanelR1E readout={readout} disabled={blocked || !atCutterPost} send={command} />}
    <p className={styles.checkpointNote}>Après un rechargement, tu reprends au dernier seuil enregistré.</p>
  </section>;
}
