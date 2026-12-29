import * as T from 'three';
import type {Morph, V} from './exoMorph';

/** Colours, folds and banks that the works of every country share. */
export const colour = (hex: string) => new T.Color(hex);
export const mix = (a: string, b: string, k: number) => colour(a).lerp(colour(b), k);
export const fold = (x: number) => 1 - 2 * Math.abs(Math.sin(x));
/** The tones of a biome. */
export type ReserveHues = {rock: string; live: string; soil: string; glow: string; biome: string};
export type Ground = (x: number, z: number) => number;
export type P3 = [x: number, y: number, z: number];

/** The same metre positions are sent to the mesh worker and drawn synchronously. */
export function forBankSamples(path:number[][],visit:(x:number,z:number,h:number,i:number,fraction:number)=>void){
  path.forEach((p,i)=>{
    const count=i<path.length-1?5:1,q=path[i+1]??p;
    for(let k=0;k<count;k++){
      const t=k/count;
      visit(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t,i,t);
    }
  });
}

/** A solid bank along a line: walls of roots, sandstone benches, shelves of ice. `sharp`: how square its section is. */
export function bank(m: Morph, path: number[][], half: number, ground: Ground, sharp: number, o: {paint: (t: number, a: number) => T.Color; coat: number; relief?: (t: number, a: number) => number; under?: number; glow?: number}) {
  const pts: V[] = [], rows: [number, number, number][] = [], lengths = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])), total = lengths.reduce((a, b) => a + b, 0), under = o.under ?? 1.6;
  const starts=[0];for(const len of lengths)starts.push(starts[starts.length-1]+len);
  forBankSamples(path,(x,z,h,i,t)=>{
    const g=ground(x,z);
    pts.push([x, g+(h-under)/2, z]);rows.push([(starts[i]+t*(lengths[i]??0))/total,half,(h+under)/2]);
  });
  const square = (a: number) => (Math.abs(Math.sin(a)) ** sharp + Math.abs(Math.cos(a)) ** sharp) ** (-1 / sharp);
  m.tube(pts, rows, {sides: 34, steps: Math.min(90, Math.max(14, Math.round(total * 1.5))), up: [0, 1, 0], paint: o.paint, coat: o.coat, glow: o.glow,
    shape: (t, a) => square(a) * (1 + (o.relief?.(t, a) ?? 0) * (Math.cos(a) > .82 ? .12 : 1)), hollow: (_, a) => .42 + .58 * Math.max(0, .5 + .5 * Math.cos(a)) ** .6});
  return {total, at(s: number, side: number, high: number): P3 {
    const f = Math.min(.999, Math.max(0, s)) * total; let i = 0, u = f; while (i < lengths.length - 1 && u > lengths[i]) u -= lengths[i++];
    const p = path[i], q = path[i + 1], t = u / lengths[i], dx = (q[0] - p[0]) / lengths[i], dz = (q[1] - p[1]) / lengths[i], x = p[0] + (q[0] - p[0]) * t - dz * side * half, z = p[1] + (q[1] - p[1]) * t + dx * side * half;
    return [x, ground(x, z) + (p[2] + (q[2] - p[2]) * t) * high, z];
  }};
}
export const layered = (rock: string, light: string) => (t: number, a: number) => mix(rock, light, .42 + .32 * Math.sin(a * 7 + t * 3) + .18 * Math.sin(t * 29)).multiplyScalar(.86 + .2 * Math.cos(a));
