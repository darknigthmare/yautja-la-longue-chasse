import { FRANCHISE_TROPHY_ARCHIVE_ASSETS } from "../franchiseTrophyRegistry";
import { TROPHY_WALL_PREY_V5, trophyWallVisualIdV5 } from "./trophyWallPreyV5";

/**
 * Zero invented IDs: this is a reconciliation of the pre-existing V16 trophy
 * archive pack against the skull-owner dossiers. "Available art" != a living,
 * film-faithful, animated creature. The remaining items are reference-only.
 */
const linkedVisualIds = new Set(
  TROPHY_WALL_PREY_V5.map(skull => trophyWallVisualIdV5(skull.id)).filter((id): id is string => !!id),
);

export const TROPHY_WALL_ARCHIVE_COVERAGE_V5 = Object.freeze({
  archiveAssets: FRANCHISE_TROPHY_ARCHIVE_ASSETS.length,
  mappedSkullOwnerDossiers: TROPHY_WALL_PREY_V5.length,
  distinctMappedArt: linkedVisualIds.size,
  archiveAvailable: FRANCHISE_TROPHY_ARCHIVE_ASSETS.filter(asset => asset.available).length,
  archiveUnmapped: FRANCHISE_TROPHY_ARCHIVE_ASSETS.filter(asset => !linkedVisualIds.has(asset.id)).length,
});

export const TROPHY_WALL_UNMAPPED_ART_V5 = Object.freeze(
  FRANCHISE_TROPHY_ARCHIVE_ASSETS.filter(asset => !linkedVisualIds.has(asset.id)),
);

export const TROPHY_WALL_UNMAPPED_CRANIAL_ART_V5 = Object.freeze(
  TROPHY_WALL_UNMAPPED_ART_V5.filter(asset =>
    /skull|crane|head|helmet|jaw|teeth|horn|antler|xenomorph|jockey/i.test(asset.id) ||
    /cr[aâ]ne|t[eê]te|m[aâ]choire|mandibule|corne|dent|ossement/i.test(asset.name)),
);

export function trophyWallArchiveMissingV5(): string[] {
  const issues: string[] = [];
  const all = new Set(FRANCHISE_TROPHY_ARCHIVE_ASSETS.map(asset => asset.id));
  for (const entry of TROPHY_WALL_PREY_V5) {
    const id = trophyWallVisualIdV5(entry.id);
    if (!id || !all.has(id)) issues.push(entry.id + ": referenced art not in V16 pack");
  }
  if (new Set(FRANCHISE_TROPHY_ARCHIVE_ASSETS.map(asset => asset.id)).size !==
      FRANCHISE_TROPHY_ARCHIVE_ASSETS.length) issues.push("duplicate archive asset");
  return issues;
}
