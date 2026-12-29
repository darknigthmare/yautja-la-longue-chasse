import type {EarthSpecies} from './planetEcology.ts';

/** Shared by the renderer and the offline packer. Paths are also the media keys. */
const files: Record<EarthSpecies, [adult: string, young: string]> = {
  deer: ['cerf-de-virginie', 'cerf-jeune'], reindeer: ['renne', 'renne-jeune'], gazelle: ['gazelle', 'gazelle-jeune'],
  boar: ['sanglier', 'sanglier-jeune'], ibex: ['bouquetin', 'bouquetin-jeune'], wolf: ['loup', 'loup'],
};
export const herdFile = (species: EarthSpecies, young: boolean) => files[species][Number(young)];
export const herdFiles = [...new Set(Object.values(files).flat())];
export const herdUrl = (name: string) => '/game/models/faune/' + name + '.glb';
export const trafficSheets = {cars: 'vehicules', trains: 'rails', tram: 'tram'} as const;
