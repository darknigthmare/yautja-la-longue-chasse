import tuning from './data/exoHuntTuning.json';
import {MATURITY, type Resident} from './biosphere';
import {beastMetres} from './beastMetres';
import {ecologyOf} from './exoLineages';
import {campaignCard} from './exoGifts';
import {spatialHash} from './exoTerrain';
import {seedOf, starSystem} from './starCatalog';

const data = tuning.bestiary;

/** The two catalogue identifiers, never the translated name or the landing site. */
export type ExoWorld = {system: string; body: string};
/** A niche is local to a world. The pair (world, niche) identifies a species. */
export type Niche = keyof typeof data.species;
export type WeakSide = keyof typeof data.weakSpots;
export type ExoProtection = 'young' | 'pregnant' | 'nursing' | 'helpless' | 'worthy';
export type ExoSpecies = ExoWorld & {
  niche: Niche; name: string; biome: string; diet: string; lengthCm: number;
  temperament: string; attack: string; weakSide: WeakSide; weakSpot: string;
  thermalDeltaK: number; huntValue: number; hp: number;
};
/** Only the first observation is filed; the deterministic card is reconstructed on demand. */
export type ExoSurvey = ExoWorld & {sightings: {niche: Niche; jd: number}[]; core: boolean};

const niches = Object.keys(data.species) as Niche[];
const sides = Object.keys(data.weakSpots) as WeakSide[];

/** Positive allow-list: only real interstellar planets and moons. Never Sol or the Earth scene. */
export function exoHuntBody(world: ExoWorld) {
  if (typeof world?.system !== 'string' || typeof world.body !== 'string' || world.body === 'earth') return;
  const b = starSystem(world.system)?.bodies.find(node => node.id === world.body);
  if (b?.kind === 'planet' || b?.kind === 'moon') return b;
}

/** Kelvins between the soil of a biome and an ordinary coat. Negative: the soil is hotter. */
export function groundContrast(biome: string) {
  return (Object.hasOwn(data.biomes, biome) ? data.biomes[biome as keyof typeof data.biomes] : data.biomes.other).contrastK;
}

/** Keys shared by residents, surveys and evidence, also for authored worlds. */
export function sameExoWorld(a: ExoWorld, b: ExoWorld) {
  return a.system === b.system && a.body === b.body;
}

/** Simulated Julian dates, not system or browser time. */
export function validHuntDate(jd: number) {
  return Number.isFinite(jd) && jd >= tuning.limits.minJd && jd <= tuning.limits.maxJd;
}

// Independent named samples: adding a descriptor cannot reshuffle existing species.
function sample(w: ExoWorld, key: string) {
  return spatialHash(seedOf(w.system), seedOf(w.body), seedOf(key), seedOf('spee-fauna-v1'));
}
function pick<T>(items: readonly T[], roll: number) {
  return items[Math.floor(roll * items.length)];
}

/** The original residents have very small seeds; offspring use the whole interval.
 * Hash the complete seed instead of thresholding it a second time. */
export function exoNiche(w: ExoWorld, a: Pick<Resident, 'hunter' | 'seed'>): Niche {
  const roll = sample(w, 'niche/' + a.seed);
  if (a.hunter) return roll < data.alphaShare ? 'alpha' : 'stalker';
  return roll < data.runnerShare ? 'runner' : 'grazer';
}

/** A precautionary mask reading, NOT new reproductive fields in the biosphere save.
 * A long parental rest is evidence of a recent birth. Age always has priority. */
export function exoProtection(w: ExoWorld, a: Pick<Resident, 'seed' | 'age' | 'energy' | 'rest' | 'hunter'>): ExoProtection {
  if (!(a.age >= MATURITY)) return 'young';
  if (sample(w, 'female/' + a.seed) < data.femaleShare) {
    if (a.rest >= data.nursingRest) return 'nursing';
    if (sample(w, 'brood/' + a.seed) < data.gestationShare) return 'pregnant';
  }
  return !a.hunter || !(a.energy > data.exhausted) ? 'helpless' : 'worthy';
}

/** A beast of the campaign keeps the name the hunter already knows; the others are named by their world. */
function speciesName(w: ExoWorld, niche: Niche, biome: string) {
  const known = ecologyOf(w, biome).beasts[niche];
  if (known.kin) return known.name;
  return pick(data.starts, sample(w, niche + '/start')) + pick(data.links, sample(w, niche + '/link'))
    + pick(data.species[niche].ends, sample(w, niche + '/end'));
}

/** Rebuild a V1 card from stable provenance. Returns undefined for an inaccessible world. */
export function exoSpecies(w: ExoWorld, niche: Niche): ExoSpecies | undefined {
  const body = exoHuntBody(w);
  if (!body || !niches.includes(niche)) return;
  const biome = Object.hasOwn(data.biomes, body.biome) ? data.biomes[body.biome as keyof typeof data.biomes] : data.biomes.other;
  const profile = data.species[niche];
  const roll = (tag: string) => sample(w, niche + '/' + tag);
  const vary = (base: number, spread: number, key: string) => Math.round(base * (1 + (2 * roll(key) - 1) * spread));
  const adult=beastMetres(ecologyOf(w,body.biome).beasts[niche],niche);
  const weakSide = pick(sides, roll('weak')), own = campaignCard(w, body.biome, niche), vigor = own.vigor ?? 1;
  const food = niche === 'alpha' ? 'stalker' : 'grazer';
  return {
    system: w.system, body: w.body, niche, biome: body.biome, name: speciesName(w, niche, body.biome),
    diet: 'flightMps' in profile ? 'Herbivore · ' + biome.food : 'Carnivore · ' + speciesName(w, food, body.biome),
    lengthCm: Math.round(adult.length*100),
    temperament: own.temper ?? profile.temper, attack: own.says ?? profile.attack, weakSide, weakSpot: data.weakSpots[weakSide],
    thermalDeltaK: biome.contrastK + profile.heatK + Math.round((2 * roll('heat') - 1) * data.thermalSpreadK),
    huntValue: vary(profile.value * vigor, data.valueSpread, 'value'), hp: vary(profile.hp * vigor, data.healthSpread, 'hp'),
  };
}

/** Analyse a living resident. The individual protection is deliberately not part of the species. */
export function analyseExoAnimal(w: ExoWorld, a: Resident) {
  if (!(a.energy > 0 && a.seed >= 0 && a.seed < 1) || typeof a.hunter !== 'boolean') return;
  const card = exoSpecies(w, exoNiche(w, a));
  if (card) return {card, protection: exoProtection(w, a)};
}

/** Discovered cards only. The denominator is independent of the loaded region window. */
export function exoSurveyProgress(catalogue: readonly ExoSurvey[], w: ExoWorld) {
  const survey = catalogue.find(entry => sameExoWorld(entry, w));
  const total = exoHuntBody(w) ? niches.length : 0;
  const cards = (survey?.sightings ?? []).map(({niche, jd}) => ({...exoSpecies(w, niche)!, jd}));
  const complete = total > 0 && cards.length === total;
  const points = cards.length * tuning.survey.first + (complete ? tuning.survey.complete : 0);
  return {cards, total, complete, points, core: survey?.core ?? false};
}

/** Record one verified analysis or a deep core. No eviction: a full book cannot
 * accidentally mint a new first-discovery reward by forgetting an old world. */
export function fileExoSurvey(catalogue: ExoSurvey[], w: ExoWorld, item: Niche | 'core', jd: number) {
  const index = catalogue.findIndex(entry => sameExoWorld(entry, w));
  const previous: ExoSurvey = catalogue[index] ?? {system: w.system, body: w.body, sightings: [], core: false};
  const unchanged = (status: 'invalid' | 'known' | 'full') => ({catalogue, status, bonus: 0, completed: false});
  if (!exoHuntBody(w) || !validHuntDate(jd) || (item !== 'core' && !niches.includes(item))) return unchanged('invalid');
  if (index < 0 && catalogue.length >= tuning.limits.worlds) return unchanged('full');
  if (item === 'core' ? previous.core : previous.sightings.some(s => s.niche === item)) return unchanged('known');
  const next = catalogue.slice();
  const entry = {...previous};
  if (item === 'core') entry.core = true;
  else entry.sightings = [...previous.sightings, {niche: item, jd}];
  next[index < 0 ? next.length : index] = entry;
  const completed = item !== 'core' && entry.sightings.length === niches.length;
  const bonus = item === 'core' ? 0 : tuning.survey.first + (completed ? tuning.survey.complete : 0);
  return {catalogue: next, status: 'new' as const, bonus, completed};
}
