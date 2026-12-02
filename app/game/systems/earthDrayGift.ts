import type { EarthFieldJournal } from "./earthFieldJournal";
import { EARTH_WARRIOR_GIFTS, earthWarriorGiftStatus } from "./earthWarriorGifts";

export { EARTH_GIFT_HONOR as EARTH_DRAY_GIFT_HONOR, type EarthFieldEra } from "./earthWarriorGifts";
export const EARTH_DRAY_CONTRACT = EARTH_WARRIOR_GIFTS["dray-plates"].source;
export const drayPlateStatus = (journal: EarthFieldJournal) => earthWarriorGiftStatus(journal, "dray-plates");
