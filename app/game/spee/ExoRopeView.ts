import * as T from 'three';
import type {ExoPoint} from './exoTerrain';
import type {ExoChart} from './ExoGround';
import type {Support} from './exoAnchors';
import type {ExoRitesSession} from './exoRitesSession';
import {HungRope, type P3} from './exoRope';

const {smoothstep} = T.MathUtils, THROW = .3, UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0), lift = (k: number) => smoothstep(k, THROW, 1);
type Body = {chart: ExoChart; /** Half length. */ half: number; girth: number; lies: T.Vector3; yaw: number};
type Hung = {base: ExoPoint; high: number; rope?: HungRope; from: number; rest: number; support?: Pick<Support, 'tie' | 'thick' | 'spike'>; k: number; seen: boolean; back: number; at: T.Vector3; turn: T.Quaternion};

/** Ropes thrown over real limbs, and what they carry. Positions are kept from the ground under each limb. */
export class RopeRig {
  readonly root = new T.Group();
  private readonly cord = new T.InstancedMesh(strand(), new T.MeshStandardMaterial({vertexColors: true, roughness: .95}), 420);
  private readonly spikes = new T.InstancedMesh(new T.ConeGeometry(.035, .5, 7), new T.MeshStandardMaterial({color: 0x4a4038, metalness: .75, roughness: .45}), 24);
  private readonly rings = new T.InstancedMesh(new T.TorusGeometry(.36, .022, 6, 28).rotateX(Math.PI / 2), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending}), 24);
  private readonly bodies = new Map<string, Hung>();
  private readonly o = new T.Object3D(); private readonly a = new T.Vector3(); private readonly b = new T.Vector3(); private readonly q = new T.Quaternion(); private readonly tone = new T.Color(); private readonly axis = new T.Vector3(); private readonly e = new T.Euler();
  private chart?: ExoChart; private dt = 0; private gravity = 9.8; private wind: readonly [number, number] = [0, 0]; private eye?: ExoPoint; private hand = new T.Vector3();
  constructor() { this.root.name = 'ropes'; this.cord.castShadow = true; for (const m of [this.cord, this.spikes, this.rings]) { m.count = 0; m.frustumCulled = false; this.root.add(m); } }
  begin(chart: ExoChart, dt: number, gravity: number, wind: readonly [number, number], eye: ExoPoint) {
    this.chart = chart; this.dt = dt; this.gravity = gravity; this.wind = wind; this.eye = eye; this.hand.copy(chart.position(eye)); this.cord.count = this.spikes.count = this.rings.count = 0;
    for (const h of this.bodies.values()) h.seen = false;
  }
  /** Speed of the body at the end of this rope, metres per second. */
  swing(id: string) { return this.bodies.get(id)?.rope?.speed ?? 0; }
  /** Where this body is now, as long as a rope holds it or lets it down. */
  hold(id: string, spot: ExoPoint, rites: ExoRitesSession, body: Body): {at: T.Vector3; turn: T.Quaternion} | undefined {
    const {chart} = body, row = rites.register.bodies.find(b => b.id === id), work = rites.gesture(id), hung = !!row?.high, hold = work?.hold ?? undefined;
    let h = this.bodies.get(id); const base: ExoPoint | undefined = hung ? {lat: spot.lat, lon: spot.lon} : hold ?? h?.base; if (!base) return;
    const high = hung ? row!.high : hold?.high ?? h!.high, rest = high - 2 * body.half - .42;
    if (!h) { h = {base, high, from: 0, rest, support: hold, k: 0, seen: true, back: 0, at: new T.Vector3(), turn: new T.Quaternion()}; this.bodies.set(id, h); }
    h.seen = true; h.base = base; h.high = high;
    const p = chart.position(base), floor = (x: number, z: number) => chart.surface(p.x + x, p.z + z) - p.y, top: P3 = [0, high, 0];
    h.support ??= rites.around.find(s => Math.hypot(s.top[0] - p.x, s.top[2] - p.z) < .9);
    const k = hung ? 1 : work?.k ?? 0; h.k = k;
    if (!h.rope && hung) h.rope = HungRope.still(top, 2 * body.half, body.girth, rest);
    if (!h.rope && k > THROW) {
      const c = body.lies.clone().sub(p), x = -Math.sin(body.yaw) * body.half, z = -Math.cos(body.yaw) * body.half, y = body.girth;
      h.rope = new HungRope(top, [c.x - x, c.y + y, c.z - z], [c.x + x, c.y + y, c.z + z], 2 * body.half, body.girth, rest); h.from = h.rope.long;
    }
    const {rope} = h;
    if (k <= THROW && !hung && !rope) { if (k > 0) this.thrown(p, high, k / THROW); return; }
    if (!rope) return;
    // The hand let go: the body comes down with the rope that ran free.
    if (!hung && !work) { h.back += this.dt; rope.long = Math.min(h.from, rope.long + this.dt * 9); if (h.back > 1.4) { this.bodies.delete(id); return; } }
    else { h.back = 0; rope.long = hung ? Math.max(rest, rope.long - this.dt * 1.6) : T.MathUtils.lerp(h.from, rest, lift(k)); }
    const me = this.hand, walker: P3 | undefined = me.distanceTo(p) < 6 ? [me.x - p.x, me.y - p.y, me.z - p.z] : undefined;
    rope.step(this.dt, {gravity: this.gravity, wind: this.wind, walker, floor});
    const {feet, head} = rope; this.a.set(...feet); this.b.set(...head); h.at.copy(this.a).add(this.b).multiplyScalar(.5).add(p); this.axis.copy(this.b).sub(this.a).normalize();
    // On its flank while it still lies, straight once it hangs.
    const flat = 1 - smoothstep(-this.axis.y, .25, .85);
    h.turn.setFromUnitVectors(DOWN, this.axis).multiply(this.q.setFromAxisAngle(UP, body.yaw + rope.twist)).multiply(this.q.setFromEuler(this.e.set(-Math.PI / 2, 0, 0))).multiply(this.q.setFromAxisAngle(this.axis.set(0, 0, 1), 1.42 * flat));
    this.draw(p, h, rope, floor); return h;
  }
  private seg(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r = 1) {
    const {o, a, b, cord} = this; if (cord.count >= cord.instanceMatrix.count) return; a.set(ax, ay, az); b.set(bx, by, bz); const long = a.distanceTo(b); if (long < 1e-4) return;
    o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); o.scale.set(r, long * 1.02, r); o.updateMatrix(); cord.setMatrixAt(cord.count++, o.matrix);
  }
  private spike(x: number, y: number, z: number, lean: number, yaw: number, up = false) { const {o, spikes} = this; if (spikes.count >= 24) return; o.position.set(x, y, z); o.rotation.set(up ? 0 : Math.PI + lean, yaw, 0, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); spikes.setMatrixAt(spikes.count++, o.matrix); }
  /** The free end flies from the hand, over the limb, and falls on the other side. */
  private thrown(p: T.Vector3, high: number, u: number) {
    const {hand} = this, sx = hand.x, sy = hand.y + 1.55, sz = hand.z, dx = p.x - sx, dz = p.z - sz, at = (t: number): P3 => t < .7 ? [sx + dx * t / .7, sy + (p.y + high + .25 - sy) * Math.sin(t / .7 * Math.PI / 2), sz + dz * t / .7] : [p.x + dx * .12 * (t - .7) / .3, p.y + high + .25 - (high - 1) * ((t - .7) / .3) ** 2, p.z + dz * .12 * (t - .7) / .3];
    let last = at(0); for (let i = 1; i <= 22; i++) { const t = i / 22; if (t > u) break; const n = at(t); this.seg(...last, ...n); last = n; }
    this.seg(last[0], last[1], last[2], last[0], last[1] - .09, last[2], 2.6);
  }
  private draw(p: T.Vector3, h: Hung, rope: HungRope, floor: (x: number, z: number) => number) {
    const {x, y, z} = p, {nodes} = rope, n = nodes.length - 2, thick = Math.min(.3, h.support?.thick ?? .12), tie = h.support?.tie, yaw = tie ? Math.atan2(tie[0], tie[2]) : 1.1;
    for (let i = 0; i < n; i++) this.seg(x + nodes[i][0], y + nodes[i][1], z + nodes[i][2], x + nodes[i + 1][0], y + nodes[i + 1][1], z + nodes[i + 1][2]);
    // Turns around the hind legs, and the knot above them.
    const f = nodes[n], g = nodes[n + 1], rod = Math.hypot(g[0] - f[0], g[1] - f[1], g[2] - f[2]) || 1, ux = (g[0] - f[0]) / rod, uy = (g[1] - f[1]) / rod, uz = (g[2] - f[2]) / rod;
    for (let i = 0; i < 4; i++) this.seg(x + f[0] + ux * .05 * i, y + f[1] + uy * .05 * i, z + f[2] + uz * .05 * i, x + f[0] + ux * (.05 * i + .042), y + f[1] + uy * (.05 * i + .042), z + f[2] + uz * (.05 * i + .042), 3.6);
    if (h.support?.spike) this.spike(x, y + h.high + .16, z, 0, 0);
    else { // Round the limb, across its length.
      const r = thick + .035, c = Math.cos(yaw), s = Math.sin(yaw); let last: P3 | undefined;
      for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, v: P3 = [x + c * r * Math.sin(a), y + h.high + thick - r * Math.cos(a), z - s * r * Math.sin(a)]; if (last) this.seg(...last, ...v, 1.15); last = v; }
    }
    this.seg(x, y + h.high - .06, z, x, y + h.high + .02, z, 2.4);
    // The tail, down to the trunk or to a spike in the ground. It sags a little.
    const lx = tie ? tie[0] : 1.7 * Math.sin(yaw), lz = tie ? tie[2] : 1.7 * Math.cos(yaw), ly = tie ? tie[1] : floor(lx, lz) + .16; let last: P3 = [x, y + h.high, z];
    for (let i = 1; i <= 9; i++) { const t = i / 9, v: P3 = [x + lx * t, y + h.high + (ly - h.high) * t - .28 * Math.sin(Math.PI * t), z + lz * t]; this.seg(...last, ...v); last = v; }
    if (tie) for (let i = 0; i < 3; i++) this.seg(x + lx, y + ly - .05 * i, z + lz, x + lx, y + ly - .05 * i - .04, z + lz, 3.4); else this.spike(x + lx, y + ly - .1, z + lz, -.35, yaw);
  }
  /** While a rope is wanted, what can hold it is shown where it is. */
  finish(around: readonly Support[], wanted: boolean, time: number) {
    for (const [id, h] of this.bodies) if (!h.seen) this.bodies.delete(id);
    const {rings, o} = this;
    if (wanted) for (const s of around.slice(0, 8)) {
      const near = Math.hypot(s.top[0] - this.hand.x, s.top[2] - this.hand.z), beat = .5 + .5 * Math.sin(time * 3 + s.top[0]), g = s.top[1] - s.high;
      this.tone.setRGB(1, .66, .26).multiplyScalar(near < 2.6 ? 1.2 : .4 + .35 * beat);
      for (const [y, k] of [[s.top[1] - .1, .8 + .12 * beat], [g + .07, 1.5 + .15 * beat]]) { o.position.set(s.top[0], y, s.top[2]); o.rotation.set(0, 0, 0); o.scale.setScalar(k); o.updateMatrix(); rings.setMatrixAt(rings.count, o.matrix); rings.setColorAt(rings.count++, this.tone); }
    }
    for (const m of [this.cord, this.spikes, rings]) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; } if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
  }
  dispose() { this.root.removeFromParent(); for (const m of [this.cord, this.spikes, this.rings]) { m.geometry.dispose(); (m.material as T.Material).dispose(); m.dispose(); } this.bodies.clear(); }
}
/** One metre of twisted sinew. */
function strand() {
  const g = new T.CylinderGeometry(.017, .017, 1, 7, 10), p = g.attributes.position, c = new Float32Array(p.count * 3), tone = new T.Color();
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), s = .5 + .5 * Math.sin(a * 3 + p.getY(i) * 60); tone.setHex(0x6b4c30).multiplyScalar(.45 + .75 * s).toArray(c, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}
