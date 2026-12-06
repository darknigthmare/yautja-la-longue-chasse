import records from "../data/islesAltarFragmentsV211.json" with { type: "json" };
import verdant from "../data/islesFreeHuntV1.json" with { type: "json" };
import type {IslesProfileV1} from "./islesSaveV1";

export const altarChapters = [
  "Verdant et The Shallows", "Tallgrass et Saltmarsh", "Redmesa et Hollowpine",
  "Ember et Frost Isle", "Calder et les îlots",
];

// F01–F05 keep the same IDs and inscriptions in both versions of Verdant.
const originalText = new Map(verdant.fragments.map(f => [f.id, f.text]));
export const altarFragments = records.map(f => ({...f, text: originalText.get(f.id) ?? f.text!}));

export function recoveredAltarCount(ids: readonly string[]) {
  return altarFragments.filter(f => ids.includes(f.id)).length;
}

export function altarCodexEntry(fragment: {id: string; text: string}) {
  return "Fragment " + fragment.id + " — " + fragment.text;
}

export function recordAltarFragment(profile: Pick<IslesProfileV1, "fragments" | "codex">, fragment: {id: string; text: string}) {
  if (profile.fragments.includes(fragment.id)) return false;
  profile.fragments.push(fragment.id);
  const entry = altarCodexEntry(fragment);
  if (!profile.codex.includes(entry)) profile.codex.push(entry);
  return true;
}

export function nearbyAltarFragments(ids: readonly string[], actor: {x: number; z: number}, range: number) {
  return altarFragments.filter(f => Math.abs(f.x - actor.x) <= range && Math.abs(f.z - actor.z) <= range &&
    Math.hypot(f.x - actor.x, f.z - actor.z) <= range && !ids.includes(f.id));
}

export function altarFragmentArt(id: string) {
  return "/game/interface/v211/isles-fragments/" + id + ".webp";
}
