import type {SceneAudioSound} from '../systems/sceneAudio';
import type {ArenaCue} from './exoArena';
import {heard} from './exoMonsters';
import {rangeTo, type ExoPoint} from './exoTerrain';

const tone = (from: number, to: number, duration: number, gain: number, delay = 0, type: OscillatorType = 'triangle') => ({type, frequency: from, endFrequency: to, duration, gain, delay});
const noise = (from: number, to: number, duration: number, gain: number, delay = 0) => ({filterFrequency: from, endFilterFrequency: to, duration, gain, delay});
/** Bronze, fire, and a thousand throats that no single voice stands out of. */
function make(type: ArenaCue['type']): SceneAudioSound | null {
  switch (type) {
    case 'gong': return {tones: [tone(98, 94, 3.6, .22, 0, 'sine'), tone(163, 158, 2.4, .1, .01, 'sine'), tone(271, 262, 1.4, .05, .02, 'sine')], noises: [noise(2200, 300, .3, .16)]};
    case 'enter': return {tones: [0, .5, 1, 1.25].map(at => tone(82, 44, .3, .22, at, 'sine')), noises: [0, .5, 1, 1.25].map(at => noise(420, 90, .16, .16, at))};
    case 'cheer': case 'beaten': return {tones: [tone(92, 118, 1.5, .05, 0, 'sawtooth'), tone(139, 121, 1.8, .035, .12, 'sawtooth')], noises: [noise(520, 980, 1.5, .24), noise(1700, 1100, 1.9, .08, .15)]};
    case 'fault': return {tones: [tone(140, 84, .9, .14, 0, 'sawtooth'), tone(104, 62, 1.2, .1, .1, 'sawtooth')], noises: [noise(380, 220, 1.3, .2)]};
    case 'warn': return {tones: [tone(210, 260, .5, .05, 0, 'square')], noises: [noise(900, 2600, 1.1, .11), noise(4200, 5200, .8, .04, .2)]};
    case 'flame': return {tones: [tone(58, 40, .8, .14, 0, 'sine')], noises: [noise(420, 2100, .35, .3), noise(1500, 700, .9, .2, .12)]};
    case 'target': return {tones: [tone(180, 60, .12, .16)], noises: [noise(3600, 500, .2, .28), noise(900, 180, .6, .14, .06)]};
    // Blocks as heavy as houses, that slide and then sit down.
    case 'stone': return {tones: [tone(38, 31, 3.1, .2, 0, 'sawtooth'), tone(54, 26, .7, .26, 3, 'sine')], noises: [noise(240, 150, 3.1, .3), noise(900, 500, 2.8, .07, .1), noise(1500, 90, .5, .3, 3)]};
    default: return null;
  }
}
export const arenaSounds = (cues: readonly ArenaCue[], e: ExoPoint & {heading: number}, radius: number) =>
  cues.flatMap(c => { const sound = make(c.type); return sound ? [{sound, role: 'voice' as const, ...heard(rangeTo(e, c.at, radius), e.heading, 120)}] : []; });
