/**
 * Random world recipe for clan war battle campaigns. Reuses the existing V103
 * recipe randomizer and the V144 V115 draft randomizer (shapes, size, materials):
 * no new geography rules are introduced here. Pure: entropy is injected.
 */
import {
  DEFAULT_WAR_PLANET_RECIPE_V103, WAR_PLANET_RECIPE_FIELDS_V103, randomizeWarPlanetRecipeV103,
  type WarPlanetRecipeV103,
} from "./clanWarPlanetGeneratorV103";
import { DEFAULT_WAR_PLANET_RECIPE_V115, type WarPlanetRecipeV115 } from "./clanWarPlanetGeneratorV115";
import { randomizePlanetDraftV144, type PlanetAdvancedValuesV144 } from "./clanWarPlanetDraftRandomV144";
export { encodeWarPlanetV115, generatedWarPlanetV115, type GeneratedWarPlanetV115, type WarPlanetRecipeV115 } from "./clanWarPlanetGeneratorV115";

/** Builds a fully random V115 recipe with the campaign's region/territory counts and biome pinned. */
export function DEFAULT_WAR_RECIPE_FOR_CONQUEST_V1(input: {
  entropy: number; regionCount: number; territoryCount: number; landBiome: string;
}): WarPlanetRecipeV115 {
  const base = {
    ...DEFAULT_WAR_PLANET_RECIPE_V103, regionCount: input.regionCount, territoryCount: input.territoryCount, landBiome: input.landBiome,
  } as WarPlanetRecipeV103;
  const recipe = randomizeWarPlanetRecipeV103(base, input.entropy, ["territoryCount", "regionCount", "landBiome"]);
  const advanced: PlanetAdvancedValuesV144 = {
    planetSize: DEFAULT_WAR_PLANET_RECIPE_V115.planetSize, islandShape: DEFAULT_WAR_PLANET_RECIPE_V115.islandShape,
    continentShape: DEFAULT_WAR_PLANET_RECIPE_V115.continentShape, regionShape: DEFAULT_WAR_PLANET_RECIPE_V115.regionShape,
    landMaterial: DEFAULT_WAR_PLANET_RECIPE_V115.landMaterial, liquidMaterial: DEFAULT_WAR_PLANET_RECIPE_V115.liquidMaterial,
  };
  const drawn = randomizePlanetDraftV144({
    recipe, advanced, advancedEnabled: true, lockedV103: WAR_PLANET_RECIPE_FIELDS_V103, lockedV115: [], scope: "v115", entropy: input.entropy,
  });
  return { ...drawn.recipe, ...drawn.advanced, version: 115 };
}
