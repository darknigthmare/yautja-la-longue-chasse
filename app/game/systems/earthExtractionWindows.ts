export const EARTH_WINDOW_SECONDS = 180;
export const EARTH_ORBIT_STEP = 600;
export const EARTH_CLOCK_STEP = 15;
export const EARTH_EMERGENCY_HONOR = 50;
export type EarthExtractionZone = "papyrus" | "bank";

export function earthWindowStarts(zone: EarthExtractionZone) {
  const first = zone === "papyrus" ? 1200 : 1800;
  return [first, first + EARTH_ORBIT_STEP, first + EARTH_ORBIT_STEP * 2];
}

export function earthExtractionClock(zone: EarthExtractionZone, seconds: number) {
  const starts = earthWindowStarts(zone);
  const current = starts.findIndex(start => seconds >= start && seconds < start + EARTH_WINDOW_SECONDS);
  const next = starts.findIndex(start => seconds < start);
  return { starts, current, next, limit: starts[2] + EARTH_WINDOW_SECONDS,
    remaining: current >= 0 ? starts[current] + EARTH_WINDOW_SECONDS - seconds : next >= 0 ? starts[next] - seconds : 0,
    indexCost: (seconds >= starts[1] ? 2 : 0) + (seconds >= starts[2] ? 4 : 0) };
}
