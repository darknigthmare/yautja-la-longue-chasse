import type { BoardingEscapeStateV2, BoardingHullPressureV3 } from "./shipBoardingResolutionV2";

/** Read the same compartment intervals as boardingNativePressureExposureV13.
 * This presentation layer never advances pressure, health or a native clock. */
export interface BoardingAtmosphereV17 {
  state: "sealed" | "hazard" | "recovering" | "stable";
  active: readonly BoardingHullPressureV3[];
  exposed: readonly BoardingHullPressureV3[];
  isolatedCount: number;
  nearestValve: { id: string; distance: number; direction: "left" | "right" | "here" } | null;
}

export const BOARDING_BREACH_LABELS_V17: Readonly<Record<BoardingHullPressureV3["kind"], string>> = {
  vacuum: "Dépressurisation", fire: "Incendie", coolant: "Fuite cryogénique",
};

export function boardingAtmosphereV17(escape: BoardingEscapeStateV2): BoardingAtmosphereV17 {
  const activated = escape.sabotageArmed || escape.reactorDisarmedV5 === true;
  const active = activated && !escape.hatchSealed
    ? escape.breaches.filter(breach => !escape.sealedBreaches.includes(breach.id)) : [];
  const exposed = active.filter(breach => escape.progress >= breach.from && escape.progress <= breach.to);
  const nearest = [...active].sort((a, b) =>
    Math.abs(a.from - 24 - escape.progress) - Math.abs(b.from - 24 - escape.progress))[0];
  const offset = nearest ? nearest.from - 24 - escape.progress : 0;
  return {
    state: escape.hatchSealed ? "sealed" : active.length ? "hazard"
      : escape.oxygenPercent < 99.5 ? "recovering" : "stable",
    active, exposed,
    isolatedCount: activated ? escape.breaches.filter(breach => escape.sealedBreaches.includes(breach.id)).length : 0,
    // Return progress runs from right to left in the original native world.
    nearestValve: nearest ? { id: nearest.id, distance: Math.abs(offset),
      direction: Math.abs(offset) <= 34 ? "here" : offset > 0 ? "left" : "right" } : null,
  };
}

export interface BoardingBreachRegionV17 {
  id: string;
  kind: BoardingHullPressureV3["kind"];
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  valveX: number;
}

/** Pressure applies throughout the compartment's vertical span. Do not draw
 * a harmless-looking upper deck above a floor-only warning. Coordinates are
 * converted once from reverse progress to the original hull. */
export function boardingBreachRegionsV17(
  escape: BoardingEscapeStateV2 | null | undefined,
  world: { width: number; floorY: number; minY?: number },
): BoardingBreachRegionV17[] {
  if (!escape) return [];
  const top = world.minY ?? 0;
  return boardingAtmosphereV17(escape).active.map(breach => {
    const left = Math.max(0, world.width - breach.to);
    const right = Math.min(world.width, world.width - breach.from);
    return { id: breach.id, kind: breach.kind, label: BOARDING_BREACH_LABELS_V17[breach.kind],
      x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, world.floorY - top),
      valveX: world.width - breach.from + 24 };
  }).filter(region => region.width > 0 && region.height > 0);
}
