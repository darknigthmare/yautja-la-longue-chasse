import { biomaskOnlineV1, type BiomaskLifecycleV1 } from "./systems/biomaskLifecycleV1.ts";
import { normalizeVisionMode, VISION_MODES, type VisionMode, type VisionRenderMode } from "./visionMaterials.ts";

export type BiomaskNativeVisionProfileV1 = "jungle-1987" | "natural-native";
export interface BiomaskVisionAppearanceV1 {
  biomaskId?: string | null;
  maskId?: string | null;
  characterId?: string | null;
  presetId?: string | null;
  bodyMorphId?: string | null;
  nativeVisionProfile?: BiomaskNativeVisionProfileV1;
}
export type BiomaskVisionProfileInputV1 = BiomaskNativeVisionProfileV1 | BiomaskVisionAppearanceV1;

const JUNGLE_IDENTITIES = new Set(["jungle", "jungle-hunter", "classic", "classic-predator", "crucified"]);
const OTHER_IDENTITIES = new Set(["feral", "city", "city-hunter", "scar", "celtic", "chopper", "wolf",
  "berserker", "falconer", "tracker", "fugitive", "dek", "alpha", "enforcer"]);
const identity = (value: string | null | undefined) => value?.trim().toLowerCase() ?? "";

/** POV interpretation, not a rule that a worn mask changes the wearer's biology.
 * An explicit character/profile wins. For the original campaign hunter, a
 * Jungle/Classic mask selects the 1987 presentation as a documented adaptation.
 * Unknown, partial and Feral designs retain readable unassisted natural colour;
 * their film-specific native spectrum is not inferred from equipment alone.
 * Reference: Predator (1987), final unmasking; other films differ. */
export function resolveBiomaskNativeVisionProfileV1(input: BiomaskVisionProfileInputV1 = {}): BiomaskNativeVisionProfileV1 {
  if (typeof input === "string") return input === "jungle-1987" ? input : "natural-native";
  if (input.nativeVisionProfile) return input.nativeVisionProfile === "jungle-1987" ? "jungle-1987" : "natural-native";
  const character = identity(input.characterId), preset = identity(input.presetId);
  if (character) return JUNGLE_IDENTITIES.has(character) ? "jungle-1987" : "natural-native";
  if (JUNGLE_IDENTITIES.has(preset)) return "jungle-1987";
  if (OTHER_IDENTITIES.has(preset)) return "natural-native";
  if (identity(input.bodyMorphId) === "feral") return "natural-native";
  const mask = identity(input.biomaskId ?? input.maskId);
  return JUNGLE_IDENTITIES.has(mask) ? "jungle-1987" : "natural-native";
}

/** Electronics follow the lifecycle's disconnect/boot markers. The selected
 * mode is untouched while offline, then restored exactly when the device boots.
 * No energy, target classifier, scanner or other device function is granted by
 * the native-red rendering state. */
export function biomaskVisionModeV1(selectedMode: VisionMode,
  lifecycle: BiomaskLifecycleV1 | null | undefined,
  profile?: BiomaskVisionProfileInputV1): VisionRenderMode {
  if (biomaskOnlineV1(lifecycle)) return normalizeVisionMode(selectedMode);
  const input = typeof profile === "string" ? profile
    : { maskId: lifecycle?.maskId, ...profile };
  return resolveBiomaskNativeVisionProfileV1(input) === "jungle-1987" ? "native-red" : "normal";
}

export function biomaskVisionLabelV1(mode: VisionRenderMode, online: boolean): string {
  if (!online) return mode === "native-red" ? "Vision native · profil 1987" : "Vision native · sans assistance";
  return VISION_MODES.find(item => item.id === mode)?.label ?? "Naturelle";
}
