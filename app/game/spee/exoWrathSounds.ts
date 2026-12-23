import type {SceneAudioSound} from '../systems/sceneAudio';
import {heard, monsterTuning} from './exoMonsters';
import {rangeTo, type ExoPoint} from './exoTerrain';
import type {WrathCue} from './exoWrathSession';

const tone = (from: number, to: number, duration: number, gain: number, delay = 0, type: OscillatorType = 'triangle') => ({type, frequency: from, endFrequency: to, duration, gain, delay});
const noise = (from: number, to: number, duration: number, gain: number, delay = 0) => ({filterFrequency: from, endFilterFrequency: to, duration, gain, delay});
const reach: Record<WrathCue['type'], number> = {rumble: 420, roar: 190, wave: 170, crack: 90, bomb: 160, bolt: 400, jet: 80, chime: 60, pulse: 500, erupt: 600, fizz: 110};
function make({type, size}: WrathCue): SceneAudioSound {
  const k = Math.min(1.7, size);
  switch (type) {
    case 'rumble': return {tones: [tone(38, 24, 4.2, .2 * k, 0, 'sine'), tone(57, 31, 3.4, .1 * k, .3)], noises: [noise(150, 60, 4.4, .26 * k), noise(480, 160, 2.6, .07 * k, .5)]};
    // Long and overlapping: one gust follows the other without a hole.
    case 'roar': return {tones: [tone(62, 48, 1.7, .08 * k, 0, 'sawtooth')], noises: [noise(520, 760, 1.8, .2 * k), noise(1900, 1300, 1.6, .07 * k, .1)]};
    case 'wave': return {tones: [tone(44, 36, 1.9, .1 * k, 0, 'sine')], noises: [noise(900, 420, 2, .22 * k), noise(3200, 1800, 1.5, .06 * k, .2)]};
    case 'crack': return {tones: [tone(90, 28, .5, .22)], noises: [noise(2600, 300, .22, .3), noise(700, 120, 1.1, .2, .06)]};
    case 'bomb': return {tones: [tone(70, 26, .9, .26 * k)], noises: [noise(2900, 260, .3, .26), noise(620, 80, 1.4, .22 * k, .05)]};
    case 'bolt': return {tones: [tone(60, 26, 1.8, .2 * k, .05)], noises: [noise(7000, 1500, .1, .4), noise(3400, 200, .7, .3, .04), noise(420, 70, 3, .22 * k, .2)]};
    case 'jet': return {tones: [tone(120, 70, .8, .05)], noises: [noise(600, 3600, .5, .16), noise(3800, 1500, 2.8, .13 * k, .35)]};
    case 'chime': return {tones: [tone(620 / k, 610 / k, 1.8, .06, 0, 'sine'), tone(1530 / k, 1500 / k, 1.2, .035, .03, 'sine'), tone(2710 / k, 2690 / k, .7, .02, .05, 'sine')], noises: [noise(5200, 1700, .16, .1)]};
    case 'pulse': return {tones: [tone(33, 90, 1.6, .2, 0, 'sine'), tone(1900, 90, 1.9, .05, .1, 'sawtooth')], noises: [noise(5200, 300, 1.4, .1, .1)]};
    case 'erupt': return {tones: [tone(48, 20, 3.6, .32), tone(80, 28, 1.8, .2, .1)], noises: [noise(3000, 160, .8, .34), noise(420, 60, 4.5, .3, .1)]};
    case 'fizz': return {tones: [], noises: [noise(2600, 3800, 1.9, .09 * k), noise(900, 700, 1.6, .06 * k)]};
  }
}
/** The world itself, as the hunter hears it: what stands far away still carries. */
export function wrathSounds(cues: readonly WrathCue[], e: ExoPoint & {heading: number}, radius: number) {
  const {voiceM} = monsterTuning.sound;
  return cues.map(c => ({sound: make(c), role: 'voice' as const, ...heard(rangeTo(e, c.at, radius), e.heading, Math.max(voiceM, reach[c.type]))}));
}
