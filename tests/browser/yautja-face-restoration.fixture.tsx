import { createRoot } from "react-dom/client";
import YautjaFaceFxLab from "../../app/dev/face-fx/lab";
import HunterFaceLayer from "../../app/game/HunterFaceLayer";
import { HUNTER_HEAD_ART_V62 } from "../../app/game/hunterHeadArtV62";
import { sampleYautjaFaceV267, YAUTJA_FACE_FAMILIES_V267, type YautjaFaceFamilyV267 } from "../../app/game/facialPerformanceV267";
import { composeYautjaFacialRasterV267 } from "../../app/game/facialCanvasV267";
import { drawHunterMaskEyes, HUNTER_MASK_EYE_SOCKETS } from "../../app/game/hunterMaskEyes";
import { GameSceneAudio } from "../../app/game/systems/sceneAudio";
import { yautjaVocalSynthesis, YAUTJA_VOCAL_PRESETS, type YautjaVocalCue } from "../../app/game/systems/yautjaVocalAudio";
import { defaultSave, normalizeSave } from "../../app/game/save";
const root=createRoot(document.getElementById("root")!);root.render(<YautjaFaceFxLab/>);
async function load(src:string){const image=new Image();image.src=src;await image.decode();return image;}
const qa={
 meshProbe(){const placement={x:15,y:20,width:200,height:300},source=document.createElement("canvas");source.width=256;source.height=384;const ctx=source.getContext("2d")!;ctx.fillStyle="#cfaa67";ctx.fillRect(placement.x,placement.y,placement.width,placement.height);const results=[];
  for(const family of YAUTJA_FACE_FAMILIES_V267)for(const cue of ["roar","blink","pain"] as const){const sample=sampleYautjaFaceV267({morph:family,cue,cueAt:0,now:cue==="blink"?.1:.4});const canvas=composeYautjaFacialRasterV267(source,placement,sample,true)!;const pixels=canvas.getContext("2d")!.getImageData(18,23,194,294).data;let min=255;for(let i=3;i<pixels.length;i+=4)min=Math.min(min,pixels[i]);results.push({family,cue,minimumAlpha:min});}return results;
 },
 async opticsSheet(){const ids=Object.keys(HUNTER_MASK_EYE_SOCKETS);const canvas=document.createElement("canvas");canvas.width=1040;canvas.height=840;const ctx=canvas.getContext("2d")!;ctx.fillStyle="#17231f";ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let i=0;i<ids.length;i++){const id=ids[i],image=await load(`/game/sprites/v62/masks/${id}.png`),placement={x:i%5*208,y:Math.floor(i/5)*280+30,width:200,height:230};ctx.fillStyle="#e4edd8";ctx.font="14px system-ui";ctx.fillText(id,placement.x+8,placement.y-10);ctx.drawImage(image,placement.x,placement.y,placement.width,placement.height);drawHunterMaskEyes(ctx,{maskId:id,placement,intensity:.8,color:"#ffd37c"});}
  return canvas.toDataURL("image/png");
 },
 mountDOMFace(family:YautjaFaceFamilyV267){const appearance={...defaultSave().appearance,bodyMorphId:family,biomaskId:null,skinPatternIdV146:"stripes" as const,piecesV146:{skin:{primary:"#568c35",secondary:null,accent:null,light:null},"skin-pattern":{primary:"#663c1a",secondary:null,accent:null,light:null}}};const art=HUNTER_HEAD_ART_V62[family];root.render(<main style={{background:"#17251e",width:768,height:600,position:"relative",overflow:"hidden"}}><div style={{position:"absolute",width:768,height:1152,left:-140,top:-10}}><HunterFaceLayer src={art.path} placement={art.placement} appearance={appearance} performance={sampleYautjaFaceV267({morph:family,cue:"roar",cueAt:0,now:.6})} style={{position:"absolute",width:"100%",height:"100%",inset:0}}/></div></main>);},
 saveRoundTrip(){const source=defaultSave("2026-12-08T10:00:00.000Z"),before=structuredClone(source);source.appearance.effectsV267={cloakProfile:"feral-2022",automaticEyeFlash:false,eyeFlashIntensity:.35};const result=normalizeSave(JSON.parse(JSON.stringify(source)));return{effects:result.appearance.effectsV267,inventoryEqual:JSON.stringify(result.inventory)===JSON.stringify(before.inventory),plainHasEffects:Object.hasOwn(normalizeSave(before).appearance,"effectsV267")};},
 async audition(){const sampleRate=48000,segments:Float32Array[]=[],marks:unknown[]=[];let total=0;
  for(const [cue,closed]of[["click",false],["growl",false],["roar",false],["pain",false],["breath",false],["growl",true],["roar",true]] as [YautjaVocalCue,boolean][]){const duration=YAUTJA_VOCAL_PRESETS[cue].duration+.2,context=new OfflineAudioContext(1,Math.ceil(duration*sampleRate),sampleRate),effects=context.createGain();effects.gain.value=.18;effects.connect(context.destination);
   const voice=new GameSceneAudio({graph:()=>({context:context as unknown as AudioContext,effects}),unlock:async()=>{}});voice.play(yautjaVocalSynthesis(cue,closed,0));const rendered=await context.startRendering();const data=rendered.getChannelData(0);let sum=0,peak=0;for(const value of data){sum+=value*value;peak=Math.max(peak,Math.abs(value));}marks.push({cue,maskClosed:closed,start:total/sampleRate,duration,peak,rms:Math.sqrt(sum/data.length),source:"original-synthesis"});segments.push(data);total+=data.length;voice.dispose();}
  const bytes=new ArrayBuffer(44+total*2),view=new DataView(bytes);const str=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)view.setUint8(offset+i,s.charCodeAt(i));};str(0,"RIFF");view.setUint32(4,36+total*2,true);str(8,"WAVE");str(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,"data");view.setUint32(40,total*2,true);let offset=44;for(const data of segments)for(const value of data){view.setInt16(offset,Math.round(Math.max(-1,Math.min(1,value))*32767),true);offset+=2;}
  const u8=new Uint8Array(bytes);let binary="";for(let i=0;i<u8.length;i+=32768)binary+=String.fromCharCode(...u8.subarray(i,i+32768));return{base64:btoa(binary),sampleRate,frames:total,seconds:total/sampleRate,marks};
 }
};
(window as unknown as {faceRestorationQA:typeof qa}).faceRestorationQA=qa;
