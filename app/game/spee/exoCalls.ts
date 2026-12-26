import data from './data/exoCalls.json';
import tuning from './data/exoHuntTuning.json';
import ruinTuning from './data/exoRuins.json';
import {spatialHash} from './exoTerrain';
import {seedOf} from './starCatalog';
import {exoHuntBody, exoSurveyProgress, validHuntDate} from './exoBestiary';
import {exoTrophies} from './exoTrophies';
import type {ExoHuntState} from './exoHuntState';
import {STELAE, type RuinRegister} from './exoRuins';

/** What the elders of the ship ask for. A call never hands out honour: it is judged on
 * the hunt, survey and ruin registers, and leaves a mark once reported aboard. */
export const CALLS_KEY = 'spee.exo.calls';
export type CallKind = keyof typeof data.calls;
/** Where the registers stood when the call was accepted. Only later deeds count. */
export type CallStart = {takes: number; worlds: string[]; sites: number};
export type CallRegister = {version: 1; active: {kind: CallKind; jd: number; start: CallStart} | null; done: {kind: CallKind; jd: number}[]};
type Deeds = {hunt: ExoHuntState; ruins: RuinRegister};

export const callKinds = Object.keys(data.calls) as CallKind[];
export const callCard = (kind: CallKind) => data.calls[kind];
export const newCallRegister = (): CallRegister => ({version: 1, active: null, done: []});
const surveyed = (hunt: ExoHuntState) => hunt.catalogue.filter(w => exoSurveyProgress(hunt.catalogue, w).complete).map(w => w.system + '/' + w.body);
const readSites = (ruins: RuinRegister) => ruins.visits.filter(v => v.read.length === STELAE).length;

export function callRank(marks: number) {
  const index = data.ranks.findLastIndex(r => marks >= r.marks), next = data.ranks[index + 1];
  return {name: data.ranks[index].name, left: next ? next.marks - marks : 0, next: next?.name};
}

/** Three calls at a time. The ones answered least come first, so all are heard in turn. */
export function callOffers(r: CallRegister): CallKind[] {
  const times = (k: CallKind) => r.done.filter(d => d.kind === k).length;
  const roll = (k: CallKind) => spatialHash(seedOf(k), r.done.length, 0, seedOf('spee-calls-v1'));
  return [...callKinds].sort((a, b) => times(a) - times(b) || roll(a) - roll(b)).slice(0, data.offers);
}

export function acceptCall(r: CallRegister, kind: CallKind, {hunt, ruins}: Deeds, jd: number): CallRegister {
  if (r.active || r.done.length >= data.done || !validHuntDate(jd) || !callOffers(r).includes(kind)) return r;
  return {...r, active: {kind, jd, start: {takes: hunt.takes.length, worlds: surveyed(hunt), sites: readSites(ruins)}}};
}
export const dropCall = (r: CallRegister): CallRegister => r.active ? {...r, active: null} : r;

/** Judged from the registers alone, never from an event that could be missed. */
export function callProgress(r: CallRegister, {hunt, ruins}: Deeds) {
  if (!r.active) return null;
  const {kind, start} = r.active, goal = data.calls[kind].count;
  const since = hunt.takes.slice(start.takes), won = exoTrophies({...hunt, takes: since});
  const stain = since.some(t => ['pregnant', 'nursing', 'helpless', 'massacre'].includes(t.style));
  const count = {
    duel: () => won.filter(t => t.style === 'duel' && t.weapon === 'blade').length,
    stalk: () => won.filter(t => t.style === 'stalk').length,
    alpha: () => won.filter(t => t.niche === 'alpha').length,
    blades: () => won.filter(t => t.weapon === 'blade').length,
    clean: () => stain ? 0 : won.length,
    far: () => new Set(won.map(t => t.system)).size,
    census: () => surveyed(hunt).filter(w => !start.worlds.includes(w)).length,
    stones: () => readSites(ruins) - start.sites,
  }[kind]();
  const value = Math.max(0, Math.min(goal, count));
  return {kind, value, goal, met: value >= goal, broken: kind === 'clean' && stain};
}
export type CallProgress = NonNullable<ReturnType<typeof callProgress>>;

/** Only a kept word leaves a mark. The caller makes sure that the hunter is aboard. */
export function reportCall(r: CallRegister, deeds: Deeds, jd: number): CallRegister {
  const p = callProgress(r, deeds);
  if (!p?.met || !validHuntDate(jd)) return r;
  return {version: 1, active: null, done: [...r.done, {kind: p.kind, jd}]};
}

const keys = (v: unknown, fields: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const whole = (n: number, max: number) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const isKind = (k: unknown) => typeof k === 'string' && Object.hasOwn(data.calls, k);
export function validCallRegister(value: unknown): value is CallRegister {
  const r = value as CallRegister;
  if (!keys(r, ['version', 'active', 'done']) || r.version !== 1 || !Array.isArray(r.done) || r.done.length > data.done ||
      !r.done.every(d => keys(d, ['kind', 'jd']) && isKind(d.kind) && validHuntDate(d.jd))) return false;
  const a = r.active;
  if (a === null) return true;
  return keys(a, ['kind', 'jd', 'start']) && isKind(a.kind) && validHuntDate(a.jd) && keys(a.start, ['takes', 'worlds', 'sites']) &&
    whole(a.start.takes, tuning.limits.takes) && whole(a.start.sites, ruinTuning.visits) && Array.isArray(a.start.worlds) && a.start.worlds.length <= tuning.limits.worlds &&
    new Set(a.start.worlds).size === a.start.worlds.length &&
    a.start.worlds.every(w => typeof w === 'string' && !!exoHuntBody({system: w.split('/')[0], body: w.split('/')[1]}));
}
export function readCallRegister(raw: string | null): CallRegister | null {
  if (raw === null) return newCallRegister();
  try { const value = JSON.parse(raw); return validCallRegister(value) ? value : null; } catch { return null; }
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
/** The slot of the register. An unknown one is kept as it is and closes the calls. */
export class CallSlot {
  register: CallRegister;
  readonly locked: boolean;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(CALLS_KEY) ?? null; } catch { /* Session only. */ }
    const known = readCallRegister(raw);
    this.locked = !known;
    this.register = known ?? newCallRegister();
  }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(CALLS_KEY);
      if (current === null && !this.register.active && !this.register.done.length) return true;
      if (current !== null && !readCallRegister(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(CALLS_KEY, text);
      return true;
    } catch { return false; }
  }
}
