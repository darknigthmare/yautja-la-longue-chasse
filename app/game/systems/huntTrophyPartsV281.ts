import { drawArticulatedTrophyV270, HUMAN_SKULL_ART_V270, solveTrophySpineV270,
  type RitualPointV270 } from './huntRitualPresentationV270.ts';

/** Measured regions of the existing registered human artwork. They are
 * reused pieces, not newly generated or artistically validated sprite sheets.
 * Human admission belongs to anatomyHarvestV112, never to this renderer. */
export const HUMAN_FIELD_TROPHY_ART_V281 = Object.freeze({
  path: '/game/rituals/v270/flayed-human.png',
  head: { left: 410, top: 1144, width: 190, height: 195 },
  limb: { left: 323, top: 1180, width: 112, height: 334 },
  limbOutline: [[323,1180],[410,1180],[410,1340],[435,1380],[435,1514],[323,1514]] as readonly (readonly [number, number])[],
});
export type HeldTrophyPartV281 = 'head' | 'skull-spine' | 'spine' | 'limb';
export interface FieldTrophyImagesV281 {
  human: CanvasImageSource | null;
  skull: CanvasImageSource | null;
  spine: CanvasImageSource | null;
}
export interface FieldTrophyDrawV281 {
  part: HeldTrophyPartV281;
  anchor: RitualPointV270;
  size: number;
  elapsed: number;
  progress: number;
  facing: -1 | 1;
  rotation?: number;
  reducedMotion?: boolean;
  reducedGore?: boolean;
  floorY?: number;
}
/** One attachment in the actual solved hand. A missing texture or reduced
 * gore uses a distinct small symbol; a spine never grows a replacement head. */
export function drawFieldTrophyPartV281(context: CanvasRenderingContext2D,
  images: FieldTrophyImagesV281, input: FieldTrophyDrawV281): boolean {
  if (![input.anchor.x,input.anchor.y,input.size,input.elapsed,input.progress].every(Number.isFinite) ||
    input.size <= 0 || input.elapsed < 0 || !['head','skull-spine','spine','limb'].includes(input.part)) return false;
  const size = Math.min(120, Math.max(12,input.size));
  const rotation = Number.isFinite(input.rotation) ? input.rotation! : 0;
  if (!input.reducedGore && input.part === 'skull-spine' && images.skull) {
    return drawArticulatedTrophyV270(context, images, {...input,
      anchor: {x:input.anchor.x-Math.sin(rotation)*size*.34*.72,
        y:input.anchor.y+Math.cos(rotation)*size*.34*.72}, size, partId:'skull-and-spine',
      skullSource:HUMAN_SKULL_ART_V270.source,neckSource:HUMAN_SKULL_ART_V270.neckSource});
  }
  context.save();
  if (!input.reducedGore && input.part === 'spine' && images.spine) {
    const chain=solveTrophySpineV270({...input,length:size*.66,rotation});
    if (chain) for (const [index,joint] of chain.joints.entries()) {
      context.save();context.translate(joint.x,joint.y);context.rotate(joint.angle);context.scale(input.facing,1);
      const sourceHeight=115/chain.joints.length,width=42/115*size*.66;
      context.drawImage(images.spine,65,210+index*sourceHeight,42,sourceHeight,-width/2,-.3,width,joint.length+.6);
      context.restore();
    }
  } else {
    context.translate(input.anchor.x,input.anchor.y);context.rotate(rotation);context.scale(input.facing,1);
    if (!input.reducedGore && images.human && (input.part === 'head' || input.part === 'limb')) {
      const source=HUMAN_FIELD_TROPHY_ART_V281[input.part];
      const height=size*(input.part==='head'?.36:.62),scale=height/source.height,width=source.width*scale;
      if (input.part === 'limb') {
        context.beginPath();
        HUMAN_FIELD_TROPHY_ART_V281.limbOutline.forEach(([x,y],index)=>{
          const dx=(x-source.left)*scale-width/2,dy=(y-source.top)*scale;
          if(index===0)context.moveTo(dx,dy);else context.lineTo(dx,dy);
        });
        context.closePath();context.clip();
      }
      context.drawImage(images.human,source.left,source.top,source.width,source.height,-width/2,0,width,height);
    } else {
      context.fillStyle='#9ba791';context.strokeStyle='#d2d7be';context.lineWidth=1.2;
      if(input.part==='head'||input.part==='skull-spine'){
        context.beginPath();context.ellipse(0,8,6,8,0,0,Math.PI*2);context.fill();context.stroke();
      }
      if(input.part==='spine'||input.part==='skull-spine'){
        const top=input.part==='spine'?0:16;
        context.beginPath();context.moveTo(0,top);context.lineTo(0,top+24);
        for(let i=0;i<5;i++){context.moveTo(-3,top+i*5);context.lineTo(3,top+i*5);}context.stroke();
      }
      if(input.part==='limb'){
        context.beginPath();context.moveTo(-3,0);context.lineTo(-2,24);context.lineTo(4,32);
        context.lineTo(7,29);context.lineTo(3,22);context.lineTo(3,0);context.closePath();context.fill();context.stroke();
      }
    }
  }
  context.restore();
  return true;
}
