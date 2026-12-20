import archives from '../earthArchiveSitesV211.json' with { type: 'json' };
import verdant from '../data/islesVerdantWorldV1.json' with { type: 'json' };
import osmSources from './data/osm-sources.json' with { type: 'json' };

/** SPEE B01. Geodetic degrees, ellipsoidal height and Cartesian distances in metres.
 * Keep global coordinates in JS numbers (binary64) until the local rendering pass.
 * Unlike the historical V127 field converter, orbital heights can exceed 10,000 km.
 */
export type GeoPoint = { lat: number; lon: number; altitude: number };
export type ECEF = { x: number; y: number; z: number };
export type ENU = { east: number; north: number; up: number };
export type Site = GeoPoint & {
  id: string;
  bodyId?: string;
  name: string;
  biome: 'forest' | 'desert' | 'ice' | 'grass' | 'mountain' | 'wetland';
  fictional: boolean;
};

const a = 6_378_137;
const f = 1 / 298.257223563;
const b = a * (1 - f);
const e2 = f * (2 - f);
export const WGS84 = Object.freeze({ a, b, f, e2 });
const rad = Math.PI / 180;

export function wrapLongitude(lon: number) {
  if (!Number.isFinite(lon)) throw new RangeError('Longitude non finie');
  const degrees = lon % 360;
  return degrees < -180 ? degrees + 360 : degrees >= 180 ? degrees - 360 : degrees;
}

function basis(point: GeoPoint) {
  if (!Number.isFinite(point.lat) || Math.abs(point.lat) > 90 || !Number.isFinite(point.altitude)) {
    throw new RangeError('Position WGS84 invalide');
  }
  const phi = point.lat * rad;
  const lambda = wrapLongitude(point.lon) * rad;
  return { sinPhi: Math.sin(phi), cosPhi: Math.cos(phi), sinLon: Math.sin(lambda), cosLon: Math.cos(lambda) };
}

/** EPSG:4978. X points to 0° N 0° E, Y to 0° N 90° E and Z to the north pole. */
export function geoToECEF(point: GeoPoint): ECEF {
  const { sinPhi, cosPhi, sinLon, cosLon } = basis(point);
  const n = a / Math.sqrt(1 - e2 * sinPhi ** 2);
  const rho = (n + point.altitude) * cosPhi;
  return { x: rho * cosLon, y: rho * sinLon, z: (n * (1 - e2) + point.altitude) * sinPhi };
}

/** At a pole the meridian is undefined. Retain the local frame's east axis or,
 * for an isolated ECEF sample, use the Greenwich meridian as the reference. */
export function ecefToGeo({ x, y, z }: ECEF, polarMeridian = 0): GeoPoint {
  const rho = Math.hypot(x, y);
  if (!Number.isFinite(rho) || !Number.isFinite(z) || (rho === 0 && z === 0)) {
    throw new RangeError('Position ECEF invalide');
  }
  if (rho < 1e-8) return { lat: Math.sign(z) * 90, lon: wrapLongitude(polarMeridian), altitude: Math.abs(z) - b };
  let phi = Math.atan2(z, rho * (1 - e2));
  for (let i = 0; i < 10; i++) {
    const s = Math.sin(phi);
    const next = Math.atan2(z + a * e2 * s / Math.sqrt(1 - e2 * s * s), rho);
    if (Math.abs(next - phi) < 1e-15) break;
    phi = next;
  }
  // Project on the normal instead of dividing by cos(phi) near the poles.
  const s = Math.sin(phi);
  const altitude = rho * Math.cos(phi) + z * s - a * Math.sqrt(1 - e2 * s * s);
  return { lat: phi / rad, lon: wrapLongitude(Math.atan2(y, x) / rad), altitude };
}

/** Rigid local tangent frame. Reuse it for all points of a cell, then rebase
 * from the absolute ECEF positions when crossing the boundary. */
export function localFrame(origin: GeoPoint) {
  const center = geoToECEF(origin);
  const { sinPhi, cosPhi, sinLon, cosLon } = basis(origin);
  function toENU(point: ECEF): ENU {
    const x = point.x - center.x, y = point.y - center.y, z = point.z - center.z;
    const radial = cosLon * x + sinLon * y;
    return {
      east: -sinLon * x + cosLon * y,
      north: -sinPhi * radial + cosPhi * z,
      up: cosPhi * radial + sinPhi * z,
    };
  }
  function toECEF({ east, north, up }: ENU): ECEF {
    const radial = cosPhi * up - sinPhi * north;
    return {
      x: center.x + cosLon * radial - sinLon * east,
      y: center.y + sinLon * radial + cosLon * east,
      z: center.z + sinPhi * up + cosPhi * north,
    };
  }
  return { toENU, toECEF };
}

export function geoToENU(point: GeoPoint, origin: GeoPoint): ENU {
  return localFrame(origin).toENU(geoToECEF(point));
}

export function enuToGeo(point: ENU, origin: GeoPoint): GeoPoint {
  return ecefToGeo(localFrame(origin).toECEF(point), origin.lon);
}

// Experimental Atlantic anchor for the *free* map only. No campaign or
// archipelago coordinates are imported. Local +X is east and +Z is south.
export const VERDANT: Site = {
  id: verdant.id, name: verdant.name, biome: 'forest', fictional: true,
  lat: -9, lon: -20, altitude: 0,
};

// Archive numbers and names come from V211. Approximate regional markers
// (Okavango uses V171's globeView), never surveyed landing points. Height
// zero is the WGS84 reference surface, not a local elevation or sea level.
const regions: Record<number, [number, number, Site['biome']]> = {
  1: [-19.4, 22.8, 'wetland'], 2: [22.1, 89.3, 'wetland'],
  3: [-17.2, -56.6, 'wetland'], 4: [-16.6, 126.2, 'grass'],
  5: [25.5, -80.8, 'wetland'], 6: [45.6, 25.3, 'mountain'],
  7: [0.6, 22.1, 'forest'], 8: [1, 114, 'forest'],
  9: [-6, 144, 'forest'], 10: [56, 159.5, 'mountain'],
  11: [-24.7, 15.4, 'desert'], 12: [20.8, 18.5, 'desert'],
  13: [43, 105, 'desert'], 14: [21.4, 72.2, 'grass'],
  15: [29, 83.8, 'mountain'], 16: [-18.5, -67.7, 'mountain'],
  17: [68.2, -150, 'ice'], 18: [64, 130, 'ice'],
  19: [69.3, 88.2, 'ice'], 20: [-48, -70, 'grass'],
};

export const OSM_SITES: readonly Site[] = osmSources.map(({ id, name, origin: [lon, lat] }) => ({
  id, name, lat, lon, altitude: 0, biome: 'grass', fictional: false,
}));
export const MONACO = OSM_SITES.find(site => site.id === 'monaco')!;

export const SITES: readonly Site[] = [
  VERDANT,
  ...OSM_SITES,
  ...archives.map(({ site, region }): Site => {
    const [lat, lon, biome] = regions[site];
    return { id: 'earth-' + String(site).padStart(2, '0'), name: region, lat, lon, altitude: 0, biome, fictional: false };
  }),
  { id: 'marseille', name: 'Marseille', lat: 43.3, lon: 5.38, altitude: 0, biome: 'grass', fictional: false },
];
