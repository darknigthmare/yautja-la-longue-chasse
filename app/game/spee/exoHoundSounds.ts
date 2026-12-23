import type {SceneAudioSound} from '../systems/sceneAudio';
import {heard, monsterTuning} from './exoMonsters';
import type {HoundCue} from './exoHoundSession';
import {rangeTo, type ExoPoint} from './exoTerrain';

const tone = (from: number, to: number, duration: number, gain: number, delay = 0, type: OscillatorType = 'sawtooth') => ({type, frequency: from, endFrequency: to, duration, gain, delay});
const noise = (from: number, to: number, duration: number, gain: number, delay = 0) => ({filterFrequency: from, endFilterFrequency: to, duration, gain, delay});
/** The horned one clicks low like a great reptile; the other coughs higher. */
const voices = {cornu: 1, tresse: 1.42};
const make = (type: HoundCue['type'], k: number): SceneAudioSound => {
  switch (type) {
    case 'bark': return {tones: [tone(210 * k, 92 * k, .16, .06), tone(330 * k, 120 * k, .12, .035, .01, 'square'), tone(120 * k, 60 * k, .2, .05, .02, 'triangle')], noises: [noise(1700 * k, 420, .15, .13), noise(2600, 900, .05, .06)]};
    case 'growl': return {tones: Array.from({length: 7}, (_, i) => tone((74 + 9 * (i % 3)) * k, 58 * k, .09, .035, i * .075)), noises: [noise(620 * k, 240, .55, .07)]};
    case 'whine': return {tones: [tone(760 * k, 420 * k, .42, .035, 0, 'triangle'), tone(690 * k, 330 * k, .5, .03, .5, 'triangle')], noises: [noise(1800, 900, .5, .02)]};
    case 'pant': return {tones: [], noises: [0, 1, 2, 3].map(i => noise(i % 2 ? 1500 : 900, i % 2 ? 900 : 1500, .13, .045, i * .17))};
    // Pitched where only hounds and their hunters listen.
    case 'whistle': return {tones: [tone(2850, 3150, .12, .035, 0, 'sine'), tone(3150, 2350, .3, .04, .13, 'sine')], noises: [noise(6200, 5200, .4, .01)]};
    case 'bite': return {tones: [tone(160 * k, 70 * k, .12, .06)], noises: [noise(3400, 700, .07, .16), noise(900, 300, .16, .1, .05)]};
    case 'step': return {tones: [], noises: [noise(520, 180, .05, .05), noise(2600, 1600, .02, .018)]};
  }
};
/** The hound of this frame, as the hunter hears it. */
export function houndSounds(cues: readonly HoundCue[], e: ExoPoint & {heading: number}, radius: number) {
  const {stepM, voiceM} = monsterTuning.sound;
  return cues.map(c => ({sound: make(c.type, voices[c.breed]), role: c.type === 'step' ? 'step' as const : 'voice' as const, ...heard(rangeTo(e, c.at, radius), e.heading, c.type === 'step' ? stepM * .8 : voiceM * 1.5)}));
}
