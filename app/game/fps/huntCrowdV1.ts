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
export function huntBodyResponseV1(body:Body,seconds:number,reducedMotion:boolean,grounded:boolean,cycle?:number){
  const still={lean:0,compression:0,step:0};
  if(reducedMotion||!body.alive||body.boss||!grounded||body.restrainedUntil>seconds||(body.nettedUntilV275??0)>seconds)return still;
  const impact=unit(Math.max(body.hitFlash/.12,Math.min(.5,body.hitStunSeconds/.22)));
  const brace=body.telegraph>0?1-ease(body.telegraph/.60):0;
  const run=body.telegraph>0?0:unit((Math.abs(body.velocityX)-18)/105)*(1-impact);
  const step=Math.sin(cycle===undefined?seconds*14:cycle*2*Math.PI)*run;
  return {lean:body.facing*(.043*brace-.068*impact+.014*step),compression:.054*impact+.065*brace+.022*Math.abs(step),step};
}

export function paintHuntCrowdBodyV1(ctx:CanvasRenderingContext2D,body:Body,seconds:number,reducedMotion:boolean,
  grounded:boolean,paint:()=>void,cycle?:number){
  if(!grounded||!body.alive||body.boss){paint();return;}
  const pose=huntBodyResponseV1(body,seconds,reducedMotion,grounded,cycle);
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

/** A brief contact on the torso at eye level. Scanning keeps the four
 * targeting corners independent of damage. No opaque box across a limb. */
export function paintFpsContactV1(ctx:CanvasRenderingContext2D,body:Body,scanned:boolean,accent:string,reduced:boolean){
  const hit=unit(body.hitFlash/.12),h=body.height,w=body.width;
  ctx.save();
  ctx.translate(body.x+w/2,body.y+h/2);
  if(scanned){
    ctx.strokeStyle=accent;ctx.globalAlpha*=.78;ctx.lineWidth=1;
    const k=Math.min(w,h)*.13;
    ctx.beginPath();
    for(const i of [-1,1])for(const j of [-1,1]){
      const x=i*(w*.5+3),y=j*(h*.5+3);
      ctx.moveTo(x-i*k,y);ctx.lineTo(x,y);ctx.lineTo(x,y-j*k);
    }
    ctx.stroke();
  }
  if(hit>0){
    // Coarse combat events have no point of entry. A short flash over the
    // chest confirms a hit without claiming a particular organ was struck.
    ctx.translate(0,-h*.10);
    ctx.strokeStyle="#fff7db";ctx.lineWidth=Math.max(.65,h*.009);
    ctx.globalAlpha*=reduced?.75:Math.sqrt(hit);
    const r=Math.min(w,h)*(reduced?.105:.145-.08*hit);
    if(!reduced&&!body.boss){
      const light=ctx.createRadialGradient(0,0,0,0,0,r*2.35);
      light.addColorStop(0,"#ffefd59a");light.addColorStop(.45,"#ffa86250");light.addColorStop(1,"#e0350000");
      ctx.fillStyle=light;ctx.fillRect(-r*2.35,-r*2.35,r*4.7,r*4.7);
    }
    ctx.beginPath();
    for(const i of [-1,1])for(const j of [-1,1]){
      ctx.moveTo(i*r*.42,j*r*.42);ctx.lineTo(i*r,j*r);
    }
    ctx.stroke();
  }
  ctx.restore();
}
