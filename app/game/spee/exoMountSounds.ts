import type {SceneAudioSound} from '../systems/sceneAudio';
import {heard, monsterVoice, monsterTuning} from './exoMonsters';
import type {MountCue} from './exoMountSession';
import {rangeTo, type ExoPoint} from './exoTerrain';

const tone = (from: number, to: number, duration: number, gain: number, delay = 0, type: OscillatorType = 'sawtooth') => ({type, frequency: from, endFrequency: to, duration, gain, delay});
const noise = (from: number, to: number, duration: number, gain: number, delay = 0) => ({filterFrequency: from, endFilterFrequency: to, duration, gain, delay});
/** A long throat without lips: the call breaks downwards, then the breath rasps between the teeth. */
const neigh: SceneAudioSound = {
  tones: [tone(620, 910, .13, .035), tone(900, 520, .34, .045, .12), tone(455, 262, .36, .035, .14, 'triangle'), tone(540, 330, .26, .028, .42), tone(330, 190, .3, .02, .6, 'triangle')],
  noises: [noise(2600, 1500, .42, .05, .08), noise(1500, 500, .4, .06, .46)],
};
const snort: SceneAudioSound = {tones: [tone(118, 74, .22, .03, 0, 'triangle')], noises: [noise(900, 260, .2, .12), noise(700, 220, .16, .07, .17)]};
const whistle: SceneAudioSound = {tones: [tone(1320, 2360, .16, .05, 0, 'sine'), tone(2360, 1760, .2, .05, .18, 'sine'), tone(1760, 2620, .22, .045, .4, 'sine')], noises: [noise(5200, 3800, .5, .012)]};
const strap: SceneAudioSound = {tones: [tone(150, 90, .12, .04, 0, 'triangle')], noises: [noise(1900, 500, .16, .08), noise(3600, 2400, .05, .05, .1)]};
const fall: SceneAudioSound = {tones: [tone(84, 34, .34, .12, 0, 'sine')], noises: [noise(700, 140, .36, .16)]};
/** Horn on the ground, then the weight behind it. */
const hoof = (size: number): SceneAudioSound => { const s = monsterVoice('grunt', 1 + size, 'step'); return {tones: [...s.tones ?? [], tone(410, 210, .035, .04 * size, 0, 'triangle')], noises: s.noises}; };

/** Mounts of this frame, as the hunter hears them. */
export function mountSounds(cues: readonly MountCue[], e: ExoPoint & {heading: number}, radius: number) {
  const {stepM, voiceM} = monsterTuning.sound;
  return cues.map(c => {
    const step = c.type === 'hoof', sound = step ? hoof(c.size) : c.type === 'neigh' || c.type === 'tamed' ? neigh : c.type === 'snort' ? snort : c.type === 'whistle' ? whistle : c.type === 'up' || c.type === 'off' ? strap : fall;
    return {sound, role: step ? 'step' as const : 'voice' as const, ...heard(rangeTo(e, c.at, radius), e.heading, (step ? stepM : voiceM) * 1.4)};
  });
}
