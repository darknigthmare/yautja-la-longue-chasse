"use client";

import { useId } from "react";
import DorsalSourceImageV258 from "./DorsalSourceImageV258";
import type { GoldenAngelScabbardAssemblyV252 } from "./hunterGoldenAngelScabbardV252";

/** Insert inside the 256×384 rig/camera, so framing and world morphology affect the whole assembly. */
export default function GoldenAngelScabbardLayersV252({ assembly }: { assembly: GoldenAngelScabbardAssemblyV252 | null }) {
  const instance = useId().replace(/:/g, "");
  if (!assembly) return null;
  return <>{assembly.layers.map(layer => {
    const m = layer.matrix, clipId = `${instance}-${layer.id}`;
    return <svg key={layer.id} aria-hidden="true" data-scabbard-layer-v252={layer.role}
      data-scabbard-state-v252={assembly.state} data-scabbard-source-v252={layer.visual.id}
      data-scabbard-owner-v252={layer.ownerBone} data-scabbard-matrix-v252={JSON.stringify(m)}
      viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
      style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.z, pointerEvents: "none" }}>
      <defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse">
        <polygon points={layer.clip.map(point => `${point.x},${point.y}`).join(" ")} />
      </clipPath></defs>
      <g transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} clipPath={`url(#${clipId})`}>
        <DorsalSourceImageV258 key={layer.visual.src} src={layer.visual.src}
          width={layer.visual.width} height={layer.visual.height} />
      </g>
    </svg>;
  })}</>;
}
