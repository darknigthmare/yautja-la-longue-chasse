import * as T from 'three';

/** Clay for living things and cast metal: smooth volumes that melt into each other, then one skin over all of them.
 * Every volume may belong to a bone and carry a tag that says what it is made of. Metres. */
export type XYZ = readonly [x: number, y: number, z: number];
type Common = {/** How far it melts into what is already there. */ k?: number; /** Carves instead of adding. */ cut?: boolean; bone?: number; tag?: number; /** The tag stops at the lip of the cut. */ sharp?: boolean};
export type Volume = Common & (
  | {/** Ellipsoid. */ at: XYZ; r: XYZ; turn?: XYZ}
  | {/** Tapered rod. */ from: XYZ; to: XYZ; r0: number; r1: number; /** Squashed across x or z. */ flat?: XYZ}
  | {/** Block with round edges. */ box: XYZ; half: XYZ; round: number; turn?: XYZ});
type Ready = {kind: 0 | 1 | 2; inv: Float64Array; u: number; v: number; w: number; r1: number; len: number; k: number; cut: boolean; sharp: boolean; bone: number; tag: number; reach: number; cx: number; cy: number; cz: number};

const BIG = 1e3;
/** The same volume on the other side of the body. */
export function mirrored(v: Volume): Volume {
  const x = (p: XYZ): XYZ => [-p[0], p[1], p[2]], t = (p?: XYZ): XYZ | undefined => p && [p[0], -p[1], -p[2]];
  if ('at' in v) return {...v, at: x(v.at), turn: t(v.turn)};
  if ('from' in v) return {...v, from: x(v.from), to: x(v.to)};
  return {...v, box: x(v.box), turn: t(v.turn)};
}
export const both = (list: readonly Volume[]): Volume[] => list.flatMap(v => [v, mirrored(v)]);

export class Sculpture {
  private readonly parts: Ready[] = [];
  /** The volumes that matter where the skin is being drawn. */
  private live: Ready[] = this.parts;
  /** Filled by `sample`: distance to each bone's own flesh, and the tag of what is nearest. */
  readonly near = new Float64Array(16);
  tag = 0;

  /** `frame` places the volumes of a limb in the space of the whole. */
  add(list: readonly Volume[], frame?: T.Matrix4, bone?: number) {
    for (const v of list) {
      const m = new T.Matrix4(), turn = (t?: XYZ) => new T.Quaternion().setFromEuler(new T.Euler(...(t ?? [0, 0, 0])));
      let kind: Ready['kind'], r: XYZ = [1, 1, 1], r1 = 0, len = 0, reach: number;
      if ('at' in v) { kind = 0; m.compose(new T.Vector3(...v.at), turn(v.turn), new T.Vector3(1, 1, 1)); r = v.r; reach = Math.max(...r); }
      else if ('from' in v) {
        const a = new T.Vector3(...v.from), d = new T.Vector3(...v.to).sub(a); kind = 1; len = d.length();
        m.compose(a, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(...(v.flat ?? [1, 1, 1]))); r = [v.r0, 0, 0]; r1 = v.r1; reach = len + Math.max(v.r0, v.r1);
      } else { kind = 2; m.compose(new T.Vector3(...v.box), turn(v.turn), new T.Vector3(1, 1, 1)); r = v.half; r1 = v.round; reach = Math.hypot(...r) + v.round; }
      if (frame) m.premultiply(frame);
      const c = new T.Vector3().setFromMatrixPosition(m), e = m.clone().invert().elements;
      this.parts.push({kind, inv: Float64Array.from([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]), u: r[0], v: r[1], w: r[2], r1, len, k: v.k ?? .02, cut: !!v.cut, sharp: !!v.sharp, bone: bone ?? v.bone ?? 0, tag: v.tag ?? 0, reach, cx: c.x, cy: c.y, cz: c.z});
    }
    return this;
  }
  private one(p: Ready, x: number, y: number, z: number) {
    const m = p.inv, a = m[0] * x + m[1] * y + m[2] * z + m[3], b = m[4] * x + m[5] * y + m[6] * z + m[7], c = m[8] * x + m[9] * y + m[10] * z + m[11];
    if (p.kind === 0) {
      const {u, v, w} = p, q = a / u, s = b / v, t = c / w, i = q / u, j = s / v, l = t / w, k0 = Math.sqrt(q * q + s * s + t * t), k1 = Math.sqrt(i * i + j * j + l * l);
      return k1 < 1e-9 ? -Math.min(u, v, w) : k0 * (k0 - 1) / k1;
    }
    if (p.kind === 1) { const t = Math.min(1, Math.max(0, b / p.len)), d = b - t * p.len; return Math.sqrt(a * a + d * d + c * c) - (p.u + (p.r1 - p.u) * t); }
    const u = Math.abs(a) - p.u, v = Math.abs(b) - p.v, w = Math.abs(c) - p.w, i = Math.max(u, 0), j = Math.max(v, 0), l = Math.max(w, 0), o = Math.sqrt(i * i + j * j + l * l);
    return o + Math.min(0, Math.max(u, v, w)) - p.r1;
  }
  /** Signed distance to the skin, negative inside. */
  distance(x: number, y: number, z: number) {
    let d = BIG;
    for (const p of this.live) {
      const i = x - p.cx, j = y - p.cy, l = z - p.cz, far = Math.sqrt(i * i + j * j + l * l) - p.reach;
      if (p.cut ? far > p.k - d + .02 : far > d + p.k) continue;
      const e = this.one(p, x, y, z);
      if (p.cut) { const h = Math.max(p.k - Math.abs(d + e), 0) / p.k; d = Math.max(d, -e) + h * h * p.k * .25; }
      else if (d === BIG) d = e;
      else { const h = Math.max(p.k - Math.abs(d - e), 0) / p.k; d = Math.min(d, e) - h * h * p.k * .25; }
    }
    return d;
  }
  /** What is nearest here: fills `near` and `tag`. */
  sample(x: number, y: number, z: number) {
    this.near.fill(BIG); let best = BIG; this.tag = 0;
    for (const p of this.parts) {
      const e = this.one(p, x, y, z);
      if (p.cut) { if (Math.abs(e) < .004 && (!p.sharp || e < .0012) && p.tag) { this.tag = p.tag; best = -BIG; } continue; }
      if (e < this.near[p.bone]) this.near[p.bone] = e;
      if (e < best) { best = e; this.tag = p.tag; }
    }
  }
  /** From inside, along a direction: where the skin is. */
  cast(from: T.Vector3, dir: T.Vector3, limit = .5) {
    // Comes back from outside, so that a fold in the middle never stops it.
    let t = limit;
    for (let i = 0; i < 48; i++) { const d = this.distance(from.x + dir.x * t, from.y + dir.y * t, from.z + dir.z * t); if (d < .0008) break; t -= d * .9; if (t <= 0) return 0; }
    return t;
  }
  normal(x: number, y: number, z: number, out = new T.Vector3()) {
    const e = .003; return out.set(this.distance(x + e, y, z) - this.distance(x - e, y, z), this.distance(x, y + e, z) - this.distance(x, y - e, z), this.distance(x, y, z + e) - this.distance(x, y, z - e)).normalize();
  }

  /** How much of the sky each vertex sees, 255 in the open: the folds of a body hold their own shade. */
  hollows(g: T.BufferGeometry, reach = .11) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), out = new Uint8Array(p.count), {live} = this; let cx = NaN, cy = NaN, cz = NaN;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i); let shut = 0, share = .5;
      // Neighbours in the list are neighbours on the skin: the volumes around are sought once for all of them.
      if (!((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < .0036)) { cx = x; cy = y; cz = z; this.live = this.parts.filter(q => Math.hypot(x - q.cx, y - q.cy, z - q.cz) - q.reach < reach * 2 + .07 + q.k); }
      for (let t = reach / 9; t <= reach; t *= 2.1, share *= .72) shut += share * Math.max(0, t - this.distance(x + a * t, y + b * t, z + c * t)) / t;
      out[i] = 255 * Math.max(.12, 1 - shut * .82);
    }
    this.live = live; return out;
  }

  /** The skin itself, by surface nets: only the cells the skin crosses are ever visited. */
  skin(cell: number, box: T.Box3, relief?: (x: number, y: number, z: number) => number) {
    const f = relief ? (x: number, y: number, z: number) => { const d = this.distance(x, y, z); return Math.abs(d) < .04 ? d + relief(x, y, z) : d; } : (x: number, y: number, z: number) => this.distance(x, y, z);
    const B = 4, step = cell * B, n = [0, 1, 2].map(i => Math.ceil((box.max.getComponent(i) - box.min.getComponent(i)) / step) + 1), o = box.min;
    const W = n[0] * B + 2, H = n[1] * B + 2, size = W * H * (n[2] * B + 2), values = new Float64Array(size).fill(NaN), key = (i: number, j: number, k: number) => (k * H + j) * W + i;
    const value = (i: number, j: number, k: number) => { const q = key(i, j, k), v = values[q]; return v === v ? v : values[q] = f(o.x + i * cell, o.y + j * cell, o.z + k * cell); };
    const at: number[] = [], index: number[] = [], made = new Int32Array(size).fill(-1), cells: [number, number, number][] = [], half = step * .5, far = step * .9 + .012, v = new Float64Array(8);
    // Only the volumes close to a block can shape the skin inside it.
    const blocks: [from: number, live: Ready[]][] = [], around = step * 1.8 + .1;
    for (let c = 0; c < n[2]; c++) for (let b = 0; b < n[1]; b++) for (let a = 0; a < n[0]; a++) {
      const cx = o.x + a * step + half, cy = o.y + b * step + half, cz = o.z + c * step + half;
      this.live = this.parts; if (Math.abs(this.distance(cx, cy, cz)) > far) continue;
      this.live = this.parts.filter(p => Math.hypot(cx - p.cx, cy - p.cy, cz - p.cz) - p.reach < around + p.k); blocks.push([at.length, this.live]);
      for (let k = c * B; k < c * B + B; k++) for (let j = b * B; j < b * B + B; j++) for (let i = a * B; i < a * B + B; i++) {
        let inside = 0, count = 0, x = 0, y = 0, z = 0;
        for (let q = 0; q < 8; q++) { v[q] = value(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)); if (v[q] < 0) inside++; }
        if (!inside || inside === 8) continue;
        for (let q = 0; q < 8; q++) for (let bit = 1; bit < 8; bit *= 2) { if (q & bit) continue; const r = q | bit; if (v[q] < 0 === v[r] < 0) continue; const t = v[q] / (v[q] - v[r]); x += (q & 1) + (bit === 1 ? t : 0); y += (q >> 1 & 1) + (bit === 2 ? t : 0); z += (q >> 2) + (bit === 4 ? t : 0); count++; }
        made[key(i, j, k)] = at.length / 3; cells.push([i, j, k]);
        at.push(o.x + (i + x / count) * cell, o.y + (j + y / count) * cell, o.z + (k + z / count) * cell);
      }
    }
    this.live = this.parts;
    for (const [i, j, k] of cells) {
      const v = value(i, j, k) < 0;
      for (const [di, dj, dk, ai, aj, ak, bi, bj, bk] of [[1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0, 0, 1, 0]]) {
        if (value(i + di, j + dj, k + dk) < 0 === v) continue;
        const p = made[key(i, j, k)], q = made[key(i - ai, j - aj, k - ak)], r = made[key(i - ai - bi, j - aj - bj, k - ak - bk)], s = made[key(i - bi, j - bj, k - bk)];
        if (!(p >= 0 && q >= 0 && r >= 0 && s >= 0)) continue;
        if (v) index.push(p, q, r, p, r, s); else index.push(p, r, q, p, s, r);
      }
    }
    const g = new T.BufferGeometry(), nor = new Float32Array(at.length), e = cell * .55;
    for (let i = 0, b = 0; i < at.length; i += 3) {
      while (b < blocks.length && blocks[b][0] <= i) this.live = blocks[b++][1];
      const x = at[i], y = at[i + 1], z = at[i + 2], a = f(x + e, y, z) - f(x - e, y, z), q = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, q, c) || 1;
      nor[i] = a / l; nor[i + 1] = q / l; nor[i + 2] = c / l;
    }
    this.live = this.parts;
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(index);
    return g;
  }
}

const plain = new WeakMap<T.BufferGeometry, Map<number, T.BufferGeometry>>();
const immutable=new WeakSet<T.BufferGeometry>();
function levels(g:T.BufferGeometry){
  let known=plain.get(g);
  if(!known){
    const all=new Map<number,T.BufferGeometry>();
    plain.set(g,all);
    const release=()=>{
      all.forEach(c=>c.dispose());
      if(immutable.has(g))return;
      plain.delete(g);g.removeEventListener('dispose',release);
    };
    g.addEventListener('dispose',release);
    known=all;
  }
  return known;
}
/** Only the indices differ. Reuse the received fine attributes on
 * every level, including the weights of each animated joint. */
export function installIndices(g:T.BufferGeometry,cell:number,index:T.BufferAttribute){
  immutable.add(g);
  const alt=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(g.attributes))alt.setAttribute(name,attr);
  alt.setIndex(index);alt.boundingSphere=g.boundingSphere;alt.boundingBox=g.boundingBox;
  levels(g).set(cell,alt);
}
export const indicesOf=(g:T.BufferGeometry)=>plain.get(g);
/** The same shape with fewer triangles: vertices that share a cell of `cell` metres, face the same way and are made of the same thing are drawn as one.
 * Only the list of triangles is new; positions, colours and joints stay those of the fine shape. */
export function coarser(g: T.BufferGeometry, cell: number) {
  const known=levels(g);
  const before = known.get(cell); if (before) return before;
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),joint=g.getAttribute('skinIndex'),coat=g.getAttribute('coat');
  // Quantise once. A numeric key is exact through 2^53. Unusual third-party
  // models may go outside these ranges, so give them a disjoint string key.
  const cells=new Map<string|number,number>(),one=new Uint32Array(p.count);
  const sum=new Float64Array(4*p.count),best=new Uint32Array(p.count),distance=new Float64Array(p.count);
  for(let i=0;i<p.count;i++){
    const x=n.getX(i),y=n.getY(i),z=n.getZ(i),ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z);
    const side=ax>ay&&ax>az?x>0?0:1:ay>az?y>0?2:3:z>0?4:5;
    const px=p.getX(i),py=p.getY(i),pz=p.getZ(i);
    const a=1024+Math.floor(px/cell),b=1024+Math.floor(py/cell),c=1024+Math.floor(pz/cell);
    const j=joint?joint.getX(i):0,u=coat?Math.round(coat.getY(i)*5):0;
    const key=a>=0&&a<2048&&b>=0&&b<2048&&c>=0&&c<2048&&j>=0&&j<512&&Number.isInteger(j)&&u>=0&&u<64?
      ((((a*2048+b)*2048+c)*6+side)*512+j)*64+u:[a,b,c,side,j,u].join(',');
    let at=cells.get(key);
    if(at===undefined){
      at=cells.size;cells.set(key,at);distance[at]=Infinity;
    }
    one[i]=at;
    const s=at*4;sum[s]+=px;sum[s+1]+=py;sum[s+2]+=pz;sum[s+3]++;
  }
  // The vertex closest to the mean represents the cell. Keeping the first
  // equal distance preserves the indices of the original artist's mesh.
  for(let i=0;i<p.count;i++){
    const at=one[i],s=at*4,k=sum[s+3];
    if(k===1){best[at]=i;continue;}
    const d=(p.getX(i)-sum[s]/k)**2+(p.getY(i)-sum[s+1]/k)**2+(p.getZ(i)-sum[s+2]/k)**2;
    if(d<distance[at]){distance[at]=d;best[at]=i;}
  }
  for(let i=0;i<p.count;i++)one[i]=best[one[i]];
  const index=g.index,count=index?.count??p.count,list:number[]=[];
  for(let i=0;i<count;i+=3){
    const a=one[index?index.getX(i):i],b=one[index?index.getX(i+1):i+1],c=one[index?index.getX(i+2):i+2];
    if(a!==b&&b!==c&&a!==c)list.push(a,b,c);
  }
  const out = new T.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a);
  out.setIndex(list); out.boundingSphere = g.boundingSphere; out.boundingBox = g.boundingBox; known.set(cell, out); return out;
}
