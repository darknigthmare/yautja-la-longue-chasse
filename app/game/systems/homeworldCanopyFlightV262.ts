/** V262 · Original game glide model. Source art and rider anatomy remain unchanged.
 * Altitude uses the existing terrain's world units, not metres or a canon claim. */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225 } from './homeworldOpenWorldV225';
import { OPEN_WORLD_V231, terrainFeaturesV231, visibleTerrainV231, pointInTerrainFeatureV231,
  terrainDetailsInCellV231, type TerrainPointV231 } from './homeworldTerrainV231';
import { sampleRoadTerrainV237, roadNetworkCollisionV237, roadNetworkClearsObstacleV237 } from './homeworldRoadNetworkV237';
import { homeworldLandmarkCollisionV241 } from './homeworldLandmarkAssembliesV241';
import canopyArt from '../data/canopyGliderV260.json';
import canopyWing from '../data/canopyWingRigV261.json';

import { CANOPY_FLIGHT_V262,
  canopyLaunchActionV262 as launchAction, stepCanopyFlightV262 as stepFlight,
  type CanopyFlightEnvironmentV262, type CanopyLaunchSiteV262 } from './homeworldCanopyFlightModelV262';
export { CANOPY_FLIGHT_FLAG_V262, CANOPY_FLIGHT_V262, createCanopyFlightV262, canopyAirborneV262, canopyGroundClearanceV262,
  canopyFlightEnabledV262, type CanopyFlightStateV262, type CanopyLaunchSiteV262,
  type CanopyFlightEnvironmentV262 } from './homeworldCanopyFlightModelV262';
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const point = (p: TerrainPointV231, angle: number, distance: number) => ({ x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance });
/** Lowest source-mask point projected through the same .6 terrain-height factor.
 * This is a conservative 2.5D silhouette bound, not an invented 3D wing thickness. */
export const CANOPY_AIRFRAME_V262 = Object.freeze({ minimumWingClearance: Math.min(...canopyWing.wings.map(wing =>
  (1 - canopyArt.registration.footY - Math.max(...wing.mask.map(p => p[1])) / canopyArt.registration.sourceDimensions[1])
    * canopyArt.registration.width / (canopyArt.registration.sourceDimensions[0] / canopyArt.registration.sourceDimensions[1]) / .6)) });




/** Broad obstacles lacking a measured roof height remain solid at every altitude.
 * We never grant an unmeasured tree/landmark a fictitious fly-through roof. */
function canopyBodyAirClearV262(p: TerrainPointV231, altitude: number, from: TerrainPointV231): boolean {
  const r = CANOPY_FLIGHT_V262.radius;
  if (!Number.isFinite(altitude) || p.x < r || p.y < r || p.x > OPEN_WORLD_V231.width - r || p.y > OPEN_WORLD_V231.height - r) return false;
  if (homeworldLandmarkCollisionV241(p, r, from)) return false;
  const ground = sampleRoadTerrainV237(p);
  if (ground.elevation > altitude) return false;
  for (const f of visibleTerrainV231({ x: p.x - r, y: p.y - r, width: r * 2, height: r * 2 })) {
    if (!f.blocks || !pointInTerrainFeatureV231(p, f, r)) continue;
    if (f.kind === 'ravine' || f.kind === 'crevasse') continue;
    if (altitude <= Math.max(ground.elevation, f.elevation) + 12) return false;
  }
  const cell = OPEN_WORLD_V231.cell, cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell);
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
    for (const d of terrainDetailsInCellV231(x, y)) if (!roadNetworkClearsObstacleV237(d, d.radius) && Math.hypot(p.x - d.x, p.y - d.y) < d.radius + r) return false;
  }
  return true;
}
/** Seven overlapping support probes cover the source's full width. Banking changes
 * its projected width; a wing cannot pass through a tree while the harness clears it.
 * Their vertical envelope is conservative until a measured 3D wing surface exists. */
export function canopyAirClearV262(p: TerrainPointV231, altitude: number, from: TerrainPointV231, heading = 0, bank = 0): boolean {
  const span = CANOPY_FLIGHT_V262.wingHalfSpan * Math.max(.75, Math.cos(bank));
  for (const fraction of [0, -1 / 3, 1 / 3, -2 / 3, 2 / 3, -1, 1]) {
    const offset = fraction * span;
    const a = { x: from.x - Math.sin(heading) * offset, y: from.y + Math.cos(heading) * offset };
    const b = { x: p.x - Math.sin(heading) * offset, y: p.y + Math.cos(heading) * offset };
    const lift = fraction === 0 ? 0 : Math.max(0, CANOPY_AIRFRAME_V262.minimumWingClearance - Math.abs(offset * Math.sin(bank * .35)) / .6);
    if (!canopyBodyAirClearV262(b, altitude + lift, a)) return false;
  }
  return true;
}
export function canopyLandingSafeV262(p: TerrainPointV231): boolean {
  const g = sampleRoadTerrainV237(p);
  return !g.blocked && g.damage === 0 && g.surface !== 'water' && g.surface !== 'lava' &&
    !roadNetworkCollisionV237(p, CANOPY_FLIGHT_V262.radius, 'vehicle') && !homeworldLandmarkCollisionV241(p, CANOPY_FLIGHT_V262.radius);
}
let sites: readonly CanopyLaunchSiteV262[] | undefined;
/** Discoverable launch hints use real, reachable terrace rims and the existing relief.
 * No teleport pad or synthetic launch elevation is inserted into the map. */
export function canopyLaunchSitesV262(): readonly CanopyLaunchSiteV262[] {
  if (sites) return sites;
  const out: CanopyLaunchSiteV262[] = [];
  for (const f of terrainFeaturesV231()) {
    if (f.kind !== 'terrace' || !['pillar-jungle', 'glass-desert', 'first-city-ruins'].includes(f.region)) continue;
    const center = { x: f.points.reduce((n, p) => n + p.x, 0) / f.points.length, y: f.points.reduce((n, p) => n + p.y, 0) / f.points.length };
    let found = false;
    for (let i = 0; i < f.points.length && !found; i++) for (const t of [.5, .3, .7]) {
      const a = f.points[i], b = f.points[(i + 1) % f.points.length];
      const rim = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      const heading = Math.atan2(rim.y - center.y, rim.x - center.x), start = point(rim, heading, -28);
      const g = sampleRoadTerrainV237(start), end = point(start, heading, CANOPY_FLIGHT_V262.launchLookahead);
      const drop = g.elevation - sampleRoadTerrainV237(end).elevation;
      if (drop < CANOPY_FLIGHT_V262.minDrop || !canopyLandingSafeV262(start)) continue;
      if (![12, 24, 36, 48, 60, 72].every(distance => canopyAirClearV262(point(start, heading, distance), g.elevation + 12, start, heading))) continue;
      if (![160, 240, 320, 400, 480].every(distance => canopyAirClearV262(point(start, heading, distance), g.elevation + 12, start, heading))) continue;
      out.push({ ...start, id: f.id + '-launch-v262', label: f.label.replace(' · terrasse', '') + ' · bord de lancement', heading, elevation: g.elevation, drop,
        current: { ...point(start, heading, 250), radius: 145, lift: 12, ceiling: Math.min(CANOPY_FLIGHT_V262.maxAltitude, g.elevation + 160) } });
      found = true; break;
    }
  }
  sites = Object.freeze(out); return sites;
}
export function canopyUpdraftV262(p: TerrainPointV231, altitude: number): { id: string; lift: number } | null {
  let best: { id: string; lift: number } | null = null;
  for (const site of canopyLaunchSitesV262()) {
    const c = site.current, d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d >= c.radius || altitude >= c.ceiling) continue;
    const lift = c.lift * (1 - (d / c.radius) ** 2) * clamp((c.ceiling - altitude) / 30, 0, 1);
    if (!best || lift > best.lift) best = { id: site.id, lift };
  }
  return best;
}
export const CANOPY_ENVIRONMENT_V262: CanopyFlightEnvironmentV262 = { sample: sampleRoadTerrainV237,
  clear: canopyAirClearV262, landable: canopyLandingSafeV262, current: canopyUpdraftV262 };
export function canopyLaunchActionV262(s: OpenWorldStateV225, env = CANOPY_ENVIRONMENT_V262) { return launchAction(s, env); }
export function stepCanopyFlightV262(s: OpenWorldStateV225, input: OpenTravelInputV232, events: OpenEventV225[], env = CANOPY_ENVIRONMENT_V262) {
  return stepFlight(s, input, events, env);
}
