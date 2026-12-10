"use client";

import { useId } from "react";
import type { HunterOfficialEquipmentLayerV258 } from "./hunterOfficialEquipmentV258";

/** Layers share the actor's opacity, mounted depth passes and final rig frame.
 * The owner supplies decoded readiness/retry and suppresses replaced slots. */
export default function OfficialEquipmentLayersV258({ layers, onLoad, onError }: {
  layers: readonly HunterOfficialEquipmentLayerV258[];
  onLoad?: (src: string) => void;
  onError?: (src: string) => void;
}) {
  const instance = useId().replace(/:/g, "");
  return <>{layers.map(layer => {
    const m = layer.matrix, clipId = `${instance}-${layer.id}`;
    return <svg key={layer.id} aria-hidden="true" data-official-equipment-v258={layer.id}
      data-official-equipment-source-v258={layer.visual.id} data-official-equipment-owner-v258={layer.ownerBone}
      data-official-equipment-face-v258={layer.lidFace} data-official-equipment-matrix-v258={JSON.stringify(m)}
      viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
      // CSS z-index accepts integers only. Keep the fine numeric sort in Canvas;
      // rounding upward places the cuff above its bracer and below later hands.
      style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: Math.ceil(layer.z), pointerEvents: "none" }}>
      <defs><clipPath id={clipId} clipPathUnits="userSpaceOnUse">
        <polygon points={layer.clip.map(point => `${point.x},${point.y}`).join(" ")} />
      </clipPath></defs>
      <g transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} clipPath={`url(#${clipId})`}>
        <image href={layer.visual.src} x={0} y={0} width={layer.visual.width} height={layer.visual.height}
          onLoad={onLoad ? () => onLoad(layer.visual.src) : undefined}
          onError={onError ? () => onError(layer.visual.src) : undefined} />
      </g>
    </svg>;
  })}</>;
}
