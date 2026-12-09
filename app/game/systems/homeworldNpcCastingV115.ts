import manifest from '../data/homeworldNpcCastV115.json';
import {
  compileHomeworldNpcVariantsV84,
  HOMEWORLD_NPC_VARIANT_CATALOGUE_V84,
  homeworldNpcVariantV84,
  type HomeworldNpcVariantCatalogueV84,
  type HomeworldNpcVariantRoleV84,
  type HomeworldNpcVariantV84,
} from './homeworldNpcVariantsV84';

const scopeKey = (regionId: string, role: HomeworldNpcVariantRoleV84) => regionId + '\u0000' + role;

/** New groups compile independently. Inserting a service host into the V84 cast
 * would shift later appearances in that settlement, including saved identities.
 * Among new same-role actors, prefer files not assigned to that settlement's
 * original cast. Exhausted pools reuse an existing same-role file. */
export function compileHomeworldNpcSupplementalCastingV115(
  records: readonly { readonly id: string; readonly regionId: string }[],
): HomeworldNpcVariantCatalogueV84 {
  const historical = HOMEWORLD_NPC_VARIANT_CATALOGUE_V84;
  const compiled = compileHomeworldNpcVariantsV84(
    historical.variants, records.filter(actor => !historical.castById.has(actor.id)),
  );
  const regionById = new Map(records.map(actor => [actor.id, actor.regionId]));
  const reserved = new Map<string, Set<string>>();
  const sourcesFor = (scope: string) => {
    let sources = reserved.get(scope);
    if (!sources) { sources = new Set<string>(); reserved.set(scope, sources); }
    return sources;
  };
  for (const actor of historical.cast) {
    const regionId = actor.groupId === 'city' ? 'capital'
      : actor.groupId.startsWith('region:') ? actor.groupId.slice('region:'.length) : null;
    const variant = historical.assignments.get(actor.id);
    if (regionId && variant) sourcesFor(scopeKey(regionId, actor.role)).add(variant.src);
  }
  const assignments = new Map(compiled.assignments);
  // The compiler sorts the complete new cast; source order, camera culling,
  // movement and visible subsets cannot influence this deterministic pass.
  for (const actor of compiled.cast) {
    const first = compiled.assignments.get(actor.id);
    const regionId = regionById.get(actor.id);
    if (!first || !regionId) continue;
    const pool = compiled.byRole.get(actor.role)!;
    const used = sourcesFor(scopeKey(regionId, actor.role));
    const start = pool.findIndex(variant => variant.id === first.id);
    let selected = first;
    for (let offset = 0; offset < pool.length; offset++) {
      const candidate = pool[(start + offset) % pool.length];
      if (!used.has(candidate.src)) { selected = candidate; break; }
    }
    assignments.set(actor.id, selected);
    used.add(selected.src);
  }
  return { ...compiled, assignments };
}

export const HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115 = compileHomeworldNpcSupplementalCastingV115(manifest.cast);
export const HOMEWORLD_NPC_SUPPLEMENTAL_CAST_V115 = HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.cast;

/** Existing identities and unregistered callers always use their original
 * catalogue, including the two protected narrative bodies. */
export function homeworldNpcVariantV115(
  id: string, fallbackRole?: HomeworldNpcVariantRoleV84,
): HomeworldNpcVariantV84 | null {
  if (HOMEWORLD_NPC_VARIANT_CATALOGUE_V84.castById.has(id)) return homeworldNpcVariantV84(id, fallbackRole);
  if (HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.castById.has(id)) {
    return homeworldNpcVariantV84(id, fallbackRole, HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115);
  }
  return homeworldNpcVariantV84(id, fallbackRole);
}
