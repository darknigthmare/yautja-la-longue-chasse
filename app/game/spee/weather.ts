import { wrapLongitude, type Site } from './geo.ts';
import { bodyId, profile, worldSun } from './worlds.ts';

export type Weather = {
  kind: 'clear' | 'cloud' | 'rain' | 'snow' | 'storm' | 'dust' | 'haze';
  name: string;
  cloud: number;
  precipitation: number;
  dust: number;
  fog: number;
  windX: number; // east, m/s
  windZ: number; // south, m/s
  gust: number; // peak speed, m/s
  temperature: number; // K
  visibility: number; // m
  lightning: number; // instantaneous optical envelope
};

const { sin, cos, hypot, max, min, PI } = Math;
const rad = PI / 180;
const unit = (n: number) => min(1, max(0, n));
function smooth(a: number, b: number, n: number) {
  const t = unit((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}

const names: Record<Weather['kind'], string> = {
  clear: 'Ciel dégagé', cloud: 'Nuageux', rain: 'Pluie', snow: 'Neige',
  storm: 'Orage', dust: 'Poussière', haze: 'Brume',
};
const moisture: Record<Site['biome'], number> = {
  forest: .55, desert: .24, ice: .42, wetland: .61, grass: .48, mountain: .5,
};

// Each world gets a stable phase, independent of site names, loading order and
// random numbers used by gameplay. Pressure systems cross the date line in XYZ.
function phase(id: string) {
  let k = 0x53504545;
  for (let i = 0; i < id.length; i++) k = Math.imul(k ^ id.charCodeAt(i), 16777619);
  return (k >>> 0) * (2 * PI / 4294967296);
}

/** Surface weather, evaluated at the mission's Julian date. The moving fronts
 * are synthetic fields on the unit sphere, not an external forecast. */
export function weather(site: Site, jd: number): Weather {
  if (!Number.isFinite(jd) || !Number.isFinite(site.lat) || Math.abs(site.lat) > 90 ||
      !Number.isFinite(site.lon) || !Number.isFinite(site.altitude)) throw new RangeError('Point météo invalide');
  const id = bodyId(site), p = profile(id);
  if (p.vacuum) return {
    kind: 'clear', name: 'Vide', temperature: p.temperature, visibility: 200000,
    cloud: 0, precipitation: 0, dust: 0, fog: 0, windX: 0, windZ: 0, gust: 0, lightning: 0,
  };

  const lat = site.lat * rad, lon = Math.abs(site.lat) === 90 ? 0 : wrapLongitude(site.lon) * rad;
  const c = cos(lat), x = c * cos(lon), y = c * sin(lon), z = sin(lat);
  const sun = worldSun(id, jd);
  const light = x * sun.x + y * sun.y + z * sun.z;
  const seed = phase(id);
  const seconds = (jd - 2451545) * 86400;
  // An initial phase offset for the synthetic weather fronts only. This
  // keeps both reference approaches open without changing astronomical time.
  const h = seconds / 3600 + 7;
  // Long waves advect on scales of hours, showers on scales of minutes.
  // Local gusts use a separate seconds-scale field, never the frame clock.
  const belt = sin(4*x + 7*y - 5*z + .17*h + seed);
  const front = .54*sin(26*x - 13*y + 21*z - .59*h + seed)
              + .29*cos(41*y + 23*z + 1.06*h + 3*seed) + .17*belt;
  const cell = .64*sin(171*y - 208*x + 183*z + 4.1*h - seed)
             + .36*cos(391*x + 275*y + 180*z - 8.63*h + seed);
  const pulse = .5 + .31*sin(.32*seconds + 920*x + 601*z + seed)
                  + .19*cos(.115*seconds - 773*y + 500*x);
  const system = .5 + .5*front;
  let temperature = p.temperature, cloud = 0, precipitation = 0, fog = 0, dust = 0;
  let windScale = 1, storm = 0;

  if (id === 'earth') {
    // Climatic baseline is separate from the current synoptic anomalies.
    // The solar declination reverses the seasonal contribution by hemisphere.
    const altitude = min(9000, max(-500, site.altitude));
    const offset = site.biome === 'desert' ? 5 : site.biome === 'ice' ? -7 : site.biome === 'mountain' ? -8 : 0;
    const humid = unit(moisture[site.biome] + .37*front + .18*cell + .06*belt);
    cloud = smooth(.23, .79, humid);
    temperature = 301 - 30*z*z - 15*z**4 + 32*z*sun.z + offset - .0065*altitude
                + 6*light*(1-.6*cloud) - 3*front + 1.7*cell;
    precipitation = smooth(.61, .94, humid) * smooth(240, 260, temperature);
    storm = smooth(.61, .94, precipitation) * smooth(277, 287, temperature);
    dust = site.biome === 'desert' ? smooth(.44, .95, .72*belt - .28*cell) * (1-cloud) : 0;
    const mist = smooth(.43, .95, humid) * (1 - smooth(-.24, .45, light));
    fog = unit(.08*cloud + .38*precipitation + .46*mist + .35*dust);
    windScale = 2.8 + 5.3*system + 11*storm + 7*dust;
  } else if (id === 'mars') {
    temperature += 42*light - 28*z*z + 18*z*sun.z + 4*cell;
    dust = smooth(.46, .95, .52 + .42*front + .18*cell);
    cloud = .28 * smooth(.06, .86, -cell - .3*light);
    fog = .06 + .72*dust;
    windScale = 5 + 9*system + 13*dust;
  } else if (id === 'venus') {
    // Upper cloud deck. No sulphuric acid precipitation reaches the ground.
    temperature += 1.6*light + front;
    cloud = .96 + .04*system;
    fog = .48 + .22*system + .07*cell;
    windScale = .45 + .65*system;
  } else if (id === 'titan') {
    temperature += 1.8*light - 1.4*z*z + .45*front;
    cloud = .32 + .6*system;
    precipitation = smooth(.79, .99, system + .17*cell) * smooth(90.7, 92, temperature);
    fog = .57 + .09*cell + .2*precipitation;
    windScale = .5 + .9*system + 1.4*precipitation;
  } else {
    // Thin nitrogen atmospheres of Pluto and Triton.
    temperature += 2.1*light + .75*front;
    fog = .04 + .055*system;
    windScale = 1.3 + 2.3*system;
  }

  // Project a continuous body-fixed vector into the tangent plane, adding a
  // zonal component that vanishes at the poles. No random heading per tile.
  const a = cos(7*x + 12*z + .45*h + seed);
  const b = sin(11*y - 7*z - .47*h + seed);
  const d = cos(9*y + 8*x - .24*h - seed);
  const magnitude = windScale * (.8 + .29*pulse + .12*cell);
  const windX = magnitude * (.57*c*cos(4*lat) + .68*(b*cos(lon) - a*sin(lon)));
  const windZ = magnitude * .68 * ((a*cos(lon) + b*sin(lon))*z - c*d);
  const gust = hypot(windX, windZ) + windScale * (.12 + .38*pulse);
  const visibility = 200000 / (1 + 1.8*cloud + 170*fog*fog + 125*dust*dust + 64*precipitation**2);
  // One soft lightning pulse at a time. Phase is continuous across midnight.
  const strike = seconds + 7*belt + 4*cell + 21*seed;
  const cycle = strike - 23*Math.floor(strike/23);
  const lightning = storm * smooth(0, .14, cycle) * (1 - smooth(.14, .84, cycle));

  const kind: Weather['kind'] = dust > .12 ? 'dust' : storm > .04 ? 'storm'
    : precipitation > .015 ? id === 'earth' && temperature < 273.15 ? 'snow' : 'rain'
    : fog > .36 ? 'haze' : cloud > .43 ? 'cloud' : 'clear';
  const name = kind === 'rain' && id === 'titan' ? 'Pluie de méthane' : names[kind];
  return { kind, name, cloud, precipitation, fog, dust, windX, windZ, gust, visibility, lightning, temperature };
}
