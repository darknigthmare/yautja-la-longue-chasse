import { trophyWallPreyV5, type TrophyWallAnatomyV5 } from "./systems/trophyWallPreyV5";

/**
 * ORIGINAL living interpretations of anonymous trophy-skull shapes.
 * Complete modular 2D bodies: anatomical masses, head/jaw, hips, forelimbs,
 * hindlimbs, jointed tail/crest, shadows, claws and breath/stride animation.
 * Source film ONLY confirms the visible skull; this anatomy is our own.
 *
 * Cinema species, canonical dimensions and 1:1 reproductions must be authored
 * separately from verified reference footage. Zero new asset file claims.
 */
export type TrophyWallCreatureMotionV6 = "idle" | "stride" | "attack" | "injured" | "dead";
export interface TrophyWallCreatureRigV6 {
  skullId: string;
  anatomy: TrophyWallAnatomyV5;
  bodyLength: number;
  bodyHeight: number;
  headWidth: number;
  headHeight: number;
  tailLength: number;
  horns: number;
  legs: 2 | 4 | 6;
  carapace: number;
  neckRise: number;
  bellyDrop: number;
  hide: string;
  bony: string;
  luminous: string;
}
type Numbers = { bodyLength:number;bodyHeight:number;headWidth:number;headHeight:number;
  tailLength:number;horns:number;legs:2|4|6;carapace:number;neckRise:number;bellyDrop:number;};
const common:Numbers={bodyLength:0.53,bodyHeight:0.35,headWidth:0.26,headHeight:0.22,
  tailLength:0.28,horns:0,legs:4,carapace:0.5,neckRise:0.04,bellyDrop:0.07};
const morph:Record<TrophyWallAnatomyV5,Partial<Numbers>>={
  "xeno-dome":{headWidth:0.38,headHeight:0.17,bodyLength:0.57,tailLength:0.4,horns:0,legs:4,carapace:0.92},
  "humanoid":{headWidth:0.21,headHeight:0.25,bodyLength:0.35,tailLength:0.10,legs:2,neckRise:0.16},
  "jaw-spine":{headWidth:0.24,headHeight:0.26,bodyLength:0.33,tailLength:0.09,legs:2,neckRise:0.17},
  "tusked":{headWidth:0.36,headHeight:0.32,bodyLength:0.62,tailLength:0.17,horns:2,legs:4,carapace:0.75},
  "apex-reptile":{headWidth:0.39,headHeight:0.21,bodyLength:0.65,tailLength:0.42,horns:0,legs:2,carapace:0.65},
  "cephalopod":{headWidth:0.39,headHeight:0.34,bodyLength:0.35,tailLength:0.35,legs:6,carapace:0.42},
  "hominid":{headWidth:0.25,headHeight:0.28,bodyLength:0.43,tailLength:0.13,legs:2,neckRise:0.14},
  "crushing-jaw":{headWidth:0.43,headHeight:0.36,bodyLength:0.56,tailLength:0.21,legs:4,carapace:0.65},
  "crown":{headWidth:0.49,headHeight:0.28,bodyLength:0.45,tailLength:0.34,legs:6,horns:4,carapace:0.93},
  "horned":{headWidth:0.29,headHeight:0.28,bodyLength:0.55,tailLength:0.23,legs:4,horns:3,carapace:0.76},
  "armored-cranium":{headWidth:0.34,headHeight:0.29,bodyLength:0.64,tailLength:0.18,legs:6,horns:2,carapace:0.94},
  "elongated":{headWidth:0.4,headHeight:0.2,bodyLength:0.51,tailLength:0.41,legs:4,horns:0,carapace:0.85},
  "unknown":{headWidth:0.31,headHeight:0.27,bodyLength:0.53,tailLength:0.25,legs:4,horns:2,carapace:0.55},
};
const palette=[
  {hide:"#405550",bony:"#b7a986",luminous:"#a8e2bf"},
  {hide:"#514e47",bony:"#d1bc91",luminous:"#d5ad74"},
  {hide:"#394c5c",bony:"#a7bdc6",luminous:"#8acfd0"},
  {hide:"#5c403d",bony:"#c6af95",luminous:"#e6b17d"},
  {hide:"#403f59",bony:"#d1c3a6",luminous:"#b1bcea"},
];
const hash=(text:string)=>{
  let n=0x811c9dc5;
  for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),0x01000193)>>>0;
  return n;
};
export function trophyWallCreatureRigV6(skullId:string):TrophyWallCreatureRigV6|null{
  const target=trophyWallPreyV5(skullId);
  if(!target?.playableAnalogue || target.gameplayArchetype==="human")return null;
  const species={...common,...morph[target.anatomy]};
  const tone=palette[hash(skullId)%palette.length];
  return {skullId,anatomy:target.anatomy,...species,...tone};
}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const ellipse=(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(0.5,rx),Math.max(0.5,ry),0,0,Math.PI*2);c.fill();
};
/** Normalised limb polyline, with elbow/knee bend and joint sockets. */
function limb(c:CanvasRenderingContext2D,x:number,y:number,reachX:number,reachY:number,
  phase:number,fore:boolean,rig:TrophyWallCreatureRigV6){
  const swing=Math.sin(phase)*0.13;
  const jointX=x+reachX*(fore?0.35:0.5)+swing*(fore?0.5:-0.6);
  const jointY=y+reachY*0.43;
  const endX=x+reachX+swing;
  const endY=y+reachY;
  c.lineCap="round";c.lineJoin="round";
  c.strokeStyle=rig.bony;c.lineWidth=0.035;
  c.beginPath();c.moveTo(x,y);c.lineTo(jointX,jointY);c.lineTo(endX,endY);c.stroke();
  c.strokeStyle=rig.hide;c.lineWidth=0.048;
  c.beginPath();c.moveTo(x,y);c.lineTo(jointX,jointY);c.stroke();
  ellipse(c,jointX,jointY,0.035,0.035,rig.bony);
  c.strokeStyle=rig.bony;c.lineWidth=0.014;
  for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(endX,endY);c.lineTo(endX+0.04+i*0.013,endY+0.027);c.stroke();}
}
/**
 * Draw an actually animated complete organism in the HuntCanvas WORLD.
 * Caller passes the hostile's native collision rectangle (unchanged).
 * All limbs and anatomical head parts have pivots in the same normalized rig.
 */
export function drawTrophyWallCreatureV6(
  c:CanvasRenderingContext2D,skullId:string,
  x:number,y:number,width:number,height:number,facing:-1|1,
  elapsed:number,motion:TrophyWallCreatureMotionV6,opacity=1,
):boolean{
  const rig=trophyWallCreatureRigV6(skullId);
  if(!rig)return false;
  const t=motion==="dead"?0:elapsed* (motion==="stride"?7.2:motion==="attack"?9.1:2.2);
  const locomotion=motion==="stride"?1:motion==="attack"?1.2:motion==="injured"?0.3:0.22;
  const pulse=Math.sin(t)*locomotion;
  c.save();
  c.globalAlpha=clamp(opacity,0,1);
  // The world-unit drawing is normalized so these sizes retain the existing
  // hitbox and collision in HuntCanvas, regardless of film-prop provenance.
  c.translate(x+width*0.5,y+height*0.96);
  c.scale((facing<0?-1:1)*width,height);
  if(motion==="dead"){c.rotate(-Math.PI*0.35);c.translate(-0.1,0.03);}
  const hipY=-rig.bodyHeight*1.1+0.012*pulse;
  const shoulderX=0.15,hipX=-0.16;
  c.save();c.scale(1,0.25);ellipse(c,0,0,0.48,0.21,"rgba(0,0,0,.35)");c.restore();
  // Segmented tail / rear anatomy (behind body).
  const tailStart=-rig.bodyLength*0.43,tailY=hipY+0.02;
  c.strokeStyle=rig.hide;c.lineCap="round";c.lineWidth=0.095;
  c.beginPath();c.moveTo(tailStart,tailY);
  for(let segment=1;segment<=6;segment++){
    const u=segment/6;
    c.lineTo(tailStart-rig.tailLength*u*1.15,
      tailY+0.11*u+Math.sin(t*0.67+u*3)*0.025*locomotion);
    c.lineWidth=0.1*(1-u)+0.009;
  }
  c.stroke();
  c.strokeStyle=rig.bony;c.lineWidth=0.012;
  for(let segment=1;segment<=5;segment++){
    const u=segment/6;const bx=tailStart-rig.tailLength*u*1.15;
    c.beginPath();c.moveTo(bx,tailY+0.09*u);c.lineTo(bx-0.01,tailY-0.05+0.08*u);c.stroke();
  }
  // Three dimensional split for near/far legs and articulated front limbs.
  const hindPairs=rig.legs===2?1:rig.legs===6?3:2;
  c.globalAlpha*=0.65;
  for(let i=0;i<hindPairs;i++){
    const sx=hipX+ (i/(Math.max(1,hindPairs-1)))*0.28;
    limb(c,sx,hipY+0.075,0.03,Math.abs(hipY)-0.075,
      t+i*Math.PI+Math.PI, i>0,rig);
  }
  c.globalAlpha=clamp(opacity,0,1);
  // Full torso with abdominal mass, dorsal plates and animated breathing.
  ellipse(c,-0.025,hipY,rig.bodyLength*0.54,rig.bodyHeight*0.61+0.009*Math.sin(t*0.6),rig.hide);
  ellipse(c,0.02,hipY+rig.bellyDrop*0.3,rig.bodyLength*0.34,rig.bodyHeight*0.37,rig.bony);
  ellipse(c,0.03,hipY-0.005,rig.bodyLength*0.34,rig.bodyHeight*0.32,rig.hide);
  c.strokeStyle=rig.bony;c.lineWidth=0.015;
  for(let i=0;i<5;i++){
    const px=-rig.bodyLength*0.34+i*rig.bodyLength*0.17;
    c.beginPath();c.moveTo(px,hipY-rig.bodyHeight*0.38);
    c.lineTo(px+0.035,hipY-rig.bodyHeight*(0.52+rig.carapace*0.12));
    c.lineTo(px+0.07,hipY-rig.bodyHeight*0.39);c.stroke();
  }
  // Forelegs / hands, each at an independently animated pivot.
  for(let i=0;i<hindPairs;i++){
    const sx=shoulderX+(i%2)*0.06;
    limb(c,sx,hipY+0.01,0.06,Math.abs(hipY)-0.01,
      t+i*Math.PI*0.83,false,rig);
  }
  // Neck and head are separate articulated shapes with an original skull crown.
  const neckX=rig.bodyLength*0.39,neckY=hipY-rig.neckRise;
  c.save();c.translate(neckX,neckY);
  c.rotate(0.06*Math.sin(t*0.4)+(motion==="attack"?-0.13:0));
  ellipse(c,0.025,0,rig.headWidth*0.42,rig.headHeight*0.32,rig.bony);
  const dome=rig.anatomy==="xeno-dome"||rig.anatomy==="elongated";
  ellipse(c,rig.headWidth*0.19,-rig.headHeight*0.21,
    rig.headWidth*0.74,rig.headHeight*(dome?0.52:0.6),rig.hide);
  c.strokeStyle=rig.bony;c.lineWidth=0.017;
  c.beginPath();c.ellipse(rig.headWidth*0.17,-rig.headHeight*0.20,
    rig.headWidth*0.75,rig.headHeight*0.54,0,Math.PI*0.9,Math.PI*1.9);c.stroke();
  if(!dome){
    ellipse(c,rig.headWidth*0.28,-rig.headHeight*0.14,0.022,0.029,rig.luminous);
    ellipse(c,rig.headWidth*0.29,-rig.headHeight*0.15,0.007,0.019,"#0a1012");
  }
  // Distinct lower jaw with actual attack pivot.
  c.save();c.translate(rig.headWidth*0.25,rig.headHeight*0.06);
  c.rotate(motion==="attack"?0.42:0.09+0.03*Math.sin(t));
  ellipse(c,rig.headWidth*0.12,0.01,rig.headWidth*0.44,0.052,rig.bony);
  c.strokeStyle="#f5e7ca";c.lineWidth=0.01;
  for(let i=0;i<4;i++){const px=rig.headWidth*i*0.11;c.beginPath();c.moveTo(px,0.02);c.lineTo(px+0.017,0.056);c.stroke();}
  c.restore();
  for(let i=0;i<rig.horns;i++){
    const px=-rig.headWidth*0.26+(i/Math.max(1,rig.horns-1))*rig.headWidth*0.6;
    c.beginPath();c.moveTo(px,-rig.headHeight*0.47);
    c.quadraticCurveTo(px-0.07,-rig.headHeight*1.02,px+0.025,-rig.headHeight*1.3);
    c.lineWidth=0.025;c.strokeStyle=rig.bony;c.stroke();
  }
  c.restore();
  // Reflect light on the spine; all parts remain in one hitbox and stage.
  c.globalAlpha=clamp(opacity,0,1)*0.7;c.strokeStyle=rig.luminous;c.lineWidth=0.012;
  c.beginPath();c.moveTo(-rig.bodyLength*0.31,hipY-rig.bodyHeight*0.25);
  c.quadraticCurveTo(0,hipY-rig.bodyHeight*0.71,rig.bodyLength*0.29,hipY-rig.bodyHeight*0.21);c.stroke();
  c.restore();
  return true;
}
