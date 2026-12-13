import type { HunterAppearance } from "./types";
import { YAUTJA_FACE_REGISTRATION_V267, type YautjaFaceRegistrationV264, type YautjaFaceSampleV267 } from "./facialPerformanceV267";

/** Normalized landmarks inspected on the installed head PNGs. The frontal
 * Hornhead/Spiked artwork cannot reuse the native three-quarter Classic eyes.
 * These are runtime registrations, not a certification of the source artwork. */
export const MODULAR_FACE_REGISTRATION_V264: Readonly<Record<string, YautjaFaceRegistrationV264>> = Object.freeze({
  "observations-hornhead": { forehead: [.50,.37], leftEye: [.35,.55], rightEye: [.66,.55],
    upperLeft: [.29,.61], upperRight: [.71,.61], lowerLeft: [.35,.73], lowerRight: [.66,.73], mouth: [.50,.69], spread: .95 },
  // head-front-v264.png: the original crown-only crop contained no readable
  // face. The new exposed lower face is an authored reconstruction, not a
  // reference for the anatomy hidden behind the NECA respirator.
  "observations-spiked-tail": { forehead: [.50,.455], leftEye: [.407,.562], rightEye: [.602,.562],
    upperLeft: [.405,.625], upperRight: [.604,.625], lowerLeft: [.411,.738], lowerRight: [.596,.738], mouth: [.505,.694], spread: .80 },
  "observations-upgraded": { forehead: [.50,.35], leftEye: [.39,.50], rightEye: [.62,.50],
    upperLeft: [.34,.57], upperRight: [.67,.57], lowerLeft: [.33,.70], lowerRight: [.67,.70], mouth: [.50,.64], spread: 1.12 },
});

export function hunterFaceRegistrationV264(appearance: Pick<HunterAppearance,"bodyMorphId">,
  variantId?: string): YautjaFaceRegistrationV264 {
  return variantId && MODULAR_FACE_REGISTRATION_V264[variantId]
    || YAUTJA_FACE_REGISTRATION_V267[appearance.bodyMorphId];
}

/** One composition contract is used by the animated DOM head and the hunt Canvas. */
export function hunterFaceSampleV264(sample: YautjaFaceSampleV267,
  appearance: Pick<HunterAppearance,"bodyMorphId"|"faceMandiblesIdV180"|"faceTusksIdV264">,
  variantId?: string): YautjaFaceSampleV267 {
  const registration = hunterFaceRegistrationV264(appearance, variantId);
  const spread = registration.spread / YAUTJA_FACE_REGISTRATION_V267[sample.family].spread;
  const shaped = appearance.faceMandiblesIdV180 === "asymmetric" || appearance.faceMandiblesIdV180 === "broken-tusk"
    || !!appearance.faceTusksIdV264 && appearance.faceTusksIdV264 !== "natural";
  return { ...sample, registration, mandibles: {
      upperLeft: sample.mandibles.upperLeft * spread, upperRight: sample.mandibles.upperRight * spread,
      lowerLeft: sample.mandibles.lowerLeft * spread, lowerRight: sample.mandibles.lowerRight * spread,
    },
    anatomy: shaped ? { mandibles: appearance.faceMandiblesIdV180, tusks: appearance.faceTusksIdV264 } : undefined };
}
