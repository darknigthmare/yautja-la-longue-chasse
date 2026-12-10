import type { HunterAppearance } from "./types";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint } from "./hunterSkinPatterns";
import { markColorV146, markLayerV146, markStrokesV146 } from "./hunterMarksArtV146";
import type { HunterMarkIdV146 } from "./systems/hunterCustomizationV146";
import { hunterFaceRegistrationV264 } from "./hunterFaceAnatomyV264";
const cached=new WeakMap<object,Map<string,HTMLCanvasElement>>();
/** Paint decals/patterns BEFORE mesh deformation so no static skin overlay floats above the face. */
export function decorateHunterFaceRaster(source:CanvasImageSource,placement:HunterLayerPlacement,appearance:HunterAppearance,sourceIsRigSized=false,baseFilter="none",variantId?:string):HTMLCanvasElement|null{
  const pattern=appearance.skinPatternIdV146,marks=Object.entries(appearance.marksV146??{}).filter(([id])=>markLayerV146(id as HunterMarkIdV146)==="skin");
  const scarred=appearance.faceMandiblesIdV180==="scarred",eyes=appearance.faceEyesIdV180;
  if((!pattern&&!marks.length&&!scarred&&(!eyes||eyes==="natural"))||typeof document==="undefined")return null;
  const key=JSON.stringify([placement,pattern,appearance.piecesV146?.["skin-pattern"],marks,sourceIsRigSized,baseFilter,scarred,eyes,appearance.bodyMorphId,variantId]);
  let cache=cached.get(source as object);const hit=cache?.get(key);if(hit)return hit;
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=384;const ctx=canvas.getContext("2d");if(!ctx)return null;
  ctx.filter=baseFilter;
  if(sourceIsRigSized)ctx.drawImage(source,0,0,256,384);else ctx.drawImage(source,placement.x,placement.y,placement.width,placement.height);
  ctx.filter="none";
  if(pattern){
    const tile=document.createElement("canvas");tile.width=tile.height=SKIN_PATTERN_TILE_SIZE;const paint=tile.getContext("2d");
    if(paint){
      paint.fillStyle="#fff";paint.fillRect(0,0,tile.width,tile.height);
      for(const path of skinPatternPaint(pattern,appearance.piecesV146?.["skin-pattern"])){
        paint.fillStyle=paint.strokeStyle=path.color;paint.lineWidth=path.strokeWidth??1;
        if(path.strokeWidth)paint.stroke(new Path2D(path.path));else paint.fill(new Path2D(path.path));
      }
      const fill=ctx.createPattern(tile,"repeat");if(fill){ctx.globalCompositeOperation="multiply";ctx.globalAlpha=SKIN_PATTERN_OPACITY;ctx.fillStyle=fill;ctx.fillRect(0,0,256,384);ctx.globalAlpha=1;
        ctx.globalCompositeOperation="destination-in";if(sourceIsRigSized)ctx.drawImage(source,0,0,256,384);else ctx.drawImage(source,placement.x,placement.y,placement.width,placement.height);
      }
    }
  }
  ctx.globalCompositeOperation="source-atop";ctx.lineCap=ctx.lineJoin="round";
  for(const [id,value] of marks){const mark=id as HunterMarkIdV146;ctx.fillStyle=ctx.strokeStyle=markColorV146(mark,value.color);for(const stroke of markStrokesV146(mark,placement)){ctx.lineWidth=stroke.width;const path=new Path2D(stroke.d);if(stroke.fill)ctx.fill(path);else ctx.stroke(path);}}
  const reg=hunterFaceRegistrationV264(appearance,variantId);
  const point=(p:readonly number[])=>({x:placement.x+p[0]*placement.width,y:placement.y+p[1]*placement.height});
  if(scarred){
    const jaw=point(reg.lowerLeft),scale=placement.width;
    ctx.lineWidth=Math.max(.45,scale*.009);ctx.strokeStyle="#4b2920";
    ctx.beginPath();ctx.moveTo(jaw.x-scale*.035,jaw.y-scale*.055);ctx.lineTo(jaw.x+scale*.016,jaw.y+scale*.018);ctx.stroke();
    ctx.lineWidth=Math.max(.3,scale*.0045);ctx.strokeStyle="#d4ad8b";
    ctx.beginPath();ctx.moveTo(jaw.x-scale*.028,jaw.y-scale*.055);ctx.lineTo(jaw.x+scale*.023,jaw.y+scale*.018);ctx.stroke();
  }
  if(eyes&&eyes!=="natural"){
    const eye=point(reg.leftEye),scale=placement.width;
    if(eyes==="clouded"){
      ctx.fillStyle="rgba(203,218,193,.88)";ctx.beginPath();ctx.ellipse(eye.x,eye.y,scale*.020,scale*.010,-.12,0,Math.PI*2);ctx.fill();
    }else{
      ctx.strokeStyle="#65372e";ctx.lineWidth=Math.max(.45,scale*.008);ctx.beginPath();ctx.moveTo(eye.x-scale*.015,eye.y-scale*.040);ctx.lineTo(eye.x+scale*.012,eye.y+scale*.040);ctx.stroke();
    }
  }
  ctx.globalCompositeOperation="source-over";
  if(!cache){cache=new Map();cached.set(source as object,cache);}if(cache.size>=8)cache.clear();cache.set(key,canvas);return canvas;
}
