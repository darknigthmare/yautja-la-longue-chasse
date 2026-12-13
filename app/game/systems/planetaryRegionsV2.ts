import type { BiomeId } from '../types';
import { planetaryDestinationV1, type PlanetaryTerrainV1 } from './planetaryDestinationsV1';

export type PlanetaryRegionIndexV2 = 1 | 2 | 3;
export interface PlanetaryRegionV2 {
  id: string; bodyId: string; index: PlanetaryRegionIndexV2; name: string;
  kind: 'surface' | 'interior'; biome: BiomeId; terrain: PlanetaryTerrainV1;
  landing: string; landmark: string; evidence: string; ecology: string;
  lowRoute: string; highRoute: string; description: string;
  prerequisiteRegionId: string | null;
  entranceSiteId: string | null; returnThresholdSiteId: string | null;
}
/** Geographic families are original game locations, not franchise claims. */
const REGIONS: Readonly<Record<PlanetaryTerrainV1, readonly [string, string, string, string]>> = {
  canopy: ['Contreforts racinaires', 'Galerie sous les racines', 'Banquettes et corniches de racines', 'Banquettes sèches sous les racines'],
  savanna: ['Banquettes de savane', 'Abri d’érosion', 'Appuis bas et corniche de grès', 'Passage sec sous le plafond érodé'],
  karst: ['Corniches du plateau', 'Galerie des banquettes', 'Appuis rocheux au-dessus du passage bas', 'Banquettes derrière le même porche'],
  'ice-shelf': ['Gradins de la moraine', 'Chambre de la banquette glacée', 'Gradins et corniche de glace', 'Banquette sous la voûte de glace'],
  basalt: ['Terrasses de la coulée refroidie', 'Tube de lave froid', 'Passage des évents et corniche basaltique', 'Banquettes du tube refroidi'],
  marsh: ['Banquettes des racines', 'Poche sèche des contreforts', 'Appuis racinaires au-dessus de la vase', 'Retour sec sous les racines'],
  dunes: ['Replats d’érosion', 'Alvéole d’érosion', 'Banquettes de grès et passage de sable', 'Dalles d’érosion sous le plafond'],
  tidal: ['Terrasses du littoral', 'Grotte de la banquette marine', 'Corniche au-dessus du bassin côtier', 'Banquette sèche sous le plafond marin'],
  fungal: ['Terrasses ventilées', 'Chambre des filaments', 'Banquettes de mycélium et corniche', 'Appuis sous le plafond de filaments'],
  ruins: ['Dalles des contreforts', 'Salle de drainage', 'Appuis maçonnés et passage bas', 'Dalles sous plafond sans bâtisseur identifié'],
  storm: ['Versant des corniches', 'Refuge sous la dalle', 'Banquettes de schiste exposées au vent', 'Galerie rocheuse à l’abri des rafales'],
  industrial: ['Passerelles de service', 'Local technique', 'Appuis et passerelle de maintenance', 'Passage intérieur de maintenance'],
};
export const planetaryRegionSiteV2 = (regionId: string, suffix: string): string => `${regionId}-${suffix}`;
export function planetaryRegionsV2(bodyId: unknown): readonly Readonly<PlanetaryRegionV2>[] {
  const destination = planetaryDestinationV1(bodyId);
  if (destination?.access !== 'survey-expedition' || !destination.surface) return [];
  const p = destination.surface, [surfaceName, interiorName, surfaceLandmark, interiorLandmark] = REGIONS[p.terrain];
  return ([1, 2, 3] as const).map(index => {
    const id = `${destination.bodyId}-region-${index}`;
    return Object.freeze({ id, bodyId: destination.bodyId, index,
      name: index === 1 ? p.region : `${destination.name} — ${index === 2 ? surfaceName : interiorName}`,
      kind: index === 3 ? 'interior' as const : 'surface' as const, biome: destination.biome, terrain: p.terrain,
      landing: index === 1 ? p.landing : index === 2 ? `Approche de ${surfaceName.toLowerCase()}` : `Porche extérieur de ${interiorName.toLowerCase()}`,
      landmark: index === 1 ? p.landmark : index === 2 ? surfaceLandmark : interiorLandmark,
      evidence: index === 1 ? p.evidence : index === 2 ? `Relevé du passage — ${surfaceLandmark.toLowerCase()}` : `Relevé intérieur — ${interiorLandmark.toLowerCase()}`,
      ecology: p.ecology, lowRoute: index === 1 ? p.lowRoute : index === 2 ? 'Passage bas du nouveau relief' : 'Galerie basse',
      highRoute: index === 1 ? p.highRoute : index === 2 ? 'Corniche du nouveau relief' : 'Banquettes de la galerie',
      description: index === 1 ? 'Région de première reconnaissance.' : index === 2 ? surfaceLandmark : `${interiorLandmark}. Entrée et retour par le même seuil extérieur.`,
      prerequisiteRegionId: index === 1 ? null : `${destination.bodyId}-region-${index - 1}`,
      entranceSiteId: index === 3 ? planetaryRegionSiteV2(id, 'entry') : null,
      returnThresholdSiteId: index === 3 ? planetaryRegionSiteV2(id, 'exit') : null,
    });
  });
}
export function planetaryRegionV2(bodyId: unknown, regionId: unknown): Readonly<PlanetaryRegionV2> | null {
  return typeof regionId === 'string' ? planetaryRegionsV2(bodyId).find(item => item.id === regionId) ?? null : null;
}
