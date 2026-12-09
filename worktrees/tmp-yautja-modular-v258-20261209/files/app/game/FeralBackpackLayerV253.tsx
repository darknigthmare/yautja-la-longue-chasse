"use client";

import { useId } from "react";
import DorsalSourceImageV258 from "./DorsalSourceImageV258";
import type { FeralBackpackLayerV253 as Layer } from "./hunterFeralBackpackV253";

/** One torso-owned source behind the ordinary rig layers. The parent owns
 * camera framing, world morphology, cloak opacity and mounted near/far passes. */
export default function FeralBackpackLayerV253({ layer }: { layer: Layer | null }) {
  const instance = useId().replace(/:/g, "");
  if (!layer) return null;
  const m = layer.matrix, clipId = `${instance}-feral-backpack-v253`;
  return <svg aria-hidden="true" data-feral-backpack-v253="backpack"
    data-feral-backpack-source-v253={layer.visual.id} data-feral-backpack-owner-v253={layer.ownerBone}
    data-feral-backpack-matrix-v253={JSON.stringify(m)} viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
    style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.z, pointerEvents: "none" }}>
    <defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse">
      <polygon points={layer.clip.map(point => `${point.x},${point.y}`).join(" ")} />
    </clipPath></defs>
    <g transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} clipPath={`url(#${clipId})`}>
      <DorsalSourceImageV258 key={layer.visual.src} src={layer.visual.src}
        width={layer.visual.width} height={layer.visual.height} />
    </g>
  </svg>;
}
