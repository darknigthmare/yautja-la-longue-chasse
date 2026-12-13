/** Presentation of the existing capture readout. Neither a filter nor a label
 * grants capture rights: the source policy and the expedition reducer still
 * verify the individual, its role, the restraint and the physical return. */
import type { ReserveCaptureBodyKindV2, ReserveCaptureProfileV2, ReserveCaptureSourceV2 } from './reserveCaptureCatalogueV2';

export const RESERVE_CAPTURE_AVAILABILITY_FILTERS_V3 = [
  { id: 'available', label: 'Approches disponibles' },
  { id: 'conditional', label: 'Hostilité à constater' },
  { id: 'blocked', label: 'Départs indisponibles' },
  { id: 'excluded', label: 'Captures exclues' },
  { id: 'unclassified', label: 'Admissibilité non établie' },
] as const;
export type ReserveCaptureAvailabilityStatusV3 = typeof RESERVE_CAPTURE_AVAILABILITY_FILTERS_V3[number]['id'];
export type ReserveCaptureAvailabilityFilterV3 = ReserveCaptureAvailabilityStatusV3 | 'all';
export type ReserveCaptureAvailabilityProfileV3 = ReserveCaptureProfileV2 & { available: boolean; reason: string };
export interface ReserveCaptureCatalogueFiltersV3 {
  query: string;
  family: ReserveCaptureBodyKindV2 | 'all';
  source: ReserveCaptureSourceV2 | 'all';
  availability: ReserveCaptureAvailabilityFilterV3;
}
const HOSTILITY_REQUIREMENT = 'L’individu doit manifester une hostilité réelle avant sa capture.';

export function reserveCaptureAvailabilityV3(profile: ReserveCaptureAvailabilityProfileV3) {
  // The shared access issue can mask eligibilityReason in the older readout.
  // A missing ship or net must never suggest that acquiring it opens a unique
  // character, quest actor or a profile whose repeatability is unestablished.
  const excluded = profile.eligibility === 'excluded';
  const conditional = profile.eligibility === 'requires-combat-proof';
  const unclassified = !excluded && !conditional && profile.eligibility !== 'eligible';
  const launchable = !excluded && !unclassified && profile.available;
  const status: ReserveCaptureAvailabilityStatusV3 = excluded ? 'excluded' : unclassified ? 'unclassified'
    : !launchable ? 'blocked' : conditional ? 'conditional' : 'available';
  const label = status === 'excluded' ? 'Capture exclue' : status === 'unclassified' ? 'Admissibilité non établie'
    : status === 'blocked' ? 'Départ indisponible' : status === 'conditional' ? 'Hostilité à constater' : 'Approche disponible';
  const reason = excluded || unclassified ? profile.eligibilityReason
    : !launchable ? profile.reason || 'Les conditions de départ ne sont pas réunies.'
      : conditional ? HOSTILITY_REQUIREMENT
        : profile.bodyKind === 'synthetic' || profile.bodyKind === 'flora'
          ? 'Neutraliser, sécuriser et ramener intact au vaisseau.'
          : 'Prendre au filet, sécuriser et ramener vivant au vaisseau.';
  return { status, label, reason, launchable,
    condition: conditional && reason !== HOSTILITY_REQUIREMENT ? HOSTILITY_REQUIREMENT : null };
}

const searchable = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');

/** Counts apply to the current text/family/source selection, before the state
 * filter. The five states form a partition, including blocked conditional rows.
 * Original profile objects and their authoritative availability are preserved. */
export function filterReserveCaptureCatalogueV3<T extends ReserveCaptureAvailabilityProfileV3>(
  profiles: readonly T[], filters: ReserveCaptureCatalogueFiltersV3,
) {
  const words = searchable(filters.query).trim().split(/\s+/).filter(Boolean);
  const counts: Record<ReserveCaptureAvailabilityStatusV3, number> = { available: 0, conditional: 0, blocked: 0, excluded: 0, unclassified: 0 };
  const matches: T[] = [];
  let total = 0;
  for (const profile of profiles) {
    if (filters.family !== 'all' && filters.family !== profile.bodyKind || filters.source !== 'all' && filters.source !== profile.source) continue;
    const text = searchable([profile.name, profile.origin, profile.role, profile.eligibilityReason, profile.reason].join(' '));
    if (!words.every(word => text.includes(word))) continue;
    const view = reserveCaptureAvailabilityV3(profile);
    counts[view.status]++;
    total++;
    if (filters.availability === 'all' || filters.availability === view.status) matches.push(profile);
  }
  return { profiles: matches, counts, total };
}
