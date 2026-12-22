import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type XYZ = [number, number, number];
const { PI, sin, cos } = Math;

/** Batch parts per rigid joint, with a second unlit draw for instrument lights.
 * Materials and geometries belong exclusively to the returned graph. */
export class Panels {
  private solid: T.BufferGeometry[] = [];
  private lights: T.BufferGeometry[] = [];

  add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, lit = false) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.deleteAttribute('uv');
    geo.translate(x, y, z);
    // Une peau peut déjà porter ses pigments (patine et chants par sommet).
    if (!geo.hasAttribute('color')) {
      const colors = new Float32Array(geo.attributes.position.count * 3);
      const tint = new T.Color(color);
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    }
    (lit ? this.lights : this.solid).push(geo);
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = false) {
    this.add(new T.BoxGeometry(w, h, d), color, x, y, z, lit);
  }

  beam(color: number, a: XYZ, b: XYZ, width: number, lit = false) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const span = end.clone().sub(start);
    const middle = start.lerp(end, .5);
    const geo = new T.BoxGeometry(width, width, span.length());
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), span.normalize()));
    this.add(geo, color, middle.x, middle.y, middle.z, lit);
  }

  // Octagonal cross sections, specified from the nose towards the stern.
  shell(color: number, sections: [z: number, x: number, y: number, rx: number, ry: number][]) {
    const rings = sections.map(([z, x, y, rx, ry]) =>
      Array.from({length: 8}, (_, k): XYZ => {
        const a = (k + .5) * PI / 4;
        return [x + cos(a) * rx, y + sin(a) * ry, z];
      }));
    this.loft(color, rings);
  }

  // Même nombre de sommets par section, sens antihoraire vu de l'arrière.
  loft(color: number, rings: XYZ[][], lit = false) {
    const vertices: number[] = [];
    const n = rings[0].length;
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        vertices.push(...a[j], ...a[k], ...b[k], ...a[j], ...b[k], ...b[j]);
      }
    }
    const front = rings[0], back = rings[rings.length - 1];
    for (let i = 1; i < n - 1; i++) vertices.push(...front[0], ...front[i + 1], ...front[i], ...back[0], ...back[i], ...back[i + 1]);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    this.add(geo, color, 0, 0, 0, lit);
  }

  build(name: string, finish?: Partial<Pick<T.MeshStandardMaterial, 'roughness' | 'metalness' | 'onBeforeCompile'>>) {
    const root = new T.Group();
    root.name = name;
    for (const parts of [this.solid, this.lights]) {
      if (!parts.length) continue;
      const mesh = new T.Mesh(mergeGeometries(parts), parts === this.lights
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .32, ...finish }));
      parts.forEach(part => part.dispose());
      root.add(mesh);
    }
    return root;
  }
}
