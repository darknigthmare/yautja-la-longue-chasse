import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hangHeight, type Part, type Piece} from './exoRites';
import {BODY_TICKS} from './exoRitesSession';
import {beastBuild} from './exoBeasts';
import {exoHuntBody, sameExoWorld} from './exoBestiary';
import type {ExoHuntSession} from './exoHuntSession';
import {ecologyOf} from './exoLineages';
import type {ExoChart} from './ExoGround';
import {spatialHash} from './exoTerrain';
import {seedOf} from './starCatalog';

type XYZ = [number, number, number];
const ivory = 0xe6d6b2, bone = 0xcdb88e, root = 0x6b5334, horn = 0x4a3a2b, dark = 0x1f1813, cord = 0x3a2618, skin = 0x7a5a3c, raw = 0x8e3a2a, bronze = 0x7d5a30;
/** Painted along its length, from one tone to another. */
function paint(g: T.BufferGeometry, from: number, to = from, along: 'x' | 'y' | 'z' = 'y') {
  const p = g.attributes.position, a = new T.Color(from), b = new T.Color(to), c = new T.Color(), out = new Float32Array(p.count * 3);
  g.computeBoundingBox(); const {min, max} = g.boundingBox!, low = min[along], size = Math.max(1e-6, max[along] - low), get = along === 'x' ? (i: number) => p.getX(i) : along === 'y' ? (i: number) => p.getY(i) : (i: number) => p.getZ(i);
  for (let i = 0; i < p.count; i++) { const n = spatialHash(Math.round(p.getX(i) * 400), Math.round(p.getY(i) * 400), Math.round(p.getZ(i) * 400), 7); c.copy(a).lerp(b, (get(i) - low) / size).multiplyScalar(.84 + .3 * n); c.toArray(out, i * 3); }
  g.setAttribute('color', new T.BufferAttribute(out, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;
}
/** A curved cone through these points, thick at the first. */
function fang(points: XYZ[], r: number, from: number, to: number, sides = 9) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), steps = 14, g = new T.TubeGeometry(path, steps, 1, sides), p = g.attributes.position, at = new T.Vector3(), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / (sides + 1)) / steps; path.getPointAt(t, at); v.fromBufferAttribute(p, i).sub(at).multiplyScalar(r * (1 - t) ** .72 * (1 + .1 * Math.sin(t * 40) * (1 - t))).add(at); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return paint(g, from, to);
}
const ball = (at: XYZ, size: XYZ, color: number) => paint(new T.SphereGeometry(1, 10, 7).scale(...size).translate(...at), color);
/** One piece, about 30 cm tall, hanging point at the origin, tip down. Metres. */
function shape(part: Part): T.BufferGeometry {
  const tie = paint(new T.TorusGeometry(.016, .006, 5, 12).rotateX(Math.PI / 2).translate(0, -.012, 0), cord), all: T.BufferGeometry[] = [];
  switch (part) {
    case 'tooth': all.push(fang([[0, 0, 0], [0, -.05, .012], [0, -.105, .006], [0, -.15, -.022]], .021, ivory, root), tie); break;
    case 'claw': all.push(fang([[0, 0, 0], [0, -.045, .03], [0, -.1, .028], [0, -.145, -.018]], .025, dark, horn), ball([0, .004, 0], [.026, .018, .03], bone), tie); break;
    case 'horn': all.push(fang([[0, .02, 0], [.02, -.08, .05], [.05, -.19, .05], [.12, -.28, .0], [.2, -.31, -.06]], .042, dark, horn, 11), paint(new T.TorusGeometry(.038, .009, 6, 14).rotateX(Math.PI / 2), bronze)); break;
    case 'bone':
      all.push(paint(new T.LatheGeometry([[.001, .12], [.026, .112], [.03, .09], [.016, .06], [.0125, 0], [.015, -.07], [.028, -.1], [.026, -.125], [.001, -.13]].map(([r, y]) => new T.Vector2(r, y)), 11).translate(0, -.13, 0), bone, ivory));
      for (const s of [-1, 1]) all.push(ball([s * .016, -.018, 0], [.02, .018, .021], ivory), ball([s * .015, -.252, .004], [.019, .017, .02], ivory));
      // Three rings cut by the hunter's own blade.
      for (let i = 0; i < 3; i++) all.push(paint(new T.TorusGeometry(.0138, .0026, 4, 12).rotateX(Math.PI / 2).translate(0, -.11 - i * .018, 0), dark)); break;
    case 'spine':
      for (let i = 0; i < 13; i++) {
        const t = i / 12, k = 1 - .5 * t, y = -.02 - .34 * t, z = .035 * Math.sin(t * 3.4);
        all.push(ball([0, y, z], [.021 * k, .013, .02 * k], i % 2 ? bone : ivory), fang([[0, y, z + .012], [0, y - .012, z + .045 * k]], .008 * k, ivory, root, 5));
        for (const s of [-1, 1]) all.push(fang([[s * .014 * k, y, z], [s * .05 * k, y + .006, z + .012]], .0075 * k, bone, root, 5));
      } break;
    case 'hide': {
      const g = new T.PlaneGeometry(.42, .5, 18, 20), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .21, y = p.getY(i) / .25, ragged = 1 + .12 * Math.sin(y * 9 + 1) * Math.abs(x) + .1 * Math.sin(x * 11) * Math.max(0, -y), neck = 1 - .5 * T.MathUtils.smoothstep(y, .55, 1), legs = 1 + .22 * Math.exp(-((Math.abs(y) - .62) ** 2) * 22);
        p.setXYZ(i, x * .21 * neck * legs * ragged, y * .25 * ragged - .25, .014 * Math.sin(x * 7 + y * 3) + .01 * Math.sin(y * 12)); }
      g.computeVertexNormals(); const back = g.clone(); back.translate(0, 0, -.004); all.push(paint(g, skin, 0x4c3825, 'x'), paint(back, raw, 0x6e3324)); for (const s of [-1, 1]) all.push(paint(new T.CylinderGeometry(.006, .006, .5, 6).rotateZ(Math.PI / 2).translate(0, s > 0 ? 0 : -.5, .004), root)); break;
    }
  }
  const g = mergeGeometries(all)!; g.computeBoundingSphere(); return g;
}
const shapes = new Map<Part, T.BufferGeometry>(), shapeOf = (p: Part) => shapes.get(p) ?? shapes.set(p, shape(p)).get(p)!;
let ivoryMatter: T.MeshStandardMaterial | undefined;
const matter = () => ivoryMatter ??= new T.MeshStandardMaterial({vertexColors: true, roughness: .5, metalness: .02, side: T.DoubleSide});

/** Where they hang: hip, chest, other hip. The hips read from behind, the chest from the front. */
const hooks: readonly {at: XYZ; turn: number}[] = [{at: [-.225, .07, .075], turn: 1.9}, {at: [.0, .325, -.262], turn: 0}, {at: [.225, .07, .075], turn: -1.9}];
/** Up to three pieces, on a cord across the body, on whatever hunter wears it. */
export function wearTrophies(hunter: T.Group, pieces: readonly Piece[]) {
  const key = pieces.map(p => p.id).join('|'), trunk = hunter.children[0]; if (!trunk || (hunter.userData.worn ?? '') === key) return;
  hunter.userData.worn = key; trunk.getObjectByName('worn-trophies')?.removeFromParent(); if (!pieces.length) return;
  const g = new T.Group(); g.name = 'worn-trophies';
  // Over the left shoulder, down to the right hip, and back up behind.
  const curve = new T.CatmullRomCurve3(([[-.19, .7, -.1], [-.12, .52, -.24], [.02, .33, -.25], [.17, .12, -.18], [.23, .06, -.02], [.17, .12, .15], [0, .36, .22], [-.14, .6, .17], [-.2, .71, .04]] as XYZ[]).map(p => new T.Vector3(...p)), true);
  const strap = new T.Mesh(paint(new T.TubeGeometry(curve, 44, .009, 6, true), cord), matter()); strap.castShadow = true; g.add(strap);
  pieces.slice(0, 3).forEach((p, i) => {
    const m = new T.Mesh(shapeOf(p.part), matter()), h = hooks[i]; m.position.set(...h.at); m.rotation.set(.08, h.turn, 0, 'YXZ');
    m.scale.setScalar(p.part === 'spine' ? .8 : p.part === 'horn' ? .7 : p.part === 'bone' ? .8 : 1.15); m.castShadow = true; m.name = 'trophee-' + p.part; g.add(m);
  });
  trunk.add(g);
}

/** The finished pieces, on the ledges under the skulls. */
export class PieceShelf {
  readonly root = new T.Group();
  private readonly kinds = new Map<Part, T.InstancedMesh>();
  private source?: readonly Piece[];
  constructor(parent: T.Object3D, private readonly bays: readonly number[]) { this.root.name = 'piece-shelf'; parent.add(this.root); }
  update(pieces: readonly Piece[]) {
    if (pieces === this.source) return; this.source = pieces;
    for (const m of this.kinds.values()) m.count = 0;
    const shown = pieces.filter(p => p.state !== 'raw' && !p.worn), d = new T.Object3D(), tint = new T.Color(), each = 10;
    shown.slice(0, this.bays.length * each).forEach((p, i) => {
      let m = this.kinds.get(p.part); if (!m) { m = new T.InstancedMesh(shapeOf(p.part), matter(), this.bays.length * each); m.frustumCulled = false; m.name = 'pieces-' + p.part; m.count = 0; this.kinds.set(p.part, m); this.root.add(m); }
      // Upright on its base: what hangs from a cord stands on a shelf.
      const roll = spatialHash(seedOf(p.id), 1, 2, 5), size = p.part === 'tooth' || p.part === 'claw' ? 1.5 : 1;
      d.position.set(this.bays[Math.floor(i / each)] - 1.17 + .26 * (i % each), .56, 20.3); d.rotation.set(Math.PI - .12, .5 * (roll - .5), 0); d.scale.setScalar(size); d.updateMatrix();
      m.setMatrixAt(m.count, d.matrix); m.setColorAt(m.count++, tint.setScalar(p.state === 'ready' ? 1 : .62));
    });
    for (const m of this.kinds.values()) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0; }
  }
  dispose() { this.root.removeFromParent(); for (const m of this.kinds.values()) m.dispose(); this.kinds.clear(); }
}

/** What stands over a staged body: the mast it hangs from, and the sign drawn beside it. */
export function mastShape() {
  const wood = (points: XYZ[], r: number) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 12, r, 7); return paint(g, 0x2b2119, 0x57432f); }, all = [
    wood([[-1.15, -.3, .7], [-.55, 1.5, .33], [.04, 3.3, 0]], .055), wood([[1.2, -.3, .62], [.6, 1.5, .3], [-.03, 3.35, .02]], .058), wood([[.05, -.3, -1.35], [.02, 1.5, -.62], [0, 3.38, -.02]], .054),
    paint(new T.TorusGeometry(.1, .03, 6, 14).rotateX(Math.PI / 2).translate(0, 3.12, 0), cord), paint(new T.TorusGeometry(.085, .026, 6, 14).rotateX(Math.PI / 2).translate(0, 3.05, 0), cord),
    paint(new T.CylinderGeometry(.016, .016, .55, 6).translate(0, 2.8, 0), cord)];
  const g = mergeGeometries(all)!; g.computeVertexNormals(); return g;
}
/** Three strokes and an arc, traced on the ground by a fingertip. Unit size, flat. */
export function signShape() {
  const stroke = (x0: number, z0: number, x1: number, z1: number, w: number) => { const l = Math.hypot(x1 - x0, z1 - z0), g = new T.PlaneGeometry(w, l, 2, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (.6 + .5 * Math.sin((p.getZ(i) / l + .5) * Math.PI))); return g.rotateY(Math.atan2(x1 - x0, z1 - z0)).translate((x0 + x1) / 2, 0, (z0 + z1) / 2); };
  const arc = new T.RingGeometry(.74, .86, 30, 1, .5, 4.4).rotateX(-Math.PI / 2), g = mergeGeometries([stroke(-.3, -.5, -.1, .45, .1), stroke(.05, -.6, .05, .52, .11), stroke(.4, -.45, .2, .42, .1), stroke(-.42, .02, .46, -.08, .07), arc].map(v => { v.deleteAttribute('uv'); return v; }))!;
  return g;
}

/** Masts and signs around the hunter, from the register alone. */
export class RitesGround {
  readonly root = new T.Group();
  private readonly masts = new T.InstancedMesh(mastShape(), new T.MeshStandardMaterial({vertexColors: true, roughness: .92, side: T.DoubleSide}), 8);
  private readonly signs = new T.InstancedMesh(signShape(), new T.MeshBasicMaterial({color: 0x9c1c10, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}), 24);
  private readonly d = new T.Object3D();
  constructor() { this.root.name = 'rites-ground'; this.masts.castShadow = true; for (const m of [this.masts, this.signs]) { m.count = 0; m.frustumCulled = false; this.root.add(m); } }
  update(session: ExoHuntSession | undefined, chart: ExoChart, eye: T.Vector3) {
    const {masts, signs, d} = this; masts.count = signs.count = 0; this.root.visible = !!session?.rites; if (!session?.rites) return;
    const {save} = session.hunt, w = session.hunt.world; if (!w) return;
    for (const b of session.rites.register.bodies) {
      if (b.done.includes('erase') || !sameExoWorld(b, w) || save.tick - b.tick > BODY_TICKS) continue;
      const p = chart.position(b); if (p.distanceTo(eye) > 170) continue;
      const a = b.tick * .7 % 6.28;
      if (b.done.includes('hang') && masts.count < 8) {
        const l = ecologyOf(b, exoHuntBody(b)!.biome).beasts[b.niche], big = (b.niche === 'alpha' ? 1.24 : 1) * l.size * 1.06, k = (hangHeight(beastBuild(l).long * big) + .42) / 3.12;
        d.position.set(p.x, p.y, p.z); d.rotation.set(0, a * 1.7, 0); d.scale.setScalar(k); d.updateMatrix(); masts.setMatrixAt(masts.count++, d.matrix);
      }
      if (b.done.includes('mark') && signs.count < 24) { const r = 1.9; d.position.set(p.x + r * Math.sin(a + 1.6), p.y + .06, p.z + r * Math.cos(a + 1.6)); d.rotation.set(0, a, 0); d.scale.setScalar(.8); d.updateMatrix(); signs.setMatrixAt(signs.count++, d.matrix); }
    }
    masts.instanceMatrix.needsUpdate = signs.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.root.removeFromParent(); for (const m of [this.masts, this.signs]) { m.geometry.dispose(); (m.material as T.Material).dispose(); m.dispose(); } }
}
