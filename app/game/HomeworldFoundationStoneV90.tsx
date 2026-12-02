import {HOMEWORLD_NATIVE_CATALOGUE_V81} from './systems/homeworldNativeArchitectureV81';
import {homeworldFoundationStonePaintV90} from './systems/homeworldFoundationStoneV90';

/** Structural native rock beneath the transparent decorative cornice.
 * A world-anchored mirrored repeat has no skyline gutter, missing arch,
 * vertical limit, projection shear or camera-dependent texture phase. */
export default function HomeworldFoundationStoneV90({id}:{id:string}){
 const art=HOMEWORLD_NATIVE_CATALOGUE_V81.assets['basalt-city-foundation'].art;
 const paint=homeworldFoundationStonePaintV90(art),{crop,width,height}=paint;
 return <pattern id={id} x="0" y="0" width={width*2} height={height*2}
  patternUnits="userSpaceOnUse" patternContentUnits="userSpaceOnUse" overflow="hidden"
  data-homeworld-opaque-stone-pattern-v90="true" data-native-source-v90={art.src}
  data-native-rock-crop-v90={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}>
  {/* Only the fractional cell clipping seam uses this rock-coloured fallback. */}
  <rect x="0" y="0" width={width*2} height={height*2} fill="#363029"/>
  {[{x:0,y:0,sx:1,sy:1},{x:width*2,y:0,sx:-1,sy:1},
    {x:0,y:height*2,sx:1,sy:-1},{x:width*2,y:height*2,sx:-1,sy:-1}].map((cell,index)=>
   <g key={index} transform={`translate(${cell.x} ${cell.y}) scale(${cell.sx} ${cell.sy})`}>
    <svg x="0" y="0" width={width} height={height} viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} preserveAspectRatio="xMinYMin meet" overflow="hidden">
     <image href={art.src} x="0" y="0" width={art.sourceWidth} height={art.sourceHeight}/>
    </svg>
   </g>)}
 </pattern>;
}
