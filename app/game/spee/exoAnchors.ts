import type {BufferGeometry} from 'three';
import {COAT} from './exoMorph';
import type {ExoPoint} from './exoTerrain';

/** Where a rope can really hold: a limb or a roof of rock, read from the very body that is drawn. */
export type Hold = {x: number; y: number; z: number; /** Half thickness of what the rope goes around. */ r: number};
/** `lat`, `lon`: the ground right under it. `high`: from that ground to the rope. A thick roof takes a spike instead of a loop. */
export type Support = ExoPoint & {high: number; name: string; spike: boolean; thick: number; /** Chart metres, for the drawing only. */ top: [number, number, number]; tie?: [number, number, number]};
export const holdTuning = {/** Free room around a hanging body. */ clearM: .75, lowM: 2.95, highM: 14, trunkM: .85, loopM: .3, reachM: 2.4, seekM: 70};

const solid: ReadonlySet<number> = new Set([COAT.bark, COAT.skin, COAT.shell, COAT.horn, COAT.stone]);
/** Undersides with nothing below them, in the units of the body, lowest first. `clear` in the same units. */
export function holdsOf(g: BufferGeometry, clear: number): Hold[] {
  const p = g.getAttribute('position'), live = g.getAttribute('live'), rig = g.getAttribute('rig'), at: number[] = [], floor = new Map<string, number>(), cell = (v: number) => Math.floor(v / clear);
  for (let i = 0; i < p.count; i++) {
    // Leaves and what the wind moves carry nothing, but nothing may stand in the way either.
    if (solid.has(Math.round(live.getY(i))) && !(rig.getX(i) && rig.getZ(i) * rig.getW(i) > .05)) at.push(i);
    const key = cell(p.getX(i)) + '/' + cell(p.getZ(i)); if (solid.has(Math.round(live.getY(i)))) floor.set(key, Math.min(floor.get(key) ?? Infinity, p.getY(i)));
  }
  const out: Hold[] = [], taken = new Set<string>();
  for (const i of at.sort((a, b) => p.getY(a) - p.getY(b))) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = cell(x) + '/' + cell(z); if (y < clear * 2 || taken.has(key)) continue;
    let free = true; for (let a = -1; a < 2 && free; a++) for (let b = -1; b < 2; b++) if ((floor.get(cell(x) + a + '/' + (cell(z) + b)) ?? Infinity) < y - clear * 1.1) { free = false; break; }
    if (!free) continue;
    let top = y; for (const j of at) if (p.getY(j) > top && p.getY(j) - y < clear * 3 && Math.hypot(p.getX(j) - x, p.getZ(j) - z) < clear * .3) top = p.getY(j);
    taken.add(key); out.push({x, y, z, r: (top - y) / 2}); if (out.length >= 24) break;
  }
  return out;
}
/** The best of them once grown to its size: the lowest that leaves room for a body, then a higher one for the long beasts. */
export function bestHolds(list: readonly Hold[], wide: number, tall: number) {
  const fit = list.filter(h => h.y * tall >= holdTuning.lowM && h.y * tall <= holdTuning.highM && Math.hypot(h.x, h.z) * wide >= holdTuning.trunkM), first = fit[0], long = fit.find(h => h.y * tall > 4.6 && h !== first);
  return [first, long].filter((h): h is Hold => !!h);
}

/** Where feet can stand: `rim` is set for a cap, whose edge goes all round. */
export type Perch = {x: number; y: number; z: number; rim: number};
/** Upper faces of the wood with room above them, in the units of the body: one low, one high. `m` is a metre in those units. */
export function perchesOf(g: BufferGeometry, m: number, low: number, high: number): Perch[] {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), live = g.getAttribute('live'), rig = g.getAttribute('rig'), wood: number[][] = [];
  for (let i = 0; i < p.count; i++) if (solid.has(Math.round(live.getY(i))) && !(rig.getX(i) && rig.getZ(i) * rig.getW(i) > .05)) {
    const x = p.getX(i), z = p.getZ(i); wood.push([x, p.getY(i), z, n.getY(i), Math.hypot(x, z), Math.floor((Math.atan2(x, z) / Math.PI + 1) * 3.999)]);
  }
  // Sorted by height, so that each foothold only looks at the wood just around it; one foothold a hand's breadth.
  wood.sort((a, b) => a[1] - b[1]);
  const out: Perch[] = [], cells = new Set<string>(), cell = (v: number) => Math.floor(v / (.3 * m)); let start = 0;
  const found = wood.map(([x, y, z, flat, far]) => {
    if (flat <= .72 || y <= low || y >= high) return null;
    const key = cell(x) + '/' + cell(y) + '/' + cell(z); if (cells.has(key)) return null; cells.add(key);
    while (wood[start][1] < y - 1.6 * m) start++;
    let near = 0, rim = 0, sides = 0;
    for (let j = start; j < wood.length; j++) {
      const w = wood[j], dy = w[1] - y; if (dy > 1.7 * m) break;
      const dx = w[0] - x, dz = w[2] - z, d = dx * dx + dz * dz;
      if (dy > .3 * m && d < .16 * m * m) return null;
      if (Math.abs(dy) < .5 * m && d < .49 * m * m) near++;
      if (dy < 0 && d < 25 * m * m && w[4] > 1.1 * m) { rim = Math.max(rim, w[4]); sides |= 1 << w[5]; }
    }
    // Wood on all eight sides around the axis, and feet near the axis: a cap, not a branch.
    const cap = sides === 255 && far < .9 * m; return near < 3 ? null : {x, y, z, rim: cap ? rim : 0, score: flat + Math.min(near, 12) * .03 - far / m * .06 + (cap ? .5 : 0)};
  }).filter(v => !!v).sort((a, b) => b.score - a.score);
  for (const v of found) if (out.length < 2 && !out.some(o => Math.abs(o.y - v.y) < 3 * m)) out.push({x: v.x, y: v.y, z: v.z, rim: v.rim});
  return out;
}
