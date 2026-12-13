import { projectHuntFirstPersonRectV1, type HuntFpsActorV1, type HuntFpsCameraV1 } from "./huntFirstPersonV1";

const unit=(t:number)=>Math.max(0,Math.min(1,t));
const ease=(t:number)=>unit(t)**2*(3-2*unit(t));

/** A passage only has one native travel axis. Reveal the shoulders of
 * overlapping followers, keeping the lead body and the close fight centred.
 * The return values belong to the presentation, never the saved actors. */
export function huntCrowdSidesV1(camera:HuntFpsCameraV1,actors:readonly HuntFpsActorV1[],bossId:string){
  const sides=new Map<string,number>();
  const visible=actors.flatMap(actor=>{
    if(!actor.alive||!actor.hostile||actor.occluded||actor.id===bossId)return [];
    const p=projectHuntFirstPersonRectV1(camera,actor);
    return p&&p.y<camera.height&&p.y+p.height>0?[{actor,p}]:[];
  }).sort((a,b)=>a.p.depth-b.p.depth||a.actor.id.localeCompare(b.actor.id));
  for(let i=1;i<visible.length;i++){
    const {actor,p}=visible[i];
    let adjacent=0,overlap=0;
    for(let j=i-1;j>=0;j--){
      const q=visible[j].p;
      if(p.depth-q.depth>560)break;
      const contact=(Math.min(q.y+q.height,p.y+p.height)-Math.max(q.y,p.y))/Math.min(p.height,q.height);
      if(contact<=.12)continue;
      adjacent++;
      overlap=Math.max(overlap,ease((contact-.12)/.65)*ease((560-p.depth+q.depth)/280));
    }
    const distance=ease((p.depth-82)/120);
    const spread=Math.min(actor.width*(adjacent<=2?.74:1.04),camera.width*.29/p.scale);
    const offset=overlap*distance*spread;
    if(offset>.001)sides.set(actor.id,(adjacent%2?-1:1)*offset);
  }
  return sides;
}

type Body={x:number;y:number;width:number;height:number;facing:number;velocityX:number;alive:boolean;boss:boolean;
  hitFlash:number;hitStunSeconds:number;telegraph:number;restrainedUntil:number;nettedUntilV275?:number};

/** Apply to the native body artwork only. Labels, health, restraint meshes
 * and effects are still located at the original bounds. */
export function huntBodyResponseV1(body:Body,seconds:number,reducedMotion:boolean,grounded:boolean){
  const still={lean:0,compression:0,step:0};
  if(reducedMotion||!body.alive||body.boss||!grounded||body.restrainedUntil>seconds||(body.nettedUntilV275??0)>seconds)return still;
  const impact=unit(Math.max(body.hitFlash/.12,Math.min(.5,body.hitStunSeconds/.22)));
  const brace=body.telegraph>0?1-ease(body.telegraph/.60):0;
  const run=body.telegraph>0?0:unit((Math.abs(body.velocityX)-18)/105)*(1-impact);
  const step=Math.sin(seconds*14)*run;
  return {lean:body.facing*(.043*brace-.068*impact+.014*step),compression:.054*impact+.065*brace+.022*Math.abs(step),step};
}

export function paintHuntCrowdBodyV1(ctx:CanvasRenderingContext2D,body:Body,seconds:number,reducedMotion:boolean,
  grounded:boolean,paint:()=>void){
  if(!grounded||!body.alive||body.boss){paint();return;}
  const pose=huntBodyResponseV1(body,seconds,reducedMotion,grounded);
  ctx.save();
  try{
    const x=body.x+body.width/2,y=body.y+body.height;
    ctx.translate(x,y);
    ctx.fillStyle="rgba(12,9,10,.23)";
    for(const size of [1,.62]){
      ctx.beginPath();ctx.ellipse(0,0,body.width*.56*size,body.height*.052*size,0,0,Math.PI*2);ctx.fill();
    }
    ctx.transform(1,0,-pose.lean*body.width/body.height,1-pose.compression,0,0);
    ctx.translate(-x,-y);
    paint();
  }finally{ctx.restore();}
}
