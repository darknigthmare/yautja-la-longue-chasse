import {BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Color, Matrix4} from "three";

/** The entrance door of a building (story ISLES-FACADES-V1): casing, canopy, step, a leaf with two raised panels and a glazed
 * upper part, handle and hinges. One geometry with its colours, instanced per zone; the instance tint falls on the whole.
 * Origin on the ground at the middle of the wall face, the street along +z. */
export function buildIslesDoorV1(width: number, height: number, leaf: string, casing: string): BufferGeometry {
  const at: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], index: number[] = [], matrix = new Matrix4();
  const add = (geometry: BufferGeometry, tint: string, shade = 1) => {
    const base = at.length / 3, color = new Color(tint).multiplyScalar(shade), {position, normal, uv} = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      at.push(position.getX(i), position.getY(i), position.getZ(i)); normals.push(normal.getX(i), normal.getY(i), normal.getZ(i)); uvs.push(uv.getX(i), uv.getY(i)); colors.push(color.r, color.g, color.b);
    }
    for (let i = 0; i < geometry.index!.count; i++) index.push(base + geometry.index!.getX(i));
    geometry.dispose();
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, tint: string, shade = 1) => add(new BoxGeometry(w, h, d).translate(x, y, z), tint, shade);
  const W = width / 2, frame = 0.13, STEEL = "#9a9a94", GLASS = "#1d2a2e";
  for (const side of [-1, 1]) { box(frame, height + frame, 0.17, side * (W + frame / 2), (height + frame) / 2, 0.05, casing); box(0.05, height, 0.06, side * (W - 0.025), height / 2, 0.03, casing, 0.72); }
  box(width + frame * 2 + 0.06, frame, 0.19, 0, height + frame / 2, 0.055, casing, 1.05);
  // Canopy: a thin slab with its drip edge, two brackets under it.
  box(width + 0.7, 0.07, 0.62, 0, height + frame + 0.16, 0.31, casing, 0.86); box(width + 0.74, 0.11, 0.035, 0, height + frame + 0.15, 0.62, casing, 0.66);
  for (const side of [-1, 1]) add(new BoxGeometry(0.04, 0.045, 0.58).applyMatrix4(matrix.makeRotationX(0.42)).translate(side * (W + 0.18), height + frame + 0.02, 0.25), STEEL, 0.6);
  box(width + 0.4, 0.09, 0.42, 0, 0.045, 0.21, "#8b877d", 0.95); box(width, 0.025, 0.12, 0, 0.102, 0.06, STEEL, 0.75);
  // The leaf sits back in its casing. Stiles and rails stand proud of the panels and of the glass.
  const low = 0.115, high = height - 0.01, H = high - low, w = width - 0.1, stile = 0.115, mid = low + H * 0.47;
  box(w, H, 0.03, 0, low + H / 2, 0.004, leaf, 0.72);
  for (const side of [-1, 1]) box(stile, H, 0.03, side * (w / 2 - stile / 2), low + H / 2, 0.026, leaf);
  box(0.09, mid - low, 0.028, 0, (mid + low) / 2, 0.025, leaf);
  for (const [y, h] of [[low + 0.1, 0.2], [mid, 0.15], [high - 0.07, 0.14]]) box(w - stile * 2, h, 0.029, 0, y, 0.0255, leaf);
  const half = (w - stile * 2 - 0.09) / 2, tall = mid - 0.075 - low - 0.2;
  for (const side of [-1, 1]) { box(half - 0.05, tall - 0.05, 0.014, side * (half / 2 + 0.045), low + 0.2 + tall / 2, 0.022, leaf, 0.9); box(half - 0.12, tall - 0.12, 0.012, side * (half / 2 + 0.045), low + 0.2 + tall / 2, 0.031, leaf, 1.12); }
  const paneLow = mid + 0.075, paneHigh = high - 0.14;
  box(w - stile * 2, paneHigh - paneLow, 0.012, 0, (paneHigh + paneLow) / 2, 0.02, GLASS);
  box(0.022, paneHigh - paneLow, 0.018, 0, (paneHigh + paneLow) / 2, 0.028, leaf, 0.95); box(w - stile * 2, 0.022, 0.018, 0, paneLow + (paneHigh - paneLow) * 0.55, 0.028, leaf, 0.95);
  // Handle on its plate, letter flap, hinges.
  const hand = w / 2 - stile / 2;
  box(0.045, 0.23, 0.008, hand, 1.06, 0.045, STEEL, 0.8); add(new CylinderGeometry(0.011, 0.011, 0.05, 8).rotateX(Math.PI / 2).translate(hand, 1.1, 0.07), STEEL); add(new CylinderGeometry(0.011, 0.011, 0.13, 8).rotateZ(Math.PI / 2).translate(hand - 0.055, 1.1, 0.094), STEEL, 1.1);
  box(0.26, 0.05, 0.01, 0, mid, 0.044, STEEL, 0.85);
  for (const y of [0.35, 1.1, height - 0.3]) add(new CylinderGeometry(0.012, 0.012, 0.1, 6).translate(-w / 2 - 0.008, y, 0.045), STEEL, 0.7);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3)); geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2)); geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3)); geometry.setIndex(index);
  return geometry;
}
