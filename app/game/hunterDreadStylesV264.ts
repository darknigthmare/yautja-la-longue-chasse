import type { DreadStyleId } from "./types";

/** The eight authored strand textures stay immutable. Additional arrangements
 * change the scalp distribution, length and density of those same strands. They
 * are original game arrangements inspired by the variety of PHG predlocks. */
export type HunterDreadTextureV264 = "classic" | "ringed" | "braided" | "veteran" | "elder" | "temple" | "feral" | "huntress";
export const HUNTER_DREAD_ARRANGEMENTS_V264 = [
  { id: "thick", label: "Mèches épaisses", detail: "Volume dense inspiré des predlocks Tank ; agencement du clan", texture: "veteran" },
  { id: "thin", label: "Mèches fines", detail: "Onze mèches fines, souples et séparées", texture: "classic" },
  { id: "swept", label: "Rejetées en arrière", detail: "Nuque dégagée et mèches longues rabattues vers le dos", texture: "braided" },
  { id: "crest", label: "Couronne courte", detail: "Cinq mèches compactes autour de la couronne", texture: "temple" },
] as const;

export function hunterDreadTextureV264(style: DreadStyleId): HunterDreadTextureV264 {
  return HUNTER_DREAD_ARRANGEMENTS_V264.find(row => row.id === style)?.texture
    ?? style as HunterDreadTextureV264;
}

export interface HunterDreadStrandV264 { x: number; y: number; rest: number; scale: number }

/** Rest positions are in head-local coordinates; the existing damped springs,
 * collision projection and posed head transform remain responsible for motion. */
export function hunterDreadRearArrangementV264(style: DreadStyleId,
  baseline: readonly HunterDreadStrandV264[]): readonly HunterDreadStrandV264[] {
  if (style === "thick") return baseline.slice(0, 6).map((strand, i) => ({
    x: strand.x - i * .8, y: strand.y, rest: strand.rest + .05, scale: strand.scale * 1.16,
  }));
  if (style === "thin") return Array.from({ length: 11 }, (_, i) => ({
    x: -8 + i * 1.25, y: Math.abs(i - 5) * 1.6 - 4,
    rest: .04 + i * .018, scale: .54 + Math.sin(i / 10 * Math.PI) * .22,
  }));
  if (style === "swept") return baseline.map((strand, i) => ({
    x: strand.x - 3, y: strand.y - 2, rest: .35 + i * .035, scale: strand.scale * 1.08,
  }));
  if (style === "crest") return baseline.slice(0, 5).map((strand, i) => ({
    x: strand.x + 1, y: strand.y - 6, rest: .48 + i * .09, scale: .42 + i * .035,
  }));
  return baseline;
}

export function hunterDreadSideArrangementV264(style: DreadStyleId,
  baseline: readonly HunterDreadStrandV264[]): readonly HunterDreadStrandV264[] {
  if (style === "swept" || style === "crest") return baseline.slice(0, 1).map(strand => ({
    ...strand, scale: strand.scale * .68, rest: -.12,
  }));
  if (style === "thin") return baseline.map(strand => ({ ...strand, scale: strand.scale * .78 }));
  if (style === "thick") return baseline.map(strand => ({ ...strand, scale: strand.scale * 1.12 }));
  return baseline;
}
