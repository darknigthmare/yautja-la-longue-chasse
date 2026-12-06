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
