import tuning from './data/exoSenses.json';
import type {ExoWeather} from './exoWeather';

/** Share of a sense that the air lets through, 1 in calm dry weather. The same air
 * serves both sides: what hides the hunter also hides the animals from the mask. */
export type SenseAir = {sight: number; sound: number; scent: number;
  /** Life of a blood mark on this ground. */
  marks: number};
export const clearAir: Readonly<SenseAir> = {sight: 1, sound: 1, scent: 1, marks: 1};
export const decoyTuning = tuning.decoy;

const share = (n: number, least: number) => Math.min(1, Math.max(least, n));

export function senseAir(w: Pick<ExoWeather, 'fog' | 'grit' | 'fall' | 'falling' | 'wind'>): SenseAir {
  const {sight, sound, scent, marks} = tuning;
  const by = (p: {rain: number; snow?: number; other: number}) =>
    w.falling === 'rain' ? p.rain : w.falling === 'snow' ? p.snow ?? p.other : p.other;
  return {
    sight: share(1 - sight.fog * Math.max(0, w.fog - sight.fogFrom) - sight.grit * w.grit - sight.fall * w.fall, sight.least),
    sound: share(1 - by(sound) * w.fall - sound.wind * Math.max(0, w.wind - sound.windFrom), sound.least),
    scent: share(1 - by(scent) * w.fall, scent.least),
    marks: share(1 - by(marks) * w.fall, marks.least),
  };
}

/** What the weather changes for an approach, in the fewest words. Empty when it changes nothing. */
export function airNote(air: SenseAir) {
  const below = (n: number) => n < tuning.noteBelow, covered = [below(air.sound) && 'pas', below(air.scent) && 'odeur'].filter(Boolean);
  const cover = covered.length ? covered.join(' et ') + (covered[0] === 'odeur' ? ' couverte' : ' couverts') : '';
  const text = [below(air.sight) && 'vue courte', cover].filter(Boolean).join(' · ');
  return text && text[0].toUpperCase() + text.slice(1);
}
