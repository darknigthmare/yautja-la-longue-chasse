import tuning from './data/exoHuntTuning.json';
import {REGION_SIZE} from './habitatCells';
import {surfaceFrame} from './exoTerrain';
import {exoHuntBody, exoNiche, exoSpecies, validHuntDate, type ExoSurvey, type ExoWorld} from './exoBestiary';
import {exoHonorValue, exoMassacre, exoResidentId, type ExoTake} from './exoTrophies';

/** Deliberately stable key: a future format must be recognised, not overwritten as missing. */
export const EXO_HUNT_KEY = 'spee.exo.hunt';
const VERSION = 3;
const {hunter, mask, trophy, limits} = tuning;

/** Standalone durable state. Nothing is appended to SpaceLog, Resident or the campaign. */
export type ExoHuntState = {
  version: 3; tick: number; health: number; stamina: number; charge: number; kits: number;
  honor: number; catalogue: ExoSurvey[]; takes: ExoTake[];
};

/** Start an empty, independent expedition register. */
export function newExoHuntState(): ExoHuntState {
  return {
    version: VERSION, tick: 0, health: hunter.health, stamina: hunter.stamina,
    charge: mask.charge, kits: hunter.initialKits, honor: 0, catalogue: [], takes: [],
  };
}

const keys = (v: unknown, fields: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const bounded = (v: number, max: number) => Number.isFinite(v) && v >= 0 && v <= max;
const count = (v: number, max: number) => Number.isSafeInteger(v) && bounded(v, max);
const list = (v: unknown, max: number) => Array.isArray(v) && v.length <= max && Object.keys(v).length === v.length;
const nicheCount = Object.keys(tuning.bestiary.species).length;
const worldKey = (w: ExoWorld) => w.system + '/' + w.body;

function validSurvey(s: ExoSurvey) {
  if (!keys(s, ['system', 'body', 'sightings', 'core']) || !exoHuntBody(s) || typeof s.core !== 'boolean' ||
      !list(s.sightings, nicheCount) || (!s.sightings.length && !s.core)) return false;
  const seen = new Set<string>();
  for (const item of s.sightings) {
    if (!keys(item, ['niche', 'jd']) || !validHuntDate(item.jd) ||
        !Object.hasOwn(tuning.bestiary.species, item.niche) || seen.has(item.niche)) return false;
    seen.add(item.niche);
  }
  return true;
}

function validOrigin(t: ExoTake) {
  const body = exoHuntBody(t);
  if (!body || typeof t.id !== 'string' || t.id.length > 192) return false;
  const [, , cell, tag] = t.id.split('/');
  const [x, y, z] = (cell ?? '').split(',').map(Number);
  const seed = Number(tag);
  if (![x, y, z].every(Number.isSafeInteger) || !(seed >= 0 && seed < 1) ||
      t.id !== exoResidentId({...t, x, y, z}, seed)) return false;
  const {up} = surfaceFrame(t);
  const gap = (component: number, index: number) => component * body.radius - (index + .5) * REGION_SIZE;
  if (Math.hypot(gap(up.x, x), gap(up.y, y), gap(up.z, z)) >= REGION_SIZE * 2) return false;
  const hunter = t.niche === 'alpha' || t.niche === 'stalker';
  return exoNiche(t, {hunter, seed}) === t.niche;
}

function validLedger(state: ExoHuntState) {
  const seen = new Set<string>();
  const prior: ExoTake[] = [];
  let sum = 0;
  for (const row of state.takes) {
    if (!keys(row, ['system', 'body', 'id', 'lat', 'lon', 'niche', 'tick', 'jd', 'weapon', 'style', 'value', 'takenJd', 'hungJd']) ||
        !count(row.tick, state.tick) || row.tick < (prior.at(-1)?.tick ?? 0) || !validHuntDate(row.jd) ||
        !Number.isFinite(row.lat) || Math.abs(row.lat) > 90 || !Number.isFinite(row.lon) || Math.abs(row.lon) > 180 ||
        !['blade', 'plasma', 'lance'].includes(row.weapon) || seen.has(row.id) || !validOrigin(row)) return false;
    const card = exoSpecies(row, row.niche);
    if (!card || !['pregnant', 'nursing', 'helpless', 'massacre', 'duel', 'ordinary', 'stalk'].includes(row.style)) return false;
    const protectedPrey = ['pregnant', 'nursing', 'helpless'].includes(row.style);
    if (!protectedPrey && (!card.huntValue || (row.style === 'massacre') !== exoMassacre(prior, row.tick))) return false;
    if (row.value !== exoHonorValue(card.huntValue, row.style, row.weapon)) return false;
    if (row.takenJd !== null) {
      if (!row.value || !validHuntDate(row.takenJd)) return false;
      sum += row.value;
    }
    if (row.hungJd !== null && (row.takenJd === null || !validHuntDate(row.hungJd))) return false;
    seen.add(row.id);
    prior.push(row);
  }
  return state.honor === Math.min(sum, trophy.honorMax);
}

/** Exact JSON schema, provenance, cadence, no duplicates or unearned honor. */
export function validExoHuntState(value: unknown): value is ExoHuntState {
  const s = value as ExoHuntState;
  if (!keys(s, Object.keys(newExoHuntState())) || s.version !== VERSION || !count(s.tick, Number.MAX_SAFE_INTEGER) ||
      !bounded(s.health, hunter.health) || !s.health || !bounded(s.stamina, hunter.stamina) ||
      !bounded(s.charge, mask.charge) || !count(s.kits, hunter.kits) || !count(s.honor, trophy.honorMax) ||
      !list(s.catalogue, limits.worlds) || !list(s.takes, limits.takes)) return false;
  const worlds = new Set<string>();
  for (const survey of s.catalogue) {
    if (!validSurvey(survey) || worlds.has(worldKey(survey))) return false;
    worlds.add(worldKey(survey));
  }
  return validLedger(s);
}

/** V1 had no wall: every trophy it holds is still aboard the shuttle. The result
 * goes through the same strict check, and a row that already claims a wall is refused. */
function upgraded(value: ExoHuntState | {version: 1 | 2; takes: ExoTake[]}) {
  if (value?.version !== 1 && value?.version !== 2 || !list(value.takes, limits.takes)) return value;
  // V2 did not know the spear. A row that claims one was not written by it.
  if (value.takes.some(t => t?.weapon === 'lance')) return value;
  if (value.version === 2) return {...value, version: VERSION};
  if (value.takes.some(t => !t || Object.hasOwn(t, 'hungJd'))) return value;
  return {...value, version: VERSION, takes: value.takes.map(t => ({...t, hungJd: null}))};
}

export type ExoHuntLoad = {status: 'empty' | 'ok'; state: ExoHuntState} | {status: 'future' | 'invalid'};

/** Pure decode: only an absent key gets defaults. Neither error branch supplies a
 * writable state. The owner keeps the untouched raw value in its own store. */
export function readExoHuntState(raw: string | null | undefined): ExoHuntLoad {
  if (raw == null) return {status: 'empty', state: newExoHuntState()};
  if (typeof raw !== 'string' || raw.length > limits.saveChars) return {status: 'invalid'};
  try {
    const value = upgraded(JSON.parse(raw));
    if (Number.isInteger(value?.version) && value.version > VERSION) return {status: 'future'};
    if (validExoHuntState(value)) return {status: 'ok', state: value};
  } catch { /* Keep malformed saves for explicit recovery. */ }
  return {status: 'invalid'};
}

/** Encode against the current slot. Null means DO NOT write or delete the key. */
export function encodeExoHuntState(state: ExoHuntState, currentRaw: string | null): string | null {
  const current = readExoHuntState(currentRaw);
  if (!('state' in current) || !validExoHuntState(state) || current.state.tick > state.tick) return null;
  const text = JSON.stringify(state);
  return text.length <= limits.saveChars ? text : null;
}
