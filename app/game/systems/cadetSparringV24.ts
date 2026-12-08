import type { AcolyteCandidateIdV1 } from './acolyteProfilesV1';

/** Local, non-lethal training simulation. Campaign ownership, the field proof
 * and the mentor's presence remain in companionResidence. The saved evidence
 * is an input tape replayed by this SAME versioned simulation, never a score
 * supplied by the UI. Coordinates are arena pixels; one step is 1/30 second.
 * Keep V24 replay rules stable when authoring another exercise version. */
export const CADET_SPARRING_V24_WIDTH = 640;
export const CADET_SPARRING_V24_HEIGHT = 360;
export const CADET_SPARRING_V24_TICK_HZ = 30;
export const CADET_SPARRING_V24_MAX_TICKS = 2700;
export const CADET_SPARRING_V24_MAX_SEGMENTS = 512;
export const CADET_SPARRING_V24_PLAYER_RADIUS = 12;
export const CADET_SPARRING_V24_SPEED = 4;

export interface CadetSparringInputV24 {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
  action: boolean;
}
export interface CadetSparringFrameV24 extends CadetSparringInputV24 { frames: number }
export interface CadetSparringPointV24 { x: number; y: number }
export interface CadetSparringRectV24 extends CadetSparringPointV24 { width: number; height: number }
export interface CadetSparringStateV24 {
  cadetId: AcolyteCandidateIdV1;
  tick: number;
  phase: 0 | 1 | 2;
  phaseTick: number;
  status: 'running' | 'success' | 'failed';
  player: CadetSparringPointV24;
  ally: CadetSparringPointV24 | null;
  allyFollowing: boolean;
  actionDown: boolean;
  guardUntil: number;
  blocks: number;
  message: string;
}
export interface CadetSparringSceneV24 {
  obstacles: readonly CadetSparringRectV24[];
  objective: CadetSparringPointV24 & { radius: number; label: string };
  signal: (CadetSparringPointV24 & { active: boolean }) | null;
  pulse: (CadetSparringRectV24 & { telegraph: boolean; active: boolean; ticksUntilImpact: number | null }) | null;
  stageTitle: string;
  instruction: string;
}

const TRACKER_OBSTACLES: readonly CadetSparringRectV24[] = Object.freeze([
  Object.freeze({ x: 254, y: 112, width: 64, height: 168 }),
  Object.freeze({ x: 400, y: 30, width: 30, height: 170 }),
]);
const GUARD_OBSTACLES: readonly CadetSparringRectV24[] = Object.freeze([
  Object.freeze({ x: 254, y: 112, width: 64, height: 168 }),
]);
const TRACE = Object.freeze({ x: 120, y: 70, radius: 32, label: 'Trace à relever' });
const EXIT = Object.freeze({ x: 80, y: 280, radius: 36, label: 'Sas de retour' });
const GUARD_POST = Object.freeze({ x: 500, y: 260, radius: 34, label: 'Poste de garde' });
const GUARD_PULSES = [90, 210] as const;
const isCadet = (id: unknown): id is AcolyteCandidateIdV1 => id === 'cadet-sable' || id === 'cadet-cendre';
const distance = (a: CadetSparringPointV24, b: CadetSparringPointV24) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (point: CadetSparringPointV24, goal: CadetSparringPointV24 & { radius: number }) => distance(point, goal) <= goal.radius;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function collides(point: CadetSparringPointV24, radius: number, obstacles: readonly CadetSparringRectV24[]) {
  return obstacles.some(rect => Math.hypot(point.x - clamp(point.x, rect.x, rect.x + rect.width),
    point.y - clamp(point.y, rect.y, rect.y + rect.height)) < radius);
}

/** Axis separation slides along cover. Every displacement is smaller than the
 * actor radius, so neither the hunter nor the ally can tunnel through cover. */
function move(point: CadetSparringPointV24, dx: number, dy: number, radius: number,
  obstacles: readonly CadetSparringRectV24[]): CadetSparringPointV24 {
  const next = { ...point };
  const x = clamp(point.x + dx, radius, CADET_SPARRING_V24_WIDTH - radius);
  if (!collides({ x, y: next.y }, radius, obstacles)) next.x = x;
  const y = clamp(point.y + dy, radius, CADET_SPARRING_V24_HEIGHT - radius);
  if (!collides({ x: next.x, y }, radius, obstacles)) next.y = y;
  return next;
}

/** Exact segment/rectangle intersection; scanning never passes through cover. */
function clearSight(a: CadetSparringPointV24, b: CadetSparringPointV24,
  obstacles: readonly CadetSparringRectV24[]) {
  return !obstacles.some(rect => {
    let start = 0, end = 1;
    for (const [origin, delta, min, max] of [
      [a.x, b.x - a.x, rect.x, rect.x + rect.width],
      [a.y, b.y - a.y, rect.y, rect.y + rect.height],
    ]) {
      if (delta === 0) {
        if (origin < min || origin > max) return false;
      } else {
        const one = (min - origin) / delta, two = (max - origin) / delta;
        start = Math.max(start, Math.min(one, two));
        end = Math.min(end, Math.max(one, two));
        if (start > end) return false;
      }
    }
    return true;
  });
}

function trackerSignal(state: CadetSparringStateV24) {
  return { x: 510 + Math.abs(state.phaseTick % 120 - 60) * .75, y: 76,
    active: state.phaseTick % 120 >= 70 };
}

export function createCadetSparringV24(cadetId: AcolyteCandidateIdV1): CadetSparringStateV24 {
  return { cadetId, tick: 0, phase: 0, phaseTick: 0, status: 'running',
    player: { x: 80, y: 280 }, ally: cadetId === 'cadet-cendre' ? { x: 530, y: 70 } : null,
    allyFollowing: false, actionDown: false, guardUntil: 0, blocks: 0,
    message: cadetId === 'cadet-sable' ? 'Le mentor demande de relever la trace avant de poursuivre.'
      : 'Le mentor demande de rejoindre le poste, puis de préparer le repli.' };
}

export function cadetSparringSceneV24(state: CadetSparringStateV24): CadetSparringSceneV24 {
  if (state.cadetId === 'cadet-sable') {
    const signal = state.phase === 1 ? trackerSignal(state) : null;
    return { obstacles: TRACKER_OBSTACLES, signal, pulse: null,
      objective: state.phase === 0 ? TRACE : state.phase === 1
        ? { ...trackerSignal(state), radius: 130, label: 'Signal à identifier' }
        : !state.allyFollowing && state.ally ? { ...state.ally, radius: 38, label: 'Allié à récupérer' } : EXIT,
      stageTitle: ['Relever la piste', 'Trouver un angle sûr', 'Ramener le partenaire'][state.phase],
      instruction: [
        'Rejoins la trace au nord-ouest et appuie sur Action pour la relever.',
        'Contourne l’écran opaque. À moins de 130 pas du signal, appuie sur Action quand il brille, avec une ligne de vue libre.',
        state.allyFollowing ? 'L’allié te suit à courte distance. Contourne les obstacles et attends-le au sas avant d’appuyer sur Action.'
          : 'Rejoins l’allié au sud-est et appuie sur Action. Ramène-le ensuite au sas.',
      ][state.phase] };
  }
  const nextPulse = GUARD_PULSES.find(tick => tick >= state.phaseTick);
  const recentPulse = GUARD_PULSES.some(tick => state.phaseTick >= tick && state.phaseTick < tick + 6);
  return { obstacles: GUARD_OBSTACLES, signal: null,
    objective: state.phase === 2 ? EXIT : GUARD_POST,
    pulse: state.phase === 1 ? { x: 438, y: 232, width: 184, height: 56,
      telegraph: nextPulse !== undefined && nextPulse - state.phaseTick <= 30,
      active: recentPulse, ticksUntilImpact: nextPulse === undefined ? null : nextPulse - state.phaseTick } : null,
    stageTitle: ['Prendre le poste', 'Couvrir le passage', 'Fermer après le dernier'][state.phase],
    instruction: [
      'Contourne le bloc central, rejoins le poste de garde et appuie sur Action.',
      'Reste au poste. La bande orange annonce chaque pulsation : appuie brièvement sur Action juste avant l’impact. Deux parades protègent l’évacuation.',
      'Le partenaire a franchi le passage. Rejoins le sas et appuie sur Action pour le verrouiller.',
    ][state.phase] };
}

function nextPhase(state: CadetSparringStateV24, phase: 1 | 2, message: string) {
  state.phase = phase;
  state.phaseTick = 0;
  state.guardUntil = 0;
  state.message = message;
}

/** Pure fixed-timestep update. There is deliberately no arbitrary dt supplied
 * by the UI or the save. Holding Action cannot synthesize repeated presses. */
export function stepCadetSparringV24(state: CadetSparringStateV24,
  input: CadetSparringInputV24): CadetSparringStateV24 {
  if (state.status !== 'running') return state;
  const next: CadetSparringStateV24 = { ...state, player: { ...state.player },
    ally: state.ally ? { ...state.ally } : null, tick: state.tick + 1,
    phaseTick: state.phaseTick + 1, actionDown: input.action };
  const action = input.action && !state.actionDown;
  const obstacles = state.cadetId === 'cadet-sable' ? TRACKER_OBSTACLES : GUARD_OBSTACLES;
  const normalizer = input.x !== 0 && input.y !== 0 ? Math.SQRT1_2 : 1;
  next.player = move(state.player, input.x * CADET_SPARRING_V24_SPEED * normalizer,
    input.y * CADET_SPARRING_V24_SPEED * normalizer, CADET_SPARRING_V24_PLAYER_RADIUS, obstacles);

  if (next.cadetId === 'cadet-sable') {
    if (next.phase === 0 && action) {
      if (at(next.player, TRACE)) nextPhase(next, 1, 'Trace reconnue. Change d’angle avant le relevé du signal.');
      else next.message = 'La trace est trop loin : approche-toi avant le relevé.';
    } else if (next.phase === 1 && action) {
      const signal = trackerSignal(next);
      if (distance(next.player, signal) > 130) next.message = 'Le signal est hors de portée du capteur.';
      else if (!clearSight(next.player, signal, obstacles)) next.message = 'L’écran masque la cible : trouve un autre angle.';
      else if (!signal.active) next.message = 'Le signal n’est pas net. Relâche Action puis attends sa lueur.';
      else {
        nextPhase(next, 2, 'Cible identifiée. Rejoins le partenaire et sécurise son retour.');
        next.ally = { x: 530, y: 275 };
      }
    } else if (next.phase === 2 && next.ally) {
      if (!next.allyFollowing && action) {
        if (distance(next.player, next.ally) <= 38) {
          next.allyFollowing = true;
          next.message = 'Le partenaire te suit. Garde-le proche et contourne les écrans.';
        } else next.message = 'Le partenaire est trop loin pour te suivre.';
      } else if (next.allyFollowing) {
        const separation = distance(next.player, next.ally);
        if (separation > 18 && separation <= 100) {
          const speed = Math.min(2.8, separation - 18);
          next.ally = move(next.ally, (next.player.x - next.ally.x) / separation * speed,
            (next.player.y - next.ally.y) / separation * speed, 9, obstacles);
        }
        if (action) {
          if (at(next.player, EXIT) && at(next.ally, EXIT)) {
            next.status = 'success'; next.message = 'Partenaire évacué. La piste et le retour sont prêts à être confirmés par le mentor.';
          } else next.message = 'Le sas attend le chasseur ET son partenaire. Reviens vers l’allié s’il a perdu ta piste.';
        }
      }
    }
  } else {
    if (next.phase === 0 && action) {
      if (at(next.player, GUARD_POST)) nextPhase(next, 1, 'Le repli commence. Deux pulsations arrivent : prépare chaque parade.');
      else next.message = 'Rejoins le poste de garde avant de lancer l’évacuation.';
    } else if (next.phase === 1) {
      if (action && at(next.player, GUARD_POST)) {
        next.guardUntil = next.phaseTick + 12;
        next.message = 'Garde levée pour un bref instant.';
      }
      if (GUARD_PULSES.some(tick => tick === next.phaseTick)) {
        if (at(next.player, GUARD_POST) && next.guardUntil >= next.phaseTick) {
          next.blocks += 1;
          next.message = 'Pulsation bloquée. Maintiens le passage jusqu’au dernier partenaire.';
        } else {
          next.status = 'failed';
          next.message = 'Parade manquée : le simulateur arrête l’exercice. Relance la tentative.';
        }
      }
      if (next.status === 'running' && next.ally) {
        next.ally.x = Math.max(80, next.ally.x - 2);
        if (next.blocks === GUARD_PULSES.length && next.ally.x === 80)
          nextPhase(next, 2, 'Le dernier partenaire a franchi le passage. Rejoins le sas pour fermer.');
      }
    } else if (next.phase === 2 && action) {
      if (at(next.player, EXIT) && next.ally?.x === 80 && next.blocks === GUARD_PULSES.length) {
        next.status = 'success'; next.message = 'Passage verrouillé après évacuation. L’arrière-garde est prête à être confirmée par le mentor.';
      } else next.message = 'Rejoins le sas pour fermer derrière le groupe.';
    }
  }
  if (next.status === 'running' && next.tick >= CADET_SPARRING_V24_MAX_TICKS) {
    next.status = 'failed'; next.message = 'Temps d’exercice écoulé. La tentative peut être recommencée.';
  }
  return next;
}

function plain(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
    Reflect.ownKeys(value).every(key => typeof key === 'string' &&
      Object.getOwnPropertyDescriptor(value, key)?.enumerable &&
      'value' in Object.getOwnPropertyDescriptor(value, key)!);
}

export function validCadetSparringTapeV24(tape: unknown): tape is CadetSparringFrameV24[] {
  if (!Array.isArray(tape) || tape.length < 1 || tape.length > CADET_SPARRING_V24_MAX_SEGMENTS ||
      Reflect.ownKeys(tape).length !== tape.length + 1) return false;
  let ticks = 0;
  for (let index = 0; index < tape.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(tape, index);
    if (!descriptor?.enumerable || !('value' in descriptor)) return false;
    const frame: unknown = descriptor.value;
    if (!plain(frame) || Reflect.ownKeys(frame).length !== 4 ||
        !['x', 'y', 'action', 'frames'].every(key => Object.hasOwn(frame, key)) ||
        typeof frame.x !== 'number' || ![-1, 0, 1].includes(frame.x) ||
        typeof frame.y !== 'number' || ![-1, 0, 1].includes(frame.y) ||
        typeof frame.action !== 'boolean' || !Number.isSafeInteger(frame.frames) || Number(frame.frames) < 1)
      return false;
    ticks += Number(frame.frames);
    if (ticks > CADET_SPARRING_V24_MAX_TICKS) return false;
  }
  return true;
}

/** A partial/failed tape is valid input but cannot earn a receipt: callers must
 * require status === 'success'. Trailing input after success or failure rejects
 * the whole tape, so a successful prefix cannot conceal another attempt. */
export function replayCadetSparringV24(cadetId: AcolyteCandidateIdV1, tape: unknown): CadetSparringStateV24 | null {
  if (!isCadet(cadetId) || !validCadetSparringTapeV24(tape)) return null;
  let state = createCadetSparringV24(cadetId);
  for (const frame of tape) {
    for (let tick = 0; tick < frame.frames; tick += 1) {
      if (state.status !== 'running') return null;
      state = stepCadetSparringV24(state, frame);
    }
  }
  return state;
}
