import type { HunterAppearance } from "./types";
import type { HunterOfficialVariantV181 } from "./hunterOfficialVariantsV181";
import { HUNTER_BODY_OPTIONS_V178, selectHunterBodyV178 } from "./hunterAppearanceControlsV178";

/** A native mask/armor/dread selection cannot be visible under a user body.
 * UI names this explicit switch before applying the existing native-body action. */
export function hunterOfficialNativeBodyTargetV251(appearance: HunterAppearance, reference: HunterOfficialVariantV181) {
  return appearance.userVariant && reference.native
    ? HUNTER_BODY_OPTIONS_V178.find(body => body.id === appearance.bodyMorphId) ?? null : null;
}

export function prepareHunterOfficialNativeBodyV251(appearance: HunterAppearance, reference: HunterOfficialVariantV181): HunterAppearance {
  const target = hunterOfficialNativeBodyTargetV251(appearance, reference);
  return target ? selectHunterBodyV178(appearance, target.id) : appearance;
}

/** A remembered source is not proof that its native pixels are still selected. */
export function hunterOfficialNativePartAppliedV251(appearance: HunterAppearance, reference: HunterOfficialVariantV181): boolean {
  return !!reference.native && !appearance.userVariant
    && appearance[reference.native.field] === reference.native.value;
}
