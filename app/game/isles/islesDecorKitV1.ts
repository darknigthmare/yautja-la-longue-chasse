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

/** Level of detail of a zone: coarse in the far ring, middle in the near one, full around an eye at ground level. */
export function decorLevelV1(far: boolean, eyeLevel: boolean, away: number, quality: "low" | "medium" | "high"): 0 | 1 | 2 {
  return far ? 2 : eyeLevel && away < kit.near[quality] ? 0 : 1;
}

/** One prop alone (a car that drives): its levels of detail, painted with `paint`. */
export function decorBodyV1(sheet: DecorSheetV1, prop: string, material: Material): LOD | null {
  const shape = sheet.shapes.get(prop); if (!shape) return null;
  const body = new LOD(); shape.levels.forEach((geometry, i) => { const mesh = new Mesh(geometry, material); mesh.scale.setScalar(shape.scale); mesh.receiveShadow = true; body.addLevel(mesh, [0, 16, 55][i]); });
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
  reflectedLight.indirectSpecular += mix(hemisphereLights[0].groundColor * 0.5, hemisphereLights[0].skyColor * (0.65 + 0.35 * exp(-4.0 * abs(decorUp - 0.1))), smoothstep(-0.3, 0.35, decorUp)) * decorEdge * decorGloss;
#endif`);
  };
  material.customProgramCacheKey = () => key + "-decor"; return material;
}
