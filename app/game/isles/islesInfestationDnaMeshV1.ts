/**
 * The Isles · mode « Infestation » · three.js meshes of the forms: the lists of simple volumes of islesInfestationDnaShapeV1.ts merged
 * into one geometry with vertex colours, so a creature is one draw call (or one per limb when a rig is asked) and every creature of
 * the same form shares its geometry. The mode wants as many live creatures as possible (answer 49): nothing here allocates per frame.
 *
 * Original creation of the project (docs/campagne/xeno-prime/README.md, section 2). Colours: palette of the form, then of the data.
 */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Group, IcosahedronGeometry, Matrix3, Matrix4,
  Mesh, MeshLambertMaterial, OctahedronGeometry, Quaternion, Vector3, type Material,
} from "three";
import type {IslesInfestationDnaFormV1, IslesInfestationDnaRulesV1} from "./islesInfestationDnaV1";
import {
  islesInfestationDnaPartsV1, islesInfestationSkullPartsV1, islesInfestationStandardPartsV1,
  type IslesInfestationPartShapeV1, type IslesInfestationPartSlotV1, type IslesInfestationPartV1, type IslesInfestationSkullShapeV1, type IslesInfestationStandardKindV1,
} from "./islesInfestationDnaShapeV1";

/** A colour (`#rrggbb`) for every slot of a volume. */
export type IslesInfestationPaletteV1 = Record<IslesInfestationPartSlotV1, string>;

/** What a built body carries in `userData.infestation`: its triangles, and its limbs by tag when it is rigged (`head`, `tail`, `leg0`…). */
export interface IslesInfestationMeshInfoV1 { triangles: number; limbs: Record<string, Mesh> }

const SLOTS: readonly IslesInfestationPartSlotV1[] = ["chitin", "copper", "cyan", "amber", "bone", "acid", "resin", "metal", "dark", "glow"];
const FALLBACK: IslesInfestationPaletteV1 = {chitin: "#15161a", copper: "#8a4f2e", cyan: "#3fb7c4", amber: "#d99a2b", bone: "#cfc6ad", acid: "#b9d43a",
  resin: "#3a2f28", metal: "#5c6058", dark: "#26282a", glow: "#e9b24a"};

/** The colours of a body: those of the data, then those of the form (its chitin, and its copper tinted by the coat of its host). */
export function islesInfestationPaletteV1(rules: IslesInfestationDnaRulesV1, form?: Pick<IslesInfestationDnaFormV1, "palette">): IslesInfestationPaletteV1 {
  const palette = {...FALLBACK};
  for (const slot of SLOTS) { const value = rules.palette[slot]; if (typeof value === "string") palette[slot] = value; else if (Array.isArray(value) && value.length) palette[slot] = value[0]; }
  return form ? {...palette, ...form.palette} : palette;
}

/** The unit volumes, without index, made once. */
function unitGeometries(): Record<IslesInfestationPartShapeV1, BufferGeometry> {
  const flat = (geometry: BufferGeometry) => { if (!geometry.index) return geometry; const out = geometry.toNonIndexed(); geometry.dispose(); return out; };
  return {
    box: flat(new BoxGeometry(1, 1, 1)), cone: flat(new ConeGeometry(0.5, 1, 6)), spike: flat(new ConeGeometry(0.5, 1, 4)),
    cylinder: flat(new CylinderGeometry(0.5, 0.5, 1, 8)), orb: flat(new IcosahedronGeometry(0.5, 0)), gem: flat(new OctahedronGeometry(0.5, 0)),
  };
}

/** One geometry (position, normal, colour) out of a list of volumes, moved so that `origin` is its zero. */
export function buildIslesInfestationGeometryV1(parts: readonly IslesInfestationPartV1[], palette: IslesInfestationPaletteV1,
  units: Record<IslesInfestationPartShapeV1, BufferGeometry> = unitGeometries(), origin: readonly [number, number, number] = [0, 0, 0]): BufferGeometry {
  let count = 0;
  for (const part of parts) count += units[part.shape].getAttribute("position").count;
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3), colors = new Float32Array(count * 3);
  const matrix = new Matrix4(), normalMatrix = new Matrix3(), turn = new Quaternion(), euler = new Euler(), at = new Vector3(), size = new Vector3(), v = new Vector3(), color = new Color();
  let o = 0;
  for (const part of parts) {
    const unit = units[part.shape], from = unit.getAttribute("position"), fromNormal = unit.getAttribute("normal");
    euler.set(part.rot?.[0] ?? 0, part.rot?.[1] ?? 0, part.rot?.[2] ?? 0);
    matrix.compose(at.set(part.at[0] - origin[0], part.at[1] - origin[1], part.at[2] - origin[2]), turn.setFromEuler(euler),
      size.set(Math.max(1e-4, part.size[0]), Math.max(1e-4, part.size[1]), Math.max(1e-4, part.size[2])));
    normalMatrix.getNormalMatrix(matrix);
    color.set(palette[part.slot] ?? FALLBACK.chitin);
    for (let i = 0; i < from.count; i++, o += 3) {
      v.fromBufferAttribute(from, i).applyMatrix4(matrix); positions[o] = v.x; positions[o + 1] = v.y; positions[o + 2] = v.z;
      v.fromBufferAttribute(fromNormal, i).applyMatrix3(normalMatrix).normalize(); normals[o] = v.x; normals[o + 1] = v.y; normals[o + 2] = v.z;
      colors[o] = color.r; colors[o + 1] = color.g; colors[o + 2] = color.b;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

/** Triangles of everything drawn under an object. */
export function islesInfestationMeshTrianglesV1(object: Group | Mesh): number {
  let total = 0;
  object.traverse(child => {
    const geometry = (child as Mesh).geometry as BufferGeometry | undefined;
    if (geometry) total += (geometry.index ? geometry.index.count : geometry.getAttribute("position").count) / 3;
  });
  return total;
}

/** Options of a kit. `material`: the material of every body, made once; it must read vertex colours (the scene passes its own lit,
 * cut-away material with the vision signature of the creatures). `castShadow`: whether the bodies cast one. */
export interface IslesInfestationMeshKitOptionsV1 { material?: () => Material; castShadow?: boolean }

/** The builder of the bodies of one scene. It owns the unit volumes, one material and one geometry per body kind, shared by every
 * creature of that kind; `dispose` frees them all when the scene closes. A `rig` body has one mesh per limb, each turning round its
 * pivot (`userData.infestation.limbs`), for the scene to swing; otherwise a body is a single mesh. */
export function createIslesInfestationMeshKitV1(rules: IslesInfestationDnaRulesV1, options: IslesInfestationMeshKitOptionsV1 = {}) {
  const units = unitGeometries(), material = options.material ? options.material() : new MeshLambertMaterial({vertexColors: true});
  const cache = new Map<string, {geometry: BufferGeometry; tag: string; pivot: [number, number, number]}[]>();
  let closed = false;
  const pieces = (key: string, parts: readonly IslesInfestationPartV1[], palette: IslesInfestationPaletteV1, rig: boolean) => {
    const id = key + (rig ? "|rig" : "");
    let known = cache.get(id);
    if (!known) {
      const byTag = new Map<string, IslesInfestationPartV1[]>();
      for (const part of parts) { const tag = rig ? part.tag : "body", list = byTag.get(tag); if (list) list.push(part); else byTag.set(tag, [part]); }
      known = [...byTag].map(([tag, list]) => {
        const pivot: [number, number, number] = rig && tag !== "body" ? list.find(part => part.pivot)?.pivot ?? [0, 0, 0] : [0, 0, 0];
        return {geometry: buildIslesInfestationGeometryV1(list, palette, units, pivot), tag, pivot};
      });
      cache.set(id, known);
    }
    return known;
  };
  const assemble = (key: string, parts: readonly IslesInfestationPartV1[], palette: IslesInfestationPaletteV1, rig: boolean): Group => {
    const group = new Group(), info: IslesInfestationMeshInfoV1 = {triangles: 0, limbs: {}};
    if (closed) return group;
    for (const piece of pieces(key, parts, palette, rig)) {
      const mesh = new Mesh(piece.geometry, material);
      mesh.position.set(piece.pivot[0], piece.pivot[1], piece.pivot[2]); mesh.castShadow = options.castShadow ?? true; mesh.name = piece.tag;
      info.triangles += piece.geometry.getAttribute("position").count / 3; info.limbs[piece.tag] = mesh;
      group.add(mesh);
    }
    group.userData.infestation = info;
    return group;
  };
  return {
    /** The material shared by every body of the kit. */
    material,
    /** The body of a form born of a host. */
    dna: (form: IslesInfestationDnaFormV1, rig = false): Group => assemble("dna:" + form.id, closed ? [] : islesInfestationDnaPartsV1(form, rules), islesInfestationPaletteV1(rules, form), rig),
    /** A standard body: egg, parasite, larva, worker, warrior, queen, seeding engine, capsule. */
    standard: (kind: IslesInfestationStandardKindV1, rig = false): Group => assemble("std:" + kind, closed ? [] : islesInfestationStandardPartsV1(kind, rules), islesInfestationPaletteV1(rules), rig),
    /** The skull of a form, for the trophy room. `key` tells two skulls apart (the id of the skull). */
    skull: (key: string, skull: IslesInfestationSkullShapeV1): Group => assemble("skull:" + key, closed ? [] : islesInfestationSkullPartsV1(skull), islesInfestationPaletteV1(rules), false),
    /** Any list of volumes, remembered under `key`. */
    parts: (key: string, parts: readonly IslesInfestationPartV1[], palette: IslesInfestationPaletteV1 = islesInfestationPaletteV1(rules), rig = false): Group => assemble("raw:" + key, parts, palette, rig),
    /** How many geometries the kit holds. */
    get size() { return cache.size; },
    /** Frees the geometries and the material; bodies already built must be removed from the scene first. */
    dispose() {
      closed = true;
      for (const list of cache.values()) for (const piece of list) piece.geometry.dispose();
      cache.clear();
      for (const unit of Object.values(units)) unit.dispose();
      material.dispose();
    },
  };
}

/** The kit of a scene. */
export type IslesInfestationMeshKitV1 = ReturnType<typeof createIslesInfestationMeshKitV1>;
