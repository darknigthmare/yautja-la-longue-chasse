/** The Isles V1 · tides and coasts (chantier 2, réponses 37 et 38).
 *
 * The sea level is a pure function of the time of the world (hours since day 0): a semi-diurnal tide whose range swells
 * and shrinks between spring and neap tides. Each island has its own range and its own delay. The foreshore (estran) is
 * the ground between the lowest and the highest sea of that island: it is walkable when the sea is below it.
 * Coasts differ from island to island: each island names its coast types by sector of bearing from its centre.
 *
 * Nothing here reads the clock: pass `day * 24 + hour` of the world clock. Tuning: `tides` and `coasts` in
 * app/game/data/islesTerrainNatureV1.json. */

export interface IslesTerrainTideRulesV1 {
  /** Height of the mean sea in world metres. */
  datumMeters: number;
  /** Hours between two high tides, and between two spring tides. */
  periodHours: number; springCycleHours: number;
  /** Range of a neap tide as a share of the spring range (0–1). */
  neapShare: number;
  /** Share of the daily inequality (one high tide of the day higher than the other). */
  diurnalShare: number;
  /** Share of the half range around high and low water where the tide is called slack (high or low). */
  slackShare: number;
  default: IslesTerrainTidePlaceV1;
  islands: Record<string, IslesTerrainTidePlaceV1>;
  labels: Record<IslesTerrainTidePhaseV1, string>;
  foreshoreLabels: Record<IslesTerrainForeshoreV1, string>;
}
/** Spring range of an island (metres between low and high water) and delay of its high water (hours). */
export interface IslesTerrainTidePlaceV1 { rangeMeters: number; lagHours: number }
export type IslesTerrainTidePhaseV1 = "low" | "rising" | "high" | "falling";
export type IslesTerrainForeshoreV1 = "land" | "exposed" | "covered" | "sea";

const TAU = Math.PI * 2;
const place = (rules: IslesTerrainTideRulesV1, islandId?: string | null) => (islandId && rules.islands[islandId]) || rules.default;

/** Hours of the world from its clock (`day` whole days, `hour` 0–24). */
export function islesTerrainWorldHoursV1(clock: {day: number; hour: number}): number { return clock.day * 24 + clock.hour; }

/** Sea level at an island (world metres) at `hours` since day 0. Always within half the spring range of the datum. */
export function islesTerrainTideLevelV1(rules: IslesTerrainTideRulesV1, islandId: string | null | undefined, hours: number): number {
  const at = place(rules, islandId), t = hours - at.lagHours, theta = TAU * t / rules.periodHours;
  // Spring tides at t = 0, neap tides half a cycle later.
  const swell = rules.neapShare + (1 - rules.neapShare) * (0.5 + 0.5 * Math.cos(TAU * t / rules.springCycleHours));
  const wave = (Math.cos(theta) + rules.diurnalShare * Math.cos(theta / 2)) / (1 + rules.diurnalShare);
  return rules.datumMeters + at.rangeMeters / 2 * swell * wave;
}

/** Lowest and highest sea an island can ever see (world metres): the limits of its foreshore. */
export function islesTerrainTideBoundsV1(rules: IslesTerrainTideRulesV1, islandId?: string | null): {low: number; high: number; rangeMeters: number} {
  const at = place(rules, islandId);
  return {low: rules.datumMeters - at.rangeMeters / 2, high: rules.datumMeters + at.rangeMeters / 2, rangeMeters: at.rangeMeters};
}

export interface IslesTerrainTideStateV1 {
  level: number;
  /** Level between the lowest (0) and the highest (1) sea of the island. */
  share: number;
  phase: IslesTerrainTidePhaseV1; label: string;
  /** Metres per hour, positive when the sea rises. */
  ratePerHour: number;
  /** Hours until the next high and the next low water (found by stepping `stepHours`, a quarter of an hour at most off). */
  nextHighIn: number; nextLowIn: number;
  /** 1 at spring tides … 0 at neap tides. */
  spring: number;
}

/** Everything a HUD or an animal needs to know about the tide of an island at a time. */
export function islesTerrainTideStateV1(rules: IslesTerrainTideRulesV1, islandId: string | null | undefined, hours: number, stepHours = 0.25): IslesTerrainTideStateV1 {
  const level = islesTerrainTideLevelV1(rules, islandId, hours), bounds = islesTerrainTideBoundsV1(rules, islandId), at = place(rules, islandId);
  const delta = 1 / 60, ratePerHour = (islesTerrainTideLevelV1(rules, islandId, hours + delta) - islesTerrainTideLevelV1(rules, islandId, hours - delta)) / (2 * delta);
  const theta = TAU * (hours - at.lagHours) / rules.periodHours, cycle = Math.cos(theta);
  const phase: IslesTerrainTidePhaseV1 = cycle >= 1 - rules.slackShare ? "high" : cycle <= rules.slackShare - 1 ? "low" : ratePerHour >= 0 ? "rising" : "falling";
  let nextHighIn = rules.periodHours, nextLowIn = rules.periodHours, previous = level, rising = ratePerHour >= 0, foundHigh = false, foundLow = false;
  for (let dt = stepHours; dt <= rules.periodHours * 2.1 && !(foundHigh && foundLow); dt += stepHours) {
    const next = islesTerrainTideLevelV1(rules, islandId, hours + dt), up = next >= previous;
    if (rising && !up && !foundHigh) { nextHighIn = dt - stepHours; foundHigh = true; }
    if (!rising && up && !foundLow) { nextLowIn = dt - stepHours; foundLow = true; }
    rising = up; previous = next;
  }
  const spring = 0.5 + 0.5 * Math.cos(TAU * (hours - at.lagHours) / rules.springCycleHours);
  return {level, share: bounds.rangeMeters > 0 ? (level - bounds.low) / bounds.rangeMeters : 0.5, phase, label: rules.labels[phase], ratePerHour, nextHighIn, nextLowIn, spring};
}

/** What a piece of ground is to the tide: dry land above the highest sea, always under water below the lowest one,
 * and foreshore in between (exposed when the sea is below it now, covered otherwise). */
export function islesTerrainForeshoreV1(rules: IslesTerrainTideRulesV1, islandId: string | null | undefined, groundMeters: number, hours: number): IslesTerrainForeshoreV1 {
  const bounds = islesTerrainTideBoundsV1(rules, islandId);
  if (groundMeters > bounds.high) return "land";
  if (groundMeters < bounds.low) return "sea";
  return groundMeters > islesTerrainTideLevelV1(rules, islandId, hours) ? "exposed" : "covered";
}

/** Depth of sea water over a piece of ground at a time (metres, 0 when it is dry). */
export function islesTerrainTideDepthV1(rules: IslesTerrainTideRulesV1, islandId: string | null | undefined, groundMeters: number, hours: number): number {
  return Math.max(0, islesTerrainTideLevelV1(rules, islandId, hours) - groundMeters);
}

/** Width of the foreshore uncovered right now on a shore of constant slope (metres, measured from the high-water mark). */
export function islesTerrainForeshoreWidthV1(rules: IslesTerrainTideRulesV1, islandId: string | null | undefined, slope: number, hours: number): number {
  const bounds = islesTerrainTideBoundsV1(rules, islandId);
  return slope > 0 ? (bounds.high - islesTerrainTideLevelV1(rules, islandId, hours)) / slope : 0;
}

// --- Coasts ---------------------------------------------------------------------------------------------------------

export interface IslesTerrainCoastTypeV1 {
  label: string;
  /** Height of the sheer face at the shore (metres, 0 for a low coast). */
  cliffMeters: number;
  /** Slope of the foreshore and of the first sea bed beyond it (rise over run). */
  foreshoreSlope: number; shelfSlope: number;
  /** Ground tile of the shore, and sea floor at its foot (ids of the sea bed floors). */
  tile: string; floor: string;
  /** A boat can land; a body can climb out of the water there. */
  landing: boolean; climb: boolean;
}
export interface IslesTerrainCoastRulesV1 {
  types: Record<string, IslesTerrainCoastTypeV1>;
  default: string;
  /** Sectors of bearing seen from the centre of the island (degrees, 0 = east, 90 = south); `from` may exceed `to` (wraps). */
  islands: Record<string, {from: number; to: number; type: string}[]>;
}

/** Bearing of a point seen from a centre (degrees, 0 = east, 90 = south, 0–360). */
export function islesTerrainBearingV1(centreX: number, centreZ: number, x: number, z: number): number {
  return ((Math.atan2(z - centreZ, x - centreX) * 180 / Math.PI) % 360 + 360) % 360;
}

/** Coast type of an island at a bearing from its centre. */
export function islesTerrainCoastAtV1(rules: IslesTerrainCoastRulesV1, islandId: string | null | undefined, bearingDegrees: number): IslesTerrainCoastTypeV1 & {id: string} {
  const bearing = (bearingDegrees % 360 + 360) % 360, sectors = (islandId && rules.islands[islandId]) || [];
  const hit = sectors.find(sector => sector.from <= sector.to ? bearing >= sector.from && bearing < sector.to || (sector.to - sector.from >= 360) : bearing >= sector.from || bearing < sector.to);
  const id = hit && rules.types[hit.type] ? hit.type : rules.default;
  return {id, ...rules.types[id]};
}

/** Coast types an island shows, in the order of its sectors (no repeats). */
export function islesTerrainCoastTypesV1(rules: IslesTerrainCoastRulesV1, islandId: string): string[] {
  return [...new Set((rules.islands[islandId] ?? [{type: rules.default}]).map(sector => sector.type))];
}

/** Height of the shore profile of a coast type relative to mean sea, `inlandMeters` from the mean shoreline
 * (positive inland, negative at sea). The foreshore runs at its own slope across the tidal range, a cliff rises at
 * the high-water mark, and the sea bed carries on at the shelf slope. Never rises seaward. */
export function islesTerrainShoreProfileV1(coast: IslesTerrainCoastTypeV1, inlandMeters: number, rangeMeters: number): number {
  const half = rangeMeters / 2, reach = coast.foreshoreSlope > 0 ? half / coast.foreshoreSlope : 0;
  if (inlandMeters >= reach) return half + coast.cliffMeters + (inlandMeters - reach) * Math.min(coast.foreshoreSlope, 0.05);
  if (inlandMeters >= -reach) return inlandMeters * coast.foreshoreSlope;
  return -half + (inlandMeters + reach) * coast.shelfSlope;
}
