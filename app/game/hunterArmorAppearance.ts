/** Registered armor silhouettes available independently of the equipped armor. */
export const HUNTER_ARMOR_PLATE_OPTIONS = {
  chest: [
    { id: "chest-classic", label: "Classique" },
    { id: "chest-city", label: "City Hunter" },
    { id: "chest-avp", label: "AvP" },
    { id: "chest-super", label: "Super Predator" },
  ],
  shoulder: [
    { id: "shoulder-classic", label: "Classique" },
    { id: "shoulder-avp", label: "AvP" },
    { id: "shoulder-super", label: "Super Predator" },
    { id: "shoulder-feral", label: "Feral" },
  ],
} as const;

export type HunterArmorPlateSlot = keyof typeof HUNTER_ARMOR_PLATE_OPTIONS;
export type HunterArmorPlateStyles = Partial<{
  [Slot in HunterArmorPlateSlot]: (typeof HUNTER_ARMOR_PLATE_OPTIONS)[Slot][number]["id"];
}>;

export function normalizeHunterArmorPlateStyles(source: unknown): HunterArmorPlateStyles | undefined {
  if (!source || typeof source !== "object" || Array.isArray(source)) return undefined;
  const raw = source as Record<string, unknown>;
  const chest = HUNTER_ARMOR_PLATE_OPTIONS.chest.find(plate => plate.id === raw.chest)?.id;
  const shoulder = HUNTER_ARMOR_PLATE_OPTIONS.shoulder.find(plate => plate.id === raw.shoulder)?.id;
  if (!chest && !shoulder) return undefined;
  return { ...(chest ? { chest } : {}), ...(shoulder ? { shoulder } : {}) };
}
