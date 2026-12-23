import * as T from 'three';
import {HoundModel} from './ExoHoundModel';
import type {ExoChart} from './ExoGround';
import type {HoundScene} from './exoHoundSession';

type Place = {chart: ExoChart; surface: (x: number, z: number) => number; time: number; dt: number; thermal: boolean};
type Seen = {model: HoundModel; stride: number; heading: number; slope: number; alive: boolean; shaft?: T.Group};
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** The spear of the hunter, held across the jaws. */
function shaft() {
  const g = new T.Group(), steel = new T.MeshStandardMaterial({color: 0x9aa0a2, roughness: .32, metalness: .85}), grip = new T.MeshStandardMaterial({color: 0x2b2622, roughness: .8});
  const rod = new T.Mesh(new T.CylinderGeometry(.014, .014, 1.7, 10), steel), wrap = new T.Mesh(new T.CylinderGeometry(.019, .019, .34, 10), grip); g.add(rod, wrap);
  for (const s of [-1, 1]) { const tip = new T.Mesh(new T.ConeGeometry(.034, .34, 4), steel); tip.position.y = s * 1.0; tip.scale.z = .3; if (s < 0) tip.rotation.x = Math.PI; g.add(tip); }
  g.rotation.z = Math.PI / 2; g.position.set(0, -.085, -.22);
  return g;
}

/** The hounds near the hunter. One leaves the ship at a time: every one is a full articulated body. */
export class HoundView {
  readonly root = new T.Group();
  private readonly seen = new Map<string, Seen>();
  update(scene: HoundScene | undefined, p: Place) {
    for (const s of this.seen.values()) s.alive = false;
    for (const h of scene?.hounds ?? []) {
      const at = p.chart.position(h.at), yaw = p.chart.yaw(h.at, h.heading), {x, z} = at; at.y = p.surface(x, z);
      const rise = (p.surface(x + Math.sin(yaw) * .42, z - Math.cos(yaw) * .42) - p.surface(x - Math.sin(yaw) * .42, z + Math.cos(yaw) * .42)) / .84;
      let s = this.seen.get(h.id);
      if (!s) { s = {model: new HoundModel(h.breed, h.seed), stride: h.stride, heading: h.heading, slope: rise, alive: true}; s.model.root.traverse(o => { o.castShadow = o.receiveShadow = true; }); this.seen.set(h.id, s); this.root.add(s.model.root); }
      s.slope += (T.MathUtils.clamp(rise, -1.1, 1.1) - s.slope) * (1 - Math.exp(-p.dt * 9));
      s.model.root.position.copy(at); s.model.root.rotation.set(0, -yaw, 0);
      s.model.pose({metres: Math.min(2, Math.max(0, (h.stride - s.stride) / 1.55)), pace: h.pace, mood: h.mood, snap: h.snap, time: p.time, dt: p.dt, seed: h.seed, look: h.look, turn: p.dt ? turned(h.heading - s.heading) / p.dt : 0, slope: s.slope, nose: h.nose, health: h.health});
      s.model.dress(p.thermal);
      if (h.carries && !s.shaft) { s.shaft = shaft(); s.model.jaws.add(s.shaft); }
      if (s.shaft) s.shaft.visible = h.carries;
      s.stride = h.stride; s.heading = h.heading; s.alive = true;
    }
    for (const [id, s] of this.seen) if (!s.alive) { this.drop(s); this.seen.delete(id); }
  }
  private drop(s: Seen) { s.shaft?.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); s.model.dispose(); }
  dispose() { for (const s of this.seen.values()) this.drop(s); this.seen.clear(); this.root.clear(); }
}
