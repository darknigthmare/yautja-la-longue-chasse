import { useId, type CSSProperties } from "react";
import type { HunterAppearance } from "./types";
import {
  markColorV146, markLayerV146, markStrokesV146, type MarkAnchorV146,
} from "./hunterMarksArtV146";
import type { HunterMarkIdV146 } from "./systems/hunterCustomizationV146";
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint } from "./hunterSkinPatterns";

type Placement = { x: number; y: number; width: number; height: number };

/** V146 skin pattern, masked to one skin layer of the 256x384 rig. */
export function SkinPatternSurfaceV146({ appearance, maskPath, style, placement }: {
  appearance?: Partial<Pick<HunterAppearance, "skinPatternIdV146" | "piecesV146">>;
  maskPath: string;
  style?: CSSProperties;
  placement?: Placement;
}) {
  const instance = useId();
  const pattern = appearance?.skinPatternIdV146;
  if (!pattern) return null;
  const paint = skinPatternPaint(pattern, appearance?.piecesV146?.["skin-pattern"]);
  const patternId = `${instance}-skin-tile`;
  const maskId = `${instance}-skin-alpha`;
  const { x, y, width, height } = placement ?? { x: 0, y: 0, width: 256, height: 384 };

  return <svg aria-hidden="true" data-skin-pattern-v146={pattern} viewBox="0 0 256 384"
    preserveAspectRatio="none"
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none",
      mixBlendMode: "multiply", opacity: SKIN_PATTERN_OPACITY, ...style }}>
    <defs>
      <pattern id={patternId} patternUnits="userSpaceOnUse" width={SKIN_PATTERN_TILE_SIZE} height={SKIN_PATTERN_TILE_SIZE}>
        {paint.map(path => <path key={path.path} d={path.path}
          fill={path.strokeWidth ? "none" : path.color}
          stroke={path.strokeWidth ? path.color : undefined} strokeWidth={path.strokeWidth} />)}
      </pattern>
      <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={256} height={384} style={{ maskType: "alpha" }}>
        <image href={maskPath} x={x} y={y} width={width} height={height} preserveAspectRatio="none" />
      </mask>
    </defs>
    <rect width={256} height={384} fill={`url(#${patternId})`} mask={`url(#${maskId})`} />
  </svg>;
}

/** V146 earned marks shown by the player, in head-bone source space. */
export function HunterMarksOverlayV146({ appearance, layer, anchor, style }: {
  appearance?: Partial<Pick<HunterAppearance, "marksV146">>;
  layer: "biomask" | "skin";
  anchor: MarkAnchorV146;
  style?: CSSProperties;
}) {
  const marks = Object.entries(appearance?.marksV146 ?? {}) as [HunterMarkIdV146, { color: string | null }][];
  const shown = marks.filter(([id]) => markLayerV146(id) === layer);
  if (!shown.length) return null;
  return <svg aria-hidden="true" data-hunter-marks-v146={layer} viewBox="0 0 256 384"
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "visible", ...style }}>
    {shown.flatMap(([id, value]) => markStrokesV146(id, anchor).map((stroke, index) => {
      const color = markColorV146(id, value.color);
      return <path key={id + index} d={stroke.d} fill={stroke.fill ? color : "none"}
        stroke={stroke.fill ? "none" : color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" opacity={.9} />;
    }))}
  </svg>;
}
