import { anatomyTrophyGeometryV282, type AnatomyTrophyGeometryOptionsV282,
  type AnatomyTrophyPrimitiveV282 } from './anatomyTrophyGeometryV282.ts';
import { drawFieldTrophyPartV281, type FieldTrophyImagesV281 } from './huntTrophyPartsV281.ts';

export interface AnatomyTrophyDrawV282 extends AnatomyTrophyGeometryOptionsV282 {
  speciesId: string;
  partId: string;
  anchor: { x:number; y:number };
  size:number;
  elapsed:number;
  progress:number;
  facing:-1|1;
  rotation?:number;
  reducedMotion?:boolean;
  floorY?:number;
}

/** No Path2D/global browser dependency: Canvas and SVG consume the exact same
 * path commands. All presentation state is restored, including vision filters. */
export function drawAnatomyTrophyPrimitiveV282(context: CanvasRenderingContext2D,
  primitive: AnatomyTrophyPrimitiveV282): void {
  context.beginPath();
  if(primitive.kind==='ellipse'){
    context.ellipse(primitive.cx,primitive.cy,primitive.rx,primitive.ry,0,0,Math.PI*2);
  }else for(const command of primitive.commands){
    switch(command[0]){
      case 'M':context.moveTo(command[1],command[2]);break;
      case 'L':context.lineTo(command[1],command[2]);break;
      case 'Q':context.quadraticCurveTo(command[1],command[2],command[3],command[4]);break;
      case 'C':context.bezierCurveTo(command[1],command[2],command[3],command[4],command[5],command[6]);break;
      case 'Z':context.closePath();break;
    }
  }
  if(primitive.fill!=='none'){context.fillStyle=primitive.fill;context.fill();}
  if(primitive.stroke!=='none'&&primitive.strokeWidth>0){
    context.strokeStyle=primitive.stroke;context.lineWidth=primitive.strokeWidth;context.stroke();
  }
}

/** The resolved hand is the pivot. New pieces do not borrow a human sprite;
 * only intact legacy human pieces may retain their measured V281 artwork. */
export function drawAnatomyTrophyV282(context: CanvasRenderingContext2D, images: FieldTrophyImagesV281,
  input: AnatomyTrophyDrawV282): boolean {
  if(!input.anchor||![input.anchor.x,input.anchor.y,input.size,input.elapsed,input.progress].every(Number.isFinite)
    ||input.size<=0||input.elapsed<0||(input.facing!==1&&input.facing!==-1))return false;
  const geometry=anatomyTrophyGeometryV282(input.speciesId,input.partId,input);
  if(!geometry)return false;
  const native=geometry.nativeHumanPart;
  const textureAvailable=native==='head'||native==='limb'?!!images.human
    :native==='spine'?!!images.spine:native==='skull-spine'?!!images.skull&&!!images.spine:false;
  if(native&&textureAvailable){
    return drawFieldTrophyPartV281(context,images,{...input,part:native});
  }
  const scale=Math.min(120,Math.max(12,input.size))/100;
  const progress=Math.max(0,Math.min(1,input.progress));
  const angle=Number.isFinite(input.rotation)?input.rotation!:0;
  // Follow-through rotates about the held attachment, never moves it away.
  const followThrough=input.reducedMotion?0:Math.sin(input.elapsed*5.2)*.025*(1-progress);
  context.save();
  try{
    context.translate(input.anchor.x,input.anchor.y);
    context.rotate(angle+followThrough);
    context.scale(input.facing*scale,scale);
    context.translate(-geometry.anchor.x,-geometry.anchor.y);
    context.lineCap='round';context.lineJoin='round';
    for(const primitive of geometry.primitives)drawAnatomyTrophyPrimitiveV282(context,primitive);
  }finally{context.restore();}
  return true;
}
