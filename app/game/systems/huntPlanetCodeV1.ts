/**
 * Épreuve d'honneur propre à chaque planète (chasses 4 à 8).
 *
 * Bible, « Chasses non linéaires » : chaque monde a ses objectifs d'honneur
 * facultatifs. Une épreuve ne rapporte qu'un bonus : la manquer ne retire rien
 * et n'est pas une infraction. Elle reste séparée des `honorRules` communes,
 * que lisent le tribunal et les niveaux hébergés.
 *
 * Une faute s'inscrit au journal d'honneur (valeur 0) dès qu'elle survient :
 * les points de reprise la gardent donc sans nouveau champ de sauvegarde.
 */
import data from "../data/huntPlanetCodeV1.json";
import type { HonorEvent, MissionId } from "../types";

export type HuntPlanetConditionV1 =
  | "one-head-at-a-time" | "unheard-crossing" | "clear-of-the-abyss" | "no-energy-weapon" | "guardian-hand-to-hand";

export interface HuntPlanetCodeV1 {
  readonly condition: HuntPlanetConditionV1;
  readonly label: string;
  readonly description: string;
  /** Phrase affichée au moment de la faute. */
  readonly broken: string;
  readonly bonus: number;
}

/** Ce que la chasse a observé depuis le pas précédent. */
export interface HuntPlanetFactsV1 {
  readonly scanComplete: boolean;
  readonly heard: number;
  readonly hazardTouched: boolean;
  readonly energyWeaponUsed: boolean;
  readonly headLeftWounded: boolean;
  readonly bossStruckFromRange: boolean;
}

const MISSIONS = data.missions as unknown as Partial<Record<MissionId, HuntPlanetCodeV1>>;

export const huntPlanetCodeV1 = (missionId: MissionId): HuntPlanetCodeV1 | null => MISSIONS[missionId] ?? null;
export const huntPlanetCodeEventIdV1 = (missionId: MissionId): string => `planet-code:${missionId}`;

/** Une autre tête, entamée mais vivante, attend encore quand celle-ci est frappée. */
export function hydraHeadLeftWoundedV1(
  heads: { readonly morsure: number; readonly feinte: number; readonly bile: number },
  struck: "morsure" | "feinte" | "bile",
  maximum: number,
): boolean {
  return (["morsure", "feinte", "bile"] as const).some((head) =>
    head !== struck && heads[head] > 0 && heads[head] < maximum / 3 - data.headScratch);
}

/** Vrai si les faits de ce pas rompent l'épreuve de la planète. */
export function huntPlanetCodeBrokenV1(missionId: MissionId, facts: HuntPlanetFactsV1): boolean {
  switch (huntPlanetCodeV1(missionId)?.condition) {
    case "one-head-at-a-time": return facts.headLeftWounded;
    case "unheard-crossing": return !facts.scanComplete && facts.heard >= data.heardFrom;
    case "clear-of-the-abyss": return facts.hazardTouched;
    case "no-energy-weapon": return facts.energyWeaponUsed;
    case "guardian-hand-to-hand": return facts.bossStruckFromRange;
    default: return false;
  }
}

/** Ligne du journal : faute immédiate, ou épreuve tenue à la fin d'une chasse réussie. */
export function huntPlanetCodeEventV1(missionId: MissionId, held: boolean): HonorEvent | null {
  const code = huntPlanetCodeV1(missionId);
  return code && {
    id: huntPlanetCodeEventIdV1(missionId),
    label: `${held ? "Épreuve tenue" : "Épreuve manquée"} : ${code.label}`,
    value: held ? code.bonus : 0,
    kind: "objective",
  };
}
