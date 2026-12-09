import type { HunterAppearance } from "./types";
import { clearWristComputerV254 } from "./hunterWristComputerV254";
import { gauntletCampaignEquipV134 } from "./systems/gauntletCampaignV134";

/** Prepare both fields for the existing single campaign-save transaction.
 * A denied choice cannot clear the visual that is currently equipped. */
export function hunterCampaignGauntletSelectionV258(
  save: Parameters<typeof gauntletCampaignEquipV134>[0] & { appearance: HunterAppearance }, id: string,
) {
  const claim = gauntletCampaignEquipV134(save, id);
  return { ...claim, appearance: claim.ok && claim.archive
    ? clearWristComputerV254(save.appearance) : save.appearance };
}
