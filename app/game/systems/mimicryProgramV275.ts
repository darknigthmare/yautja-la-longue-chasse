import { DEFAULT_MIMICRY_CONFIGURATION_V275, normalizeMimicryConfigurationV275,
  type MimicryConfigurationV275, type MimicryPlacementV275 } from "./mimicryTrapsV275";

export type MimicryProgrammableGearV275 = "audio-decoy" | "snare";
export interface MimicryDeviceProgramV275 extends MimicryConfigurationV275 {
  readonly placement: MimicryPlacementV275;
}
/** Choices for future deployments. Deployed traps keep their own frozen copy. */
export interface MimicryProgramV275 {
  readonly version: 1;
  readonly "audio-decoy": MimicryDeviceProgramV275;
  readonly snare: MimicryDeviceProgramV275 & { readonly placement: "throw" | "ground" };
}
export const DEFAULT_MIMICRY_PROGRAM_V275: Readonly<MimicryProgramV275> = Object.freeze({
  version: 1,
  "audio-decoy": Object.freeze({ ...DEFAULT_MIMICRY_CONFIGURATION_V275, placement: "throw" as const }),
  snare: Object.freeze({ ...DEFAULT_MIMICRY_CONFIGURATION_V275, placement: "throw" as const }),
});

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Old saves without this optional program get the same conservative presets. */
export function normalizeMimicryProgramV275(value: unknown, availableClipIds?: readonly string[]): MimicryProgramV275 {
  const raw = object(value) && value.version === 1 ? value : {};
  const decoy = object(raw["audio-decoy"]) ? raw["audio-decoy"] : {};
  const snare = object(raw.snare) ? raw.snare : {};
  return {
    version: 1,
    "audio-decoy": { ...normalizeMimicryConfigurationV275(decoy, availableClipIds),
      placement: decoy.placement === "ground" || decoy.placement === "corpse" ? decoy.placement : "throw" },
    snare: { ...normalizeMimicryConfigurationV275(snare, availableClipIds),
      placement: snare.placement === "ground" ? "ground" : "throw" },
  };
}

/** Cloning an admitted checkpoint must not silently remove captured clips. */
export function cloneMimicryProgramV275(program: MimicryProgramV275): MimicryProgramV275 {
  return { version: 1, "audio-decoy": { ...program["audio-decoy"] }, snare: { ...program.snare } };
}

/** All input methods use the same validation, including a forged DOM option value. */
export function updateMimicryProgramV275(
  program: MimicryProgramV275, gearId: MimicryProgrammableGearV275,
  changes: Partial<MimicryDeviceProgramV275>, availableClipIds?: readonly string[],
): MimicryProgramV275 {
  if (gearId !== "audio-decoy" && gearId !== "snare") return normalizeMimicryProgramV275(program, availableClipIds);
  return normalizeMimicryProgramV275({ ...program, [gearId]: { ...program[gearId], ...changes } }, availableClipIds);
}
