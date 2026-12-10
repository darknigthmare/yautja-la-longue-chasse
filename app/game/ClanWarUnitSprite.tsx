import {
 clanWarUnitSpriteSource,clanWarUnitSpriteGeometry,type ClanWarUnitFacing,
} from "./systems/clanWarUnitSprites";

interface Props {
 unitId:string;facing:ClanWarUnitFacing;bodyHeight?:number;
 ground?:{x:number;y:number};label?:string;expectedSourceLabel?:string;
 decorative?:boolean;className?:string;
}

/** Native, separately authored left/right W3 portraits. A single fixed pose:
 * moving the game entity does not turn it into an animated atlas. Only the
 * source cell is clipped; original pixels, equipment and facing stay intact. */
export default function ClanWarUnitSprite({
 unitId,facing,bodyHeight=72,ground,label,expectedSourceLabel,decorative=false,className,
}:Props){
 const source=clanWarUnitSpriteSource(unitId,facing,expectedSourceLabel);
 if(!source||(ground&&(!Number.isFinite(ground.x)||!Number.isFinite(ground.y))))return null;
 const geometry=clanWarUnitSpriteGeometry(source,bodyHeight);
 const accessible=label??source.label;
 return <svg
  className={className}
  x={ground?ground.x-geometry.anchorX:undefined}
  y={ground?ground.y-geometry.anchorY:undefined}
  width={geometry.width} height={geometry.height}
  viewBox={source.sourceRect.join(" ")} preserveAspectRatio="xMinYMin meet"
  overflow="hidden" focusable="false"
  role={decorative?undefined:"img"} aria-hidden={decorative?true:undefined}
  aria-label={decorative?undefined:accessible}
  data-clan-war-unit={source.unitId} data-clan-war-facing={source.facing}
  data-clan-war-pose="static" data-clan-war-source={source.src}
  data-clan-war-source-sha256={source.sha256}
  style={{pointerEvents:"none",flexShrink:0,verticalAlign:"middle"}}
 >
  {!decorative&&<title>{accessible}</title>}
  <image href={source.src} x={0} y={0}
   width={source.sheetSize[0]} height={source.sheetSize[1]}
   preserveAspectRatio="none"/>
 </svg>;
}
