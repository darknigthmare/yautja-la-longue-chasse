import type { DreadTintId } from "./types";

/** The modular hair compositor and workshop swatches share these pigments. */
export const HUNTER_DREAD_PIGMENTS_V264 = {
  obsidian: "#17181b", umber: "#4b3428", ashen: "#8a8881", copper: "#9e623e",
  bone: "#c9bea2", moss: "#59663e", "blue-black": "#263948",
} as const satisfies Record<DreadTintId, string>;
