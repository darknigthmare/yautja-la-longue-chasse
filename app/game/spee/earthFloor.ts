import type {Ground} from './streamedRegions.ts';
import {earthHabitats,type Habitat} from './earthEcoregions.ts';
import type {Site} from './geo.ts';

export type BedSite={lat:number;lon:number;shore:number;biome:Site['biome']|'ocean'};
// These integer codes also index sols.json. Zero keeps the unmodified
// shader for man-made surfaces, wet ground or unclassified terrain.
export const bed={
  bare:0,pasture:1,moss:2,marsh:3,loam:4,sand:5,frost:6,stone:7,straw:8,
  crust:9,strand:10,litter:11,steppe:12,laterite:13,scree:14,
} as const;
export type Bed=(typeof bed)[keyof typeof bed];

/** Pick a measured material analogue. A local land use takes priority
 * over the regional climate. No material writes to the collision grid. */
export function bedAt(p:BedSite,cover:Ground='',urban=0,farm=false,zone?:Habitat):Bed{
  if(p.biome==='ocean'||cover==='water'||cover==='built'||urban>=.48)return bed.bare;
  if(cover==='ice'||!cover&&p.biome==='ice')return bed.frost;
  if(cover==='rock')return bed.stone;
  if(cover==='sand')return p.shore<4?bed.strand:bed.sand;
  if(cover==='park'||cover==='orchard')return bed.pasture;
  if(cover==='field'||cover==='vineyard'||farm)return bed.loam;
  if(cover==='wetland'||!cover&&p.biome==='wetland')return bed.marsh;
  if(p.shore<3.6&&!cover)return bed.strand;
  zone??=earthHabitats.onLand(p.lat,p.lon);
  const family=zone?.biome;
  if(cover==='forest'||!cover&&p.biome==='forest')
    return family===2||family===4||family===12||family===7?bed.litter:bed.moss;
  if(!cover&&p.biome==='mountain')return family===10||family===11?bed.scree:bed.stone;
  if(!cover&&p.biome==='desert'){
    if(zone?.realm==='Australasia')return bed.laterite;
    return /gravel|stone|rock|steppe|gobi/i.test(zone?.name??'')?bed.crust:bed.sand;
  }
  if(family===9||family===14)return bed.marsh;
  if(family===11||family===10||cover==='scrub')return bed.steppe;
  if(family===13)return zone?.realm==='Australasia'?bed.laterite:bed.crust;
  if(family===7||family===2||family===12)return bed.straw;
  return bed.pasture;
}

/** The upper bit keeps the old sand flag. Ice still occupies its own
 * byte so the edge of a floating shelf keeps the exact previous values. */
export const bedCode=(id:Bed,sand:boolean)=>id+(sand?128:0);
