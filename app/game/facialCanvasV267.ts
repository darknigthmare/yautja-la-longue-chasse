import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import { YAUTJA_FACE_REGISTRATION_V267, type YautjaFaceSampleV267 } from "./facialPerformanceV267";

/** Native 256x384 alpha-preserving facial-region retargeting. Provisional cuts. */
export function composeYautjaFacialRasterV267(
  source: CanvasImageSource,
  placement: HunterLayerPlacement,
  sample: YautjaFaceSampleV267,
  sourceIsRigSized = false,
): HTMLCanvasElement | null {
  if ((sample.jawOpen < .015 && Math.max(sample.leftBlink,sample.rightBlink) < .03) || typeof document === "undefined") return null;
  const original = document.createElement("canvas");
  original.width = 256; original.height = 384;
  const base = original.getContext("2d");
  if (!base) return null;
  if (sourceIsRigSized) base.drawImage(source,0,0,256,384);
  else base.drawImage(source,placement.x,placement.y,placement.width,placement.height);
  const out=document.createElement("canvas");
  out.width=256;out.height=384;
  const ctx=out.getContext("2d");
  if(!ctx)return null;
  ctx.drawImage(original,0,0);
  const reg=YAUTJA_FACE_REGISTRATION_V267[sample.family];
  const at=(p: readonly [number,number])=>({x:placement.x+p[0]*placement.width,y:placement.y+p[1]*placement.height});
  const regions=(["upperLeft","upperRight","lowerLeft","lowerRight"] as const).map(part=>{
    const pivot=at(reg[part]),upper=part.startsWith("upper");
    const width=placement.width*(upper?.16:.19),length=placement.height*(upper?.19:.25);
    return {pivot,part,angle:sample.mandibles[part],vertices:[
      {x:pivot.x-width*.54,y:pivot.y-length*.06},
      {x:pivot.x+width*.54,y:pivot.y-length*.06},
      {x:pivot.x+width*.45,y:pivot.y+length},
      {x:pivot.x-width*.45,y:pivot.y+length},
    ]};
  });
  const path=(points:readonly {x:number;y:number}[])=>{
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
    ctx.closePath();
  };
  if(sample.jawOpen>=.015){
    ctx.save();ctx.globalCompositeOperation="destination-out";
    for(const region of regions){path(region.vertices);ctx.fill();}
    ctx.restore();
    for(const region of regions){
      ctx.save();ctx.translate(region.pivot.x,region.pivot.y);ctx.rotate(region.angle);
      ctx.translate(-region.pivot.x,-region.pivot.y);path(region.vertices);ctx.clip();
      ctx.drawImage(original,0,0);ctx.restore();
    }
  }
  for(const [eye,amount] of [[reg.leftEye,sample.leftBlink],[reg.rightEye,sample.rightBlink]] as const){
    if(amount<.03)continue;
    const pos=at(eye),rx=placement.width*.075,ry=placement.height*.033;
    ctx.save();ctx.beginPath();ctx.ellipse(pos.x,pos.y,rx,ry,0,0,Math.PI*2);ctx.clip();
    ctx.drawImage(original,-.5,ry*amount+.5);ctx.restore();
  }
  return out;
}
