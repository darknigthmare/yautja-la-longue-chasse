import data from './data/exoLandmarks.json';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {identityOf} from './exoIdentity';
import {around, cellSite, hamletsNear, inStream, slope} from './exoNaturalist';
import {ruinsNear} from './exoRuins';
import {newTitanRegister, titansNear} from './exoTitanRules';
import {makeTerrain, rangeTo, travel, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** Places that the eye picks out on the skyline: arches, giant trees, old bones. They are part of the
 * world like its relief: derived from its seed, never written in a save. */
export const landmarkTuning = data;
export type LandmarkKind = keyof typeof data.kinds;
export type Landmark = ExoPoint & {id: string; kind: LandmarkKind; form: number; heading: number; size: number; floor: number; seed: number};
type Foot = [x: number, z: number, r: number];

/** What stands on the ground, in units of the body: x to its right, z behind. A hunter walks under the rest. */
export function feet(kind: LandmarkKind, form: number): Foot[] {
  switch (kind) {
    case 'arche': return form === 2 ? [[-2.5, 0, .85], [0, .1, .6], [2.4, 0, .85]] : [[-2.15, 0, .85], [2.25, 0, .9]];
    case 'ossements': return [-1.9, -1.2, -.5, .2, .9, 1.6, 2.3].map((z): Foot => [0, z, .3]).concat([[0, -2.75, .62]]);
    case 'geant': return [[0, 0, .72]];
    case 'orgues': return [[0, 0, 1.35], [.95, .5, .8], [-.8, .6, .8]];
    case 'eclats': return [[0, 0, .6], [.7, .3, .42], [-.6, .45, .4]];
    case 'chapeaux': return caps(form).map(([x, z, h]) => [x, z, .1 + .075 * h]);
    case 'stele': return stones(form).map(s => [s.x, s.z, .34]);
    case 'corail': return [[0, 0, .5]];
    // A ring of wall with one way in, before it.
    case 'geode': return Array.from({length: 13}, (_, i): Foot => { const a = .62 + i / 12 * (2 * Math.PI - 1.24); return [Math.sin(a) * 2.25, -Math.cos(a) * 2.25, .52]; });
    case 'ilots': return [[0, 0, .3]];
    case 'tronc': return form === 2 ? [-1.5, -.9, -.3, .3, .9, 1.5].map((x): Foot => [x, .1, .42]) : [[0, 0, .66]];
    case 'coquille': return [[-.7, 0, .75], [.35, 0, .75]];
    case 'ronces': return thorns(form).flatMap(([x0, z0, x1, z1, , r]): Foot[] => [[x0, z0, r * 1.5], [x1, z1, r * 1.5]]);
    case 'lanternes': return [[0, 0, .6]];
    case 'anneau': return [[0, 0, .85]];
    case 'demoiselles': return pillars(form).map(([x, z, , r]) => [x, z, r * 1.1]);
  }
}
/** Shared by the collider and the sculptor. */
export const thorns = (form: number): [number, number, number, number, number, number][] => ([[-2.4, .4, 1.9, -.6, 3.4 - .3 * form, .3], [-1.2, -1.9, 1.3, 1.9, 2.2 + .5 * form, .22], [-.4, 2.2, 2.5, 1.2, 1.5, .16]]);
export const caps = (form: number): [number, number, number][] => ([[0, 0, 4.6 - .5 * form], [1.35, .5, 2.6], [-1.05, .95, 2 + .4 * form], [.35, -1.3, 1.4]]);
export const pillars = (form: number): [number, number, number, number][] => ([[0, 0, 3.8 - .3 * form, .44], [1.5, .6, 2.9, .36], [-1.3, .9, 2.3 + .3 * form, .34], [.5, -1.6, 1.7, .3]]);
export const stones = (form: number) => Array.from({length: 5 + form}, (_, i) => {
  const a = i / (5 + form) * 2 * Math.PI, far = 2.3;
  return {x: Math.sin(a) * far, z: -Math.cos(a) * far, a, h: 1.7 + 1.1 * ((i * .618 + form * .3) % 1), lean: i === 2 ? .34 : .05 * ((i * .377) % 1)};
});

const memory = new Map<string, Landmark | null>();
function siteIn(w: ExoWorld, x: number, y: number, z: number, ground: () => ExoTerrain): Landmark | null {
  const id = [w.system, w.body, x, y, z].join('/'), old = memory.get(id);
  if (old !== undefined) return old;
  if (memory.size > 4096) memory.clear();
  const body = exoHuntBody(w), biome = body && identityOf(body).landmarks;
  const found = biome && cellSite(w, x, y, z, data.cell, data.share, 'spee-landmarks-v1', body.radius);
  let site: Landmark | null = null;
  if (found) {
    const {p, roll} = found, terrain = ground(), kinds = Object.entries(biome) as [LandmarkKind, number][];
    let pick = roll(4); const [kind] = kinds.find(([, share]) => (pick -= share) < 0) ?? kinds[0];
    const {size: [low, high], wide} = data.kinds[kind], size = low + (high - low) * roll(5) ** 1.5, reach = wide * size;
    // Out of the way of paved ground, of roofs, and of the round of a colossus.
    if (!inStream(p, terrain, 5) && !terrain.builtOver(p, data.quietM + reach) && slope(p, terrain, reach) <= reach * 2 * data.slopeM && !ruinsNear(w, p, data.quietM + reach, terrain).length && !hamletsNear(w, p, data.quietM + reach, terrain).length &&
      !titansNear(newTitanRegister(), w, p, 200, terrain, 0).some(t => t.distance < t.site.roam + data.titanM + reach)) {
      const heading = roll(6) * 2 * Math.PI - Math.PI, form = Math.floor(roll(7) * data.forms);
      const at = {...p, id, kind, form, heading, size, seed: roll(8), floor: 0};
      // It sinks to its lowest foot: nothing floats over a hollow.
      at.floor = Math.min(...feet(kind, form).map(([u, v]) => terrain.sample(spot(at, u, v, terrain.radius))));
      site = at;
    }
  }
  memory.set(id, site);
  return site;
}
const spot = (l: Landmark, x: number, z: number, radius: number) => travel(l, l.heading + Math.atan2(x, -z), Math.hypot(x, z) * l.size, radius);

export function landmarksNear(w: ExoWorld, p: ExoPoint, reach: number, ground?: ExoTerrain) {
  const body = exoHuntBody(w);
  if (!body) return [];
  let made = ground;
  return around(p, reach, data.cell, body.radius, (x, y, z) => siteIn(w, x, y, z, () => made ??= makeTerrain(body)));
}
/** Nobody walks through stone. Changes `e` in place, never further than where it came from. */
export function holdLandmarks(w: ExoWorld, e: ExoPoint, before: ExoPoint) {
  const radius = exoHuntBody(w)?.radius;
  if (!radius || before.lat === e.lat && before.lon === e.lon) return;
  for (const {site} of landmarksNear(w, e, data.senseM)) for (const [x, z, r] of feet(site.kind, site.form)) {
    const q = spot(site, x, z, radius), d = rangeTo(q, e, radius), m = r * site.size + data.bodyM;
    if (d.distance >= m) continue;
    const was = rangeTo(q, before, radius).distance;
    if (d.distance >= was) continue;
    const edge = travel(q, d.bearing, Math.min(m, was), radius); e.lat = edge.lat; e.lon = edge.lon;
  }
}
/** The landing gear needs open sky. */
export const landmarkUnder = (w: ExoWorld, e: ExoPoint) => landmarksNear(w, e, data.senseM).some(({site, distance}) => distance < data.kinds[site.kind].wide * site.size + 8);
