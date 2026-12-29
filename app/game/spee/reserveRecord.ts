import {countryOf, reserveById, RESERVE_ID} from './exoReserve';
import {capsuleAt, deployment, releaseAt, type LandedPod, type ReserveFall} from './reserveFlight';
import {award, HZ, inPlay, lowWays, preyData, preyOf, readReserve, validOrder, type PreyMode, type ReserveOrder, type ReserveHunt, type ReserveRegister} from './reservePrey';
import type {SpeeState} from './simulation';

export type KinState = {hold: number; since: number | null};
export type ReserveField = {hunt: ReserveHunt; kin: KinState; fall?: ReserveFall; pod?: LandedPod};
type Receipt = {order: ReserveOrder; outcome: PreyMode[]; seconds: number};
export type ReserveLog = {register: ReserveRegister; field?: ReserveField; receipt?: Receipt};

/** A sealed report contains only the order and the outcome. It cannot grant
 * the award again when the pilot docks, resumes or goes looking for another star. */
export function reportOf(book: ReserveLog, receipt = book.receipt) {
  const entry = book.register.hunts.at(-1);
  if (!receipt || !entry) return;
  const {order, seconds, outcome} = receipt;
  const {faults, captured, killed, escaped, lost} = entry;
  const prey = order.prey.map((id,i)=>({id, name:preyOf(id).name, mode:outcome[i]}));
  return {order, seconds, faults, captured, killed, escaped, lost, prey,
    left:prey.length-captured-killed-escaped,
    reward:lost ? {kits:0,charge:0} : award(entry,faults,order.doctrine)};
}

const bounded = (n: number, lo = 0, hi = 1e10) => Number.isFinite(n) && n >= lo && n <= hi;
const whole = (n: number, hi = 1e10) => Number.isInteger(n) && bounded(n, 0, hi);
const inside = (x: number) => bounded(x, -20000, 20000);
const point = (p: {x: number; z: number}) => !!p && inside(p.x) && inside(p.z);
const modes = ['run','hold','aim','fire','stunned','taken','dead','board','gone'];
const angle = (n: number) => bounded(n, -Math.PI * 2, Math.PI * 2);

/** The route must be traversable in order, not just a list of known places.
 * During a drop the hunter's footprint and the celestial log must also agree. */
export function validReserve(s: SpeeState, b: ReserveLog) {
  if (!b?.register || !readReserve(JSON.stringify(b.register), id => !!reserveById(id))) return false;
  const r = b.field;
  if (b.receipt !== undefined) {
    const v=b.receipt, last=b.register.hunts.at(-1);
    if (!v || !last || r!==undefined || !whole(v.seconds) || !v.order?.transport ||
      !validOrder(v.order,reserveById(last.world)) || v.order.doctrine!==last.doctrine ||
      !Array.isArray(v.outcome) || v.outcome.length!==v.order.prey.length ||
      !v.outcome.every(m=>modes.includes(m))) return false;
    const count=(m:PreyMode)=>v.outcome.filter(a=>a===m).length;
    if(last.captured!==count('taken') || last.killed!==count('dead') || last.escaped!==count('gone') ||
      !last.lost && last.captured+last.killed+last.escaped!==v.outcome.length)return false;
  }
  if (r === undefined) return true;
  const h = r?.hunt, o = h?.order, w = reserveById(o?.world), e = s.space?.exo;
  if (!w || !validOrder(o, w) || s.phase !== 'space' || !e || e.body !== w.body ||
    s.space?.interstellar?.systemId !== RESERVE_ID || !r.kin || !bounded(r.kin.hold, 0, preyData.kin.seconds) ||
    r.kin.since !== null && (!whole(r.kin.since, h.tick) || !w.works.some(work => work.kind === 'post'))) return false;
  const k = countryOf(w.body)!;
  const known = (id: string) => o.prey.includes(id);
  if (!whole(h.tick) || !bounded(h.units, -1e-8, 1) || !whole(h.hold, HZ * preyData.extractS) ||
    !['start','hunt','extract','home','lost'].includes(h.phase) ||
    !Array.isArray(h.faulted) || !h.faulted.every(known) || new Set(h.faulted).size !== h.faulted.length ||
    h.faults !== h.faulted.length || !Array.isArray(h.prey) || h.prey.length !== o.prey.length) return false;
  const graph = lowWays(k);
  for (const [i, p] of h.prey.entries()) {
    if (!p || p.n !== i || p.id !== o.prey[i] || !modes.includes(p.mode) || !point(p) ||
      !bounded(p.hp, 0, preyOf(p.id).hp) || !bounded(p.stun) || !whole(p.since, h.tick) ||
      !whole(p.until) || !angle(p.heading) || !bounded(p.pace, 0, 20) ||
      !bounded(p.walked) || !bounded(p.stuck) || !whole(p.shaken, h.tick) ||
      !whole(p.round, preyOf(p.id).burst) || !whole(p.salvo) || !whole(p.hold, HZ * preyData.capture.seconds) ||
      !bounded(p.seen, -1e6, h.tick) || Math.abs(p.side) !== 1 || p.lock !== undefined && !point(p.lock) ||
      p.spotted !== null && !point(p.spotted) || !graph.has(p.place) || !Array.isArray(p.way) ||
      p.way.length > graph.size || !Array.isArray(p.leg) || p.leg.length > 1024 ||
      !p.leg.every(q => Array.isArray(q) && q.length === 2 && q.every(inside))) return false;
    let place = p.place;
    for (let j = p.way.length - 1; j >= 0; j--) {
      if (!graph.get(place)?.some(t => t.to === p.way[j])) return false;
      place = p.way[j];
    }
  }
  if (h.phase !== 'lost' && (h.prey.some(inPlay) !== (h.phase === 'start' || h.phase === 'hunt') ||
    (h.phase === 'start') !== (h.tick < o.headStart * HZ))) return false;
  if (!Array.isArray(h.shots) || h.shots.length > 32 || !h.shots.every(t => t && known(t.id) &&
    point(t.from) && point(t.to) && inside(t.from.y) && inside(t.to.y) && whole(t.since, h.tick) &&
    whole(t.until) && t.until > h.tick) || !Array.isArray(h.tracks) || h.tracks.length > preyData.tracks.most * h.prey.length ||
    !h.tracks.every(t => t && known(t.id) && point(t) && whole(t.tick, h.tick) && angle(t.heading) && typeof t.wet === 'boolean')) return false;
  const a = r.fall;
  const d = deployment(o);
  if (r.pod !== undefined) {
    if (!o.transport || o.transport === 'parachute' || !point(r.pod) || !angle(r.pod.heading)) return false;
    const origin = releaseAt(k, o);
    if (Math.hypot(r.pod.x - origin.x, r.pod.z - origin.z) > 48) return false;
    if (a) {
      const expected = capsuleAt(a, r.pod.heading);
      if (a.frame < d.land * 2 || expected.x !== r.pod.x || expected.z !== r.pod.z) return false;
    }
  } else if (o.transport && o.transport !== 'parachute' && (!a || a.frame >= d.land * 2)) return false;
  if (a === undefined) return true;
  if (!o.transport || !e.onFoot || e.underground || !a || !whole(a.frame, d.ready * 2 - 1) ||
    !point(a) || !bounded(Math.hypot(a.vx, a.vz), 0, 10.001) || typeof a.blocked !== 'boolean' ||
    typeof a.hurry !== 'boolean' || a.hurry && a.frame >= d.cargo * 2 ||
    h.phase !== 'start' && h.phase !== 'hunt' || h.shots.length || h.faults ||
    Math.abs(h.tick + h.units - Math.max(0, a.frame - d.preyReady * 2) * HZ / 60) > 1e-6) return false;
  const origin = releaseAt(k, o), footprint = k.point(a.x, a.z);
  return Math.hypot(a.x - origin.x, a.z - origin.z) <= .001 + Math.max(0, a.frame - d.release * 2) / 6 &&
    Math.abs(e.lat - footprint.lat) < 1e-8 && Math.abs(e.lon - footprint.lon) < 1e-8;
}
