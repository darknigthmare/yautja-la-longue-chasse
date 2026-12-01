import type { EarthFieldGoal, EarthFieldView } from "./earthFieldContracts";

export const EARTH_TARGET_MARKS = {
  armed: { color: "Rouge", label: "Proie armée et digne", rule: "Chasse autorisée." },
  principal: { color: "Or", label: "Proie principale", rule: "Objectif du contrat." },
  civilian: { color: "Blanc", label: "Non-combattant", rule: "Interdiction de frapper." },
  uncertain: { color: "Jaune", label: "Contact incertain", rule: "Approche à une case et scanne de nouveau." },
  specialist: { color: "Bleu", label: "Équipe ARGOS ou OWLF", rule: "Unité spécialisée." },
  apex: { color: "Vert", label: "Faune apex", rule: "Chasse autorisée si la proie est digne." },
  protected: { color: "Gris barré", label: "Espèce protégée", rule: "Défense uniquement en cas d’attaque." },
} as const;
export type EarthTargetMark = keyof typeof EARTH_TARGET_MARKS;
export type EarthScanTarget = { name: string; mark: Exclude<EarthTargetMark, "uncertain">; at?: { x: number; lane: 0 | 1 | 2 } };

/** A scan resolves an authored contact within one grid step. A longer reading
 * is tentative and never discloses the contract actor's name or allegiance. */
export function earthTargetReading(goal: EarthFieldGoal | null, view: EarthFieldView) {
  if (!goal?.contact) return null;
  const at = goal.contact.at ?? goal.at;
  const distance = Math.abs(at.x - view.x) + Math.abs(at.lane - view.lane);
  const stored = view.targetMarks?.[goal.id];
  const next = distance <= 1 ? goal.contact.mark : "uncertain";
  return {
    at, distance, stored, next,
    canScan: view.mode === "analysis" && distance <= 4 && stored !== goal.contact.mark && stored !== next,
  } as const;
}
