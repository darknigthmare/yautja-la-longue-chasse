import { COURSE_STEP, MOBILITY_YARD, type MobilityInput } from './course.ts';
import type { MountRideCourseV156 } from './mountRidingV156.ts';

export type MountTerrainIdXVIII = 'razorwing-cliffs' | 'wyrm-galleries' | 'wyrm-escort';
type Point = { x: number; y: number };
type Circle = Point & { radius: number };
type Rect = Point & { w: number; h: number };
type Gate = Circle & { title: string };
type Flight = { kind: 'flight'; height: number };
type Escort =
  | { phase: 'waiting' | 'digging' | 'open' }
  | { phase: 'crossing'; startedAt: number }
  | { phase: 'across'; exit: Point };
type Burrow = {
  kind: 'burrow'; underground: boolean; interactHeld: boolean; cavityFound: boolean;
  rockRefusal: boolean; opening: (Point & { closesAt: number }) | null;
  escort?: Escort;
};
export type MountTerrainStateXVIII = Flight | Burrow;

export const FLIGHT_CLIFFS_XVIII = {
  id: 'razorwing-cliffs', label: 'Falaises battues', mountId: 'razorwing',
  depot: { x: 140, y: 490, radius: 62 },
  gates: [
    { x: 375, y: 490, radius: 78, title: 'Prendre le courant ascendant' },
    { x: 780, y: 460, radius: 76, title: 'Survoler l’éperon à 38 u ou plus' },
    { x: 780, y: 145, radius: 64, title: 'Se poser sur le perchoir' },
  ],
  currents: [
    { x: 370, y: 490, radius: 126 },
    { x: 698, y: 450, radius: 108 },
  ],
  crags: [
    { x: 353, y: 230, w: 238, h: 120, height: 56 },
    { x: 702, y: 410, w: 113, h: 68, height: 28 },
    { x: 240, y: 80, w: 116, h: 95, height: 43 },
  ],
} as const;

export const WYRM_GALLERIES_XVIII = {
  id: 'wyrm-galleries', label: 'Galeries du puits fossile', mountId: 'burrow_wyrm_mount',
  depot: { x: 140, y: 490, radius: 62 },
  gates: [
    { x: 385, y: 490, radius: 65, title: 'Fouir jusqu’à la veine meuble' },
    { x: 782, y: 309, radius: 66, title: 'Traverser la cavité détectée' },
    { x: 541, y: 147, radius: 72, title: 'Émerger dans la poche d’argile' },
  ],
  soil: [
    { x: 85, y: 420, w: 766, h: 144 },
    { x: 707, y: 78, w: 157, h: 470 },
    { x: 83, y: 79, w: 764, h: 140 },
    { x: 81, y: 105, w: 145, h: 428 },
  ],
  rock: [
    { x: 287, y: 238, w: 368, h: 156 },
    { x: 885, y: 222, w: 92, h: 136 },
  ],
} as const;

const ESCORT_MOUTH = { x: 385, y: 490, radius: 57 };
const ESCORT_EXIT = { x: 782, y: 490, radius: 55 };

export const WYRM_ESCORT_XIX = {
  id: 'wyrm-escort', label: 'Passage du guide', mountId: WYRM_GALLERIES_XVIII.mountId,
  depot: WYRM_GALLERIES_XVIII.depot,
  gates: [
    { ...ESCORT_MOUTH, title: 'Rejoins le guide et immobilise la monture.' },
    { ...ESCORT_EXIT, title: 'Fouis depuis l’entrée et gagne la poche de sortie.' },
    { ...ESCORT_EXIT, title: 'Émerge, arrête la monture et donne le signal au guide.' },
  ],
} as const;

const FLIGHT_MIN_SPEED = 31;
const FLIGHT_LAND_HEIGHT = 9;
const MAX_HEIGHT = 100;
const OPENING_TICKS = 12 * 60;
const ESCORT_CROSSING_TICKS = 4 * 60;
const ESCORT_SIGNAL_RADIUS = 42;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const within = (p: Point, c: Circle) => Math.hypot(p.x - c.x, p.y - c.y) <= c.radius;
const inRect = (p: Point, r: Rect, margin = 0) =>
  p.x >= r.x - margin && p.x <= r.x + r.w + margin && p.y >= r.y - margin && p.y <= r.y + r.h + margin;
const inBounds = (p: Point) => p.x >= 18 && p.x <= 982 && p.y >= 18 && p.y <= 602;
const onSoftSoil = (p: Point) => WYRM_GALLERIES_XVIII.soil.some(r => inRect(p, r));
const onEscortVein = (p: Point) =>
  p.x >= ESCORT_MOUTH.x - ESCORT_MOUTH.radius && p.x <= ESCORT_EXIT.x + ESCORT_EXIT.radius &&
  Math.abs(p.y - ESCORT_MOUTH.y) <= 60 && onSoftSoil(p);
const onPerch = (p: Point) => within(p, FLIGHT_CLIFFS_XVIII.depot) || within(p, FLIGHT_CLIFFS_XVIII.gates[2]);

export function mountTerrainForIdXVIII(id: unknown) {
  switch (id) {
    case 'razorwing-cliffs': return FLIGHT_CLIFFS_XVIII;
    case 'wyrm-galleries': return WYRM_GALLERIES_XVIII;
    case 'wyrm-escort': return WYRM_ESCORT_XIX;
    default: return null;
  }
}

export function mountTerrainForSpeciesXVIII(mountId: string) {
  if (mountId === FLIGHT_CLIFFS_XVIII.mountId) return FLIGHT_CLIFFS_XVIII;
  if (mountId === WYRM_GALLERIES_XVIII.mountId) return WYRM_GALLERIES_XVIII;
  return null;
}

export function startMountTerrainXVIII(arena: MountTerrainIdXVIII): MountTerrainStateXVIII {
  if (arena === 'razorwing-cliffs') return { kind: 'flight', height: 0 };
  return {
    kind: 'burrow', underground: false, interactHeld: false, cavityFound: false, rockRefusal: false, opening: null,
    ...(arena === 'wyrm-escort' ? { escort: { phase: 'waiting' } } : {}),
  };
}

function validEscort(course: MountRideCourseV156, terrain: Burrow) {
  const { escort, opening, underground } = terrain;
  if (!escort || typeof escort !== 'object' || Array.isArray(escort) || terrain.cavityFound) return false;
  const fieldCount = Object.keys(escort).length;
  switch (escort.phase) {
    case 'waiting': return fieldCount === 1 && !underground && !opening && course.checkpoint < 3;
    case 'digging': return fieldCount === 1 && underground && !opening &&
      course.checkpoint >= 1 && course.checkpoint <= 2 && onEscortVein(course);
    case 'open': return fieldCount === 1 && !underground && !!opening &&
      within(opening, ESCORT_EXIT) && course.checkpoint === 2;
    case 'crossing': return fieldCount === 2 && !underground && !!opening &&
      within(opening, ESCORT_EXIT) && course.checkpoint === 2 && Number.isSafeInteger(escort.startedAt) &&
      escort.startedAt >= opening.closesAt - OPENING_TICKS && escort.startedAt < course.tick &&
      course.tick <= escort.startedAt + ESCORT_CROSSING_TICKS;
    case 'across': return fieldCount === 2 && !underground && course.checkpoint === 3 &&
      !!escort.exit && typeof escort.exit === 'object' && !Array.isArray(escort.exit) && Object.keys(escort.exit).length === 2 &&
      Number.isFinite(escort.exit.x) && Number.isFinite(escort.exit.y) &&
      onEscortVein(escort.exit) && within(escort.exit, ESCORT_EXIT) &&
      (!opening || (opening.x === escort.exit.x && opening.y === escort.exit.y));
    default: return false;
  }
}

export function validMountTerrainXVIII(course: MountRideCourseV156, arena: unknown) {
  const terrain = course.terrain;
  const layout = mountTerrainForIdXVIII(arena);
  if (!layout) return !Object.hasOwn(course, 'terrain');
  if (!terrain || typeof terrain !== 'object' || Array.isArray(terrain)) return false;
  if (course.npcTicks.some(t => t !== 0)) return false;

  if (layout.id === 'razorwing-cliffs') {
    return terrain.kind === 'flight' && Object.keys(terrain).length === 2 &&
      Number.isFinite(terrain.height) && terrain.height >= 0 && terrain.height <= MAX_HEIGHT &&
      (terrain.height > 0 ? course.speed >= 0 && !course.panicked : onPerch(course) || course.panicked);
  }
  const escorted = layout.id === WYRM_ESCORT_XIX.id;
  if (terrain.kind !== 'burrow' || Object.keys(terrain).length !== (escorted ? 7 : 6) ||
      Object.hasOwn(terrain, 'escort') !== escorted ||
      typeof terrain.underground !== 'boolean' || typeof terrain.interactHeld !== 'boolean' ||
      typeof terrain.cavityFound !== 'boolean' || typeof terrain.rockRefusal !== 'boolean' ||
      (terrain.underground && !onSoftSoil(course))) return false;
  const opening = terrain.opening;
  if (opening !== null && (!opening || typeof opening !== 'object' || Array.isArray(opening) ||
      Object.keys(opening).length !== 3 || !Number.isFinite(opening.x) || !Number.isFinite(opening.y) ||
      !inBounds(opening) || !onSoftSoil(opening) || !Number.isSafeInteger(opening.closesAt) ||
      opening.closesAt < course.tick || opening.closesAt >= course.tick + OPENING_TICKS)) return false;
  return escorted ? validEscort(course, terrain) : (course.checkpoint < 2 || terrain.cavityFound);
}

export function mountTerrainParkedXVIII(course: Pick<MountRideCourseV156, 'x' | 'y' | 'speed' | 'terrain'>) {
  const terrain = course.terrain;
  if (!terrain) return within(course, MOBILITY_YARD.depot) && Math.abs(course.speed) < 6;
  const depot = terrain.kind === 'flight' ? FLIGHT_CLIFFS_XVIII.depot : WYRM_GALLERIES_XVIII.depot;
  return within(course, depot) && Math.abs(course.speed) < 6 &&
    (terrain.kind === 'flight' ? terrain.height === 0 : !terrain.underground);
}

export function mountTerrainMotionXVIII(terrain: MountTerrainStateXVIII | undefined, input: MobilityInput, pace: number, able: boolean) {
  if (terrain?.kind === 'flight' && terrain.height > 0 && able) {
    const target = input.brake ? 34 : input.throttle > 0 ? Math.max(41, pace) : 20;
    return { target, turnScale: 1 };
  }
  if (terrain?.kind === 'burrow' && terrain.underground) return { target: pace * .72, turnScale: .68 };
  return { target: pace, turnScale: 1 };
}

type TerrainStep = { moved: boolean; crashed: boolean; impact: boolean };

function stepFlight(course: MountRideCourseV156, terrain: Flight, next: Point, input: MobilityInput, sprint: boolean): TerrainStep {
  const wasFlying = terrain.height > 0;
  if (!wasFlying) {
    if (input.throttle > 0 && course.speed >= FLIGHT_MIN_SPEED && !input.brake && !course.panicked) terrain.height = 6;
    else return { moved: onPerch(next), crashed: false, impact: false };
  }
  const inCurrent = FLIGHT_CLIFFS_XVIII.currents.some(c => within(next, c));
  const falling = course.speed < FLIGHT_MIN_SPEED;
  const lift = input.brake ? -27 : falling ? -20 : (sprint ? 12 : -2) + (inCurrent ? 18 : 0);
  terrain.height = clamp(terrain.height + lift * COURSE_STEP, 0, MAX_HEIGHT);
  if (input.brake && terrain.height <= FLIGHT_LAND_HEIGHT && onPerch(next)) {
    terrain.height = 0;
    course.speed = 0;
    return { moved: true, crashed: false, impact: false };
  }
  if (terrain.height === 0 || !inBounds(next) || FLIGHT_CLIFFS_XVIII.crags.some(r => terrain.height <= r.height && inRect(next, r, 14))) {
    terrain.height = 0;
    return { moved: false, crashed: true, impact: true };
  }
  return { moved: true, crashed: false, impact: false };
}

function stepEscort(course: MountRideCourseV156, terrain: Burrow, pressed: boolean, escort: Escort) {
  if (terrain.opening && terrain.opening.closesAt <= course.tick) {
    terrain.opening = null;
    if (escort.phase !== 'across') terrain.escort = { phase: 'waiting' };
    return;
  }
  const { opening } = terrain;
  if (escort.phase === 'crossing' && opening && course.tick >= escort.startedAt + ESCORT_CROSSING_TICKS) {
    terrain.escort = { phase: 'across', exit: { x: opening.x, y: opening.y } };
    return;
  }

  if (!pressed) return;
  if (escort.phase === 'waiting' && course.checkpoint >= 1 && within(course, ESCORT_MOUTH)) {
    terrain.underground = true;
    terrain.rockRefusal = false;
    terrain.escort = { phase: 'digging' };
  } else if (escort.phase === 'digging') {
    terrain.underground = false;
    terrain.rockRefusal = false;
    if (course.checkpoint === 2 && within(course, ESCORT_EXIT)) {
      terrain.opening = { x: course.x, y: course.y, closesAt: course.tick + OPENING_TICKS };
      terrain.escort = { phase: 'open' };
    } else {
      terrain.escort = { phase: 'waiting' };
    }
  } else if (escort.phase === 'open' && opening && Math.abs(course.speed) < 6 &&
      within(course, { ...opening, radius: ESCORT_SIGNAL_RADIUS })) {
    terrain.escort = { phase: 'crossing', startedAt: course.tick };
  }
}

function stepBurrow(course: MountRideCourseV156, terrain: Burrow, next: Point, input: MobilityInput): TerrainStep {
  const pressed = input.interact && !terrain.interactHeld;
  if (terrain.escort) stepEscort(course, terrain, pressed, terrain.escort);
  else if (terrain.opening && terrain.opening.closesAt <= course.tick) terrain.opening = null;
  if (!terrain.escort && pressed) {
    terrain.rockRefusal = !onSoftSoil(course);
    if (!terrain.rockRefusal) {
      terrain.underground = !terrain.underground;
      if (!terrain.underground) terrain.opening = { x: course.x, y: course.y, closesAt: course.tick + OPENING_TICKS };
    }
  }
  terrain.interactHeld = input.interact;
  if (terrain.underground) {
    if (!inBounds(next) || !(terrain.escort ? onEscortVein(next) : onSoftSoil(next))) {
      terrain.rockRefusal = true;
      return { moved: false, crashed: false, impact: false };
    }
    if (next.x !== course.x || next.y !== course.y) terrain.rockRefusal = false;
    if (!terrain.escort && Math.hypot(next.x - WYRM_GALLERIES_XVIII.gates[1].x,
      next.y - WYRM_GALLERIES_XVIII.gates[1].y) <= 120) terrain.cavityFound = true;
    return { moved: true, crashed: false, impact: false };
  }
  const hit = !inBounds(next) || WYRM_GALLERIES_XVIII.rock.some(r => inRect(next, r, 16));
  return { moved: !hit, crashed: false, impact: hit };
}

/** Updates the current tick's own terrain state and the next position's eligibility. */
export function stepMountTerrainXVIII(course: MountRideCourseV156, next: Point, input: MobilityInput, sprint: boolean): TerrainStep | null {
  const terrain = course.terrain;
  if (terrain?.kind === 'flight') return stepFlight(course, terrain, next, input, sprint);
  if (terrain?.kind === 'burrow') return stepBurrow(course, terrain, next, input);
  return null;
}

export function mountTerrainGateReachedXVIII(course: MountRideCourseV156) {
  const terrain = course.terrain;
  if (!terrain) return false;
  if (terrain.kind === 'burrow' && terrain.escort) {
    if (course.checkpoint === 0) return !terrain.underground && within(course, ESCORT_MOUTH) && Math.abs(course.speed) < 6;
    if (course.checkpoint === 1) return terrain.escort.phase === 'digging' && within(course, ESCORT_EXIT);
    return course.checkpoint === 2 && terrain.escort.phase === 'across';
  }
  const route: readonly Gate[] = terrain.kind === 'flight' ? FLIGHT_CLIFFS_XVIII.gates : WYRM_GALLERIES_XVIII.gates;
  const gate = route[course.checkpoint];
  if (!gate || !within(course, gate)) return false;
  if (terrain.kind === 'flight') {
    if (course.checkpoint === 0) return terrain.height >= 18;
    if (course.checkpoint === 1) return terrain.height >= 38;
    return terrain.height === 0 && !course.panicked;
  }
  if (course.checkpoint === 0) return terrain.underground;
  if (course.checkpoint === 1) return terrain.underground && terrain.cavityFound;
  return !!terrain.opening && !terrain.underground && within(terrain.opening, gate);
}

export function mountEscortGuideXIX(course: MountRideCourseV156) {
  const terrain = course.terrain;
  if (terrain?.kind !== 'burrow' || !terrain.escort) return null;
  const { escort, opening } = terrain;
  switch (escort.phase) {
    case 'waiting': return { ...ESCORT_MOUTH, status: 'À l’entrée', objective: course.checkpoint > 0
      ? 'Reviens à l’entrée et fouis à côté du guide.' : WYRM_ESCORT_XIX.gates[0].title };
    case 'digging': return { ...ESCORT_MOUTH, status: 'À l’entrée', objective: course.checkpoint === 1
      ? WYRM_ESCORT_XIX.gates[1].title : 'Émerge dans la poche de sortie.' };
    case 'open': return { ...ESCORT_MOUTH, status: 'Attend le signal', objective: WYRM_ESCORT_XIX.gates[2].title };
    case 'crossing': {
      const target = opening ?? ESCORT_EXIT;
      const progress = clamp((course.tick - escort.startedAt) / ESCORT_CROSSING_TICKS, 0, 1);
      return {
        x: ESCORT_MOUTH.x + (target.x - ESCORT_MOUTH.x) * progress,
        y: ESCORT_MOUTH.y + (target.y - ESCORT_MOUTH.y) * progress,
        status: 'Traverse le tunnel', objective: 'Laisse le guide franchir la galerie avant la fermeture.',
      };
    }
    case 'across': return { ...escort.exit, status: 'À l’abri', objective: 'Regagne le refuge en surface et arrête la monture.' };
  }
}
