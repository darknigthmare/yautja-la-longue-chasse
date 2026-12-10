/** The campaign owns the V243 snapshot; live journal state never supplies rewards. */
import type { SaveGame } from '../types';
import { huntContentSetupFromCampaignV243, type HuntContentSetupV243 } from './homeworldHuntDiscoveryV243';

export function huntContentSetupFromSaveV243(save: SaveGame): HuntContentSetupV243 {
  return huntContentSetupFromCampaignV243(save.homeworldHuntContentV243, save.createdAt);
}
