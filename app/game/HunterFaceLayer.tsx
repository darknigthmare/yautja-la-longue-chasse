"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { HunterAppearance } from "./types";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import { composeYautjaFacialRasterV267 } from "./facialCanvasV267";
import type { YautjaFaceSampleV267 } from "./facialPerformanceV267";
import { clearHuntFacePerformance, sampleHuntFace, setHuntFaceIntent } from "./huntFacePerformance";
import type { YautjaFaceIntentV269 } from "./facialMixerV269";
import { chromaticCanvasSourceV113, prepareChromaticMaterialV113 } from "./hunterChromaticCanvasV113";
import { chromaticsForPieceV146 } from "./hunterPiecesV146";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import { decalCanvasSourceV133 } from "./decalCanvasV133";
import { decorateHunterFaceRaster } from "./hunterFaceDecorations";
import { hunterFaceSampleV264 } from "./hunterFaceAnatomyV264";
import { type UserHunterPaintPartV251 } from "./userHunterPartCanvasV251";
import { paintedUserHunterFaceV264 } from "./userHunterFaceCanvasV264";
import { prepareNativeHunterColorMaterial } from "./hunterNativeColorCanvas";
import { userHunterColorDescriptor } from "./userHunterColors";

interface Props {
  src: string; placement: HunterLayerPlacement; appearance: HunterAppearance; style?: CSSProperties;
  baseFilter?: string; performance?: YautjaFaceSampleV267; intent?: YautjaFaceIntentV269; paused?: boolean;
  maskWorn?: boolean; fallback?: ReactNode;
  part?: UserHunterPaintPartV251 & { readonly id?: string; readonly variantId?: string };
}

/** One painted facial surface for native and modular heads. Animation owns a
 * stable clock: a body pose rerender must not restart its eyelids and mandibles. */
export default function HunterFaceLayer({ src, placement, appearance, style, baseFilter = "none",
  performance: performanceSample, intent, paused = false, maskWorn = false, part, fallback }: Props) {
  const ref = useRef<HTMLCanvasElement>(null), sampleRef = useRef(performanceSample), intentRef = useRef(intent);
  const pausedRef = useRef(paused), maskedRef = useRef(maskWorn);
  useEffect(() => {
    sampleRef.current = performanceSample; intentRef.current = intent; pausedRef.current = paused; maskedRef.current = maskWorn;
  }, [performanceSample, intent, paused, maskWorn]);
  const [readyKey, setReadyKey] = useState("");
  // Only paint data invalidates the bitmap, never transform/style, body phase,
  // appearance-object identity or a caller's fresh placement object.
  const paintKey = JSON.stringify({ bodyMorphId: appearance.bodyMorphId, skinId: appearance.skinId,
    presetId: appearance.presetId, biomaskId: appearance.biomaskId, chromaticsV113: appearance.chromaticsV113,
    piecesV146: appearance.piecesV146, skinPatternIdV146: appearance.skinPatternIdV146,
    marksV146: appearance.marksV146, faceMandiblesIdV180: appearance.faceMandiblesIdV180,
    faceTusksIdV264: appearance.faceTusksIdV264, faceEyesIdV180: appearance.faceEyesIdV180, userVariant: appearance.userVariant });
  const { x, y, width, height } = placement;
  const partKey = part ? JSON.stringify(part) : "";
  const key = JSON.stringify([src, x, y, width, height, paintKey, partKey, baseFilter]);
  const ready = readyKey === key;
  useEffect(() => {
    const canvas = ref.current, context = canvas?.getContext("2d"); if (!canvas || !context) return;
    const look = JSON.parse(paintKey) as HunterAppearance, place = { x, y, width, height };
    const sourcePart = partKey ? JSON.parse(partKey) as Props["part"] : undefined;
    let alive = true, raf = 0, visible = true, lastFrame = -1, lastTime = 0, elapsed = 0;
    const faceOwner = {}, image = new Image(), reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const palette = chromaticsForPieceV146(look, "skin");
    const materials = sourcePart ? prepareNativeHunterColorMaterial(userHunterColorDescriptor(look, sourcePart).chromatics, "skin")
      : prepareChromaticMaterialV113(palette, "skin");
    const render = (time: number) => {
      if (!alive) return;
      if (lastTime && visible && !document.hidden && !pausedRef.current) elapsed += Math.min(.1, (time - lastTime) / 1000);
      lastTime = time;
      if (visible && !document.hidden && image.complete && image.naturalWidth && time - lastFrame > 30) {
        lastFrame = time;
        setHuntFaceIntent(faceOwner, intentRef.current ?? { gaze: null, exertion: 0 });
        const playing = sampleRef.current ?? sampleHuntFace(faceOwner, { morph: look.bodyMorphId, now: elapsed,
          reduceMotion: reduced.matches, paused: pausedRef.current, maskWorn: maskedRef.current });
        const motion = maskedRef.current ? { ...playing, jawOpen: 0, throatCompression: 0,
          mandibles: { upperLeft: 0, upperRight: 0, lowerLeft: 0, lowerRight: 0 } } : playing;
        if (sourcePart) {
          const surface = paintedUserHunterFaceV264(image, sourcePart, look, motion);
          if (!surface) { setReadyKey(""); raf = requestAnimationFrame(render); return; }
          context.clearRect(0, 0, 256, 384); context.filter = "none";
          context.drawImage(surface, 0, 0, 256, 384);
          setReadyKey(key); raf = requestAnimationFrame(render); return;
        }
        const recolored = chromaticCanvasSourceV113(image, palette, "skin", place, baseFilter, pieceZoneColorsV148(look, "skin"));
        const recoloredRig = !!recolored;
        const decal = decalCanvasSourceV133(recolored ?? image, look.chromaticsV113, "face",
          recoloredRig ? undefined : place, recolored ? "none" : baseFilter);
        const painted = decorateHunterFaceRaster(decal ?? recolored ?? image, place, look,
          !!decal || recoloredRig, decal || recolored ? "none" : baseFilter);
        const source = painted ?? decal ?? recolored ?? image, rigSized = !!painted || !!decal || recoloredRig;
        const sample = hunterFaceSampleV264(motion, look);
        const result = composeYautjaFacialRasterV267(source, place, sample, rigSized);
        context.clearRect(0, 0, 256, 384); context.filter = result || rigSized || recolored ? "none" : baseFilter;
        if (result || rigSized) context.drawImage(result ?? source, 0, 0, 256, 384);
        else context.drawImage(source, place.x, place.y, place.width, place.height);
        context.filter = "none"; setReadyKey(key);
      }
      raf = requestAnimationFrame(render);
    };
    image.decoding = "async";
    image.onload = () => { void materials.then(() => { if (alive) raf = requestAnimationFrame(render); }); };
    image.onerror = () => { if (alive) setReadyKey(""); }; image.src = src;
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; }) : null;
    observer?.observe(canvas);
    return () => { alive = false; cancelAnimationFrame(raf); observer?.disconnect(); clearHuntFacePerformance(faceOwner); image.onload = image.onerror = null; };
  }, [src, x, y, width, height, paintKey, partKey, baseFilter, key]);
  return <>
    {!ready && (fallback ?? <span aria-hidden="true" style={{ ...style, position: "absolute", inset: 0,
      backgroundImage: `url("${src}")`, backgroundRepeat: "no-repeat", backgroundSize: `${width / 256 * 100}% ${height / 384 * 100}%`,
      backgroundPosition: `${x / (256 - width) * 100}% ${y / (384 - height) * 100}%`, filter: baseFilter }} />)}
    <span aria-hidden="true" style={{ ...style, opacity: ready ? style?.opacity : 0, pointerEvents: "none" }}>
    <canvas aria-hidden="true" data-hunter-face-surface data-ready={ready} data-face-owner={part?.variantId ?? appearance.bodyMorphId}
      data-rig-slot={ready ? part ? "user-variant-head" : "body-head" : undefined}
      data-face-mandibles={appearance.faceMandiblesIdV180 ?? "natural"} data-face-tusks={appearance.faceTusksIdV264 ?? "natural"}
      ref={ref} width={256} height={384} style={part ? { position: "absolute", left: `${x / 256 * 100}%`, top: `${y / 384 * 100}%`,
        width: `${width / 256 * 100}%`, height: `${height / 384 * 100}%`, pointerEvents: "none" }
        : { position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />
    </span>
  </>;
}
