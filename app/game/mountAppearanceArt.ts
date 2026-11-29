import type { AnimalSprite } from "./animalAppearanceCanvas";
import { mountExpeditionV153 } from "./systems/mobility/mountExpeditionsV153";
import { KHA_RHA_PORTRAIT_V156, WAR_KHA_RHA_ID_V156, WAR_KHA_RHA_PORTRAIT_V156 } from "./systems/mobility/mountTournamentV156";

const alphaBounds: Record<string, NonNullable<AnimalSprite["alphaBounds"]>> = {
  kha_rha: [27, 0, 1518, 1024],
  war_kha_rha: [0, 0, 1488, 1024],
  forest_stalker_mount: [25, 0, 1520, 1024],
  sand_mauler: [0, 17, 1516, 1008],
  stoneback: [0, 0, 1520, 1024],
  ice_fang: [0, 0, 1518, 1024],
};
const sprites = new Map<string, AnimalSprite>();

export function mountAppearanceArt(mountId: string): AnimalSprite | undefined {
  const imagePath = mountId === "kha_rha" ? KHA_RHA_PORTRAIT_V156
    : mountId === WAR_KHA_RHA_ID_V156 ? WAR_KHA_RHA_PORTRAIT_V156 : mountExpeditionV153(mountId)?.portrait;
  if (!imagePath) return undefined;

  let sprite = sprites.get(imagePath);
  if (!sprite) {
    sprite = { imagePath, facing: "left", alphaBounds: alphaBounds[mountId] };
    sprites.set(imagePath, sprite);
  }
  return sprite;
}
