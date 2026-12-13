/** The Isles · the silhouettes of the legendaries as three.js groups. The outline itself is in islesLegendaryV1.ts
 * (islesLegendaryPartsV1): this file only turns its boxes into meshes, as buildCreature does in islesSceneV1.ts.
 * The scene passes its own material maker (its Lambert material with the vision uniforms); without one, plain Lambert. */
import {BoxGeometry, Group, Mesh, MeshLambertMaterial, type Material} from "three";
import {islesLegendaryPartsV1, type IslesLegendarySilhouetteV1} from "./islesLegendaryV1";

/** Builds the group of a legendary: one box mesh per part, facing +z, feet on y = 0, casting shadows.
 * `material` is called once per colour of the silhouette. `group.userData.legendaryShape` names the shape. */
export function buildIslesLegendaryShapeV1(silhouette: IslesLegendarySilhouetteV1, material: (color: string) => Material = color => new MeshLambertMaterial({color})): Group {
  const group = new Group(), made = new Map<string, Material>();
  const wear = (color: string) => { let m = made.get(color); if (!m) { m = material(color); made.set(color, m); } return m; };
  for (const part of islesLegendaryPartsV1(silhouette)) {
    const mesh = new Mesh(new BoxGeometry(part.w, part.h, part.l), wear(silhouette.colors[part.color]));
    mesh.position.set(part.x, part.y, part.z); mesh.rotation.z = part.roll; mesh.rotation.x = part.pitch; mesh.castShadow = true;
    group.add(mesh);
  }
  group.name = "legendary:" + silhouette.shape;
  group.userData.legendaryShape = silhouette.shape;
  return group;
}

/** Frees the geometries and the materials of a group built here. */
export function disposeIslesLegendaryShapeV1(group: Group): void {
  const materials = new Set<Material>();
  group.traverse(node => { if (node instanceof Mesh) { node.geometry.dispose(); materials.add(node.material as Material); } });
  for (const material of materials) material.dispose();
}
