import type { EarthFieldJournal } from "./earthFieldJournal";

export type EarthFieldEra = "E1" | "E3" | "E4";
export const EARTH_GIFT_HONOR = 40;

// Only a specific choice carried through a sealed sortie proves ownership.
export const EARTH_WARRIOR_GIFTS = {
  "carver-flintlock": { sign: "silex", name: "Pistolet à silex de la cargaison", region: "Kimberley",
    source: "T-CT-04A", location: "Caisses remises par Carver", goal: "surrender", choice: "spared-flintlock" },
  "wreck-sabre": { sign: "sabre", name: "Sabre de la barque", region: "Everglades", source: "T-AN-30-05",
    location: "Épave de la barque des pirates", goal: "marque", choice: "emporter" },
  "dray-plates": { sign: "plaque", name: "Plaques d’unité d’Ossian Dray", region: "Congo", source: "T-CT-07A",
    location: "Duel contre Dray", goal: "duel", choice: "vaincu" },
  "wreck-watch": { sign: "montre", name: "Montre à gousset de la cale", region: "Namib", source: "T-AN-30-11",
    location: "Objet humain retrouvé dans la cale du cargo", goal: "marque", choice: "emporter" },
  "lund-notebook": { sign: "carnet", name: "Carnet de Hanne Lund", region: "Mustang", source: "T-CT-15B",
    location: "Carnet confié par l’archéologue dans les grottes", goal: "copies", choice: "accept-notebook" },
} as const;
export type EarthWarriorGiftId = keyof typeof EARTH_WARRIOR_GIFTS;
export const EARTH_GIFT_IDS = Object.keys(EARTH_WARRIOR_GIFTS) as EarthWarriorGiftId[];
export const isEarthWarriorGift = (id: unknown): id is EarthWarriorGiftId =>
  typeof id === "string" && Object.hasOwn(EARTH_WARRIOR_GIFTS, id);
export const isEarthGiftSource = (contractId: string) => EARTH_GIFT_IDS.some(id => EARTH_WARRIOR_GIFTS[id].source === contractId);

export function earthWarriorGiftStatus(journal: EarthFieldJournal, id: EarthWarriorGiftId) {
  const gift = EARTH_WARRIOR_GIFTS[id];
  const report = journal.archives[gift.source];
  if (report?.stage !== "archived" || report.choices[gift.goal] !== gift.choice) return "absent";
  if (journal.miraGift === id || (id === "dray-plates" && journal.drayGift)) return "given";
  if (!report.departureEra) return "undated";
  return report.departureEra === "E4" ? "same-era" : "available";
}
