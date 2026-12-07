"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { HUNTER_HEAD_ART_V62 } from "../../game/hunterHeadArtV62";
import { YAUTJA_FACE_FAMILIES_V267, sampleYautjaFaceV267,
  type YautjaFaceCueV267, type YautjaFaceFamilyV267 } from "../../game/facialPerformanceV267";
import { composeYautjaFacialRasterV267 } from "../../game/facialCanvasV267";
import { REFERENCE_BIOMASKS_V62 } from "../../game/biomaskCatalogueV62";
import { YAUTJA_CLOAK_PROFILES_V267, sampleYautjaCloakV267, yautjaMaskFlashV267,
  type YautjaCloakStyleV267 } from "../../game/biomaskStealthEffectsV267";
import { GameAudio, type GameSfxId } from "../../game/sound";

const controls: {id:YautjaFaceCueV267; label:string; sound?:GameSfxId}[] = [
  {id:"idle",label:"Repos"}, {id:"observe",label:"Observation"},
  {id:"blink",label:"Cligner"}, {id:"click",label:"Cliquetis",sound:"yautja-click"},
  {id:"growl",label:"Growl",sound:"yautja-growl"},
  {id:"roar",label:"Rugissement",sound:"yautja-roar"},
  {id:"pain",label:"Douleur",sound:"yautja-pain"},
];
const panel: CSSProperties = {background:"#14201d",padding:16,border:"1px solid #4f625b",borderRadius:12};
const buttonStyle: CSSProperties = {background:"#213a33",color:"#f2f4dc",border:"1px solid #628777",
  padding:"9px 13px",borderRadius:7,cursor:"pointer"};
const labelStyle:CSSProperties={display:"flex",flexDirection:"column",gap:6,fontSize:13};

export default function YautjaFaceFxLab(){
  const [family,setFamily]=useState<YautjaFaceFamilyV267>("classic");
  const [cue,setCue]=useState<YautjaFaceCueV267>("idle");
  const [maskId,setMaskId]=useState("jungle");
  const [worn,setWorn]=useState(false);
  const [cloaked,setCloaked]=useState(false);
  const [cloakProfile,setCloakProfile]=useState<YautjaCloakStyleV267>("classic-1987");
  const [reduced,setReduced]=useState(false);
  const [audioEnabled,setAudioEnabled]=useState(true);
  const [freeze,setFreeze]=useState(false);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const clockRef=useRef({cueAt:0,maskAt:-100,cloakAt:-100,pauseAt:0});
  const audioRef=useRef<GameAudio|null>(null);
  useEffect(()=>{
    const audio=new GameAudio();audioRef.current=audio;
    return()=>{audio.dispose();audioRef.current=null;};
  },[]);
  const time=()=>performance.now()/1000;
  const trigger=(next:YautjaFaceCueV267,sound?:GameSfxId)=>{
    clockRef.current.cueAt=time();setCue(next);
    if(sound && audioEnabled)void audioRef.current?.unlock().then(()=>audioRef.current?.playSfx(sound));
  };
  const maskFlash=()=>{
    clockRef.current.maskAt=time();
    if(audioEnabled)void audioRef.current?.unlock().then(()=>audioRef.current?.playSfx("mask-flash"));
  };
  const toggleCloak=()=>{clockRef.current.cloakAt=time();setCloaked(!cloaked);};
  useEffect(()=>{
    const canvas=canvasRef.current,context=canvas?.getContext("2d");
    if(!canvas||!context)return;
    let cancelled=false,raf=0;
    const head=new Image(),mask=new Image();
    head.src=HUNTER_HEAD_ART_V62[family].path;
    mask.src="/game/sprites/v62/masks/"+maskId+".png";
    const placement=HUNTER_HEAD_ART_V62[family].placement;
    const maskPlacement=REFERENCE_BIOMASKS_V62.find(x=>x.id===maskId)?.placement;
    const render=()=>{
      if(cancelled)return;
      const now=freeze?clockRef.current.pauseAt:time();
      const face=sampleYautjaFaceV267({morph:family,cue,cueAt:clockRef.current.cueAt,now,maskWorn:worn,reduceMotion:reduced});
      const cloak=sampleYautjaCloakV267({profile:cloakProfile,cloaked,changedAt:clockRef.current.cloakAt,now,reduceMotion:reduced});
      context.clearRect(0,0,canvas.width,canvas.height);
      const gradient=context.createLinearGradient(0,0,0,320);
      gradient.addColorStop(0,"#293d35");gradient.addColorStop(1,"#08110e");
      context.fillStyle=gradient;context.fillRect(0,0,320,320);
      context.save();
      context.setTransform(2.55,0,0,2.55,-166,-9);
      context.globalAlpha=cloak.alpha;
      if(head.complete && head.naturalWidth){
        const art=composeYautjaFacialRasterV267(head,placement,face);
        if(art)context.drawImage(art,0,0);
        else context.drawImage(head,placement.x,placement.y,placement.width,placement.height);
      }
      if(worn && mask.complete && mask.naturalWidth && maskPlacement){
        context.drawImage(mask,maskPlacement.x,maskPlacement.y,maskPlacement.width,maskPlacement.height);
        const intensity=yautjaMaskFlashV267({maskId,now,firedAt:clockRef.current.maskAt,reducedFlashes:reduced});
        if(intensity>.03 && maskId!=="feral"){
          context.save();context.globalAlpha=intensity;context.fillStyle="#f97742";
          context.shadowColor="#ff6842";context.shadowBlur=reduced?0:8;
          for(const dx of [-5,5]){
            context.beginPath();context.ellipse(maskPlacement.x+maskPlacement.width*.5+dx,
              maskPlacement.y+maskPlacement.height*.39,2.1,1.3,0,0,Math.PI*2);context.fill();
          }
          context.restore();
        }
      }
      context.restore();
      context.fillStyle="#c6d6c6";context.font="13px system-ui";
      context.fillText(family.toUpperCase()+" · "+cue.toUpperCase(),12,288);
      context.fillText(cloakProfile+" · "+Math.round(cloak.cloakAmount*100)+"%",12,307);
      if(!freeze)raf=requestAnimationFrame(render);
    };
    if(freeze)clockRef.current.pauseAt=time();
    render();
    return()=>{cancelled=true;cancelAnimationFrame(raf);};
  },[family,cue,maskId,worn,cloakProfile,cloaked,reduced,freeze]);

  return <main style={{minHeight:"100vh",background:"#0b1412",color:"#ecf6ea",padding:"clamp(12px,3vw,32px)"}}>
    <a href="/dev" style={{color:"#9ed8b2"}}>← Dev</a>
    <h1 style={{fontSize:"clamp(22px,3vw,34px)",margin:"16px 0 6px"}}>Yautja · Atelier Visage / VFX / SFX</h1>
    <p style={{maxWidth:820,opacity:.8}}>Inspection V267 des images originales du rig. Coupes et sons synthétiques
      <strong> à valider artistiquement</strong> ; aucune modification des statistiques de chasse.</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,290px),1fr))",gap:18,maxWidth:1120}}>
      <section style={panel}>
        <canvas aria-label="Aperçu de la tête Yautja modulaire" ref={canvasRef} width={320} height={320}
          style={{width:"100%",maxWidth:320,aspectRatio:"1",display:"block",margin:"0 auto",background:"#12251e",borderRadius:8}}/>
        <p style={{fontSize:12,opacity:.7}}>Sources : têtes natives V62, coupes expérimentales et non sprites peints finaux.</p>
      </section>
      <section style={{...panel,display:"grid",gap:15,alignContent:"start"}}>
        <label style={labelStyle}>Famille anatomique
          <select value={family} onChange={e=>setFamily(e.target.value as YautjaFaceFamilyV267)} style={buttonStyle}>
            {YAUTJA_FACE_FAMILIES_V267.map(id=><option key={id} value={id}>{id}</option>)}
          </select>
        </label>
        <div><strong>Expressions</strong><div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:8}}>
          {controls.map(c=><button type="button" key={c.id}
            style={{...buttonStyle,outline:cue===c.id?"2px solid #a3e6ba":"none"}}
            onClick={()=>trigger(c.id,c.sound)}>{c.label}</button>)}
        </div></div>
        <label style={labelStyle}>Biomask
          <select style={buttonStyle} value={maskId} onChange={e=>setMaskId(e.target.value)}>
            {REFERENCE_BIOMASKS_V62.map(mask=><option key={mask.id} value={mask.id}>{mask.label}</option>)}
          </select>
        </label>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          <button type="button" style={buttonStyle} onClick={()=>setWorn(!worn)}>{worn?"Retirer":"Porter"} le biomask</button>
          <button type="button" style={buttonStyle} onClick={maskFlash} disabled={!worn||maskId==="feral"}>Flash lentilles</button>
        </div>
        <label style={labelStyle}>Type de camouflage
          <select style={buttonStyle} value={cloakProfile}
            onChange={e=>setCloakProfile(e.target.value as YautjaCloakStyleV267)}>
            {Object.entries(YAUTJA_CLOAK_PROFILES_V267).map(([id,cfg])=><option key={id} value={id}>{cfg.label}</option>)}
          </select>
        </label>
        <button type="button" style={buttonStyle} onClick={toggleCloak}>{cloaked?"Décamoufler":"Camoufler"}</button>
        <label><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/> Réduire les mouvements et flashes</label>
        <label><input type="checkbox" checked={audioEnabled} onChange={e=>setAudioEnabled(e.target.checked)}/> Sons synthétiques provisoires</label>
        <button type="button" style={buttonStyle} onClick={()=>setFreeze(!freeze)}>{freeze?"Reprendre":"Figer"} l’aperçu</button>
      </section>
    </div>
  </main>;
}
