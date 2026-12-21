// SPEE V2.8. Physical coordinates are independent of the historical galaxy
// chart and of any scale chosen by the renderer. See systeme-solaire.md.
export const J2000 = 2_451_545;
export const AU = 149_597_870_700;
const DAY = 86_400;
const CENTURY = 36_525;
const G = 6.67430e-11;
const DEG = Math.PI / 180;
const TAU = 2 * Math.PI;
const { sin, cos, sqrt } = Math;

export type Vec3 = { x: number; y: number; z: number };
export type SolarBody = Readonly<{
  id: string;
  name: string;
  kind: 'star' | 'planet' | 'dwarf' | 'moon';
  parent: string | null;
  radius: number;        // mean spherical radius, m
  mass: number;          // kg
  gravity: number;       // GM/R², m/s², ignores centrifugal force
  tilt: number;          // obliquity, degrees
  rotationHours: number; // sidereal, negative for retrograde
  periodDays: number;
  distance: number;      // semi-major axis relative to parent, m
  inclination: number;   // relative to the J2000 ecliptic, degrees
  eccentricity: number;
  note?: string;
}>;

// JPL "Approximate Positions of the Planets", table 1, 1800–2050.
// a [AU], e, i, mean longitude, longitude of perihelion, ascending node
// [degrees] at J2000 and secular changes per Julian century.
type Elements = [number, number, number, number, number, number];
type Ephemeris = { base: Elements; rates: Elements; epoch?: number };
const planets: Record<string, Ephemeris> = {
  mercury: {
    base: [.38709927, .20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
    rates: [.00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081],
  },
  venus: {
    base: [.72333566, .00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
    rates: [.00000390, -.00004107, -.00078890, 58517.81538729, .00268329, -.27769418],
  },
  earth: {
    base: [1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0],
    rates: [.00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0],
  },
  mars: {
    base: [1.52371034, .09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    rates: [.00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343],
  },
  jupiter: {
    base: [5.20288700, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    rates: [-.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106],
  },
  saturn: {
    base: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    rates: [-.00125060, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794],
  },
  uranus: {
    base: [19.18916464, .04725744, .77263783, 313.23810451, 170.95427630, 74.01692503],
    rates: [-.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589],
  },
  neptune: {
    base: [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574],
    rates: [.00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664],
  },
  pluto: {
    base: [39.48211675, .24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684],
    rates: [-.00031596, .00005170, .00004818, 145.20780515, -.04062942, -.01183482],
  },
  // Minor Planet Center elements, fixed ellipse at the stated epoch.
  ceres: minor(2461000.5, 2.7656157, .0795763, 10.58789, 80.24963, 73.29974, 231.53975, .21429712),
  haumea: minor(2460600.5, 42.9203649, .1983178, 28.20847, 121.86591, 240.99593, 220.88163, .00350517),
  makemake: minor(2460600.5, 45.3841905, .1635304, 29.03373, 79.26068, 296.7554, 168.41459, .00322364),
  eris: minor(2460600.5, 68.1040789, .434306, 43.77787, 36.06369, 150.71804, 210.56621, .00175366),
};

function minor(epoch: number, a: number, e: number, i: number, node: number, arg: number, m: number, n: number): Ephemeris {
  return { epoch, base: [a, e, i, node + arg + m, node + arg, node], rates: [0, 0, 0, n * CENTURY, 0, 0] };
}

type Plane = { u: Vec3; v: Vec3 };
const axes: Record<string, Plane & { rate: number }> = {};
const spin: Record<string, number> = {};
const origin = (): Vec3 => ({ x: 0, y: 0, z: 0 });
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;

function body(id: string, name: string, kind: SolarBody['kind'], parent: string | null,
  radiusKm: number, mass: number, tilt: number, rotationHours: number, prime: number,
  periodDays: number, distance: number, inclination: number, eccentricity: number, note?: string): SolarBody {
  const radius = radiusKm * 1000;
  spin[id] = prime * DEG;
  return Object.freeze({ id, name, kind, parent, radius, mass, gravity: G * mass / (radius * radius),
    tilt, rotationHours, periodDays, distance, inclination, eccentricity, note });
}

function planet(id: string, name: string, radiusKm: number, mass: number, tilt: number,
  hours: number, prime: number, note?: string): SolarBody {
  const { base, rates, epoch } = planets[id];
  return body(id, name, epoch || id === 'pluto' ? 'dwarf' : 'planet', 'sun',
    radiusKm, mass, tilt, hours, prime, 360 * CENTURY / rates[3], base[0] * AU, Math.abs(base[2]), base[1], note);
}

// Synchronous satellites. Approximate each mean orbit by its IAU spin
// equator. W + 180° points from the parent to the satellite. Convert the
// equatorial J2000 basis to ecliptic J2000 before evaluating any position.
function moon(id: string, name: string, parent: string, radiusKm: number, mass: number, aKm: number,
  e: number, ra: number, dec: number, prime: number, degreesPerDay: number): SolarBody {
  const eps = 23.439291111 * DEG, a = ra * DEG, d = dec * DEG;
  const ecliptic = (x: number, y: number, z: number) =>
    ({ x, y: y * cos(eps) + z * sin(eps), z: z * cos(eps) - y * sin(eps) });
  const u = ecliptic(-sin(a), cos(a), 0);
  const v = ecliptic(-sin(d) * cos(a), -sin(d) * sin(a), cos(d));
  axes[id] = { u, v, rate: degreesPerDay * DEG };
  const n = Math.sign(degreesPerDay) * (u.x * v.y - u.y * v.x);
  const period = 360 / Math.abs(degreesPerDay);
  return body(id, name, 'moon', parent, radiusKm, mass, 0, period * 24 * Math.sign(n), prime,
    period, aKm * 1000, Math.acos(n) / DEG, e, 'Orbite moyenne et rotation synchrone approchées.');
}

export const BODIES: readonly SolarBody[] = Object.freeze([
  body('sun', 'Soleil', 'star', null, 695700, 1.98847e30, 7.25, 609.12, 84.176, 0, 0, 0, 0),
  planet('mercury', 'Mercure', 2439.7, 3.3011e23, .034, 1407.5094, 329.599),
  planet('venus', 'Vénus', 6051.8, 4.8675e24, 177.36, -5832.48, 160.20),
  planet('earth', 'Terre', 6371.0088, 5.97217e24, 23.4393, 23.9344696, 190.147),
  planet('mars', 'Mars', 3389.5, 6.4171e23, 25.19, 24.622962, 176.05),
  planet('jupiter', 'Jupiter', 69911, 1.89813e27, 3.13, 9.92491, 43.3),
  planet('saturn', 'Saturne', 58232, 5.6834e26, 26.73, 10.65622, 38.9),
  planet('uranus', 'Uranus', 25362, 8.681e25, 97.77, -17.24, 203.81),
  planet('neptune', 'Neptune', 24622, 1.02413e26, 28.32, 16.11, 253.18),
  planet('ceres', 'Cérès', 469.7, 9.384e20, 4, 9.07417, 170.65),
  planet('pluto', 'Pluton', 1188.3, 1.303e22, 119.6, -153.293904, 302.695),
  planet('haumea', 'Hauméa', 798, 4.006e21, 126, -3.91534, 0, 'Rayon sphérique équivalent, axe approché.'),
  planet('makemake', 'Makémaké', 715, 3.1e21, 0, 22.8266, 0, 'Masse estimée, axe de simulation.'),
  planet('eris', 'Éris', 1163, 1.6466e22, 0, 378.86, 0, 'Rotation supposée synchrone avec Dysnomie, axe de simulation.'),
  body('moon', 'Lune', 'moon', 'earth', 1737.4, 7.342e22, 6.68, 655.72, 38.3213, 27.321661, 384400e3, 5.145, .0549),
  moon('phobos', 'Phobos', 'mars', 11.08, 1.066e16, 9376, .0151, 317.671, 52.886, 35.188, 1128.84475928),
  moon('deimos', 'Déimos', 'mars', 6.2, 1.476e15, 23463, .00033, 316.657, 53.510, 79.399, 285.16188899),
  moon('io', 'Io', 'jupiter', 1821.5, 8.932e22, 421700, .0041, 268.05, 64.50, 200.39, 203.4889538),
  moon('europa', 'Europe', 'jupiter', 1560.8, 4.800e22, 671100, .0094, 268.08, 64.51, 36.022, 101.3747235),
  moon('ganymede', 'Ganymède', 'jupiter', 2631.2, 1.482e23, 1070400, .0013, 268.20, 64.57, 44.064, 50.3176081),
  moon('callisto', 'Callisto', 'jupiter', 2410.3, 1.076e23, 1882700, .0074, 268.72, 64.83, 259.51, 21.5710715),
  moon('mimas', 'Mimas', 'saturn', 198.2, 3.75e19, 185539, .0196, 40.66, 83.52, 333.46, 381.994555),
  moon('enceladus', 'Encelade', 'saturn', 252.1, 1.080e20, 238042, .0047, 40.66, 83.52, 6.32, 262.7318996),
  moon('tethys', 'Téthys', 'saturn', 531, 6.174e20, 294672, .0001, 40.66, 83.52, 8.95, 190.6979085),
  moon('dione', 'Dioné', 'saturn', 561.4, 1.095e21, 377415, .0022, 40.66, 83.52, 357.6, 131.5349316),
  moon('rhea', 'Rhéa', 'saturn', 763.5, 2.306e21, 527068, .001, 40.38, 83.55, 235.16, 79.6900478),
  moon('titan', 'Titan', 'saturn', 2574.7, 1.3452e23, 1221865, .0288, 39.4827, 83.4279, 186.5855, 22.5769768),
  moon('iapetus', 'Japet', 'saturn', 734.3, 1.806e21, 3560820, .0283, 318.16, 75.03, 355.2, 4.5379572),
  moon('miranda', 'Miranda', 'uranus', 235.8, 6.59e19, 129900, .0013, 257.43, -15.08, 30.70, -254.6906892),
  moon('ariel', 'Ariel', 'uranus', 578.9, 1.353e21, 191020, .0012, 257.43, -15.10, 156.22, -142.8356681),
  moon('umbriel', 'Umbriel', 'uranus', 584.7, 1.172e21, 266300, .0039, 257.43, -15.10, 108.05, -86.8688923),
  moon('titania', 'Titania', 'uranus', 788.9, 3.527e21, 435910, .0011, 257.43, -15.10, 77.74, -41.3514316),
  moon('oberon', 'Obéron', 'uranus', 761.4, 3.014e21, 583520, .0014, 257.43, -15.10, 6.77, -26.7394932),
  moon('triton', 'Triton', 'neptune', 1353.4, 2.139e22, 354759, .000016, 299.36, 41.17, 296.53, -61.2572637),
  moon('charon', 'Charon', 'pluto', 606, 1.586e21, 19596, .00016, 132.993, -6.163, 122.695, 56.3625225),
]);

export const BODY: Readonly<Record<string, SolarBody>> = Object.freeze(Object.fromEntries(BODIES.map(b => [b.id, b])));

function checked(id: string, jd: number) {
  if (!Object.hasOwn(BODY, id)) throw new RangeError('Astre inconnu.');
  if (!Number.isFinite(jd)) throw new RangeError('Jour julien invalide.');
  return BODY[id];
}

export function julianDay(date: Date) {
  const value = date.getTime() / (DAY * 1000) + 2440587.5;
  if (!Number.isFinite(value)) throw new RangeError('Date invalide.');
  return value;
}

export function rotation(id: string, jd: number) {
  const hours = checked(id, jd).rotationHours;
  return (spin[id] + ((jd - J2000) * 24 / hours % 1) * TAU) % TAU;
}

function eccentricAnomaly(mean: number, e: number) {
  if (!(e >= 0 && e < 1)) throw new RangeError('Orbite elliptique invalide.');
  const m = mean % TAU;
  let x = m;
  for (let k = 0; k < 10; k++) {
    const delta = (x - e * sin(x) - m) / (1 - e * cos(x));
    x -= delta;
    if (Math.abs(delta) < 1e-12) return x;
  }
  throw new RangeError('Orbite hors du domaine de calcul.');
}

function ellipse(body: SolarBody, jd: number) {
  let plane: Plane, a: number, e: number, mean: number;
  if (body.kind === 'moon') {
    plane = axes[body.id];
    a = body.distance;
    e = body.eccentricity;
    // Charon's pole itself points south. Its rate in this local basis is
    // positive even though the orbit is retrograde relative to the ecliptic.
    mean = spin[body.id] + Math.PI + axes[body.id].rate * (jd - J2000);
  } else {
    const { base, rates, epoch } = planets[body.id];
    const t = (jd - (epoch ?? J2000)) / CENTURY;
    const element = (index: number) => base[index] + rates[index] * t;
    a = AU * element(0);
    e = element(1);
    const i = element(2) * DEG, peri = element(4) * DEG, node = element(5) * DEG;
    mean = element(3) * DEG - peri;
    const orient = (angle: number): Vec3 => ({
      x: cos(node) * cos(angle) - sin(node) * sin(angle) * cos(i),
      y: sin(node) * cos(angle) + cos(node) * sin(angle) * cos(i),
      z: sin(angle) * sin(i),
    });
    plane = { u: orient(peri - node), v: orient(peri - node + Math.PI / 2) };
  }
  const eccentric = eccentricAnomaly(mean, e);
  const minorAxis = a * sqrt(1 - e * e);
  return (angle = 0) => {
    const x = a * (cos(eccentric + angle) - e), y = minorAxis * sin(eccentric + angle);
    const { u, v } = plane;
    return { x: x * u.x + y * v.x, y: x * u.y + y * v.y, z: x * u.z + y * v.z };
  };
}

// Dominant periodic terms of the lunar series (Meeus, chapter 47).
// Ecliptic of date → J2000 by first-order precession in longitude.
function lunar(jd: number): Vec3 {
  const t = (jd - J2000) / CENTURY;
  const d = (297.850192 + 445267.111403 * t - .001882 * t * t) * DEG;
  const m = (357.529109 + 35999.050291 * t) * DEG;
  const p = (134.963396 + 477198.867506 * t + .008741 * t * t) * DEG;
  const f = (93.272095 + 483202.017523 * t - .003654 * t * t) * DEG;
  const h = 2 * d;
  const lon = DEG * (218.316448 + (481267.881234 - 1.397) * t
    + 6.288774 * sin(p) + 1.274027 * sin(h-p) + .658314 * sin(h) + .213618 * sin(2*p)
    - .185116 * sin(m) - .114332 * sin(2*f) + .058793 * sin(h-2*p) + .057066 * sin(h-m-p)
    + .053322 * sin(h+p) + .045758 * sin(h-m) - .040923 * sin(m-p) - .03472 * sin(d)
    - .030383 * sin(m+p) + .015327 * sin(h-2*f) - .012528 * sin(p+2*f) + .01098 * sin(p-2*f)
    + .010675 * sin(2*h-p) + .010034 * sin(3*p) + .008548 * sin(2*h-2*p)
    - .007888 * sin(h+m-p) - .006766 * sin(h+m) - .005163 * sin(d-p));
  const lat = DEG * (5.128122 * sin(f) + .280602 * sin(p+f) + .277693 * sin(p-f)
    + .173237 * sin(h-f) + .055413 * sin(h-p+f) + .046271 * sin(h-p-f)
    + .032573 * sin(h+f) + .017198 * sin(2*p+f) + .009266 * sin(h+p-f) + .008822 * sin(2*p-f)
    + .008216 * sin(h-m-f) + .004324 * sin(h-2*p-f) + .0042 * sin(h+p+f) - .003359 * sin(h+m-f));
  const r = 1000 * (385000.56 - 20905.355 * cos(p) - 3699.111 * cos(h-p)
    - 2955.968 * cos(h) - 569.925 * cos(2*p) + 48.888 * cos(m) - 3.149 * cos(2*f)
    + 246.158 * cos(h-2*p) - 152.138 * cos(h-m-p) - 170.733 * cos(h+p)
    - 204.586 * cos(h-m) - 129.62 * cos(m-p) + 108.743 * cos(d) + 104.755 * cos(m+p)
    + 10.321 * cos(h-2*f) + 79.661 * cos(p-2*f) - 34.782 * cos(2*h-p) - 23.21 * cos(3*p)
    - 21.636 * cos(2*h-2*p) + 24.208 * cos(h+m-p) + 30.824 * cos(h+m));
  return { x: r * cos(lat) * cos(lon), y: r * cos(lat) * sin(lon), z: r * sin(lat) };
}

function relative(b: SolarBody, jd: number) {
  return b.id === 'moon' ? lunar(jd) : ellipse(b, jd)();
}

// Earth-Moon and Pluto-Charon have a common barycentre in the solar table.
// Correct the primary once and use that same centre for all local orbits.
function centre(b: SolarBody, jd: number): Vec3 {
  if (b.kind === 'moon') return position(b.parent!, jd);
  const companion = b.id === 'earth' ? BODY.moon : b.id === 'pluto' ? BODY.charon : null;
  return companion ? add(origin(), relative(companion, jd), -companion.mass / (b.mass + companion.mass)) : origin();
}

/** Heliocentric geometric vector in metres. +X vernal equinox, +Z ecliptic north, J2000. */
export function position(id: string, jd: number): Vec3 {
  const b = checked(id, jd);
  return b.kind === 'star' ? origin() : add(centre(b, jd), relative(b, jd));
}

/** Closed guide in metres, parent held at its current position. */
export function orbitPath(id: string, jd: number, segments = 128): Vec3[] {
  const b = checked(id, jd);
  if (!Number.isInteger(segments) || segments < 3 || segments > 4096) throw new RangeError('Échantillonnage invalide.');
  if (b.kind === 'star') return [];
  const c = centre(b, jd);
  const point = id === 'moon' ? (angle: number) => lunar(jd + angle * b.periodDays / TAU) : ellipse(b, jd);
  const path = Array.from({ length: segments }, (_, i) => add(c, point(TAU * i / segments)));
  path.push({ ...path[0] });
  return path;
}

/** Geometric centre-to-centre visibility and ideal circular coplanar transfer.
 * Δv in m/s excludes escape, plane changes, arrival at a surface and waiting.
 * Specific energy is the orbital mechanical energy per kg of transfer ellipse. */
export function transfer(from: string, to: string, jd: number) {
  const start = position(from, jd), end = position(to, jd);
  const line = add(end, start, -1), square = dot(line, line), distance = sqrt(square);
  const occluder = square === 0 ? undefined : BODIES.find(b => {
    if (b.id === from || b.id === to) return false;
    const offset = add(position(b.id, jd), start, -1);
    const fraction = dot(offset, line) / square;
    if (fraction <= 0 || fraction >= 1) return false;
    const miss = add(offset, line, -fraction);
    return dot(miss, miss) <= b.radius ** 2;
  });
  const visibility = { distance, lightSeconds: distance / 299792458, visible: !occluder, occluder: occluder?.id ?? null };
  const a = BODY[from], b = BODY[to];
  if (a === b) return { ...visibility, days: 0, deltaV: 0, specificEnergy: null };
  if (!a.parent || a.parent !== b.parent) return { ...visibility, days: null, deltaV: null, specificEnergy: null };
  const mu = G * BODY[a.parent].mass, semimajor = (a.distance + b.distance) / 2;
  const burn = (r: number) => Math.abs(sqrt(mu * (2 / r - 1 / semimajor)) - sqrt(mu / r));
  return { ...visibility, days: Math.PI * sqrt(semimajor ** 3 / mu) / DAY,
    deltaV: burn(a.distance) + burn(b.distance), specificEnergy: -mu / (2 * semimajor) };
}
