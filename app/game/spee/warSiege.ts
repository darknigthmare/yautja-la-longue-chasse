import {
  SIEGE_CONFIG_V1 as rules, applySiegeCommandV1, createSiegeStateV1, siegeMembersV1, siegeScanFreshV1, siegeTimeLeftV1, stepSiegeV1,
  type SiegeCommandV1, type SiegeOutcomeV1, type SiegeStateV1,
} from '../systems/clanWarSiegeV1';
import tuning from './data/warSiege.json';
import type {Controls} from './simulation';

/** The siege of the clan war, on foot. The rules of the 2D siege stay the only judge of squads, walls, waves and victory;
 * this session gives them bodies in metres, and a hunter who fights among them. Bow towards -z, as aboard. */
export const warTuning = tuning;
export const WAR_KEY = 'yautja-spee-war-v1';
export type WarCall = 'blade' | 'plasma' | 'guard' | 'cloak' | 'thermal' | 'barrage' | 'advance' | 'lane' | 'veil' | 'reserve' | 'next' | 'retreat' | `squad${number}`;
export type WarLook = 'lancer' | 'shield' | 'stick' | 'youth' | 'wave' | 'guard' | 'unarmed';
export type WarFigure = {
  id: string; group: string; side: 'ally' | 'foe' | 'unarmed'; look: WarLook; x: number; y: number; z: number; heading: number;
  mood: 'stand' | 'run' | 'fight' | 'hold' | 'sap' | 'shoot' | 'tell' | 'strike' | 'leave'; cloaked: boolean; seed: number;
};
export type WarShot = {id: number; from: [number, number, number]; to: [number, number, number]; born: number; land: number; mine: boolean; target?: string; damage: number};
export type WarCue = {type: 'swing' | 'hit' | 'plasma' | 'shot' | 'hurt' | 'guarded' | 'down' | 'barrier' | 'breach' | 'barrage' | 'refused' | 'order' | 'scan' | 'victory' | 'defeat' | 'horn'; x: number; y: number; z: number; lane?: string};
export type WarRecord = {seed: number; outcome: SiegeOutcomeV1; seconds: number; spared: number; refused: number; fallen: number; falls: number; jd: number};
export type WarRegister = {version: 1; sieges: WarRecord[]};

const M = tuning.metresPerUnit, {player: P, keep, wall, brazier, melee, wallShot} = tuning, {field} = rules;
const laneX = (id: string) => tuning.lanes[id as keyof typeof tuning.lanes] ?? 0;
export const zOf = (u: number) => -u * M;
export const uOf = (z: number) => -z / M;
const looks: Record<string, WarLook> = {lanciers: 'lancer', boucliers: 'shield', combistick: 'stick', jeunes: 'youth'};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Close to the brazier every lane narrows towards it. */
const across = (lane: string | null, u: number) => laneX(lane ?? 'porte') * (1 - .82 * clamp((u - 78) / 12, 0, 1));

/** Which lane this place belongs to: the nearest road. */
export const laneAt = (x: number) => rules.lanes.reduce((a, b) => Math.abs(laneX(b.id) - x) < Math.abs(laneX(a.id) - x) ? b : a).id;

/** Walls, keep, tents and brazier: everything that stops a body. */
export function warBlocked(s: SiegeStateV1, x: number, z: number, r = P.body) {
  const {from, to, half} = tuning.field;
  if (Math.abs(x) > half - r || z > from - r || z < to + r) return true;
  if (Math.abs(z - zOf(field.wallX)) < wall.thick / 2 + r) {
    const lane = s.lanes.find(l => Math.abs(x - laneX(l.id)) < wall.gap - r);
    if (!lane?.breached) return true;
  }
  if (z < zOf(field.keepX) - keep.gate + r) return true;
  if (Math.hypot(x - brazier.x, z - zOf(field.keepX) + brazier.ahead) < brazier.radius + r) return true;
  return tuning.camp.tents.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 2.6 + r);
}

/** Where each living body stands. The same state always gives the same field. */
export function warFigures(s: SiegeStateV1): WarFigure[] {
  const out: WarFigure[] = [];
  const line = (n: number, i: number, wide: boolean): [number, number] => wide ? [(i - (n - 1) / 2) * 1.75, .5 * (i % 2)] : [(i % 2 ? 1 : -1) * (n === 1 ? 0 : 1.05 + .15 * (i >> 1)), (i >> 1) * 1.9];
  for (const q of s.squads) {
    if (q.mode === 'down') continue;
    const n = siegeMembersV1(q), u = q.x, sapping = !s.lanes.find(l => l.id === q.lane)!.breached && u >= field.wallX - 1e-9 && q.mode !== 'camp';
    // Squads that share a place stand in ranks, one behind the other.
    const rank = q.mode === 'camp' ? 0 : s.squads.filter(o => o.id < q.id && o.mode !== 'down' && o.mode !== 'camp' && o.lane === q.lane && Math.abs(o.x - u) < 2.4).length;
    for (let i = 0; i < n; i++) {
      const [dx, dz] = line(n, i, q.engaged || sapping || q.mode === 'hold'), front = sapping ? wall.thick / 2 + .95 : 0;
      const camp = q.mode === 'camp' && q.reserve;
      out.push({id: q.id + i, group: q.id, side: 'ally', look: looks[q.id] ?? 'lancer', x: across(q.lane, u) * (q.mode === 'camp' ? .55 : 1) + dx + (camp ? 5 : 0), y: 0, z: zOf(u) + dz + front + rank * 2.5 + (camp ? 4 : 0), heading: 0,
        mood: q.engaged ? 'fight' : sapping ? 'sap' : q.mode === 'advance' && u < field.keepX - 1e-9 ? 'run' : q.mode === 'hold' ? 'hold' : 'stand', cloaked: q.cloaked, seed: i * 7 + q.id.length});
    }
  }
  for (const h of s.hostiles) {
    const n = siegeMembersV1(h), guard = h.kind === 'guard';
    for (let i = 0; i < n; i++) {
      const [dx, dz] = line(n, i, h.engaged || guard);
      out.push({id: h.id + '/' + i, group: h.id, side: 'foe', look: guard ? 'guard' : 'wave', x: across(h.lane, h.x) + dx * (guard ? 1.6 : 1), y: 0, z: zOf(h.x) - dz + (guard ? 2.6 : -.6), heading: Math.PI,
        mood: h.engaged ? 'fight' : guard ? 'hold' : 'run', cloaked: false, seed: i * 5 + h.label.length});
    }
  }
  for (const l of s.lanes) {
    const x = laneX(l.id), back = zOf(field.wallX);
    for (let i = 0; i < l.shooters; i++) out.push({id: `tir-${l.id}-${i}`, group: 'tir-' + l.id, side: 'foe', look: 'wave', x: x + (i - (l.shooters - 1) / 2) * 3.4 + (l.breached ? 7.4 : 0), y: wall.high, z: back + .4, heading: Math.PI, mood: 'shoot', cloaked: false, seed: i * 11 + 3});
    // The unarmed leave by the inner court, hands open, away from the breach.
    for (let i = 0; i < l.unarmed; i++) {
      const gone = i === 0 ? clamp(l.evacuationTimer / rules.lanes.find(c => c.id === l.id)!.evacuationIntervalSeconds, 0, 1) : 0, out1 = x === 0 ? 1 : Math.sign(x);
      out.push({id: `sans-arme-${l.id}-${i}`, group: 'sans-arme', side: 'unarmed', look: 'unarmed', x: x + out1 * (5.8 + 1.5 * i + 9 * gone), y: 0, z: back - 9 - 1.6 * (i % 2) - 16 * gone, heading: gone > .1 ? Math.PI / 2 * -out1 + .6 * out1 : Math.PI, mood: gone > .1 ? 'leave' : 'stand', cloaked: false, seed: i * 13 + 1});
    }
  }
  return out;
}

const integer = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
/** Null when this register comes from another version or was damaged: it is then left alone. */
export function readWarRegister(raw: string | null): WarRegister | null {
  if (raw === null) return {version: 1, sieges: []};
  try {
    const r = JSON.parse(raw) as WarRegister;
    return r?.version === 1 && Object.keys(r).length === 2 && Array.isArray(r.sieges) && r.sieges.length <= 32 && r.sieges.every(v => v && Object.keys(v).length === 8 && integer(v.seed, 0xffffffff) &&
      ['victory', 'defeat', 'retreat'].includes(v.outcome) && Number.isFinite(v.seconds) && v.seconds >= 0 && v.seconds <= rules.timeLimitSeconds + 1 && [v.spared, v.refused, v.fallen, v.falls].every(n => integer(n, 999)) && Number.isFinite(v.jd)) ? r : null;
  } catch { return null; }
}
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };

export class WarSiegeSession {
  state: SiegeStateV1;
  readonly me = {x: tuning.camp.start[0], z: tuning.camp.start[1], yaw: 0, pitch: -.04, life: P.life, energy: P.energy, cloaked: false, moving: false, pace: 0, down: 0, falls: 0,
    swing: -9, blow: 0, shot: -9, guard: -9, hurt: -9};
  time = 0;
  picked = 0;
  word: {text: string; good: boolean; until: number} | null = null;
  shots: WarShot[] = [];
  private cues: WarCue[] = [];
  private carry = 0;
  private serial = 0;
  private readonly wallReady = new Map<string, number>();
  private readonly tells = new Map<string, {at: number; done: boolean}>();
  private readonly scarred = new Map<string, number>();
  private filed = false;
  private leaving = -9;
  private readonly register: WarRegister | null;

  constructor(readonly seed: number, private readonly jd = 0, private readonly store: Store | null = browserStore()) {
    this.state = createSiegeStateV1(seed);
    let raw: string | null = null; try { raw = store?.getItem(WAR_KEY) ?? null; } catch { /* Kept as unread. */ }
    this.register = readWarRegister(raw);
  }
  get lane() { return laneAt(this.me.x); }
  get over() { return !!this.state.outcome; }
  drain() { const c = this.cues; this.cues = []; return c; }
  /** Bodies on the field, with the gesture each foe is making at the hunter. */
  figures() {
    const list = warFigures(this.state);
    for (const f of list) { const t = this.tells.get(f.id); if (t && this.time - t.at < melee.warn + .3) f.mood = this.time - t.at < melee.warn ? 'tell' : 'strike'; if (t) f.heading = Math.atan2(this.me.x - f.x, -(this.me.z - f.z)); }
    return list;
  }
  private cue(type: WarCue['type'], x = this.me.x, y = 1.2, z = this.me.z, lane?: string) { this.cues.push({type, x, y, z, lane}); }
  private say(text: string, good = false) { this.word = {text: text.replace('attend votre ordre', 'attend ton ordre'), good, until: this.time + 3.4}; }
  private order(command: SiegeCommandV1) {
    const was = this.state.honour.refusedShots, r = applySiegeCommandV1(this.state, command);
    this.state = r.state; this.say(r.message, r.accepted);
    this.cue(r.state.honour.refusedShots > was ? 'refused' : r.accepted ? 'order' : 'refused');
    return r.accepted;
  }
  look(yaw: number, pitch: number) { this.me.yaw = wrap(this.me.yaw + yaw); this.me.pitch = clamp(this.me.pitch + pitch, -1.2, 1.2); }

  act(call: WarCall) {
    const {me, state: s} = this, squad = s.squads[this.picked];
    if (this.over) return;
    if (call.startsWith('squad')) { const i = Number(call.slice(5)) - 1; if (s.squads[i]) { this.picked = i; this.say(s.squads[i].label, true); this.cue('order'); } return; }
    switch (call) {
      case 'next': this.picked = (this.picked + 1) % s.squads.length; this.say(s.squads[this.picked].label, true); this.cue('order'); return;
      case 'advance': this.order({type: squad.mode === 'advance' ? 'hold' : 'advance', squadId: squad.id}); return;
      case 'lane': this.order({type: 'lane', squadId: squad.id, lane: this.lane}); return;
      case 'veil': this.order({type: 'cloak', squadId: squad.id, on: !squad.cloaked}); return;
      case 'reserve': this.order({type: 'commitReserve', lane: this.lane}); return;
      case 'retreat':
        if (this.time - this.leaving > 4) { this.leaving = this.time; this.say('Appuie de nouveau pour sonner la retraite.'); this.cue('order'); return; }
        this.order({type: 'retreat'}); this.file(); return;
      case 'thermal': if (this.order({type: 'thermal', lane: this.lane})) this.cue('scan', laneX(this.lane), 2, zOf(field.wallX), this.lane); return;
      case 'barrage': { const lane = this.lane, open = s.lanes.find(l => l.id === lane)!.breached; if (this.order({type: 'barrage', lane})) { this.cue('barrage', laneX(lane), 3, zOf(field.wallX), lane); if (!open && this.state.lanes.find(l => l.id === lane)!.breached) this.breach(lane); } return; }
      case 'cloak':
        if (me.down) return;
        if (me.cloaked) me.cloaked = false; else if (me.energy < P.cloakMin) { this.say('Énergie insuffisante pour le camouflage.'); this.cue('refused'); return; } else if (this.near(4)) { this.say('Armes égales : pas de camouflage au corps-à-corps.'); this.cue('refused'); return; } else me.cloaked = true;
        this.cue('order'); return;
      case 'guard': if (!me.down && this.time - me.guard >= P.guard.cooldown) { me.guard = this.time; this.cue('guarded'); } return;
      case 'blade': this.strike(); return;
      case 'plasma': this.fire(); return;
    }
  }
  private near(reach: number) { return this.figures().some(f => f.side === 'foe' && !f.y && Math.hypot(f.x - this.me.x, f.z - this.me.z) < reach); }
  /** Angle between the sight and a place, on the ground. */
  private off(x: number, z: number) { return Math.abs(wrap(Math.atan2(x - this.me.x, -(z - this.me.z)) - this.me.yaw)); }
  private wound(group: string, damage: number) { this.state = {...this.state, hostiles: this.state.hostiles.map(h => h.id === group ? {...h, hp: h.hp - damage} : h)}; }

  private strike() {
    const {me} = this, {blade} = P;
    if (me.down || this.time - me.swing < blade.cooldown) return;
    me.swing = this.time; me.blow++; me.cloaked = false; this.cue('swing');
    let best: WarFigure | undefined, d0 = blade.reach;
    for (const f of this.figures()) if (f.side === 'foe' && !f.y) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d < d0 && (d < .9 || this.off(f.x, f.z) < blade.arc)) { best = f; d0 = d; } }
    if (best) { this.wound(best.group, blade.damage); this.cue('hit', best.x, 1.35, best.z); return; }
    const lane = this.state.lanes.find(l => l.id === this.lane)!, face = zOf(field.wallX) + wall.thick / 2;
    if (!lane.breached && Math.abs(me.x - laneX(lane.id)) < wall.gap && me.z > face && me.z - face < 2.6 && this.off(me.x, face - 1) < 1) {
      // The last stone is for the squads: the rules open a breach only under their hands.
      this.state = {...this.state, lanes: this.state.lanes.map(l => l === lane ? {...l, barrierHp: Math.max(1, l.barrierHp - blade.barrier)} : l)};
      this.cue('barrier', me.x, 1.6, face, lane.id);
      if (lane.barrierHp <= blade.barrier) this.say('La barrière tient encore : une escouade doit l’enfoncer.');
    }
  }
  /** What the shoulder light rests on. The unarmed never enter the list. */
  target(figures = this.figures()): WarFigure | undefined {
    const {me} = this; let best: WarFigure | undefined, least: number = P.plasma.arc;
    for (const f of figures) if (f.side === 'foe') {
      const dx = f.x - me.x, dz = f.z - me.z, flat = Math.hypot(dx, dz); if (flat > P.plasma.range || flat < 2) continue;
      if (!f.y && this.hidden(f.x, f.z)) continue;
      const a = Math.hypot(this.off(f.x, f.z), (Math.atan2(f.y + 1.3 - 1.9, flat) - me.pitch) * (f.y ? .55 : .3)) - .5 / flat; if (a < least) { least = a; best = f; }
    }
    return best;
  }
  /** The rampart stands between the hunter and that place, unless both look through an open breach. */
  private hidden(x: number, z: number) {
    const w = zOf(field.wallX), {me} = this; if ((me.z - w) * (z - w) > 0) return false;
    const at = me.x + (x - me.x) * (w - me.z) / (z - me.z);
    return !this.state.lanes.some(l => l.breached && Math.abs(at - laneX(l.id)) < wall.gap);
  }
  private fire() {
    const {me} = this, {plasma} = P;
    if (me.down || this.time - me.shot < plasma.cooldown) return;
    if (me.energy < plasma.energy) { this.say('Énergie insuffisante pour le canon.'); this.cue('refused'); return; }
    const aim = this.target(), lane = aim && laneAt(aim.x), sector = this.state.lanes.find(l => l.id === lane);
    if (sector) {
      const label = rules.lanes.find(l => l.id === lane)!.label;
      if (!siegeScanFreshV1(this.state, sector.id)) { this.say('Le code exige un balayage thermique récent du secteur avant tout tir.'); this.cue('refused'); return; }
      if (sector.unarmed > 0) { this.state = {...this.state, honour: {...this.state.honour, refusedShots: this.state.honour.refusedShots + 1}}; this.say(`Code d’honneur : des désarmés se trouvent encore dans ${label}. Tir refusé.`); this.cue('refused'); return; }
    }
    me.shot = this.time; me.energy -= plasma.energy; me.cloaked = false; this.cue('plasma');
    const c = Math.cos(me.pitch), to: [number, number, number] = aim ? [aim.x, aim.y + 1.3, aim.z] : [me.x + 70 * Math.sin(me.yaw) * c, 1.9 + 70 * Math.sin(me.pitch), me.z - 70 * Math.cos(me.yaw) * c];
    this.shots.push({id: ++this.serial, from: [me.x - .25 * Math.cos(me.yaw), 2.05, me.z - .25 * Math.sin(me.yaw)], to, born: this.time, land: this.time + Math.max(.08, Math.hypot(to[0] - me.x, to[1] - 2, to[2] - me.z) / plasma.speed), mine: true, target: aim?.id, damage: plasma.damage});
  }
  private breach(lane: string) { this.cue('breach', laneX(lane), 3, zOf(field.wallX), lane); }

  private harm(damage: number, x: number, z: number) {
    const {me} = this; if (me.down) return;
    if (this.time - me.guard < P.guard.seconds && this.off(x, z) < 1.4) { damage *= P.guard.taken; this.cue('guarded'); } else this.cue('hurt');
    me.life -= damage; me.hurt = this.time; me.cloaked = false;
    if (me.life > 0) return;
    me.life = 0; me.down = P.down.seconds; me.falls++; this.cue('down'); this.say('Tu tombes. Les tiens te portent au camp.');
  }
  private walk(c: Controls, dt: number) {
    const {me} = this; me.moving = false; me.pace = 0;
    if (me.down) { me.down = Math.max(0, me.down - dt); if (!me.down) { [me.x, me.z] = tuning.camp.start; me.life = P.down.life; me.yaw = 0; } return; }
    const n = Math.hypot(c.forward, c.right); if (n < .05) return;
    const guarding = this.time - me.guard < P.guard.seconds, v = (c.sprint && !guarding ? P.run : P.walk) * (guarding ? .4 : 1) / Math.max(1, n);
    const dx = (c.forward * Math.sin(me.yaw) + c.right * Math.cos(me.yaw)) * v * dt, dz = (-c.forward * Math.cos(me.yaw) + c.right * Math.sin(me.yaw)) * v * dt;
    const bars = (x: number, z: number) => warBlocked(this.state, x, z), [x, z] = [me.x, me.z];
    if (!bars(me.x + dx, me.z)) me.x += dx; if (!bars(me.x, me.z + dz)) me.z += dz;
    me.pace = Math.hypot(me.x - x, me.z - z) / dt; me.moving = me.pace > .3;
  }
  private foes() {
    const {me} = this, list = warFigures(this.state), here = new Set<string>();
    if (!me.down) for (const f of list) {
      if (f.side !== 'foe' || f.y) continue;
      const d = Math.hypot(f.x - me.x, f.z - me.z); if (d > melee.reach) continue;
      here.add(f.id); const t = this.tells.get(f.id);
      if (!t) { this.tells.set(f.id, {at: this.time + (f.seed % 4) * .18, done: false}); continue; }
      if (!t.done && this.time - t.at >= melee.warn) { t.done = true; const h = this.state.hostiles.find(v => v.id === f.group); if (h) this.harm(h.attack * melee.takenMul, f.x, f.z); }
      else if (t.done && this.time - t.at >= melee.every) this.tells.set(f.id, {at: this.time, done: false});
    }
    for (const id of this.tells.keys()) if (!here.has(id)) this.tells.delete(id);
    // The walls shoot at what they see crossing the killing ground; a shot goes where the hunter was.
    const u = uOf(me.z);
    for (const l of this.state.lanes) {
      if (!l.shooters || me.down || u < field.killZoneStartX || u > field.wallX || Math.abs(me.x - laneX(l.id)) > 17) { this.wallReady.set(l.id, this.time + .8); continue; }
      if (this.time < (this.wallReady.get(l.id) ?? 0)) continue;
      this.wallReady.set(l.id, this.time + wallShot.every / l.shooters);
      const from = list.find(f => f.group === 'tir-' + l.id)!, blur = me.cloaked ? 3.4 : .2, a = this.serial * 2.4, to: [number, number, number] = [me.x + blur * Math.cos(a), .9, me.z + blur * Math.sin(a)];
      this.shots.push({id: ++this.serial, from: [from.x, from.y + 1.4, from.z], to, born: this.time, land: this.time + Math.hypot(from.x - me.x, from.y, from.z - me.z) / wallShot.speed, mine: false, damage: rules.wallFire.damage});
      this.cue('shot', from.x, from.y + 1.4, from.z);
    }
  }
  private flights() {
    const {me} = this;
    this.shots = this.shots.filter(v => {
      if (v.land > this.time) return true;
      const [x, y, z] = v.to; this.cue('hit', x, y, z);
      if (!v.mine) { if (Math.hypot(me.x - x, me.z - z) < 1.1) this.harm(v.damage, v.from[0], v.from[2]); return false; }
      if (!v.target) return false;
      if (v.target.startsWith('tir-')) {
        const id = v.target.split('-')[1], hurt = (this.scarred.get(id) ?? 0) + v.damage; this.scarred.set(id, hurt);
        // A shooter of the wall has the strength of a blade of the wave.
        if (hurt >= rules.waves[0].memberHp) { this.scarred.set(id, 0); this.state = {...this.state, lanes: this.state.lanes.map(l => l.id === id ? {...l, shooters: Math.max(0, l.shooters - 1)} : l)}; this.say('Un tireur de moins au mur.', true); }
      } else this.wound(v.target.split('/')[0], v.damage);
      return false;
    });
  }
  step(c: Controls, dt: number) {
    if (this.over) { this.me.moving = false; this.file(); return; }
    const {me} = this; this.time += dt; this.walk(c, dt);
    me.energy = clamp(me.energy + (me.cloaked ? -P.cloakDrain : P.energyRegen) * dt, 0, P.energy);
    if (me.cloaked && (!me.energy || this.near(3))) { me.cloaked = false; if (me.energy) this.say('Tu te découvres au contact : armes égales.', true); }
    if (!me.down && this.time - me.hurt > P.regenAfter) me.life = Math.min(P.life, me.life + P.regen * dt);
    this.foes(); this.flights();
    for (this.carry += dt; this.carry >= rules.tickSeconds; this.carry -= rules.tickSeconds) {
      const open = this.state.lanes.filter(l => l.breached).map(l => l.id), waves = this.state.spawnedWaves;
      this.state = stepSiegeV1(this.state);
      for (const l of this.state.lanes) if (l.breached && !open.includes(l.id)) this.breach(l.id);
      if (this.state.spawnedWaves > waves) this.cue('horn', 0, 6, zOf(field.keepX));
    }
    if (this.over) { this.cue(this.state.outcome === 'victory' ? 'victory' : 'defeat'); this.file(); }
  }
  /** One line in the war register. A register of another version is never overwritten. */
  private file() {
    const s = this.state; if (this.filed || !s.outcome) return; this.filed = true;
    if (!this.register) return;
    this.register.sieges = [...this.register.sieges, {seed: this.seed >>> 0, outcome: s.outcome, seconds: Math.round(s.time * 10) / 10, spared: s.honour.spared, refused: s.honour.refusedShots, fallen: s.fallen.length, falls: this.me.falls, jd: this.jd}].slice(-32);
    try { this.store?.setItem(WAR_KEY, JSON.stringify(this.register)); } catch { /* The siege itself is not lost. */ }
  }
  readout() {
    const s = this.state, {me} = this;
    return {
      phase: s.phase, outcome: s.outcome, reason: s.outcomeReason, left: siegeTimeLeftV1(s), lane: this.lane, picked: this.picked, capture: s.captureProgress / rules.captureSeconds,
      lanes: s.lanes.map(l => { const c = rules.lanes.find(v => v.id === l.id)!, seen = siegeScanFreshV1(s, l.id); return {id: l.id, label: c.label, barrier: c.barrierLabel, share: l.barrierHp / l.barrierMax, breached: l.breached, shooters: l.shooters, unarmed: seen ? l.unarmed : null}; }),
      squads: s.squads.map(q => ({id: q.id, label: q.label, members: q.mode === 'down' ? 0 : siegeMembersV1(q), share: q.hp / q.maxHp, mode: q.mode, lane: rules.lanes.find(l => l.id === q.lane)!.label, cloaked: q.cloaked, energy: q.energy / rules.cloak.energyMax, engaged: q.engaged, reserve: q.reserve && !q.committed})),
      foes: s.hostiles.reduce((n, h) => n + siegeMembersV1(h), 0), waves: rules.waves.length - s.spawnedWaves, charges: s.barrageCharges, thermal: Math.max(0, s.thermalReadyAt - s.time), barrage: Math.max(0, s.barrageReadyAt - s.time),
      life: me.life / P.life, energy: me.energy / P.energy, cloaked: me.cloaked, down: me.down, falls: me.falls, word: this.word && this.word.until > this.time ? {text: this.word.text, good: this.word.good} : null,
      events: s.events.slice(-3).map(e => ({kind: e.kind, text: e.text})), honour: {...s.honour}, fallen: s.fallen.map(id => s.squads.find(q => q.id === id)!.label), aim: this.target()?.id ?? null,
    };
  }
}
export type WarReadout = ReturnType<WarSiegeSession['readout']>;
