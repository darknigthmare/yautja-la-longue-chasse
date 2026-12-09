import {clanWarFieldArt} from "./systems/clanWarFieldArt";

/** One authored W3 structure cell; no building, collider or behavior is created. */
export default function ClanWarStructureSprite({id,label,sourceLabel,size=112}:{
 id:string;label:string;sourceLabel?:string;size?:number;
}){
 const art=clanWarFieldArt(id,"structures");
 if(!art||(sourceLabel!==undefined&&sourceLabel!==art.label))return null;
 const bounded=Number.isFinite(size)?Math.max(32,Math.min(192,size)):112;
 return <svg width={bounded} height={bounded} viewBox={art.sourceRect.join(" ")}
  preserveAspectRatio="xMidYMax meet" role="img" aria-label={label}
  data-war-structure-art={id} data-field-art="p0-sprites-20261113"
  style={{display:"inline-block",verticalAlign:"middle",flexShrink:0,maxWidth:"100%",pointerEvents:"none"}}>
  <title>{label}</title>
  <image href={art.src} width={art.width} height={art.height}/>
 </svg>;
}
