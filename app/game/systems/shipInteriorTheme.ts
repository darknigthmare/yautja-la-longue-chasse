import { flagshipHull, type FlagshipHullSpec } from "./flagshipHulls.ts";

/** Ambiance visuelle commune aux salles d'une coque, sans données de navigation. */
export type ShipInteriorTheme = Readonly<{
  theme: FlagshipHullSpec["interior"]["theme"];
  light: string;
  palette: FlagshipHullSpec["palette"];
  displays: FlagshipHullSpec["cockpit"]["displays"];
}>;

/**
 * Projette la fiche de chasse sur le décor. La palette et les teintes des
 * écrans sont déjà gelées par le catalogue. Sans fiche, null conserve le
 * rendu d'origine plutôt que d'appliquer la coque classique par défaut.
 */
export function interiorThemeFor(hullId?: string | null): ShipInteriorTheme | null {
  const hull = hullId ? flagshipHull(hullId) : null;
  if (!hull) return null;
  const { theme, light } = hull.interior;
  return Object.freeze({ theme, light, palette: hull.palette, displays: hull.cockpit.displays });
}
