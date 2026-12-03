import {
  HUNTER_ALLOWED_BUILDS_V180, HUNTER_BODY_BUILD_OPTIONS_V180, HUNTER_LINEAGE_OPTIONS_V180,
} from "./hunterCustomizationV180.ts";
import type { HunterAppearance, HunterBodyBuildIdV180, HunterBodyMorphId } from "./types";

export type TrainingArchetypeKeyV214 =
  | `${"classic" | "elder" | "feral" | "huntress"}-${"lean" | "balanced" | "powerful"}`
  | `super-${"balanced" | "powerful" | "colossal"}`
  | `young-${"lean" | "balanced"}`;

export type TrainingStageV214 = "nursery" | "youth" | "portrait";
export type TrainingFacingV214 = "left" | "right";

export interface TrainingArchetypeV214 {
  readonly key: TrainingArchetypeKeyV214;
  readonly bodyMorphId: HunterBodyMorphId;
  readonly buildId: HunterBodyBuildIdV180;
  readonly label: string;
  readonly bodyLabel: string;
  readonly buildLabel: string;
}

/** The forge owns the names and the available combinations of body and build. */
export const TRAINING_ARCHETYPES_V214: readonly TrainingArchetypeV214[] = HUNTER_LINEAGE_OPTIONS_V180.flatMap(body =>
  HUNTER_ALLOWED_BUILDS_V180[body.id].map(buildId => {
    const build = HUNTER_BODY_BUILD_OPTIONS_V180.find(option => option.id === buildId)!;
    return {
      key: (body.id + "-" + buildId) as TrainingArchetypeKeyV214,
      bodyMorphId: body.id, buildId, bodyLabel: body.label, buildLabel: build.label,
      label: body.label + " · " + build.label,
    };
  }),
);

/** Presets and source profiles install their result in bodyMorphId. A missing
 * or obsolete build appears as Athlétique in the forge, including on older saves. */
export function trainingArchetypeV214(appearance?: Partial<HunterAppearance> | null): TrainingArchetypeV214 {
  const body = HUNTER_LINEAGE_OPTIONS_V180.find(option => option.id === appearance?.bodyMorphId);
  const bodyMorphId = body?.id ?? "classic";
  const selected = TRAINING_ARCHETYPES_V214.find(entry =>
    entry.bodyMorphId === bodyMorphId && entry.buildId === appearance?.bodyBuildIdV180);
  return selected ?? TRAINING_ARCHETYPES_V214.find(entry => entry.bodyMorphId === bodyMorphId && entry.buildId === "balanced")!;
}

export function trainingSpritePathV214(key: TrainingArchetypeKeyV214, stage: TrainingStageV214, facing: TrainingFacingV214) {
  return "/game/training/v214/" + key + "/" + stage + "-" + facing + ".png";
}
