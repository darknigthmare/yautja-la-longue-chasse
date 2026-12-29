import type {Survivor,Workshop} from './exoClinic';
import {HUNTERS,hunterLook,type HunterLook} from './yautjaRoster';
import {exchangeMask} from './visor';

export const alloys={
  native:{name:'Patine d’origine',metal:0xffffff},
  ochre:{name:'Laiton des dunes',metal:0xe6a24e},
  mist:{name:'Céramique polaire',metal:0xc2dedb},
  oxide:{name:'Fer rouge',metal:0xbc4738},
  carbon:{name:'Acier de nuit',metal:0x45495b},
  spring:{name:'Cuivre vert',metal:0x50ac97},
} as const;
export type Alloy=keyof typeof alloys;
export const packs={native:'Dos d’origine',ridge:'Claie de pisteur',lens:'Étui optique',mantle:'Épine de cérémonie'} as const;
export type Pack=keyof typeof packs;
export type Fitting={plate:string;armour:string;alloy:Alloy;pack:Pack};
export const nativeFit=():Fitting=>({plate:'',armour:'',alloy:'native',pack:'native'});
export type TailorOrder={fit:Fitting;revision:number};
export const sameCut=(a:Fitting,b:Fitting)=>a.plate===b.plate&&a.armour===b.armour&&a.alloy===b.alloy&&a.pack===b.pack;
// Alternate pieces come from the expedition's game-only collections.
// A donor contributes a casting. The player keeps their natural stature,
// number of arms, skin, hair and crest, as well as their actual kit.
export const collection=HUNTERS.filter(h=>!!h.suit.regalia);
export function shellsFor(base:HunterLook){
  return collection.filter(v=>v.id!==base.id&&v.mask&&v.crown===base.crown);
}
export function armoursFor(base:HunterLook){
  return collection.filter(v=>v.id!==base.id&&!!v.suit.four===!!base.suit.four);
}
export const packable=(look:HunterLook)=>!look.suit.cape&&!look.suit.extra?.some(b=>b==='back-skulls'||b==='pack'||b==='hump'||b==='cage');
export function validFit(f:Fitting,base:HunterLook){
  if(!f||typeof f!=='object'||Array.isArray(f)||Object.keys(f).length!==4||typeof f.plate!=='string'||
    typeof f.armour!=='string'||typeof f.alloy!=='string'||typeof f.pack!=='string'||
    !Object.hasOwn(alloys,f.alloy)||!Object.hasOwn(packs,f.pack))return false;
  return (!f.plate||shellsFor(base).some(h=>h.id===f.plate))&&
    (!f.armour||armoursFor(base).some(h=>h.id===f.armour))&&
    (f.pack==='native'||packable(f.armour?hunterLook(f.armour):base));
}
export function tailor(p:Survivor,a:TailorOrder,at:Workshop){
  const no=(text:string)=>({ok:false,text});
  if(p.revision!==a.revision||a.revision>=Number.MAX_SAFE_INTEGER)return no('La tenue a changé · examinez-la à nouveau');
  if(at!=='forge'&&at!=='clan-lodge')return no('Retrouvez la forge du bord ou celle de la cité');
  if(!validFit(a.fit,hunterLook(p.hunter)))return no('La pièce ne passe pas sur cette carrure ou cette couronne');
  if(sameCut(a.fit,p.dress??nativeFit()))return no('Tenue déjà ajustée');
  if(!exchangeMask(p.mask,a.fit.plate||p.hunter))return no('Ramenez votre masque avant de changer de tenue');
  if(sameCut(a.fit,nativeFit()))delete p.dress;
  else p.dress={...a.fit};
  p.revision++;
  return {ok:true,text:p.dress?'Pièces ajustées à votre morphologie':'Tenue d’origine rétablie'};
}
