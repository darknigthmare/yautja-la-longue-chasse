import portraits from '../data/homeworldVillageDutyV87.json';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { HOMEWORLD_VILLAGE_ACTIVITIES_V70, type VillageActivityKindV70, type VillageActivityV70 } from './homeworldVillageActivitiesV70';
import { HOMEWORLD_VILLAGE_CLANS_V115 } from './homeworldVillageServiceNpcsV115';

// Duty illustrations from the clan's own guard catalogue. They never assign
// a face to a resident, move a witness or replace a specialist's dialogue.
const duties = {
  sort: 'escorte',
  calibrate: 'garde-des-ateliers',
  observe: 'patrouilleur',
  prepare: 'garde-des-reserves',
} as const satisfies Record<VillageActivityKindV70, string>;

type Duty = (typeof duties)[VillageActivityKindV70];
type Portrait = { id: string; label: string; src: string };
const byClan: Readonly<Record<string, Record<Duty, Portrait>>> = portraits;

export function villageDutyV87(regionId: HomeworldRegionIdV68, activity: VillageActivityV70) {
  if (activity.regionId !== regionId) return null;
  const station = HOMEWORLD_VILLAGE_ACTIVITIES_V70[regionId]?.find(a => a.id === activity.id);
  if (!station || station.kind !== activity.kind || station.stationId !== activity.stationId) return null;
  const clanId = HOMEWORLD_VILLAGE_CLANS_V115[regionId];
  const role = duties[station.kind];
  const art = byClan[clanId]?.[role];
  return art ? { ...art, clanId, role } : null;
}
