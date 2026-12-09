'use client';

/* eslint-disable @next/next/no-img-element -- existing measured companion artwork */
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react';
import HunterRigPreview from './HunterRigPreview';
import HomeworldNpcSpriteV84 from './HomeworldNpcSpriteV84';
import { COMPANION_PILOT_ART } from './companionPilotArt';
import { CLAN_SHIP_CREW_ART_ROLES, clanShipCrewArtIdentity } from './clanShipCrew';
import { HUNTER_RIG_CANVAS } from './hunterRig';
import type { HunterAppearance } from './types';
import { acolyteAppearanceV1, acolyteLoadoutV1, acolyteProfileV1, type AcolyteCandidateIdV1 } from './systems/acolyteProfilesV1';
import {
  CADET_SPARRING_V24_WIDTH, CADET_SPARRING_V24_HEIGHT, CADET_SPARRING_V24_TICK_HZ,
  CADET_SPARRING_V24_MAX_TICKS, CADET_SPARRING_V24_MAX_SEGMENTS, CADET_SPARRING_V24_PLAYER_RADIUS,
  createCadetSparringV24, stepCadetSparringV24, cadetSparringSceneV24,
  type CadetSparringFrameV24, type CadetSparringInputV24,
} from './systems/cadetSparringV24';
import { cadetSparringMentorV25, cadetSparringCoachingV25,
  type CadetSparringMentorIdV25 } from './systems/cadetMentorsV25';
import styles from './CadetSparringArenaV24.module.css';

export interface CadetSparringArenaV24Props {
  cadetId: AcolyteCandidateIdV1;
  sessionRevision: number;
  mentorId?: CadetSparringMentorIdV25;
  enabled: boolean;
  appearance?: HunterAppearance;
  onComplete: (tape: CadetSparringFrameV24[]) => boolean;
  onCancel: () => boolean;
}

type Control = 'left' | 'right' | 'up' | 'down' | 'action';
const CONTROL_KEYS: Readonly<Record<string, Control>> = {
  ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', KeyZ: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'action', KeyE: 'action',
};
const CONTROLS: readonly { control: Control; label: string; glyph: string }[] = [
  { control: 'up', label: 'Avancer', glyph: '↑' },
  { control: 'left', label: 'Aller à gauche', glyph: '←' },
  { control: 'down', label: 'Reculer', glyph: '↓' },
  { control: 'right', label: 'Aller à droite', glyph: '→' },
  { control: 'action', label: 'Scanner, parer ou interagir', glyph: 'Action' },
];
const TICK_MS = 1000 / CADET_SPARRING_V24_TICK_HZ;
const PLAYER_WIDTH = 52;
const LANCE_FENDUE_ART = COMPANION_PILOT_ART['lance-fendue'];
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const reducedMotionSnapshot = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
const reducedMotionServerSnapshot = () => true;
function subscribeReducedMotion(notify: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

/** The host owns the saved session. This component only owns a disposable
 * attempt; a reload restarts it, and only its replayable input tape is offered
 * to the residence transaction. A successful animation is not a saved reward. */
export default function CadetSparringArenaV24(props: CadetSparringArenaV24Props) {
  return <CadetSparringAttemptV24 key={`${props.cadetId}:${props.sessionRevision}:${props.mentorId ?? 'lance-fendue'}`} {...props} />;
}

function CadetSparringAttemptV24({ cadetId, sessionRevision, mentorId = 'lance-fendue', enabled, appearance, onComplete, onCancel }: CadetSparringArenaV24Props) {
  const [view, setView] = useState(() => ({ game: createCadetSparringV24(cadetId), moving: false, facing: 1 as -1 | 1 }));
  const [playing, setPlaying] = useState(false);
  const [lastEnabled, setLastEnabled] = useState(enabled);
  const [notice, setNotice] = useState('Prêt. Lance l’exercice lorsque tu connais les commandes.');
  const [recorded, setRecorded] = useState(false);
  const [inputLimit, setInputLimit] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef(new Map<string, Control>());
  const pendingActionRef = useRef(false);
  const runtimeRef = useRef({ game: createCadetSparringV24(cadetId), tape: [] as CadetSparringFrameV24[], facing: 1 as -1 | 1 });
  const gridId = useId().replaceAll(':', '');
  const hintId = useId();
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, reducedMotionServerSnapshot);
  // An availability transition must require a deliberate resume. Adjusting
  // this local state during render prevents even one resumed simulation tick
  // if the host disables and subsequently enables the station.
  if (lastEnabled !== enabled) {
    setLastEnabled(enabled);
    if (!enabled) setPlaying(false);
  }
  const game = view.game;
  const scene = cadetSparringSceneV24(game);
  const running = enabled && playing && game.status === 'running';
  const cadet = acolyteProfileV1(cadetId)!;
  const mentor = cadetSparringMentorV25(mentorId)!;
  const secondsLeft = Math.ceil((CADET_SPARRING_V24_MAX_TICKS - game.tick) / CADET_SPARRING_V24_TICK_HZ);
  const actionLabel = cadetId === 'cadet-cendre' && game.phase === 1 ? 'Parer' : 'Scanner / agir';

  const pause = useCallback((message = 'Exercice en pause. Reprends quand tu es prêt.') => {
    controlsRef.current.clear();
    pendingActionRef.current = false;
    setPlaying(false);
    setNotice(message);
    setView(current => current.moving ? { ...current, moving: false } : current);
  }, []);

  useEffect(() => {
    const blur = () => pause('Pause : la fenêtre a perdu le focus.');
    const visibility = () => { if (document.hidden) pause('Pause : l’exercice attend ton retour.'); };
    window.addEventListener('blur', blur);
    window.addEventListener('pagehide', blur);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('blur', blur);
      window.removeEventListener('pagehide', blur);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [pause]);

  useEffect(() => {
    if (!enabled || !playing) return;
    let frame = 0;
    let last: number | null = null;
    let accumulator = 0;
    const tick = (now: number) => {
      if (document.hidden || !document.hasFocus() || !areaRef.current?.contains(document.activeElement)) {
        pause('Pause : sélectionne Reprendre pour revenir à l’exercice.');
        return;
      }
      if (last === null) last = now;
      const elapsed = now - last;
      last = now;
      // A stalled frame is a pause, never a burst of missed training pulses.
      if (elapsed > 250) {
        pause('Pause : interruption de l’affichage. La tentative est conservée.');
        return;
      }
      accumulator += Math.max(0, elapsed);
      let advanced = false;
      let moving = false;
      const runtime = runtimeRef.current;
      while (accumulator >= TICK_MS && runtime.game.status === 'running') {
        accumulator -= TICK_MS;
        const held = new Set(controlsRef.current.values());
        // Preserve a brief press released between two ticks. A second press
        // following a release must first give the engine its release edge;
        // continuously holding Action never queues additional presses.
        const queuedAction = pendingActionRef.current;
        const action = queuedAction && runtime.game.actionDown ? false : queuedAction || held.has('action');
        if (queuedAction && !runtime.game.actionDown) pendingActionRef.current = false;
        const input: CadetSparringInputV24 = {
          x: (Number(held.has('right')) - Number(held.has('left'))) as -1 | 0 | 1,
          y: (Number(held.has('down')) - Number(held.has('up'))) as -1 | 0 | 1,
          action,
        };
        const tail = runtime.tape.at(-1);
        const extendsTail = tail && tail.x === input.x && tail.y === input.y && tail.action === input.action;
        if (!extendsTail && runtime.tape.length >= CADET_SPARRING_V24_MAX_SEGMENTS) {
          setInputLimit(true);
          pause('La limite d’entrées de cette tentative est atteinte. Recommence l’exercice.');
          return;
        }
        const before = runtime.game;
        runtime.game = stepCadetSparringV24(before, input);
        if (extendsTail) tail.frames += 1;
        else runtime.tape.push({ ...input, frames: 1 });
        moving = before.player.x !== runtime.game.player.x || before.player.y !== runtime.game.player.y;
        if (before.player.x !== runtime.game.player.x) runtime.facing = runtime.game.player.x > before.player.x ? 1 : -1;
        advanced = true;
      }
      if (advanced) setView({ game: runtime.game, moving, facing: runtime.facing });
      if (runtime.game.status !== 'running') {
        controlsRef.current.clear();
        pendingActionRef.current = false;
        setPlaying(false);
        setNotice(runtime.game.status === 'success'
          ? `Exercice réussi. Fais confirmer le compte rendu par ${mentor.name}.`
          : 'Tentative interrompue. Tu peux recommencer sans consommer la preuve de chasse.');
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const controls = controlsRef.current;
    return () => { cancelAnimationFrame(frame); controls.clear(); pendingActionRef.current = false; };
  }, [enabled, playing, pause, mentor.name]);

  function begin() {
    if (!enabled || inputLimit || runtimeRef.current.game.status !== 'running') return;
    controlsRef.current.clear();
    pendingActionRef.current = false;
    setNotice('Exercice en cours. Un appui bref suffit pour agir.');
    setPlaying(true);
    areaRef.current?.focus({ preventScroll: true });
  }
  function restart() {
    if (recorded) return;
    const initial = createCadetSparringV24(cadetId);
    controlsRef.current.clear();
    pendingActionRef.current = false;
    runtimeRef.current = { game: initial, tape: [], facing: 1 };
    setView({ game: initial, moving: false, facing: 1 });
    setPlaying(false);
    setInputLimit(false);
    setNotice('Nouvelle tentative prête. La même preuve de chasse reste réservée.');
  }
  function record() {
    if (!enabled || recorded || runtimeRef.current.game.status !== 'success') return;
    try {
      if (onComplete(runtimeRef.current.tape.map(row => ({ ...row })))) {
        setRecorded(true);
        setNotice('Compte rendu confirmé et enregistré.');
      } else setNotice('Le compte rendu n’a pas été enregistré. Vérifie le message du dossier puis réessaie.');
    } catch {
      setNotice('L’enregistrement a échoué. La tentative réussie est conservée pour réessayer.');
    }
  }
  function cancel() {
    pause();
    try {
      if (!onCancel()) setNotice('L’annulation n’a pas été enregistrée. Consulte le message du dossier puis réessaie.');
    } catch {
      setNotice('L’annulation a échoué. La preuve reste réservée jusqu’à confirmation.');
    }
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>, pressed: boolean) {
    // Keep host movement/interact listeners out of the training panel.
    event.stopPropagation();
    if (event.code === 'Escape' && pressed) { event.preventDefault(); pause(); return; }
    const control = CONTROL_KEYS[event.code];
    if (!control) return;
    if (event.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(event.code)) return;
    event.preventDefault();
    const source = `key:${event.code}`;
    if (pressed && event.repeat && !controlsRef.current.has(source)) return;
    if (pressed && running) {
      controlsRef.current.set(source, control);
      if (control === 'action' && !event.repeat) pendingActionRef.current = true;
    }
    else controlsRef.current.delete(`key:${event.code}`);
  }
  function pointerDown(event: PointerEvent<HTMLButtonElement>, control: Control) {
    event.preventDefault();
    event.stopPropagation();
    if (!running) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    areaRef.current?.focus({ preventScroll: true });
    controlsRef.current.set(`pointer:${event.pointerId}`, control);
    if (control === 'action') pendingActionRef.current = true;
  }
  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    controlsRef.current.delete(`pointer:${event.pointerId}`);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function controlKey(event: KeyboardEvent<HTMLButtonElement>, control: Control, pressed: boolean) {
    if (!['Space', 'Enter'].includes(event.code)) return;
    event.stopPropagation(); event.preventDefault();
    const source = `button:${control}:${event.code}`;
    if (pressed && event.repeat && !controlsRef.current.has(source)) return;
    if (pressed && running) {
      controlsRef.current.set(source, control);
      if (control === 'action' && !event.repeat) pendingActionRef.current = true;
    }
    else controlsRef.current.delete(source);
  }

  return <section className={styles.panel} data-cadet-sparring-v24={cadetId}
    data-sparring-mentor={mentorId}
    data-sparring-session={sessionRevision} data-sparring-status={game.status}
    data-sparring-paused={running ? 'no' : 'yes'} data-sparring-tick={game.tick} data-sparring-phase={game.phase}
    data-sparring-phase-tick={game.phaseTick}>
    <header className={styles.header}>
      <div className={styles.mentor} aria-hidden="true">
        {mentorId === 'ash-scar'
          ? <span className={styles.mentorAnchor}><HomeworldNpcSpriteV84
            npcId={clanShipCrewArtIdentity('ash-scar')} role={CLAN_SHIP_CREW_ART_ROLES['ash-scar']}
            height={64} facing={-1} /></span>
          : <img src={LANCE_FENDUE_ART.src} alt="" draggable={false} />}
      </div>
      <div><span className={styles.eyebrow}>Cercle d’entraînement</span>
        <h6>{cadet.name} · exercice supervisé</h6>
        <p>{mentor.name} · {mentor.role}</p>
      </div>
    </header>
    <div className={styles.progress}>
      <strong>Étape {game.phase + 1}/3 · {scene.stageTitle}</strong>
      <span>{secondsLeft} s</span>
    </div>
    <p className={styles.instruction}>{scene.instruction}</p>
    <p className={styles.coaching} data-sparring-coaching={mentorId}>
      {cadetSparringCoachingV25(mentorId, cadetId, game.phase)}
    </p>
    <div ref={areaRef} className={styles.controlsArea} tabIndex={0} role="group"
      aria-label={`Arène d’entraînement de ${cadet.name}`} aria-describedby={hintId}
      onKeyDown={event => keyboard(event, true)} onKeyUp={event => keyboard(event, false)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) pause(); }}>
      <div className={styles.arena}>
        <svg viewBox={`0 0 ${CADET_SPARRING_V24_WIDTH} ${CADET_SPARRING_V24_HEIGHT}`}
          className={styles.map} aria-hidden="true">
          <defs><pattern id={gridId} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#2e514d" strokeWidth="1" opacity=".55" />
          </pattern></defs>
          <rect width={CADET_SPARRING_V24_WIDTH} height={CADET_SPARRING_V24_HEIGHT} fill={`url(#${gridId})`} />
          <rect x={CADET_SPARRING_V24_PLAYER_RADIUS} y={CADET_SPARRING_V24_PLAYER_RADIUS}
            width={CADET_SPARRING_V24_WIDTH - CADET_SPARRING_V24_PLAYER_RADIUS * 2}
            height={CADET_SPARRING_V24_HEIGHT - CADET_SPARRING_V24_PLAYER_RADIUS * 2}
            rx="10" fill="none" stroke="#6e8d76" strokeWidth="2" />
          {scene.obstacles.map((obstacle, index) => <g key={index}>
            <rect {...obstacle} fill="#243b3d" stroke="#6c8780" strokeWidth="3" />
            <path d={`M ${obstacle.x + 7} ${obstacle.y + 7} H ${obstacle.x + obstacle.width - 7}`}
              stroke="#8ea29a" strokeWidth="2" />
          </g>)}
          <g className={styles.objective}>
            <circle cx={scene.objective.x} cy={scene.objective.y} r={scene.objective.radius}
              fill="#b2cc7922" stroke="#c8e293" strokeWidth="2" strokeDasharray="5 5" />
            <circle cx={scene.objective.x} cy={scene.objective.y} r="5" fill="#d5e6a8" />
            <text x={scene.objective.x} y={Math.max(28, scene.objective.y - scene.objective.radius - 8)}
              textAnchor="middle" fill="#edf5d5" fontSize="15">{scene.objective.label}</text>
          </g>
          {scene.signal && <g>
            <circle cx={scene.signal.x} cy={scene.signal.y} r="17" fill={scene.signal.active ? '#8df3de77' : '#294747'}
              stroke={scene.signal.active ? '#a4ffef' : '#7b9996'} strokeWidth="3" />
            <text x={scene.signal.x} y={scene.signal.y + 5} textAnchor="middle" fill="#ecfff9" fontSize="15">{scene.signal.active ? '◉' : '·'}</text>
          </g>}
          {scene.pulse && (scene.pulse.telegraph || scene.pulse.active) && <g>
            <rect x={scene.pulse.x} y={scene.pulse.y} width={scene.pulse.width} height={scene.pulse.height}
              fill={scene.pulse.active ? '#e5aa6277' : '#d8a34c22'} stroke={scene.pulse.active ? '#ffe4ad' : '#e5b55d'}
              strokeWidth="3" strokeDasharray={scene.pulse.telegraph ? '9 6' : undefined} />
            <text x={scene.pulse.x + scene.pulse.width / 2} y={scene.pulse.y + scene.pulse.height / 2 + 5}
              textAnchor="middle" fill="#ffe6bd" fontSize="16">{scene.pulse.active ? 'PULSATION'
                : `PARADE · ${((scene.pulse.ticksUntilImpact ?? 0) / CADET_SPARRING_V24_TICK_HZ).toFixed(1)} s`}</text>
          </g>}
          {game.ally && <g transform={`translate(${game.ally.x},${game.ally.y})`}
            data-sparring-ally-x={game.ally.x} data-sparring-ally-y={game.ally.y}>
            <circle r="15" fill="#80c7b144" stroke="#99d9c4" strokeWidth="2" />
            <path d="M -6 0 H 6 M 0 -6 V 6" stroke="#ceffeb" strokeWidth="3" />
            <text y="31" textAnchor="middle" fill="#c4e7d8" fontSize="14">Hologramme</text>
          </g>}
          <ellipse cx={game.player.x} cy={game.player.y + 3} rx="19" ry="8" fill="#0009" />
          <circle cx={game.player.x} cy={game.player.y} r={CADET_SPARRING_V24_PLAYER_RADIUS}
            fill="#aacb7022" stroke="#ddf19b" strokeWidth="2" />
          {game.phase === 1 && game.guardUntil > game.phaseTick && <circle cx={game.player.x} cy={game.player.y} r="24"
            fill="none" stroke="#fff0ad" strokeWidth="4" />}
        </svg>
        <div className={styles.cadet} data-sparring-player-x={game.player.x} data-sparring-player-y={game.player.y}
          style={{ left: `${game.player.x / CADET_SPARRING_V24_WIDTH * 100}%`, top: `${game.player.y / CADET_SPARRING_V24_HEIGHT * 100}%`,
            width: `${PLAYER_WIDTH / CADET_SPARRING_V24_WIDTH * 100}%`,
            aspectRatio: `${HUNTER_RIG_CANVAS.width} / ${HUNTER_RIG_CANVAS.height}`,
            transform: `translate(-50%, -${HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.height * 100}%)` }}>
          <HunterRigPreview appearance={appearance ?? acolyteAppearanceV1(cadetId)} {...acolyteLoadoutV1(cadetId)}
            size="100%" pose={!reducedMotion && running && view.moving ? 'run' : 'idle'} phase={reducedMotion ? 0 : game.tick / 20}
            speed={running && view.moving ? 1 : 0} facing={view.facing} label={cadet.name} />
        </div>
        {!running && game.status === 'running' && <span className={styles.pauseBadge}>{game.tick ? 'En pause' : 'Prêt'}</span>}
        {game.status !== 'running' && <span className={styles.pauseBadge}>{game.status === 'success' ? 'Exercice réussi' : 'À recommencer'}</span>}
      </div>
      <div className={styles.touchControls} aria-label="Commandes tactiles">
        {CONTROLS.map(({ control, label, glyph }) => <button key={control} type="button"
          className={control === 'action' ? styles.actionControl : styles.directionControl}
          data-sparring-control={control} disabled={!running} aria-label={label}
          onPointerDown={event => pointerDown(event, control)} onPointerUp={pointerUp} onPointerCancel={pointerUp}
          onLostPointerCapture={event => controlsRef.current.delete(`pointer:${event.pointerId}`)}
          onKeyDown={event => controlKey(event, control, true)} onKeyUp={event => controlKey(event, control, false)}
          onBlur={() => { controlsRef.current.delete(`button:${control}:Space`); controlsRef.current.delete(`button:${control}:Enter`); }}>
          {control === 'action' ? actionLabel : glyph}
        </button>)}
      </div>
      <p className={styles.hint} id={hintId}>Flèches, ZQSD ou WASD pour te déplacer. E ou Espace : appui bref pour agir.
        Échap : pause. Les silhouettes médicales et les cibles sont des hologrammes.</p>
    </div>
    <p className={styles.feedback} role="status" aria-live="polite">{game.message}</p>
    <div className={styles.actions}>
      {game.status === 'running' && (running
        ? <button type="button" data-sparring-pause onClick={() => pause()}>Pause</button>
        : <button type="button" data-sparring-start disabled={!enabled || inputLimit} onClick={begin}>{game.tick ? 'Reprendre' : 'Lancer l’exercice'}</button>)}
      {game.status === 'success' && <button type="button" data-sparring-submit disabled={!enabled || recorded} onClick={record}>
        {recorded ? 'Compte rendu enregistré' : `Confirmer avec ${mentor.name}`}</button>}
      <button type="button" data-sparring-restart disabled={recorded} onClick={restart}>Recommencer</button>
      <button type="button" data-sparring-cancel disabled={recorded} onClick={cancel}>Annuler la séance</button>
    </div>
    {!enabled && <p className={styles.notice}>Le cercle, le cadet et {mentor.name} doivent être disponibles sur ce vaisseau pour continuer.</p>}
    <p className={styles.notice} role="status" aria-live="polite">{notice}</p>
  </section>;
}
