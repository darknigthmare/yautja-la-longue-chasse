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
