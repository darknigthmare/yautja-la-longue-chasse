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

/** Metric animal skins. The sculpted series and the older wildlife catalogue
 * have independent public paths, also used as offline chunk keys. */
export const quarryFiles=['tigresse-du-delta','ombre-du-salar','nebulosa','nuit-ronde','criniere-noire',
  'solitaire-des-dunes','lionne','grand-dos','vieux-fitzroy','caiman','alligator','buffle'] as const;
const fieldFiles=['anaconda','elephant','glouton','hippopotame','leopard','loup','python'] as const;
export type PreyFile=typeof quarryFiles[number]|typeof fieldFiles[number];
const sculpted=new Set<string>(quarryFiles);
export const skinUrl=(name:string)=>sculpted.has(name)?'/game/spee/terre/'+name+'.glb':herdUrl(name);
export const wildlifeModels=[...new Set([...herdFiles,...quarryFiles,...fieldFiles].map(skinUrl))];
export const quarry:Readonly<Record<string,PreyFile>>={
  'T-CT-01B':'criniere-noire','T-CT-02C':'tigresse-du-delta','T-CT-03B':'nuit-ronde',
  'T-CT-04B':'vieux-fitzroy','T-CT-05B':'python','T-CT-06B':'grand-dos','T-CT-07B':'leopard',
  'T-CT-08B':'nebulosa','T-CT-10B':'grand-dos','T-CT-11B':'solitaire-des-dunes','T-CT-13B':'loup',
  'T-CT-16B':'ombre-du-salar','T-CT-17B':'grand-dos','T-CT-18B':'glouton',
};
export const packQuarry:Readonly<Record<string,PreyFile[]>>={
  'T-CT-P1':['buffle'],'T-CT-P2':['vieux-fitzroy'],'T-CT-P3':['caiman','anaconda'],
  'T-CT-P4':['vieux-fitzroy'],'T-CT-P5':['alligator'],'T-CT-P6':['loup'],
};
