/**
 * Three cosmetic channels for a companion or mount. A null colour preserves
 * the paint already in the catalogue sprite. No hunt statistics use them.
 */
export const ANIMAL_MARKINGS = [
  { id: "none", label: "D’origine" },
  { id: "bands", label: "Bandes" },
  { id: "spots", label: "Mouchetures" },
] as const;

export interface AnimalAppearance {
  coat: string | null;
  marking: (typeof ANIMAL_MARKINGS)[number]["id"];
  harness: string | null;
  /** Optional visual pack for terrestrial mounted riding. Species and statistics remain in the mount ledger. */
  ridingVisual?: "series02-rhino-rider" | "series02-biomech-rider";
}

/**
 * V1 presets are cosmetic pigments only. Not a DNA mutation, breed change or
 * training/stat modifier; the unchanged appearance contract keeps old saves.
 */
export const ANIMAL_PIGMENT_PALETTES_V1: readonly { id: string; label: string; appearance: AnimalAppearance }[] = [
  { id: "original", label: "Robe d'origine", appearance: { coat: null, marking: "none", harness: null } },
  { id: "forest", label: "Forêt", appearance: { coat: "#47624C", marking: "bands", harness: "#98845D" } },
  { id: "night", label: "Nuit", appearance: { coat: "#384655", marking: "spots", harness: "#647886" } },
  { id: "ember", label: "Cendres", appearance: { coat: "#905D47", marking: "bands", harness: "#B49A70" } },
  { id: "snow", label: "Glacier", appearance: { coat: "#A1B5BF", marking: "spots", harness: "#607D91" } },
  { id: "desert", label: "Dunes", appearance: { coat: "#A17D4A", marking: "none", harness: "#6E5542" } },
  { id: "bioluminescent", label: "Sombre bioluminescent", appearance: { coat: "#516C70", marking: "spots", harness: "#72B9AD" } },
] as const;

export const DEFAULT_ANIMAL_APPEARANCE: Readonly<AnimalAppearance> = Object.freeze({
  coat: null,
  marking: "none",
  harness: null,
});

function isColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}

export function normalizeAnimalAppearance(raw: unknown): AnimalAppearance | null {
  if (!raw || typeof raw !== "object") return null;
  const { coat, marking, harness, ridingVisual } = raw as Partial<AnimalAppearance>;
  if ((coat !== null && !isColor(coat)) || (harness !== null && !isColor(harness))) return null;
  if (marking !== "none" && marking !== "bands" && marking !== "spots") return null;
  if (ridingVisual !== undefined && ridingVisual !== "series02-rhino-rider" && ridingVisual !== "series02-biomech-rider") return null;
  return { coat: coat?.toUpperCase() ?? null, marking, harness: harness?.toUpperCase() ?? null,
    ...(ridingVisual ? { ridingVisual } : {}) };
}

export function hasAnimalAppearance(appearance: AnimalAppearance): boolean {
  return appearance.coat !== null || appearance.marking !== "none" || appearance.harness !== null || appearance.ridingVisual !== undefined;
}
