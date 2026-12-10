/** Read-only return information. Extraction, rescue and settlement remain owned
 * by the existing simulation/command; no forecast is written into a save. */
import { reservePreyLabelV1 } from './reserveHuntCatalogueV1';
import type { ReserveFieldSupportV1, ReserveHuntFieldV1 } from './reserveHuntSimulationV1';
import type { ReserveHuntReportV1 } from './reserveHuntV1';

export interface ReserveReturnIndividualV1 { id: string; name: string }

export function reserveHuntReturnReadoutV1(field: ReserveHuntFieldV1) {
  const prey = (statuses: readonly string[]): ReserveReturnIndividualV1[] => field.prey
    .filter(actor => statuses.includes(actor.status))
    .map(actor => ({ id: actor.id, name: reservePreyLabelV1(actor.definitionId, actor.id) }));
  const stabilized = field.hybrid?.rescue?.stabilizedIds ?? [];
  const supports = (select: (actor: ReserveFieldSupportV1) => boolean): ReserveReturnIndividualV1[] => field.supports
    .filter(select).map(actor => ({ id: actor.id, name: actor.name }));
  const unsecuredPrey = prey(['active', 'stunned']);
  const downAcolytes = supports(actor => actor.kind === 'acolyte' && actor.status === 'down');
  const downCompanions = supports(actor => actor.kind !== 'acolyte' && actor.status === 'down');
  return {
    unsecuredPrey, downAcolytes, downCompanions,
    hasRisk: unsecuredPrey.length > 0 || downAcolytes.length > 0 || downCompanions.length > 0,
    securedPrey: prey(['captured']), escapedPrey: prey(['escaped']), undeployedPrey: prey(['descending']),
    // Active allies get the existing physical recall. Only down acolytes are
    // already unable to make that journey; active allies must not be forecast missing.
    recalledSupports: supports(actor => actor.status === 'active' && !stabilized.includes(actor.id)),
    evacuatingSupports: supports(actor => actor.status === 'active' && stabilized.includes(actor.id)),
    aboardSupports: supports(actor => actor.status === 'extracted'),
    undeployedSupports: supports(actor => actor.status === 'descending'),
    rescueEnabled: !!field.hybrid?.rescue,
  };
}

/** Use the committed report for losses/injuries and the terminal field for the
 * physical arrival. A prior stabilisation alone never proves repatriation. */
export function reserveHuntSupportReturnReadoutV1(field: ReserveHuntFieldV1, report: ReserveHuntReportV1, actor: ReserveFieldSupportV1) {
  const missing = report.missingAllyIds.includes(actor.id);
  const injured = report.injuredSupportIds.includes(actor.id);
  const recovering = actor.kind === 'acolyte' && injured && !missing;
  const stabilized = !!field.hybrid?.rescue?.stabilizedIds.includes(actor.id);
  const woundedHound = actor.kind === 'hound' && (injured || report.outcome === 'incapacitated');
  const care = recovering ? 'Blessures consignées · acolyte en convalescence.'
    : woundedHound ? 'Blessures conservées pour les soins du chien.'
    : actor.kind === 'mount' ? injured ? 'Blessures et fatigue consignées au retour.' : 'Fatigue consignée au retour.'
    : injured ? 'Blessures consignées au retour.' : '';
  if (missing) return { outcome: 'missing' as const, label: 'Manquant',
    detail: actor.status === 'down' ? 'Resté à terre · aucun rapatriement confirmé.' : 'Le rappel n’a pas confirmé son arrivée à bord.',
    injured, recovering: false, rescued: false };
  if (actor.status === 'descending') return { outcome: 'undeployed' as const, label: 'Dépose non engagée',
    detail: 'Le compagnon n’a pas été déployé.', injured, recovering, rescued: false };
  if (actor.status === 'extracted') return { outcome: stabilized ? 'rescued' as const : 'returned' as const,
    label: stabilized ? 'Secouru · rapatrié' : injured ? 'Rapatrié · blessé' : 'Rapatrié',
    detail: care, injured, recovering, rescued: stabilized };
  return { outcome: 'interrupted' as const, label: 'Retour interrompu',
    detail: care || 'Aucune arrivée à la navette confirmée sur le terrain.', injured, recovering, rescued: false };
}
