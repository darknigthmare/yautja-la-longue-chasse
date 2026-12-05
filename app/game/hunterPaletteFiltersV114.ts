import type { ArmorTintId, DreadTintId, HunterSkinId } from "./types";
import { HUNTER_SKIN_TONES } from "./hunterSkinTones.ts";

/** Shared grades for the base anatomy in the DOM and hunt Canvas. */
export const HUNTER_SKIN_FILTERS_V114 = Object.freeze(Object.fromEntries(
  HUNTER_SKIN_TONES.map(({ id, filter }) => [id, filter]),
)) as Readonly<Record<HunterSkinId, string>>;

export const HUNTER_DREAD_FILTERS_V114: Readonly<Record<DreadTintId, string>> = Object.freeze({
  obsidian: "saturate(.72) brightness(.68) contrast(1.22)",
  umber: "sepia(.54) saturate(.9) brightness(.76)",
  ashen: "grayscale(.82) brightness(1.05) contrast(.94)",
  copper: "sepia(.7) saturate(1.35) hue-rotate(332deg) brightness(.94)",
  bone: "grayscale(.62) sepia(.22) brightness(1.16) contrast(.96)",
  moss: "sepia(.65) hue-rotate(62deg) saturate(.9) brightness(.78)",
  "blue-black": "sepia(.28) hue-rotate(165deg) saturate(.7) brightness(.59) contrast(1.23)",
});

export const HUNTER_ARMOR_FILTERS_V114: Readonly<Record<ArmorTintId, string>> = Object.freeze({
  gunmetal: "brightness(1)",
  bronze: "sepia(.48) saturate(1.22) hue-rotate(346deg) brightness(1.02)",
  obsidian: "saturate(.68) brightness(.58) contrast(1.2)",
  crimson: "sepia(.82) saturate(1.6) hue-rotate(310deg) brightness(.87)",
  rust: "sepia(.72) saturate(1.22) hue-rotate(338deg) brightness(.84)",
  bone: "grayscale(.8) sepia(.19) brightness(1.18) contrast(.96)",
  jade: "sepia(.57) hue-rotate(72deg) saturate(.94) brightness(.87)",
});
