import { normalizeHexV146 } from "./hunterPiecesV146";
import type { SkinPatternIdV146 } from "./systems/hunterCustomizationV146";

export const SKIN_PATTERN_TILE_SIZE = 18;
export const SKIN_PATTERN_OPACITY = 0.5;

export interface SkinPatternColors {
  primary?: string | null;
  secondary?: string | null;
}

interface PatternPath {
  path: string;
  secondary?: boolean;
  strokeWidth?: number;
}

const PATTERN_PATHS: Readonly<Record<SkinPatternIdV146, readonly PatternPath[]>> = {
  spots: [
    { path: "M2.4 5a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0Z" },
    { path: "M11.2 12a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0Z", secondary: true },
  ],
  stripes: [
    { path: "M3 0L1 18", strokeWidth: 2 },
    { path: "M11 0L9 18", strokeWidth: 1, secondary: true },
  ],
  marbled: [
    { path: "M2.61 5.60A5 2.5 28.65 1 0 11.39 10.40A5 2.5 28.65 1 0 2.61 5.60Z" },
    { path: "M12.09 3.59A2 3.5-17.19 1 0 15.91 2.41A2 3.5-17.19 1 0 12.09 3.59Z", secondary: true },
  ],
  scales: [
    { path: "M0 9a4.5 4.5 0 0 1 9 0m0 0a4.5 4.5 0 0 1 9 0M4.5 18a4.5 4.5 0 0 1 9 0M-4.5 18a4.5 4.5 0 0 1 9 0m9 0a4.5 4.5 0 0 1 9 0", strokeWidth: 1 },
  ],
  bands: [
    { path: "M0 2H18V3.6H0Z" },
    { path: "M0 10H18V11H0Z", secondary: true },
  ],
};

export function skinPatternPaint(
  pattern: SkinPatternIdV146,
  colors?: SkinPatternColors,
): readonly { path: string; color: string; strokeWidth?: number }[] {
  const primary = normalizeHexV146(colors?.primary);
  const first = primary ?? "#2d241d";
  const second = normalizeHexV146(colors?.secondary) ?? primary ?? "#4a3a2c";
  return PATTERN_PATHS[pattern].map(({ path, secondary, strokeWidth }) => ({
    path,
    color: secondary ? second : first,
    strokeWidth,
  }));
}
