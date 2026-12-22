/**
 * Trophées portés : ce que les proies en font pendant la chasse.
 *
 * Les effets viennent de `wornTrophyEffectsV147` (bible, « Trophées : usages »
 * et « Équipement et IA des humains »). Ce module les traduit en réglages de
 * décision, sans modifier la perception : une proie ne réagit qu'à un trophée
 * qu'elle peut voir. Les valeurs sont des propositions d'équilibrage.
 */
import type { SaveGame } from "../types";
import type { AiBrain, AiConfig } from "./huntSystems";
import { wornTrophyEffectsV147 } from "./trophyUsagesV147";

export interface WornTrophyHuntV1 {
  readonly moralePressure: number;
  readonly isolatedXenomorphsFlee: boolean;
  readonly soldiersAggressive: boolean;
}

export const WORN_TROPHY_HUNT_TUNING_V1 = Object.freeze({
  /** Contact visuel à partir duquel le trophée est reconnaissable. */
  seenFrom: 0.34,
  /** Hausse du seuil de fuite par point de pression, puis son plafond. */
  fleePerPressure: 0.02,
  fleeCeiling: 0.24,
  /** Un Xénomorphe acculé à cette distance se bat quand même. */
  corneredRange: 150,
  /** Secondes sans contact avant qu'une bête effrayée se remette à chercher. */
  calmAfterSeconds: 2.5,
  soldierFleeFactor: 0.35,
  soldierSearchFactor: 1.5,
  soldierRangeFactor: 0.75,
});

/** Photographie des trophées portés au départ. Rien de porté : aucun effet, aucune donnée. */
export function wornTrophyHuntV1(save: Pick<SaveGame, "trophies" | "trophyUsagesV147">): WornTrophyHuntV1 | null {
  const worn = wornTrophyEffectsV147(save as SaveGame);
  if (!worn.wornTrophyIds.length) return null;
  const has = (id: string) => worn.reactions.some((reaction) => reaction.id === id);
  return Object.freeze({
    moralePressure: worn.moralePressure,
    isolatedXenomorphsFlee: has("xeno-isolated-flee"),
    soldiersAggressive: has("soldiers-aggressive"),
  });
}

export interface WornTrophyWitnessV1 {
  readonly species: "xenomorph" | "soldier" | "other";
  readonly boss: boolean;
  readonly visualContact: number;
  readonly targetDistance: number;
  readonly alliesInRange: number;
  readonly healthRatio: number;
}

export interface WornTrophyDecisionV1 {
  readonly config: AiConfig;
  readonly brain: AiBrain;
  readonly reaction: "flee" | "provoked" | null;
}

/** Réglages de décision d'un témoin pour ce pas. Les entrées ne sont jamais modifiées. */
export function wornTrophyDecisionV1(
  worn: WornTrophyHuntV1,
  witness: WornTrophyWitnessV1,
  config: AiConfig,
  brain: AiBrain,
): WornTrophyDecisionV1 {
  const tuning = WORN_TROPHY_HUNT_TUNING_V1;
  const seen = !witness.boss && witness.visualContact >= tuning.seenFrom;
  if (witness.species === "xenomorph" && worn.isolatedXenomorphsFlee && !witness.boss) {
    if (seen && witness.alliesInRange === 0 && witness.targetDistance > tuning.corneredRange) {
      return { config: { ...config, fleeHealthRatio: 4 }, brain, reaction: "flee" };
    }
    // The fright ends with the sight of the skull: a healthy beast resumes its search.
    if (brain.mode === "flee" && witness.healthRatio > config.fleeHealthRatio * 1.25 &&
        brain.lostContactSeconds >= tuning.calmAfterSeconds) {
      return { config, brain: { ...brain, mode: "search", timeInMode: 0 }, reaction: null };
    }
    return { config, brain, reaction: null };
  }
  if (!seen) return { config, brain, reaction: null };
  if (witness.species === "soldier" && worn.soldiersAggressive) {
    return {
      config: {
        ...config,
        fleeHealthRatio: config.fleeHealthRatio * tuning.soldierFleeFactor,
        searchSeconds: config.searchSeconds * tuning.soldierSearchFactor,
        preferredRange: config.preferredRange * tuning.soldierRangeFactor,
      },
      brain,
      reaction: "provoked",
    };
  }
  return {
    config: {
      ...config,
      fleeHealthRatio: config.fleeHealthRatio *
        (1 + Math.min(tuning.fleeCeiling, worn.moralePressure * tuning.fleePerPressure)),
    },
    brain,
    reaction: null,
  };
}
