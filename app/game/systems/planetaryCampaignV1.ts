/** Campaign-side access gates. A map selection is not a ship receipt or an arrival. */
import type { SaveGame } from '../types';
import { GALAXY_SYSTEM_REGISTRY } from '../galaxyRegistry';
import { galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint } from '../galaxyFlight';
import { normalizeSpaceRoutesV159, spacePersonalShipV159 } from './spaceRoutesV159';
import { planetaryDestinationV1 } from './planetaryDestinationsV1';
import { normalizePlanetaryExpeditionJournalV2 } from './planetaryJournalV2';
import { planetaryPositionForBodyV1, projectPlanetarySystemV1, planetarySurfaceConditionsV1, validPlanetaryGameTimeV1 } from './planetaryOrbitV1';

export interface PlanetaryExpeditionApproachV1 {
  /** Map coordinates, before aspect correction. */
  position: GalaxyFlightPoint;
  aspect: number;
  selectedShipId: string;
  displayedSystemId: string | null;
}
export const PLANETARY_LANDING_RADIUS_V1 = 9;
export function planetaryExpeditionAccessV1(save: SaveGame, bodyId: string,
  approach: PlanetaryExpeditionApproachV1, elapsedGameMs: number): { allowed: boolean; reason: string } {
  const refuse = (reason: string) => ({ allowed: false, reason });
  if (!approach || typeof approach !== 'object' || !approach.position || !validPlanetaryGameTimeV1(elapsedGameMs))
    return refuse('La position d’approche ou le temps orbital est indisponible.');
  const destination = planetaryDestinationV1(bodyId);
  const system = GALAXY_SYSTEM_REGISTRY.find(system => system.bodies.some(body => body.id === bodyId));
  if (!system || !destination?.surface || destination.access !== 'survey-expedition')
    return refuse('Ce corps ne possède pas de site de reconnaissance ouvert.');
  const journal = normalizePlanetaryExpeditionJournalV2(save.planetaryExpeditionsV1, save.createdAt);
  if (!journal) return refuse('Le journal de reconnaissance doit être récupéré avant un nouveau départ.');
  if (journal.active) return refuse('Une reconnaissance est déjà engagée. Reprends-la ou rapporte son résultat.');
  const ship = spacePersonalShipV159(save);
  if (!ship.owned || !ship.shipId || ship.docked) return refuse(ship.reason ?? 'Un vaisseau personnel disponible est nécessaire.');
  if (ship.shipId !== approach.selectedShipId) return refuse('Pilote le vaisseau dont tu possèdes le reçu de chantier.');
  const route = normalizeSpaceRoutesV159(save.spaceRoutesV159, save.createdAt);
  if (!route || route.trip || route.location.kind !== 'system' || route.currentSystemId !== system.id ||
    approach.displayedSystemId !== system.id) return refuse('Rejoins réellement ce système par une route avant de débarquer.');
  if (route.spaceHuntsV4?.active || route.stationPortV6?.active)
    return refuse('Termine la sortie spatiale ou quitte le port avant une reconnaissance.');
  if (!route.galaxySurveys?.find(record => record.systemId === system.id)?.bodyIds.includes(bodyId))
    return refuse('Effectue un balayage orbital de ce corps avant de choisir une insertion.');
  if (!Number.isFinite(approach.aspect) ||
    approach.aspect < .25 || approach.aspect > 4 || !Number.isFinite(approach.position.x) ||
    !Number.isFinite(approach.position.y) || approach.position.x < 0 || approach.position.x > 100 ||
    approach.position.y < 0 || approach.position.y > 100) return refuse('La position d’approche est indisponible.');
  const position = planetaryPositionForBodyV1(system.bodies, bodyId, elapsedGameMs);
  if (!position || !isGalaxyFlightNear(galaxyFlightPointFromMapPosition(approach.position, approach.aspect),
    galaxyFlightPointFromMapPosition(position, approach.aspect), PLANETARY_LANDING_RADIUS_V1))
    return refuse('Rapproche le vaisseau de la position actuelle de la planète.');
  return { allowed: true, reason: 'Approche confirmée : choisis ta voie de reconnaissance.' };
}

export function planetaryDepartureConditionsV1(bodyId: string, elapsedGameMs: number) {
  if (!validPlanetaryGameTimeV1(elapsedGameMs)) return null;
  const system = GALAXY_SYSTEM_REGISTRY.find(system => system.bodies.some(body => body.id === bodyId));
  if (!system) return null;
  const index = system.bodies.findIndex(body => body.id === bodyId);
  const projected = projectPlanetarySystemV1(system.bodies, elapsedGameMs)[index];
  return projected ? planetarySurfaceConditionsV1(projected) : null;
}
