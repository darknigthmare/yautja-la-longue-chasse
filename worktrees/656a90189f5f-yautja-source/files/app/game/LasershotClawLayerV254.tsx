"use client";

import { useId } from "react";
import type { LasershotClawLayerV254 as Layer } from "./hunterLasershotClawV254";

/** Source pixels on one replaced hand. The renderer must suppress the previous
 * left hand, glove, skin overlays and mounted-grip replacement together. */
export default function LasershotClawLayerV254({ layer, onError }: { layer: Layer | null; onError?: () => void }) {
  const instance = useId().replace(/:/g, "");
  if (!layer) return null;
  const m = layer.matrix, clipId = `${instance}-lasershot-claw-v254`;
  return <svg aria-hidden="true" data-lasershot-claw-v254={layer.state} data-lasershot-claw-source-v254={layer.visual.id}
    data-lasershot-claw-owner-v254={layer.ownerBone} data-lasershot-claw-side-v254={layer.anatomicalSide}
    data-lasershot-claw-matrix-v254={JSON.stringify(m)} viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
    style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.z, pointerEvents: "none" }}>
    <defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse"><polygon points={layer.clip.map(point => `${point.x},${point.y}`).join(" ")} /></clipPath></defs>
    <g transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} clipPath={`url(#${clipId})`}>
      <image href={layer.visual.src} x={0} y={0} width={layer.visual.width} height={layer.visual.height} onError={onError} />
    </g>
  </svg>;
}
