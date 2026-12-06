import ash from '../data/quests-v244/ash-marches.json';
import glass from '../data/quests-v244/glass-desert.json';
import jungle from '../data/quests-v244/pillar-jungle.json';
import marsh from '../data/quests-v244/luminous-marshes.json';
import storm from '../data/quests-v244/storm-chain.json';
import coast from '../data/quests-v244/leviathan-coast.json';
import thermal from '../data/quests-v244/thermal-caves.json';
import cold from '../data/quests-v244/cold-crown.json';
import ruins from '../data/quests-v244/first-city-ruins.json';
import reserve from '../data/quests-v244/forbidden-reserve.json';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { RegionalQuestDefinitionV244 } from './homeworldQuestTypesV244';

/** Authored data, checked by the catalogue audit before publication.
 * One entry is a complete quest; its acts and mutually exclusive branches are
 * never counted as additional quests. Existing V242/V243 contracts remain separate. */
export const HOMEWORLD_QUESTS_V244: readonly RegionalQuestDefinitionV244[] =
  [ash, glass, jungle, marsh, storm, coast, thermal, cold, ruins, reserve].flat() as unknown as RegionalQuestDefinitionV244[];
const byId = new Map(HOMEWORLD_QUESTS_V244.map(quest => [quest.id, quest]));
const byRegion = new Map<HomeworldRegionIdV68, readonly RegionalQuestDefinitionV244[]>();
for (const quest of HOMEWORLD_QUESTS_V244) {
  if (!byRegion.has(quest.regionId)) byRegion.set(quest.regionId, HOMEWORLD_QUESTS_V244.filter(item => item.regionId === quest.regionId));
}
export function regionalQuestByIdV244(id: string): RegionalQuestDefinitionV244 | undefined { return byId.get(id); }
export function regionalQuestsForV244(region: HomeworldRegionIdV68): readonly RegionalQuestDefinitionV244[] { return byRegion.get(region) ?? []; }
