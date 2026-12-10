import { DEFAULT_SHIP_ID } from "../game/shipCatalogue";
import { GALAXY_NAVIGATION, createGalaxyNavigationState, reduceGalaxyNavigation } from "../game/galaxyNavigation";
import { createSpaceRoutesV159, type SpacePersonalShipV159, type SpaceRoutesStateV159 } from "../game/systems/spaceRoutesV159";

export const DEV_ORBITAL_SYSTEMS = GALAXY_NAVIGATION.sectors.flatMap(sector => sector.systems);

export function devOrbitalNavigation(systemId: string) {
  const system = DEV_ORBITAL_SYSTEMS.find(entry => entry.id === systemId);
  if (!system) throw new RangeError("Système de test inconnu.");
  return reduceGalaxyNavigation(GALAXY_NAVIGATION, createGalaxyNavigationState(), { type: "open-system", systemId });
}

/** Explicit prerequisite fixture in the disposable /dev owner, never a campaign receipt. */
export function devOrbitalShip(): SpacePersonalShipV159 {
  return { owned: true, shipId: DEFAULT_SHIP_ID, source: "recu-chantier-v89", reason: null, docked: false };
}

export function devOrbitalRoutes(ownerCreatedAt: string, systemId: string, previous?: SpaceRoutesStateV159): SpaceRoutesStateV159 {
  if (!DEV_ORBITAL_SYSTEMS.some(system => system.id === systemId)) throw new RangeError("Système de test inconnu.");
  if (previous && previous.ownerCreatedAt !== ownerCreatedAt) throw new RangeError("Carnet d’un autre essai.");
  return {
    ...createSpaceRoutesV159(ownerCreatedAt),
    currentSystemId: systemId,
    location: { kind: "system", systemId },
    ...(previous?.orbitalSignals ? { orbitalSignals: structuredClone(previous.orbitalSignals) } : {}),
  };
}
