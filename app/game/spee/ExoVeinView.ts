import * as T from 'three';
import data from './data/exoGear.json';
import type {ExoChart} from './ExoGround';
import type {Vein} from './exoGear';
import type {ExoVision} from './exoVision';

const LIMIT = 160, SHARDS = 5;

/** Leaning prism with a cut top: grown from the rock, never a floating gem. */
function shard() {
  const g = new T.CylinderGeometry(.62, 1, 1, 6, 1), p = g.attributes.position;
  g.translate(0, .5, 0);
  for (let i = 0; i < p.count; i++) if (p.getY(i) > .5) p.setY(i, 1 + .34 * p.getX(i));
  const flat = g.toNonIndexed();
  flat.computeVertexNormals(); g.dispose();
  return flat;
}

/** Outcrops of the harvest: three draw calls whatever their number. */
export class ExoVeinView {
  readonly root = new T.Group();
  private readonly rock = this.pool(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial(), LIMIT);
  private readonly shards = this.pool(shard(), new T.MeshLambertMaterial(), LIMIT * SHARDS);
  /** The seam between the shards, bright enough to be found at dusk. */
  private readonly seam = this.pool(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial(), LIMIT);
  private readonly object = new T.Object3D();
  private readonly tint = new T.Color();
  private list?: Vein[];
  private chart?: ExoChart;
  private vision?: ExoVision;

  private pool(geometry: T.BufferGeometry, material: T.Material, size: number) {
    const mesh = new T.InstancedMesh(geometry, material, size);
    mesh.count = 0; mesh.frustumCulled = false;
    this.root.add(mesh);
    return mesh;
  }
  private put(mesh: T.InstancedMesh, color: string | number, k: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, tilt = 0) {
    const o = this.object;
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(tilt, yaw, 0, 'YXZ'); o.updateMatrix();
    mesh.setMatrixAt(mesh.count, o.matrix);
    mesh.setColorAt(mesh.count++, this.tint.set(color).multiplyScalar(k));
  }

  /** Rebuilt only when the list, the chart or the lens changes. */
  update(list: Vein[], chart: ExoChart, vision: ExoVision) {
    if (list === this.list && chart === this.chart && vision === this.vision) return;
    this.list = list; this.chart = chart; this.vision = vision;
    const {rock, shards, seam} = this;
    rock.count = shards.count = seam.count = 0;
    const bright = vision === 'relief' ? 2.6 : vision === 'current' ? 1.7 : vision === 'bare' ? .38 : .12;
    for (const v of list.slice(0, LIMIT)) {
      const {x, y, z} = chart.position(v), m = data.materials[v.material], size = .55 + .2 * v.amount, turn = v.seed * 40;
      this.put(rock, 0x4b4a50, 1, x, y + .02, z, .95 * size, .36 * size, .8 * size, turn);
      this.put(seam, m.glow, bright, x, y + .3 * size, z, .34 * size, .17 * size, .34 * size, turn);
      for (let i = 0; i < SHARDS; i++) {
        const a = turn + i * 2.4, r = i ? .42 * size : 0, high = (i ? .62 + .35 * ((v.seed * 97 + i * .37) % 1) : 1.25) * size;
        this.put(shards, m.color, .8 + .3 * ((v.seed * 31 + i * .29) % 1), x + Math.sin(a) * r, y + .08, z + Math.cos(a) * r, .15 * size, high, .15 * size, a, i ? .42 : .08);
      }
    }
    for (const mesh of [rock, shards, seam]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    for (const mesh of [this.rock, this.shards, this.seam]) { mesh.geometry.dispose(); (mesh.material as T.Material).dispose(); mesh.dispose(); }
  }
}
