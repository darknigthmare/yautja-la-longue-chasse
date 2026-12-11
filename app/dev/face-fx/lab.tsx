"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { HUNTER_HEAD_ART_V62 } from "../../game/hunterHeadArtV62";
import { hunterBodyPartPath, hunterMaskRigPlacement } from "../../game/hunterVisuals";
import { YAUTJA_FACE_FAMILIES_V267, YAUTJA_FACE_REGISTRATION_V267, type YautjaFaceCueV267, type YautjaFaceFamilyV267 } from "../../game/facialPerformanceV267";
import { composeYautjaFacialRasterV267 } from "../../game/facialCanvasV267";
import { REFERENCE_BIOMASKS_V62 } from "../../game/biomaskCatalogueV62";
import { YAUTJA_CLOAK_PROFILES_V267, sampleYautjaCloakV267, yautjaMaskHasLensesV267, type YautjaCloakStyleV267, type YautjaCloakRupture } from "../../game/biomaskStealthEffectsV267";
import { createYautjaMaskOpticsV270, type YautjaMaskFlashCauseV270 } from "../../game/biomaskOpticsV270";
import { drawHunterMaskEyes, hunterMaskEyePolygons } from "../../game/hunterMaskEyes";
import { compositeHunterCloak } from "../../game/hunterCloakCanvas";
import { GameAudio } from "../../game/sound";
import { YautjaVocalAudio, type YautjaVocalCue, type YautjaVocalReceipt } from "../../game/systems/yautjaVocalAudio";
import { attachHuntVocalReceipt, clearHuntFacePerformance, getHuntFacePerformance, releaseHuntFaceVoice, sampleHuntFace, setHuntFaceIntent, transitionHunterCloak, triggerHuntFaceCue } from "../../game/huntFacePerformance";

const panel:CSSProperties={background:"#12201c",padding:18,border:"1px solid #354d43",borderRadius:10};
const button:CSSProperties={background:"#213b31",color:"#edf4df",border:"1px solid #557a64",padding:"9px 12px",borderRadius:6,cursor:"pointer",font: "inherit"};
const field:CSSProperties={display:"grid",gap:7,fontSize:13};
const cues:{id:YautjaFaceCueV267;label:string;voice?:YautjaVocalCue}[]=[{id:"idle",label:"Repos"},{id:"observe",label:"Observer"},{id:"blink",label:"Cligner"},{id:"click",label:"Cliquetis",voice:"click"},{id:"growl",label:"Growl",voice:"growl"},{id:"roar",label:"Rugissement",voice:"roar"},{id:"pain",label:"Douleur",voice:"pain"}];
export default function YautjaFaceFxLab(){
  const [family,setFamily]=useState<YautjaFaceFamilyV267>("classic"),[cue,setCue]=useState<YautjaFaceCueV267>("idle");
  const [maskId,setMaskId]=useState("jungle"),[worn,setWorn]=useState(false),[profile,setProfile]=useState<YautjaCloakStyleV267>("classic-1987");
  const [cloaked,setCloaked]=useState(false),[reduced,setReduced]=useState(false),[audioEnabled,setAudioEnabled]=useState(true),[freeze,setFreeze]=useState(false);
  const [look,setLook]=useState("auto"),[effort,setEffort]=useState(0),[automaticFlash,setAutomaticFlash]=useState(true);
  const [speed,setSpeed]=useState(1),[markers,setMarkers]=useState(false),[eyeColor,setEyeColor]=useState("#ffe0a2"),[rupture,setRupture]=useState<YautjaCloakRupture>("manual");
  const [tab,setTab]=useState<"face"|"lenses"|"cloak"|"voice">("face"),[audioState,setAudioState]=useState("Synthèse originale · prête"),[revision,setRevision]=useState(0);
  const canvasRef=useRef<HTMLCanvasElement>(null),clockRef=useRef({elapsed:0,cueAt:0,last:0}),ownerRef=useRef({}),audioRef=useRef<GameAudio|null>(null),voiceRef=useRef<YautjaVocalAudio|null>(null),receiptRef=useRef<YautjaVocalReceipt|null>(null),requestRef=useRef(0),opticsRef=useRef(createYautjaMaskOpticsV270());
  const controlsRef=useRef({family,cue,maskId,worn,profile,cloaked,reduced,freeze,speed,markers,eyeColor,rupture,look,effort,automaticFlash});
  useLayoutEffect(()=>{
    controlsRef.current={family,cue,maskId,worn,profile,cloaked,reduced,freeze,speed,markers,eyeColor,rupture,look,effort,automaticFlash};
  },[family,cue,maskId,worn,profile,cloaked,reduced,freeze,speed,markers,eyeColor,rupture,look,effort,automaticFlash]);
  const stopVoice=()=>{requestRef.current++;voiceRef.current?.stop();receiptRef.current=null;releaseHuntFaceVoice(ownerRef.current);setAudioState("Canal arrêté · retour visuel au repos");};
  useEffect(()=>{const audio=new GameAudio(),owner=ownerRef.current;audioRef.current=audio;voiceRef.current=audio.createYautjaVocalChannel();
    const stop=()=>{requestRef.current++;voiceRef.current?.stop();receiptRef.current=null;releaseHuntFaceVoice(owner);opticsRef.current.clear();};window.addEventListener("blur",stop);document.addEventListener("visibilitychange",stop);
    return()=>{window.removeEventListener("blur",stop);document.removeEventListener("visibilitychange",stop);stop();audio.dispose();clearHuntFacePerformance(owner);audioRef.current=null;voiceRef.current=null;};},[]);
  const trigger=(next:YautjaFaceCueV267,voice?:YautjaVocalCue)=>{
    const owner=ownerRef.current;clockRef.current.cueAt=clockRef.current.elapsed;setCue(next);setRevision(n=>n+1);
    if(!voice){if(next==="idle")stopVoice();triggerHuntFaceCue(owner,next,clockRef.current.elapsed,null);return;}
    if(!audioEnabled||freeze||speed!==1){
      stopVoice();if(voice!=="breath")triggerHuntFaceCue(owner,next,clockRef.current.elapsed,null);
      setAudioState(voice==="breath"?"Respiration sonore suspendue · régler l’effort pour l’animation muette":"Inspection muette · horloge de scène");return;
    }
    const request=++requestRef.current;
    void audioRef.current?.unlock().then(()=>{
      if(request!==requestRef.current)return;
      const receipt=voiceRef.current?.cue(voice,{maskClosed:controlsRef.current.worn&&controlsRef.current.maskId!=="feral"})??null;
      if(receipt){
        if(voice!=="breath")triggerHuntFaceCue(owner,next,clockRef.current.elapsed,receipt);
        attachHuntVocalReceipt(owner,receipt);receiptRef.current=receipt;
      }
      setAudioState(receipt?receipt.source==="recording"?"Prise chargée · canal possédé":"Synthèse originale · en lecture":"Demande refusée ou audio indisponible · expression précédente conservée");
    });
  };
  const flash=(cause:YautjaMaskFlashCauseV270="manual")=>{
    const state=controlsRef.current,now=clockRef.current.elapsed,optics=opticsRef.current;
    optics.bind({maskId:state.maskId,worn:state.worn,now});
    if(optics.flash({now,cause,automatic:state.automaticFlash}))setRevision(n=>n+1);
  };
  const changeMask=(nextId:string,nextWorn:boolean)=>{
    const state=controlsRef.current,now=clockRef.current.elapsed,optics=opticsRef.current;
    optics.bind({maskId:nextId,worn:nextWorn,now});
    if(nextWorn&&(!state.worn||state.maskId!==nextId))optics.flash({now,cause:"activation",automatic:state.automaticFlash});
    controlsRef.current={...state,maskId:nextId,worn:nextWorn};setMaskId(nextId);setWorn(nextWorn);setRevision(n=>n+1);
  };
  const toggleMask=()=>{const state=controlsRef.current;changeMask(state.maskId,!state.worn);};
  const toggleCloak=()=>{
    const state=controlsRef.current,next=!state.cloaked;
    transitionHunterCloak(ownerRef.current,next,state.profile,clockRef.current.elapsed,next?"manual":state.rupture);
    controlsRef.current={...state,cloaked:next};setCloaked(next);
  };
  const combineIntents=()=>{
    const now=clockRef.current.elapsed;clockRef.current.cueAt=now;
    triggerHuntFaceCue(ownerRef.current,"observe",now,null);triggerHuntFaceCue(ownerRef.current,"blink",now,null);
    controlsRef.current={...controlsRef.current,look:"right",effort:.8,cue:"blink"};
    setLook("right");setEffort(.8);setCue("blink");setRevision(n=>n+1);
  };
  useEffect(()=>{
    const canvas=canvasRef.current,context=canvas?.getContext("2d");if(!canvas||!context)return;
    let alive=true,raf=0;const images=new Map<string,HTMLImageElement>();
    const load=(path:string)=>{const image=new Image();image.src=path;images.set(path,image);};
    for(const entry of Object.values(HUNTER_HEAD_ART_V62))load(entry.path);
    for(const family of YAUTJA_FACE_FAMILIES_V267)load(hunterBodyPartPath(family,"head","reference","jungle"));
    for(const mask of REFERENCE_BIOMASKS_V62)load(`/game/sprites/v62/masks/${mask.id}.png`);
    const render=(time:number)=>{
      if(!alive)return;const state=controlsRef.current,clock=clockRef.current;
      if(clock.last&&!state.freeze&&!document.hidden)clock.elapsed+=Math.min(.1,(time-clock.last)/1000)*state.speed;clock.last=time;
      const head=HUNTER_HEAD_ART_V62[state.family],maskArt=REFERENCE_BIOMASKS_V62.find(x=>x.id===state.maskId),mask=images.get(`/game/sprites/v62/masks/${state.maskId}.png`)!;
      const headSource=hunterBodyPartPath(state.family,"head","reference",state.worn?maskArt?.id:null);
      const image=images.get(headSource)!,covered=headSource!==head.path;
      const maskPlacement=maskArt?hunterMaskRigPlacement(maskArt.id,state.family,"reference"):null;
      const gaze=state.look==="auto"?null:{x:state.look==="left"?-.9:state.look==="right"?.9:0,y:state.look==="up"?-.9:state.look==="down"?.9:0,weight:1};
      setHuntFaceIntent(ownerRef.current,{gaze,exertion:state.effort});
      const face=sampleHuntFace(ownerRef.current,{morph:state.family,now:clock.elapsed,maskWorn:covered,reduceMotion:state.reduced});
      const runtime=getHuntFacePerformance(ownerRef.current),receipt=runtime.vocalReceipt,effectProfile=runtime.cloakProfile??state.profile,effectRupture=runtime.cloakRupture??"manual";
      const cloak=sampleYautjaCloakV267({profile:effectProfile,cloaked:state.cloaked,changedAt:runtime.cloakAt,fromAmount:runtime.cloakFrom,now:clock.elapsed,reduceMotion:state.reduced,rupture:effectRupture});
      const optics=opticsRef.current;optics.bind({maskId:state.maskId,worn:state.worn,now:clock.elapsed});
      const lensIntensity=optics.sample({now:clock.elapsed,reducedFlashes:state.reduced,automatic:state.automaticFlash});
      context.setTransform(1,0,0,1,0,0);context.clearRect(0,0,640,480);
      const bg=context.createLinearGradient(0,0,640,480);bg.addColorStop(0,"#32473a");bg.addColorStop(1,"#0a1616");context.fillStyle=bg;context.fillRect(0,0,640,480);
      for(let x=0;x<640;x+=40){context.fillStyle=x%80===0?"#687454":"#253b32";context.fillRect(x,0,7,480);}
      for(let y=20;y<480;y+=50){context.strokeStyle="#68857055";context.beginPath();context.moveTo(0,y);context.lineTo(640,y+20);context.stroke();}
      const draw=(target:CanvasRenderingContext2D)=>{
        target.save();target.translate(-128,30);target.scale(3.2,3.2);
        if(image.complete&&image.naturalWidth){const output=covered?null:composeYautjaFacialRasterV267(image,head.placement,face,false,3);if(output)target.drawImage(output,0,0,256,384);else target.drawImage(image,head.placement.x,head.placement.y,head.placement.width,head.placement.height);}
        if(state.worn&&mask.complete&&mask.naturalWidth&&maskPlacement){target.drawImage(mask,maskPlacement.x,maskPlacement.y,maskPlacement.width,maskPlacement.height);
          drawHunterMaskEyes(target,{maskId:state.maskId,placement:maskPlacement,intensity:lensIntensity,color:state.eyeColor,reduceFlashes:state.reduced});}
        if(state.markers){target.lineWidth=.35;target.strokeStyle="#70ffe1";target.fillStyle="#70ffe1";
          if(state.worn&&maskPlacement)for(const lens of hunterMaskEyePolygons(state.maskId,maskPlacement)){target.beginPath();target.moveTo(lens[0].x,lens[0].y);for(const p of lens)target.lineTo(p.x,p.y);target.closePath();target.stroke();}
          else for(const [name,p] of Object.entries(YAUTJA_FACE_REGISTRATION_V267[state.family])){if(name==="spread"||!Array.isArray(p))continue;target.beginPath();target.arc(head.placement.x+p[0]*head.placement.width,head.placement.y+p[1]*head.placement.height,1,0,Math.PI*2);target.fill();}
        }target.restore();
      };
      compositeHunterCloak(context,{bounds:{x:140,y:55,width:360,height:360},profile:effectProfile,amount:cloak.cloakAmount,now:clock.elapsed,reduceMotion:state.reduced,rupture:effectRupture,drawHunter:draw});
      context.fillStyle="#dfebd7";context.font="12px system-ui";context.fillText(`${state.family.toUpperCase()} / ${state.cue.toUpperCase()} / ${clock.elapsed.toFixed(2)} s`,18,447);context.fillStyle="#9eb4a3";context.fillText(`${effectProfile} · camouflage ${Math.round(cloak.cloakAmount*100)} % · ${state.worn?state.maskId:"visage libre"}`,18,467);
      canvas.dataset.cue=state.cue;canvas.dataset.cloak=String(cloak.cloakAmount);canvas.dataset.elapsed=String(clock.elapsed);canvas.dataset.audioSource=receipt?.source??"silent";canvas.dataset.jaw=String(face.jawOpen);canvas.dataset.activeCue=face.cue;canvas.dataset.voiceCue=receipt?.cue??"none";canvas.dataset.gazeX=String(face.gazeX);canvas.dataset.gazeY=String(face.gazeY);canvas.dataset.blink=String(face.leftBlink);canvas.dataset.throat=String(face.throatCompression);
      canvas.dataset.cloakProfile=effectProfile;canvas.dataset.cloakRupture=effectRupture;canvas.dataset.refractionPx=String(cloak.refractionPx);canvas.dataset.lensIntensity=String(lensIntensity);canvas.dataset.maskFlashAt=String(optics.firedAt??"none");canvas.dataset.maskFlashCause=optics.event?.cause??"none";
      canvas.dataset.headSource=headSource;canvas.dataset.headCovered=String(covered);canvas.dataset.maskPlacement=state.worn&&maskPlacement?JSON.stringify(maskPlacement):"none";
      raf=requestAnimationFrame(render);
    };raf=requestAnimationFrame(render);return()=>{alive=false;cancelAnimationFrame(raf);};
  },[]);
  const step=()=>{stopVoice();setFreeze(true);clockRef.current.elapsed+=1/30;setRevision(n=>n+1);};
  return <main data-face-fx-lab data-revision={revision} style={{minHeight:"100vh",background:"#091411",color:"#e8f0de",padding:"clamp(12px,3vw,32px)",fontFamily:"system-ui,sans-serif"}}>
    <a href="/dev" style={{color:"#abd8b5"}}>← Atelier de développement</a>
    <header style={{maxWidth:1000,margin:"22px 0"}}><p style={{fontSize:12,letterSpacing:2,color:"#9eb58f"}}>YAUTJA · PERFORMANCE MODULAIRE</p><h1 style={{fontSize:"clamp(25px,4vw,40px)",margin:"8px 0"}}>Visage, lentilles et camouflage</h1><p style={{lineHeight:1.55,maxWidth:850,color:"#b7c8b7"}}>{YAUTJA_FACE_FAMILIES_V267.length} familles anatomiques. Regard, paupières, effort et vocalisation se superposent ; les couches peintes restent les sources du personnage. Observe les articulations, déclenche les flashes et compare la réfraction du décor. Les vocalisations ci-dessous sont une synthèse originale provisoire.</p></header>
    <nav aria-label="Chantiers" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:16}}>{([["face","Visage"],["lenses","Lentilles"],["cloak","Camouflage"],["voice","Voix"]] as const).map(([id,label])=><button type="button" data-lab-tab={id} key={id} onClick={()=>setTab(id)} aria-pressed={tab===id} style={{...button,background:tab===id?"#406347":"#172a21"}}>{label}</button>)}</nav>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",gap:20,maxWidth:1140}}>
      <section style={{...panel,alignSelf:"start"}}><canvas ref={canvasRef} width={640} height={480} aria-label="Aperçu animé avec réfraction réelle et lentilles calibrées" style={{width:"100%",display:"block",borderRadius:6}}/>
        <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:14}}><button type="button" data-lab-pause aria-pressed={freeze} style={button} onClick={()=>{stopVoice();if(!freeze)opticsRef.current.clear();setFreeze(v=>!v);}}>{freeze?"Reprendre":"Pause"}</button><button type="button" data-lab-step style={button} onClick={step}>+ 1 image</button><select aria-label="Vitesse" value={speed} style={button} onChange={event=>{stopVoice();setSpeed(Number(event.target.value));}}>{[.25,.5,1].map(n=><option key={n} value={n}>{n}×</option>)}</select></div>
        <p style={{fontSize:12,color:"#a1b09e",lineHeight:1.5}}>Le son suit son horloge audio. Le pas à pas et le ralenti servent à l’inspection muette. Les repères et durées sont des réglages du jeu, à confronter aux plans de référence.</p>
      </section>
      <section style={{...panel,display:"grid",gap:17,alignContent:"start"}}>
        <label style={field}>Famille anatomique<select data-lab-family style={button} value={family} onChange={e=>setFamily(e.target.value as YautjaFaceFamilyV267)}>{YAUTJA_FACE_FAMILIES_V267.map(id=><option key={id}>{id}</option>)}</select></label>
        {(tab==="face"||tab==="voice")&&<div><strong>Expressions</strong><div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:10}}>{cues.map(c=><button type="button" data-face-cue={c.id} key={c.id} aria-pressed={cue===c.id} style={button} onClick={()=>trigger(c.id,c.voice)}>{c.label}</button>)}</div></div>}
        {tab==="face"&&<><label style={field}>Regard indépendant<select data-lab-look style={button} value={look} onChange={e=>setLook(e.target.value)}><option value="auto">Repos / observation</option><option value="left">Gauche</option><option value="right">Droite</option><option value="up">Haut</option><option value="down">Bas</option><option value="center">Centre attentif</option></select></label><label style={field}>Effort physique · {Math.round(effort*100)} %<input data-lab-effort type="range" min="0" max="1" step="0.05" value={effort} onChange={e=>setEffort(Number(e.target.value))}/></label><button type="button" data-lab-combine-intents style={button} onClick={combineIntents}>Superposer regard, clignement et effort</button><p style={{fontSize:13,lineHeight:1.5,color:"#b7c8b7"}}>Déclenche un growl ou un rugissement, puis superpose les intentions : regard à droite, clignement et effort à 80 %. La voix garde son horloge. Remets l’effort à zéro pour observer le retour respiratoire.</p></>}
        {(tab==="face"||tab==="lenses")&&<><label style={field}>Biomask<select data-lab-mask style={button} value={maskId} onChange={e=>changeMask(e.target.value,controlsRef.current.worn)}>{REFERENCE_BIOMASKS_V62.map(mask=><option key={mask.id} value={mask.id}>{mask.label}</option>)}</select></label><div style={{display:"flex",flexWrap:"wrap",gap:8}}><button type="button" data-lab-mask-toggle style={button} onClick={toggleMask}>{worn?"Retirer":"Porter"} le biomask</button><button type="button" data-lab-flash disabled={!worn||!yautjaMaskHasLensesV267(maskId)} style={button} onClick={()=>flash()}>Flash lentilles</button>{tab==="lenses"&&<button type="button" data-lab-scan-flash disabled={!worn||!yautjaMaskHasLensesV267(maskId)||!automaticFlash} style={button} onClick={()=>flash("scan")}>Impulsion de scan</button>}</div>{tab==="lenses"&&<label><input data-lab-auto-flash type="checkbox" checked={automaticFlash} onChange={e=>setAutomaticFlash(e.target.checked)}/> Flashes automatiques à l’activation et au scan</label>}<label style={field}>Teinte des lentilles<input aria-label="Teinte des lentilles" type="color" value={eyeColor} onChange={e=>setEyeColor(e.target.value)}/></label></>}
        {tab==="cloak"&&<><label style={field}>Profil de la prochaine transition<select data-lab-cloak-profile style={button} value={profile} onChange={e=>setProfile(e.target.value as YautjaCloakStyleV267)}>{Object.entries(YAUTJA_CLOAK_PROFILES_V267).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}</select></label><label style={field}>Décamouflage<select aria-label="Cause de décamouflage" style={button} value={rupture} onChange={e=>setRupture(e.target.value as YautjaCloakRupture)}><option value="manual">Commande manuelle</option><option value="damage">Impact subi</option><option value="water">Contact de l’eau</option><option value="energy">Énergie épuisée</option></select></label><button type="button" data-lab-cloak style={button} onClick={toggleCloak}>{cloaked?"Décamoufler":"Camoufler"}</button><p style={{fontSize:13,lineHeight:1.5,color:"#b7c8b7"}}>La silhouette déforme les lignes du décor. Une inversion repart de la quantité déjà visible. Le profil et la cause restent ceux de la transition engagée ; les sélections suivantes s’appliquent à la prochaine commande.</p></>}
        {tab==="voice"&&<><button type="button" data-lab-breath style={button} onClick={()=>trigger("idle","breath")}>Respiration</button><output aria-live="polite" style={{fontSize:13,color:"#bed7a8"}}>{audioState}</output><p style={{fontSize:13,lineHeight:1.5}}>Le biomask fermé étouffe la voix. La douleur interrompt une vocalisation moins prioritaire. Pause, perte de focus et sortie coupent le canal.</p></>}
        <label><input type="checkbox" checked={markers} onChange={e=>setMarkers(e.target.checked)}/> Afficher les repères</label>
        <label><input type="checkbox" checked={reduced} onChange={e=>setReduced(e.target.checked)}/> Réduire mouvements et flashes</label>
        <label><input type="checkbox" checked={audioEnabled} onChange={e=>{stopVoice();setAudioEnabled(e.target.checked);}}/> Activer la synthèse originale</label>
        <p style={{fontSize:12,color:"#8fa28f",lineHeight:1.5}}>Inspection locale : cet atelier ne modifie pas une campagne. Les réglages persistants sont dans Personnalisation → Lumières.</p>
      </section>
    </div>
  </main>;
}
