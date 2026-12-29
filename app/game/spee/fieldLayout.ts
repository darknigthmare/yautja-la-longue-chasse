import type {FieldSite} from './fieldAtlas';
/** Serializable subset. No generator, terrain samples, world atlas or
 * hunter records travel to the geometry worker. */
export type FieldLayout=Pick<FieldSite,'id'|'terrain'|'boxes'|'roof'|'survey'|'end'|'lanes'>;
export function fieldLayout({id,terrain,boxes,roof,survey,end,lanes}:FieldSite):FieldLayout{
  return {id,terrain,boxes,roof,survey,end,lanes};
}

export const FIELD_SCALE=1/60;
export const fieldX=(x:number)=>18+(x-160)*FIELD_SCALE;
export const fieldBand=5.8;
export const CAMP_OFFSET={x:fieldX(790),z:-24};
export function ease(a:number,b:number,x:number){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
export function riseAt(survey:FieldLayout['survey'],x:number,z:number):number{
  if(!survey)return 0;
  const {fork,evidence,ledge,bridge,landmark}=survey;
  const grade=ease(fork-.5,evidence-1.35,x)*(1-ease(bridge+.5,landmark-1.16,x));
  return ledge*grade*ease(1.05,-4.88,z);
}
