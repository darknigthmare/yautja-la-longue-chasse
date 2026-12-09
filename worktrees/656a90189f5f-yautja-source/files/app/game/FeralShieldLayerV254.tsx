"use client";

import { useId } from "react";
import type { FeralShieldLayerV254 as Layer } from "./hunterFeralShieldV254";

/** One source state on the same anatomical left arm; parent owns pose, resource
 * state, morphology, camera, near/far/grip passes and cloak opacity. */
export default function FeralShieldLayerV254({ layer, onError }: { layer: Layer | null; onError?: () => void }) {
  const instance = useId().replace(/:/g, "");
  if (!layer) return null;
  const m = layer.matrix, clipId = `${instance}-feral-shield-v254`;
  return <svg aria-hidden="true" data-feral-shield-v254={layer.state} data-feral-shield-source-v254={layer.visual.id}
    data-feral-shield-owner-v254={layer.ownerBone} data-feral-shield-side-v254={layer.anatomicalSide}
    data-feral-shield-matrix-v254={JSON.stringify(m)} viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
    style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.z, pointerEvents: "none" }}>
    <defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse"><polygon points={layer.clip.map(point => `${point.x},${point.y}`).join(" ")} /></clipPath></defs>
    <g transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} clipPath={`url(#${clipId})`}>
      <image href={layer.visual.src} x={0} y={0} width={layer.visual.width} height={layer.visual.height} onError={onError} />
    </g>
  </svg>;
}
