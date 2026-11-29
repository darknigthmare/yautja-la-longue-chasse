/**
 * Three cosmetic channels for a kennel companion. A null colour preserves
 * the paint already in the catalogue sprite. No hunt statistics use them.
 */
export const HOUND_MARKINGS = [
  { id: "none", label: "D’origine" },
  { id: "bands", label: "Bandes" },
  { id: "spots", label: "Mouchetures" },
] as const;

export interface HoundAppearance {
  coat: string | null;
  marking: (typeof HOUND_MARKINGS)[number]["id"];
  harness: string | null;
}

export const DEFAULT_HOUND_APPEARANCE: Readonly<HoundAppearance> = Object.freeze({
  coat: null,
  marking: "none",
  harness: null,
});

function isColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}

export function normalizeHoundAppearance(raw: unknown): HoundAppearance | null {
  if (!raw || typeof raw !== "object") return null;
  const { coat, marking, harness } = raw as Partial<HoundAppearance>;
  if ((coat !== null && !isColor(coat)) || (harness !== null && !isColor(harness))) return null;
  if (marking !== "none" && marking !== "bands" && marking !== "spots") return null;
  return { coat: coat?.toUpperCase() ?? null, marking, harness: harness?.toUpperCase() ?? null };
}

export function hasHoundAppearance(appearance: HoundAppearance): boolean {
  return appearance.coat !== null || appearance.marking !== "none" || appearance.harness !== null;
}
