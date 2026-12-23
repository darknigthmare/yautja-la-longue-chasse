import data from './data/exoWrath.json';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {hamletsNear} from './exoNaturalist';
import {rangeTo, spatialHash, surfaceFrame, surfacePoint, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {mul, seedOf} from './starCatalog';

/** The anger of a world: tornadoes, waves, floods, quakes, eruptions, and what no human ever saw. The world,
 * the place and the clock of the voyage decide everything, so the same visit meets the same disaster. */
export const wrathTuning = data;
export type WrathForm = keyof typeof data.forms;
export type WrathKind = keyof typeof data.kinds;
export type Nature = {form: WrathForm; name: string; biomes: string[]; advice: string; harm: number; tint: string;
  pace?: number; high?: number; wide?: number; half?: number; stuff?: string; glow?: number; down?: boolean; bites?: boolean; grain?: string};
export const natures = data.kinds as unknown as Record<WrathKind, Nature>;
const {forms} = data, {floor, abs, hypot, sin, cos, min, max, PI, sqrt} = Math;
const seedFor = (w: ExoWorld, tag: string) => seedOf('exo-wrath-' + tag + '-' + w.system + '/' + w.body);
const ease = (a: number, b: number, n: number) => { const t = min(1, max(0, (n - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What a world can throw, in a fixed order. */
export const wrathsOf = (biome: string) => {
  const own = (Object.keys(natures) as WrathKind[]).filter(k => natures[k].biomes.includes(biome));
  return own.length ? own : (Object.keys(natures) as WrathKind[]).filter(k => natures[k].biomes.includes('other'));
};
export type WrathDate = {n: number; kind: WrathKind; start: number; end: number};
/** One date of the calendar: what, and when it strikes. Two neighbours never repeat the same anger. */
export function wrathDate(w: ExoWorld, n: number): WrathDate {
  const seed = seedFor(w, 'dates'), period = data.everyS * (.8 + .4 * spatialHash(1, 2, 3, seed)), own = wrathsOf(exoHuntBody(w)?.biome ?? 'other');
  // Each world goes through its own list in its own order.
  const turn = own.map((k, i) => ({k, at: spatialHash(i, 4, 4, seed)})).sort((a, b) => a.at - b.at), kind = turn[(n % own.length + own.length) % own.length].k, {lastS} = forms[natures[kind].form];
  const start = n * period + data.warnS + spatialHash(n, 5, 7, seed) * (period - lastS - data.warnS);
  return {n, kind, start, end: start + lastS};
}
/** The one that is on, or the next to come. */
export function wrathAt(w: ExoWorld, time: number): WrathDate & {on: boolean} {
  const period = data.everyS * (.8 + .4 * spatialHash(1, 2, 3, seedFor(w, 'dates'))), n = floor(time / period), now = wrathDate(w, n), at = time < now.end ? now : wrathDate(w, n + 1);
  return {...at, on: time >= at.start};
}

export type Bomb = ExoPoint & {time: number; size: number; seed: number};
export type Crack = {time: number; at: ExoPoint[]; wide: number};
export type Spike = ExoPoint & {id: string; time: number; high: number; lean: number; seed: number};
export type Jet = ExoPoint & {cycle: number; phase: number; size: number; seed: number};
export type Wrath = {
  id: string; kind: WrathKind; nature: Nature; site: ExoPoint; bearing: number; start: number; end: number; seed: number;
  /** Height of the ground at the site, and the water it can hold. */ floor: number; level: number;
  bombs: Bomb[]; cracks: Crack[]; spikes: Spike[]; jets: Jet[]; lava: ExoPoint[];
};
/** Steepest way down from a place, and how steep. */
function downhill(p: ExoPoint, terrain: ExoTerrain, reach = 40) {
  const h = (b: number) => terrain.sample(travel(p, b, reach, terrain.radius)), n = (h(0) - h(PI)) / (2 * reach), e = (h(PI / 2) - h(-PI / 2)) / (2 * reach);
  return {bearing: Math.atan2(-e, -n), slope: hypot(n, e)};
}
/** Walks down to the bottom of the bowl around a place, and finds how high its rim stands. */
function bowl(from: ExoPoint, terrain: ExoTerrain) {
  let p = from, y = terrain.sample(p);
  for (let step = 24, n = 0; step > 3 && n < 40; n++) {
    let best = y, at = p;
    for (let i = 0; i < 8; i++) { const q = travel(p, i * PI / 4, step, terrain.radius), h = terrain.sample(q); if (h < best) { best = h; at = {lat: q.lat, lon: q.lon}; } }
    if (at === p) step /= 2; else { p = at; y = best; }
  }
  let rim = Infinity;
  for (let i = 0; i < 16; i++) { let top = -Infinity; for (let r = 18; r <= forms.flood.ringM; r += 12) top = max(top, terrain.sample(travel(p, i * PI / 8, r, terrain.radius))); rim = min(rim, top); }
  return {p, y, rim};
}
const scatter = (n: number, count: number, h: (i: number, m: number) => number, site: ExoPoint, far: number, radius: number, near = 0) =>
  Array.from({length: count}, (_, i) => { const p = travel(site, 2 * PI * h(i, n), near + (far - near) * sqrt(h(i, n + 1)), radius); return {lat: p.lat, lon: p.lon}; });

function raise(w: ExoWorld, d: WrathDate, id: string, spot: ExoPoint, seed: number, terrain: ExoTerrain): Wrath | null {
  const nature = natures[d.kind], {radius} = terrain, h = (i: number, m: number) => spatialHash(i, m, 9, seed), {form} = nature;
  let site = spot, bearing = 2 * PI * h(0, 1) - PI, level = 0;
  if (nature.down) { const slope = downhill(site, terrain); if (slope.slope < .05) return null; bearing = slope.bearing; }
  if (form === 'flood') {
    const b = bowl(site, terrain), deep = min(nature.high!, b.rim - .25 - b.y);
    if (deep < 1.2) return null;
    site = b.p; level = b.y + deep;
  }
  const out: Wrath = {id, kind: d.kind, nature, site, bearing, start: d.start, end: d.end, seed, floor: terrain.sample(site), level, bombs: [], cracks: [], spikes: [], jets: [], lava: []};
  if (form === 'vent') {
    const {bombs, ringM, coneM, lavaM, lastS} = forms.vent;
    out.bombs = scatter(20, bombs, h, site, ringM, radius, coneM * 1.5).map((p, i) => ({...p, time: d.start + 6 + (lastS - 26) * (i + h(i, 22)) / bombs, size: .6 + .9 * h(i, 23) ** 2, seed: h(i, 24)}));
    // Lava takes the easiest way, as water does, and never climbs back.
    let p = site, way = downhill(site, terrain).bearing; out.lava.push(p);
    for (let s = 0; s < lavaM; s += 7) {
      let best = Infinity, to = p, turn = way;
      for (let k = -3; k <= 3; k++) { const a = wrap(way + k * .3), q = travel(p, a, 7, radius), y = terrain.sample(q) + abs(k) * .12; if (y < best) { best = y; to = {lat: q.lat, lon: q.lon}; turn = wrap(a + q.turn); } }
      p = to; way = turn; out.lava.push(p);
    }
  }
  if (form === 'bolts') { const {everyS, ringM, lastS} = forms.bolts, n = floor(lastS / everyS); out.bombs = scatter(30, n, h, site, ringM, radius).map((p, i) => ({...p, time: d.start + (i + .8 * h(i, 32)) * everyS, size: .7 + .6 * h(i, 33), seed: h(i, 34)})); }
  if (form === 'quake') {
    const {cracks, crackM, crackWideM, shocks} = forms.quake;
    out.cracks = scatter(40, cracks, h, site, crackM, radius, 6).map((p, i) => {
      const at: ExoPoint[] = [p], n = 9 + floor(8 * h(i, 42)); let q = p, a = 2 * PI * h(i, 43);
      for (let k = 0; k < n; k++) { a += (h(i * 40 + k, 44) - .5) * 1.15; const t = travel(q, a, 2.1 + 2.2 * h(i * 40 + k, 45), radius); a = wrap(a + t.turn); q = {lat: t.lat, lon: t.lon}; at.push(q); }
      return {time: d.start + shocks[i % shocks.length] + forms.quake.telegraphS + .3 * h(i, 46), at, wide: crackWideM * (.6 + .8 * h(i, 47))};
    });
  }
  if (form === 'geysers') { const {count, ringM, cycleS} = forms.geysers; out.jets = scatter(50, count, h, site, ringM, radius).map((p, i) => ({...p, cycle: cycleS[0] + (cycleS[1] - cycleS[0]) * h(i, 52), phase: h(i, 53), size: .7 + .6 * h(i, 54), seed: h(i, 55)})); }
  if (form === 'bloom') {
    const {count, ringM} = forms.bloom;
    // The crystal spreads from the centre outwards.
    out.spikes = scatter(60, count, h, site, ringM, radius).map((p, i) => { const r = rangeTo(site, p, radius).distance / ringM; return {...p, id: id + '/' + i, time: d.start + 2 + r * 46 + 5 * h(i, 62), high: (.7 + 4.4 * h(i, 63) ** 3) * (1.15 - .5 * r), lean: (h(i, 64) - .5) * .7, seed: h(i, 65)}; }).filter(s => !terrain.builtOver(s, 6));
  }
  return out;
}
/** Every disaster of one date that a hunter at this place can meet, the nearest first. Towns are spared. */
export function wrathsNear(w: ExoWorld, d: WrathDate, p: ExoPoint, terrain: ExoTerrain): Wrath[] {
  const {cellM, chance, reachM, townM} = data, {radius} = terrain, seed = seedFor(w, 'sites/' + d.n), c = mul(surfaceFrame(p).up, radius), n = Math.ceil(reachM / cellM);
  const at = [c.x, c.y, c.z].map(v => floor(v / cellM)), spots: {q: ExoPoint; far: number; id: string; own: number}[] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
    const [x, y, z] = [at[0] + i, at[1] + j, at[2] + k], h = (m: number) => spatialHash(x * 19 + m, y, z, seed + m * 53);
    if (h(0) >= chance) continue;
    const v = {x: (x + h(1)) * cellM, y: (y + h(2)) * cellM, z: (z + h(3)) * cellM};
    if (abs(hypot(v.x, v.y, v.z) - radius) >= cellM / 2) continue;
    const q = surfacePoint(v), far = rangeTo(p, q, radius).distance;
    if (far < reachM && !terrain.builtOver(q, townM)) spots.push({q, far, id: w.system + '/' + w.body + '/' + d.kind + '/' + d.n + '/' + [x, y, z].join(','), own: floor(h(4) * 1e6)});
  }
  if (!spots.length) return [];
  const homes = hamletsNear(w, p, reachM + townM, terrain).map(v => v.site);
  return spots.sort((a, b) => a.far - b.far).filter(s => !homes.some(t => rangeTo(t, s.q, radius).distance < townM)).slice(0, 4)
    .flatMap(s => raise(w, d, s.id, s.q, s.own, terrain) ?? []);
}

// ---- Where it is, and what it does to a body ----

/** How strongly it runs, 0 to 1. */
export const swellOf = (d: Pick<Wrath, 'start' | 'end'>, time: number) => ease(d.start, d.start + data.fadeS, time) * (1 - ease(d.end - data.fadeS, d.end, time));
/** The eye of a column, which wanders along its way. */
export function eyeOf(d: Wrath, time: number, radius: number): ExoPoint & {heading: number} {
  const {swayM, swayPerM} = forms.vortex, s = d.nature.pace! * (time - (d.start + d.end) / 2), p = travel(d.site, d.bearing, s, radius), heading = wrap(d.bearing + p.turn), q = travel(p, heading + PI / 2, swayM * sin(s * swayPerM * PI + d.seed), radius);
  return {lat: q.lat, lon: q.lon, heading};
}
/** Position along and across the way of a front. */
export function across(d: Pick<Wrath, 'site' | 'bearing'>, p: ExoPoint, radius: number) { const r = rangeTo(d.site, p, radius), a = r.bearing - d.bearing; return {along: r.distance * cos(a), aside: r.distance * sin(a)}; }
export const crestOf = (d: Wrath, time: number) => d.nature.pace! * (time - (d.start + d.end) / 2);
/** Height of the front over its bed, `back` metres behind the crest. */
export function surgeHigh(d: Wrath, time: number, back: number, aside: number) {
  const {toeM, tailM, edgeM} = forms.surge, half = d.nature.half!, side = 1 - ease(half - edgeM, half + edgeM * .4, abs(aside));
  const shape = back < 0 ? ease(-toeM * .42, 0, back) : back < 6 ? 1 : 1 - ease(6, tailM, back) ** .7;
  return d.nature.high! * swellOf(d, time) * side * shape;
}
/** How much a place stands above the ground around it. */
export function standing(p: ExoPoint, y: number, terrain: ExoTerrain) {
  let sum = 0; for (let i = 0; i < 6; i++) sum += terrain.sample(travel(p, i * PI / 3, forms.surge.ringM, terrain.radius));
  return y - sum / 6;
}
export const floodLevel = (d: Wrath, time: number) => { const {riseS} = forms.flood; return d.floor - .4 + (d.level - d.floor + .4) * ease(d.start, d.start + riseS, time) * (1 - ease(d.end - riseS, d.end, time)); };
/** Strength of the ground shaking at a distance from the centre. */
export function shakeOf(d: Wrath, time: number, distance: number) {
  const {shocks, force, shakeS, ringM} = forms.quake;
  let most = 0; shocks.forEach((s, i) => { const t = time - d.start - s; if (t > 0 && t < shakeS) most = max(most, force[i] * ease(0, .5, t) * (1 - ease(shakeS * .4, shakeS, t))); });
  return most * (1 - ease(ringM * .35, ringM, distance));
}
export const lavaAt = (d: Wrath, time: number) => max(0, min(forms.vent.lavaM, (time - d.start - 14) * forms.vent.lavaMps));
/** 0 at rest, below 0 while it only steams, 0 to 1 while it plays. */
export function jetOf(j: Jet, d: Wrath, time: number) {
  const {burstS, telegraphS} = forms.geysers;
  if (time < d.start || time > d.end) return 0;
  const t = ((time - d.start) / j.cycle + j.phase) % 1 * j.cycle;
  return t < telegraphS ? -t / telegraphS : t < telegraphS + burstS ? max(.001, sin(PI * (t - telegraphS) / burstS)) : 0;
}
/** 0 between two waves, 1 when the field is broken. */
export const pulseOf = (d: Wrath, time: number) => { const {cycleS, burstS} = forms.pulse, t = (time - d.start) % cycleS; return time < d.start || time > d.end || t > burstS ? 0 : 1 - ease(burstS * .6, burstS, t); };
/** Distance from a point to a broken line. */
export function lineGap(p: ExoPoint, line: readonly ExoPoint[], radius: number, upTo = Infinity) {
  let best = Infinity, run = 0;
  for (let i = 1; i < line.length && run < upTo; i++) {
    const a = rangeTo(line[i - 1], p, radius), b = rangeTo(line[i - 1], line[i], radius), t = a.distance * cos(a.bearing - b.bearing), k = min(b.distance, upTo - run, max(0, t));
    best = min(best, hypot(a.distance * sin(a.bearing - b.bearing), t - k)); run += b.distance;
  }
  return best;
}

export type Blow = {id: string; damage: number; every: number};
/** What a disaster does to a body here and now. `high` is the height of the feet over the ground, `cover` what a roof lets through. */
export type Toll = {blow?: Blow; /** Metres per second and bearing. */ push?: {mps: number; bearing: number}; slow?: number; depth?: number; near: number};
export function tollAt(d: Wrath, p: ExoPoint, y: number, time: number, terrain: ExoTerrain, body: {high: number; motion: number; cover: number}): Toll {
  const {radius} = terrain, {form, harm} = d.nature, on = time >= d.start && time <= d.end, at = rangeTo(p, d.site, radius), k = swellOf(d, time);
  switch (form) {
    case 'vortex': {
      const {coreM, graspM, pullMps, everyS} = forms.vortex, r = rangeTo(p, eyeOf(d, time, radius), radius), core = coreM * d.nature.wide!, grasp = graspM * d.nature.wide!, near = r.distance;
      if (!on || near > grasp) return {near};
      const f = k * (1 - ease(core * .5, grasp, near));
      return {near, push: {mps: pullMps * f, bearing: r.bearing - .75}, slow: 1 - .35 * f, blow: near < core * 1.15 && k > .4 ? {id: 'vortex', damage: harm, every: everyS} : undefined};
    }
    case 'surge': {
      const {along, aside} = across(d, p, radius), back = crestOf(d, time) - along, near = max(0, -back, back - forms.surge.tailM, abs(aside) - d.nature.half!), thick = on ? surgeHigh(d, time, back, aside) : 0;
      if (thick < .3) return {near};
      const depth = thick - max(0, standing(p, y, terrain)) - body.high;
      if (depth < .35) return {near};
      const f = min(1, depth / 1.6);
      return {near, depth, slow: 1 - (1 - forms.surge.slow) * f, push: {mps: d.nature.pace! * forms.surge.carry * f, bearing: d.bearing}, blow: {id: 'surge', damage: Math.round(harm * (.5 + .5 * f)), every: forms.surge.everyS}};
    }
    case 'flood': {
      const {ringM, wadeM, drownM, slow, everyS} = forms.flood, depth = on && at.distance < ringM ? floodLevel(d, time) - y - body.high : 0, near = max(0, at.distance - ringM);
      if (depth < .12) return {near};
      return {near, depth, slow: depth > wadeM ? 1 - (1 - slow) * min(1, depth / drownM) : 1, blow: d.nature.bites || depth > drownM ? {id: 'flood', damage: harm, every: everyS} : undefined};
    }
    case 'quake': {
      const shake = shakeOf(d, time, at.distance), {telegraphS, everyS, stumbleMps, stumble} = forms.quake;
      if (body.high < .6) for (const c of d.cracks) if (time > c.time && time < d.end + 200 && lineGap(p, c.at, radius) < c.wide * .5 * ease(0, .5, time - c.time)) return {near: 0, blow: {id: 'crack', damage: time < c.time + telegraphS ? harm : 8, every: everyS}, slow: .5};
      return {near: at.distance, slow: 1 - .45 * shake, blow: shake > .35 && body.motion > stumbleMps && body.high < .3 ? {id: 'stumble', damage: stumble, every: 3} : undefined};
    }
    case 'vent': {
      const {coneM, lavaWideM, everyS} = forms.vent;
      if (on && at.distance < coneM * k) return {near: at.distance, blow: {id: 'lava', damage: harm, every: everyS}, push: {mps: 4, bearing: at.bearing + PI}};
      if (time > d.start && time < d.end + 40 && body.high < .5 && lineGap(p, d.lava, radius, lavaAt(d, time)) < lavaWideM / 2) return {near: at.distance, slow: .6, blow: {id: 'lava', damage: Math.round(harm / 2), every: everyS}};
      return {near: at.distance};
    }
    case 'geysers': {
      const {wideM, everyS} = forms.geysers; let near = Infinity;
      for (const j of d.jets) { const r = rangeTo(p, j, radius); near = min(near, r.distance); if (r.distance < wideM * j.size && jetOf(j, d, time) > .15) return {near: 0, blow: {id: 'jet', damage: harm, every: everyS}, push: {mps: 7, bearing: r.bearing + PI}}; }
      return {near};
    }
    case 'rain': { const f = k * (1 - ease(forms.rain.ringM * .8, forms.rain.ringM, at.distance)) * body.cover; return {near: max(0, at.distance - forms.rain.ringM), blow: f > forms.rain.ripe ? {id: 'rain', damage: Math.max(1, Math.round(harm * f)), every: forms.rain.everyS} : undefined}; }
    default: return {near: at.distance};
  }
}
/** Falling fire, lightning and rising crystal: one blow each, at one moment. */
export function strikesOf(d: Wrath): {at: ExoPoint; time: number; reach: number; harm: number; id: string}[] {
  const {harm, form} = d.nature;
  return form === 'vent' ? d.bombs.map(b => ({at: b, time: b.time, reach: forms.vent.bombReachM * b.size, harm, id: 'bomb'})) : form === 'bolts' ? d.bombs.map(b => ({at: b, time: b.time, reach: forms.bolts.wideM * b.size, harm, id: 'bolt'})) :
    form === 'bloom' ? d.spikes.map(s => ({at: s, time: s.time, reach: .5 + s.high * .3, harm: Math.round(harm * min(1, .4 + s.high / 4)), id: 'spike'})) : [];
}

/** What an animal does about it. They feel it before any instrument: `bearing` is the way out. */
export type Dread = {bearing: number; dead: boolean};
export function dreadOf(d: Wrath, p: ExoPoint, y: number, seed: number, time: number, terrain: ExoTerrain): Dread | null {
  const {form} = d.nature, {radius} = terrain;
  if (form === 'ebb' || form === 'pulse' || form === 'rain' || time < d.start - data.omenS || time > d.end) return null;
  const r = rangeTo(p, d.site, radius);
  if (form === 'vortex') { const eye = rangeTo(p, eyeOf(d, max(d.start, time), radius), radius); return eye.distance < 75 ? {bearing: eye.bearing + PI, dead: time > d.start && eye.distance < forms.vortex.coreM * .7} : null; }
  if (form === 'surge') {
    const {along, aside} = across(d, p, radius), ahead = along - crestOf(d, max(d.start, time)), half = d.nature.half!;
    if (ahead < -forms.surge.tailM || ahead > 170 || abs(aside) > half + 25) return null;
    const thick = surgeHigh(d, time, -ahead, aside);
    return {bearing: d.bearing + (aside < 0 ? -1 : 1) * (half > 100 ? .5 : 1.25), dead: thick > 1.6 && seed * 977 % 1 < .02 && thick - max(0, standing(p, y, terrain)) > 1.2};
  }
  if (form === 'flood') return r.distance < forms.flood.ringM * .7 && y < d.level + 1 ? {bearing: r.bearing + PI, dead: floodLevel(d, time) - y > 1.7 && seed * 977 % 1 < .01} : null;
  if (form === 'quake') return time < d.start && r.distance < forms.quake.ringM * .5 || shakeOf(d, time, r.distance) > .2 ? {bearing: r.bearing + PI + (seed * 613 % 1 - .5) * 1.6, dead: false} : null;
  const ring = form === 'vent' ? forms.vent.ringM : form === 'geysers' ? forms.geysers.ringM + 12 : form === 'bolts' ? forms.bolts.ringM : forms.bloom.ringM + 10;
  return r.distance < ring ? {bearing: r.bearing + PI, dead: form === 'vent' && r.distance < forms.vent.coneM * .7 && time > d.start} : null;
}

// ---- What the hunter keeps of it ----

export const WRATH_KEY = 'spee.exo.wrath';
export type WrathRegister = {version: 1; /** Disasters lived through. */ lived: string[]; /** Crystals taken. */ cut: string[]};
export const newWrathRegister = (): WrathRegister => ({version: 1, lived: [], cut: []});
const listed = (v: unknown, most: number, spike: boolean): v is string[] => Array.isArray(v) && v.length <= most && new Set(v).size === v.length && v.every(id => {
  if (typeof id !== 'string' || id.length > 170) return false;
  const [system, body, kind, n, cell, own, ...rest] = id.split('/');
  return !rest.length && Object.hasOwn(natures, kind ?? '') && /^\d+$/.test(n ?? '') && /^-?\d+(,-?\d+){2}$/.test(cell ?? '') && (spike ? natures[kind as WrathKind].form === 'bloom' && /^\d{1,3}$/.test(own ?? '') : own === undefined) && !!exoHuntBody({system, body});
});
/** Strict: anything else is kept as it is and never replaced. */
export function readWrathRegister(raw: string | null): WrathRegister | null {
  if (raw === null) return newWrathRegister();
  try { const v = JSON.parse(raw); return v && typeof v === 'object' && Object.keys(v).length === 3 && v.version === 1 && listed(v.lived, data.register.lived, false) && listed(v.cut, data.register.cut, true) ? v : null; } catch { return null; }
}
export const recall = (r: WrathRegister, what: 'lived' | 'cut', id: string): WrathRegister => r[what].includes(id) ? r : {...r, [what]: [...r[what], id].slice(-data.register[what])};
/** Units of crystal in a spike; the thin ones are worth nothing. */
export const gemsOf = (s: Pick<Spike, 'high'>) => s.high < data.crystal.fromM ? 0 : min(data.crystal.most, 1 + floor((s.high - data.crystal.fromM) / 1.1));
