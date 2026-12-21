import coast from './data/elevationRiviera.json' with { type: 'json' };
import globe from './data/elevationWorld.json' with { type: 'json' };
import alps from './data/elevationVaduz.json' with { type: 'json' };
import { WGS84, wrapLongitude, type Site } from './geo.ts';
import {demDetail} from './planetDEM.ts';
import { surfaceHeightV7, surfacePoint, surfaceHeight } from './planetSurface.ts';
import type { readHGT } from './hgt.ts';

// Source revisions, vertical datums and notices in docs/spee-livraison/elevation.md.
// The global and local products have very different footprints. Keep their
// samples separate, especially near coastlines and outside the regional tile.
const degrees = 180 / Math.PI;
const missing = -32768;

function grid(data: typeof globe, periodic: boolean) {
  const { width, height, north, west, samplesPerDegree } = data;
  let samples: Int16Array | undefined;
  return (lat: number, lon: number) => {
    const u = (lon - west) * samplesPerDegree;
    const raw = (north - lat) * samplesPerDegree;
    const v = Math.abs(raw - (height - 1)) < 1e-9 ? height - 1 : raw;
    if (!(v >= 0 && v <= height - 1 && u >= 0 && u <= (periodic ? width : width - 1))) return null;
    if (!samples) {
      const binary = atob(data.int16BE);
      if (binary.length !== 2 * width * height) throw new Error('Grille de relief SPEE incomplète');
      samples = new Int16Array(width * height);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = binary.charCodeAt(2 * i) << 8 | binary.charCodeAt(2 * i + 1);
      }
    }
    const i = Math.min(Math.floor(u), width - 1);
    const j = Math.min(Math.floor(v), height - 1);
    const dx = u - i, dy = v - j;
    const next = i + 1 < width ? i + 1 : periodic ? 0 : i;
    const top = j * width, bottom = Math.min(j + 1, height - 1) * width;
    const a = samples[top + i], b = samples[top + next], c = samples[bottom + i], d = samples[bottom + next];
    if (a === missing || b === missing || c === missing || d === missing) return null;
    return (a + dx * (b - a)) * (1 - dy) + (c + dx * (d - c)) * dy;
  };
}

const globalSample = grid(globe, true);
const localSample = grid(coast, false);
const vaduzSample = grid(alps, false);
const attached = new Map<string, ReturnType<typeof readHGT>>();

/** An imported tile applies only to the named site. Recreate that site's
 * terrain after a change so its origin and all relative heights agree. */
export function attachElevation(siteId: string, grid: ReturnType<typeof readHGT>) {
  attached.set(siteId, grid);
}

export function detachElevation(siteId: string) {
  attached.delete(siteId);
}

/** ETOPO1 Ice Surface resampled to 1°. Metres relative to sea level,
 * including negative ocean depths. Only suitable for distant views. */
export function elevationMSL(lat: number, lon: number) {
  return Number.isFinite(lon) ? globalSample(lat, wrapLongitude(lon)) : null;
}

/** Regional heights in metres, EGM96 for SRTM and EGM2008 for GLO-30.
 * The ellipsoidal altitude in Site is left untouched. */
export function createElevation(site: Site) {
  if ((site.bodyId && site.bodyId !== 'earth') || site.fictional || !Number.isFinite(site.altitude)) return null;
  const imported = attached.get(site.id);
  const alpine = !imported && vaduzSample(site.lat, site.lon) !== null;
  const survey = !imported && site.id?.startsWith('wgs84@') && site.id.endsWith('~8');
  const planet = !imported && !alpine && site.id?.startsWith('wgs84@') && site.id.endsWith('~7') &&
    localSample(site.lat,site.lon) === null;
  // Match the survey at every land sample. A submerged bed leaves room
  // for the local water plane and keeps the shore impassable on foot.
  const planetarySample = (lat:number,lon:number) => (survey?surfaceHeight:surfaceHeightV7)(lat,lon) || -2;
  const sample = imported?.sample ?? (survey ? planetarySample : alpine ? vaduzSample : planet ? planetarySample : localSample);
  const originMSL = sample(site.lat, site.lon);
  if (originMSL === null) return null;

  // In the meridian of the ENU origin, x points east and z south. Compute
  // longitude and Bowring latitude directly without allocating point objects
  // or iterating ECEF conversions per vertex of each terrain mesh.
  const { a, b, e2 } = WGS84;
  const phi = site.lat / degrees;
  const sin = Math.sin(phi), cos = Math.cos(phi);
  const n = a / Math.sqrt(1 - e2 * sin * sin);
  const rho0 = (n + site.altitude) * cos;
  const z0 = (n * (1 - e2) + site.altitude) * sin;
  const second = b * e2 / (1 - e2);
  const lon0 = site.lon;

  const project = <T>(x:number,z:number,read:(lat:number,lon:number)=>T) => {
    if (x === 0 && z === 0) return read(site.lat,site.lon);
    const radial = rho0 + z * sin, polar = z0 - z * cos;
    const rho = Math.sqrt(radial * radial + x * x);
    const t = polar * (a / b);
    const scale = 1 / Math.sqrt(rho * rho + t * t);
    const st = t * scale, ct = rho * scale;
    const lat = degrees * Math.atan2(polar + second * st * st * st, rho - a * e2 * ct * ct * ct);
    const lon = lon0 + degrees * Math.atan2(x, radial);
    return read(lat,lon > 180 || lon < -180 ? wrapLongitude(lon) : lon);
  };
  const waterAt = survey ? (x:number,z:number)=>project(x,z,surfacePoint).wet : undefined;
  const relativeHeight=(x:number,z:number)=>{
    const h=project(x,z,sample);
    return h === null ? null : h - originMSL;
  };
  const detail = survey ? demDetail(site.lat,site.lon) : null;
  const source = detail ? detail.source : survey||planet ? 'NOAA ETOPO5 + détail simulé' : imported ? 'HGT' : alpine ? 'Copernicus GLO-30' : 'SRTM3';
  return { source, originMSL, waterAt, resolutionM: detail ? detail.resolutionM : survey||planet ? 9300 : imported?.resolutionM ?? (alpine ? 31 : 93), relativeHeight } as const;
}
