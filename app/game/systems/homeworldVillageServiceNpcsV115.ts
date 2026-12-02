import type { HomeworldVec2 } from './homeworldCity';
import { HOMEWORLD_REGION_IDS_V68, type HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { HomeworldNpcVariantRoleV84 } from './homeworldNpcVariantsV84';

export const HOMEWORLD_VILLAGE_SERVICE_BUILDINGS_V115 = ['hall', 'forge', 'clinic', 'archive'] as const;
export type VillageServiceBuildingV115 = typeof HOMEWORLD_VILLAGE_SERVICE_BUILDINGS_V115[number];
export type VillageServiceRoleV115 = 'herald' | 'forge-master' | 'healer' | 'archivist';
export interface VillageServiceNpcV115 {
  readonly id: string;
  readonly regionId: HomeworldRegionIdV68;
  readonly buildingId: VillageServiceBuildingV115;
  readonly role: VillageServiceRoleV115;
  readonly clanId: string;
  readonly groupId: string;
  readonly point: Readonly<HomeworldVec2>;
  readonly displayName: string;
}
/** CL1–CL10 are the game's authored communities, not canonical royal houses. */
export const HOMEWORLD_VILLAGE_CLANS_V115: Readonly<Record<HomeworldRegionIdV68, string>> = {
  'ash-marches': 'maisons-des-braises',
  'glass-desert': 'peuple-des-citernes',
  'pillar-jungle': 'gardiens-des-hautes-branches',
  'luminous-marshes': 'veilleurs-des-eaux-calmes',
  'storm-chain': 'veilleurs-des-cretes',
  'leviathan-coast': 'maisons-du-rivage',
  'thermal-caves': 'artisans-de-la-roche-chaude',
  'cold-crown': 'maisons-du-givre',
  'first-city-ruins': 'conservateurs-des-anciennes-pierres',
  'forbidden-reserve': 'gardiens-du-confinement',
};
const services: Readonly<Record<VillageServiceBuildingV115, { role: VillageServiceRoleV115; displayName: string }>> = {
  hall: { role: 'herald', displayName: 'Représentant du clan' },
  forge: { role: 'forge-master', displayName: 'Responsable de la forge' },
  clinic: { role: 'healer', displayName: 'Responsable des soins' },
  archive: { role: 'archivist', displayName: 'Responsable des récits' },
};
/** Supplemental visual hosts. Never append these to the twelve witnesses:
 * no new solid feet, house ownership, proof, checkpoint or old cast allocation.
 * The left station socket clears every native table/workshop/console footprint. */
export const HOMEWORLD_VILLAGE_SERVICE_NPCS_V115: readonly VillageServiceNpcV115[] =
  HOMEWORLD_REGION_IDS_V68.flatMap(regionId => HOMEWORLD_VILLAGE_SERVICE_BUILDINGS_V115.map(buildingId => ({
    id: `${regionId}:service:${buildingId}`, regionId, buildingId,
    role: services[buildingId].role, displayName: services[buildingId].displayName,
    clanId: HOMEWORLD_VILLAGE_CLANS_V115[regionId], groupId: `region-service:${regionId}`,
    point: { x: 245, y: 220 },
  })));
export function homeworldVillageServiceNpcV115(regionId: HomeworldRegionIdV68, buildingId: string | null) {
  return HOMEWORLD_VILLAGE_SERVICE_NPCS_V115.find(npc => npc.regionId === regionId && npc.buildingId === buildingId) ?? null;
}

export interface VillageSpecialistV115 {
  readonly id: string;
  readonly regionId: HomeworldRegionIdV68;
  readonly groupId: string;
  readonly role: HomeworldNpcVariantRoleV84;
  readonly displayName: string;
  readonly point: Readonly<HomeworldVec2>;
  readonly approach: Readonly<HomeworldVec2>;
  readonly activityId: string;
  readonly greeting: string;
}
/** Existing native V84 trades attached to existing V70 civilian work.
 * Their approaches are the native activity sockets; they grant no rank,
 * inventory, trophy, contract receipt or new durable progression. */
export const HOMEWORLD_VILLAGE_SPECIALISTS_V115: readonly VillageSpecialistV115[] = [
  {
    id: 'glass-desert:specialist:hydrologist', regionId: 'glass-desert', groupId: 'region-specialists:glass-desert',
    role: 'tribe-desert-hydrologist', displayName: 'Hydrologue des citernes',
    point: { x: 3410, y: 1780 }, approach: { x: 3530, y: 1780 }, activityId: 'glass-desert-scene-2',
    greeting: 'Les conduits alimentent les citernes sous la place. Isole la lecture, compare le repère puis stabilise le débit ; les réserves restent celles du village.',
  },
  {
    id: 'glass-desert:specialist:quartermaster', regionId: 'glass-desert', groupId: 'region-specialists:glass-desert',
    role: 'tribe-desert-quartermaster', displayName: 'Intendante des citernes',
    point: { x: 3770, y: 2530 }, approach: { x: 3650, y: 2530 }, activityId: 'glass-desert-scene-4',
    greeting: 'Les réserves scellées attendent les porteurs. Vérifie le coffret et ses marques, puis son joint ; referme-le sans emporter le contenu de la communauté.',
  },
  {
    id: 'pillar-jungle:specialist:builder', regionId: 'pillar-jungle', groupId: 'region-specialists:pillar-jungle',
    role: 'tribe-forest-builder', displayName: 'Bâtisseur des hautes branches',
    point: { x: 3410, y: 1780 }, approach: { x: 3530, y: 1780 }, activityId: 'pillar-jungle-scene-2',
    greeting: 'Les treuils portent les charges, les ancrages tiennent les passerelles. Isole le circuit, compare le repère puis stabilise la lecture avant la relève.',
  },
  {
    id: 'pillar-jungle:specialist:archivist', regionId: 'pillar-jungle', groupId: 'region-specialists:pillar-jungle',
    role: 'tribe-forest-archivist', displayName: 'Archiviste des hautes branches',
    point: { x: 2750, y: 3150 }, approach: { x: 2870, y: 3150 }, activityId: 'pillar-jungle-scene-3',
    greeting: 'Les récits distinguent les marques des câbles de celles des animaux. Compare le bord exposé, la surface abritée et la limite du dépôt sans prélever l’écorce.',
  },
];
export function nearestHomeworldVillageSpecialistV115(regionId: HomeworldRegionIdV68, actor: HomeworldVec2) {
  return HOMEWORLD_VILLAGE_SPECIALISTS_V115
    .filter(npc => npc.regionId === regionId && Math.hypot(actor.x - npc.approach.x, actor.y - npc.approach.y) <= 80)
    .sort((a, b) => Math.hypot(actor.x - a.approach.x, actor.y - a.approach.y) - Math.hypot(actor.x - b.approach.x, actor.y - b.approach.y))[0] ?? null;
}
