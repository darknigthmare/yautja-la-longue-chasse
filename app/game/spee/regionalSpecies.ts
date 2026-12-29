import census from './data/mammals.json' with {type:'json'};
import type {RegionalKind} from './earthModels.ts';
import {wrapLongitude} from './geo.ts';

export type {RegionalKind} from './earthModels.ts';
export type PrintKind='cloven'|'pad'|'feline'|'hand'|'round'|'single'|'triple'|'four'|'bound'|'hare'|'sole';
/** Approximate adult track length in metres and the breeding calendar used
 * by the simulation. Peak months are northern equivalents (1–12), shifted
 * by six months in the south. Zero distributes births between herds over
 * the year. A herd's cohort represents a breeding female, not a census. */
function mammal(label:string,print:PrintKind,foot:number,days:number,peak=0,interval=1){
  return {label,print,foot,days,peak,interval};
}

export const mammals={
  agouti:mammal('Agouti doré','hand',.064,110),
  antilocapre:mammal('Antilocapre','cloven',.058,252,5),
  antilope:mammal('Impala','cloven',.065,196,5),
  bison:mammal('Bison d’Amérique','cloven',.127,285,5),
  blaireau:mammal('Blaireau européen','hand',.064,56,2),
  'boeuf-musque':mammal('Bœuf musqué','cloven',.124,245,5),
  bouquetin:mammal('Bouquetin des Alpes','cloven',.074,168,6),
  capybara:mammal('Capybara','four',.108,150,5),
  castor:mammal('Castor du Canada','hand',.136,107,5),
  'cerf-de-virginie':mammal('Cerf de Virginie','cloven',.074,202,5),
  chevreuil:mammal('Chevreuil','cloven',.045,290,5),
  elan:mammal('Élan','cloven',.145,234,5),
  elephant:mammal('Éléphant de savane','round',.438,660,0,4),
  gazelle:mammal('Gazelle de Thomson','cloven',.054,174,5),
  girafe:mammal('Girafe','cloven',.248,450,0,2),
  glouton:mammal('Glouton','hand',.115,223,2),
  gnou:mammal('Gnou bleu','cloven',.097,255,8),
  guepard:mammal('Guépard','pad',.091,93),
  hippopotame:mammal('Hippopotame','four',.263,240,0,2),
  hyene:mammal('Hyène tachetée','pad',.107,110),
  leopard:mammal('Léopard','feline',.092,96),
  loup:mammal('Loup gris','pad',.112,63,4),
  lycaon:mammal('Lycaon','pad',.079,71,12),
  lynx:mammal('Lynx boréal','feline',.092,70,5),
  ocelot:mammal('Ocelot','feline',.059,79),
  'ours-noir':mammal('Ours noir','hand',.195,220,1,2),
  pecari:mammal('Pécari à collier','cloven',.056,145),
  phacochere:mammal('Phacochère','cloven',.067,172,5),
  'raton-laveur':mammal('Raton laveur','hand',.091,63,4),
  'renard-arctique':mammal('Renard polaire','pad',.057,52,5),
  renard:mammal('Renard roux','pad',.062,52,3),
  renne:mammal('Renne','cloven',.111,225,5),
  rhinoceros:mammal('Rhinocéros blanc','triple',.279,485,0,3),
  sanglier:mammal('Sanglier','cloven',.077,116,4),
  tapir:mammal('Tapir terrestre','triple',.134,395,0,2),
  zebre:mammal('Zèbre des plaines','single',.11,375,0,2),
  'grand-dos':mammal('Ours brun','hand',.215,231,1,3),
  buffle:mammal('Buffle d’Afrique','cloven',.127,341,0,2),
  lionne:mammal('Lionne','feline',.118,110),
  'nuit-ronde':mammal('Jaguar','feline',.118,100),
  'maki-catta':mammal('Maki catta','hand',.061,135,3),
  'maki-brun':mammal('Maki brun','hand',.057,124,4),
  'maki-roux':mammal('Maki à front roux','hand',.057,121,4),
  'kangourou-roux':mammal('Kangourou roux','bound',.356,33),
  'kangourou-gris':mammal('Kangourou géant','bound',.319,36,6),
  'wallaby-agile':mammal('Wallaby agile','bound',.215,30),
  dingo:mammal('Dingo','pad',.082,63,1),
  guanaco:mammal('Guanaco','sole',.112,345,6),
  vigogne:mammal('Vigogne','sole',.089,345,9),
  chital:mammal('Cerf axis','cloven',.067,225),
  'cerf-elaphe':mammal('Cerf élaphe','cloven',.091,233,5),
  'gazelle-dorcas':mammal('Gazelle dorcas','cloven',.047,180,4),
  springbok:mammal('Springbok','cloven',.061,168,5),
  bighorn:mammal('Mouflon canadien','cloven',.08,175,5),
  'cerf-sika':mammal('Cerf sika','cloven',.061,224,6),
  sambar:mammal('Sambar','cloven',.093,254),
  'elephant-asie':mammal('Éléphant d’Asie','round',.371,650,0,4),
  lapin:mammal('Lapin de garenne','hare',.087,30,4),
  marmotte:mammal('Marmotte des Alpes','hand',.067,34,6),
  caracal:mammal('Caracal','feline',.062,74),
  'ombre-du-salar':mammal('Puma','feline',.105,91),
  saiga:mammal('Saïga','cloven',.072,147,5),
  'cerf-marais':mammal('Cerf des marais','cloven',.109,271,5),
  'cerf-pampa':mammal('Cerf des pampas','cloven',.061,213,5),
  oryx:mammal('Oryx gazelle','cloven',.096,264),
  'oryx-arabie':mammal('Oryx d’Arabie','cloven',.086,255),
  gaur:mammal('Gaur','cloven',.157,284),
  tahr:mammal('Tahr de l’Himalaya','cloven',.069,184,6),
  koudou:mammal('Grand koudou','cloven',.091,243,8),
  bharal:mammal('Bharal','cloven',.069,160,6),
  'tigresse-du-delta':mammal('Tigresse','feline',.133,104),
  nebulosa:mammal('Panthère nébuleuse','feline',.076,90),
  dorcopsis:mammal('Dorcopsis brun','bound',.153,30),
  argali:mammal('Argali','cloven',.089,165,5),
  mouflon:mammal('Mouflon','cloven',.061,153,4),
  orycterope:mammal('Oryctérope','triple',.121,210),
  dromadaire:mammal('Dromadaire','sole',.165,390,3,2),
  lievre:mammal('Lièvre d’Europe','hare',.124,42,4),
  'loup-criniere':mammal('Loup à crinière','pad',.079,65,11),
  wapiti:mammal('Wapiti','cloven',.118,255,6),
  muntjac:mammal('Muntjac','cloven',.042,210),
  'gazelle-mongole':mammal('Gazelle de Mongolie','cloven',.064,186,6),
  mara:mammal('Mara','hare',.112,96,4),
  'cerf-mulet':mammal('Cerf mulet','cloven',.077,202,6),
  anoa:mammal('Anoa des plaines','cloven',.075,285),
  'sanglier-java':mammal('Sanglier de Java','cloven',.056,120),
  kinkajou:mammal('Kinkajou','hand',.056,115),
  'lievre-arctique':mammal('Lièvre arctique','hare',.153,52,6),
  lemming:mammal('Lemming de Norvège','hand',.014,21,6),
} satisfies Record<RegionalKind,ReturnType<typeof mammal>>;

export const mammalRange=census.records;
export const rangeCredit='GBIF.org · observations humaines CC0 de 1990 à 2025';
export function rangeCell(lat:number,lon:number){
  const n=census.rows;
  const x=Math.floor((180+wrapLongitude(lon))*n/180)%(2*n);
  return x+Math.min(n-1,Math.floor((90+lat)*n/180))*2*n;
}

/** Exact aggregate for the given cell. A zero is an absence of evidence. */
export function occurrences(kind:RegionalKind,key:number){
  const cells=mammalRange[kind].cells;
  let lo=0,hi=cells.length;
  while(lo<hi){
    const i=(lo+hi)>>>1;
    if(cells[i][0]===key)return cells[i][1];
    if(cells[i][0]<key)lo=i+1;else hi=i;
  }
  return 0;
}
