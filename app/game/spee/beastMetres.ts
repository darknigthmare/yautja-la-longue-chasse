import bounds from './data/beastDimensions.json' with {type:'json'};
import {individual,type Beast} from './exoLineages';
import type {Niche} from './exoBestiary';

/** The same scale reaches the wild animal, the mask, the transport bay and
 * the vivarium. Bounds are measured on the full mesh, before animation. */
export function adultScale(kind:Beast,niche:Niche,individualSize=1){
  return kind.size*individualSize*(niche==='alpha'?1.24:1)*1.06;
}
export function beastMetres(kind:Beast,niche:Niche,seed?:number){
  const {size,girth}=seed===undefined?{size:1,girth:1}:individual(seed);
  const mm=bounds[kind.id as keyof typeof bounds],scale=adultScale(kind,niche,size);
  const k=scale*.001;
  return {length:(mm[5]-mm[2])*k,width:(mm[3]-mm[0])*k*girth,height:(mm[4]-mm[1])*k,
    base:-mm[1]*k,centreZ:(mm[5]+mm[2])*.5*k,centreX:(mm[3]+mm[0])*.5*k*girth,scale,girth};
}
