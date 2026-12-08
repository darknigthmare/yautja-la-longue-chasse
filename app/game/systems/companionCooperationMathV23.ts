/** Combat-safe balance constants; no campaign, save, UI or story imports. */
export const COOPERATION_MASTERIES_V23 = [
  { chapters: 2, minimumXp: 375, bonusDamage: 1 },
  { chapters: 4, minimumXp: 900, bonusDamage: 2 },
  { chapters: 6, minimumXp: 1500, bonusDamage: 3 },
] as const;

/** A scene or corrupted input can never inject extra damage or fractions. */
export function normalizeCooperationBonusV23(raw: unknown): number {
  return typeof raw === "number" && Number.isInteger(raw) &&
    raw >= 0 && raw <= COOPERATION_MASTERIES_V23[2].bonusDamage ? raw : 0;
}
