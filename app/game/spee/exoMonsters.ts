import data from './data/exoMonsters.json';
import tuning from './data/exoHuntTuning.json';
import campaign from './data/exoCampaignBeasts.json';
import type {SceneAudioSound} from '../systems/sceneAudio';
import {exoHuntBody, exoNiche, type ExoWorld} from './exoBestiary';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';
import type {Biosphere, Resident} from './biosphere';
import {beastBuild} from './exoBeasts';
import {individual, type Beast, type Ecology} from './exoLineages';
import {exoResidentId} from './exoTrophies';
import {rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';

export const monsterTuning = data;
const {motion, sound} = data, TAU = 2 * Math.PI, {predators} = tuning;
export type AttackStyle = 'pounce' | 'claw' | 'bite' | 'stab' | 'coil' | 'ram' | 'none';
export type Timbre = keyof typeof data.timbres;
type Plan = keyof typeof data.plans;
/** `foot`: side, place along the trunk, contact phase in half turns. */
export const planOf = (l: Pick<Beast, 'plan' | 'kin'>): {attack: AttackStyle; timbre: Timbre; gallop: number; feet: number[][]} => {
  const plan = data.plans[l.plan as Plan] as ReturnType<typeof planOf>, own = l.kin && campaign.beasts[l.kin];
  return own ? {...plan, attack: own.attack as AttackStyle, timbre: own.timbre as Timbre} : plan;
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };

/** How the last gesture of a beast ended. */
export type Outcome = 'hit' | 'miss' | 'stun' | 'stagger';
export type MonsterState = {mode: string; since: number; outcome: Outcome | null; heading: number; lean: number; stride: number; wound: number; /** Turns of the legs per second, eased. */ pace: number};
/** Whole body first (radians, trunk units), then the parts that the shader moves. */
export type BodyPose = {rear: number; roll: number; yaw: number; ahead: number; lift: number; crouch: number; head: number; gape: number; stir: number; warn: number; walk: number};
type Moment = {mode?: string; age: number; niche: string; outcome: Outcome | null; fled?: boolean; activity: string; moving: boolean; stride: number; lean: number; flinch: number; time: number; seed: number};

/** The pose of one instant. Every style warns, strikes and pays in its own way. */
export function bodyPose({attack, gallop}: {attack: AttackStyle; gallop: number}, m: Moment): BodyPose {
  const {mode, age, time, seed, stride} = m, p: BodyPose = {rear: 0, roll: m.lean, yaw: 0, ahead: 0, lift: 0, crouch: 0, head: 0, gape: .03, stir: .03, warn: .25, walk: .05};
  const run = mode === 'charge' ? 1 : m.fled || m.activity === 'flee' ? .75 : 0;
  if (run) {
    // Gathered, then stretched: the back works as much as the legs.
    p.walk = .5 + .16 * run; p.rear = .085 * gallop * run * Math.sin(stride); p.lift = .13 * gallop * run * Math.max(0, Math.sin(stride + .9)); p.stir = .22; p.head = -.06 * gallop * Math.sin(stride + .4);
  } else if (m.moving) { p.walk = .4; p.roll += .035 * Math.sin(stride); p.lift = .015 * Math.abs(Math.sin(stride)); p.head = .05 * Math.sin(2 * stride); }
  else if (m.activity === 'graze') { p.head = -.62 - .1 * Math.sin(time * 2.3 + seed * 40); p.gape = .09 + .08 * Math.sin(time * 5 + seed * 30); }
  else {
    // At rest it breathes, shifts its weight and lifts its head now and then.
    const watch = smooth((Math.sin(time * .37 + seed * 71) - .55) * 5);
    p.crouch = .012 * Math.sin(time * 1.3 + seed * 20); p.roll += .018 * Math.sin(time * .41 + seed * 33); p.head = .05 * Math.sin(time * .8 + seed * 50) + .2 * watch; p.yaw = .1 * watch * Math.sin(time * .9 + seed * 9);
  }
  if (m.activity === 'flee') p.warn = .9;
  if (mode === 'circle') { p.warn = 1; p.head -= .12; p.crouch += .07; p.gape = .12 + .06 * Math.sin(time * 3 + seed * 9); }
  if (mode === 'held') {
    // The leg is caught: it hauls back in jerks, bites at the jaws, then gathers itself again.
    const pull = Math.max(0, Math.sin(age * .23 + seed * 9)), jerk = pull * pull;
    p.ahead = -.34 * jerk; p.rear = -.16 + .3 * jerk; p.yaw = .34 * Math.sin(age * .11 + seed * 5); p.roll += .2 * jerk * Math.sin(age * .9);
    p.crouch = .16 + .1 * (1 - jerk); p.head = -.5 * (1 - jerk) + .3 * jerk; p.gape = .3 + .5 * jerk; p.stir = .6; p.warn = 1.5; p.walk = .16;
  } else if (mode === 'tell') {
    const k = smooth(age / (predators[m.niche as 'alpha' | 'stalker'].tellTicks * .8)), shiver = Math.sin(time * 34) * k;
    p.gape = .62 * k; p.stir = .8 * k; p.warn = 1.9 + .6 * Math.sin(time * 22); p.walk = .03;
    if (attack === 'pounce') { p.crouch = .36 * k; p.rear = -.19 * k; p.roll += .05 * Math.sin(time * 13) * k; p.head = .16 * k; p.ahead = -.16 * k; }
    else if (attack === 'claw') { p.rear = .5 * k; p.crouch = .06 * k; p.head = -.3 * k; p.stir = .5 * k; }
    else if (attack === 'bite') { p.rear = .16 * k; p.head = .42 * k; p.gape = .85 * k; p.ahead = -.12 * k; }
    else if (attack === 'stab') { p.rear = .34 * k; p.crouch = -.1 * k; p.ahead = -.1 * k; p.gape = .5 * k; }
    else if (attack === 'coil') { p.ahead = -.42 * k; p.crouch = .12 * k; p.rear = .22 * k; p.head = .3 * k; p.gape = .9 * k; }
    else { p.head = -.4 * k; p.crouch = .12 * k; p.rear = -.08 * k; }
    p.crouch += .012 * shiver;
  } else if (mode === 'charge') {
    p.gape = .5; p.warn = 1.9 + .6 * Math.sin(time * 22); p.crouch = .1; p.head += attack === 'ram' ? -.35 : .08;
    if (attack === 'claw' || attack === 'stab') p.rear += .06;
  } else if (mode === 'recover') {
    const k = clamp(age / motion.strikeTicks), blow = Math.sin(Math.PI * Math.sqrt(k)), tired = smooth((age - motion.strikeTicks) / 8);
    p.walk = .05; p.warn = .5; p.gape = .22 + .08 * Math.sin(time * 7);
    if (m.outcome === 'stun') {
      // Turned aside: it staggers on its own weight and shakes its head.
      const left = Math.exp(-age / 34); p.roll += motion.stunSway * left * Math.sin(age * .34); p.yaw = .24 * left * Math.sin(age * .21); p.head = -.35 + .2 * left * Math.sin(age * .8); p.crouch = .22 * Math.min(1, age / 6); p.rear = -.3 * Math.exp(-age / 6); p.ahead = -.3 * Math.exp(-age / 12); p.warn = .1;
    } else if (m.outcome === 'stagger') { const left = Math.exp(-age / 10); p.rear = .3 * left; p.ahead = -.5 * left; p.roll += .2 * left; p.crouch = .2 * tired; p.head = -.3 * tired; p.warn = .1; }
    else {
      if (attack === 'pounce') { p.lift = .34 * blow; p.ahead = .5 * blow; p.rear = .2 * Math.cos(Math.PI * k) * (1 - k); p.gape = .9 * (1 - smooth(k * 1.4)) + .1; }
      if (attack === 'claw') { p.rear = .46 * (1 - smooth(k * 1.5)); p.yaw = .55 * Math.sin(TAU * k) * (1 - k * .4); p.roll += .28 * blow; p.ahead = .26 * blow; p.stir = .9 * (1 - k); }
      if (attack === 'bite') { p.head = .42 - .95 * smooth(k * 2.2); p.ahead = .42 * blow; p.gape = k < .4 ? .95 : .04; p.rear = -.12 * blow; }
      if (attack === 'stab') { p.rear = (.34 - .6 * smooth(k * 2)) * (1 - tired); p.ahead = .3 * blow; p.lift = .06 * blow; }
      if (attack === 'coil') { p.ahead = .95 * blow; p.rear = -.1 * blow; p.gape = k < .5 ? .95 : .08; p.head = .3 - .5 * smooth(k * 2); }
      if (attack === 'ram') { p.head = -.4 + .6 * blow; p.ahead = .2 * blow; }
      // A blow in the void costs more than a blow that lands.
      const cost = m.outcome === 'miss' ? 1 : .6; p.rear *= 1 - tired; p.crouch += .18 * cost * tired + .02 * tired * Math.sin(time * 9); p.head = p.head * (1 - tired) - .32 * cost * tired; if (m.outcome === 'miss') p.roll += .16 * blow;
    }
  }
  if (m.flinch) { p.roll += .16 * m.flinch; p.head += .25 * m.flinch; p.crouch += .06 * m.flinch; p.gape = Math.max(p.gape, .7 * m.flinch); }
  return p;
}

export type VoiceKind = 'call' | 'alert' | 'tell' | 'charge' | 'strike' | 'pain' | 'fall' | 'pant' | 'step';
/** Weight 1: a beast of the size of the hunter. A colossus weighs from four to twenty. */
export function monsterVoice(timbre: Timbre, weight: number, kind: VoiceKind, seed = .5): SceneAudioSound {
  if (kind === 'step') {
    const heavy = Math.sqrt(weight);
    return {tones: [{frequency: 118 / heavy, endFrequency: 40 / heavy, duration: Math.min(.7, .13 * heavy), gain: Math.min(.17, .06 * heavy), type: 'sine'}], noises: [{filterFrequency: 780 / heavy, endFilterFrequency: 160 / heavy, duration: Math.min(.6, .12 * heavy), gain: Math.min(.2, .075 * heavy)}]};
  }
  const t = data.timbres[timbre], f = t.base * (.86 + .3 * seed) / Math.pow(Math.max(.4, weight), .42), long = Math.min(1.7, Math.pow(Math.max(.5, weight), .22));
  // Length, how far and which way the pitch goes, loudness, share of breath, repeats.
  const [span, bend, gain, breath, repeats] = ({
    call: [.5, t.bend, .035, .6, 1], alert: [.32, 1.25, .05, .8, 1], tell: [.62, Math.max(1.35, t.bend), .085, 1.1, 1], charge: [.5, .52, .11, 1.5, 1],
    strike: [.17, .45, .09, 2, 1], pain: [.24, .62, .09, 1.1, 1], fall: [1.05, .36, .1, 1.3, 1], pant: [.15, .8, .012, 1.4, 3],
  } as const)[kind], pitch = kind === 'pain' ? 1.7 : kind === 'charge' ? 1.22 : kind === 'strike' ? 1.4 : 1;
  const pulses = kind === 'pant' ? repeats : kind === 'fall' || kind === 'strike' ? 1 : t.pulse, each = span * long / (1 + .55 * (pulses - 1));
  const tones = [], noises = [];
  for (let i = 0; i < Math.min(3, pulses); i++) for (const [n, part] of t.partials.slice(0, pulses > 1 ? 2 : 3).entries())
    tones.push({type: t.wave as OscillatorType, frequency: f * part * pitch * (1 + .04 * i), endFrequency: f * part * pitch * bend * (1 - .05 * i), duration: each, delay: i * each * .55, gain: gain / (1 + .9 * n), filterFrequency: Math.min(9000, 1500 + f * 5)});
  for (let i = 0; i < Math.min(4, pulses); i++) noises.push({filterFrequency: t.rough[0] * pitch, endFilterFrequency: t.rough[1] * bend, duration: each, delay: i * each * .55, gain: Math.min(.24, t.grit * breath)});
  return {tones: tones.slice(0, 6), noises};
}
/** Level, side and dullness of something heard from here. */
export function heard({distance, bearing}: {distance: number; bearing: number}, heading: number, reach: number) {
  const turn = wrap(bearing - heading), behind = .5 - .5 * Math.cos(turn);
  return {gain: 1 / (1 + (distance / reach) ** 2), pan: sound.panDepth * Math.sin(turn) * clamp(distance / 2.5), cutoff: Math.max(320, (9500 - 3200 * behind) / (1 + distance / (reach * 2.2)))};
}

/** What one frame of the world of beasts shows and sounds. */
export type MonsterCue = {kind: VoiceKind | 'blow' | 'spent' | 'parried'; id: string; at: ExoPoint; heading: number; weight: number; size: number; attack: AttackStyle; timbre: Timbre; seed: number; distance: number; bearing: number; /** Running: the soil flies. */ fast: boolean};
type Watch = {biosphere?: Biosphere; exo?: ExoPoint & {heading: number} | null};

/** Follows the beasts near the hunter between two frames. It decides nothing: the rules already did. */
export class MonsterMotion {
  readonly states = new Map<string, MonsterState>();
  cues: MonsterCue[] = [];
  private nextCall = 6;
  private clock = 0;
  reset() { this.states.clear(); this.cues = []; }
  update(world: ExoWorld, ecology: Ecology, log: Watch, hunt: ExoHunt, events: readonly ExoHuntEvent[], dt: number) {
    this.cues = []; this.clock += dt;
    const e = log.exo, body = exoHuntBody(world); if (!e || !body) { this.reset(); return; }
    const {radius} = body, {tick} = hunt.save, reach = motion.nearM / radius * 180 / Math.PI, seen = new Set<string>();
    const outcomes = new Map<string, Outcome>(), told: {id: string; kind: VoiceKind}[] = [];
    for (const v of events) switch (v.type) {
      case 'hurt': outcomes.set(v.id, 'hit'); break; case 'evaded': outcomes.set(v.id, 'miss'); break;
      case 'parried': outcomes.set(v.id, 'stun'); break; case 'stagger': outcomes.set(v.id, 'stagger'); break;
      case 'alert': case 'tell': case 'charge': told.push({id: v.id, kind: v.type}); break; case 'feint': told.push({id: v.id, kind: 'tell'}); break;
      case 'snared': told.push({id: v.id, kind: 'pain'}); break;
      case 'wound': if (v.hp > 0) told.push({id: v.id, kind: 'pain'}); break;
    }
    let caller: MonsterCue | undefined;
    for (const h of log.biosphere?.regions ?? []) {
      if (h.system !== world.system || h.body !== world.body) continue;
      for (const a of h.animals) {
        if (Math.abs(a.lat - e.lat) > reach) continue;
        const id = exoResidentId(h, a.seed), actor = hunt.actors[id], near = rangeTo(e, a, radius);
        if (near.distance > motion.nearM && !actor) continue;
        const niche = exoNiche(world, a), l = ecology.beasts[niche], plan = planOf(l), me = individual(a.seed), size = l.size * me.size * (niche === 'alpha' ? 1.24 : 1) * 1.06, weight = size ** 3 * (l.plan === 'colosse' ? 3 : l.plan === 'bossu' || l.plan === 'carapace' ? 1.6 : 1);
        const mode = actor && actor.mode !== 'lost' ? actor.mode : a.activity;
        const cue = (kind: MonsterCue['kind'], at: ExoPoint = a, from = near): MonsterCue => ({kind, id, at: {lat: at.lat, lon: at.lon}, heading: a.heading, weight, size, attack: plan.attack, timbre: plan.timbre, seed: a.seed * 997 % 1, distance: from.distance, bearing: from.bearing, fast: mode === 'charge' || mode === 'flee' || a.activity === 'flee'});
        const old = this.states.get(id), outcome = outcomes.get(id);
        const s: MonsterState = old ?? {mode, since: tick, outcome: null, heading: a.heading, lean: 0, stride: a.stride, wound: -99, pace: 0};
        if (s.mode !== mode || outcome) { s.mode = mode; s.since = tick; s.outcome = outcome ?? null; }
        if (actor && actor.woundTick) s.wound = actor.woundTick;
        // It leans into its turn, as anything that runs.
        if (dt > 0) s.lean += (clamp(wrap(a.heading - s.heading) / dt * motion.leanPerTurn, -motion.maxLean, motion.maxLean) - s.lean) * (1 - Math.exp(-dt * 7));
        const turned = ((a.stride - s.stride) % TAU + TAU) % TAU;
        if (dt > 0 && turned < Math.PI) s.pace += (turned / dt - s.pace) * (1 - Math.exp(-dt * 5));
        if (old && turned > 0 && turned < Math.PI && near.distance < 42) for (const f of plan.feet) if (this.lands(s.stride, turned, f[2])) this.cues.push(this.step(cue, a, l, f, size, radius, e));
        s.heading = a.heading; s.stride = a.stride; this.states.set(id, s); seen.add(id);
        for (const t of told) if (t.id === id) this.cues.push(cue(t.kind));
        if (outcome) this.cues.push(cue(outcome === 'stun' || outcome === 'stagger' ? 'parried' : 'blow'));
        if (mode === 'recover' && tick - s.since > 20 && (tick - s.since) % 26 < Math.max(1, dt * tuning.clock.hz)) this.cues.push(cue('pant'));
        if (!actor && near.distance > 5 && (!caller || (a.seed * 7919 + this.clock) % 1 < .3)) caller = cue('call');
      }
    }
    // The dead are no longer residents: the fall is placed from the trophy.
    for (const v of events) if (v.type === 'fall') {
      const l = ecology.beasts[v.take.niche], {distance, bearing} = rangeTo(e, v.take, radius), plan = planOf(l), size = l.size * (v.take.niche === 'alpha' ? 1.31 : 1.06);
      this.cues.push({kind: 'fall', id: v.take.id, at: {lat: v.take.lat, lon: v.take.lon}, heading: 0, weight: size ** 3, size, attack: plan.attack, timbre: plan.timbre, seed: .5, distance, bearing, fast: false});
    }
    if (caller && this.clock > this.nextCall) { const [least, most] = sound.callEveryS; this.nextCall = this.clock + least + (most - least) * caller.seed; this.cues.push(caller); }
    for (const id of this.states.keys()) if (!seen.has(id)) this.states.delete(id);
  }
  /** A foot lands when its swing ends: a quarter turn after the peak. */
  private lands(from: number, turned: number, phase: number) { return ((Math.PI / 2 - phase * Math.PI - from) % TAU + TAU) % TAU <= turned; }
  private step(cue: (kind: MonsterCue['kind'], at?: ExoPoint, from?: {distance: number; bearing: number}) => MonsterCue, a: Resident, l: Beast, [side, along]: number[], size: number, radius: number, e: ExoPoint) {
    const b = beastBuild(l), x = side * b.wide * 1.1 * size, z = -along * b.long * size, at = travel(a, a.heading + Math.atan2(x, z), Math.hypot(x, z), radius);
    return cue('step', at, rangeTo(e, at, radius));
  }
}

type Heard = {sound: SceneAudioSound; gain: number; pan: number; cutoff: number; role: 'step' | 'voice' | 'warning'};
const kinds = {blow: 'strike', spent: 'pant', parried: 'pain'} as const;
/** The beasts of this frame, as the hunter hears them. */
export function creatureSounds(cues: readonly MonsterCue[], heading: number): Heard[] {
  return cues.map(c => {
    const kind = c.kind in kinds ? kinds[c.kind as keyof typeof kinds] : c.kind as VoiceKind, step = kind === 'step';
    return {sound: monsterVoice(c.timbre, c.weight, kind, c.seed), role: step ? 'step' : kind === 'tell' || kind === 'charge' ? 'warning' : 'voice', ...heard(c, heading, (step ? sound.stepM : sound.voiceM) * Math.sqrt(Math.max(.4, c.weight)))};
  });
}
type Foreign = {type: string; id: string};
type Body = {id: string; at: ExoPoint; size: number; timbre: Timbre; seed: number};
const foreign: Record<string, [VoiceKind, Heard['role']]> = {
  warn: ['alert', 'voice'], tell: ['tell', 'warning'], rage: ['charge', 'warning'], rise: ['charge', 'warning'], shake: ['charge', 'warning'], strike: ['strike', 'voice'],
  impact: ['step', 'step'], knot: ['pain', 'voice'], stab: ['pain', 'voice'], wound: ['pain', 'voice'], down: ['fall', 'voice'], fall: ['fall', 'voice'],
};
/** Colossi and hunting plants, with the voice of their own shape. `weight` of a colossus is what the ear needs, not its tonnage. */
export function giantSounds(cues: readonly Foreign[], bodies: readonly Body[], e: ExoPoint & {heading: number}, radius: number): Heard[] {
  return cues.flatMap(({type, id}) => {
    const body = bodies.find(b => b.id === id), entry = foreign[type]; if (!body || !entry) return [];
    const [kind, role] = entry, weight = kind === 'step' ? body.size * 8 : body.size * 1.8;
    return [{sound: monsterVoice(body.timbre, weight, kind, body.seed), role, ...heard(rangeTo(e, body.at, radius), e.heading, sound.voiceM * Math.sqrt(weight))}];
  });
}
export const titanTimbre = (plan: string) => data.titans[plan as keyof typeof data.titans] as Timbre;
export const snareTimbre = (attack: string) => data.snares[attack as keyof typeof data.snares] as Timbre;
