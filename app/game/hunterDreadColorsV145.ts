import { hexToRgbV146, type PieceColorsV146 } from "./hunterPiecesV146.ts";
import type { DreadStyleId } from "./types";
import { hunterDreadTextureV264, type HunterDreadTextureV264 } from "./hunterDreadStylesV264.ts";

const WIDTH = 256;
const HEIGHT = 384;
type RowBand = readonly [start: number, end: number];

/** Rows intersecting wraps in the original registered 256×384 dread plates. */
const ROOT_COLLAR: RowBand = [37, 62];
const ORNAMENT_ROWS: Readonly<Record<HunterDreadTextureV264, readonly RowBand[]>> = {
  classic: [],
  ringed: [[60, 73], [78, 90], [95, 107], [112, 123], [128, 139], [143, 153], [155, 166]],
  braided: [[62, 85], [126, 148]],
  veteran: [[69, 97], [109, 139], [145, 175]],
  elder: [[64, 92], [118, 143], [147, 166]],
  temple: [[65, 101], [146, 173]],
  feral: [[60, 175]],
  huntress: [[73, 94], [114, 133], [148, 169]],
};
const TIP_START = 153;
const TIP_BLEND_ROWS = 16;

export function registeredDreadStyleV145(src: string): DreadStyleId | null {
  const match = /\/game\/assets\/v3\/actors\/yautja\/hunter\/dreads\/registered\/([a-z]+)\.webp(?:[?#]|$)/.exec(src);
  const style = match?.[1];
  return style && Object.hasOwn(ORNAMENT_ROWS, style) ? style as DreadStyleId : null;
}

const inBand = (row: number, [start, end]: RowBand) => row >= start && row <= end;

function isOrnament(style: DreadStyleId, row: number, r: number, g: number, b: number): boolean {
  style = hunterDreadTextureV264(style);
  if (inBand(row, ROOT_COLLAR) && r >= 34 && r - b >= 10 && g - b >= 3) return true;
  if (!ORNAMENT_ROWS[style].some(band => inBand(row, band))) return false;
  if (style === "huntress") return r >= 50 && r - g >= 15 && r - b >= 18;
  if (style === "feral") return r >= 84 && r - g >= 13 && r - b >= 26;
  if (style === "elder" || style === "veteran") return r >= 62 && r - g >= 5 && r - b >= 14;
  return r >= 41 && r - g >= 5 && r - b >= 14;
}

function gray(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function shadedColor(value: number, shade: number): number {
  return shade < 0 ? value * (1 + shade) : value + (255 - value) * shade;
}

/** Classify the original art before applying any material or legacy tint.
 * Unpainted ornaments keep their source colours and the whole plate keeps its alpha. */
export function recolorDreadPlateV145(
  style: DreadStyleId, authored: Uint8ClampedArray, graded: Uint8ClampedArray,
  colors: PieceColorsV146, finishContrast: number,
): Uint8ClampedArray {
  const result = new Uint8ClampedArray(graded);
  if (authored.length !== WIDTH * HEIGHT * 4 || graded.length !== authored.length) return result;
  const pigment = [colors.primary, colors.secondary, colors.accent].map(hex => hex ? hexToRgbV146(hex) : null);
  const zones = new Uint8Array(WIDTH * HEIGHT);
  const luminosity = [0, 0, 0];
  const counts = [0, 0, 0];
  for (let pixel = 0; pixel < zones.length; pixel++) {
    const index = pixel * 4;
    if (!authored[index + 3]) continue;
    const row = Math.floor(pixel / WIDTH);
    const ornament = isOrnament(style, row, authored[index], authored[index + 1], authored[index + 2]);
    const zone = ornament ? 2 : row >= TIP_START ? 1 : 0;
    const base = ornament ? authored : graded;
    zones[pixel] = zone;
    result.set(base.subarray(index, index + 3), index);
    result[index + 3] = authored[index + 3];
    luminosity[zone] += gray(base[index], base[index + 1], base[index + 2]);
    counts[zone]++;
  }
  const midtones = luminosity.map((total, zone) => counts[zone] ? total / counts[zone] : 0);

  for (let pixel = 0; pixel < zones.length; pixel++) {
    const index = pixel * 4;
    if (!authored[index + 3]) continue;
    const zone = zones[pixel];
    const rgb = pigment[zone];
    const fibre = zone === 1 ? pigment[0] : null;
    if (!rgb && !fibre) continue;
    const gradient = zone === 1 ? Math.min(1, (Math.floor(pixel / WIDTH) - TIP_START + 1) / TIP_BLEND_ROWS) : 1;
    const strength = (gray(result[index], result[index + 1], result[index + 2]) - midtones[zone]) / 145;
    const shade = Math.max(-0.65, Math.min(0.58, strength * finishContrast));
    for (let channel = 0; channel < 3; channel++) {
      const original = result[index + channel];
      const start = fibre ? shadedColor(fibre[channel], shade) : original;
      const target = rgb ? shadedColor(rgb[channel], shade) : start;
      result[index + channel] = start + (target - start) * gradient;
    }
  }
  return result;
}
