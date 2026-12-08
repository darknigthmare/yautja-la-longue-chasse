"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { HunterAppearance } from "./types";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import { composeYautjaFacialRasterV267 } from "./facialCanvasV267";
import { sampleYautjaFaceV267, type YautjaFaceSampleV267 } from "./facialPerformanceV267";
import { chromaticCanvasSourceV113, prepareChromaticMaterialV113 } from "./hunterChromaticCanvasV113";
import { chromaticsForPieceV146 } from "./hunterPiecesV146";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import { decalCanvasSourceV133 } from "./decalCanvasV133";
import { decorateHunterFaceRaster } from "./hunterFaceDecorations";

/** A native head stays one painted surface; cosmetics follow its continuous facial mesh. */
export default function HunterFaceLayer({src,placement,appearance,style,baseFilter="none",performance:performanceSample}:{
  src:string;placement:HunterLayerPlacement;appearance:HunterAppearance;style?:CSSProperties;baseFilter?:string;performance?:YautjaFaceSampleV267;
}){
  const ref=useRef<HTMLCanvasElement>(null),sampleRef=useRef(performanceSample);sampleRef.current=performanceSample;
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const canvas=ref.current,context=canvas?.getContext("2d");if(!canvas||!context)return;
    let alive=true,raf=0,visible=true,lastFrame=-1;setReady(false);
    const image=new Image(),reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const palette=chromaticsForPieceV146(appearance,"skin");void prepareChromaticMaterialV113(palette,"skin");
    const render=(time:number)=>{
      if(!alive)return;
      if(visible&&!document.hidden&&image.complete&&image.naturalWidth&&time-lastFrame>30){
        lastFrame=time;
        const recolored=chromaticCanvasSourceV113(image,palette,"skin",placement,baseFilter,pieceZoneColorsV148(appearance,"skin"));
        const decal=decalCanvasSourceV133(recolored??image,appearance.chromaticsV113,"face",recolored?undefined:placement,recolored?"none":baseFilter);
        const painted=decorateHunterFaceRaster(decal??recolored??image,placement,appearance,!!(decal||recolored),decal||recolored?"none":baseFilter);
        const source=painted??decal??recolored??image,rigSized=!!(painted||decal||recolored);
        const sample=sampleRef.current??sampleYautjaFaceV267({morph:appearance.bodyMorphId,now:time/1000,reduceMotion:reduced.matches});
        const result=composeYautjaFacialRasterV267(source,placement,sample,rigSized);
        context.clearRect(0,0,256,384);context.filter=result||rigSized?"none":baseFilter;
        if(result||rigSized)context.drawImage(result??source,0,0,256,384);else context.drawImage(source,placement.x,placement.y,placement.width,placement.height);
        context.filter="none";setReady(true);
      }
      raf=requestAnimationFrame(render);
    };
    image.decoding="async";image.onload=()=>{if(alive)raf=requestAnimationFrame(render);};image.onerror=()=>{if(alive)setReady(false);};image.src=src;
    const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;}):null;observer?.observe(canvas);
    return()=>{alive=false;cancelAnimationFrame(raf);observer?.disconnect();image.onload=image.onerror=null;};
  },[src,placement,appearance,baseFilter]);
  return <>
    {!ready&&<span aria-hidden="true" style={{...style,position:"absolute",inset:0,backgroundImage:`url("${src}")`,backgroundRepeat:"no-repeat",backgroundSize:`${placement.width/256*100}% ${placement.height/384*100}%`,backgroundPosition:`${placement.x/(256-placement.width)*100}% ${placement.y/(384-placement.height)*100}%`,filter:baseFilter}}/>}
    <canvas aria-hidden="true" data-hunter-face-surface data-ready={ready} ref={ref} width={256} height={384} style={{...style,opacity:ready?style?.opacity:0,pointerEvents:"none"}}/>
  </>;
}
