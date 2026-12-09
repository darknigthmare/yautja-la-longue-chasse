"use client";

import { useId } from "react";
import type { WristComputerLayerV254 as Layer } from "./hunterWristComputerV254";

/** The containing hunter owns visibility passes, cloak alpha and framing. */
export function WristComputerLayerV254({ layer }: { layer: Layer }) {
  const instance = useId().replace(/:/g, ""), clipId = `${instance}-wrist-computer-v254`;
  const m = layer.matrix;
  return <svg aria-hidden="true" data-wrist-computer-v254={layer.profileId}
    data-wrist-computer-part-v254={layer.part} data-wrist-computer-owner-v254={layer.ownerBone}
    data-wrist-computer-source-v254={layer.visual.id} data-wrist-computer-art-v254={layer.visual.artStatus}
    data-wrist-computer-matrix-v254={JSON.stringify(m)} viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
    style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.z, pointerEvents: "none" }}>
    <defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse">
      <polygon points={layer.clip.map(point => `${point.x},${point.y}`).join(" ")} />
    </clipPath></defs>
    <g transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} clipPath={`url(#${clipId})`}>
      <image href={layer.visual.src} x={0} y={0} width={layer.visual.width} height={layer.visual.height} />
    </g>
  </svg>;
}

export default WristComputerLayerV254;
