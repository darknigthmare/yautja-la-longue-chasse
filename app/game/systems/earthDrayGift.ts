import type { EarthFieldJournal } from "./earthFieldJournal";

export const EARTH_DRAY_CONTRACT = "T-CT-07A";
export const EARTH_DRAY_GIFT_HONOR = 40;
export type EarthFieldEra = "E1" | "E3" | "E4";

export function drayPlateStatus(journal: EarthFieldJournal) {
  const origin = journal.archives[EARTH_DRAY_CONTRACT];
  if (origin?.stage !== "archived" || origin.choices.duel !== "vaincu") return "absent";
  if (journal.drayGift) return "given";
  if (!origin.departureEra) return "undated";
  return origin.departureEra === "E4" ? "same-era" : "available";
}
