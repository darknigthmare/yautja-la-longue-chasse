import tuning from './data/exoHuntTuning.json';
import type {Habitat, Resident} from './biosphere';
import {regionKey, type RegionIndex} from './habitatCells';
import {rangeTo, type ExoPoint} from './exoTerrain';
import {
  analyseExoAnimal, exoHuntBody, sameExoWorld, validHuntDate,
  type ExoProtection, type ExoWorld, type Niche,
} from './exoBestiary';
import type {ExoHuntState} from './exoHuntState';

const rules = tuning.trophy;
export type ExoWeapon = 'blade' | 'plasma' | 'lance';
export type ExoStyle = Exclude<ExoProtection, 'worthy'> | 'massacre' | 'stalk' | 'duel' | 'ordinary';
/** A single row changes hands, never a copy. jd is the fall, takenJd the acquisition,
 * hungJd the day it joined the wall of the mother ship. */
export type ExoTake = ExoWorld & ExoPoint & {
  id: string; niche: Niche; tick: number; jd: number; weapon: ExoWeapon;
  style: ExoStyle; value: number; takenJd: number | null; hungJd: number | null;
};
export type ExoTrophy = ExoTake & {takenJd: number};
export type ExoTaking = {id: string; ticks: number; lastTick: number};
export type ExoApproach = {unseen: boolean; challenged: boolean; cloaked: boolean; distance: number};

/** The seed is unique only in its home region. Preserve even the low tag bits
 * of habitatCells; never use a pose, name, array index or date for identity. */
export function exoResidentId(h: ExoWorld & RegionIndex & Partial<Pick<Habitat, 'crossings' | 'animals'>>, seed: number) {
  const origin = h.crossings?.arrivals ? h.animals?.find(a => a.seed === seed)?.origin : undefined;
  return `${h.system}/${h.body}/${regionKey(origin ?? h)}/${seed}`;
}

/** Protected individuals, indiscriminate chains and noncombatants confer no merit. */
export function exoHonorValue(base: number, style: ExoStyle, weapon: ExoWeapon) {
  if (style !== 'ordinary' && style !== 'duel' && style !== 'stalk') return 0;
  const approach = style === 'duel' ? rules.duelFactor : style === 'stalk' ? rules.stalkFactor : 1;
  const arm = weapon === 'blade' ? rules.bladeFactor : weapon === 'lance' ? rules.lanceFactor : rules.plasmaFactor;
  return Math.round(base * approach * arm);
}

/** Includes the present fall and all recent player kills, even those without a trophy. */
export function exoMassacre(takes: readonly ExoTake[], tick: number) {
  const first = takes[takes.length - (rules.chainAt - 1)];
  return !!first && tick - first.tick < rules.windowSeconds * tuning.clock.hz;
}

/** Freeze the judgement at the lethal contact, before removing the living resident.
 * No honor is paid until a successful harvest. Never call for ecological mortality. */
export function recordExoTake(state: ExoHuntState, habitat: Habitat, animal: Resident,
  weapon: ExoWeapon, approach: ExoApproach, jd: number) {
  const id = exoResidentId(habitat, animal.seed);
  const analysis = analyseExoAnimal(habitat, animal);
  if (!analysis || analysis.protection === 'young' || !validHuntDate(jd) ||
      !habitat.animals.some(a => a.seed === animal.seed && a.energy > 0) ||
      state.takes.some(row => row.id === id) || state.takes.length >= tuning.limits.takes) return state;
  const {card, protection} = analysis;
  const duel = approach.challenged && !approach.cloaked && approach.distance <= (weapon === 'lance' ? tuning.lance : tuning.blade).range;
  const style: ExoStyle = protection !== 'worthy' ? protection : exoMassacre(state.takes, state.tick) ? 'massacre'
    : duel ? 'duel' : approach.unseen ? 'stalk' : 'ordinary';
  const row: ExoTake = {
    id, system: habitat.system, body: habitat.body, niche: card.niche, lat: animal.lat, lon: animal.lon,
    tick: state.tick, jd, weapon, style, value: exoHonorValue(card.huntValue, style, weapon), takenJd: null, hungJd: null,
  };
  return {...state, takes: [...state.takes, row]};
}

/** Durable trophies. Unclaimed places and refusals are evidence, not possessions. */
export function exoTrophies(state: ExoHuntState) {
  return state.takes.filter((t): t is ExoTrophy => t.takenJd !== null);
}

/** Harvested, still in the shuttle: they travel until the hunter hangs them. */
export function exoCarried(state: ExoHuntState) {
  return exoTrophies(state).filter(t => t.hungJd === null);
}

/** Everything carried joins the wall at once. No honor changes hands here, and
 * repeating the gesture returns the very same state. */
export function hangExoTrophies(state: ExoHuntState, jd: number): ExoHuntState {
  if (!validHuntDate(jd) || !exoCarried(state).length) return state;
  return {...state, takes: state.takes.map(t => t.takenJd !== null && t.hungJd === null ? {...t, hungJd: jd} : t)};
}

/** Standing in front of either bank of skulls, clear of the report consoles. */
export function atTrophyWall(p: {x: number; z: number}) {
  return Math.abs(p.x) > 3.7 && p.z > 14.5 && p.z < 20;
}

/** Closest valid body, or only the specified one during a hold. */
export function exoTrophyTarget(state: ExoHuntState, at: ExoWorld & ExoPoint, id?: string) {
  const body = exoHuntBody(at);
  if (!body) return;
  let best: ExoTake | undefined;
  let reach = rules.range;
  for (const take of state.takes) {
    if (take.value <= 0 || take.takenJd !== null || (id && id !== take.id) || !sameExoWorld(take, at)) continue;
    const {distance} = rangeTo(at, take, body.radius);
    if (distance <= reach) { best = take; reach = distance; }
  }
  return best;
}

type Harvest = {state: ExoHuntState; taking: ExoTaking | null; trophy?: ExoTrophy};

/** One fixed tick with the same body in reach. Release, interruption, a gap in the
 * clock or moving away loses all progress. Replaying a tick never advances a hold. */
export function stepExoHarvest(state: ExoHuntState, taking: ExoTaking | null,
  input: {at: ExoWorld & ExoPoint; held: boolean; interrupted: boolean; jd: number}): Harvest {
  const stop = {state, taking: null};
  if (!input.held || input.interrupted || !validHuntDate(input.jd)) return stop;
  const target = exoTrophyTarget(state, input.at, taking?.id);
  if (!target) return stop;
  if (taking && taking.lastTick === state.tick) return {state, taking};
  const ticks = taking && taking.lastTick === state.tick - 1 ? taking.ticks + 1 : 1;
  if (ticks < rules.holdTicks) return {state, taking: {id: target.id, ticks, lastTick: state.tick}};
  const trophy: ExoTrophy = {...target, takenJd: input.jd};
  const takes = state.takes.map(row => row === target ? trophy : row);
  const honor = Math.min(rules.honorMax, state.honor + trophy.value);
  return {state: {...state, takes, honor}, taking: null, trophy};
}
