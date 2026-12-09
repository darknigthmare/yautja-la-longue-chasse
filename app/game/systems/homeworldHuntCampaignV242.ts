/** Campaign authority for the V242 outing snapshot and its secured return. */
import type { SaveGame } from '../types';
import type { OpenWorldStateV225 } from './homeworldOpenWorldV225';
import { HOMEWORLD_REGION_IDS_V68, type HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { normalizeHomeworldContractsV68 } from './homeworldContractsV68';
import { OPEN_WORLD_V231 } from './homeworldTerrainV231';
import { activeInstanceZoneV241, instanceEntrancesV241 } from './homeworldInstancesV241';
import { normalizeHuntsCampaignV242, type HuntsSetupV242 } from './homeworldHuntsV242';

export function huntsSetupFromSaveV242(save: SaveGame): HuntsSetupV242 {
  const campaign = normalizeHuntsCampaignV242(save.homeworldHuntsV242, save.createdAt);
  const historical = save.homeworld.expeditions as Partial<Record<HomeworldRegionIdV68, unknown>>;
  const regionalReports = new Set(normalizeHomeworldContractsV68(save.homeworld.contractsV68).entries
    .filter(entry => entry.status === 'completed').flatMap(entry => entry.stages.filter(stage => stage.proof && stage.reportTick !== null).map(stage => stage.regionId)));
  return { rankId: save.profile.rankId, expeditions: HOMEWORLD_REGION_IDS_V68.filter(id => !!historical[id] || regionalReports.has(id)
    || campaign?.completedContracts.includes(`cave-${id}-survey`)).sort(),
    completedContracts: [...(campaign?.completedContracts ?? [])].sort() };
}

/** Recovery from the wild is allowed, but only a real home/clan return secures hunt loot. */
export function huntReturnSecuredV242(state: OpenWorldStateV225): boolean {
  if (state.health <= 0 || state.mode !== 'foot' && state.condition <= 0) return false;
  const zone = activeInstanceZoneV241(state);
  if (zone) return zone.kind === 'clan-hall' || zone.kind === 'capital';
  if (Math.hypot(state.x - OPEN_WORLD_V231.capital.x, state.y - OPEN_WORLD_V231.capital.y) <= OPEN_WORLD_V231.capital.radius) return true;
  return instanceEntrancesV241().some(entry => entry.kind !== 'cave' && Math.hypot(state.x - entry.x, state.y - entry.y) <= 180);
}
