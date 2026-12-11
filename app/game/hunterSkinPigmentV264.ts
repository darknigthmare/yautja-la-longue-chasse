import type { PieceColorsV146 } from "./hunterPiecesV146";
import type { AutoZoneStatsV148 } from "./hunterPieceZonesV148";

/** Fixed skin transfer curve: a source pixel shared by two overlapping crops
 * must receive exactly the same RGB. Per-cutout median normalization made a
 * pale head and dark torso even when both were extracted from the same image. */
export const HUNTER_SKIN_ZONE_STATS_V264: AutoZoneStatsV148 = Object.freeze({
  darkEdge: .25, brightEdge: .76, medians: [.13, .50, .87] as const, opaquePixels: 1,
});

/** One pigment palette across the head, neck and every body cutout. Sources
 * keep their shading, but their dark/light zones no longer retain unrelated
 * source hues when the player changes the shared skin pigment. */
export function hunterSkinPigmentZonesV264(primary: string): Pick<PieceColorsV146,"primary"|"secondary"|"accent"> {
  const rgb = [1,3,5].map(index => parseInt(primary.slice(index,index+2),16));
  const hex = (values:number[]) => `#${values.map(value=>Math.round(Math.min(255,Math.max(0,value))).toString(16).padStart(2,"0")).join("")}`;
  return { primary, secondary: hex(rgb.map(value=>value*.43)), accent: hex(rgb.map(value=>value+(245-value)*.23)) };
}
