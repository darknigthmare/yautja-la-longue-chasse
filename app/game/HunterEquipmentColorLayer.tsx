"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { getChromaticMaterialV113, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113";
import { hasZoneColorsV148 } from "./hunterPieceZonesV148";
import { nativeHunterColorCanvasSource, prepareNativeHunterColorMaterial } from "./hunterNativeColorCanvas";
import type { PieceColorsV146 } from "./hunterPiecesV146";
import { userHunterSourceBitmapV1, type UserHunterSourceRectV1 } from "./userHunterSourceRectV1";

type Props = {
  src: string;
  sourceRect?: UserHunterSourceRectV1;
  colors: PieceColorsV146 | null;
  chromatics?: unknown;
  placement: { x: number; y: number; width: number; height: number };
  style: CSSProperties;
  piece: string;
  slot: string;
  base: ReactNode;
};

/** Source-sized repainting preserves long weapons outside the body rectangle. */
export default function HunterEquipmentColorLayer(props: Props) {
  const safe = normalizeHunterChromaticsV113(props.chromatics);
  if (!hasZoneColorsV148(props.colors) && !safe.armorHex && !getChromaticMaterialV113("armor", safe.armorMaterialId)) return props.base;
  const palette = { armorHex: safe.armorHex, armorMaterialId: safe.armorMaterialId };
  const paletteKey = JSON.stringify(palette);
  const key = JSON.stringify([props.src, props.sourceRect, props.colors, paletteKey]);
  return <EquipmentPaint key={key} {...props} paletteKey={paletteKey} />;
}

function EquipmentPaint({ src, sourceRect, colors, placement, style, piece, slot, base, paletteKey }: Props & { paletteKey: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const colorKey = JSON.stringify(colors);
  const sourceRectKey = JSON.stringify(sourceRect ?? null);
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.decoding = "async";
    image.onload = async () => {
      const chromatics = JSON.parse(paletteKey);
      await prepareNativeHunterColorMaterial(chromatics, "armor");
      if (!active || !ref.current) return;
      const rect = JSON.parse(sourceRectKey) as UserHunterSourceRectV1 | null;
      const source = rect ? userHunterSourceBitmapV1(image, rect) : image;
      if (!source) return;
      const painted = nativeHunterColorCanvasSource(source, {
        colors: JSON.parse(colorKey), chromatics, channel: "armor",
      });
      const context = ref.current.getContext("2d");
      if (!painted || !context) return;
      ref.current.width = painted.width;
      ref.current.height = painted.height;
      context.drawImage(painted, 0, 0);
      setReady(true);
    };
    image.src = src;
    return () => { active = false; image.onload = null; };
  }, [src, sourceRectKey, colorKey, paletteKey]);
  return <>
    {!ready && base}
    <span aria-hidden="true" data-equipment-color-piece={piece} data-equipment-color-ready={ready || undefined}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", ...style,
        display: ready ? style.display : "none" }}>
      <canvas ref={ref} data-rig-slot={ready ? slot : undefined} style={{ position: "absolute",
        left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
        width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%` }} />
    </span>
  </>;
}
