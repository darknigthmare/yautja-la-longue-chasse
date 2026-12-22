import { solveModularWeapon, type ModularWeaponPart } from "../modularWeapons";
import type { FpsHandsItemV1, FpsHandsLayoutV1, FpsHandsPointV1, FpsHandsQuadV1 } from "./fpsHandsV1";
import { fpsChainDepthV1 } from "./fpsWhipAndSupportV1";

type Point=FpsHandsPointV1;
type Camera=FpsHandsLayoutV1["camera"];
type Crop=readonly [number,number,number,number];
type Texture=(ctx:CanvasRenderingContext2D,image:HTMLImageElement,crop:Crop,q:FpsHandsQuadV1,camera:Camera)=>void;
type Project=(p:Point,camera:Camera)=>{x:number;y:number;scale:number}|null;

const shift=(p:Point,d:Point,s:number)=>({x:p.x+d.x*s,y:p.y+d.y*s,z:p.z+d.z*s});
const delta=(a:Point,b:Point)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const length=(p:Point)=>Math.hypot(p.x,p.y,p.z);
const unit=(p:Point)=>{const s=length(p)||1;return {x:p.x/s,y:p.y/s,z:p.z/s};};
const normal=(a:Point,b:Point)=>unit({x:b.x-a.x,y:b.y-a.y,z:b.z-a.z});

// Centreline ordinates in the five original Wolf crops, at equal x intervals
// within each crop. The first and last samples coincide with the adjoining cut.
const rows:Readonly<Record<string,readonly number[]>>={
  "chain-root":[434,438,443,452,459,468,478,486,496],
  "chain-mid-a":[496,504,511,517,523,525,526,521,517,513],
  "chain-mid-b":[513,505,496,486,473,459,448,436,425,415],
  "chain-distal":[415,407,402,397,396,396,401,402,405,408],
  "chain-end":[408,416,425,430,441,450,459,464,470,476],
};
interface WolfLink {
  part:ModularWeaponPart;
  start:Point; end:Point;
  crop:Crop; quad:FpsHandsQuadV1;
}

/** Unroll from the palm out, keeping arc lengths fixed. Each link inherits
 * the native hinge motion and its depth, even while the distal turns are
 * still coiled. The same geometry is used with the kit and the intact master. */
export function fpsWolfLinksV1(model:FpsHandsItemV1):WolfLink[] {
  const {visual,whipOrSupport:pose,sourcePoint}=model,kit=visual.kit;
  if(visual.id!=="wolf-chain-whip-avpr"||!kit||!pose?.chain||pose.unfurl===undefined)return [];
  const solved=solveModularWeapon(kit,{phase:pose.chain.phase,attack:pose.chain.amplitude});
  const bend=fpsChainDepthV1(pose,solved,sourcePoint);
  const scale=length(delta(sourcePoint(334,434),sourcePoint(333,434)));
  const rotate=(a:Point,b:Point,t:number)=>({
    x:a.x*Math.cos(t)+b.x*Math.sin(t),y:a.y*Math.cos(t)+b.y*Math.sin(t),z:a.z*Math.cos(t)+b.z*Math.sin(t),
  });
  const sweep=(u:number)=>Math.PI*2*(u+.48*u*u);
  const released=sweep(pose.unfurl);
  const links:WolfLink[]=[];
  let start=sourcePoint(333,434),side=normal(start,sourcePoint(333,435));
  for(const name of Object.keys(rows)){
    const solvedPart=solved.find(p=>p.part.id===name);
    if(!solvedPart)return [];
    const {part,masterMatrix:m}=solvedPart,r=part.sourceRect;
    const point=(x:number,y:number)=>{
      const p=sourcePoint(m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f);
      return bend?bend(part,p):p;
    };
    const axis=normal(point(0,0),point(1,0)),across=normal(point(0,0),point(0,1));
    const samples=rows[name],last=Math.min(1742,r.x+r.width);
    const column=(i:number)=>Math.round(r.x+(last-r.x)*i/(samples.length-1));
    for(let i=1;i<samples.length;i++){
      const x=column(i-1),x1=column(i),y=samples[i-1],y1=samples[i];
      const u=(x+x1-666)/(2*1409),turn=Math.max(0,sweep(u)-released);
      const tangent=rotate(axis,across,Math.atan2(y1-y,x1-x)*pose.unfurl-turn);
      const end=shift(start,tangent,scale*Math.hypot(x1-x,y1-y));
      const sideEnd=rotate(across,axis,Math.max(0,sweep((x1-333)/1409)-released));
      const top=Math.max(r.y,Math.min(y,y1)-50),bottom=Math.min(r.y+r.height,Math.max(y,y1)+50);
      const quad:FpsHandsQuadV1=[
        shift(start,side,scale*(top-y)),shift(end,sideEnd,scale*(top-y1)),
        shift(end,sideEnd,scale*(bottom-y1)),shift(start,side,scale*(bottom-y)),
      ];
      links.push({part,start,end,crop:[x,top,x1-x,bottom-top],quad});
      start=end;side=sideEnd;
    }
  }
  return links;
}

/** Oni has a single painted wrist housing. A separate original chain runs
 * beneath its fork only during the host's accepted action. Links emerge from
 * the same socket, including the partially visible one on the first frame. */
export function fpsOniLinksV1(model:FpsHandsItemV1){
  const pose=model.whipOrSupport,feed=pose?.unfurl;
  if(model.visual.id!=="oni-chain-whip-phg"||!pose||!feed)return [];
  const root=model.sourcePoint(2014,394),count=17,depth=root.z+.95;
  const dx=pose.tipRay?pose.tipRay.x*depth-root.x:.55;
  const dy=pose.tipRay?pose.tipRay.y*depth-root.y:.48;
  const point=(t:number)=>{
    const bow=Math.sin(Math.PI*t),roll=pose.left.roll;
    return {
      x:root.x+dx*t+(.18*roll-.022)*bow,
      y:root.y+dy*t+(.035+.08*feed-.55*roll)*bow+.014*Math.sin(2*Math.PI*t)*bow,
      z:root.z+.95*t,
    };
  };
  return Array.from({length:Math.ceil(count*feed)},(_,index)=>{
    const travel=count*feed-index;
    return {start:point(Math.max(0,travel-1)/count),end:point(travel/count),index};
  });
}

function paintOni(ctx:CanvasRenderingContext2D,model:FpsHandsItemV1,camera:Camera,project:Project){
  // Alternate broad faces and narrow edge views. Draw the distant links first
  // with a dark rim and the same warm, desaturated steel glints as the housing.
  ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
  for(const link of fpsOniLinksV1(model)){
    const a=project(link.start,camera),b=project(link.end,camera);
    if(!a||!b)continue;
    const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy);
    if(n<.05)continue;
    const r=Math.min(n*.51,.0165*a.scale),narrow=link.index%2,w=r*(narrow?.52:1),lip=r*.46;
    const vertex=(t:number,offset:number,move=false)=>{
      const x=a.x+dx*t-dy*offset/n,y=a.y+dy*t+dx*offset/n;
      if(move)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    };
    ctx.beginPath();vertex(-lip/n,0,true);vertex(.01,-w*.68);vertex(.19,-w);vertex(.76,-w*.94);
    vertex(.96,-w*.61);vertex(1+lip/n,0);vertex(.98,w*.6);vertex(.78,w*.9);
    vertex(.21,w);vertex(.02,w*.7);ctx.closePath();
    ctx.strokeStyle="#100f12";ctx.lineWidth=r*1.26;ctx.stroke();
    const ox=dy*w/n,oy=-dx*w/n;
    const bevel=ctx.createLinearGradient?.(a.x-ox,a.y-oy,a.x+ox+.16*dx,a.y+oy+.16*dy);
    if(bevel){
      bevel.addColorStop(0,"#403735");bevel.addColorStop(.15,"#a69888");bevel.addColorStop(.32,"#312c2c");
      bevel.addColorStop(.64,"#564a47");bevel.addColorStop(.85,narrow?"#746963":"#baaa9c");bevel.addColorStop(1,"#4f4747");
    }
    ctx.strokeStyle=bevel??"#665950";ctx.lineWidth=r*.88;ctx.stroke();
    ctx.beginPath();vertex(.04,-w*.72,true);vertex(.22,-w*.91);vertex(.71,-w*.9);
    vertex(.87,-w*.77);vertex(.78,w*.7,true);vertex(.19,w*.8);
    ctx.strokeStyle="#211b1b";ctx.lineWidth=r*.21;ctx.stroke();
    ctx.beginPath();vertex(.09,-w,true);vertex(.21,-w*1.21);vertex(.47,-w*1.19);
    vertex(.65,-w*1.12,true);vertex(.75,-w*1.13);
    vertex(.94,w*.69,true);vertex(.76,w*.96);vertex(.56,w*.98);
    ctx.strokeStyle=narrow?"#bbaea3":"#efe3da";ctx.lineWidth=r*.18;ctx.stroke();
  }
  ctx.restore();
}

export function paintFpsWhipV1(ctx:CanvasRenderingContext2D,model:FpsHandsItemV1,camera:Camera,
  imageFor:(src:string)=>HTMLImageElement|null,texture:Texture,project:Project){
  const {visual,sourcePoint}=model,b=visual.bounds;
  const valid=(img:HTMLImageElement|null):img is HTMLImageElement=>!!img&&img.complete&&img.naturalWidth>0;
  if(visual.id==="oni-chain-whip-phg"){
    const body=imageFor(visual.src);
    if(valid(body)){
      paintOni(ctx,model,camera,project);
      texture(ctx,body,[b.x,b.y,b.width,b.height],model.quad,camera);
    }
    return true;
  }
  if(visual.id!=="wolf-chain-whip-avpr"||!visual.kit)return false;
  const handle=visual.kit.parts.find(p=>p.id==="handle");
  if(!handle)return false;
  const images=new Map(visual.kit.parts.map(p=>[p.id,imageFor(p.src)]));
  const incomplete=[...images.values()].some(image=>!valid(image));
  const master=incomplete?imageFor(visual.src):null;
  if(incomplete&&!valid(master))return true;
  const links=fpsWolfLinksV1(model);
  if(!links.length)return false;
  const draw=(part:ModularWeaponPart,[x,y,w,h]:Crop,quad:FpsHandsQuadV1)=>{
    const image=master??images.get(part.id)!;
    texture(ctx,image,master?[x,y,w,h]:[x-part.sourceRect.x,y-part.sourceRect.y,w,h],quad,camera);
  };
  for(const link of links.sort((a,b)=>b.start.z-a.start.z))draw(link.part,link.crop,link.quad);
  const right=handle.sourceRect.x+handle.sourceRect.width,bottom=b.y+b.height;
  draw(handle,[b.x,b.y,right-b.x,b.height],[
    sourcePoint(b.x,b.y),sourcePoint(right,b.y),sourcePoint(right,bottom),sourcePoint(b.x,bottom),
  ]);
  return true;
}
