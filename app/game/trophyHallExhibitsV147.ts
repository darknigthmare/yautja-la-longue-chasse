import { enemyTrophyGameplayForDefinitionId } from "./enemyTrophyGameplayV18";
import { trophyWallVisualForDefinitionId } from "./trophyVisualRegistry";
import { mobilityTrophyHallSlots } from "./systems/mobility/ledger";
import { isPersonalShipTrophyDisplayV147 } from "./systems/trophyUsagesV147";
import type { TrophyDisplayPresentationV147 } from "./systems/trophyDisplayPresentationV147";
import type { SaveGame } from "./types";

export interface ShipTrophyExhibitV147 {
  id: string;
  label: string;
  image: string;
  presentation?: TrophyDisplayPresentationV147;
}

export function personalShipTrophyExhibitsV147(save: Pick<SaveGame, "mobilityV1" | "trophies" | "trophyUsagesV147">): ShipTrophyExhibitV147[] {
  const assignments = save.trophyUsagesV147?.assignments;
  return save.trophies.filter(trophy => isPersonalShipTrophyDisplayV147(assignments?.[trophy.id]))
    .sort((first, second) => Date.parse(second.claimedAt) - Date.parse(first.claimedAt))
    .flatMap(trophy => {
      const assignment = assignments?.[trophy.id];
      if (!isPersonalShipTrophyDisplayV147(assignment)) return [];
      const visual = trophyWallVisualForDefinitionId(trophy.definitionId) ?? enemyTrophyGameplayForDefinitionId(trophy.definitionId);
      return visual ? [{ id: trophy.id, label: visual.name, image: visual.runtimeUrl, presentation: assignment.presentation }] : [];
    }).slice(0, mobilityTrophyHallSlots(save.mobilityV1));
}
