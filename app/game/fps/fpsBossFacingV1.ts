import {fpsEnemyTravelV1, type FpsEnemyTravelV1} from "./fpsEnemyMotionV1";
import sheets from "../data/fpsBossFacingV1.json";
import {fpsSheetImageV1, type FpsEnemyImagesV1} from "./fpsEnemyFacingV1";

interface Boss {
  x:number; y:number; width:number; height:number; velocityX:number; facing:1|-1;
  alive:boolean; active:boolean; telegraph:number; pendingAttackId?:string|null;
  hitFlash:number; hitStunSeconds?:number; restrainedUntil:number; nettedUntilV275?:number;
  authoredAttackAtV1?:number; authoredChargeV1?:{until:number};
}
interface Cue {
  facing:1|-1; seconds:number; reducedMotion:boolean; grounded:boolean;
  windup:number; lastAction?:number; travel?:FpsEnemyTravelV1;
}

// Cadence (strides per second at reference speed) and stance are specific to
// this game's roster. Keep the standing scale for braced and lowered poses.
const portraits=new Map(sheets.map(s=>[s.id,s]));
const cadence:Readonly<Record<string,number>>={
  "AME-I07":1.55,"AME-I08":2.55,"AME-I10":1.3,"AME-P08":2.28,"AME-P10":1.86,
  "boss-ice-cryostalker":2.85,"boss-volcano-bad-blood":2.15,"boss-jungle-vey":1.94,
};
const unit=(v:number)=>Math.max(0,Math.min(1,v));
export function fpsBossSheetV1(id:string){return portraits.get(id)??null;}

/** All actions are receipts from the host. A paused or reduced-motion view
 * never depends on wall time. A retreat stays a rear view even on impact. */
export function fpsBossPoseV1(id:string,body:Boss,cue:Cue){
  if(!body.alive||!body.active||!portraits.has(id))return null;
  const away=body.facing===cue.facing,backstep=!away&&body.velocityX*cue.facing>18;
  const held=body.restrainedUntil>cue.seconds||(body.nettedUntilV275??0)>cue.seconds;
  const hit=body.hitFlash>0||(body.hitStunSeconds??0)>0;
  const anticipation=body.telegraph>0&&!!body.pendingAttackId;
  const since=cue.seconds-(body.authoredAttackAtV1??cue.lastAction??-Infinity);
  const charge=(body.authoredChargeV1?.until??0)>cue.seconds||Math.abs(body.velocityX)>440;
  const moving=cue.grounded&&Math.abs(body.velocityX)>18;
  const beat=cue.travel?.phase??cue.seconds*cadence[id]*Math.min(1.5,Math.max(.7,Math.abs(body.velocityX)/135));
  const guard=unit(1-body.telegraph/Math.max(.12,cue.windup));
  const phase=hit?"impact":held?"held":anticipation?"anticipate":charge?"rush":since>=0&&since<.28?"follow":
    moving?"stride":"guard";
  const quarter=backstep||phase==="impact"||phase==="held"||(phase==="anticipate"&&guard<.72);
  const turning=cue.travel&&cue.seconds-cue.travel.turnedAt<.125&&(phase==="stride"||phase==="guard");
  const row=turning?1:away?2:quarter?1:0;
  const col=phase==="anticipate"||phase==="rush"||(phase==="follow"&&since<.12)?2:
    (phase==="stride"&&!cue.reducedMotion&&beat%1>=.5)||phase==="follow"?1:0;
  const sway=cue.reducedMotion||!cue.grounded?0:phase==="impact"?.048*unit(body.hitFlash/.12):
    phase==="stride"?.011*Math.sin(beat*Math.PI*2):phase==="anticipate"?-.026*Math.sin(guard*Math.PI):
    phase==="rush"?.042:phase==="follow"?.051*Math.sin(Math.PI*since/.28):0;
  return {index:row*3+col,row,col,phase,sway,
    // Preserve the side of asymmetric details. Mirror only the turned view.
    mirror:row===1&&((id==="boss-ice-cryostalker"||id==="boss-volcano-bad-blood")!== (cue.facing===-1))};
}

export function paintFpsBossV1(ctx:CanvasRenderingContext2D,id:string,body:Boss,cue:Cue,
  visibility:number,bank:FpsEnemyImagesV1,load:(src:string)=>Promise<HTMLImageElement|null>){
  const sheet=fpsBossSheetV1(id);
  if(!sheet||!body.alive||!body.active)return false;
  const image=fpsSheetImageV1(sheet,bank,load);
  if(!image)return false;
  const travel=fpsEnemyTravelV1(body,cue.seconds,cue.grounded,cue.reducedMotion,135/cadence[id]);
  const pose=fpsBossPoseV1(id,body,{...cue,travel});
  if(!pose)return false;
  const cell=sheet.frames[pose.index],rest=sheet.frames[pose.row*3];
  const scale=body.height/rest.feet;
  ctx.save();
  try{
    ctx.translate(body.x+body.width/2,body.y+body.height);
    ctx.globalAlpha*=visibility;
    if(cue.grounded){
      ctx.fillStyle="rgba(10,6,6,.35)";
      ctx.beginPath();ctx.ellipse(0,0,Math.min(body.width*.65,rest.width*scale*.49),body.height*.047,0,0,Math.PI*2);ctx.fill();
    }
    ctx.rotate(pose.sway*cue.facing);
    if(pose.mirror)ctx.scale(-1,1);
    ctx.drawImage(image,cell.x,cell.y,cell.width,cell.height,-cell.anchor*scale,-cell.feet*scale,cell.width*scale,cell.height*scale);
  }finally{ctx.restore();}
  return true;
}
