import * as T from 'three';
import type {Canopy, Limb} from './exoCanopy';
import {canopyTuning} from './exoCanopy';
import type {ExoChart} from './ExoGround';
import type {ExoTerrain} from './exoTerrain';

const DASHES = 150, STEP = .42;
type Shown = {kind: Canopy['kind']; k: number; limb: Limb; road: readonly Limb[]};
type Frame = {chart: ExoChart; terrain: ExoTerrain; time: number; from: T.Vector3; tree?: Limb; still: boolean};
/** The road through the crowns, lit red by the mask: up the trunk, then from limb to limb. */
export class CanopyTrail {
  readonly mesh = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshBasicMaterial({color: 0xff1a08, transparent: true, opacity: .92, depthWrite: false, toneMapped: false, fog: false}), DASHES);
  private readonly o = new T.Object3D(); private readonly a = new T.Vector3(); private readonly b = new T.Vector3(); private readonly tint = new T.Color();
  constructor() { this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); }
  update(c: Shown | undefined, v: Frame | undefined) {
    this.trace(c, v); this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  private trace(c: Shown | undefined, v: Frame | undefined) {
    const {mesh} = this; mesh.count = 0; mesh.visible = !!v && !!(c || v.tree); if (!v || !mesh.visible) return;
    const spot = (l: Limb) => { const p = v.chart.position(l); return p.setY(p.y + l.y - v.terrain.sample(l) + .12); };
    const line = (from: T.Vector3, to: T.Vector3, bend: number, power: number) => {
      const far = from.distanceTo(to), n = Math.floor(far / STEP), run = v.still ? 0 : v.time * 2.2 % 1;
      for (let i = 0; i < n && mesh.count < DASHES; i++) {
        const at = (k: number, out: T.Vector3) => { out.lerpVectors(from, to, k); out.y += 4 * k * (1 - k) * bend; return out; };
        const k = (i + run) / n, k2 = Math.min(1, k + .02), p = at(k, this.a), q = at(k2, this.b);
        this.o.position.copy(p); if (q.distanceToSquared(p) > 1e-6) this.o.lookAt(q); this.o.scale.set(.042, .042, .17); this.o.updateMatrix();
        mesh.setMatrixAt(mesh.count, this.o.matrix); mesh.setColorAt(mesh.count++, this.tint.setScalar(power));
      }
    };
    const ring = (p: T.Vector3, power: number) => {
      for (let i = 0; i < 10 && mesh.count < DASHES; i++) {
        const w = i * Math.PI / 5; this.o.position.set(p.x + .34 * Math.sin(w), p.y, p.z + .34 * Math.cos(w)); this.o.rotation.set(0, w + Math.PI / 2, 0); this.o.scale.set(.034, .034, .11); this.o.updateMatrix();
        mesh.setMatrixAt(mesh.count, this.o.matrix); mesh.setColorAt(mesh.count++, this.tint.setScalar(power));
      }
    };
    if (!c) {
      // The way up, on the bark that faces the hunter.
      const top = spot(v.tree!); if (v.tree!.rim) { line(v.from.clone().setY(v.from.y + .3), top, 1.6, 1); ring(top, 1); return; }
      const root = v.chart.position(v.tree!.root), knee = root.clone(); knee.y += .7; const bark = root.clone(); bark.y = Math.max(knee.y, top.y - .9);
      line(knee, bark, 0, .9); line(bark, top, 0, .9); ring(top, 1); return;
    }
    let from = spot(c.limb), power = 1;
    if (c.kind === 'hop' || c.kind === 'climb') { line(v.from.clone(), from, .1, .5); ring(from, 1); }
    for (const l of c.road) { const to = spot(l), far = from.distanceTo(to); line(from, to, .35 + canopyTuning.arc * far, power); ring(to, power); from = to; power *= .62; }
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
