import type { BoarChestLayerV258 as Layer } from "./hunterBoarChestV258";

export default function BoarChestLayerV258({ layer }: { layer: Layer }) {
  const m = layer.matrix;
  return <svg aria-hidden="true" data-boar-chest-v258={layer.id} data-boar-chest-owner-v258={layer.ownerBone}
    data-boar-chest-matrix-v258={JSON.stringify(m)} viewBox="0 0 256 384" preserveAspectRatio="none" width="100%" height="100%"
    style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.z, pointerEvents: "none" }}>
    <image href={layer.visual.src} x={0} y={0} width={layer.visual.width} height={layer.visual.height}
      transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`} />
  </svg>;
}
