import type { GameSettings, HunterAppearance, Loadout, PlayerInventory, SaveGame } from "../types";
import { resolveHunterPresentationV3, type HunterAppearanceIdentityV3 } from "../systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "../save";
import { mainMenuShipContextV81 } from "../systems/mainMenuModesV81";
import { normalizeShipProgression,SHIP_PROGRESSION_STORAGE_KEY } from "../systems/progression";
import type {ShipId} from "../shipCatalogue";
import {readHunterGauntletV133} from "../systems/useHunterGauntletV133";
import {createIslesFieldcraftSnapshot,type IslesFieldcraftSnapshotV268} from "./islesFieldcraftV268";
import {createIslesHunterSupportSnapshotV268,type IslesHunterSupportSnapshotV268} from "./islesHunterSupportV268";
import type {CustomizationV146} from "../systems/hunterCustomizationV146";

/** Read-only snapshot. Equipment use and Isles rewards never mutate this campaign object. */
export interface IslesHunterLoadoutV268 {
  appearance: HunterAppearance;
  /** Local campaign identity; the network keeps its independent session/player IDs. */
  appearanceIdentityV3?: HunterAppearanceIdentityV3;
  loadout: Loadout;
  settings: GameSettings;
  upgrades: Pick<PlayerInventory,"weaponUpgrades"|"armorUpgrades"|"gearUpgrades">;
  shipId?:ShipId;
  fieldcraft:IslesFieldcraftSnapshotV268;
  support:IslesHunterSupportSnapshotV268;
  gauntletVariantId:string;
  heavyWearV146?:CustomizationV146["heavyWear"];
  outfitName: string | null;
}
export function islesHunterLoadoutV268(save: SaveGame,options:{shipId?:ShipId;storage?:Pick<Storage,"getItem">|null}={}): IslesHunterLoadoutV268 {
  const worn = resolveHunterPresentationV3(save,"campaign",normalizeHunterAppearanceV146);
  return {
    appearance:structuredClone(worn.appearance),
    appearanceIdentityV3:{...worn.identity},
    loadout:{armorId:save.loadout.armorId,weaponIds:[...save.loadout.weaponIds],gearIds:[...save.loadout.gearIds]},
    settings:structuredClone(save.settings),outfitName:worn.outfitName,
    upgrades:{weaponUpgrades:{...save.inventory.weaponUpgrades},armorUpgrades:{...save.inventory.armorUpgrades},gearUpgrades:{...save.inventory.gearUpgrades}},
    shipId:options.shipId,fieldcraft:createIslesFieldcraftSnapshot(save),support:createIslesHunterSupportSnapshotV268(save,{shipId:options.shipId}),
    gauntletVariantId:readHunterGauntletV133(options.storage??null,save.createdAt,save.profile.rankId,new Map(),save.gauntletV134),
    heavyWearV146:save.customizationV146?.heavyWear?structuredClone(save.customizationV146.heavyWear):undefined,
  };
}

/** Read the matching campaign's real selected ship, without migration writes or default ownership. */
export function islesSelectedShipV268(save:SaveGame,storage:Pick<Storage,"getItem">|null):ShipId|undefined {
  if(!storage)return undefined;
  try{
    const raw=storage.getItem(SHIP_PROGRESSION_STORAGE_KEY);
    if(!raw||!mainMenuShipContextV81(save,{getItem:()=>raw}).personalShipAvailable)return undefined;
    return normalizeShipProgression(JSON.parse(raw),save,save.updatedAt).selectedShipId;
  }catch{return undefined;}
}
