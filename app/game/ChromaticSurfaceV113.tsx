import type { CSSProperties, ReactNode } from "react";
import type { HunterAppearance } from "./types";
import type { ChromaticChannelV113 } from "./hunterChromaticsV113";
import { chromaticOverlayStyleV113, normalizeHunterChromaticsV113 } from "./hunterChromaticsV113";
import { chromaticsForPieceV146, type HunterPieceIdV146 } from "./hunterPiecesV146";
import { biomaskZoneColorsV148, hasZoneColorsV148, pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import PieceZoneLayerV148 from "./PieceZoneLayerV148";

/** Pigment and material rendering in the registered 256x384 rig frame. */
export default function ChromaticSurfaceV113({
  appearance, channel, maskPath, style, placement, piece, base, baseFilter, slot, zoneStyle = style, materialInRigFrame = false,
}: {
  appearance?: Pick<HunterAppearance, "chromaticsV113"> & Partial<Pick<HunterAppearance, "piecesV146" | "skinId">>;
  /** V146: per-piece colour for this layer (falls back to the channel colour). */
  piece?: HunterPieceIdV146 | null;
  channel: ChromaticChannelV113;
  maskPath: string;
  style?: CSSProperties;
  base: ReactNode;
  baseFilter?: string;
  slot?: string;
  zoneStyle?: CSSProperties;
  placement?: { x: number; y: number; width: number; height: number };
  /** A fitted crop retains the full-canvas material scale used by Canvas. */
  materialInRigFrame?: boolean;
}) {
  const mask = channel === "biomask" ? normalizeHunterChromaticsV113(appearance?.chromaticsV113) : null;
  const zoneColors = mask && appearance ? biomaskZoneColorsV148(appearance, mask.maskHex) : pieceZoneColorsV148(appearance, piece);
  // Keep the preview's decorative shadow outside the painted source alpha.
  if (mask && (mask.maskMaterialId || hasZoneColorsV148(zoneColors))) return <PieceZoneLayerV148
    src={maskPath} colors={zoneColors} biomaskPalette={mask} placement={placement}
    piece={piece ?? undefined} style={{ ...zoneStyle, filter: baseFilter ?? zoneStyle?.filter }}
    base={base} slot={slot} />;
  if (!mask && zoneColors) return <PieceZoneLayerV148 src={maskPath} colors={zoneColors} placement={placement}
    piece={piece ?? undefined} style={zoneStyle} base={base} baseFilter={baseFilter} slot={slot}
    materialPalette={channel !== "dreads" ? { channel, chromatics: piece && appearance ? chromaticsForPieceV146(appearance, piece) : appearance?.chromaticsV113 } : undefined}
    dreadChromatics={piece === "dreads" ? appearance?.chromaticsV113 : undefined} />;
  const chromatics = mask ?? (piece && appearance ? chromaticsForPieceV146(appearance, piece) : appearance?.chromaticsV113);
  const chromatic = chromaticOverlayStyleV113(chromatics, channel, maskPath);
  if (!chromatic) return base;
  const layer = chromatic as CSSProperties;
  if (placement && materialInRigFrame) return <>{base}<span aria-hidden="true" data-chromatic-channel={channel}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...style, pointerEvents: "none" }}>
    <span data-chromatic-crop-mask style={{ ...layer, inset: "auto", backgroundColor: undefined, backgroundImage: undefined,
      left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
      width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%`,
    }}><span data-chromatic-rig-material style={{ ...layer, inset: "auto", maskImage: "none", WebkitMaskImage: "none", opacity: 1, mixBlendMode: "normal",
      left: `${-placement.x / placement.width * 100}%`, top: `${-placement.y / placement.height * 100}%`,
      width: `${256 / placement.width * 100}%`, height: `${384 / placement.height * 100}%`,
    }} /></span>
  </span></>;
  if (placement) return <>{base}<span aria-hidden="true" data-chromatic-channel={channel}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...style, pointerEvents: "none" }}>
    <span style={{ ...layer, inset: "auto",
      left: String(placement.x / 256 * 100) + "%",
      top: String(placement.y / 384 * 100) + "%",
      width: String(placement.width / 256 * 100) + "%",
      height: String(placement.height / 384 * 100) + "%",
    }} />
  </span></>;
  return <>{base}<span aria-hidden="true" data-chromatic-channel={channel}
    style={{ ...layer, ...style, pointerEvents: "none" }} /></>;
}
