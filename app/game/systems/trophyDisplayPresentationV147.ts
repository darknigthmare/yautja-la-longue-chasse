export const TROPHY_DISPLAY_MOUNTS_V147 = ["wall", "pedestal", "cradle"] as const;
export type TrophyDisplayMountV147 = typeof TROPHY_DISPLAY_MOUNTS_V147[number];

export interface TrophyDisplayPresentationV147 {
  patina: string;
  support: string;
  lighting: string;
  mount: TrophyDisplayMountV147;
}

export const DEFAULT_TROPHY_DISPLAY_PRESENTATION_V147: Readonly<TrophyDisplayPresentationV147> = Object.freeze({
  patina: "#b7a992",
  support: "#716553",
  lighting: "#c7a473",
  mount: "wall",
});

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export function isTrophyDisplayMountV147(value: unknown): value is TrophyDisplayMountV147 {
  return TROPHY_DISPLAY_MOUNTS_V147.some(mount => mount === value);
}

export function normalizeTrophyDisplayPresentationV147(value: unknown): TrophyDisplayPresentationV147 | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const { patina, support, lighting, mount } = value as Record<string, unknown>;
  if (typeof patina !== "string" || !HEX_COLOR.test(patina) || typeof support !== "string" || !HEX_COLOR.test(support) ||
      typeof lighting !== "string" || !HEX_COLOR.test(lighting) || !isTrophyDisplayMountV147(mount)) return null;
  return { patina: patina.toLowerCase(), support: support.toLowerCase(), lighting: lighting.toLowerCase(), mount };
}

export function sameTrophyDisplayPresentationV147(left: TrophyDisplayPresentationV147, right: TrophyDisplayPresentationV147): boolean {
  return left.patina === right.patina && left.support === right.support && left.lighting === right.lighting && left.mount === right.mount;
}
