import type { HunterAppearance, Loadout } from "../types";

/**
 * Two ORIGINAL Yautja cadets. Their recruitments are owned by the existing
 * companionResidence network. This is a safe runtime fallback using the
 * project's six native body morphs; it is NOT a certified new 1:1 sprite pack.
 * Field deployment uses the existing triad/extraction engine after an earned accord and installed berth. Six loyalty chapters and XP remain separate production tasks.
 */
export const ACOLYTE_PROFILES_V1 = [
  { id: "cadet-sable", name: "Saar-Kesh", discipline: "Pisteur", bodyMorph: "young", skinId: "ochre-mottle",
    signature: "Lire la piste et protéger le partenaire", loyaltyArcId: "LOY-ORIGINAL-TRACKER-09" },
  { id: "cadet-cendre", name: "Vrakh-Sen", discipline: "Garde", bodyMorph: "young", skinId: "ashen-mottle",
    signature: "Tenir le passage sans accuser sans preuve", loyaltyArcId: "LOY-ORIGINAL-GUARD-10" },
] as const;
export type AcolyteCandidateIdV1 = typeof ACOLYTE_PROFILES_V1[number]["id"];
export const acolyteProfileV1 = (id: unknown) => ACOLYTE_PROFILES_V1.find(profile => profile.id === id);
export const isAcolyteCandidateV1 = (id: unknown): id is AcolyteCandidateIdV1 => acolyteProfileV1(id) !== undefined;

export function acolyteAppearanceV1(id: AcolyteCandidateIdV1): HunterAppearance {
  const ash = id === "cadet-cendre";
  return {
    presetId: "custom", bodyMorphId: "young", headStyleId: "legacy-clan",
    skinId: ash ? "ashen-mottle" : "ochre-mottle",
    biomaskId: "jungle", dreadStyleId: ash ? "braided" : "ringed",
    dreadTintId: "obsidian", armorStyleId: "classic",
    armorTintId: ash ? "gunmetal" : "bronze",
    trophyAdornmentId: "none", laserColorId: ash ? "amber" : "cyan",
  };
}

export function acolyteLoadoutV1(id: AcolyteCandidateIdV1): Loadout {
  return {
    armorId: "hunter", weaponIds: ["wristblades", "combistick"],
    gearIds: id === "cadet-cendre" ? ["motion-sensor", "snare"] : ["motion-sensor", "audio-decoy"],
  };
}
