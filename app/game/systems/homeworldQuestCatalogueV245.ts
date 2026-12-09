/** Action-led V245 stories; V244 stays immutable for recorded outings. */
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { RegionalQuestDefinitionV245 } from './homeworldQuestTypesV245';
import ash from '../data/quests-v245/ash-marches.json';
import glass from '../data/quests-v245/glass-desert.json';
import pillar from '../data/quests-v245/pillar-jungle.json';
import luminous from '../data/quests-v245/luminous-marshes.json';
import storm from '../data/quests-v245/storm-chain.json';
import coast from '../data/quests-v245/leviathan-coast.json';
import thermal from '../data/quests-v245/thermal-caves.json';
import cold from '../data/quests-v245/cold-crown.json';
import ruins from '../data/quests-v245/first-city-ruins.json';
import reserve from '../data/quests-v245/forbidden-reserve.json';

export const HOMEWORLD_QUESTS_V245: readonly RegionalQuestDefinitionV245[] =
  [ash, glass, pillar, luminous, storm, coast, thermal, cold, ruins, reserve].flat() as unknown as RegionalQuestDefinitionV245[];
const byId = new Map(HOMEWORLD_QUESTS_V245.map(quest => [quest.id, quest]));
const byRegion = new Map<HomeworldRegionIdV68, readonly RegionalQuestDefinitionV245[]>();
export const regionalQuestByIdV245 = (id: string): RegionalQuestDefinitionV245 | undefined => byId.get(id);
export function regionalQuestsForV245(region: HomeworldRegionIdV68): readonly RegionalQuestDefinitionV245[] {
  let quests = byRegion.get(region);
  if (!quests) { quests = Object.freeze(HOMEWORLD_QUESTS_V245.filter(quest => quest.regionId === region)); byRegion.set(region, quests); }
  return quests;
}
