import { isHexColorV188, type CasterAssemblyV188, type HexColorV188, type HunterAssembliesV188 } from "./hunterAssembliesV188";
import { PRODUCED_ARSENAL, type ProducedArsenalSelections } from "./producedArsenal";

export const CASTER_WORKSHOP_MODELS_V1 = Object.freeze(PRODUCED_ARSENAL.filter(entry => entry.binding.id === "plasma-caster"));
export type CasterPigmentV1 = NonNullable<CasterAssemblyV188["colors"]>;
/** These are freely chosen workshop palettes, not colour measurements from a film. */
export const CASTER_WORKSHOP_PALETTES_V1: readonly { id: string; label: string; colors: CasterPigmentV1 }[] = [
  { id: "dark-steel", label: "Acier sombre", colors: { base: "#393d3f", articulation: "#707978", cannon: "#646e70" } },
  { id: "aged-bronze", label: "Bronze patiné", colors: { base: "#494235", articulation: "#746e59", cannon: "#95805d" } },
  { id: "clan-red", label: "Marques rouges", colors: { base: "#343939", articulation: "#6e7472", cannon: "#883e35" } },
];

/** Only the model identity changes. Inventory, capacity and family unlocks stay
 * with the existing arsenal reducer; this editor cannot award an item. */
export function casterWorkshopSelectionV1(current: ProducedArsenalSelections | undefined, modelId: string): ProducedArsenalSelections | undefined {
  if (modelId && !CASTER_WORKSHOP_MODELS_V1.some(entry => entry.id === modelId)) return current;
  const next = { ...current };
  if (modelId) next["plasma-caster"] = modelId;
  else delete next["plasma-caster"];
  return Object.keys(next).length ? next : undefined;
}

export function setCasterPigmentsV1(assemblies: HunterAssembliesV188 | undefined, colors: CasterPigmentV1): HunterAssembliesV188 | undefined {
  const valid = Object.fromEntries(Object.entries(colors).filter(([key, value]) =>
    ["base", "articulation", "cannon", "energy"].includes(key) && isHexColorV188(value))) as CasterPigmentV1;
  if (!Object.keys(valid).length) return assemblies;
  const caster: CasterAssemblyV188 = assemblies?.caster ?? { baseId: "caster-base",
    articulationIds: ["caster-articulation-1"], cannonSegmentIds: ["caster-cannon-1"], mountSide: "reference" };
  return { ...assemblies, caster: { ...caster, colors: { ...caster.colors, ...valid } } };
}

export function clearCasterPigmentsV1(assemblies: HunterAssembliesV188 | undefined): HunterAssembliesV188 | undefined {
  if (!assemblies?.caster?.colors) return assemblies;
  const caster = { ...assemblies.caster };
  delete caster.colors;
  return { ...assemblies, caster };
}

export const CASTER_PREVIEW_DURATION_V1 = 4;
export function sampleCasterPreviewV1(seconds: number) {
  const t = Number.isFinite(seconds) ? Math.min(CASTER_PREVIEW_DURATION_V1, Math.max(0, seconds)) : 0;
  const smooth = (value: number) => { const p = Math.min(1, Math.max(0, value)); return p * p * (3 - 2 * p); };
  if (t < .25) return { phase: "Replié", deployment: 0, charge: 0, recoil: 0 };
  if (t < .85) return { phase: "Déploiement", deployment: smooth((t - .25) / .6), charge: 0, recoil: 0 };
  if (t < 1.3) return { phase: "Visée", deployment: 1, charge: 0, recoil: 0 };
  if (t < 2.4) return { phase: "Charge", deployment: 1, charge: (t - 1.3) / 1.1, recoil: 0 };
  if (t < 2.65) return { phase: "Tir", deployment: 1, charge: 1 - (t - 2.4) / .25, recoil: 1 - (t - 2.4) / .25 };
  if (t < 3.2) return { phase: "Retour en visée", deployment: 1, charge: 0, recoil: 0 };
  return { phase: "Repli", deployment: 1 - smooth((t - 3.2) / .65), charge: 0, recoil: 0 };
}

export function casterPigmentInputV1(value: string): HexColorV188 | undefined {
  return isHexColorV188(value) ? value : undefined;
}
