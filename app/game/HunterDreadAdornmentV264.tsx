"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { HunterAppearance } from "./types";
import type { HunterRigFrame } from "./hunterRig";
import { hunterDreadAdornmentLayersV264 } from "./hunterDreadAdornmentsV264";

export default function HunterDreadAdornmentV264({ appearance, frame, angles }: {
  appearance: HunterAppearance; frame: HunterRigFrame; angles?: readonly number[];
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return <>{hunterDreadAdornmentLayersV264(appearance, frame, angles).filter(layer => layer.src !== failedSrc).map(layer => {
    const m = layer.matrix;
    return <span key={layer.id} aria-hidden="true" data-dread-adornment-v264={appearance.dreadAdornmentIdV180}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none",
        transformOrigin: "0 0", zIndex: layer.z,
        transform: `translate(${m.e / 256 * 100}%,${m.f / 384 * 100}%) matrix(${m.a},${m.b},${m.c},${m.d},0,0)` }}>
      <img src={layer.src} alt="" draggable={false} onError={() => setFailedSrc(layer.src)} style={{
        position: "absolute", left: `${layer.x / 256 * 100}%`, top: `${layer.y / 384 * 100}%`,
        width: `${layer.width / 256 * 100}%`, height: `${layer.height / 384 * 100}%`, objectFit: "contain",
      }} />
    </span>;
  })}</>;
}
