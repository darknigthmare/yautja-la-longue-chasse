"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { hunterMaskEyePolygons } from "./hunterMaskEyes";
import { normalizeYautjaEffectsPreferences, yautjaMaskFlashV267 } from "./biomaskStealthEffectsV267";
import type { HunterAppearance } from "./types";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";
export default function HunterMaskEyeOverlay({appearance,placement,style,aiming=false}:{appearance:HunterAppearance;placement:HunterLayerPlacement;style?:CSSProperties;aiming?:boolean}){
  const ref=useRef<SVGSVGElement>(null);
  const points=hunterMaskEyePolygons(appearance.biomaskId,placement);
  useEffect(()=>{
    const svg=ref.current;if(!svg)return;let raf=0;const at=performance.now()/1000,reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const prefs=normalizeYautjaEffectsPreferences(appearance.effectsV267);
    const paint=()=>{const now=performance.now()/1000;
      svg.style.opacity=String(yautjaMaskFlashV267({maskId:appearance.biomaskId,now,firedAt:prefs.automaticEyeFlash?at:undefined,aiming,automatic:prefs.automaticEyeFlash,intensity:prefs.eyeFlashIntensity,reducedFlashes:reduced}));
      if(now-at<.6)raf=requestAnimationFrame(paint);
    };paint();return()=>cancelAnimationFrame(raf);
  },[appearance.biomaskId,appearance.effectsV267,aiming]);
  if(!points.length)return null;
  return <svg ref={ref} data-hunter-mask-eyes aria-hidden="true" viewBox="0 0 256 384" style={{...style,pointerEvents:"none",overflow:"visible"}}>
    {points.map((lens,i)=><polygon key={i} points={lens.map(p=>`${p.x},${p.y}`).join(" ")} fill={appearance.lightsV146?.lenses??"#ffe0a2"}/>)}
  </svg>;
}
