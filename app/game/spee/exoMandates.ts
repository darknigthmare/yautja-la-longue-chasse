import data from './data/exoMandates.json';
import {bannedMark, type BannedRegister} from './exoBanned';
import {exoHuntBody, validHuntDate, type ExoWorld} from './exoBestiary';
import type {Site} from './exoMissions';
import {STAR_SYSTEMS, seedOf} from './starCatalog';
import {banishedAt, type Banished} from './starDuel';

/** The elders name an outlaw. Their pod lies on one world, they hide on another: read the first, find the second,
 * call them to a duel and bring them back alive. No honour here: matter, and a word kept. */
export const MANDATE_KEY = 'spee.exo.mandates';
export const mandateTuning = data;
export type MandateStep = 'trace' | 'hunt' | 'report';
export type Mandate = ExoWorld & {/** Where the pod came down. */ trace: string; jd: number; site: Site | null; step: MandateStep; alive: boolean};
export type MandateRegister = {version: 1; active: Mandate | null; done: (ExoWorld & {alive: boolean; jd: number})[]};
export const newMandates = (): MandateRegister => ({version: 1, active: null, done: []});

let fled: (ExoWorld & {trace: string})[] | undefined;
/** Every outlaw on a planet whose system holds another planet to come down on. */
function outlaws() {
  return fled ??= STAR_SYSTEMS.flatMap(s => {
    const lands = s.bodies.filter(b => b.kind === 'planet' && exoHuntBody({system: s.id, body: b.id}));
    return lands.flatMap(b => {
      const others = lands.filter(o => o !== b);
      return banishedAt(s.id, b.id) && others.length ? [{system: s.id, body: b.id, trace: others[seedOf('capsule/' + s.id + '/' + b.id) % others.length].id}] : [];
    });
  });
}
export const outlaw = (m: ExoWorld) => banishedAt(m.system, m.body) as Banished;
/** Same book, same names. An outlaw already met on foot is no longer sought. */
export function mandateOffers(r: MandateRegister, met: BannedRegister) {
  const free = outlaws().filter(w => !bannedMark(met, w) && !r.done.some(d => d.system === w.system && d.body === w.body)), out: typeof free = [];
  for (let i = 0; i < data.offers && free.length; i++) out.push(free.splice(seedOf('mandat/' + r.done.length + '/' + i) % free.length, 1)[0]);
  return out;
}
export const mandateWords = (w: ExoWorld) => data.words[seedOf('motif/' + w.system + '/' + w.body) % data.words.length];
export const traceWords = (w: ExoWorld) => data.trace[seedOf('trace/' + w.system + '/' + w.body) % data.trace.length];

export function acceptMandate(r: MandateRegister, met: BannedRegister, w: ExoWorld, jd: number): MandateRegister {
  const o = mandateOffers(r, met).find(q => q.system === w.system && q.body === w.body);
  return r.active || !o || r.done.length >= data.done || !validHuntDate(jd) ? r : {...r, active: {...o, jd, site: null, step: 'trace', alive: false}};
}
export const dropMandate = (r: MandateRegister): MandateRegister => r.active ? {...r, active: null} : r;
export const readTrace = (r: MandateRegister): MandateRegister => r.active?.step === 'trace' && r.active.site ? {...r, active: {...r.active, step: 'hunt'}} : r;
/** The outlaw was met: in bonds, or beyond any question. */
export const settleMandate = (r: MandateRegister, w: ExoWorld, alive: boolean): MandateRegister =>
  r.active && r.active.step !== 'report' && r.active.system === w.system && r.active.body === w.body ? {...r, active: {...r.active, step: 'report', alive}} : r;
export function reportMandate(r: MandateRegister, jd: number): MandateRegister {
  const m = r.active; if (m?.step !== 'report' || !validHuntDate(jd)) return r;
  return {version: 1, active: null, done: [...r.done, {system: m.system, body: m.body, alive: m.alive, jd}]};
}

const keys = (v: unknown, fields: readonly string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const within = (n: unknown, max: number) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= max;
const known = (w: ExoWorld) => outlaws().find(o => o.system === w.system && o.body === w.body);
export function readMandates(raw: string | null): MandateRegister | null {
  if (raw === null) return newMandates();
  try {
    const r = JSON.parse(raw) as MandateRegister, m = r?.active, seen = new Set<string>();
    if (!keys(r, ['version', 'active', 'done']) || r.version !== 1 || !Array.isArray(r.done) || r.done.length > data.done) return null;
    if (!r.done.every(d => keys(d, ['system', 'body', 'alive', 'jd']) && typeof d.alive === 'boolean' && validHuntDate(d.jd) && !!known(d) && seen.size < seen.add(d.system + '/' + d.body).size)) return null;
    if (m === null) return r;
    return keys(m, ['system', 'body', 'trace', 'jd', 'site', 'step', 'alive']) && known(m)?.trace === m.trace && !seen.has(m.system + '/' + m.body) && validHuntDate(m.jd) && ['trace', 'hunt', 'report'].includes(m.step) &&
      typeof m.alive === 'boolean' && (m.step === 'report' || !m.alive) &&
      (m.site === null ? m.step !== 'hunt' : keys(m.site, ['lat', 'lon', 'heading']) && within(m.site.lat, 90) && within(m.site.lon, 180) && within(m.site.heading, Math.PI)) ? r : null;
  } catch { return null; }
}
