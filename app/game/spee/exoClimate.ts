import data from './data/exoClimate.json';

/** What the air of a world does to a hunter. The danger is the one that the catalogue names;
 * the wire mesh keeps the body warm and the mask filters the air, as in the films. */
export const climateTuning = data;
export type ClimateKind = keyof typeof data.kinds;
export type Climate = Omit<(typeof data.kinds)[ClimateKind], 'grain' | 'flash'> & {kind: ClimateKind; stormName: string; flash?: boolean; grain?: string | null};
type World = {id: string; biome: string};
const worlds = data.worlds as Record<string, {kind: ClimateKind; storm: string; grain?: string}>;
export const climateOf = (w: World): Climate => {
  const own = worlds[w.id];
  return {...data.kinds[own?.kind ?? 'none'], kind: own?.kind ?? 'none', stormName: own?.storm ?? 'Orage', grain: own?.grain ?? data.kinds[own?.kind ?? 'none'].grain};
};
/** 0 in fair weather, 1 in the heart of a storm, from the front that crosses the place. */
export const furyOf = (front: number) => {
  const t = Math.min(1, Math.max(0, (front - data.storm.from) / (data.storm.full - data.storm.from)));
  return t * t * (3 - 2 * t);
};

export type ShelterKind = 'ship' | 'camp' | 'cave' | 'street' | 'roof' | 'lee';
/** `share` is what still reaches the hunter: 0 under a roof, 1 in the open. */
export type Shelter = {kind: ShelterKind; share: number} | null;
export const shelterName: Record<ShelterKind, string> = {ship: 'Sous la navette', camp: 'Près du feu', cave: 'Sous terre', street: 'Entre les murs', roof: 'Sous un toit', lee: 'Sous le vent'};
/** Rock cuts the wind, never a gas or a ray. */
export const behindRock = (c: Climate): Shelter => c.wind ? {kind: 'lee', share: data.shelter.lee} : null;

/** What reaches the body here and now, 0 to 1. */
export const strain = (c: Climate, fury: number, shelter: Shelter) => (c.calm + (c.storm - c.calm) * fury) * (shelter?.share ?? 1);
/** Protection after `dt` seconds, and the harm once it is gone. Protection runs from 0 to 100. */
export function wearGuard(guard: number, load: number, dt: number, roofed: boolean) {
  const {lastS, backS, idleS, harmPerSecond} = data.guard;
  if (load <= .01) return {guard: Math.min(100, guard + 100 * dt / (roofed ? backS : idleS)), harm: 0};
  const left = guard - 100 * load * dt / lastS;
  return left > 0 ? {guard: left, harm: 0} : {guard: 0, harm: harmPerSecond * load * dt * (guard > 0 ? .5 : 1)};
}
/** Heat and damp give breath; a cold body without its mesh loses some. */
export const breathIn = (w: World, c: Climate, guard: number, fury: number) =>
  c.kind === 'cold' && guard <= 0 ? data.warmth.chilled : fury < .3 && data.warmth.biomes.includes(w.biome) ? data.warmth.breath : 1;

export const CLIMATE_KEY = 'spee.exo.exposure';
/** Strict: anything else is kept as it is and never replaced. */
export function readGuard(raw: string | null): number | null {
  if (raw === null) return 100;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && Object.keys(v).length === 2 && v.version === 1 && Number.isFinite(v.guard) && v.guard >= 0 && v.guard <= 100 ? v.guard : null;
  } catch { return null; }
}
