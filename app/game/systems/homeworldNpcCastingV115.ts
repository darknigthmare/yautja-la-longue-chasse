import manifest from '../data/homeworldNpcCastV115.json';
import {
  compileHomeworldNpcVariantsV84,
  HOMEWORLD_NPC_VARIANT_CATALOGUE_V84,
  homeworldNpcVariantV84,
  type HomeworldNpcVariantRoleV84,
  type HomeworldNpcVariantV84,
} from './homeworldNpcVariantsV84';

/** New groups compile independently. Inserting a service host into the V84 cast
 * would shift later appearances in that settlement, including saved identities.
 * The original 444 authored assignments and unregistered fallbacks stay intact. */
export const HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115 = compileHomeworldNpcVariantsV84(
  HOMEWORLD_NPC_VARIANT_CATALOGUE_V84.variants,
  manifest.cast.filter(actor => !HOMEWORLD_NPC_VARIANT_CATALOGUE_V84.castById.has(actor.id)),
);
export const HOMEWORLD_NPC_SUPPLEMENTAL_CAST_V115 = HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.cast;

export function homeworldNpcVariantV115(
  id: string, fallbackRole?: HomeworldNpcVariantRoleV84,
): HomeworldNpcVariantV84 | null {
  if (HOMEWORLD_NPC_VARIANT_CATALOGUE_V84.castById.has(id)) return homeworldNpcVariantV84(id, fallbackRole);
  if (HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.castById.has(id)) {
    return homeworldNpcVariantV84(id, fallbackRole, HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115);
  }
  return homeworldNpcVariantV84(id, fallbackRole);
}
