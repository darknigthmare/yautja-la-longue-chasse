import "./yautja-face-restoration.fixture";
import { HUNTER_HEAD_ART_V62 } from "../../app/game/hunterHeadArtV62";
import { YAUTJA_FACE_FAMILIES_V267, sampleYautjaFaceV267 } from "../../app/game/facialPerformanceV267";
import { composeYautjaFacialRasterV267 } from "../../app/game/facialCanvasV267";
import { attachHuntVocalReceipt, releaseHuntFaceVoice, sampleHuntFace, setHuntFaceIntent, triggerHuntFaceCue } from "../../app/game/huntFacePerformance";
import type { YautjaVocalReceipt } from "../../app/game/systems/yautjaVocalAudio";

async function load(src:string){const image=new Image();image.src=src;await image.decode();return image;}
const qa={
 resolutionBudget(){
  const source=document.createElement("canvas");source.width=256;source.height=384;const ctx=source.getContext("2d")!;ctx.fillStyle="#cfaa67";ctx.fillRect(0,0,256,384);
  const placement={x:0,y:0,width:256,height:384},face=sampleYautjaFaceV267({morph:"classic",cue:"roar",cueAt:0,now:.6});
  return ([1,2,3] as const).map(scale=>{const output=composeYautjaFacialRasterV267(source,placement,face,true,scale)!;const data=output.getContext("2d")!.getImageData(3*scale,3*scale,250*scale,378*scale).data;let minimumAlpha=255;for(let i=3;i<data.length;i+=4)minimumAlpha=Math.min(minimumAlpha,data[i]);return{scale,width:output.width,height:output.height,reused:output===composeYautjaFacialRasterV267(source,placement,face,true,scale),minimumAlpha};});
 },
 independentFields(){
  const source=document.createElement("canvas");source.width=256;source.height=384;const ctx=source.getContext("2d")!;
  for(let y=0;y<384;y+=3){ctx.fillStyle=y%2?"#a3d8b7":"#532813";ctx.fillRect(0,y,256,3);}
  const base=sampleYautjaFaceV267({morph:"classic",now:1,reduceMotion:true}),placement={x:0,y:0,width:256,height:384};
  return ["gazeY","throatCompression","upperFaceTension"].map(field=>{
   const output=composeYautjaFacialRasterV267(source,placement,{...base,[field]:.7},true);if(!output)return{field,rendered:false,changedPixels:0};
   const a=ctx.getImageData(0,0,256,384).data,b=output.getContext("2d")!.getImageData(0,0,256,384).data;let changedPixels=0;
   for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changedPixels++;
   return{field,rendered:true,changedPixels};
  });
 },
 async nativeComparison(){
  const rowHeight=290,headerHeight=90,canvas=document.createElement("canvas");canvas.width=1120;canvas.height=headerHeight+YAUTJA_FACE_FAMILIES_V267.length*rowHeight+10;const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#091411";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#e4f0dc";ctx.font="bold 22px system-ui";ctx.fillText("SURFACES NATIVES · REGARD / PAUPIÈRES / VOIX",22,35);
  ctx.fillStyle="#9fb9a6";ctx.font="13px system-ui";ctx.fillText("Trace contrôlée du mélange de production · le canal audio réel est vérifié séparément dans l’atelier",22,61);
  const evidence=[];
  for(let row=0;row<YAUTJA_FACE_FAMILIES_V267.length;row++){
   const family=YAUTJA_FACE_FAMILIES_V267[row],art=HUNTER_HEAD_ART_V62[family],image=await load(art.path),owner={};
   const neutral=sampleHuntFace(owner,{morph:family,now:1,reduceMotion:true});
   let age=.7;const receipt:YautjaVocalReceipt={cue:"roar",startedAt:0,duration:2.1,source:"synth",time:()=>age};
   attachHuntVocalReceipt(owner,receipt);sampleHuntFace(owner,{morph:family,now:1,reduceMotion:true});age=.9;
   const vocal=sampleHuntFace(owner,{morph:family,now:1.2,reduceMotion:true});
   setHuntFaceIntent(owner,{gaze:{x:.9,y:-.7},exertion:.6});triggerHuntFaceCue(owner,"blink",1.2);
   const layered=sampleHuntFace(owner,{morph:family,now:1.3,reduceMotion:true});
   releaseHuntFaceVoice(owner);setHuntFaceIntent(owner,{gaze:null,exertion:0});const releaseStart=sampleHuntFace(owner,{morph:family,now:1.3,reduceMotion:true});
   const releaseHalf=sampleHuntFace(owner,{morph:family,now:1.38,reduceMotion:true});
   const released=sampleHuntFace(owner,{morph:family,now:3.3,reduceMotion:true});
   const frames=[neutral,vocal,layered,released],pixels:Uint8ClampedArray[]=[];
   for(let col=0;col<frames.length;col++){
    const x=col*280+12,y=headerHeight+row*rowHeight,face=frames[col];ctx.fillStyle="#17271f";ctx.fillRect(x,y,268,277);
    ctx.fillStyle="#dcebd4";ctx.font="bold 13px system-ui";ctx.fillText(`${family.toUpperCase()} · ${["REPOS","VOIX","VOIX + REGARD + CLIGNEMENT","RETOUR"][col]}`,x+8,y+20);
    const output=composeYautjaFacialRasterV267(image,art.placement,face,false,3),tile=document.createElement("canvas");tile.width=250;tile.height=230;const t=tile.getContext("2d")!;
    if(output){const scale=output.width/256;t.drawImage(output,art.placement.x*scale,art.placement.y*scale,art.placement.width*scale,art.placement.height*scale,0,0,250,230);}else t.drawImage(image,0,0,250,230);
    pixels.push(t.getImageData(0,0,250,230).data);ctx.drawImage(tile,x+9,y+29);
    ctx.fillStyle="#a6c8ad";ctx.font="11px monospace";ctx.fillText(`M ${face.jawOpen.toFixed(2)}  P ${face.leftBlink.toFixed(2)}  X ${face.gazeX.toFixed(2)}`,x+9,y+267);
   }
   let changedPixels=0;for(let i=0;i<pixels[1].length;i+=4)if(pixels[1][i]!==pixels[2][i]||pixels[1][i+1]!==pixels[2][i+1]||pixels[1][i+2]!==pixels[2][i+2]||pixels[1][i+3]!==pixels[2][i+3])changedPixels++;
   evidence.push({family,source:art.path,frames,releaseStart:releaseStart.jawOpen,releaseHalf:releaseHalf.jawOpen,changedPixels,
    rowBounds:{top:headerHeight+row*rowHeight,bottom:headerHeight+row*rowHeight+277}});
  }
  return{png:canvas.toDataURL("image/png"),width:canvas.width,height:canvas.height,familyCount:YAUTJA_FACE_FAMILIES_V267.length,evidence,clockKind:"controlled receipt trace for repeatable comparison; no recorded audio in this sheet"};
 }
};
(window as unknown as {faceMixerQA:typeof qa}).faceMixerQA=qa;
