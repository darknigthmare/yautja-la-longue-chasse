/** Source-bound original game props; historical SVG studies remain in Git. */
import {nativeFieldSpriteUrl,clanWarFieldArt} from "./systems/clanWarFieldArt";
export const FIELD_SPRITE_IDS=[
 'relay-active','relay-disabled','beacon-active','beacon-disabled',
 'supply-sealed','supply-open','barrier-intact','barrier-damaged',
 'core-active','core-disabled','medical-stocked','medical-empty',
] as const;
export type FieldSpriteId=typeof FIELD_SPRITE_IDS[number];
export function fieldSpriteUrl(id:FieldSpriteId):string{
 if(!FIELD_SPRITE_IDS.includes(id))throw new RangeError('Unknown field sprite');
 return nativeFieldSpriteUrl(id);
}
export default function ClanWarFieldSprite({id,label,size=56}:{id:FieldSpriteId;label:string;size?:number}){
 const bounded=Number.isFinite(size)?Math.max(20,Math.min(128,size)):56;
 const art=clanWarFieldArt(id,"props")!;
 return <svg width={bounded} height={bounded} viewBox={art.sourceRect.join(" ")} preserveAspectRatio="xMidYMid meet"
  role="img" aria-label={label} data-field-prop={id} data-field-art="p0-sprites-20261113"
  style={{display:'inline-block',verticalAlign:'middle',flexShrink:0,pointerEvents:'none'}}>
  <title>{label}</title><image href={fieldSpriteUrl(id)} width={art.width} height={art.height}/>
 </svg>;
}
