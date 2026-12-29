import {RESERVE_DEPLOYMENT_AUDIO_SOUNDS_V1 as releaseSounds} from '../systems/reserveHuntDeploymentAudioV1';
import type {FallScene,fallCue} from './reserveFlight';
import type {WarCue} from './warSiege';
import type {LeapCue} from './exoLeapSession';
import type {ExoHuntEvent} from './exoHunt';
import type {MainWeapon, SwingStyle} from './exoArsenal';
import {launcherOf, type Launcher} from './exoLaunchers';
import {mainSecond} from './exoSecond';
import type {ExoSurface} from './exoSurface';
import type {DuelCue} from './starDuel';
import type {PlanetFlight} from './planetFlight';
import {inverseGeo} from './planetGeodesy';
import {recallMotion} from './planetRecall';
import {STANDBY} from './planetInsertion';
import { GameSceneAudio, type SceneAudioSound } from '../systems/sceneAudio';
import { isOutside, missionJD, siteFor, target, type Phase, type SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';
import { weather } from './weather';
import type { ExoWeather } from './exoWeather';
import type { ClimateCue } from './exoClimateSession';
import { bodyId, surfaceSun, worldAir } from './worlds';

// Original synthesis only. Let the existing game voice handle audio-rate
// envelopes, stereo fallback, noise generation and cleanup on source end.
const tone = (frequency: number, endFrequency: number, duration: number, gain = .045, delay = 0) =>
  ({ frequency, endFrequency, duration, gain, delay });
const noise = (filterFrequency: number, endFilterFrequency: number, duration: number, gain = .14, delay = 0) =>
  ({ filterFrequency, endFilterFrequency, duration, gain, delay });
const drive = { tones: [tone(59, 59, 1, .098), tone(118.7, 118.7, 1, .026)] };
const air = { noises: [noise(1100, 1100, 1, .29)] };
const grains = { noises: [noise(4100, 4100, 1, .22)] };
const breath = { noises: [noise(720, 720, 1, .12)] };
const field = { tones: [tone(176, 176, 1, .019), tone(178.5, 178.5, 1, .012)] };
const latch = { tones: [tone(142, 49, .24, .12)], noises: [noise(1600, 200, .19)] };
const hatch = { noises: [noise(560, 2900, .55), noise(132, 65, .34)] };
/** Torn plate, then the two falling notes of a system that dies. */
const partHurt = { tones: [tone(210, 96, .3, .06)], noises: [noise(2600, 420, .26, .1)] };
const climateCalls: Record<ClimateCue, SceneAudioSound> = {
  warn: { tones: [tone(610, 610, .13, .04), tone(610, 610, .13, .04, .22)] },
  low: { tones: [tone(740, 700, .12, .05), tone(740, 700, .12, .05, .18), tone(740, 520, .26, .05, .36)] },
  gone: { tones: [tone(420, 180, .7, .07), tone(840, 360, .7, .03)], noises: [noise(1800, 300, .6, .06)] },
  safe: { tones: [tone(330, 494, .28, .035)], noises: [noise(900, 300, .4, .04)] },
};
const partOut = { tones: [tone(520, 505, .22, .05), tone(330, 88, .8, .075)], noises: [noise(3100, 180, .55, .13)] };
const mending = { tones: [tone(96, 118, .5, .05)], noises: [noise(5200, 3900, .4, .05)] };
const status = (on: boolean) => ({ tones: [on ? tone(380, 710, .23) : tone(580, 194, .24)] });
/** Each held weapon by the way it moves the air, then what it is made of. */
const swings: Record<SwingStyle, SceneAudioSound> = {
  thrust: { tones: [tone(1300, 520, .1, .02)], noises: [noise(4200, 1500, .12, .11)] },
  sweep: { tones: [tone(1650, 560, .16, .022)], noises: [noise(3000, 760, .22, .15)] },
  // The shaft passes three times.
  spin: { tones: [tone(420, 300, .3, .018)], noises: [noise(900, 2700, .12, .12), noise(2700, 800, .24, .14)] },
  chop: { tones: [tone(300, 74, .34, .06)], noises: [noise(1500, 220, .38, .22)] },
  lash: { tones: [tone(5200, 900, .05, .045, .12)], noises: [noise(700, 6800, .2, .16)] },
  stab: { tones: [tone(2100, 1200, .06, .018)], noises: [noise(4800, 2100, .08, .1)] },
  punch: { tones: [tone(190, 58, .2, .11), tone(980, 420, .08, .03)], noises: [noise(1900, 300, .16, .18)] },
};
const hum = [tone(118, 236, .3, .05), tone(236, 118, .34, .035)];
const cues: Partial<Record<Phase, SceneAudioSound>> = {
  cockpit: hatch, launch: hatch, docking: latch, landed: latch, release: latch, opening: hatch,
  landing: { tones: [tone(280, 139, .42, .057)], noises: [noise(450, 180, .39)] },
  disembark: hatch, board: hatch, winch: { tones: [tone(126, 330, .72)] },
  ascent: { tones: [tone(38, 156, .85, .09)], noises: [noise(140, 620, .92)] },
  descent: { tones: [tone(133, 60, .85, .08)], noises: [noise(600, 170, .92)] },
  transfer: { tones: [tone(58, 244, 1, .075), tone(174, 490, .98, .032, .15)] },
  orbit: { tones: [tone(330, 330, .29), tone(495, 495, .39, .037, .16)] },
};
/** The gesture, with the hum of held light or the blast of the great gauntlet. */
export const swingSound = (m: Pick<MainWeapon, 'id' | 'style' | 'glow'>): SceneAudioSound =>
  m.id === 'shock-gauntlet' ? hunt.shock : m.glow ? {...swings[m.style], tones: [...swings[m.style].tones ?? [], ...hum]} : swings[m.style];
// Effort, metal and beasts of the hunt on foot. Pitch falls with body weight.
/** Steel dart, then the cable that runs off its drum. */
const harpoonSound = { tones: [tone(310, 70, .2, .07)], noises: [noise(3800, 500, .16, .2), noise(1400, 2600, .7, .06)] };
/** The second use of a held weapon may swing in another way. */
const swungAs = (arm: 'lance' | 'second', m: MainWeapon) => { const s = arm === 'second' ? mainSecond(m) : undefined; return s && 'blow' in s ? s.blow.style : m.style; };
/** Leather and metal: something leaves its hook, or finds it again. */
const handSound = {
  draw: { tones: [tone(1500, 2300, .07, .008)], noises: [noise(2600, 5200, .13, .05), noise(600, 300, .08, .04)] },
  stow: { tones: [tone(900, 420, .06, .01)], noises: [noise(3600, 1100, .14, .04), noise(420, 180, .07, .05)] },
};
/** A telescopic shaft: three stages lock one after the other. */
const foldSound = {
  draw: { tones: [tone(1250, 1300, .04, .014, .08), tone(1650, 1700, .04, .014, .15), tone(2200, 2260, .05, .016, .22)], noises: [noise(1800, 5600, .26, .06)] },
  stow: { tones: [tone(2100, 2050, .04, .012, .04), tone(1500, 1450, .04, .012, .11), tone(1050, 980, .05, .014, .18)], noises: [noise(5200, 1500, .24, .05)] },
};
/** Steel that runs out of the gauntlet, rings, and locks; then the long slide home and its stop. The arm of the caster turns on two small motors. */
const mechanisms = {
  out: { tones: [tone(2350, 3900, .1, .014, .02), tone(3150, 3060, .42, .012, .13), tone(4720, 4600, .3, .006, .14), tone(210, 120, .06, .04, .15)], noises: [noise(2600, 8200, .15, .13), noise(5200, 2400, .05, .1, .15)] },
  home: { tones: [tone(3300, 1900, .2, .009), tone(170, 95, .07, .035, .24)], noises: [noise(7000, 1700, .24, .08), noise(1500, 500, .05, .07, .24)] },
  wake: { tones: [tone(190, 520, .22, .018), tone(620, 700, .06, .014, .26), tone(1240, 1240, .07, .01, .34)], noises: [noise(1200, 2600, .24, .025), noise(3000, 900, .04, .05, .24)] },
  sleep: { tones: [tone(500, 170, .3, .016)], noises: [noise(2200, 800, .3, .022), noise(900, 300, .05, .05, .32)] },
};
/** Throat and chest: a cry that opens, breaks and falls. */
const roarSound = { tones: [tone(88, 210, .5, .15), tone(210, 74, 1.1, .16, .42), tone(133, 318, .42, .07, .04), tone(318, 96, 1.05, .08, .4)], noises: [noise(420, 1900, .5, .16), noise(1700, 260, 1.2, .2, .4)] };
/** A stolen laugh: seven beats that slow and sink. */
const laughSound = { tones: [0, .19, .37, .56, .78, 1.03, 1.33].flatMap((at, i) => [tone(196 - 13 * i, 128 - 9 * i, .15 + .012 * i, .085, at), tone(392 - 26 * i, 250 - 17 * i, .12, .03, at)]), noises: [0, .37, .78, 1.33].map(at => noise(900, 340, .13, .05, at)) };
/** The two hoses let go one after the other, then the seal; the same steps backwards when it is worn again. */
const maskSound = {
  off: { tones: [tone(1240, 880, .05, .02, .33), tone(1180, 820, .05, .02, .63), tone(150, 92, .24, .04, .92)], noises: [noise(5200, 1500, .36, .13, .33), noise(4600, 1300, .34, .12, .63), noise(700, 240, .3, .07, .94)] },
  on: { tones: [tone(120, 170, .2, .04, 1.95), tone(880, 1320, .07, .022, 2.32), tone(660, 990, .2, .022, 2.62)], noises: [noise(300, 900, .2, .07, 1.95), noise(1500, 5000, .22, .09, 2.3), noise(1500, 5000, .26, .09, 2.6)] },
};
const shortSound = { tones: [tone(1900, 260, .34, .035), tone(97, 97, .3, .05)], noises: [noise(6200, 900, .4, .15), noise(2600, 5200, .12, .1, .2)] };
const careSound = { tones: [tone(520, 470, .05, .018, .16), tone(760, 700, .05, .02, .34)], noises: [noise(1600, 700, .1, .06), noise(2600, 900, .09, .07)] };
/** The bracelet answers, then the weapon tears itself loose. */
const recallSound = { tones: [tone(1180, 1180, .06, .02), tone(1570, 1570, .07, .02, .09)], noises: [noise(900, 3200, .4, .07)] };
const hunt = {
  blade: { tones: [tone(1900, 640, .12, .02)], noises: [noise(3400, 900, .17, .13)] },
  heavy: { tones: [tone(620, 120, .3, .05)], noises: [noise(2100, 320, .34, .2)] },
  lance: { tones: [tone(1300, 520, .1, .02)], noises: [noise(4200, 1500, .12, .11)] },
  throw: { tones: [tone(360, 150, .3, .03)], noises: [noise(1500, 3600, .22, .12), noise(700, 160, .2, .09)] },
  guard: { tones: [tone(1500, 1380, .1, .02)], noises: [noise(3000, 2200, .08, .06)] },
  parried: { tones: [tone(2350, 2200, .5, .05), tone(3170, 3010, .42, .03), tone(170, 60, .22, .09)], noises: [noise(5200, 1800, .1, .2)] },
  plasma: { tones: [tone(980, 92, .27, .075), tone(210, 58, .34, .06)], noises: [noise(2600, 240, .3, .15)] },
  dodge: { noises: [noise(420, 1500, .2, .15)] },
  dive: { tones: [tone(240, 90, .3, .05)], noises: [noise(500, 2400, .34, .13)] },
  wound: { tones: [tone(190, 74, .18, .08)], noises: [noise(900, 260, .16, .17)] },
  weak: { tones: [tone(520, 1040, .13, .05), tone(150, 48, .3, .1)], noises: [noise(1500, 300, .24, .2)] },
  hurt: { tones: [tone(96, 38, .38, .15)], noises: [noise(380, 120, .3, .24)] },
  alert: { tones: [tone(128, 88, .5, .055), tone(191, 121, .5, .03)] },
  tell: { tones: [tone(74, 168, .55, .1), tone(111, 240, .55, .05)], noises: [noise(260, 700, .5, .08)] },
  charge: { tones: [tone(230, 70, .42, .11)], noises: [noise(700, 180, .4, .17)] },
  fall: { tones: [tone(140, 31, .75, .1)], noises: [noise(500, 90, .55, .19)] },
  scan: { tones: [tone(660, 660, .09, .03), tone(990, 990, .16, .035, .1)] },
  decoy: { tones: [tone(430, 720, .16, .05), tone(410, 690, .16, .05, .3), tone(360, 250, .34, .045, .6)] },
  toss: { noises: [noise(700, 2100, .16, .09)] },
  armed: { tones: [tone(1240, 1240, .05, .035), tone(1660, 1660, .07, .035, .09)], noises: [noise(3400, 1700, .06, .06)] },
  jaws: { tones: [tone(2100, 620, .16, .07), tone(140, 48, .3, .12)], noises: [noise(5600, 900, .12, .26), noise(420, 110, .3, .14)] },
  shock: { tones: [tone(64, 26, .9, .16), tone(520, 70, .4, .07)], noises: [noise(3800, 90, .8, .3)] },
  drag: { tones: [tone(1700, 900, .07, .03), tone(1500, 820, .07, .03, .12), tone(1600, 760, .07, .03, .24)], noises: [noise(2600, 900, .34, .11)] },
  loose: { tones: [tone(620, 190, .24, .06)], noises: [noise(2600, 500, .2, .14)] },
  ping: { tones: [tone(1480, 1480, .07, .04), tone(1480, 1480, .07, .04, .16), tone(1960, 1960, .1, .04, .32)] },
  tread: { tones: [tone(52, 24, .8, .17), tone(31, 21, 1, .12)], noises: [noise(190, 45, .8, .2)] },
  trophy: { tones: [tone(196, 196, .5, .06), tone(294, 294, .8, .055, .22)] },
  refused: { tones: [tone(210, 160, .12, .035)] },
  heal: { tones: [tone(290, 434, .3, .035)], noises: [noise(2200, 600, .4, .06)] },
  defeat: { tones: [tone(120, 28, 1.1, .13)], noises: [noise(300, 60, 1, .16)] },
};
/** A long horn from the keep: a wave leaves it. */
const warHorn = { tones: [tone(87, 92, 1, .1), tone(131, 138, 1, .06, .04), tone(174, 184, .9, .03, .1)], noises: [noise(420, 300, 1, .05)] };
/** What a launcher says: heavy light falls low, light bolts snap, steel whistles, a string hums. */
export function shotSound(w: Launcher): SceneAudioSound {
  const heavy = clamp((w.damage - 8) / 62), v = w.volley ? .6 : 1;
  switch (w.shot) {
    case 'bolt': return w.tint === '#a6ff4a' ? { tones: [tone(2100, 620, .09, .05 * v), tone(480, 210, .1, .04)], noises: [noise(4200, 1600, .07, .08)] }
      : { tones: [tone(1250 - 420 * heavy, 92, (.16 + .16 * heavy) * (v < 1 ? .7 : 1), .075 * v), tone(260 - 90 * heavy, 58, .2 + .24 * heavy, .065 * v)], noises: [noise(2900 - 700 * heavy, 240, .14 + .22 * heavy, .15 * v)] };
    case 'beam': return w.volley ? { tones: [tone(310, 340, .13, .045), tone(622, 655, .13, .03)], noises: [noise(3200, 2400, .12, .06)] }
      : { tones: [tone(2400, 130, .3, .06), tone(130, 44, .55, .11)], noises: [noise(5200, 260, .4, .19)] };
    case 'disc': case 'star': return { tones: [tone(1750, 2350, .28, .03), tone(1180, 1560, .34, .025)], noises: [noise(2300, 5200, .3, .12)] };
    case 'bolas': return { tones: [tone(310, 520, .3, .03)], noises: [noise(500, 1700, .16, .1), noise(420, 1900, .33, .07)] };
    case 'arrow': return { tones: [tone(196, 118, .34, .09), tone(392, 240, .16, .03)], noises: [noise(3600, 1300, .14, .11)] };
    case 'net': return { tones: [tone(240, 96, .12, .09)], noises: [noise(1200, 4200, .26, .17)] };
    case 'spear': return { tones: [tone(520, 104, .09, .1), tone(2300, 1500, .16, .025)], noises: [noise(3800, 700, .13, .2)] };
    case 'grenade': return hunt.toss;
    case 'missile': return { tones: [tone(120, 320, .5, .06)], noises: [noise(500, 2600, .55, .22)] };
  }
}
/** The burst of a charge: a boom, a breath of fire, or ice that cracks. */
export const blastSound = (w: Launcher): SceneAudioSound => w.hold
  ? { tones: [tone(2900, 1200, .4, .05), tone(3700, 1900, .3, .03, .08)], noises: [noise(6200, 1400, .5, .22)] }
  : { tones: [tone(92, 24, .9, .19)], noises: [noise(w.bleed ? 1300 : 2600, 60, w.bleed ? 1.1 : .8, .34)] };
const caughtSound: SceneAudioSound = { tones: [tone(1500, 1380, .12, .05)], noises: [noise(3200, 900, .07, .15)] };
const nettedSound: SceneAudioSound = { tones: [tone(160, 70, .2, .06)], noises: [noise(1900, 500, .34, .19)] };
/** The bracelet: relays, blades that unfold, a line that sings, a charge that counts. */
const reelSound: SceneAudioSound = { tones: [tone(310, 780, .7, .035)], noises: [noise(3800, 1500, .8, .13)] };
const meltSound: SceneAudioSound = { tones: [tone(740, 210, .5, .02)], noises: [noise(5200, 900, 1.9, .2)] };
const burstSound: Record<'mine' | 'shock' | 'destruct', SceneAudioSound> = {
  mine: { tones: [tone(96, 26, .7, .2)], noises: [noise(2800, 70, .7, .34)] },
  shock: { tones: [tone(58, 19, 1.3, .28), tone(1900, 240, .22, .05)], noises: [noise(420, 60, .9, .2)] },
  destruct: { tones: [tone(70, 17, 3.2, .3), tone(41, 20, 3.6, .24)], noises: [noise(2100, 40, 3.1, .42)] },
};
/** Faster to the ear and higher as the end comes near. */
const countSound = (left: number): SceneAudioSound => { const f = 620 + 55 * (13 - left); return { tones: [tone(f, f * .92, .07, .06), tone(f * 1.5, f * 1.4, .06, .045, .11), ...(left < 5 ? [tone(f * 2, f * 2.2, .12, .05, .24)] : [])] }; };
function techSound(kind: string, state: string): SceneAudioSound | undefined {
  if (kind === 'shield') return { tones: [tone(state === 'used' ? 900 : 1500, state === 'used' ? 1900 : 640, .16, .03)], noises: [noise(state === 'used' ? 2400 : 5200, state === 'used' ? 6800 : 1500, .24, .22)] };
  if (kind === 'drone') return { tones: [tone(190, 420, .5, .05), tone(385, 830, .5, .025)], noises: [noise(900, 2600, .5, .1)] };
  if (kind === 'sift') return { tones: [tone(state === 'used' ? 60 : 240, state === 'used' ? 240 : 50, .9, .1)], noises: [noise(600, 3200, .7, .08)] };
  if (kind === 'hook') return { noises: [noise(5200, 900, .16, .26)] };
  if (kind === 'map') return { tones: [tone(1200, 1650, .1, .02), tone(1650, 2100, .1, .018, .1)] };
  if (kind === 'destruct') return state === 'used' ? { tones: [tone(300, 1300, .6, .06)] } : { tones: [tone(1300, 300, .4, .05)] };
  if (kind === 'snare') return { tones: [tone(140, 620, .3, .07), tone(1240, 420, .5, .03, .16)], noises: [noise(3400, 700, .5, .2)] };
  if (kind === 'shard') return state === 'used' ? { tones: [tone(210, 96, .7, .14), tone(1700, 2300, .3, .02, .1)], noises: [noise(900, 260, .6, .2)] } : hunt.scan;
  if (kind === 'sampler') return { tones: [tone(760, 1240, .3, .03)], noises: [noise(5200, 2100, .3, .08)] };
  // The stolen voice, bent by the machine that plays it.
  if (kind === 'mimic') return { tones: [tone(300, 150, .7, .1), tone(310, 420, .5, .07, .55), tone(155, 80, .9, .06, .1)], noises: [noise(1300, 400, .8, .1)] };
  if (kind === 'keel') return { noises: [noise(7200, 2600, .22, .16)] };
  if (kind === 'pearl') return state === 'used' ? { tones: [tone(2100, 520, .5, .03)], noises: [noise(3200, 900, .5, .06)] } : { noises: [noise(5200, 1200, .4, .16)] };
  if (kind === 'flayer') return { tones: [tone(state === 'used' ? 480 : 900, state === 'used' ? 900 : 420, .2, .04)] };
  if (kind === 'shrine') return { tones: [tone(48, 74, 1.8, .16), tone(96, 148, 1.8, .07)], noises: [noise(320, 120, 1.6, .1)] };
  if (state === 'ready') return hunt.armed;
  return state === 'used' ? hunt.toss : hunt.scan;
}
const warning = { tones: [tone(550, 418, .17), tone(550, 418, .17, .045, .18)] };
/** One creature heard from here. */
export type CreatureSound = {sound: SceneAudioSound; gain: number; pan: number; cutoff: number; role: 'step' | 'voice' | 'warning'};
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Retain values rather than a mutable game-state reference. No sound event
// is serialized or replayed when starting from a save or returning from pause.
function snapshot(s: SpeeState, lightning: number) {
  return { phase: s.phase, time: s.time, site: s.siteId, x: s.player.x, z: s.player.z,
    vertical: s.vertical, mask: s.mask, cloak: s.cloak, thermal: s.thermal, scan: s.scan,
    auto: s.auto, tracker: s.tracker, traces: s.traces, visited: s.visited, lightning,
    observed: s.observed, charge: s.charge, supply: s.supply, abort: s.abort, heat: s.heat };
}

/** SPEE can also run as an offline standalone app without GameAudio. Only
 * unlock(), called by a user gesture, may create or resume an AudioContext. */
export class AudioScene {
  private context?: AudioContext;
  private master?: GainNode;
  private limiter?: DynamicsCompressorNode;
  private disposed = false;
  private previous?: ReturnType<typeof snapshot>;
  private stride = 0;
  private huntStride = 0;
  private foot = 1;
  private nextNature = 0;
  private nextThunder = 0;
  private nextBeacon = 0;
  private readonly owner = {
    unlock: async () => {},
    graph: () => this.context?.state === 'running' && this.master
      ? { context: this.context, effects: this.master } : null,
  };
  private readonly engine = new GameSceneAudio(this.owner);
  private readonly wind = new GameSceneAudio(this.owner);
  private readonly helmet = new GameSceneAudio(this.owner);
  private readonly equipment = new GameSceneAudio(this.owner);
  private readonly precipitation = new GameSceneAudio(this.owner);
  private readonly beacon = new GameSceneAudio(this.owner);
  // Four two-layer effect slots, a beacon and seven sustained layers. Alert
  // and movement slots keep footfalls from interrupting important signals.
  private readonly alert = new GameSceneAudio(this.owner);
  private readonly movement = new GameSceneAudio(this.owner);
  private readonly feedback = new GameSceneAudio(this.owner);
  private readonly surroundings = new GameSceneAudio(this.owner);
  /** Beasts, colossi and hunting plants: two mouths and two feet at once. */
  private readonly mouths = [new GameSceneAudio(this.owner), new GameSceneAudio(this.owner)];
  private readonly feet = [new GameSceneAudio(this.owner), new GameSceneAudio(this.owner)];
  private readonly loud = [0, 0];
  private pace = 0;
  private readonly voices = [...this.mouths, ...this.feet, this.engine, this.wind, this.helmet, this.equipment,
    this.alert, this.movement, this.feedback, this.surroundings, this.precipitation, this.beacon];

  unlock(): void {
    if (this.disposed || typeof AudioContext === 'undefined') return;
    try {
      if (!this.context) {
        const c = this.context = new AudioContext();
        const limiter = this.limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -18;
        limiter.knee.value = 8;
        limiter.ratio.value = 10;
        limiter.attack.value = .004;
        limiter.release.value = .22;
        const master = this.master = c.createGain();
        master.gain.value = 0;
        master.connect(limiter);
        limiter.connect(c.destination);
        c.onstatechange = () => { if (c.state !== 'running') this.mute(); };
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => this.mute());
    } catch {
      // Autoplay restrictions or unavailable hardware must not block flight.
      this.mute();
    }
  }

  private cue(slot: GameSceneAudio, sound: SceneAudioSound, pan = 0, cutoff = 10000, gain = 1) {
    slot.stop();
    slot.setSpatial(gain, pan, cutoff);
    slot.play(sound);
  }

  private layer(slot: GameSceneAudio, id: string, sound: SceneAudioSound, gain: number, pan: number, cutoff: number) {
    const active = slot.isPlaying();
    if (gain < .001 && !active) return;
    slot.setSpatial(clamp(gain), pan, cutoff);
    if (!active || slot===this.wind) slot.loop(id, sound);
  }

  private globalLast?:{onFoot:boolean;thermal:boolean;cloak:boolean;mask:boolean;auto:boolean;
    drop?:NonNullable<PlanetFlight['drop']>['phase']};
  private driving=false;
  /** The great drive winds up, and falls back to the engines when it lets go. */
  drive(on:boolean) {
    if(on===this.driving)return;
    this.driving=on;
    if(this.disposed||this.context?.state!=='running')return;
    this.cue(this.feedback,on?{tones:[tone(46,188,1.5,.12),tone(92,742,1.35,.04,.12),tone(1480,2220,.3,.02,1.22)],noises:[noise(180,2600,1.5,.07)]}
      :{tones:[tone(236,52,.7,.12),tone(880,220,.42,.03)],noises:[noise(2200,160,.62,.09)]});
  }
  scan(post:boolean) {
    if(this.disposed||this.context?.state!=='running')return;
    this.cue(this.feedback,{tones:[tone(165,856,.21,.036),tone(814,423,.19,.027,.24),
      tone(post?918:611,post?1220:735,.24,.036,.47)],noises:[noise(1100,4500,.23,.06)]});
  }
  planet(s:PlanetFlight,dt:number,heat=0) {
    if(this.disposed||this.context?.state!=='running'||!this.master)return;
    const previous=this.globalLast;
    if(!previous)this.master.gain.setTargetAtTime(.75,this.context.currentTime,.036);
    const density=clamp(Math.sqrt(worldAir('earth',s.altitude).density/1.225));
    const speed=Math.hypot(s.speed,s.vertical);
    const retrieval=s.recall&&recallMotion(s);
    const path=s.ship?inverseGeo(s,retrieval?.ship??s.ship):null;
    const power=clamp(speed/140);
    const stage=s.drop?.phase;
    const height=retrieval?retrieval.recall.altitude-s.altitude-retrieval.recall.lift:s.drop?STANDBY:0;
    const radial=Math.hypot(path?.metres??0,height);
    const load=s.drop?.drive??0;
    this.layer(this.engine,'drive',drive,path ? .32*density/(1+(radial/13)**2):
      s.drop ? .09+.5*Math.abs(load)+.11*power:.22+.56*power,
      path&&radial>.01?Math.sin(path.heading-s.heading)*path.metres/radial:0,240+740*power);
    this.layer(this.surroundings,'entry',grains,heat*.58,0,500+heat*2100);
    this.layer(this.wind,'wind',air,density*(s.onFoot?.09+.014*s.speed:.055+.62*power),0,650+power*1600);
    this.layer(this.helmet,'breath',breath,s.onFoot&&s.mask?.13+.07*Math.sin(s.time*1.6):0,0,800);
    this.layer(this.equipment,'field',field,s.cloak?.83:s.thermal?.36:0,0,880);
    if(previous){
      if(previous.drop!==stage){
        if(stage==='opening'&&s.drop?.kind==='spear'){
          this.cue(this.movement,{tones:[tone(97,31,.49,.21)],noises:[noise(820,52,.67,.29),noise(3400,210,.56,.14,.12)]});
          this.cue(this.feedback,{noises:[noise(1760,510,.73,.11,.13),noise(721,130,.18,.12,.87)]});
        }else if(stage==='opening'||stage==='lift')this.cue(this.feedback,hatch);
        else if(stage==='release'||stage==='withdraw'||stage==='closing'||stage===undefined||stage==='field'&&s.drop?.kind==='drop')
          this.cue(this.feedback,latch);
        this.stride=0;
      }else if(s.onFoot!==previous.onFoot){this.stride=0;this.cue(this.feedback,s.onFoot?hatch:latch);}
      else if(s.mask!==previous.mask)this.cue(this.feedback,status(s.mask));
      else if(s.cloak!==previous.cloak)this.cue(this.feedback,status(s.cloak));
      else if(s.thermal!==previous.thermal)this.cue(this.feedback,status(s.thermal));
      else if(s.auto!==previous.auto)this.cue(this.beacon,status(s.auto));
      if(s.onFoot&&s.speed>0&&(this.stride+=s.speed*dt)>=1.7){
        this.stride=0;this.foot*=-1;
        this.cue(this.movement,{tones:[tone(105,45,.16,.064)],noises:[noise(820,245,.14,.08)]},this.foot*.16);
      }
    }
    this.globalLast={onFoot:s.onFoot,mask:s.mask,thermal:s.thermal,cloak:s.cloak,auto:s.auto,drop:stage};
  }

  toggled(on: boolean) {
    if (!this.disposed && this.context?.state === 'running') this.cue(this.feedback, status(on));
  }

  trophy() {
    if (!this.disposed && this.context?.state === 'running') this.cue(this.feedback, hunt.trophy);
  }

  /** Guns, shields and warnings of a duel between ships. The lock keeps its own slot. */
  duel(cues: readonly DuelCue[]) {
    if (this.disposed || this.context?.state !== 'running') return;
    for (const c of cues) switch (c.type) {
      case 'shot': this.cue(c.from === 'pilot' ? this.movement : this.surroundings, c.kind === 'plasma' ? hunt.plasma : c.kind === 'net' ? hunt.toss : harpoonSound); break;
      case 'held': this.cue(c.who === 'pilot' ? this.alert : this.surroundings, c.kind === 'net' ? nettedSound : hunt.jaws); break;
      case 'freed': this.cue(this.surroundings, hunt.loose); break;
      case 'tell': this.cue(this.alert, hunt.tell); break;
      case 'veil': this.cue(this.surroundings, status(false)); break;
      case 'hit': this.cue(this.feedback, c.weak ? hunt.weak : hunt.wound); break;
      case 'hurt': this.cue(this.feedback, hunt.hurt); break;
      case 'sweep': this.cue(this.feedback, hunt.scan); break;
      case 'broken': case 'won': this.cue(this.surroundings, hunt.fall); break;
      case 'hot': case 'shield': case 'fled': this.cue(this.feedback, hunt.refused); break;
      case 'lost': this.cue(this.alert, hunt.defeat); break;
      case 'part': this.cue(this.alert, c.out ? partOut : partHurt); break;
      case 'mend': this.cue(this.feedback, c.done ? status(true) : mending); break;
    }
  }

  /** The siege: wind over the field, what the hunter does, and what falls around. */
  war(cues: readonly WarCue[], me: {x: number; z: number; yaw: number; pace: number; cloaked: boolean}, fire: number, dt: number) {
    if (this.disposed || this.context?.state !== 'running' || !this.master) return;
    if (this.master.gain.value < .7) this.master.gain.setTargetAtTime(.75, this.context.currentTime, .036);
    this.layer(this.wind, 'wind', air, .16, 0, 620); this.layer(this.equipment, 'field', field, me.cloaked ? .9 : 0, 0, 880);
    this.layer(this.surroundings, 'entry', grains, .5 / (1 + (fire / 14) ** 2), 0, 900);
    this.huntStride = me.pace > .3 ? this.huntStride + me.pace * dt : 0;
    if (this.huntStride > 1.75) { this.huntStride = 0; this.foot *= -1; this.cue(this.movement, { tones: [tone(105, 45, .16, .05)], noises: [noise(850, 260, .17, .09)] }, this.foot * .16); }
    for (const c of cues) {
      const far = Math.hypot(c.x - me.x, c.z - me.z), pan = far < 1 ? 0 : .8 * Math.sin(Math.atan2(c.x - me.x, -(c.z - me.z)) - me.yaw), gain = 1 / (1 + (far / 26) ** 2), slot = this.feet[this.pace++ % this.feet.length];
      switch (c.type) {
        case 'swing': this.cue(this.movement, hunt.blade); break;
        case 'hit': this.cue(slot, hunt.wound, pan, 5200, gain); break;
        case 'plasma': this.cue(this.movement, hunt.plasma); break;
        case 'shot': this.cue(this.surroundings, hunt.plasma, pan, 2600, gain); break;
        case 'hurt': this.cue(this.alert, hunt.hurt); break;
        case 'guarded': this.cue(this.feedback, hunt.guard); break;
        case 'down': this.cue(this.alert, hunt.fall); break;
        case 'barrier': this.cue(slot, hunt.parried, pan, 1800, .7 * gain); break;
        case 'breach': case 'barrage': this.cue(this.mouths[c.type === 'breach' ? 0 : 1], hunt.shock, pan, 4200, Math.max(.35, gain)); break;
        case 'refused': this.cue(this.feedback, hunt.refused); break;
        case 'order': this.cue(this.feedback, hunt.scan); break;
        case 'scan': this.cue(this.feedback, hunt.ping); break;
        case 'horn': this.cue(this.alert, warHorn, pan, 1400, .9); break;
        case 'victory': this.cue(this.alert, hunt.trophy); this.cue(this.mouths[0], warHorn); break;
        case 'defeat': this.cue(this.alert, hunt.defeat); break;
      }
    }
  }

  /** What the arm of the hunter does by itself. A veiled hunter keeps it quiet. */
  mechanics(list: readonly (keyof typeof mechanisms)[], cloaked: boolean) { if (this.disposed || this.context?.state !== 'running') return; for (const k of list) this.cue(this.feet[1], mechanisms[k], 0, undefined, cloaked ? .35 : 1); }
  /** Combat events, once each. Threats keep their own slot: a blade or a
   * footfall never hides the warning that a beast is about to charge. */
  hunt(events: readonly ExoHuntEvent[], e: Pick<ExoSurface, 'onFoot' | 'motion'>, cloaked: boolean, dt: number, main?: MainWeapon) {
    if (this.disposed || this.context?.state !== 'running') return;
    this.layer(this.equipment, 'field', field, cloaked ? .9 : 0, 0, 880);
    this.huntStride = e.onFoot && e.motion > .05 ? this.huntStride + e.motion * dt : 0;
    if (this.huntStride > 1.75) {
      this.huntStride = 0; this.foot *= -1;
      this.cue(this.movement, { tones: [tone(105, 45, .16, .05)], noises: [noise(850, 260, .17, .09)] }, this.foot * .16);
    }
    for (const event of events) switch (event.type) {
      case 'blade': if (event.phase === 'active') this.cue(this.movement, main && (event.arm === 'lance' || event.arm === 'second') ? swingSound({...main, style: swungAs(event.arm, main)}) : hunt[event.arm === 'heavy' || event.arm === 'blade' ? event.arm : 'lance']); break;
      case 'recall': this.cue(this.feedback, recallSound); break;
      case 'hands': this.cue(this.feet[0], event.state === 'care' ? careSound : event.slot === 'main' && main?.folds ? foldSound[event.state] : handSound[event.state]); break;
      case 'dragged': this.cue(this.surroundings, hunt.drag); break;
      case 'throw': case 'guard': this.cue(this.movement, hunt[event.type]); break;
      case 'parried': this.cue(this.feedback, hunt.parried); break;
      case 'spear': this.cue(this.feedback, hunt.scan); break;
      case 'plasma': case 'launch': { const w = event.by ? launcherOf(event.by) : undefined; this.cue(this.movement, w ? shotSound(w) : hunt.plasma); break; }
      case 'swell': { const w = launcherOf(event.by)!, t = w.swell!.ticks / 40; this.cue(this.feedback, w.charge === undefined ? { noises: [noise(500, 900, t, .05)] } : { tones: [tone(120, 620, t, .045), tone(181, 935, t, .025)] }); break; }
      case 'caught': case 'fetched': this.cue(this.feedback, caughtSound); break;
      case 'stuck': this.cue(this.surroundings, hunt.armed); break;
      case 'netted': this.cue(this.surroundings, nettedSound); break;
      case 'blast': this.cue(this.surroundings, blastSound(launcherOf(event.by)!)); break;
      case 'tech': { const s = techSound(event.kind, event.state); if (s) this.cue(event.state === 'ready' ? this.surroundings : this.feedback, s); break; }
      case 'burst': this.cue(this.surroundings, burstSound[event.kind]); break;
      case 'blocked': this.cue(this.feedback, hunt.parried); break;
      case 'hauled': this.cue(this.movement, reelSound); break;
      case 'melt': this.cue(this.surroundings, meltSound); break;
      case 'count': this.cue(this.alert, countSound(event.left)); break;
      case 'dodge': this.cue(this.movement, hunt.dodge); break;
      case 'wound': this.cue(this.feedback, event.weak ? hunt.weak : hunt.wound); break;
      case 'hurt': this.cue(this.feedback, hunt.hurt); break;
      case 'alert': this.cue(this.surroundings, hunt.alert); break;
      case 'tell': case 'feint': this.cue(this.alert, hunt.tell); break;
      case 'charge': this.cue(this.alert, hunt.charge); break;
      case 'fall': this.cue(this.surroundings, hunt.fall); break;
      case 'scan': this.cue(this.feedback, hunt.scan); break;
      case 'decoy': if (event.on) this.cue(this.surroundings, hunt.decoy); break;
      case 'gadget': this.cue(this.feedback, event.state === 'thrown' ? hunt.toss : event.state === 'ready' ? hunt.armed : hunt.scan); break;
      case 'snared': this.cue(this.surroundings, hunt.jaws); break;
      case 'freed': this.cue(this.surroundings, hunt.loose); break;
      case 'sensed': if (event.hunter) this.cue(this.feedback, hunt.ping); break;
      case 'trophy': case 'core': this.cue(this.feedback, hunt.trophy); break;
      case 'healStart': this.cue(this.feedback, maskSound.on); break;
      case 'needle': this.cue(this.feedback, hunt.heal); break;
      case 'healed': this.cue(this.movement, roarSound); this.cue(this.feedback, handSound.draw); break;
      case 'defeat': this.cue(this.alert, hunt.defeat); break;
      case 'presence': this.cue(event.state === 'off' || event.state === 'on' ? this.feedback : this.movement, event.state === 'roar' ? roarSound : event.state === 'laugh' ? laughSound : event.state === 'blades' ? handSound.draw : event.state === 'short' ? shortSound : maskSound[event.state]); break;
      case 'cloak': this.cue(this.feedback, status(event.on)); break;
      case 'refused': if (event.reason !== 'busy') this.cue(this.feedback, hunt.refused); break;
    }
  }

  /** Each creature speaks from where it stands. A warning is never masked by a call. */
  creatures(sounds: readonly CreatureSound[]) {
    if (this.disposed || this.context?.state !== 'running' || !sounds.length) return;
    const by = [...sounds].sort((a, b) => b.gain - a.gain);
    for (const s of by.filter(v => v.role === 'step').slice(0, this.feet.length)) if (s.gain > .02) this.cue(this.feet[this.pace++ % this.feet.length], s.sound, s.pan, s.cutoff, s.gain);
    const warning = by.find(v => v.role === 'warning'); if (warning) this.cue(this.alert, warning.sound, warning.pan, warning.cutoff, Math.max(.5, warning.gain));
    for (const s of by.filter(v => v.role === 'voice').slice(0, this.mouths.length)) {
      const free = this.mouths.findIndex(m => !m.isPlaying()), i = free >= 0 ? free : this.loud[0] < this.loud[1] ? 0 : 1;
      if (s.gain < .02 || free < 0 && this.loud[i] > s.gain) continue;
      this.loud[i] = s.gain; this.cue(this.mouths[i], s.sound, s.pan, s.cutoff, s.gain);
    }
  }

  /** Legs that push, air that parts, and the weight that comes back. */
  leap(cues: readonly LeapCue[]) {
    if (this.disposed || this.context?.state !== 'running') return;
    for (const c of cues) {
      if (c.type === 'dive') { this.cue(this.movement, hunt.dive); continue; }
      if (c.type === 'limb') {
        // Claws on bark, a limb that gives, leaves that close behind.
        if (c.move === 'stand') this.cue(this.movement, { tones: [tone(148, 96, .09, .07)], noises: [noise(900, 240, .1, .13), noise(5200, 2600, .3, .05)] });
        else if (c.move === 'hop') this.cue(this.movement, { tones: [tone(112, 70, .1, .05)], noises: [noise(3800, 1500, .34, .08)] });
        else this.cue(this.movement, { tones: [], noises: [0, .22, .44].map(at => noise(1500, 420, .12, .12, at)) });
        continue;
      }
      const k = c.type === 'leap' ? c.charge : Math.min(1, c.speed / 16), v = .1 + .2 * k;
      if (c.type === 'leap') this.cue(this.movement, { tones: [tone(130 - 30 * k, 58, .14, v * .5)], noises: [noise(260, 1300 + 900 * k, .24 + .2 * k, v)] });
      else this.cue(this.movement, { tones: [tone(92 - 34 * k, 34, .16 + .2 * k, v)], noises: [noise(c.kind === 'ground' ? 700 : 1500, 160, .16 + .16 * k, v)] });
    }
  }
  release(cue:NonNullable<ReturnType<typeof fallCue>>){
    if (this.disposed || this.context?.state !== 'running') return;
    this.cue(cue==='release'||cue==='ready'?this.feedback:this.movement,releaseSounds[cue]);
  }
  /** Wind and grains of a distant world, muffled under a roof, and the calls of the mask about them. */
  gale(w: ExoWeather, cover: number, cues: readonly ClimateCue[], drop?:FallScene) {
    if (this.disposed || this.context?.state !== 'running') return;
    const open = .3 + .7 * cover, gust = clamp(w.gust / 26);
    const q=drop?.focus, gustAtHeight=q&&q.landed<0&&q.since>=0&&!drop?.rush ?
      !q.braking?'freefallWind':q.transport==='parachute'?'canopyWind':'brakingWind':undefined;
    if(gustAtHeight)this.layer(this.wind,gustAtHeight,releaseSounds[gustAtHeight],1+.5*gust,0,3200);
    else this.layer(this.wind, 'wind', air, (.05 + .62 * gust) * open, 0, 420 + 1900 * gust * open);
    this.layer(this.precipitation, 'grains', grains, (w.falling === 'snow' ? .16 : .5) * w.fall * open, 0,
      open * (w.falling === 'rain' ? 6200 : w.falling === 'snow' ? 1400 : 2300));
    for (const c of cues) this.cue(this.feedback, climateCalls[c]);
  }
  /** One footfall of a colossus: lower and longer than any beast. */
  tread() { if (!this.disposed && this.context?.state === 'running') this.cue(this.surroundings, hunt.tread); }

  render(s: SpeeState, moving: boolean, dt: number, ground?: TerrainModel): void {
    if (this.disposed || this.context?.state !== 'running' || !this.master) return;
    const site = siteFor(s);
    if (!site || !Number.isFinite(s.time) || !Number.isFinite(dt)) { this.mute(); return; }
    const last = this.previous;
    const reset = !last || last.site !== s.siteId || s.time < last.time;
    if (reset) {
      this.mute();
      this.master.gain.setTargetAtTime(.75, this.context.currentTime, .036);
      this.nextNature = s.time + 4;
      this.nextBeacon = s.time + .6;
      this.nextThunder = s.time;
    }
    const phase = s.phase, outside = isOutside(s), foot = phase === 'foot';
    const hangar = phase === 'hangar' || phase === 'docking';
    const id = bodyId(site);
    const altitude = outside ? s.player.y : s.ship.y;
    const density = hangar ? 1.225 : ['transfer', 'space', 'orbit', 'cockpit', 'launch'].includes(phase) ? 0
      : worldAir(id, altitude).density;
    const transmission = clamp(Math.sqrt(density / 1.225));
    const dx = s.ship.x - s.player.x, dz = s.ship.z - s.player.z;
    const distance = Math.hypot(dx, dz, s.ship.y - s.player.y);
    const pan = (dx * Math.cos(s.yaw) + dz * Math.sin(s.yaw)) / Math.max(1, distance);
    const speed = Math.hypot(s.vx, s.vz, s.vertical);
    const throttle = clamp(Math.abs(s.thrust) / 22 + speed / 130);
    const engine = hangar ? .27 : phase === 'transfer' ? .61 : .23 + throttle * .66;
    // In air a nearby engine reaches the observer by distance and bearing.
    // Inside a vehicle, vibration is conducted by the hull even in vacuum.
    const remote = outside || hangar;
    const carried = remote ? transmission / (1 + (distance / 12) ** 2) : 1;
    this.layer(this.engine, 'drive', drive, engine * carried, remote ? pan : 0,
      remote ? 1250 / (1 + distance / 16) : 190 + throttle * 690);
    const listener = outside ? s.player : s.ship;
    const height = altitude - (ground?.height(listener.x, listener.z) ?? 0);
    // Surface weather fades above the cloud base. Wind noise comes from
    // upwind, accounting for the pilot's horizontal motion through the air.
    const local = !hangar && transmission > 0 ? clamp(1 - Math.max(0, height - 800) / 3200) : 0;
    const w = local ? weather(site, missionJD(s)) : undefined;
    const wx = (w?.windX ?? 0)*local - (phase === 'flight' ? s.vx : 0);
    const wz = (w?.windZ ?? 0)*local - (phase === 'flight' ? s.vz : 0);
    const relative = Math.hypot(wx, wz);
    const bearing = -(wx*Math.cos(s.yaw) + wz*Math.sin(s.yaw)) / Math.max(1, relative);
    const gust = clamp((relative + (w?.gust ?? 0)*local*.32) / 18);
    // The local weather owns this voice on another planet. Switching it
    // to the space mix on every frame would restart the canopy noise.
    if(!s.space?.exo)this.layer(this.wind, 'wind', air, hangar ? .13 : transmission *
      ((outside ? .54 : .15) * (.09 + gust) + .82 * clamp(speed / 140)),
      .68 * bearing, hangar ? 600 : 640 + 1900 * gust + 1300 * clamp(speed / 120));
    const wet = w?.precipitation ?? 0, dust = w?.dust ?? 0;
    const grainsGain = (w?.kind === 'snow' ? .21 : .65) * wet + .52 * dust;
    this.layer(this.precipitation, 'grains', grains, grainsGain * transmission * local * (outside ? 1 : .53),
      .34 * bearing, (outside ? 1 : .43) * (dust > wet ? 2250 : w?.kind === 'snow' ? 1400 : 6600));
    const lightning = (w?.lightning ?? 0) * local;
    const inhale = .5 + .5 * Math.sin(s.time * 1.55);
    this.layer(this.helmet, 'breath', breath, outside && s.mask ? (.095 + .32 * inhale ** 2) * (moving ? 1.45 : 1) : 0,
      0, 520 + 620 * inhale);
    this.layer(this.equipment, 'field', field, foot ? (s.cloak ? .9 : s.thermal ? .4 : s.tracker ? .2 : 0) : 0, 0, 880);

    if (last && !reset) {
      if (phase !== last.phase) {
        const sample = phase === 'flight' && last.phase === 'landing' ? warning
          : cues[phase] ?? (last.phase === 'fall' || last.phase === 'docking' ? latch : undefined);
        if (sample) this.cue(this.feedback, sample);
        this.stride = 0;
      } else if (hangar && last.visited && !s.visited) {
        this.cue(this.feedback, { tones: [tone(290, 434, .19), tone(582, 582, .32, .04, .12)] });
      } else if (foot) {
        // Confirm a detected trace centrally. Never reveal an undiscovered
        // trace by its bearing, distance or a change in pitch before detection.
        if (s.traces > last.traces) this.cue(this.feedback, {
          tones: [tone(395, 485, .12), tone(485, 640 + 140*s.traces, .3, .04, .10)] });
        else if (s.mask !== last.mask) this.cue(this.feedback, {
          ...status(s.mask), noises: [noise(s.mask ? 2100 : 510, s.mask ? 450 : 2300, .31)] });
        else if (s.tracker !== last.tracker) this.cue(this.feedback, {
          tones: [s.tracker ? tone(185, 525, .3) : tone(525, 185, .3)], noises: [noise(800, 1700, .16, .07)] });
        else if (s.cloak !== last.cloak) this.cue(this.feedback, {
          tones: [s.cloak ? tone(90, 930, .56) : tone(840, 77, .46)], noises: [noise(2000, 180, .58)] });
        else if (s.thermal !== last.thermal) this.cue(this.feedback, status(s.thermal));
        else if (s.scan > last.scan || s.observed && !last.observed) this.cue(this.feedback, {
          tones: [tone(495, 660, .19), tone(660, s.observed ? 990 : 740, .35, .038, .13)] });
      }
      if (s.auto !== last.auto && phase === last.phase && (phase === 'flight' || foot)) {
        this.cue(this.beacon, status(s.auto));
        this.nextBeacon = s.time + .55;
      }
      if (s.time >= this.nextThunder && last.lightning < .12 && lightning >= .12) {
        // The visual strike is heard a little later. GameSceneAudio owns
        // delayed voices, so closing the atlas or muting cannot replay them.
        this.cue(this.surroundings, { noises: [
          { ...noise(235, 65, 1.7, .39), delay: .65 },
          { ...noise(145, 52, 2.6, .28), delay: 1.04 },
        ] }, .53 * bearing, outside ? 1450 : 620);
        this.nextThunder = s.time + 5;
        this.nextNature = s.time + 6;
      }
      if (s.charge <= 10 && last.charge > 10 || s.supply <= 60 && last.supply > 60 ||
          s.heat >= 80 && last.heat < 80 || s.abort && !last.abort) this.cue(this.alert, warning);
      if ((foot || phase === 'hangar') && phase === last.phase && !s.vertical) {
        // Use actual displacement. Walking against a wall or jumping never
        // advances the stride. In vacuum, contacts travel through the suit.
        const landed = last.vertical < 0;
        const advance = Math.hypot(s.player.x-last.x, s.player.z-last.z);
        if (moving && advance < 3) this.stride += advance;
        if (landed || this.stride >= 1.7) {
          this.stride = 0;
          this.foot *= -1;
          const grit = hangar ? 2400 : site.biome === 'ice' ? 3500 : site.biome === 'desert' ? 1300 : 850;
          this.cue(this.movement, { tones: [tone(landed ? 152 : 105, 45, .16, landed ? .105 : .064)],
            noises: [noise(grit, 340, .21, .085 + .07 * transmission)] }, this.foot * .16, 510 + 4300 * transmission);
        }
      }
    }
    if (ground && !s.tracker && s.time >= this.nextBeacon) {
      const goal = phase === 'flight' && s.auto ? target(s, ground)
        : foot && s.auto && (s.observed || !s.supply || s.walkFrom>=0) ? target(s, ground) : undefined;
      if (goal) {
        const x = goal.x - listener.x, z = goal.z - listener.z;
        const r = Math.hypot(x, z), approach = 1 / (1 + r / 30);
        const side = (x*Math.cos(s.yaw) + z*Math.sin(s.yaw)) / Math.max(1, r);
        this.cue(this.beacon, { tones: [tone(360 + 260*approach, 480 + 260*approach, .14, .027)] }, .72 * side);
        this.nextBeacon = s.time + 1.55 - 1.1 * approach;
      } else if (phase === 'landing' && height < 16) {
        this.cue(this.beacon, { tones: [tone(362, 362, .1, .023)] });
        this.nextBeacon = s.time + .24 + .7 * clamp(height / 16);
      }
    }
    if (foot && id === 'earth' && s.time >= this.nextNature && wet < .2 && dust < .2 &&
        ['forest', 'wetland', 'grass'].includes(site.biome)) {
      const day = surfaceSun(site, missionJD(s)).y > 0;
      const bearing = 1.7 * Math.floor(s.time);
      const f = day ? 1600 + 300 * Math.sin(bearing) : 540;
      this.cue(this.surroundings, { tones: [tone(f, f*1.35, .21, .015), tone(f*1.2, f*.86, .32, .012, .19)] },
        Math.sin(bearing - s.yaw), s.mask ? 2200 : 4400);
      this.nextNature = s.time + 8 + 4 * Math.sin(bearing);
    }
    this.previous = snapshot(s, lightning);
  }

  mute(): void {
    if (this.master && this.context) {
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.value = 0;
    }
    for (const voice of this.voices) voice.stop();
    this.globalLast=undefined;
    this.previous = undefined;
    this.stride = 0;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.mute();
    for (const voice of this.voices) voice.dispose();
    this.master?.disconnect();
    this.limiter?.disconnect();
    if (this.context) {
      this.context.onstatechange = null;
      void this.context.close().catch(() => {});
    }
    this.context = this.master = this.limiter = undefined;
  }
}
