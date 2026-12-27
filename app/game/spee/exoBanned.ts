import data from './data/exoBanned.json' with {type: 'json'};
import tuning from './data/exoHuntTuning.json' with {type: 'json'};
import {validHuntDate, type ExoWorld} from './exoBestiary';
import {rangeTo, spatialHash, travel, wrap, type ExoPoint} from './exoTerrain';
import {banishedAt, type Banished} from './starDuel';
import {seedOf} from './starCatalog';
import type {EntryGesture} from './arenaGestures';

/** A banished hunter met on foot. They follow under their veil, fire with three red dots, and can be called to a duel:
 * masks down, blades only. Beaten without that oath, they start the count of their bracelet.
 * A mark is not a skull: no honour comes from here. */
export const BANNED_KEY = 'spee.exo.banned';
export const bannedTuning = data;
const {hz} = tuning.clock, rad = Math.PI / 180, {aim, care, duel, end, guard, melee, shadow, wounds} = data;
export type BannedMode = 'shadow' | 'aim' | 'close' | 'circle' | 'tell' | 'strike' | 'recover' | 'reel' | 'care' | 'swear' | 'down' | 'spent' | 'dead';
/** The oath: never asked, given, broken by them, or stained by the hunter. */
export type Oath = 'none' | 'sworn' | 'broken' | 'stained';
export type BannedCue = {type: 'follow' | 'laser' | 'shot' | 'close' | 'tell' | 'wound' | 'turned' | 'reached' | 'reel' | 'care' | 'sworn' | 'broken' | 'stained' | 'down' | 'beaten' | 'count' | 'torn' | 'burst' | 'taken'; at: ExoPoint; left?: number};
export type BannedShot = {from: ExoPoint; to: ExoPoint; since: number; until: number};
export type BannedFoe = {
  who: Banished; look: string; tick: number; units: number; at: ExoPoint; heading: number; mode: BannedMode; since: number; until: number;
  hp: number; full: number; side: number; blow: number; hit: boolean; veiled: boolean; shown: number; shots: number; bolts: BannedShot[];
  oath: Oath; faithless: boolean; healed: boolean; wrecked: boolean; hold: number; torn: boolean; pace: number; /** Times in a row without a line of fire. */ blocked: number; /** Where the next shot is fixed. */ blowAt?: ExoPoint;
  /** An enforcer of the clans: kneels without a last trick, and leaves alive. */ lawful?: boolean; freed?: boolean;
  /** Of the arena: a name of their own, a school, and a mask that stays on. */ id?: string; stats?: FoeStats; masked?: boolean;
  /** How they come in; then, once beaten, how long they have been leaving, and whether they are out. */ gesture?: EntryGesture; leaving?: number; gone?: boolean;
};
export type BannedInput = {
  at: ExoPoint; heading: number; pitch: number; radius: number; dodging: boolean; veiled: boolean; still: boolean; holding: boolean;
  /** Someone else is already on the attack. */ wait?: boolean;
  weapon?: 'blade' | 'plasma'; reachM: number; arc: number; damage: number; /** A gun or a device spoke. */ unfair: boolean; parried: boolean; stunned: boolean;
  /** Ground a hunter can stand on, and a line that no relief cuts. */
  open: (p: ExoPoint) => boolean; clear: (a: ExoPoint, b: ExoPoint) => boolean;
};
export const rankOf = (s: Pick<BannedFoe, 'who' | 'stats'>): FoeStats => s.stats ?? data.ranks[s.who.rank];
export const foeId = (s: Pick<BannedFoe, 'id'>) => s.id ?? 'banni';
/** Always the same hunter on the same world, and never the one that the player is. */
export function bannedLook(who: Banished, own?: string) {
  const n = seedOf(who.system + '/' + who.body + '/visage') % data.looks.length;
  return data.looks[n] === own ? data.looks[(n + 1) % data.looks.length] : data.looks[n];
}
export function meetBanned(who: Banished, at: ExoPoint, heading: number, own?: string, wrecked = false): BannedFoe {
  const full = Math.round(data.ranks[who.rank].hp * (wrecked ? data.wrecked : 1)), seed = seedOf(who.system + '/' + who.body + '/serment');
  return {who, look: bannedLook(who, own), tick: 0, units: 0, at, heading, mode: 'shadow', since: 0, until: shadow.ticks[0], hp: full, full, side: seed & 1 ? 1 : -1, blow: 0, hit: false, veiled: true, shown: 0, shots: 0,
    bolts: [], oath: 'none', faithless: seed % 1000 < data.faithless * 1000, healed: false, wrecked, hold: 0, torn: false, pace: 0, blocked: 0};
}
/** Steady numbers, never a draw that a reload would change. */
const roll = (s: BannedFoe, n: number) => spatialHash(s.tick, n, s.who.rank + 3, seedOf(s.who.system + s.who.body));
const between = ([a, b]: number[], k: number) => Math.round(a + (b - a) * k);
const go = (s: BannedFoe, mode: BannedMode, ticks: number) => { s.mode = mode; s.since = s.tick; s.until = s.tick + ticks; s.hit = false; };
export const bannedFights = (s: BannedFoe) => s.mode !== 'shadow' && s.mode !== 'care' && s.mode !== 'dead' && s.mode !== 'spent';

/** The way from the hunter to them: distance, and how far off the axis. */
export function bannedAim(s: BannedFoe, o: Pick<BannedInput, 'at' | 'heading' | 'radius'>) {
  const r = rangeTo(o.at, s.at, o.radius);
  return {distance: r.distance, off: Math.abs(wrap(r.bearing - o.heading)), turn: wrap(r.bearing - o.heading)};
}
/** Whether a shot along the axis would meet them. A veil leaves little to aim at. */
export function bannedInLine(s: BannedFoe, o: Pick<BannedInput, 'at' | 'heading' | 'radius' | 'clear'>, reach: number) {
  if (s.mode === 'dead' || s.mode === 'spent') return;
  const a = bannedAim(s, o), slack = (s.veiled ? data.veiledAssistDeg : data.assistDeg) * rad + Math.atan2(melee.body, Math.max(1, a.distance));
  return a.distance <= reach && a.off <= slack && o.clear(o.at, s.at) ? a : undefined;
}
/** They answer a call made face to face, while the fight is still whole. */
export function mayCall(s: BannedFoe, o: Pick<BannedInput, 'at' | 'heading' | 'radius' | 'clear'>) {
  const a = bannedAim(s, o);
  return s.oath === 'none' && !s.veiled && s.hp >= s.full * duel.floor && ['close', 'circle', 'tell', 'recover', 'aim', 'shadow'].includes(s.mode) && a.distance <= duel.rangeM && a.off <= duel.halfArcDeg * rad && o.clear(o.at, s.at);
}
/** Both masks come off. True when the oath is given. */
export function callBanned(s: BannedFoe, o: Pick<BannedInput, 'at' | 'heading' | 'radius' | 'clear'>) {
  if (!mayCall(s, o)) return false;
  s.oath = 'sworn'; s.bolts = []; s.veiled = false; go(s, 'swear', duel.swearTicks);
  return true;
}
/** The three red dots, while they hold their aim. */
export const bannedLaser = (s: BannedFoe) => s.mode === 'aim' && s.tick - s.since > 8;

function walk(s: BannedFoe, o: BannedInput, bearing: number, step: number) {
  // Around an obstacle rather than through it.
  for (const bend of [0, .6 * s.side, -.6 * s.side, 1.3 * s.side, -1.3 * s.side]) {
    const p = travel(s.at, bearing + bend, step, o.radius);
    if (o.open(p)) { s.at = p; s.pace = step * hz; return true; }
  }
  return false;
}
const face = (s: BannedFoe, bearing: number, k: number) => { s.heading = wrap(s.heading + wrap(bearing - s.heading) * k); };

/** How one fights: a rank of the banished, or a school of the arena. */
export type FoeStats = {hp: number; speed: number; damage: number; blows: number; tell: number; gap: number; recover: number; bolt: number; shots: number; circleM?: number; circleTicks?: number[]; startM?: number; reach?: number; lunge?: number; answer?: number; breaks?: number};
/** Changes `s` in place: a banished hunter awake lives in memory only. */
export function stepBanned(s: BannedFoe, seconds: number, o: BannedInput) {
  const harm: {id: string; damage: number}[] = [], cues: BannedCue[] = [], r = rankOf(s), cue = (type: BannedCue['type'], left?: number) => { cues.push(left === undefined ? {type, at: s.at} : {type, at: s.at, left}); };
  if (s.oath === 'sworn' && s.mode !== 'down' && s.mode !== 'dead' && o.unfair) {
    s.oath = 'stained'; cue('stained'); if (s.mode === 'swear') go(s, 'circle', 10);
  }
  receive(s, o, cue);
  s.units += seconds * hz;
  while (s.units >= 1 - 1e-9) {
    s.units -= 1; s.tick++;
    const way = rangeTo(s.at, o.at, o.radius), d = way.distance, ringM = r.circleM ?? melee.circleM, pause = r.circleTicks ?? melee.circleTicks, startM = r.startM ?? melee.startM, over = s.tick >= s.until, armed = !s.wrecked && s.oath !== 'sworn'; s.pace *= .8;
    s.bolts = s.bolts.filter(b => {
      if (s.tick < b.until) return true;
      if (!o.dodging && rangeTo(o.at, b.to, o.radius).distance < aim.missM && o.clear(b.from, b.to)) { harm.push({id: foeId(s), damage: r.bolt}); cue('reached'); }
      return false;
    });
    // Two bodies never share one place: the banished one gives way.
    if (d < melee.apartM && s.mode !== 'down' && s.mode !== 'dead' && s.mode !== 'spent') walk(s, o, way.bearing + Math.PI, Math.min(melee.apartM - d, 4 / hz));
    switch (s.mode) {
      case 'shadow': {
        s.veiled = s.tick > s.shown; face(s, way.bearing, .12);
        const seen = Math.abs(wrap(rangeTo(o.at, s.at, o.radius).bearing - o.heading)) < .5;
        // Watched or too close, they slip aside; too far, they follow in the steps of the hunter.
        if (d > shadow.farM) walk(s, o, way.bearing, (o.still ? 1 : 1.7) * shadow.speed / hz);
        else if (d < shadow.nearM) walk(s, o, way.bearing + Math.PI + .5 * s.side, 1.5 * shadow.speed / hz);
        else if (seen && s.tick % 160 < 90) walk(s, o, way.bearing + 1.5 * s.side, shadow.speed / hz);
        // An enforcer looks for a veiled hunter without finding a line to shoot along.
        if (s.lawful && o.veiled && d > shadow.slipM) { s.until = s.tick + 50; break; }
        if (!over) break;
        s.side = roll(s, 1) < .5 ? 1 : -1;
        if (!armed || s.shots >= r.shots || d < shadow.slipM) { go(s, 'close', 6 * hz); s.veiled = false; cue('close'); }
        else if (d < aim.rangeM && o.clear(s.at, o.at)) { s.blocked = 0; go(s, 'aim', aim.tell); cue('laser'); }
        // No line of fire: they look again from elsewhere, then come with blades.
        else if (++s.blocked >= shadow.patience) { s.blocked = 0; go(s, 'close', 6 * hz); s.veiled = false; cue('close'); }
        else s.until = s.tick + 50;
        break;
      }
      case 'aim':
        face(s, way.bearing, .3);
        if (!over) break;
        // The line was fixed a moment before the shot: who moves then is safe.
        s.bolts.push({from: s.at, to: s.blowAt ?? o.at, since: s.tick, until: s.tick + Math.max(1, Math.round(d / aim.mps * hz))});
        s.shots++; s.veiled = false; s.shown = s.tick + aim.shown; cue('shot'); go(s, 'shadow', between(shadow.ticks, roll(s, 2) * .6)); break;
      case 'close':
        s.veiled = false; face(s, way.bearing, .3);
        if (d < ringM) { go(s, 'circle', between(pause, roll(s, 3)) >> 1); break; }
        if (!walk(s, o, way.bearing, r.speed / hz) || over) {
          // Under oath no one hides again: they look for another way in.
          if (s.oath === 'sworn') { s.side *= -1; go(s, 'close', 6 * hz); break; }
          s.shots = 0; go(s, 'shadow', shadow.ticks[0]); }
        break;
      case 'circle': {
        face(s, way.bearing, .3);
        if (d > ringM * 2.6) { go(s, 'close', 6 * hz); break; }
        const lean = d > ringM ? -.5 : d < ringM * .75 ? .6 : 0;
        if (!walk(s, o, way.bearing + (Math.PI / 2 + lean) * s.side, r.speed * .42 / hz)) s.side *= -1;
        if (over && d < startM && !o.wait) { s.blow = 0; go(s, 'tell', r.tell); cue('tell'); }
        break;
      }
      case 'tell': face(s, way.bearing, .25); if (over) go(s, 'strike', melee.strike); break;
      case 'strike':
        if (d > melee.apartM) walk(s, o, s.heading, Math.min((r.lunge ?? melee.lungeMps) / hz, d - melee.apartM));
        if (!s.hit && !o.dodging && d < (r.reach ?? melee.reachM) && Math.abs(wrap(way.bearing - s.heading)) < melee.arcDeg * rad) { s.hit = true; harm.push({id: foeId(s), damage: r.damage}); cue('reached'); }
        if (!over) break;
        if (++s.blow < r.blows && d < startM) { go(s, 'tell', r.gap); cue('tell'); } else go(s, 'recover', r.recover);
        break;
      case 'recover': case 'reel':
        if (!over) break;
        s.side *= -1;
        // Wounded and free of any oath, they break off once to close their wounds.
        if (s.oath !== 'sworn' && !s.healed && s.hp < s.full * care.at) { s.healed = true; s.veiled = true; s.shots = 0; go(s, 'care', care.ticks); cue('care'); }
        else go(s, 'circle', between(pause, roll(s, 4)));
        break;
      case 'care':
        face(s, way.bearing + Math.PI, .2);
        if (s.tick - s.since < care.ticks * .55) walk(s, o, way.bearing + Math.PI + .4 * s.side, r.speed * 1.25 / hz);
        else s.hp = Math.min(s.full, s.hp + care.gain * s.full / (care.ticks * .45));
        if (over) go(s, 'shadow', shadow.ticks[0]);
        break;
      case 'swear': face(s, way.bearing, .2); if (over) go(s, 'circle', 24); break;
      case 'down': {
        const honoured = s.oath === 'sworn' || !!s.lawful, near = d < end.handM && o.holding && o.still;
        s.hold = near ? s.hold + 1 : Math.max(0, s.hold - 2);
        if (!honoured && !s.torn) {
          const left = s.until - s.tick;
          if (left > 0 && left % hz === 0) cue('count', left / hz);
          if (s.hold >= end.tearTicks) { s.torn = true; s.hold = 0; cue('torn'); break; }
          if (left > 0) break;
          const near2 = Math.max(0, 1 - d / end.reachM);
          if (near2) harm.push({id: 'blast', damage: Math.round(end.damage * near2 ** .7)});
          go(s, 'spent', 40); cue('burst');
        } else if (s.hold >= end.takeTicks) { s.hold = 0; if (s.lawful) { s.freed = s.healed = s.veiled = true; s.shown = 0; s.oath = 'none'; go(s, 'care', care.ticks * 2); } else go(s, 'dead', 1e6); cue('taken'); }
        break;
      }
    }
    if (s.mode === 'aim') { if (s.until - s.tick === aim.lock) s.blowAt = o.at; } else s.blowAt = undefined;
  }
  return {harm, cues};
}

/** What the arms of the hunter do to them. */
function receive(s: BannedFoe, o: BannedInput, cue: (type: BannedCue['type']) => void) {
  if (s.mode === 'down' || s.mode === 'dead' || s.mode === 'spent' || s.mode === 'swear' || s.freed) return;
  if (o.parried && (s.mode === 'strike' || s.mode === 'tell')) { go(s, 'reel', guard.reel); cue('reel'); }
  if (o.stunned) { go(s, 'reel', wounds.stunned); s.veiled = false; s.shown = s.tick + aim.shown; cue('reel'); }
  if (!o.weapon) return;
  const a = bannedAim(s, o), hit = o.weapon === 'plasma' ? bannedInLine(s, o, o.reachM) : a.distance <= o.reachM + melee.body && (a.distance < .8 || a.off <= o.arc);
  if (!hit) return;
  const facing = Math.abs(wrap(rangeTo(s.at, o.at, o.radius).bearing - s.heading)), waiting = s.mode === 'circle' || s.mode === 'close';
  // Blades up, they turn a light cut and answer at once. Weight goes through.
  if (o.weapon === 'blade' && waiting && facing < guard.halfArcDeg * rad) {
    if (o.damage < (rankOf(s).breaks ?? guard.breaks)) { s.hp -= o.damage * guard.factor; cue('turned'); if (s.hp > 0) { s.blow = 0; go(s, 'tell', rankOf(s).answer ?? guard.answer); cue('tell'); return; } }
    else { go(s, 'reel', guard.reel); cue('reel'); }
  }
  if (s.hp > 0) {
    const open = s.mode === 'recover' || s.mode === 'reel';
    s.hp -= o.damage * (facing > Math.PI * .65 ? wounds.back : 1) * (open ? wounds.open : 1); cue('wound');
  }
  s.veiled = false; s.shown = s.tick + aim.shown;
  if (s.hp <= 0) { s.hp = 0; s.bolts = []; s.hold = 0; go(s, 'down', end.countTicks); cue(s.oath === 'sworn' || s.lawful ? 'beaten' : 'down'); return; }
  if (s.oath === 'sworn' && s.faithless && s.hp < s.full * duel.breakAt) { s.oath = 'broken'; s.shots = 0; s.veiled = true; s.shown = 0; go(s, 'shadow', 60); cue('broken'); return; }
  if (s.mode === 'shadow' || s.mode === 'aim' || s.mode === 'care') { go(s, 'close', 6 * hz); cue('close'); }
}

export type BannedMark = ExoWorld & {jd: number; /** Won under oath, blades only. */ duel: boolean; /** The mask came back. */ mask: boolean};
export type BannedRegister = {version: 1; marks: BannedMark[]};
export const newBanned = (): BannedRegister => ({version: 1, marks: []});
export const bannedMark = (r: BannedRegister, w: ExoWorld) => r.marks.find(m => m.system === w.system && m.body === w.body);
export function markBanned(r: BannedRegister, m: BannedMark): BannedRegister {
  return bannedMark(r, m) || !banishedAt(m.system, m.body) || !validHuntDate(m.jd) ? r : {...r, marks: [...r.marks, m]};
}
const keys = (v: unknown, names: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
/** Nothing is ever written over a register that this version cannot read. */
export function readBanned(raw: string | null): BannedRegister | null {
  if (raw === null) return newBanned();
  try {
    const v = JSON.parse(raw) as BannedRegister;
    if (!keys(v, ['version', 'marks']) || v.version !== 1 || !Array.isArray(v.marks)) return null;
    const ok = v.marks.every(m => keys(m, ['system', 'body', 'jd', 'duel', 'mask']) && typeof m.duel === 'boolean' && typeof m.mask === 'boolean' && validHuntDate(m.jd) && !!banishedAt(m.system, m.body));
    return ok && new Set(v.marks.map(m => m.system + '/' + m.body)).size === v.marks.length ? v : null;
  } catch { return null; }
}
