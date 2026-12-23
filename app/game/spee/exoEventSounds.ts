import type {SceneAudioSound} from '../systems/sceneAudio';
import type {EventCue} from './exoEventSession';
import {heard, monsterTuning, monsterVoice, planOf} from './exoMonsters';
import {lineage, type Beast} from './exoLineages';
import {rangeTo, type ExoPoint} from './exoTerrain';

const tone = (from: number, to: number, duration: number, gain: number, delay = 0, type: OscillatorType = 'triangle') => ({type, frequency: from, endFrequency: to, duration, gain, delay});
const noise = (from: number, to: number, duration: number, gain: number, delay = 0) => ({filterFrequency: from, endFilterFrequency: to, duration, gain, delay});
function make(c: EventCue): SceneAudioSound {
  const k = Math.min(1.7, c.size);
  switch (c.type) {
    // It tears the air, lower as it comes.
    case 'whistle': return {tones: [tone(1500, 340, 2, .03, 0, 'sine')], noises: [noise(5200, 900, 2.05, .09 * k)]};
    case 'boom': return {tones: [tone(74, 24, 1.1, .3 * k), tone(118, 38, .5, .16 * k, .02, 'sine')], noises: [noise(3600, 240, .34, .3), noise(700, 70, 1.7, .26 * k, .05), noise(2400, 1500, .8, .05, .5)]};
    case 'hoof': return {tones: [tone(96, 44, .09, .07 * k)], noises: [noise(520, 170, .1, .09 * k)]};
    case 'rush': return {tones: [tone(52, 38, 1.8, .13)], noises: [noise(420, 160, 1.9, .2), noise(900, 300, 1.2, .08, .15)]};
    case 'low': { const l = lineage(c.lineage ?? '') as Beast | undefined; return l ? monsterVoice(planOf(l).timbre, c.size ** 3, 'call', .3) : {tones: [tone(120, 80, 1, .06)], noises: []}; }
  }
}
/** The sky and the column, as the hunter hears them. A blast carries far, a footfall does not. */
export function eventSounds(cues: readonly EventCue[], e: ExoPoint & {heading: number}, radius: number) {
  const {stepM, voiceM} = monsterTuning.sound;
  return cues.map(c => ({sound: make(c), role: c.type === 'hoof' ? 'step' as const : c.type === 'whistle' ? 'warning' as const : 'voice' as const,
    ...heard(rangeTo(e, c.at, radius), e.heading, c.type === 'hoof' ? stepM * 1.3 : c.type === 'boom' ? 170 : voiceM * 1.6)}));
}
