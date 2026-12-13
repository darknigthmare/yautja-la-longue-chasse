"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PieceColorsV146 } from "./hunterPiecesV146";
import type { HunterChromaticsV113, ChromaticChannelV113 } from "./hunterChromaticsV113";
import { chromaticCanvasDescriptorV113, chromaticCanvasSourceV113, prepareBiomaskTextureV113, prepareDreadMaterialV113, prepareChromaticMaterialV113 } from "./hunterChromaticCanvasV113";
import { hasZoneColorsV148, pieceCanvasSourceV148 } from "./hunterPieceZonesV148";
import { HUNTER_RIG_CANVAS } from "./hunterRig";

type Placement = { x: number; y: number; width: number; height: number };

type Props = {
  src: string;
  colors: PieceColorsV146 | null;
  biomaskPalette?: Pick<HunterChromaticsV113, "maskHex" | "maskMaterialId">;
  dreadChromatics?: HunterChromaticsV113;
  /** Other material channels share the same texture-before-zone composition. */
  materialPalette?: { channel: ChromaticChannelV113; chromatics: unknown };
  placement?: Placement;
  style?: CSSProperties;
  piece?: string;
  base: ReactNode;
  baseFilter?: string;
  slot?: string;
};

export default function PieceZoneLayerV148(props: Props) {
  const { src, colors, placement, base, baseFilter, biomaskPalette, dreadChromatics, materialPalette } = props;
  const material = materialPalette ? chromaticCanvasDescriptorV113(materialPalette.chromatics, materialPalette.channel) : null;
  if (!biomaskPalette?.maskMaterialId && !hasZoneColorsV148(colors) && !material?.color && !material?.texturePath) return base;
  const key = JSON.stringify([src, colors?.primary, colors?.secondary, colors?.accent, colors?.finish,
    biomaskPalette?.maskHex, biomaskPalette?.maskMaterialId, dreadChromatics?.dreadHex, dreadChromatics?.dreadMaterialId,
    materialPalette,
    placement?.x, placement?.y, placement?.width, placement?.height, baseFilter]);
  return <ColoredPlate key={key} {...props} />;
}

const { width, height } = HUNTER_RIG_CANVAS;

function ColoredPlate({ src, colors, biomaskPalette, dreadChromatics, materialPalette, placement, style, piece, base, baseFilter, slot }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const primary = colors?.primary ?? null;
  const secondary = colors?.secondary ?? null;
  const accent = colors?.accent ?? null;
  const finish = colors?.finish;
  const biomask = biomaskPalette !== undefined;
  const maskHex = biomaskPalette?.maskHex ?? null;
  const maskMaterialId = biomaskPalette?.maskMaterialId ?? null;
  const dreadHex = dreadChromatics?.dreadHex ?? null;
  const dreadMaterialId = dreadChromatics?.dreadMaterialId ?? null;
  // A scalar dependency avoids reloading sprites on each animated rig render.
  const materialKey = materialPalette ? JSON.stringify(materialPalette) : null;
  const { x, y, width: plateWidth, height: plateHeight } = placement ?? {};
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let alive = true;
    const mask = { maskHex, maskMaterialId };
    const dreads = { dreadHex, dreadMaterialId };
    const material = materialKey ? JSON.parse(materialKey) as NonNullable<Props["materialPalette"]> : null;
    const textureReady = biomask ? prepareBiomaskTextureV113(mask)
      : dreadMaterialId ? prepareDreadMaterialV113(dreads)
      : material ? prepareChromaticMaterialV113(material.chromatics, material.channel) : null;
    const image = new Image();
    image.decoding = "async";
    image.onload = async () => {
      if (!alive) return;
      try {
        const position = x !== undefined && y !== undefined && plateWidth !== undefined && plateHeight !== undefined
          ? { x, y, width: plateWidth, height: plateHeight } : undefined;
        const zones = { primary, secondary, accent, light: null, finish };
        if (textureReady) await textureReady;
        if (!alive) return;
        const dreadBase = dreadHex || dreadMaterialId
          ? chromaticCanvasSourceV113(image, dreads, "dreads", position, baseFilter)
          : null;
        const plate = biomask
          ? chromaticCanvasSourceV113(image, mask, "biomask", position, baseFilter, zones)
          : material ? chromaticCanvasSourceV113(image, material.chromatics, material.channel, position, baseFilter, zones)
          : pieceCanvasSourceV148(image, zones, position, baseFilter, { dreadBase });
        if (!plate) return;
        context.clearRect(0, 0, width, height);
        context.drawImage(plate, 0, 0);
        setReady(true);
      } catch {
        // The authored image remains visible if the recoloured plate cannot be drawn.
      }
    };
    image.src = src;
    return () => {
      alive = false;
      image.onload = null;
    };
  }, [src, primary, secondary, accent, finish, x, y, plateWidth, plateHeight, baseFilter, biomask, maskHex, maskMaterialId, dreadHex, dreadMaterialId, materialKey]);

  // Both plates contain the source alpha. Showing them together alters the silhouette.
  return <>
    {!ready && base}
    <canvas ref={ref} width={width} height={height} aria-hidden="true" data-piece-zones-v148={piece}
      data-rig-canvas-source-v7={ready && slot ? src : undefined}
      data-biomask-finish-ready={biomask && ready ? true : undefined} data-rig-slot={ready ? slot : undefined} style={{ position: "absolute", inset: 0, width: "100%", height: "100%",
        pointerEvents: "none", ...style, display: ready ? style?.display : "none" }} />
  </>;
}
