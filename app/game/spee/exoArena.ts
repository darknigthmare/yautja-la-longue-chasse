import data from './data/exoArena.json' with {type: 'json'};
import banned from './data/exoBanned.json' with {type: 'json'};
import {bannedAim, stepBanned, type BannedCue, type BannedFoe, type BannedInput, type FoeStats} from './exoBanned';
import {rangeTo, surfaceFrame, wrap, type ExoPoint} from './exoTerrain';
import {guestOf,guestLessons,guestRival,type GuestId} from './guestPath';
import type {EntryGesture} from './arenaGestures';
import type {ReserveCountry} from './exoReserve';

/** The career of the arena, after `docs/the-pit/CARRIERE_DE_L_ARENE.md`: six ranks of three evenings, thirty fighters,
 * and a training ring. Every bout is the open duel of the planets, blades only. No skull is taken here, so no honour is given. */
export const ARENA_KEY = 'spee.exo.arena';
export const arenaTuning = data;
type Family = keyof typeof data.families;
export type ArenaRival = {id: string; name: string; tier: number; style: string; family: Family; gesture: EntryGesture; entry: string; wrist: string; pole?: string};
export const ARENA_RIVALS = data.rivals as readonly ArenaRival[];
export const arenaRival = (id: string) => {
  const guest=guestOf(id);
  return guest?guestRival(guest):ARENA_RIVALS.find(r=>r.id===id);
};
export type EventKind = 'duel' | 'relay' | 'melee' | 'champion';
export type ArenaEvent = {id: string; tier: number; kind: EventKind; name: string; rivals: readonly string[]};
const five = (tier: number) => ARENA_RIVALS.slice(tier * 5, tier * 5 + 5).map(r => r.id);
/** Eighteen evenings, in the order of the career. The fourth rank meets its three partners at once. */
export const ARENA_EVENTS: readonly ArenaEvent[] = data.titles.flatMap((_, tier): ArenaEvent[] => {
  const [a, b, c, d, e] = five(tier), at = 'rang-' + (tier + 1), all = tier === 3;
  return [{id: at + '-duel', tier, kind: 'duel', name: 'Duel d’entrée', rivals: [a]}, {id: at + '-relais', tier, kind: all ? 'melee' : 'relay', name: all ? 'Mêlée à trois' : 'Relais', rivals: [b, c, d]}, {id: at + '-champion', tier, kind: 'champion', name: 'Champion du rang', rivals: [e]}];
});
export type LessonId = 'parry' | 'dodge' | 'heavy' | 'riposte' | 'aim';
export const LESSONS = data.lessons as readonly {id: LessonId; name: string; text: string}[];
/** What the council calls: the next evening of the career or one already won, a beaten rival alone, a whole rank in one breath, a lesson. */
export type ArenaOrder = {kind:'guest';id:GuestId} | {kind: 'event'; id: string} | {kind: 'free'; id: string} | {kind: 'series'; tier: number} | {kind: 'lesson'; id: LessonId};

export type ArenaRegister = {version: 1; /** Evenings of the career won, in order. */ won: number; lessons: LessonId[]; /** Ranks held in one breath. */ series: number[]; /** Free duels won. */ free: number};
export const newArena = (): ArenaRegister => ({version: 1, won: 0, lessons: [], series: [], free: 0});
export const arenaTitle = (r: ArenaRegister) => r.won < 3 ? 'Sans titre' : data.titles[Math.floor(r.won / 3) - 1];
export const beaten = (r: ArenaRegister, rival: string) => ARENA_EVENTS.slice(0, r.won).some(e => e.rivals.includes(rival));
const whole = (v: unknown, most: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most;
/** Nothing is ever written over a register that this version cannot read. */
export function readArena(raw: string | null): ArenaRegister | null {
  if (raw === null) return newArena();
  try {
    const v = JSON.parse(raw) as ArenaRegister, names = ['version', 'won', 'lessons', 'series', 'free'];
    if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length !== names.length || !names.every(k => Object.hasOwn(v, k)) || v.version !== 1) return null;
    const lessons = Array.isArray(v.lessons) && v.lessons.every(l => LESSONS.some(q => q.id === l)) && new Set(v.lessons).size === v.lessons.length;
    const series = Array.isArray(v.series) && v.series.every(t => whole(t, 5) && v.won >= (t + 1) * 3) && new Set(v.series).size === v.series.length;
    return whole(v.won, ARENA_EVENTS.length) && whole(v.free, 1e6) && lessons && series ? v : null;
  } catch { return null; }
}
/** Who waits behind the gate for this order, or null when the council refuses it. */
export function lineup(r: ArenaRegister, o: ArenaOrder): {tier: number; kind: EventKind | 'free' | 'series' | 'lesson' | 'guest'; name: string; rivals: readonly string[]; first: boolean} | null {
  if(o.kind==='guest'){
    const id=guestOf(o.id);if(!id)return null;
    const {tier,style}=guestLessons[id];
    return {tier,kind:'guest',name:style,rivals:[id],first:false};
  }
  if (o.kind === 'event') { const i = ARENA_EVENTS.findIndex(e => e.id === o.id), e = ARENA_EVENTS[i]; return !e || i > r.won ? null : {...e, first: i === r.won}; }
  if (o.kind === 'free') { const v = ARENA_RIVALS.find(r=>r.id===o.id); return v && beaten(r, v.id) ? {tier: v.tier, kind: 'free', name: 'Duel libre', rivals: [v.id], first: false} : null; }
  if (o.kind === 'series') return whole(o.tier, 5) && r.won >= (o.tier + 1) * 3 ? {tier: o.tier, kind: 'series', name: 'Série du rang ' + (o.tier + 1), rivals: five(o.tier), first: !r.series.includes(o.tier)} : null;
  const l = LESSONS.find(q => q.id === o.id); return l ? {tier: 0, kind: 'lesson', name: l.name, rivals: o.id === 'aim' ? [] : [data.training.partner], first: !r.lessons.includes(l.id)} : null;
}

/** The numbers of a fighter: their rank, their school, and the weight of the evening. */
export function rivalStats(rival: ArenaRival, kind: EventKind | 'free' | 'series' | 'lesson' | 'guest'): FoeStats {
  const b = data.base, f = data.families[rival.family] as Record<string, number> & {circleTicks?: number[]}, t = rival.tier, champion = kind === 'champion';
  const full = champion ? b.championHp + b.championPerTier * t : b.hp * (b.factor + b.factorPerTier * (t + 1)) * (kind === 'melee' ? b.melee / (b.factor + b.factorPerTier * (t + 1)) : 1);
  const guest=guestOf(rival.id);
  return {hp: Math.round(full), speed: b.speed + b.speedPerTier * t + (f.speed ?? 0), damage: Math.round(b.damage + b.damagePerTier * t + (f.damage ?? 0) + (champion ? b.championDamage : 0)), blows: f.blows,
    tell: Math.round(b.tell - b.tellPerTier * t + (f.tell ?? 0)), gap: b.gap, recover: Math.round(b.recover - b.recoverPerTier * t + (f.recover ?? 0) - (champion ? b.championRecover : 0)), bolt: 0, shots: 0,
    circleM: f.circleM, circleTicks: f.circleTicks, startM: f.startM, reach: f.reach, lunge: f.lunge, answer: f.answer, breaks: f.breaks,...(guest?guestLessons[guest].stats:{})};
}
export function rivalFoe(rival: ArenaRival, kind: Parameters<typeof rivalStats>[1], at: ExoPoint, heading: number, side: 1 | -1): BannedFoe {
  const stats = rivalStats(rival, kind);
  return {who: {system: 'arene', body: rival.id, name: rival.name, rank: 0}, look: rival.id, id: rival.id, stats, masked: kind!=='guest', gesture: rival.gesture, tick: 0, units: 0, at, heading, mode: 'close', since: 0, until: 1e9, hp: stats.hp, full: stats.hp, side, blow: 0, hit: false,
    veiled: false, shown: 0, shots: 0, bolts: [], oath: 'sworn', faithless: false, healed: true, wrecked: false, hold: 0, torn: false, pace: 0, blocked: 0};
}

export type ArenaPhase = 'enter' | 'gesture' | 'fight' | 'between' | 'won' | 'lost';
export type LostBy = 'fall' | 'clock' | 'law' | 'ring';
export type ArenaCue = BannedCue | {type: 'enter' | 'warn' | 'flame' | 'gong' | 'fault' | 'cheer' | 'target' | 'stone'; at: ExoPoint};
export type ArenaBout = {
  order: ArenaOrder; line: NonNullable<ReturnType<typeof lineup>>; phase: ArenaPhase; tick: number; units: number; since: number; stage: number;
  foes: BannedFoe[]; /** Ticks of the present round. */ clock: number; faults: number; outside: number; lostBy?: LostBy; cheer: number;
  trap: {spot: number; from: number} | null; round: number;
  /** A lesson: what is done, and the ticks since the first success. */ done: number; run: number; struck: number[];
};
export type ArenaInput = Omit<BannedInput, 'wait' | 'open' | 'clear'> & {/** Health left, and the most of it. */ health: number; full: number; high: number};
const {hz, trap, training} = data;
/** Those who sleep in the hall beside the ring: each once killed a hunter. `at`: where they stand, `turn`: degrees they face, from the north. */
export type Captive = {id: string; name: string; what: string; text: string; at: number[]; turn: number; tall?: number; body?: string; skin?: string; coat?: string; legs?: string; hair?: string};
export const CAPTIVES = data.hall.captives as readonly Captive[];
/** Whose pod the hunter stands before. */
export function captiveBy(x: number, z: number): Captive | null {
  let best: Captive | null = null, near = Infinity;
  for (const c of CAPTIVES) { const d = Math.hypot(x - c.at[0], z - c.at[1]); if (d < (c.body ? data.hall.readM : data.hall.beastM) && d < near) { near = d; best = c; } }
  return best;
}
/** Metres of the plan of the country. */
export function flat(k: ReserveCountry, p: ExoPoint) { const {up} = surfaceFrame(p), r = k.radius; return k.local(up.x * r, up.y * r, up.z * r); }
const centre = (b: ArenaBout): [number, number] => b.line.kind === 'lesson' ? [training.at[0], training.at[1]] : [0, 0];
const ringOf = (b: ArenaBout) => b.line.kind === 'lesson' ? training.r : data.ringM;
const melee = (b: ArenaBout) => b.line.kind === 'melee';
/** Where the hunter stands when the gate closes, and where they look. */
export function arenaStart(b: ArenaBout) {
  const [x, z] = centre(b);
  return b.line.kind === 'lesson' ? b.line.rivals.length ? {x, z: z + 4, look: [x, z - 6]} : {x, z: z + 5, look: [x, z - 18]} : {x: x - 7.5, z, look: [x + 20, z]};
}
export function openBout(k: ReserveCountry, register: ArenaRegister, order: ArenaOrder): ArenaBout | null {
  const line = lineup(register, order); if (!line) return null;
  const b: ArenaBout = {order, line, phase: 'enter', tick: 0, units: 0, since: 0, stage: 0, foes: [], clock: 0, faults: 0, outside: 0, cheer: .5, trap: null, round: 0, done: 0, run: 0, struck: []};
  call(k, b); return b;
}
/** The gate gives the next ones, or all of them. */
function call(k: ReserveCountry, b: ArenaBout) {
  const ids = melee(b) ? b.line.rivals : b.line.rivals.slice(b.stage, b.stage + 1), lesson = b.line.kind === 'lesson', [x, z] = centre(b);
  b.foes = b.foes.filter(f => !f.gone).concat(ids.map((id, i) => rivalFoe(arenaRival(id)!, b.line.kind, lesson ? k.point(x, z - 5) : k.point(18.6, (i - (ids.length - 1) / 2) * 1.9), lesson ? Math.PI : -Math.PI / 2, i % 2 ? -1 : 1)));
  b.phase = 'enter'; b.since = b.tick; b.clock = 0; b.trap = null; b.round = 0;
}
export const standing = (b: ArenaBout) => b.foes.filter(f => f.mode !== 'down' && f.mode !== 'dead' && f.leaving === undefined);
/** Seconds left on the hourglass. */
export const clockLeft = (b: ArenaBout) => Math.max(0, (b.line.kind === 'lesson' ? training.seconds : melee(b) ? data.meleeClockS : data.clockS) - (b.line.kind === 'lesson' ? b.run : b.clock) / hz);
/** The grid of the floor: which disc burns, and how. No fire in a melee, in a lesson, or before the first duel is known. */
export function trapAt(b: ArenaBout): {x: number; z: number; r: number; state: 'warn' | 'fire'; k: number} | null {
  if (!b.trap) return null;
  const warn = trap.warnTicks - trap.warnPerTier * b.line.tier, t = b.tick - b.trap.from, [x, z] = trap.spots[b.trap.spot];
  return t < warn ? {x, z, r: trap.radiusM, state: 'warn', k: t / warn} : t < warn + trap.activeTicks ? {x, z, r: trap.radiusM, state: 'fire', k: (t - warn) / trap.activeTicks} : null;
}

/** Plays the bout. Changes `b` in place; the harm it returns never takes the last breath of the hunter. */
export function stepArena(k: ReserveCountry, b: ArenaBout, seconds: number, o: ArenaInput) {
  const harm: {id: string; damage: number}[] = [], cues: ArenaCue[] = [], {radius} = k, me = flat(k, o.at), [cx, cz] = centre(b), ring = ringOf(b), lesson = b.line.kind === 'lesson' ? (b.order as {id: LessonId}).id : null;
  let left = o.health; const hurt = (id: string, damage: number) => { const d = Math.min(lesson ? training.harm : Math.round(damage), Math.floor(left) - 1); if (d > 0) { left -= d; harm.push({id, damage: d}); } };
  const cue = (type: Exclude<ArenaCue['type'], 'count'>, at: ExoPoint = o.at) => cues.push({type, at} as ArenaCue);
  const end = (phase: 'won' | 'lost', by?: LostBy) => { b.phase = phase; b.since = b.tick; b.lostBy = by; b.trap = null; b.cheer = phase === 'won' ? 1 : .35; for (const f of standing(b)) Object.assign(f, {mode: 'swear', since: f.tick, until: 1e9, pace: 0}); cue('gong'); };
  if (b.phase === 'fight') {
    // Blades, and faces that can be seen: the stands count the rest.
    if (o.unfair && lesson !== 'aim') {
      b.faults++; cue('fault'); b.cheer = 0; if (b.faults >= data.faults && !lesson) { end('lost', 'law'); return {harm, cues}; }
    }
    const before = new Map(b.foes.map(f => [f, {mode: f.mode, blow: f.blow, hit: f.hit}])), hot = trapAt(b);
    const open = (p: ExoPoint) => {
      const q = flat(k, p), far = Math.hypot(q.x - cx, q.z - cz); if (far > ring) return false;
      // A veteran does not walk into the fire; whoever is already in it may leave.
      return !hot || b.line.tier < 2 || Math.hypot(q.x - hot.x, q.z - hot.z) > hot.r + .3;
    };
    for (const f of standing(b)) {
      const now = flat(k, f.at), inside = !!hot && Math.hypot(now.x - hot.x, now.z - hot.z) <= hot.r + .3;
      const s = stepBanned(f, seconds, {...o, unfair: false, veiled: false, holding: false, wait: standing(b).some(q => q !== f && (q.mode === 'tell' || q.mode === 'strike')), open: inside ? p => { const q = flat(k, p); return Math.hypot(q.x - hot!.x, q.z - hot!.z) > Math.hypot(now.x - hot!.x, now.z - hot!.z) && Math.hypot(q.x - cx, q.z - cz) < ring; } : open, clear: () => true});
      for (const h of s.harm) hurt(h.id, h.damage);
      cues.push(...s.cues); if (lesson) learn(b, f, before.get(f)!, s.cues, o, lesson);
      if (s.cues.some(c => c.type === 'wound' || c.type === 'reached')) b.cheer = Math.min(1, b.cheer + .22);
      if (lesson && f.hp < f.full * .3) f.hp = f.full;
    }
    apart(k, b, cx, cz, ring);
  }
  b.units += seconds * hz;
  while (b.units >= 1 - 1e-9) {
    b.units -= 1; b.tick++; const t = b.tick - b.since; b.cheer += ((b.phase === 'won' ? .9 : .28) - b.cheer) * .012;
    // The beaten rise and leave the ring to the others.
    for (const f of b.foes) if (f.leaving !== undefined && !f.gone && b.phase !== 'won') { f.leaving++; if (f.leaving > 1.6 * hz) { f.mode = 'close'; const q = flat(k, f.at), way = Math.atan2(26 - q.x, q.z); f.heading = way; f.at = k.point(q.x + Math.sin(way) * 2.6 / hz, q.z - Math.cos(way) * 2.6 / hz); f.pace = 2.6; if (q.x > 24) f.gone = true; } }
    if (b.phase === 'enter') {
      if (t === 1) cue('enter', b.foes[0]?.at);
      const walk = lesson ? .6 : data.enterS, fresh = standing(b);
      if (!lesson) fresh.forEach((f, i) => { const q = flat(k, f.at), gx = 5.6, gz = (i - (fresh.length - 1) / 2) * 3.4, d = Math.hypot(gx - q.x, gz - q.z), v = Math.min(d, 3.7 / hz); if (d > .02) { const way = Math.atan2(gx - q.x, q.z - gz); f.at = k.point(q.x + Math.sin(way) * v, q.z - Math.cos(way) * v); f.heading = way; f.pace = d > .3 ? 3.7 : 0; } });
      if (t >= walk * hz) { b.phase = 'gesture'; b.since = b.tick; for (const f of fresh) Object.assign(f, {mode: 'swear', since: f.tick, until: f.tick + data.gestureS * hz, pace: 0, heading: rangeTo(f.at, o.at, radius).bearing}); if (fresh[0]) cue('sworn', fresh[0].at); }
    } else if (b.phase === 'gesture') {
      for (const f of standing(b)) f.tick++;
      if (t >= data.gestureS * hz) { b.phase = 'fight'; b.since = b.tick; for (const f of standing(b)) Object.assign(f, {mode: 'circle', since: f.tick, until: f.tick + 24}); cue('gong'); }
    } else if (b.phase === 'fight') {
      b.clock++; if (b.done) b.run++;
      if (lesson) { if (b.done >= training.goal) end('won'); else if (b.run > training.seconds * hz) { b.done = 0; b.run = 0; b.struck = []; cue('fault'); } continue; }
      const far = Math.hypot(me.x - cx, me.z - cz);
      b.outside = far > data.edgeM ? b.outside + 1 : 0; if (b.outside > data.edgeS * hz) { end('lost', 'ring'); break; }
      if (left <= data.loseAt) { end('lost', 'fall'); break; }
      grid(k, b, o, me, hurt, cue);
      for (const f of b.foes) if (f.mode === 'down' && f.leaving === undefined) f.leaving = 0;
      if (!standing(b).length) {
        if (!melee(b) && b.stage + 1 < b.line.rivals.length) { b.phase = 'between'; b.since = b.tick; b.stage++; b.trap = null; b.cheer = 1; cue('cheer'); }
        else end('won');
        break;
      }
      // The sand has run out: the one who kept the greater share of life holds the ring.
      if (clockLeft(b) <= 0) {
        const held = melee(b) ? b.foes : standing(b), share = held.reduce((n, f) => n + f.hp / f.full, 0) / held.length;
        if (left / o.full <= share) end('lost', 'clock');
        else if (!melee(b) && b.stage + 1 < b.line.rivals.length) { for (const f of standing(b)) Object.assign(f, {mode: 'down', leaving: 0, since: f.tick, until: 1e9}); b.phase = 'between'; b.since = b.tick; b.stage++; b.trap = null; cue('cheer'); }
        else end('won');
        break;
      }
    } else if (b.phase === 'between' && t >= data.betweenS * hz) call(k, b);
  }
  return {harm, cues};
}
/** Two bodies never share one place. */
function apart(k: ReserveCountry, b: ArenaBout, cx: number, cz: number, ring: number) {
  const list = standing(b);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const p = flat(k, list[i].at), q = flat(k, list[j].at), d = Math.hypot(q.x - p.x, q.z - p.z), gap = 2.1 - d; if (gap <= 0) continue;
    const u = d > .01 ? (q.x - p.x) / d : 1, v = d > .01 ? (q.z - p.z) / d : 0, m = Math.min(gap / 2, .06);
    for (const [f, a, s] of [[list[i], p, -1], [list[j], q, 1]] as const) { const x = a.x + u * m * s, z = a.z + v * m * s; if (Math.hypot(x - cx, z - cz) < ring) f.at = k.point(x, z); }
  }
}
/** The grid burns one disc after the other, and spares nobody. */
function grid(k: ReserveCountry, b: ArenaBout, o: ArenaInput, me: {x: number; z: number}, hurt: (id: string, damage: number) => void, cue: (type: 'warn' | 'flame' | 'beaten', at?: ExoPoint) => void) {
  if (melee(b)||b.order.kind==='guest') return;
  const period = trap.periodTicks - trap.periodPerTier * b.line.tier, warn = trap.warnTicks - trap.warnPerTier * b.line.tier;
  if (b.trap && b.tick - b.trap.from >= warn + trap.activeTicks) b.trap = null;
  if (b.clock % period === 0) { b.trap = {spot: b.round++ % trap.spots.length, from: b.tick}; const [x, z] = trap.spots[b.trap.spot]; cue('warn', k.point(x, z)); }
  const hot = trapAt(b); if (hot?.state !== 'fire') return;
  const t = b.tick - b.trap!.from - warn; if (t % trap.pulseTicks) return;
  const damage = Math.round((trap.damage + trap.damagePerTier * b.line.tier) / 3); if (!t) cue('flame', k.point(hot.x, hot.z));
  if (!o.dodging && o.high < .8 && Math.hypot(me.x - hot.x, me.z - hot.z) < hot.r) hurt('grille', damage);
  for (const f of standing(b)) {
    const q = flat(k, f.at); if (Math.hypot(q.x - hot.x, q.z - hot.z) >= hot.r) continue;
    f.hp = Math.max(0, f.hp - damage); if (!f.hp) { Object.assign(f, {mode: 'down', since: f.tick, until: 1e9, hold: 0}); cue('beaten', f.at); }
  }
}
/** What a lesson counts. */
function learn(b: ArenaBout, f: BannedFoe, was: {mode: BannedFoe['mode']; hit: boolean}, cues: readonly BannedCue[], o: ArenaInput, id: LessonId) {
  const said = (t: BannedCue['type']) => cues.some(c => c.type === t); let good = 0;
  if (id === 'parry') good = Number(o.parried && said('reel'));
  // The blade went by: the same strike ended without having touched.
  else if (id === 'dodge') good = Number(was.mode === 'strike' && f.mode !== 'strike' && !was.hit && !f.hit && bannedAim(f, o).distance < banned.melee.startM && !said('reel'));
  else if (id === 'heavy') good = Number((was.mode === 'circle' || was.mode === 'close') && said('reel') && !!o.weapon);
  else if (id === 'riposte') good = Number((was.mode === 'recover' || was.mode === 'reel') && said('wound'));
  if (id === 'dodge' && said('reached')) { b.done = 0; b.run = 0; }
  if (good) { b.done++; b.cheer = Math.min(1, b.cheer + .3); }
}
/** The standing stones of the last lesson. True when this shot meets a fresh one. */
export function hitTarget(k: ReserveCountry, b: ArenaBout, o: Pick<ArenaInput, 'at' | 'heading'>, reachM: number) {
  if (b.phase !== 'fight' || b.line.kind !== 'lesson' || (b.order as {id: string}).id !== 'aim') return -1;
  return training.targets.findIndex(([x, z], i) => { const w = rangeTo(o.at, k.point(x, z), k.radius); return !b.struck.includes(i) && w.distance <= reachM && Math.abs(wrap(w.bearing - o.heading)) < Math.atan2(.75, w.distance) + .05; });
}
export function strikeTarget(b: ArenaBout, i: number) { if (i >= 0) { b.struck.push(i); b.done = b.struck.length; } }

/** The register after a bout. A first victory brings a dressing and some charge, never honour. */
export function settle(r: ArenaRegister, b: ArenaBout): {register: ArenaRegister; reward: {kits: number; charge: number} | null; title: string | null} {
  if (b.phase !== 'won'||b.order.kind==='guest') return {register: r, reward: null, title: null};
  const {order: o, line} = b, reward = line.first ? data.reward : null;
  if (o.kind === 'event') { const next = line.first ? {...r, won: r.won + 1} : r; return {register: next, reward, title: line.first && next.won % 3 === 0 ? arenaTitle(next) : null}; }
  if (o.kind === 'series') return {register: line.first ? {...r, series: [...r.series, o.tier].sort()} : r, reward, title: null};
  if (o.kind === 'lesson') return {register: line.first ? {...r, lessons: [...r.lessons, o.id]} : r, reward: null, title: null};
  return {register: {...r, free: r.free + 1}, reward: null, title: null};
}
