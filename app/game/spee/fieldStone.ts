import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const {sin, cos, abs, PI} = Math, smooth = T.MathUtils.smoothstep;
/** Slow waves in three directions: enough for a stone, and the same at every visit. */
const swell = (p: T.Vector3, k: number, s: number) => (sin(p.x * k + s) * cos(p.y * k * 1.13 - s * 2.1) + sin(p.z * k * .91 + s * 1.7) * cos(p.x * k * .77 + s)) / 2;

/** A rounded solid moved in or out along its radius; `shade` gives the tint that multiplies the colour of the instance. */
function lump(detail: number, relief: (p: T.Vector3) => number, shade: (p: T.Vector3, out: number) => number): T.BufferGeometry {
  const raw = new T.IcosahedronGeometry(1, detail); raw.deleteAttribute('uv'); raw.deleteAttribute('normal');
  const geo = mergeVertices(raw), at = geo.attributes.position, p = new T.Vector3(), colors: number[] = [];
  raw.dispose();
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i).normalize();
    const out = relief(p), k = shade(p, out);
    at.setXYZ(i, p.x * out, p.y * out, p.z * out); colors.push(k, k, k);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
  return geo;
}

/** Water-worn stone, with two broken faces. Radius near one. */
export const pebble = (detail = 2) => {
  const cuts = [[.62, .55, .56, .74], [-.71, .2, .67, .8], [.1, .93, -.35, .82]];
  return lump(detail, p => {
    let r = 1 + .13 * swell(p, 2.1, 1.3) + .035 * swell(p, 6.5, 4);
    for (const [x, y, z, d] of cuts) { const along = p.x * x + p.y * y + p.z * z; if (along * r > d) r = T.MathUtils.lerp(r, d / along, .8); }
    return r;
  }, p => .9 + .14 * swell(p, 5, 2));
};
/** Bedrock that carries the ore: ledges and cracks. */
export const bedrock = () => lump(4, p => {
  const ledge = p.y * 4.2 + .5 * swell(p, 2.6, .4), step = ledge - Math.floor(ledge);
  return 1 + .16 * swell(p, 2.4, 2.2) + .05 * smooth(step, .1, .9) - .11 * (1 - smooth(abs(swell(p, 3.3, 5.1)), 0, .07)) + .025 * swell(p, 11, 1);
}, (p, out) => .62 + .5 * smooth(out, .82, 1.14) + .1 * swell(p, 13, 3));

/** Kidney ore: round nodules pressed together, dark in the joints. */
function iron() {
  const seeds = Array.from({length: 26}, (_, i) => { const y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new T.Vector3(r * cos(a), y, r * sin(a)); });
  const dome = (p: T.Vector3) => { let near = 9; for (const s of seeds) near = Math.min(near, p.distanceTo(s)); return Math.sqrt(Math.max(0, 1 - (near / .47) ** 2)); };
  return lump(5, p => .74 + .27 * dome(p) + .05 * swell(p, 2, 3), p => .34 + .78 * dome(p) + .1 * swell(p, 9, 1));
}
/** Hexagonal prisms with a six-sided point, milky at the foot and clear at the tip. */
function quartz() {
  const parts: T.BufferGeometry[] = [];
  for (const [x, z, high, wide, pitch, roll] of [[0, 0, 1, .52, 0, 0], [.46, .16, .62, .34, .1, -.34], [-.4, .3, .7, .36, .26, .3], [-.1, -.48, .5, .3, -.4, .08], [.3, -.36, .34, .22, -.3, -.4]]) {
    const ring = (y: number, r: number) => Array.from({length: 6}, (_, i) => { const a = i * PI / 3, uneven = i % 2 ? .86 : 1; return [r * cos(a) * uneven, y, r * sin(a)]; });
    const low = ring(-.9 * high, wide * .96), top = ring(high * .42, wide), tip = [wide * .1, high, -wide * .06], pos: number[] = [], colors: number[] = [];
    const face = (...corners: number[][]) => { for (const c of corners) { pos.push(...c); const k = .7 + .42 * smooth(c[1], -.2 * high, high); colors.push(k, k, k * 1.02); } };
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      face(low[i], top[i], low[j]); face(low[j], top[i], top[j]); face(top[i], tip, top[j]);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    parts.push(geo.rotateX(pitch).rotateZ(roll).translate(x, 0, z));
  }
  const all = mergeGeometries(parts); for (const part of parts) part.dispose();
  all.computeVertexNormals();
  return all;
}
/** Coal breaks in slabs with sharp edges and mirror-like faces. */
function coal() {
  const parts: T.BufferGeometry[] = [];
  for (const [i, [x, y, z, sx, sy, sz, turn]] of [[0, -.42, 0, 1.5, .5, 1.3, .2], [-.16, .05, .1, 1.15, .42, 1, .9], [.24, .42, -.12, .84, .36, .74, 1.7], [.7, -.3, .42, .5, .44, .56, .5], [-.68, -.26, -.4, .56, .4, .48, 2.3], [-.05, .74, .06, .46, .3, .4, .4]].entries()) {
    const raw = new T.BoxGeometry(1, 1, 1, 2, 1, 2).toNonIndexed(), at = raw.attributes.position, p = new T.Vector3(), colors: number[] = [];
    raw.deleteAttribute('uv'); raw.deleteAttribute('normal');
    for (let n = 0; n < at.count; n++) {
      p.fromBufferAttribute(at, n);
      const w = swell(p, 5.3, i * 2.7 + 1), u = swell(p, 4.1, i + 6);
      at.setXYZ(n, p.x * (1 + .3 * w), p.y * (1 + .34 * u), p.z * (1 - .3 * w)); const k = .8 + .5 * ((n / 3 | 0) * .37 % 1); colors.push(k, k, k * 1.06);
    }
    raw.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); parts.push(raw.scale(sx, sy, sz).rotateY(turn).rotateZ(.1 * sin(i * 3)).translate(x, y, z));
  }
  const all = mergeGeometries(parts); for (const part of parts) part.dispose();
  all.computeVertexNormals();
  return all;
}
/** The three ores of a deposit: haematite, quartz, coal. Unit size, foot below the origin. */
export const ores = {iron, quartz, carbon: coal};
