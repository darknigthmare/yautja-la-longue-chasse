import { enuToGeo, wrapLongitude, type GeoPoint, type Site } from './geo.ts';
import { atmosphere, localSun, sunPosition } from './physics.ts';
import { BODY, J2000, position, rotation, type Vec3 } from './solar.ts';

export type WorldProfile = Readonly<{
  id: string;
  kind: 'rock' | 'ice' | 'dust' | 'volcanic' | 'haze';
  pressure: number;    // Pa at the reference surface
  temperature: number; // K, indicative surface temperature in vacuum
  vacuum: boolean;
  composition: string;
  hazard: string;
  orbit: number;           // m, start of the powered approach
  interfaceHeight: number; // m, switch to radial guidance
  ground: string;
  sky: string;
}>;

// Environmental presets and guided flight gates. See docs/spee-livraison/mondes.md.
// Vacuum means negligible aerodynamic drag, including bodies with an exosphere.
function preset(id: string, kind: WorldProfile['kind'], pressure: number, temperature: number,
  composition: string, hazard: string, orbit: number, interfaceHeight: number,
  ground: string, sky = '#030611'): WorldProfile {
  return Object.freeze({ id, kind, pressure, temperature, vacuum: !pressure, composition, hazard,
    orbit, interfaceHeight, ground, sky });
}
const profiles = [
  preset('earth', 'rock', 101325, 288.15, 'Azote et oxygène', 'Météo variable', 408000, 120000, '#637a4b', '#70acd6'),
  preset('moon', 'dust', 0, 250, 'Régolithe et basaltes', 'Poussière abrasive', 100000, 30000, '#979491'),
  preset('mars', 'dust', 610, 210, 'CO₂ et poussière ferrique', 'Tempêtes de poussière', 250000, 110000, '#b96742', '#d2a27d'),
  preset('mercury', 'rock', 0, 440, 'Silicates et régolithe', 'Écarts thermiques extrêmes', 150000, 50000, '#898279'),
  preset('venus', 'haze', 9200000, 737, 'CO₂ et azote', 'Chaleur et pression extrêmes', 320000, 140000, '#ac6a35', '#e7aa55'),
  preset('ceres', 'rock', 0, 167, 'Roches, glace et sels', 'Froid et faible pesanteur', 42000, 14000, '#797875'),
  preset('pluto', 'ice', 1, 44, 'Azote, méthane et CO', 'Sublimation des glaces', 120000, 48000, '#c6a792', '#0b1528'),
  preset('haumea', 'ice', 0, 50, 'Glace d’eau cristalline', 'Rotation rapide', 60000, 20000, '#bdc4ce'),
  preset('makemake', 'ice', 0, 40, 'Glaces riches en méthane', 'Très faible éclairement', 54000, 18000, '#bb9980'),
  preset('eris', 'ice', 0, 30, 'Glace de méthane', 'Froid extrême', 90000, 30000, '#d6d7dc'),
  preset('phobos', 'dust', 0, 233, 'Régolithe sombre', 'Pesanteur infime', 2200, 700, '#736257'),
  preset('deimos', 'dust', 0, 233, 'Poussière rocheuse', 'Très faible vitesse de libération', 1800, 600, '#83766a'),
  preset('io', 'volcanic', 0, 110, 'Soufre et silicates', 'Volcanisme et rayonnement', 120000, 40000, '#c39848'),
  preset('europa', 'ice', 0, 102, 'Glace d’eau et sels', 'Rayonnement intense', 105000, 35000, '#b9aea0'),
  preset('ganymede', 'ice', 0, 110, 'Glace et roches', 'Glace fracturée', 180000, 60000, '#958e85'),
  preset('callisto', 'ice', 0, 134, 'Glace et roches sombres', 'Terrain cratérisé', 150000, 50000, '#736e68'),
  preset('mimas', 'ice', 0, 64, 'Glace d’eau', 'Très faible pesanteur', 24000, 8000, '#aeb0b6'),
  preset('enceladus', 'ice', 0, 75, 'Glace d’eau et sels', 'Jets polaires', 30000, 10000, '#bfcede'),
  preset('tethys', 'ice', 0, 86, 'Glace d’eau', 'Grandes fractures', 48000, 16000, '#b3bcc2'),
  preset('dione', 'ice', 0, 87, 'Glace et roches', 'Escarpements glacés', 51000, 17000, '#a5a7a5'),
  preset('rhea', 'ice', 0, 76, 'Glace et roches', 'Relief cratérisé', 60000, 20000, '#a4a19a'),
  preset('titan', 'haze', 146700, 94, 'Azote et méthane', 'Brume et froid cryogénique', 400000, 180000, '#856143', '#ce8735'),
  preset('iapetus', 'ice', 0, 100, 'Glace et dépôts sombres', 'Crête équatoriale', 60000, 20000, '#716058'),
  preset('miranda', 'ice', 0, 60, 'Glace et roches', 'Falaises abruptes', 27000, 9000, '#999996'),
  preset('ariel', 'ice', 0, 60, 'Glace et roches', 'Réseaux de canyons', 51000, 17000, '#b3b0ac'),
  preset('umbriel', 'ice', 0, 59, 'Glace et matériaux sombres', 'Faible contraste au sol', 51000, 17000, '#686667'),
  preset('titania', 'ice', 0, 60, 'Glace et roches', 'Failles profondes', 66000, 22000, '#a3958a'),
  preset('oberon', 'ice', 0, 58, 'Glace et roches', 'Terrain cratérisé', 63000, 21000, '#917d73'),
  preset('triton', 'ice', 1.4, 38, 'Azote et méthane', 'Geysers et gel d’azote', 120000, 45000, '#cdb1a1', '#081224'),
  preset('charon', 'ice', 0, 53, 'Glace d’eau', 'Canyons et froid extrême', 54000, 18000, '#978b84'),
];
const byBody = new Map(profiles.map(p => [p.id, p]));
export const SOLID_IDS: readonly string[] = Object.freeze(profiles.slice(1).map(p => p.id));

export function profile(id: string): WorldProfile {
  const p = byBody.get(id);
  if (!p) throw new RangeError('Aucune surface solide disponible pour cet astre');
  return p;
}

export function bodyId(site: Site): string { return site.bodyId ?? 'earth'; }

function site(bodyId: string, key: string, name: string, lat: number, lon: number): Site {
  const { kind } = profile(bodyId);
  return Object.freeze({ id: bodyId + key, bodyId, name, lat, lon, altitude: 0, fictional: false,
    biome: kind === 'ice' ? 'ice' : kind === 'dust' || kind === 'haze' ? 'desert' : 'mountain' });
}

// Planetocentric latitude and east-positive longitude. Regions are markers,
// not elevation observations. Descriptive waypoints are defined by the game.
export const WORLD_SITES: readonly Site[] = Object.freeze([
  site('moon', '-tranquility', 'Mer de la Tranquillité', .674, 23.473),
  site('moon', '-tycho', 'Tycho', -43.3, -11.4),
  site('moon', '-copernicus', 'Copernic', 9.6, -20.1),
  site('moon', '-south', 'Pôle Sud lunaire', -90, 0),
  site('moon', '-tsiolkovskiy', 'Tsiolkovski', -20.4, 129.1),
  site('mars', '-jezero', 'Jezero', 18.44, 77.45),
  site('mars', '-gale', 'Gale', -4.59, 137.44),
  site('mars', '-olympus', 'Olympus Mons', 18.65, -133.8),
  site('mars', '-marineris', 'Valles Marineris', -13.9, -59.2),
  site('mars', '-elysium', 'Elysium Planitia', 4.5, 135.6),
  site('mercury', '-caloris', 'Caloris Planitia', 30.5, -170.2),
  site('mercury', '-equator', 'Équateur de Mercure', 0, -40),
  site('venus', '-venera', 'Plaine de Venera 13', -7.5, -57),
  site('venus', '-maxwell', 'Maxwell Montes', 65.2, 3.3),
  site('venus', '-equator', 'Équateur de Vénus', 0, -150),
  site('ceres', '-occator', 'Occator', 19.8, -120.7),
  site('ceres', '-ahuna', 'Ahuna Mons', -10.5, -44.2),
  site('ceres', '-east', 'Méridien de 120° E', 0, 120),
  site('pluto', '-sputnik', 'Sputnik Planitia', 24, 176.4),
  site('haumea', '-equator', 'Équateur d’Hauméa', 0, 0),
  site('haumea', '-south', 'Hémisphère austral', -40, 160),
  site('makemake', '-north', 'Latitude de 23° N', 23, 0),
  site('makemake', '-west', 'Méridien de 80° O', -25, -80),
  site('eris', '-meridian', 'Méridien de référence', -30, 0),
  site('phobos', '-stickney', 'Stickney', 1, -49),
  site('phobos', '-north', 'Belvédère de Mars', 60, 0),
  site('deimos', '-south', 'Méridien de Mars', -35, 0),
  site('deimos', '-far', 'Face opposée à Mars', -20, -180),
  site('io', '-loki', 'Loki Patera', 12.6, 51.2),
  site('io', '-pele', 'Pele', -18.7, 104.7),
  site('europa', '-conamara', 'Conamara Chaos', 9.7, 89),
  site('europa', '-north', 'Belvédère de Jupiter', 60, 0),
  site('ganymede', '-galileo', 'Galileo Regio', 35, -123),
  site('ganymede', '-east', 'Méridien de 140° E', 10, 140),
  site('callisto', '-valhalla', 'Valhalla', 15.1, -56.7),
  site('callisto', '-east', 'Méridien de 130° E', -15, 130),
  site('mimas', '-herschel', 'Herschel', -1.4, -111.5),
  site('mimas', '-east', 'Méridien de 60° E', 0, 60),
  site('enceladus', '-south', 'Fractures australes', -87, 0),
  site('enceladus', '-north', 'Belvédère de Saturne', 60, 0),
  site('enceladus', '-east', 'Équateur d’Encelade', 0, 60),
  site('tethys', '-odysseus', 'Odysseus', 32.8, -128.9),
  site('tethys', '-east', 'Méridien de 25° E', 0, 25),
  site('dione', '-evander', 'Evander', -57, -145),
  site('rhea', '-tirawa', 'Tirawa', 34.9, -151.5),
  site('rhea', '-west', 'Méridien de 15° O', -25, -15),
  site('titan', '-huygens', 'Plaine de Huygens', -10.57, 167.68),
  site('titan', '-east', 'Équateur de Titan', 0, 50),
  site('iapetus', '-ridge', 'Crête équatoriale', 0, -90),
  site('miranda', '-south', 'Hautes latitudes australes', -62, -5),
  site('miranda', '-north', 'Hautes latitudes boréales', 65, 0),
  site('ariel', '-meridian', 'Méridien d’Uranus', -30, 0),
  site('ariel', '-north', 'Hautes latitudes boréales', 65, 0),
  site('umbriel', '-wunda', 'Wunda', -7.9, -86.4),
  site('umbriel', '-north', 'Hautes latitudes boréales', 65, 0),
  site('titania', '-gertrude', 'Gertrude', -15.8, 72.9),
  site('titania', '-north', 'Hautes latitudes boréales', 65, 0),
  site('oberon', '-hamlet', 'Hamlet', -45.9, 44.4),
  site('oberon', '-north', 'Hautes latitudes boréales', 65, 0),
  site('triton', '-cap', 'Calotte australe', -61, 0),
  site('charon', '-north', 'Région polaire nord', 84, 0),
]);
const named = new Map(WORLD_SITES.map(s => [s.id, s]));
const recent = new Map<string, Site>();
const step = 100000;

export function worldSite(id: string, lat: number, lon: number): Site | undefined {
  if (!SOLID_IDS.includes(id) || !Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon)) return;
  lat = Math.round(lat * step) / step || 0;
  lon = Math.abs(lat) === 90 ? 0 : wrapLongitude(Math.round(wrapLongitude(lon) * step) / step) || 0;
  const key = '@' + lat + ',' + lon;
  const found = recent.get(id + key);
  if (found) return found;
  const point = site(id, key, BODY[id].name + ' · ' + lat + '°, ' + lon + '°', lat, lon);
  if (recent.size >= 64) recent.delete(recent.keys().next().value!);
  recent.set(point.id, point);
  return point;
}

export function resolveWorldSite(id: string): Site | undefined {
  if (typeof id !== 'string' || id.length >= 55) return;
  const known = named.get(id);
  if (known) return known;
  const match = /^([a-z]+)@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(id);
  if (!match) return;
  const point = worldSite(match[1], Number(match[2]), Number(match[3]));
  return point?.id === id ? point : undefined;
}

const rad = Math.PI / 180;
const { sin, cos, atan2, hypot, sqrt, exp } = Math;

export function sitePosition(site: Site, p: Vec3): GeoPoint {
  const id = bodyId(site);
  if (id === 'earth') return enuToGeo({ east: p.x, north: -p.z, up: p.y }, site);
  const r = BODY[id].radius, radial = r + site.altitude + p.y;
  const angle = rad * site.lat;
  const h = radial * cos(angle) + p.z * sin(angle);
  const polar = radial * sin(angle) - p.z * cos(angle);
  return {
    lat: atan2(polar, hypot(h, p.x)) / rad,
    lon: wrapLongitude(site.lon + atan2(p.x, h) / rad),
    altitude: hypot(radial, p.x, p.z) - r,
  };
}

// Specific gas constant, heat capacity ratio and layers of constant lapse
// rate [top in geopotential metres, K/m]. The final layer is isothermal.
type Gas = { r: number; gamma: number; layers: [number, number][] };
const gases: Record<string, Gas> = {
  venus: { r: 191.4, gamma: 1.29, layers: [[70000, -.0076], [90000, -.00125]] },
  mars: { r: 191.8, gamma: 1.29, layers: [[50000, -.0013]] },
  titan: { r: 296.8, gamma: 1.4, layers: [[40000, -.0006], [180000, .0007]] },
  pluto: { r: 296.8, gamma: 1.4, layers: [[12000, .0045]] },
  triton: { r: 296.8, gamma: 1.4, layers: [[18000, .002]] },
};

export function worldAir(id: string, altitude: number) {
  if (!Number.isFinite(altitude)) throw new RangeError('Altitude non finie');
  if (id === 'earth') return atmosphere(altitude);
  const p = profile(id), body = BODY[id], h = Math.max(0, altitude);
  const gravity = body.gravity * (body.radius / (body.radius + h)) ** 2;
  let kelvin = p.temperature, pascal = p.pressure;
  if (p.vacuum) return { pascal, kelvin, gravity, density: 0, sound: 0 };
  const { r, gamma, layers } = gases[id];
  const height = body.radius * (h / (body.radius + h));
  let base = 0;
  for (const [top, lapse] of layers) {
    const thickness = Math.min(height, top) - base;
    const final = kelvin + lapse * thickness;
    pascal *= (final / kelvin) ** (-body.gravity / (r * lapse));
    kelvin = final;
    base += thickness;
    if (height <= top) break;
  }
  pascal *= exp(-body.gravity * (height - base) / (r * kelvin));
  if (pascal < 1e-7) pascal = 0;
  return { pascal, kelvin, gravity, density: pascal / (r * kelvin), sound: pascal ? sqrt(gamma * r * kelvin) : 0 };
}

const dot = (a: Vec3, b: Vec3) => a.x*b.x + a.y*b.y + a.z*b.z;
const cross = (a: Vec3, b: Vec3) => ({ x: a.y*b.z-a.z*b.y, y: a.z*b.x-a.x*b.z, z: a.x*b.y-a.y*b.x });
const unit = (a: Vec3, sign = 1) => {
  const scale = sign / hypot(a.x, a.y, a.z);
  return { x: a.x*scale, y: a.y*scale, z: a.z*scale };
};
const difference = (a: Vec3, b: Vec3) => ({ x: a.x-b.x, y: a.y-b.y, z: a.z-b.z });

// Mean pole right ascension and declination in the equator of J2000.
const poles: Record<string, [number, number]> = {
  mercury: [281.01, 61.415], venus: [272.76, 67.16], mars: [317.681, 52.887],
  ceres: [291.418, 66.764], pluto: [132.993, -6.163], moon: [269.9949, 66.5392],
};
const eps = rad * 23.439291111;
function ecliptic(x: number, y: number, z: number) {
  return { x, y: y*cos(eps) + z*sin(eps), z: z*cos(eps) - y*sin(eps) };
}

function axes(id: string, jd: number, center: Vec3) {
  const body = BODY[id];
  if (body.kind === 'moon' && id !== 'moon') {
    // The solar catalogue uses fixed orbital planes for the synchronous moons.
    // Infer the plane from a second position and keep the parent at zero longitude.
    const parent = body.parent!;
    const x = unit(difference(position(parent, jd), center));
    const later = jd + body.periodDays / 4;
    const next = difference(position(parent, later), position(id, later));
    const z = unit(cross(x, next), body.rotationHours < 0 && id !== 'charon' ? -1 : 1);
    return { x, y: cross(z, x), z };
  }

  let w = rotation(id, jd);
  let u: Vec3, v: Vec3;
  if (id === 'earth') {
    const days = jd - J2000, precession = rad * 1.397 * days / 36525;
    const tilt = rad * (23.439 - .00000036 * days);
    w = rad * (280.46061837 + 360.98564736629 * days);
    u = { x: cos(precession), y: -sin(precession), z: 0 };
    v = { x: cos(tilt)*sin(precession), y: cos(tilt)*cos(precession), z: -sin(tilt) };
  } else if (poles[id]) {
    let [ra, dec] = poles[id];
    if (id === 'moon') {
      const node = rad * (125.045 - .0529921 * (jd - J2000));
      ra -= 3.8787 * sin(node);
      dec += 1.5419 * cos(node);
      w += rad * 3.561 * sin(node);
    }
    // Pluto's IAU positive pole points south of the ecliptic.
    if (id === 'pluto') w = 2 * rotation(id, J2000) - w;
    ra *= rad;
    dec *= rad;
    u = ecliptic(-sin(ra), cos(ra), 0);
    v = ecliptic(-sin(dec)*cos(ra), -sin(dec)*sin(ra), cos(dec));
  } else {
    // Conventional meridian for poorly constrained dwarf planet orientations.
    const tilt = rad * (body.rotationHours < 0 ? 180 - body.tilt : body.tilt);
    u = { x: 1, y: 0, z: 0 };
    v = { x: 0, y: cos(tilt), z: sin(tilt) };
  }
  const a = cos(w), b = sin(w);
  return {
    x: { x: a*u.x+b*v.x, y: a*u.y+b*v.y, z: a*u.z+b*v.z },
    y: { x: a*v.x-b*u.x, y: a*v.y-b*u.y, z: a*v.z-b*u.z },
    z: cross(u, v),
  };
}

// Keep only the most recent basis for each body, reused for stars and parent.
const frames = new Map<string, { jd: number; light: Vec3; basis: ReturnType<typeof axes> }>();
function frame(id: string, jd: number) {
  const cached = frames.get(id);
  if (cached?.jd === jd) return cached;
  const center = position(profile(id).id, jd);
  const result = { jd, light: unit(center, -1), basis: axes(id, jd, center) };
  frames.set(id, result);
  return result;
}

/** Rotate a J2000 ecliptic vector, preserving its length. No translation. */
export function eclipticToBody(id: string, jd: number, vector: Vec3): Vec3 {
  const { x, y, z } = frame(id, jd).basis;
  return { x: dot(vector, x), y: dot(vector, y), z: dot(vector, z) };
}

/** Sun direction in the rotating body frame. +X is (0°,0°), +Y is 90° east. */
export function worldSun(id: string, jd: number): Vec3 {
  if (id === 'earth') return sunPosition(jd);
  return eclipticToBody(id, jd, frame(id, jd).light);
}

export function surfaceSun(site: Site, jd: number): Vec3 {
  const id = bodyId(site);
  if (id === 'earth') return localSun(jd, site.lat, site.lon);
  const s = worldSun(id, jd), lat = site.lat * rad, lon = site.lon * rad;
  const h = s.x*cos(lon) + s.y*sin(lon);
  return { x: s.y*cos(lon)-s.x*sin(lon), y: h*cos(lat)+s.z*sin(lat), z: h*sin(lat)-s.z*cos(lat) };
}
