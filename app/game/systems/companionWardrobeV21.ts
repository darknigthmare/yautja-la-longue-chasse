import type { ArmorTintId, DreadStyleId, DreadTintId, HunterAppearance, LaserColorId } from "../types";
import { isAcolyteCandidateV1 } from "./acolyteProfilesV1";
import { isNativeApprenticeV3 } from "./apprenticeNativeV3";
import { isRareHuntCompanionV1 } from "./rareHuntCompanionsV1";
import { knownYoungBloodProfileV1 } from "./knownYoungBloodCompanionsV1";
import { applyCompanionArmorDyesV22, normalizeCompanionArmorDyesV22,
  sameCompanionArmorDyesV22, type CompanionArmorDyesV22 } from "./companionArmorDyesV22";
import { applyCompanionArmorDetailsV23, normalizeCompanionArmorDetailsV23,
  sameCompanionArmorDetailsV23, type CompanionArmorDetailsV23 } from "./companionArmorDetailsV23";

/** V21 — Personal appearance of original, genuinely recruited Yautja allies.
 * These are existing-rig pigments and dread arrangements, NOT new body parts,
 * biomasks, weapons, DNA mutations, boosts, a rank or a recruitment ticket.
 * Known film guests remain source locked; new original heirs remain independent.
 */
export const WARDROBE_DREAD_STYLES_V21 = ["classic", "ringed", "braided", "veteran", "elder", "temple", "feral", "huntress"] as const satisfies readonly DreadStyleId[];
export const WARDROBE_DREAD_TINTS_V21 = ["obsidian", "umber", "ashen"] as const satisfies readonly DreadTintId[];
export const WARDROBE_ARMOR_TINTS_V21 = ["bronze", "gunmetal", "obsidian"] as const satisfies readonly ArmorTintId[];
export const WARDROBE_LASER_TINTS_V21 = ["amber", "cyan", "crimson", "violet", "electric"] as const satisfies readonly LaserColorId[];

export interface CompanionWardrobeStyleV21 {
  dreadStyleId: typeof WARDROBE_DREAD_STYLES_V21[number];
  dreadTintId: typeof WARDROBE_DREAD_TINTS_V21[number];
  armorTintId: typeof WARDROBE_ARMOR_TINTS_V21[number];
  laserColorId: typeof WARDROBE_LASER_TINTS_V21[number];
  /** V22: optional dyes of already owned/rendered armor plates. No new gear. */
  plateColorsV22?: CompanionArmorDyesV22;
  /** V23: secondary straps, engravings and polished/matte finish on real plates. */
  plateDetailsV23?: CompanionArmorDetailsV23;
}
export interface CompanionWardrobeRecordV21 { id: string; style: CompanionWardrobeStyleV21 }
/** Four original clan display recipes, not items or Enforcer/Bad Blood status. */
export const COMPANION_WARDROBE_PRESETS_V21: readonly {
  id:string; label:string; style:CompanionWardrobeStyleV21;
}[] = [
  { id:"clan-bronze", label:"Bronze du clan", style:{
    dreadStyleId:"classic", dreadTintId:"umber", armorTintId:"bronze", laserColorId:"amber",
  } },
  { id:"shadow-hunter", label:"Traque nocturne", style:{
    dreadStyleId:"ringed", dreadTintId:"obsidian", armorTintId:"gunmetal", laserColorId:"cyan",
  } },
  { id:"cinder-forge", label:"Cendres des Forges", style:{
    dreadStyleId:"braided", dreadTintId:"ashen", armorTintId:"obsidian", laserColorId:"violet",
  } },
  { id:"desert-path", label:"Rites des dunes", style:{
    dreadStyleId:"veteran", dreadTintId:"umber", armorTintId:"bronze", laserColorId:"electric",
  } },
];


const pureRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
  Reflect.ownKeys(value).every(key => typeof key === "string" &&
    Object.getOwnPropertyDescriptor(value, key)?.enumerable &&
    "value" in Object.getOwnPropertyDescriptor(value, key)!);
const exact = (obj: Record<string, unknown>, fields: readonly string[]) =>
  Reflect.ownKeys(obj).length === fields.length && fields.every(field => Object.hasOwn(obj, field));

export const isOriginalYautjaWardrobeEligibleV21 = (id: unknown): id is string =>
  typeof id === "string" && (isAcolyteCandidateV1(id) || isNativeApprenticeV3(id) || isRareHuntCompanionV1(id) ||
    !!knownYoungBloodProfileV1(id)?.sourceStatus.startsWith("original"));

export function normalizeCompanionWardrobeStyleV21(value: unknown): CompanionWardrobeStyleV21 | null {
  const hasPlateColors=pureRecord(value) && Object.hasOwn(value,"plateColorsV22");
  const hasPlateDetails=pureRecord(value) && Object.hasOwn(value,"plateDetailsV23");
  if (!pureRecord(value) ||
    !exact(value, ["dreadStyleId", "dreadTintId", "armorTintId", "laserColorId",
      ...(hasPlateColors?["plateColorsV22"]:[]),
      ...(hasPlateDetails?["plateDetailsV23"]:[])]) ||
    !(WARDROBE_DREAD_STYLES_V21 as readonly unknown[]).includes(value.dreadStyleId) ||
    !(WARDROBE_DREAD_TINTS_V21 as readonly unknown[]).includes(value.dreadTintId) ||
    !(WARDROBE_ARMOR_TINTS_V21 as readonly unknown[]).includes(value.armorTintId) ||
    !(WARDROBE_LASER_TINTS_V21 as readonly unknown[]).includes(value.laserColorId)) return null;
  const plateColorsV22=hasPlateColors ? normalizeCompanionArmorDyesV22(value.plateColorsV22) : null;
  const plateDetailsV23=hasPlateDetails ? normalizeCompanionArmorDetailsV23(value.plateDetailsV23) : null;
  if ((hasPlateColors && !plateColorsV22) || (hasPlateDetails && !plateDetailsV23)) return null;
  return { dreadStyleId:value.dreadStyleId as CompanionWardrobeStyleV21["dreadStyleId"],
    dreadTintId:value.dreadTintId as CompanionWardrobeStyleV21["dreadTintId"],
    armorTintId:value.armorTintId as CompanionWardrobeStyleV21["armorTintId"],
    laserColorId:value.laserColorId as CompanionWardrobeStyleV21["laserColorId"],
    ...(hasPlateColors ? {plateColorsV22:plateColorsV22!} : {}),
    ...(hasPlateDetails ? {plateDetailsV23:plateDetailsV23!} : {}) };
}

export function companionWardrobeBaseV21(appearance: HunterAppearance): CompanionWardrobeStyleV21 {
  return {
    dreadStyleId:(WARDROBE_DREAD_STYLES_V21 as readonly string[]).includes(appearance.dreadStyleId)
      ? appearance.dreadStyleId as CompanionWardrobeStyleV21["dreadStyleId"] : "classic",
    dreadTintId:(WARDROBE_DREAD_TINTS_V21 as readonly string[]).includes(appearance.dreadTintId)
      ? appearance.dreadTintId as CompanionWardrobeStyleV21["dreadTintId"] : "obsidian",
    armorTintId:(WARDROBE_ARMOR_TINTS_V21 as readonly string[]).includes(appearance.armorTintId)
      ? appearance.armorTintId as CompanionWardrobeStyleV21["armorTintId"] : "gunmetal",
    laserColorId:appearance.laserColorId ?? "amber",
  };
}

export function companionWardrobeAppearanceV21(base: HunterAppearance,
  style: CompanionWardrobeStyleV21 | null | undefined): HunterAppearance {
  if (!style || !normalizeCompanionWardrobeStyleV21(style)) return base;
  const baseWithPrimary=applyCompanionArmorDyesV22({ ...base,
    dreadStyleId:style.dreadStyleId,
    dreadTintId:style.dreadTintId,
    armorTintId:style.armorTintId,
    laserColorId:style.laserColorId }, style.plateColorsV22);
  return applyCompanionArmorDetailsV23(baseWithPrimary,style.plateDetailsV23);
}

export function companionWardrobeEqualV21(a: CompanionWardrobeStyleV21, b: CompanionWardrobeStyleV21): boolean {
  return a.dreadStyleId === b.dreadStyleId && a.dreadTintId === b.dreadTintId &&
    a.armorTintId === b.armorTintId && a.laserColorId === b.laserColorId &&
    sameCompanionArmorDyesV22(a.plateColorsV22,b.plateColorsV22) &&
    sameCompanionArmorDetailsV23(a.plateDetailsV23,b.plateDetailsV23);
}

export const companionWardrobeForV21 = (
  state: { wardrobesV21?: readonly CompanionWardrobeRecordV21[] } | null | undefined,
  id: string,
): CompanionWardrobeStyleV21 | null =>
  state?.wardrobesV21?.find(record => record.id === id)?.style ?? null;
