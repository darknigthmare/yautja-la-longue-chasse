/** Props of the streamed world modelled in Blender (scripts/blender/decor.py): cars, street furniture, camps, rooms.
 * Each sheet is one file with one shared material; a prop has three levels of detail (`name`, `name_1`, `name_2`), stands on
 * the ground at the centre of its tile and looks to +z. The vertex colour tells which faces take the colour of the instance. */
import {Color, LOD, Mesh, type BufferGeometry, type Material, type Object3D} from "three";
import kit from "../data/decorKitV1.json" with {type: "json"};

const SHEET_OF = new Map(Object.entries(kit.sheets).flatMap(([sheet, props]) => props.map(prop => [prop, sheet] as const)));
const TINTS = kit.tints as Record<string, string[] | undefined>;
export const decorKitDataV1 = kit;
export const decorSheetOfV1 = (prop: string): string | undefined => SHEET_OF.get(prop);
export const decorUrlV1 = (sheet: string): string => kit.base + sheet + ".glb";
export const decorTintsV1 = (prop: string, fallback: readonly string[]): readonly string[] => TINTS[prop] ?? fallback;

/** `scale`: metres of one unit of the packed positions (scripts/blender/pack.mjs). */
export interface DecorShapeV1 { levels: BufferGeometry[]; scale: number }
export interface DecorSheetV1 { material: Material; shapes: Map<string, DecorShapeV1> }
/** Reads a loaded sheet: the geometries of each prop, nearest first. Null when the file is not one of ours. */
export function readDecorSheetV1(root: Object3D): DecorSheetV1 | null {
  const shapes = new Map<string, DecorShapeV1>(); let material: Material | null = null;
  root.traverse(object => {
    const mesh = object as Mesh; if (!mesh.isMesh) return;
    const [, name, level] = /^(.+?)(?:_(\d))?$/.exec(mesh.name)!; material ??= mesh.material as Material;
    const shape = shapes.get(name) ?? {levels: [], scale: mesh.scale.x}; shape.levels[Number(level ?? 0)] = mesh.geometry; shapes.set(name, shape);
  });
  return material && shapes.size ? {material, shapes} : null;
}

/** A piece mounted on a prop: a propeller that turns while the machine moves (`spin`: axis), or a landing gear drawn at rest only. */
export interface DecorPartV1 { decor: string; at: number[]; spin?: string; rest?: boolean }
/** Turns the pieces of a machine: full speed on the move, slowing down to a stop at rest. */
export function turnDecorPartsV1(parts: {node: Object3D; part: DecorPartV1}[], state: {rate: number}, moving: boolean, dt: number): void {
  state.rate += ((moving ? 1 : 0) - state.rate) * Math.min(1, dt * 0.8); if (state.rate < 0.002) state.rate = 0;
  for (const {node, part} of parts) {
    if (part.rest) node.visible = !moving;
    else node.rotation[part.spin as "x" | "y" | "z"] += state.rate * dt * (part.spin === "y" ? 23 : 41);
  }
}

/** Level of detail of a zone: coarse in the far ring, middle in the near one, full around an eye at ground level. */
export function decorLevelV1(far: boolean, eyeLevel: boolean, away: number, quality: "low" | "medium" | "high"): 0 | 1 | 2 {
  return far ? 2 : eyeLevel && away < kit.near[quality] ? 0 : 1;
}

/** One prop alone (a car that drives): its levels of detail, painted with `paint`. */
export function decorBodyV1(sheet: DecorSheetV1, prop: string, material: Material): LOD | null {
  const shape = sheet.shapes.get(prop); if (!shape) return null;
  const body = new LOD(); shape.levels[0].computeBoundingSphere();
  // A ship keeps its detail as far as it fills the view: the distances grow with the size, a car being the measure.
  const large = Math.max(1, shape.levels[0].boundingSphere!.radius * shape.scale / 3);
  shape.levels.forEach((geometry, i) => { const mesh = new Mesh(geometry, material); mesh.scale.setScalar(shape.scale); mesh.receiveShadow = true; body.addLevel(mesh, [0, 16, 55][i] * large); });
  return body;
}

/** The colour of an instance (or `paint`, for a prop alone) only reaches the painted faces (grey 0.5 in the atlas); glossy faces reflect the sky of the hour. */
export function decorMaterialV1<T extends Material>(material: T, paint = "#808080"): T {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  (material as T & {vertexColors: boolean}).vertexColors = false;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.decorPaint = {value: new Color(paint)};
    shader.vertexShader = "attribute vec4 color;\nuniform vec3 decorPaint;\nvarying vec3 vDecor;\n" + shader.vertexShader.replace("#include <color_vertex>", `#include <color_vertex>
  vDecor = decorPaint;
#ifdef USE_INSTANCING_COLOR
  vDecor = vColor.rgb; vColor.rgb = vec3(1.0);
#endif
  vDecor = abs(color.r * 8.0 - 2.0) < 0.5 ? vDecor * 2.0 : vec3(1.0);`);
    shader.fragmentShader = "varying vec3 vDecor;\n" + shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb *= vDecor;").replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS > 0
  vec3 decorEye = normalize(vViewPosition), decorSky = hemisphereLights[0].direction;
  float decorUp = dot(reflect(-decorEye, normal), decorSky), decorGloss = (1.0 - roughnessFactor) * (1.0 - roughnessFactor);
  float decorEdge = mix(0.045 + 0.95 * pow(1.0 - clamp(dot(normal, decorEye), 0.0, 1.0), 5.0), 0.7, metalnessFactor * metalnessFactor);
  // A window mirrors the street: a dark uneven skyline, then clouds; seen head on it lets the dark cabin through.
  float decorGlass = 1.0 - smoothstep(0.09, 0.15, roughnessFactor);
  if (decorGlass > 0.0) {
    vec3 far = inverseTransformDirection(reflect(-decorEye, normal), viewMatrix); vec2 way = far.xz / max(0.2, length(far.xz));
    float roofs = 0.05 + 0.05 * sin(way.x * 9.0 + way.y * 4.0) * sin(way.y * 13.0 - way.x * 3.0) + 0.03 * step(0.0, sin(way.x * 31.0 + way.y * 23.0));
    vec2 drift = far.xz / (0.25 + abs(far.y)) * 1.7; float cloud = 0.5 + 0.25 * (sin(drift.x * 1.9 + 1.3 * sin(drift.y * 1.1)) + sin(drift.y * 2.7 + 1.7 * sin(drift.x * 1.6)));
    vec3 mirrored = mix(hemisphereLights[0].skyColor * mix(vec3(0.42, 0.55, 0.70), vec3(1.0), smoothstep(0.45, 0.8, cloud) * 0.8), hemisphereLights[0].groundColor * 0.22, 1.0 - smoothstep(roofs - 0.015, roofs + 0.015, far.y));
    float shine = 0.16 + 0.75 * pow(1.0 - clamp(dot(normal, decorEye), 0.0, 1.0), 3.0);
    reflectedLight.indirectDiffuse *= 1.0 - 0.7 * decorGlass; reflectedLight.directDiffuse *= 1.0 - 0.7 * decorGlass;
    reflectedLight.indirectSpecular += mirrored * shine * decorGlass;
  }
  reflectedLight.indirectSpecular += (1.0 - decorGlass) * mix(hemisphereLights[0].groundColor * 0.5, hemisphereLights[0].skyColor * (0.65 + 0.35 * exp(-4.0 * abs(decorUp - 0.1))), smoothstep(-0.3, 0.35, decorUp)) * decorEdge * decorGloss;
#endif`);
  };
  material.customProgramCacheKey = () => key + "-decor"; return material;
}
