import type {SceneAudioSound} from '../systems/sceneAudio';
import {heard, monsterTuning} from './exoMonsters';
import {countryOf} from './exoReserve';
import {rangeTo, type ExoPoint} from './exoTerrain';
import type {PreyCue} from './reservePrey';

const tone = (from: number, to: number, duration: number, gain: number, delay = 0, type: OscillatorType = 'triangle') => ({type, frequency: from, endFrequency: to, duration, gain, delay});
const noise = (from: number, to: number, duration: number, gain: number, delay = 0) => ({filterFrequency: from, endFilterFrequency: to, duration, gain, delay});
const reach: Partial<Record<PreyCue['type'], number>> = {shot: 320, window: 700, boarding: 300, gone: 400, splash: 34, aim: 26, hurt: 60, stunned: 50, risen: 30, reached: 20, spotted: 40, taken: 30};
/** Powder, water and metal. A rifle cracks, a drum gun thumps; no voice is imitated. */
function make(c: PreyCue): SceneAudioSound | null {
  switch (c.type) {
    case 'shot': return c.id === 'ilya-rhen' ? {tones: [tone(150, 38, .16, .24)], noises: [noise(6800, 900, .07, .5), noise(2100, 160, .9, .2, .03)]} : c.id === 'marek-toll' ? {tones: [tone(210, 70, .07, .2)], noises: [noise(5200, 1300, .05, .42), noise(1500, 220, .35, .14, .02)]} : {tones: [tone(120, 40, .13, .26)], noises: [noise(3600, 420, .1, .46), noise(900, 120, .6, .2, .03)]};
    case 'aim': return {tones: [tone(1850, 1500, .03, .05, 0, 'square'), tone(1200, 980, .03, .05, .09, 'square')], noises: [noise(4200, 2600, .04, .1)]};
    case 'splash': return {tones: [], noises: [noise(1600, 700, .16, .07), noise(3600, 1700, .1, .03, .05)]};
    case 'hurt': return {tones: [tone(190, 90, .1, .1)], noises: [noise(900, 260, .12, .16)]};
    case 'stunned': return {tones: [tone(90, 40, .22, .16)], noises: [noise(600, 120, .3, .2)]};
    case 'reached': return {tones: [tone(320, 80, .08, .14)], noises: [noise(2400, 500, .09, .26)]};
    case 'taken': return {tones: [tone(420, 210, .12, .08, 0, 'square'), tone(630, 315, .12, .07, .14, 'square')], noises: [noise(3000, 900, .1, .12)]};
    case 'window': return {tones: [tone(300, 520, 1.1, .1, 0, 'sine'), tone(520, 300, 1.1, .1, 1.1, 'sine')], noises: []};
    case 'boarding': return {tones: [tone(520, 780, .5, .08, 0, 'sine'), tone(520, 780, .5, .08, .7, 'sine')], noises: [noise(500, 1400, 1.4, .06)]};
    case 'gone': return {tones: [tone(70, 180, 1.6, .16, 0, 'sawtooth')], noises: [noise(400, 3400, 1.8, .22)]};
    default: return null;
  }
}
export function preySounds(cues: readonly PreyCue[], e: ExoPoint & {heading: number; body: string}) {
  const k = countryOf(e.body); if (!k) return [];
  return cues.flatMap(c => { const sound = make(c); return sound ? [{sound, role: 'voice' as const, ...heard(rangeTo(e, k.point(c.at.x, c.at.z), k.radius), e.heading, Math.max(monsterTuning.sound.voiceM, reach[c.type] ?? 0))}] : []; });
}
