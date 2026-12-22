import manifest from "./data/userHunterVariants.json";
import spidermanSkinnerManifestV1 from "./data/spidermanSkinnerVariantsV1.json";
import { reserveBadBloodContentV1 } from "./systems/badBloodContentV1";
import feralBackpackSpecV253 from "./data/feralBackpackV253.json";
import { HUNTER_RIG_BIND_POINTS, HUNTER_RIG_BONE_ORDER, multiplyAffine, transformPoint, relativeBoneMatrix, solveHunterRig,
  type AffineMatrix, type HunterRigBoneId, type HunterRigFrame } from "./hunterRig";
import type { HunterAppearance } from "./types";
import { normalizeHexV146 } from "./hunterPiecesV146.ts";
import { reconcileHunterBodyIdentityV253 } from "./hunterBodyIdentityV253";
import { fitUserHunterForeignPartV251 } from "./userHunterPartFitV251";
import { modularBiomaskFitKeyV1, resolveBiomaskFitV1 } from "./biomaskFitProfilesV1";
import { fitModularBiomaskAnatomyV264, modularBiomaskSourceRegistrationV264 } from "./hunterBiomaskAnatomyV264";
import { validUserHunterSourceRectV1, userHunterSourceRectMatchesImageV1, type UserHunterSourceRectV1 } from "./userHunterSourceRectV1";

/** Each anatomy segment stays present. Equipment can be replaced or removed independently. */
export const USER_HUNTER_BODY_SLOTS = ["head", "torso", "pelvis", "upper-arm-back", "upper-arm-front",
  "forearm-back", "forearm-front", "hand-back", "hand-front", "thigh-back", "thigh-front",
  "shin-back", "shin-front", "foot-back", "foot-front"] as const;
export const USER_HUNTER_EQUIPMENT_SLOTS = ["mask", "dreads", "head-crown", "head-mark", "face-cover", "facial-tendrils", "torso-net", "chest", "shoulder-back", "shoulder-front",
  "upper-arm-net-back", "upper-arm-net-front", "upper-arm-armor-back", "upper-arm-armor-front",
  "gauntlet-back", "gauntlet-front", "glove-back", "glove-front", "belt", "loincloth", "hip-clothing", "thigh-clothing-back", "thigh-clothing-front", "shin-clothing-back", "shin-clothing-front", "thigh-net-back", "thigh-net-front", "thigh-armor-back", "thigh-armor-front", "knee-back", "knee-front", "greave-back",
  "greave-front", "foot-armor-back", "foot-armor-front", "backpack", "cape", "neck-wrap", "chest-accent", "cables", "trophies", "tail", "shield", "held-trophy"] as const;
export const USER_HUNTER_SLOTS = [...USER_HUNTER_BODY_SLOTS, ...USER_HUNTER_EQUIPMENT_SLOTS] as const;
export type UserHunterSlot = typeof USER_HUNTER_SLOTS[number];
/** Local pigments never grant a locked material finish or a gameplay unlock. */
export interface UserHunterSlotColors {
  primary: string | null;
  secondary: string | null;
  accent: string | null;
}
export type UserHunterSlotColorOverrides = Partial<Record<UserHunterSlot, UserHunterSlotColors | null>>;
export interface UserHunterVariantSelection {
  variantId: string;
  partOverrides: Partial<Record<UserHunterSlot, string | null>>;
  /** Absent slot inherits the common palette; null explicitly keeps original art. */
  slotColors?: UserHunterSlotColorOverrides;
}
export interface UserHunterPart {
  readonly id: string;
  readonly variantId: string;
  readonly slot: UserHunterSlot;
  readonly name: string;
  readonly src: string;
  /** Original atlas viewport; placement stays in the shared 256×384 rig coordinates. */
  readonly sourceRect?: UserHunterSourceRectV1;
  /** Working registration for an atlas piece drawn upright instead of in the bind pose. */
  readonly sourceRotation?: { readonly degrees: number; readonly pivot: { readonly x: number; readonly y: number } };
  /** Mirror a source around its placement centre before the bone transform; no pixels are rewritten. */
  readonly sourceMirrorX?: boolean;
  readonly bone: HunterRigBoneId;
  readonly z: number;
  readonly placement: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly removable: boolean;
  /** Existing reduced-gore presentation can omit explicit removable trophies. */
  readonly goreLevel?: "explicit";
  /** Cosmetic carried assembly; its exact active arsenal model replaces it only while rendered. */
  readonly carriedWeaponEntryId?: string;
}
export interface UserHunterVariant {
  readonly id: string;
  readonly name: string;
  readonly referenceId: string;
  readonly description: string;
  readonly fullBodySrc: string;
  readonly referenceSrc?: string;
  /** Associated art is inspected separately; it never replaces the biped's rig or collision shape. */
  readonly mountStudy?: { readonly name: string; readonly src: string; readonly fidelityNote: string };
  /** Measured source joints in rig pixels; absent means the historical rig registration. */
  readonly bindPoints?: Readonly<Partial<Record<HunterRigBoneId, { readonly x: number; readonly y: number }>>>;
  readonly artStatus: "generated-unvalidated";
  readonly fidelityNote: string;
  readonly defaultPartIds: readonly string[];
  readonly weaponEntryIds: readonly string[];
  /** Existing collection supplying removable defaults; its part/weapon IDs keep their owner. */
  readonly equipmentCollectionId?: string;
  readonly defaultEquipmentExcludedSlots?: readonly UserHunterSlot[];
  /** Keep a linked carried cannon on its active shoulder while retaining its torso rotation. */
  readonly linkedEquipmentAnchors?: Readonly<Record<string, "armBackUpper" | "armFrontUpper">>;
}
/** A mask sheet can supply equipment without inventing a complete character for each mask. */
export interface UserHunterAccessoryCollection {
  readonly id: string;
  readonly name: string;
  readonly referenceId: string;
  readonly referenceSrc?: string;
  /** Optional fixed equipped study; it never creates a playable body preset. */
  readonly equippedStudySrc?: string;
  readonly weaponEntryIds?: readonly string[];
  readonly artStatus: "generated-unvalidated";
  readonly fidelityNote: string;
}
export interface UserHunterCatalogue {
  readonly variants: readonly UserHunterVariant[];
  readonly parts: readonly UserHunterPart[];
  readonly accessoryCollections: readonly UserHunterAccessoryCollection[];
}

export const USER_HUNTER_SLOT_LABELS: Readonly<Record<UserHunterSlot, string>> = {
  head: "Tête", torso: "Torse", pelvis: "Bassin", "upper-arm-back": "Bras arrière",
  "upper-arm-front": "Bras avant", "forearm-back": "Avant-bras arrière", "forearm-front": "Avant-bras avant",
  "hand-back": "Main arrière", "hand-front": "Main avant", "thigh-back": "Cuisse arrière",
  "thigh-front": "Cuisse avant", "shin-back": "Jambe arrière", "shin-front": "Jambe avant",
  "foot-back": "Pied arrière", "foot-front": "Pied avant", mask: "Biomask", dreads: "Dreadlocks", "head-crown": "Couronne et coiffe",
  "head-mark": "Marque du visage", "face-cover": "Revêtement du visage",
  "facial-tendrils": "Appendices faciaux", chest: "Plastron", "shoulder-back": "Épaulière arrière", "shoulder-front": "Épaulière avant",
  "torso-net": "Filet du torse", "upper-arm-net-back": "Filet du bras arrière", "upper-arm-net-front": "Filet du bras avant",
  "thigh-net-back": "Filet de cuisse arrière", "thigh-net-front": "Filet de cuisse avant",
  "upper-arm-armor-back": "Armure de bras arrière", "upper-arm-armor-front": "Armure de bras avant",
  "gauntlet-back": "Gantelet arrière", "gauntlet-front": "Gantelet avant", belt: "Ceinture", loincloth: "Pagne",
  "glove-back": "Gant arrière", "glove-front": "Gant avant",
  "hip-clothing": "Vêtement du bassin", "thigh-clothing-back": "Vêtement de cuisse arrière",
  "thigh-clothing-front": "Vêtement de cuisse avant", "shin-clothing-back": "Vêtement de jambe arrière",
  "shin-clothing-front": "Vêtement de jambe avant",
  "thigh-armor-back": "Armure de cuisse arrière", "thigh-armor-front": "Armure de cuisse avant",
  "knee-back": "Genouillère arrière", "knee-front": "Genouillère avant", backpack: "Support dorsal",
  "greave-back": "Grève arrière", "greave-front": "Grève avant", "foot-armor-back": "Armure de pied arrière",
  "foot-armor-front": "Armure de pied avant", cape: "Cape", "neck-wrap": "Étoffe d’épaule",
  "chest-accent": "Plaque pectorale", cables: "Faisceau de câbles", trophies: "Trophées", tail: "Queue",
  shield: "Bouclier porté", "held-trophy": "Trophée tenu en main",
};
const SLOT_BONES: Readonly<Record<UserHunterSlot, HunterRigBoneId>> = {
  head: "head", torso: "torso", pelvis: "pelvis", "upper-arm-back": "armBackUpper", "upper-arm-front": "armFrontUpper",
  "forearm-back": "armBackLower", "forearm-front": "armFrontLower", "hand-back": "handBack", "hand-front": "handFront",
  "thigh-back": "legBackUpper", "thigh-front": "legFrontUpper", "shin-back": "legBackLower", "shin-front": "legFrontLower",
  "foot-back": "footBack", "foot-front": "footFront", mask: "head", dreads: "head", "head-crown": "head", "head-mark": "head", "face-cover": "head", "facial-tendrils": "head", chest: "torso",
  "torso-net": "torso", "upper-arm-net-back": "armBackUpper", "upper-arm-net-front": "armFrontUpper",
  "thigh-net-back": "legBackUpper", "thigh-net-front": "legFrontUpper",
  "shoulder-back": "armBackUpper", "shoulder-front": "armFrontUpper", "gauntlet-back": "armBackLower",
  "upper-arm-armor-back": "armBackUpper", "upper-arm-armor-front": "armFrontUpper",
  "gauntlet-front": "armFrontLower", belt: "pelvis", loincloth: "pelvis", "thigh-armor-back": "legBackUpper", "thigh-armor-front": "legFrontUpper",
  "glove-back": "handBack", "glove-front": "handFront",
  "hip-clothing": "pelvis", "thigh-clothing-back": "legBackUpper", "thigh-clothing-front": "legFrontUpper",
  "shin-clothing-back": "legBackLower", "shin-clothing-front": "legFrontLower",
  "knee-back": "legBackLower", "knee-front": "legFrontLower", backpack: "torso",
  "greave-back": "legBackLower", "greave-front": "legFrontLower", "foot-armor-back": "footBack", "foot-armor-front": "footFront",
  cape: "torso", "neck-wrap": "torso", "chest-accent": "torso", cables: "torso", trophies: "pelvis", tail: "pelvis",
  shield: "handBack", "held-trophy": "handFront",
};
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]*$/.test(value);
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const asset = (value: unknown): value is string => typeof value === "string" && /^\/assets\/(?:user-variants|comics\/spiderman-skinner)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|webp|jpg|jpeg)$/.test(value);
const slot = (value: unknown): value is UserHunterSlot => typeof value === "string" && USER_HUNTER_SLOTS.includes(value as UserHunterSlot);
const bodySlot = (value: UserHunterSlot): boolean => (USER_HUNTER_BODY_SLOTS as readonly string[]).includes(value);
const uniqueIds = (values: readonly unknown[]): Set<string> => {
  const counts = new Map<string, number>();
  for (const value of values) if (object(value) && id(value.id)) counts.set(value.id, (counts.get(value.id) ?? 0) + 1);
  return new Set([...counts].filter(([, count]) => count === 1).map(([key]) => key));
};

/** Invalid records never borrow a different character's anatomy or create selectable broken presets. */
export function compileUserHunterVariants(raw: unknown): UserHunterCatalogue {
  if (!object(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.variants) || !Array.isArray(raw.parts)) {
    return { variants: [], parts: [], accessoryCollections: [] };
  }
  const rawCollections = Array.isArray(raw.accessoryCollections) ? raw.accessoryCollections : [];
  const ownerWeaponIds = new Map([...raw.variants, ...rawCollections].filter(object)
    .filter(owner => id(owner.id) && Array.isArray(owner.weaponEntryIds))
    .map(owner => [owner.id, owner.weaponEntryIds as unknown[]]));
  const uniqueParts = uniqueIds(raw.parts), uniqueOwners = uniqueIds([...raw.variants, ...rawCollections]);
  const parts: UserHunterPart[] = [];
  for (const value of raw.parts) {
    // A raised mouth covering follows the head; shoulder cloths keep their torso anchor.
    if (!object(value) || !id(value.id) || !uniqueParts.has(value.id) || !id(value.variantId) || !slot(value.slot)
      || !text(value.name) || !asset(value.src)
      || (value.bone !== SLOT_BONES[value.slot] && !(value.slot === "neck-wrap" && value.bone === "head"))
      || typeof value.bone !== "string" || !Object.hasOwn(HUNTER_RIG_BIND_POINTS, value.bone) || !finite(value.z) || value.z < 0 || value.z > 100
      || typeof value.removable !== "boolean" || (bodySlot(value.slot) && value.removable)) continue;
    if (value.goreLevel !== undefined && (value.goreLevel !== "explicit" || !value.removable || bodySlot(value.slot))) continue;
    if (value.carriedWeaponEntryId !== undefined && (!id(value.carriedWeaponEntryId) || bodySlot(value.slot)
      || !value.removable || !ownerWeaponIds.get(value.variantId)?.includes(value.carriedWeaponEntryId))) continue;
    const p = value.placement;
    if (!object(p) || !finite(p.x) || !finite(p.y) || !finite(p.width) || !finite(p.height)
      || p.width <= 0 || p.height <= 0 || p.x < -256 || p.y < -384 || p.x + p.width > 512 || p.y + p.height > 768) continue;
    if (value.sourceRect !== undefined && !validUserHunterSourceRectV1(value.sourceRect)) continue;
    if (value.sourceMirrorX !== undefined && typeof value.sourceMirrorX !== "boolean") continue;
    const rotation = value.sourceRotation;
    if (rotation !== undefined && (!object(rotation) || !finite(rotation.degrees) || Math.abs(rotation.degrees) > 180
      || !object(rotation.pivot) || !finite(rotation.pivot.x) || !finite(rotation.pivot.y)
      || rotation.pivot.x < -256 || rotation.pivot.x > 512 || rotation.pivot.y < -384 || rotation.pivot.y > 768)) continue;
    parts.push(Object.freeze({ ...value, placement: Object.freeze({ ...p }),
      ...(value.sourceRect ? { sourceRect: Object.freeze({ ...value.sourceRect }) } : {}),
      ...(object(rotation) ? { sourceRotation: Object.freeze({ ...rotation, pivot: Object.freeze({ ...rotation.pivot as object }) }) } : {}) }) as unknown as UserHunterPart);
  }
  const partById = new Map(parts.map(part => [part.id, part]));
  const accessoryCollections: UserHunterAccessoryCollection[] = [];
  for (const value of rawCollections) {
    if (!object(value) || !id(value.id) || !uniqueOwners.has(value.id) || !text(value.name) || !text(value.referenceId)
      || (value.referenceSrc !== undefined && !asset(value.referenceSrc))
      || (value.equippedStudySrc !== undefined && !asset(value.equippedStudySrc))
      || (value.weaponEntryIds !== undefined && (!Array.isArray(value.weaponEntryIds)
        || !value.weaponEntryIds.every(id) || new Set(value.weaponEntryIds).size !== value.weaponEntryIds.length))
      || value.artStatus !== "generated-unvalidated" || !text(value.fidelityNote)
      || !parts.some(part => part.variantId === value.id && !bodySlot(part.slot) && part.removable)) continue;
    accessoryCollections.push(Object.freeze({ ...value,
      ...(Array.isArray(value.weaponEntryIds) ? { weaponEntryIds: Object.freeze([...value.weaponEntryIds]) } : {})
    }) as unknown as UserHunterAccessoryCollection);
  }
  const collectionById = new Map(accessoryCollections.map(collection => [collection.id, collection]));
  const variants: UserHunterVariant[] = [];
  for (const value of raw.variants) {
    if (!object(value) || !id(value.id) || !uniqueOwners.has(value.id) || !text(value.name) || !text(value.referenceId)
      || !text(value.description) || !asset(value.fullBodySrc) || (value.referenceSrc !== undefined && !asset(value.referenceSrc))
      || value.artStatus !== "generated-unvalidated" || !text(value.fidelityNote) || !Array.isArray(value.defaultPartIds)
      || !value.defaultPartIds.every(id) || new Set(value.defaultPartIds).size !== value.defaultPartIds.length
      || !Array.isArray(value.weaponEntryIds) || !value.weaponEntryIds.every(id)
      || new Set(value.weaponEntryIds).size !== value.weaponEntryIds.length) continue;
    if (value.mountStudy !== undefined && (!object(value.mountStudy) || !text(value.mountStudy.name)
      || !asset(value.mountStudy.src) || !text(value.mountStudy.fidelityNote))) continue;
    if (value.bindPoints !== undefined && (!object(value.bindPoints) || Object.entries(value.bindPoints).some(([bone, point]) =>
      !Object.hasOwn(HUNTER_RIG_BIND_POINTS, bone) || !object(point) || !finite(point.x) || !finite(point.y)
      || point.x < -256 || point.x > 512 || point.y < -384 || point.y > 768))) continue;
    let linkedParts: readonly UserHunterPart[] = [];
    if (value.equipmentCollectionId !== undefined) {
      if (!id(value.equipmentCollectionId)) continue;
      const collection = collectionById.get(value.equipmentCollectionId);
      // The producer additionally pins the compiled collection's exact subject
      // and hashes. Runtime references only an admitted owner of this reference.
      if (!collection || collection.referenceId !== value.referenceId) continue;
      const exclusions = value.defaultEquipmentExcludedSlots ?? [];
      if (!Array.isArray(exclusions) || !exclusions.every(key => slot(key) && !bodySlot(key))
        || new Set(exclusions).size !== exclusions.length) continue;
      const equipment = parts.filter(part => part.variantId === collection.id && !bodySlot(part.slot) && part.removable);
      if (exclusions.some(key => !equipment.some(part => part.slot === key))) continue;
      if (value.linkedEquipmentAnchors !== undefined && (!object(value.linkedEquipmentAnchors)
        || Object.entries(value.linkedEquipmentAnchors).some(([partId, bone]) => {
          const part = equipment.find(candidate => candidate.id === partId);
          return !part || !part.carriedWeaponEntryId || !collection.weaponEntryIds?.includes(part.carriedWeaponEntryId)
            || bone !== "armBackUpper" && bone !== "armFrontUpper";
        }))) continue;
      linkedParts = equipment.filter(part => !exclusions.includes(part.slot));
    } else if (value.defaultEquipmentExcludedSlots !== undefined || value.linkedEquipmentAnchors !== undefined) continue;
    const linkedIds = new Set(linkedParts.map(part => part.id));
    const defaultPartIds = value.defaultPartIds;
    const defaults = defaultPartIds.map(partId => partById.get(partId));
    if (defaults.some(part => !part || part.variantId !== value.id && !linkedIds.has(part.id))
      || linkedParts.some(part => !defaultPartIds.includes(part.id))
      || new Set(defaults.map(part => part!.slot)).size !== defaults.length
      || !USER_HUNTER_BODY_SLOTS.every(key => defaults.some(part => part!.slot === key))) continue;
    variants.push(Object.freeze({ ...value, defaultPartIds: Object.freeze([...value.defaultPartIds]),
      weaponEntryIds: Object.freeze([...value.weaponEntryIds]),
      ...(Array.isArray(value.defaultEquipmentExcludedSlots)
        ? { defaultEquipmentExcludedSlots: Object.freeze([...value.defaultEquipmentExcludedSlots]) } : {}),
      ...(object(value.linkedEquipmentAnchors)
        ? { linkedEquipmentAnchors: Object.freeze({ ...value.linkedEquipmentAnchors }) } : {}),
      ...(value.mountStudy ? { mountStudy: Object.freeze({ ...value.mountStudy }) } : {}) }) as unknown as UserHunterVariant);
  }
  const admitted = new Set(variants.map(variant => variant.id));
  const accessories = new Set(accessoryCollections.map(collection => collection.id));
  return Object.freeze({ variants: Object.freeze(variants), accessoryCollections: Object.freeze(accessoryCollections),
    parts: Object.freeze(parts.filter(part => admitted.has(part.variantId)
      || accessories.has(part.variantId) && !bodySlot(part.slot) && part.removable)) });
}

export const USER_HUNTER_CATALOGUE = compileUserHunterVariants({ ...manifest,
  variants: [...manifest.variants, ...spidermanSkinnerManifestV1.variants],
  parts: [...manifest.parts, ...spidermanSkinnerManifestV1.parts],
  accessoryCollections: [...(manifest.accessoryCollections ?? []), ...spidermanSkinnerManifestV1.accessoryCollections],
});
export const USER_HUNTER_VARIANTS = USER_HUNTER_CATALOGUE.variants;
export const USER_HUNTER_PARTS = USER_HUNTER_CATALOGUE.parts;
export const USER_HUNTER_ACCESSORY_COLLECTIONS = USER_HUNTER_CATALOGUE.accessoryCollections;

export function userHunterVariantById(value: unknown, catalogue = USER_HUNTER_CATALOGUE): UserHunterVariant | null {
  return typeof value === "string" ? catalogue.variants.find(variant => variant.id === value) ?? null : null;
}
/** The appearance a player of this justice standing may wear: reserved Bad Blood looks, parts and models are removed unless the player is one. */
export function userHunterAppearanceForStandingV1(appearance: HunterAppearance, declaration: unknown): HunterAppearance {
  return reserveBadBloodContentV1(appearance, declaration,
    partId => USER_HUNTER_PARTS.find(part => part.id === partId)?.variantId,
    current => selectUserHunterVariant(current, null));
}
export function userHunterAccessoryCollectionById(value: unknown, catalogue = USER_HUNTER_CATALOGUE): UserHunterAccessoryCollection | null {
  return typeof value === "string" ? catalogue.accessoryCollections.find(collection => collection.id === value) ?? null : null;
}
export function userHunterPartOwnerName(part: UserHunterPart, catalogue = USER_HUNTER_CATALOGUE): string {
  return userHunterVariantById(part.variantId, catalogue)?.name
    ?? userHunterAccessoryCollectionById(part.variantId, catalogue)?.name ?? part.variantId;
}
export function normalizeUserHunterSlotColors(raw: unknown): UserHunterSlotColorOverrides {
  const result: UserHunterSlotColorOverrides = {};
  if (!object(raw)) return result;
  for (const key of USER_HUNTER_SLOTS) {
    if (!Object.hasOwn(raw, key)) continue;
    const value = raw[key];
    if (value === null) { result[key] = null; continue; }
    if (!object(value)) continue;
    const colors = { primary: normalizeHexV146(value.primary), secondary: normalizeHexV146(value.secondary),
      accent: normalizeHexV146(value.accent) };
    if (colors.primary || colors.secondary || colors.accent) result[key] = colors;
  }
  return result;
}
export function normalizeUserHunterVariant(raw: unknown, catalogue = USER_HUNTER_CATALOGUE): UserHunterVariantSelection | undefined {
  if (!object(raw) || !userHunterVariantById(raw.variantId, catalogue)) return undefined;
  const partOverrides: UserHunterVariantSelection["partOverrides"] = {};
  if (object(raw.partOverrides)) for (const [key, value] of Object.entries(raw.partOverrides)) {
    if (!slot(key)) continue;
    const original = userHunterVariantById(raw.variantId, catalogue)!;
    const defaultPart = catalogue.parts.find(part => original.defaultPartIds.includes(part.id) && part.slot === key);
    if (value === null && !bodySlot(key) && (!defaultPart || defaultPart.removable)) partOverrides[key] = null;
    else {
      const part = catalogue.parts.find(part => part.id === value && part.slot === key);
      if (part && part.id !== defaultPart?.id) partOverrides[key] = part.id;
    }
  }
  const slotColors = normalizeUserHunterSlotColors(raw.slotColors);
  return { variantId: raw.variantId as string, partOverrides,
    ...(Object.keys(slotColors).length ? { slotColors } : {}) };
}

/** A cosmetic preset keeps the player's statistics, arsenal, existing customisations and unlocks. */
export function selectUserHunterVariant(appearance: HunterAppearance, variantId: string | null): HunterAppearance {
  if (variantId === null) {
    const next = { ...appearance };
    delete next.userVariant;
    return reconcileHunterBodyIdentityV253(next, null);
  }
  if (!userHunterVariantById(variantId)) return appearance;
  const slotColors = normalizeUserHunterSlotColors(appearance.userVariant?.slotColors);
  return reconcileHunterBodyIdentityV253({ ...appearance, presetId: "custom", userVariant: { variantId, partOverrides: {},
    ...(Object.keys(slotColors).length ? { slotColors } : {}) } }, variantId);
}
/** Colours follow the slot across part changes, without touching its shape or equipment selection. */
export function selectUserHunterSlotColors(appearance: HunterAppearance, key: UserHunterSlot,
  colors: UserHunterSlotColors | null | undefined): HunterAppearance {
  const selected = normalizeUserHunterVariant(appearance.userVariant);
  if (!selected || !slot(key)) return appearance;
  const next = { ...selected.slotColors };
  if (colors === undefined) delete next[key];
  else if (colors === null) next[key] = null;
  else {
    const normalized = normalizeUserHunterSlotColors({ [key]: colors });
    if (normalized[key] === undefined && colors.primary === null && colors.secondary === null && colors.accent === null) next[key] = null;
    else if (normalized[key] === undefined) return appearance;
    else next[key] = normalized[key];
  }
  const userVariant = { ...selected };
  if (Object.keys(next).length) userVariant.slotColors = next;
  else delete userVariant.slotColors;
  return { ...appearance, presetId: "custom", userVariant };
}
export function selectUserHunterPart(appearance: HunterAppearance, key: UserHunterSlot, partId: string | null | undefined): HunterAppearance {
  const selected = normalizeUserHunterVariant(appearance.userVariant);
  if (!selected || !slot(key)) return appearance;
  if (partId === null && bodySlot(key)) return appearance;
  if (partId !== undefined && partId !== null && !USER_HUNTER_PARTS.some(part => part.id === partId && part.slot === key)) return appearance;
  const overrides = { ...selected.partOverrides };
  if (partId === undefined) delete overrides[key];
  else overrides[key] = partId;
  const next: HunterAppearance = { ...appearance, presetId: "custom", userVariant: normalizeUserHunterVariant({ ...selected, partOverrides: overrides }) };
  // An explicit valid backpack choice takes over this slot from the separate
  // Feral accessory. Other official references and stored part choices survive.
  if (key === "backpack" && next.officialSelectionsV181?.dos === feralBackpackSpecV253.referenceId) {
    const official = { ...next.officialSelectionsV181 };
    delete official.dos;
    if (Object.keys(official).length) next.officialSelectionsV181 = official;
    else delete next.officialSelectionsV181;
  }
  return next;
}

/** Both renderers consume this same ordered selection; removing the mask never removes the head. */
export function userHunterVariantParts(appearance: Pick<HunterAppearance, "userVariant">, maskWorn = true,
  catalogue = USER_HUNTER_CATALOGUE): readonly UserHunterPart[] {
  const selected = normalizeUserHunterVariant(appearance.userVariant, catalogue);
  if (!selected) return [];
  const variant = userHunterVariantById(selected.variantId, catalogue)!;
  const chosen = new Map<UserHunterSlot, UserHunterPart>();
  for (const partId of variant.defaultPartIds) {
    const part = catalogue.parts.find(part => part.id === partId)!;
    chosen.set(part.slot, part);
  }
  for (const [key, partId] of Object.entries(selected.partOverrides) as [UserHunterSlot, string | null][]) {
    if (partId === null) chosen.delete(key);
    else chosen.set(key, catalogue.parts.find(part => part.id === partId)!);
  }
  if (!maskWorn) chosen.delete("mask");
  return [...chosen.values()].sort((a, b) => a.z - b.z || USER_HUNTER_SLOTS.indexOf(a.slot) - USER_HUNTER_SLOTS.indexOf(b.slot));
}

/** Forge controls follow the actually selected mask, including an explicit native removal. */
export function hunterAppearanceHasMask(appearance: Pick<HunterAppearance, "userVariant" | "biomaskId">): boolean {
  return normalizeUserHunterVariant(appearance.userVariant)
    ? userHunterVariantParts(appearance).some(part => part.slot === "mask")
    : appearance.biomaskId !== null;
}

type UserHunterBiomaskAppearanceV1 = Pick<HunterAppearance, "userVariant" | "biomaskFitsV1">;

function resolveUserHunterBiomaskFitV1(appearance: UserHunterBiomaskAppearanceV1,
  parts: readonly UserHunterPart[], variantId: string) {
  const mask = parts.find(part => part.slot === "mask");
  const head = parts.find(part => part.slot === "head");
  if (!mask || !head) return null;
  const key = modularBiomaskFitKeyV1(mask.id, head.id, variantId);
  return { ...resolveBiomaskFitV1(key, mask.placement, appearance.biomaskFitsV1),
    placement: mask.placement, maskPartId: mask.id, headPartId: head.id, variantId };
}

/** A borrowed head selects its own mask fit, even when the body preset stays unchanged. */
export function userHunterBiomaskFitV1(appearance: UserHunterBiomaskAppearanceV1) {
  const selected = normalizeUserHunterVariant(appearance.userVariant);
  return selected ? resolveUserHunterBiomaskFitV1(appearance,
    userHunterVariantParts(appearance), selected.variantId) : null;
}

const BIND = solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
const PARENTS: Readonly<Record<HunterRigBoneId, HunterRigBoneId | null>> = {
  root: null, pelvis: "root", torso: "pelvis", head: "torso", armBackUpper: "torso", armBackLower: "armBackUpper",
  handBack: "armBackLower", legBackUpper: "pelvis", legBackLower: "legBackUpper", footBack: "legBackLower",
  armFrontUpper: "torso", armFrontLower: "armFrontUpper", handFront: "armFrontLower", legFrontUpper: "pelvis",
  legFrontLower: "legFrontUpper", footFront: "legFrontLower", casterShoulderMount: "torso",
  casterUpperArm: "casterShoulderMount", casterLowerArm: "casterShoulderMount", casterYoke: "casterShoulderMount",
  casterCannon: "casterYoke", casterBarrel: "casterCannon", casterMuzzle: "casterBarrel",
};
const bindFrames = new Map<string, HunterRigFrame>();
const retargeted = new WeakMap<HunterRigFrame, string>();

/** Copy presentation metadata without losing the registration identity of a
 * supplied custom body. Neither the caller's frame nor its bones are mutated. */
export function withHunterRigCasterPresentationV2(frame: HunterRigFrame,
  deployment: number, recoil: number): HunterRigFrame {
  const next = { ...frame, casterDeployment: deployment, casterRecoil: recoil };
  const variant = retargeted.get(frame);
  if (variant) retargeted.set(next, variant);
  return next;
}

/** Preserve every authored rotation and dynamic offset, replacing only the bind joint spacing. */
function retargetRig(frame: HunterRigFrame, variant: UserHunterVariant): HunterRigFrame {
  if (!variant.bindPoints) return frame;
  const points = {} as Record<HunterRigBoneId, { x: number; y: number }>;
  const localMatrices = {} as Record<HunterRigBoneId, AffineMatrix>;
  const bones = {} as Record<HunterRigBoneId, AffineMatrix>;
  let casterBindShift = { x: 0, y: 0 };
  for (const bone of HUNTER_RIG_BONE_ORDER) {
    const parent = PARENTS[bone], source = HUNTER_RIG_BIND_POINTS[bone];
    const parentSource = parent ? HUNTER_RIG_BIND_POINTS[parent] : { x: 0, y: 0 };
    const inherited = parent ? { x: points[parent].x + source.x - parentSource.x,
      y: points[parent].y + source.y - parentSource.y } : source;
    points[bone] = variant.bindPoints[bone] ?? inherited;
    const local = { ...frame.localMatrices[bone] };
    if (frame.casterMountSide && bone === "casterShoulderMount") {
      const shoulder = frame.casterMountSide === "left" ? "armFrontUpper" : "armBackUpper";
      casterBindShift = { x: points[shoulder].x - points[bone].x, y: points[shoulder].y - points[bone].y };
      points[bone] = { ...points[shoulder] };
      // The native frame already moved to its canonical shoulder. Replace that
      // displacement with this anatomy's socket; never apply the side twice.
      local.e -= HUNTER_RIG_BIND_POINTS[shoulder].x - source.x;
      local.f -= HUNTER_RIG_BIND_POINTS[shoulder].y - source.y;
    } else if (frame.casterMountSide && bone.startsWith("caster") && variant.bindPoints[bone]) {
      points[bone] = { x: points[bone].x + casterBindShift.x, y: points[bone].y + casterBindShift.y };
    }
    if (!parent) {
      const dx = points[bone].x - source.x, dy = points[bone].y - source.y;
      local.e += local.a * dx + local.c * dy;
      local.f += local.b * dx + local.d * dy;
      bones[bone] = local;
    } else {
      local.e += points[bone].x - points[parent].x - (source.x - parentSource.x);
      local.f += points[bone].y - points[parent].y - (source.y - parentSource.y);
      bones[bone] = multiplyAffine(bones[parent], local);
    }
    localMatrices[bone] = local;
  }
  const result = { ...frame, localMatrices, bones, anchors: {
    muzzle: transformPoint(bones.casterMuzzle, { x: 0, y: 0 }),
    handGrip: transformPoint(bones.handFront, { x: 6, y: 13 }),
    trophyCarry: transformPoint(bones.handFront, { x: 6, y: 13 }),
    maskCenter: transformPoint(bones.head, { x: 17, y: -34 }),
  } };
  retargeted.set(result, variant.id);
  return result;
}

/** Parts use their source bind; functional weapons keep their original authored registrations against this new frame. */
export function retargetUserHunterRigFrame(appearance: Pick<HunterAppearance, "userVariant">, frame: HunterRigFrame): HunterRigFrame {
  const variant = userHunterVariantById(appearance.userVariant?.variantId);
  if (!variant?.bindPoints || retargeted.get(frame) === variant.id) return frame;
  return retargetRig(frame, variant);
}
function variantBindFrame(variantId: string): HunterRigFrame {
  const variant = userHunterVariantById(variantId);
  if (!variant?.bindPoints) return BIND;
  let bind = bindFrames.get(variantId);
  if (!bind) { bind = retargetRig(BIND, variant); bindFrames.set(variantId, bind); }
  return bind;
}
export interface UserHunterLayer { readonly part: UserHunterPart; readonly matrix: AffineMatrix }
export function userHunterVariantLayers(appearance: UserHunterBiomaskAppearanceV1, frame: HunterRigFrame,
  maskWorn = true, renderedWeaponEntryIds: readonly string[] = [], reducedGore = false): readonly UserHunterLayer[] {
  const targetFrame = retargetUserHunterRigFrame(appearance, frame);
  const variant = userHunterVariantById(appearance.userVariant?.variantId);
  const parts = userHunterVariantParts(appearance, maskWorn);
  const maskFit = variant ? resolveUserHunterBiomaskFitV1(appearance, parts, variant.id) : null;
  const selectedHead = parts.find(part => part.slot === "head");
  return parts
    .filter(part => !reducedGore || part.goreLevel !== "explicit")
    .filter(part => !part.carriedWeaponEntryId || !renderedWeaponEntryIds.includes(part.carriedWeaponEntryId))
    .map(part => {
      const sourceFrame = variantBindFrame(part.variantId);
      const foreign = part.variantId !== appearance.userVariant?.variantId && !!userHunterVariantById(part.variantId);
      let matrix = foreign ? fitUserHunterForeignPartV251(targetFrame, sourceFrame, part.bone)
        : relativeBoneMatrix(targetFrame, sourceFrame, part.bone);
      const anchor = part.variantId === variant?.equipmentCollectionId ? variant.linkedEquipmentAnchors?.[part.id] : undefined;
      if (anchor) {
        const source = HUNTER_RIG_BIND_POINTS[anchor];
        const shoulder = transformPoint(relativeBoneMatrix(targetFrame, sourceFrame, anchor), source);
        const carried = transformPoint(matrix, source);
        matrix = { ...matrix, e: matrix.e + shoulder.x - carried.x, f: matrix.f + shoulder.y - carried.y };
      }
      if (part.slot === "mask" && selectedHead) {
        const maskOwner = userHunterVariantById(part.variantId);
        const sourceHead = maskOwner?.defaultPartIds.map(id => USER_HUNTER_CATALOGUE.parts.find(candidate => candidate.id === id))
          .find(candidate => candidate?.slot === "head");
        if (sourceHead) {
          const headSourceFrame = variantBindFrame(selectedHead.variantId);
          const headMatrix = selectedHead.variantId !== appearance.userVariant?.variantId
            ? fitUserHunterForeignPartV251(targetFrame, headSourceFrame, "head")
            : relativeBoneMatrix(targetFrame, headSourceFrame, "head");
          matrix = part.variantId === selectedHead.variantId ? headMatrix
            : fitModularBiomaskAnatomyV264(sourceHead, selectedHead, headMatrix);
          matrix = multiplyAffine(matrix, modularBiomaskSourceRegistrationV264(part, sourceHead));
        }
      }
      if (part.sourceRotation) {
        const { degrees, pivot } = part.sourceRotation, radians = degrees * Math.PI / 180;
        const cosine = Math.cos(radians), sine = Math.sin(radians);
        matrix = multiplyAffine(matrix, { a: cosine, b: sine, c: -sine, d: cosine,
          e: pivot.x - cosine * pivot.x + sine * pivot.y, f: pivot.y - sine * pivot.x - cosine * pivot.y });
      }
      if (part.sourceMirrorX) matrix = multiplyAffine(matrix,
        { a: -1, b: 0, c: 0, d: 1, e: part.placement.x * 2 + part.placement.width, f: 0 });
      // The correction belongs to the source mask before its animated head
      // transform. Canvas and DOM then share the same reflection and pivot.
      if (part.slot === "mask" && maskFit && maskFit.status !== "inherited") {
        matrix = multiplyAffine(matrix, maskFit.matrix);
        return { part: maskFit.settings.depthOffset === 0 ? part
          : { ...part, z: part.z + maskFit.settings.depthOffset }, matrix };
      }
      return { part, matrix };
    })
    .sort((a, b) => a.part.z - b.part.z || USER_HUNTER_SLOTS.indexOf(a.part.slot) - USER_HUNTER_SLOTS.indexOf(b.part.slot));
}

/** Draw a native transparent component using the exact same transform as the DOM preview. */
export function drawUserHunterVariantLayer(context: CanvasRenderingContext2D, image: CanvasImageSource | null | undefined,
  layer: UserHunterLayer): boolean {
  if (!image) return false;
  const source = layer.part.sourceRect;
  if (source && !userHunterSourceRectMatchesImageV1(source, image)) return false;
  const { a, b, c, d, e, f } = layer.matrix, { x, y, width, height } = layer.part.placement;
  context.save();
  context.transform(a, b, c, d, e, f);
  if (source) context.drawImage(image, source.x, source.y, source.width, source.height, x, y, width, height);
  else context.drawImage(image, x, y, width, height);
  context.restore();
  return true;
}

/** Place the actual selected anatomy on a Homeworld ground contact with one uniform scale. */
export function userHunterVariantGroundPlacement(appearance: Pick<HunterAppearance, "userVariant">, paintedHeight = 100):
  { left: number; top: number; width: number; height: number } | null {
  if (!Number.isFinite(paintedHeight) || paintedHeight <= 0) return null;
  const layers = userHunterVariantLayers(appearance, BIND).filter(layer => bodySlot(layer.part.slot));
  if (!layers.length) return null;
  const bounds = layers.map(({ part, matrix }) => {
    const { x, y, width, height } = part.placement;
    const points = [transformPoint(matrix, { x, y }), transformPoint(matrix, { x: x + width, y }),
      transformPoint(matrix, { x, y: y + height }), transformPoint(matrix, { x: x + width, y: y + height })];
    return { slot: part.slot, left: Math.min(...points.map(point => point.x)), right: Math.max(...points.map(point => point.x)),
      top: Math.min(...points.map(point => point.y)), bottom: Math.max(...points.map(point => point.y)) };
  });
  const feet = bounds.filter(part => part.slot === "foot-back" || part.slot === "foot-front");
  const supportY = Math.max(...feet.map(part => part.bottom));
  const supportX = feet.reduce((sum, part) => sum + (part.left + part.right) / 2, 0) / feet.length;
  const height = supportY - Math.min(...bounds.map(part => part.top));
  if (!feet.length || !Number.isFinite(height) || height <= 0) return null;
  const scale = paintedHeight / height;
  return { left: -supportX * scale, top: -supportY * scale, width: 256 * scale, height: 384 * scale };
}
