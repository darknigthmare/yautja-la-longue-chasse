/** The Isles V1 · three.js renderer (decision of 21 November 2026: three.js, WebGL2).
 * Terrain columns are merged per 32 × 32 tile zone; trees, bushes and crates are instanced.
 * Every world material shares the cut-away of islesCameraV1.cutawayHidesV1, in GLSL. */
import {
  AnimationMixer, Box3, LoopRepeat, LoadingManager, type AnimationAction, type AnimationClip, type Texture,
  AmbientLight, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DodecahedronGeometry,
  Float32BufferAttribute, Uint8BufferAttribute, Frustum, Group, HemisphereLight, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  Object3D, OrthographicCamera, PerspectiveCamera, PCFShadowMap, PlaneGeometry, Quaternion, Scene, Vector3, WebGLRenderer,
  BackSide, DoubleSide, DataTexture, RGBAFormat, Fog, PointLight, AdditiveBlending, OctahedronGeometry, CanvasTexture, SRGBColorSpace, LinearFilter, WebGLRenderTarget, Vector2,
} from "three";
import {GLTFLoader, type GLTF} from "three/examples/jsm/loaders/GLTFLoader.js";
import {clone as cloneSkinned} from "three/examples/jsm/utils/SkeletonUtils.js";
import {BODY_ABOVE_CHEST_V1, BODY_BELOW_CHEST_V1, type IslesCameraTuningV1} from "./islesCameraV1";
import {islesFirstPersonBasisV1, islesFirstPersonRayV1, normalizeIslesFirstPersonV1, type IslesFirstPersonViewV1} from "./islesFirstPersonV1";
import {heightAtV1, isShrubKindV1, isTreeKindV1, kindAtV1, type IslesMapV1, type IslesTileKindV1} from "./islesMapV1";
import { type VisionRenderMode, type VisionSignature } from "../visionMaterials";
import { ISLES_VISION_INDEX_V268, islesEntityVisionSignatureV268, islesTileVisionSignatureV268, islesTerrainVisionColorsV268, islesVisionPaletteV268 } from "./islesVisionV268";
import type { ModularHunterCanvasFrame, createModularHunterCanvasRenderer } from "../HuntCanvas";
import type { IslesHunterLoadoutV268 } from "./islesHunterLoadoutV268";
import {createIslesFpsPatrolsV1, islesPatrolTypeV1, islesPatrolStateV1, type IslesFpsPatrolV1} from "./islesFpsPatrolV1";
import {createIslesFpsSurfacesV1, ISLES_FINISH_V1} from "./islesFpsSurfaceV1";
import {createIslesNativePoolV269} from "./islesNativePoolV269";
import {createIslesWeaponEffectMeshV284} from "./islesWeaponEffectMeshV284";
import type {IslesWeaponEffectV284} from "./islesWeaponFeedbackV284";
import {createIslesModelCacheV270, createIslesRenderResourcesV270, type IslesResourceScopeV270} from "./islesRenderResourcesV270";

export type IslesNativeHunterKitV269 = Pick<IslesHunterLoadoutV268,"appearance"|"loadout"> & Partial<Pick<IslesHunterLoadoutV268,"gauntletVariantId"|"heavyWearV146">>;
import { sampleYautjaCloakV267, normalizeYautjaEffectsPreferences, yautjaCloakStyleForMaskV267, type YautjaCloakStyleV267, type YautjaCloakRupture } from "../biomaskStealthEffectsV267";
import {houndCatalogueEntryV147,FIELD_HOUND_SPRITE_V147} from "../systems/houndKennelV147";
import {renderAnimalAppearance} from "../animalAppearanceCanvas";
import type {AnimalAppearance} from "../systems/animalAppearance";
import undergroundLook from "../data/islesUndergroundLookV1.json";
import ambientJson from "../data/islesAmbientV1.json";
import {islesZoneLodV1, type IslesLodRulesV1} from "./islesAmbientV1";

/** Night lights and level of detail (app/game/data/islesAmbientV1.json, decisions of 6 December 2026). */
const NIGHT = ambientJson.night;
const LOD = ambientJson.lod as IslesLodRulesV1;

export const ISLES_ZONE_TILES_V1 = 32;

/** Something drawn on the map this frame. */
export interface IslesViewEntityV1 {
  id: string;
  kind: "yautja" | "human" | "prey" | "plane" | "piece" | "beacon" | "npc" | "animal" | "decor" | "marker" | "vehicle" | "projectile" | "equipment-effect" | "biomask";
  weaponEffectV284?: IslesWeaponEffectV284;
  /** Length, width and height in metres of a vehicle (its simple volume until a model loads). */
  size?: [number, number, number];
  /** Runtime model id (app/game/data/islesModelsV1.json); the simple volume stands in until it loads. */
  model?: string;
  moving?: boolean;
  running?: boolean;
  /** Extra scale (the legendary jaguar is larger). */
  scale?: number;
  x: number; y: number; z: number;
  facing: number;
  cloaked?: boolean;
  /** Body colour for a human role. */
  color?: string;
  downed?: boolean;
  alive?: boolean;
  deadFor?: number;
  heat?: number;
  signature?: VisionSignature;
  hunterFrame?: ModularHunterCanvasFrame;
  hunterKit?:IslesNativeHunterKitV269;
  /** Stable transport session/revision, never a URL or an asset chosen by the observer. */
  hunterKitKey?:string;
  /** Physical mask canvas is copied from this admitted owner's native painter. */
  biomaskOwnerId?:string;
  houndKit?:{catalogueId:string|null;appearance?:AnimalAppearance};
  cloakProfile?: YautjaCloakStyleV267;
  cloakChangedAt?: number;
  cloakFromAmount?: number;
  cloakRupture?: YautjaCloakRupture;
  surrendered?: boolean;
  /** 0..1, used to fade out the dead and the far. */
  opacity?: number;
}

export interface IslesViewStateV1 {
  /** Camera target (feet of the hunter plus the look-ahead). */
  target: {x: number; y: number; z: number};
  /** Feet of the local hunter, for the cut-away. */
  feet: {x: number; y: number; z: number};
  yaw: number;
  zoomHalfHeight: number;
  /** Transient view only. Native actors, physics and equipment retain ownership of the world. */
  firstPerson?: IslesFirstPersonViewV1;
  entities: IslesViewEntityV1[];
  thermal: boolean;
  /** Preferred shared spectral mode; thermal remains a compatibility input for old fixtures. */
  vision?: VisionRenderMode;
  /** Night lowers the light (the reverse hunt draws day or night at the start). */
  night?: boolean;
  /** 0 day … 1 night, with the twilights (islesAmbientV1.islesNightFactorV1); `night` alone stands for 0 or 1. */
  nightFactor?: number;
  seconds: number;
  /** Below or inside (islesUndergroundV1): the kind of the place and the floor under the hunter in metres. Dark sky and fog,
   * low light, a lamp over the hunter, and every wall above the floor + capAboveFloor (islesUndergroundLookV1.json) cut at
   * that plane with a dark top, like a cut model. Absent or null on the surface. */
  underground?: {kind: "cave" | "lava" | "metro" | "interior"; floor: number} | null;
}

/** Light, fog and cut of one kind of place below or inside (app/game/data/islesUndergroundLookV1.json). */
export interface IslesUndergroundKindLookV1 {
  sky: string; fog: string;
  /** Fog start and end beyond the camera target, in zoom half-heights. */
  fogNear: number; fogFar: number;
  hemiSky: string; hemiGround: string; hemi: number; ambient: string; ambientIntensity: number;
  lamp: string; lampIntensity: number; lampDistance: number; lampDecay: number;
  /** Colour of the cut tops of the walls. */
  cap: string;
  /** 0..1: how much the lava tiles light themselves. */
  lavaEmissive: number;
  /** Glow of the lava nearby (0: none). */
  glow: string; glowIntensity: number;
  /** Self-lit accent drawn on the rock by the terrain shader: glowing lava seams (`seams`) in the tubes, bioluminescent
   * spots (`spots`) in the caves, nothing (`none`). Colour, strength 0..2 and cell size in metres. */
  accent: string; accentIntensity: number; accentScale: number; accentPattern: "seams" | "spots" | "none";
}

/** Settings of the look below and inside. */
export interface IslesUndergroundLookV1 {
  /** The cut plane, in metres above the floor under the hunter. */
  capAboveFloor: number;
  /** Feet higher than the floor by more than this (a climb) raise the plane with them. */
  feetSlack: number;
  /** Easing of the plane, per second (stairs and climbs do not make it jump). */
  capEaseRate: number;
  /** Height of the lamp over the feet. */
  lampLift: number;
  lavaGlowRadiusTiles: number; lavaGlowFullTiles: number; lavaGlowLift: number;
  kinds: Record<"cave" | "lava" | "metro" | "interior", IslesUndergroundKindLookV1>;
}

export const ISLES_UNDERGROUND_LOOK_V1 = undergroundLook as IslesUndergroundLookV1;

/** Look of a kind of place (an unknown kind looks like a cave). */
export function islesUndergroundLookV1(kind: string, look: IslesUndergroundLookV1 = ISLES_UNDERGROUND_LOOK_V1): IslesUndergroundKindLookV1 {
  return look.kinds[kind as keyof IslesUndergroundLookV1["kinds"]] ?? look.kinds.cave;
}

/** Height of the cut plane for a floor and the feet: the floor, or the feet once well above it (a climb), plus capAboveFloor. */
export function islesUndergroundCapV1(floor: number, feetY: number, look: Pick<IslesUndergroundLookV1, "capAboveFloor" | "feetSlack"> = ISLES_UNDERGROUND_LOOK_V1): number {
  return Math.max(floor, feetY - look.feetSlack) + look.capAboveFloor;
}

/** Exponential easing of `current` towards `target` over `dt` seconds. */
export function islesEaseTowardsV1(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-Math.max(0, rate) * Math.max(0, dt)));
}

/** Where the lava within `radius` tiles of (cx, cz) glows from: centre of its tiles weighted towards the near ones
 * (in tiles, plus half a tile), their mean height, and how many there are; null without lava. */
export function islesLavaGlowV1(sample: (tx: number, tz: number) => {kind: string; height: number}, cx: number, cz: number, radius: number):
  {x: number; z: number; y: number; count: number} | null {
  let weight = 0, x = 0, z = 0, y = 0, count = 0;
  for (let tz = cz - radius; tz <= cz + radius; tz++) for (let tx = cx - radius; tx <= cx + radius; tx++) {
    const d = Math.hypot(tx - cx, tz - cz);
    if (d > radius) continue;
    const tile = sample(tx, tz);
    if (tile.kind !== "lava") continue;
    const w = 1 - d / (radius + 1);
    weight += w; x += (tx + 0.5) * w; z += (tz + 0.5) * w; y += tile.height * w; count++;
  }
  return count ? {x: x / weight, z: z / weight, y: y / weight, count} : null;
}

export interface IslesSceneV1 {
  render(view: IslesViewStateV1): void;
  resize(width: number, height: number, pixelRatio: number): void;
  /** Screen position (CSS pixels) of a world point after the last render. */
  project(x: number, y: number, z: number): {x: number; y: number; visible: boolean};
  modelDimensions(modelId:string):{width:number;height:number;length:number}|null;
  stats(): {zones: number; terrainTriangles: number; instances: number; drawCalls: number; modelsReady: number; lodZones: number; loadedTriangles: number; renderTriangles: number; nightLights: number; hunterReady: boolean; hunterMissing: number; nativeSupportReady:number; nativeSupportMissing:number; houndReady:boolean; nativeRemoteReady:number; nativeRemoteMissing:number; nativePool:ReturnType<ReturnType<typeof createIslesNativePoolV269>["stats"]>; resources:ReturnType<ReturnType<typeof createIslesRenderResourcesV270>["stats"]>};
  hunterVisuals(): {id:string;key:string|null;native:boolean;pose:string|null;maskWorn:boolean|null;maskFlashAt:number|null;crossboltLoaded:boolean|null;cloaked:number;optics:number;opticsTexture:boolean;missing:number;aiming:boolean;facing:number;leapRig:boolean;vocalCue:string|null;vocalAge:number|null}[];
  nativeHunterCapture(id:string):string|null;
  weaponEffectsV284():{id:string;ready:boolean;x:number;y:number;z:number}[];
  /** Turns the cut-away off (browser QA compares both renders). */
  setCutaway(enabled: boolean): void;
  /** Turns the distant level of detail off (browser QA measures both). */
  setLod(enabled: boolean): void;
  dispose(): void;
}

/** Simple volume of each prop of the streamed world: shape, size in metres (width, height, length), colours. */
interface PropShapeV1 { shape: "box" | "cylinder" | "cone" | "rock"; size: [number, number, number]; colors: string[]; align?: boolean; lift?: number }
const PROP_SHAPES: Record<string, PropShapeV1> = {
  car: {shape: "box", size: [1.9, 1.5, 4.3], colors: ["#8c2f2f", "#2f4f7c", "#c9c2b0", "#3a3a3a", "#6b7b3a", "#d6d0c4"], align: true},
  "wreck-car": {shape: "box", size: [1.9, 1.3, 4.2], colors: ["#6b3d22", "#5a4a3a", "#4a3a30"]},
  barrel: {shape: "cylinder", size: [0.6, 0.9, 0.6], colors: ["#2f5f8a", "#7a2f22", "#5f6b2f", "#3a3a3a"]},
  lamp: {shape: "cylinder", size: [0.18, 6, 0.18], colors: ["#3a3d40"]},
  bench: {shape: "box", size: [0.6, 0.5, 1.8], colors: ["#6b4a2f", "#3d4a3a"], align: true},
  sign: {shape: "box", size: [0.15, 2.4, 1.2], colors: ["#d8c04a", "#2f6b3a", "#c9c9c9"], align: true},
  tent: {shape: "cone", size: [3, 2.2, 3], colors: ["#7a6b4a", "#4f5f3a", "#c9b48a", "#2f4f5f"]},
  boat: {shape: "box", size: [1.6, 0.8, 4.8], colors: ["#e6e2d6", "#2f5f7a", "#8c3a2f"]},
  logs: {shape: "box", size: [2.4, 1.2, 4], colors: ["#6b4a2f", "#7a5a3a"], align: true},
  hay: {shape: "cylinder", size: [1.6, 1.2, 1.6], colors: ["#c9a85a", "#b8994a"]},
  fence: {shape: "box", size: [0.12, 1.1, 2], colors: ["#7a6b5a", "#8a8a8a"], align: true},
  "rock-pile": {shape: "rock", size: [1.8, 1.1, 1.6], colors: ["#8a8578", "#6f6a60"]},
  termite: {shape: "cone", size: [1.2, 2.4, 1.2], colors: ["#a8683a", "#9a5f35"]},
  grave: {shape: "box", size: [0.2, 0.9, 0.6], colors: ["#9a9a92"], align: true},
  bin: {shape: "cylinder", size: [0.6, 1, 0.6], colors: ["#3a4a3a", "#4a4a52"]},
  container: {shape: "box", size: [2.4, 2.6, 6], colors: ["#a83a2f", "#2f5f8a", "#d6a83a", "#3a6b4a"], align: true},
  pallet: {shape: "box", size: [1.2, 0.9, 1.2], colors: ["#a8875a", "#8a6b3a"], align: true},
  trap: {shape: "box", size: [0.8, 0.5, 0.8], colors: ["#5a5a52", "#7a6b4a"]},
  umbrella: {shape: "cone", size: [2.4, 0.5, 2.4], colors: ["#d63a3a", "#3a8ad6", "#e6c84a", "#f2f2f2"], lift: 2},
  post: {shape: "cylinder", size: [0.2, 8, 0.2], colors: ["#8a8a8a"]},
};

const KIND_COLORS: Record<IslesTileKindV1, string> = {
  water: "#3a5a52", ford: "#5d7a5e", sand: "#d8c48a", grass: "#6f9a4a", jungle: "#3f6b34", mud: "#7a6345",
  road: "#8b8072", bush: "#3f6b34", crate: "#8a6a3a", rock: "#8c8a80", tree: "#3f6b34", wall: "#b9ad97",
  roof: "#9b4f35", pillar: "#a8a397", ruin: "#a39a7c",
  snow: "#eef3f6", lava: "#e2531f", savanna: "#c2b062", pine: "#2c5a44", palm: "#5f9a52", building: "#8d929c",
  rail: "#4b4640", cactus: "#4f7f4a", deadtree: "#3a322a", reed: "#8f9a55", crop: "#b9a94a",
};

function hash(x: number, z: number): number {
  let h = Math.imul(x * 374761393 + z * 668265263, 1274126177);
  h ^= h >>> 13;
  return ((h >>> 0) % 1000) / 1000;
}

type Uniforms = Record<string, {value: unknown}>;

/** Shared uniforms of the cut-away and the biomask thermal view. */
function createCutawayUniforms(): Uniforms {
  return {
    uIslesFeet: {value: new Vector3()},
    uIslesToCam: {value: new Vector3(0, 1, 0)},
    uIslesRight: {value: new Vector3(1, 0, 0)},
    uIslesUp: {value: new Vector3(0, 0, -1)},
    uIslesCut: {value: [2.6, 0.35, 0.25, 1]},
    uIslesPitch: {value: [Math.sin(0.61), Math.cos(0.61)]},
    uIslesVision: {value: 0},
    uIslesCanopy: {value: [0, 0]},
    // Below or inside: on (x), cut plane (y), self-light of the lava (z), surface hidden north of this z in metres (w, 0: none);
    // colour of the cut tops.
    uIslesUnder: {value: [0, 0, 0, 0]},
    // Keep underground lighting/materials in first person without flattening ceilings or opening walls.
    uIslesUnderCut: {value: 1},
    uIslesUnderCap: {value: new Color("#000000")},
    // Accent of the rock below (terrain only): colour × strength (xyz), pattern (w: 0 none, 1 seams, 2 spots); cell size in metres.
    uIslesAccent: {value: [0, 0, 0, 0]},
    uIslesAccentScale: {value: 6},
  };
}

/** Terrain only: lava seams (cracks along the edges of a cell pattern) or bioluminescent spots (sparse cell centres), drawn
 * on the cut tops and the walls of a place below; the floor gets the spots alone, sparser. Cost: a 3 × 3 cell search. */
const ACCENT_DECLARATIONS = `
uniform vec4 uIslesAccent; uniform float uIslesAccentScale;
vec2 islesCellHash(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
float islesAccent(vec3 w, float wall) {
  vec2 p = (w.xz + vec2(w.y * 0.37, -w.y * 0.23)) / uIslesAccentScale, cell = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), h = islesCellHash(cell + g);
    float d = length(g + h - f);
    if (d < d1) { d2 = d1; d1 = d; id = h.x; } else if (d < d2) d2 = d;
  }
  // Seams: thin, of uneven strength from one rock plate to the next. Spots: small, sparse, rarer on the floor.
  if (uIslesAccent.w < 1.5) return wall * (0.35 + 0.65 * id) * (1.0 - smoothstep(0.0, 0.045, d2 - d1));
  float keep = wall > 0.5 ? 0.3 : 0.06;
  return id < keep ? 1.0 - smoothstep(0.02, 0.075, d1) : 0.0;
}
`;


const CUT_DECLARATIONS = `
uniform vec3 uIslesFeet; uniform vec3 uIslesToCam; uniform vec3 uIslesRight; uniform vec3 uIslesUp;
uniform vec4 uIslesCut; uniform vec2 uIslesPitch; uniform float uIslesVision; uniform vec3 uIslesVisionPalette[8]; uniform vec2 uIslesCanopy;
uniform vec4 uIslesUnder; uniform float uIslesUnderCut; uniform vec3 uIslesUnderCap;
varying vec3 vIslesWorld; varying float vIslesCapTop;
bool islesHidden() {
  if (uIslesCut.w < 0.5 || vIslesWorld.y <= uIslesFeet.y + uIslesCut.z) return false;
  vec3 v = vIslesWorld - (uIslesFeet + vec3(0.0, ${BODY_BELOW_CHEST_V1.toFixed(2)}, 0.0));
  float t = dot(v, uIslesToCam);
  float sx = dot(v, uIslesRight);
  float su = dot(v, uIslesUp);
  float u = clamp(su / uIslesPitch.y, -${BODY_BELOW_CHEST_V1.toFixed(2)}, ${BODY_ABOVE_CHEST_V1.toFixed(2)});
  float du = su - u * uIslesPitch.y;
  if (sx * sx + du * du >= uIslesCut.x * uIslesCut.x) return false;
  return t > u * uIslesPitch.x + uIslesCut.y;
}
`;

/** Adds the cut-away (dithered) to decor, and the thermal tint: cold decor, hot bodies. Bodies (hot) are never cut.
 * Below or inside (uIslesUnder.x), cut decor is also flattened at the plane uIslesUnder.y, its tops there in the cap colour;
 * the `terrain` material also reads the islesGlow attribute of the zone geometry (lava lights itself). */
function setIslesMaterialSignature(material: Material, signature: VisionSignature) {
  const key = JSON.stringify(signature);
  if (material.userData.islesSignatureKey === key) return;
  material.userData.islesSignatureKey = key;
  const palette = islesVisionPaletteV268(signature, true).map(rgb => new Vector3(rgb[0], rgb[1], rgb[2]));
  const uniform = material.userData.islesPalette as {value: Vector3[]} | undefined;
  if (uniform) uniform.value = palette;
  else material.userData.islesPalette = {value: palette};
}

function withCutaway<T extends Material>(material: T, uniforms: Uniforms, hot = false, cut = !hot, canopy = false, terrain = false,
  signature: VisionSignature = {material: hot ? "human" : "mineral"}, nativePalette = false): T {
  setIslesMaterialSignature(material, signature);
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, {uIslesVisionPalette: material.userData.islesPalette});
    shader.vertexShader = "varying vec3 vIslesWorld; varying float vIslesCapTop; uniform vec4 uIslesUnder; uniform float uIslesUnderCut;\n"
      + (terrain ? "attribute float islesGlow; varying float vIslesGlow; attribute vec3 islesThermal; attribute vec3 islesElectro; attribute vec3 islesPredtech; attribute vec3 islesNativeRed; varying vec3 vIslesThermal; varying vec3 vIslesElectro; varying vec3 vIslesPredtech; varying vec3 vIslesNativeRed;\n" : "")
      + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
#ifdef USE_INSTANCING
  vIslesWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
  vIslesWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif
  vIslesCapTop = 0.0;` + (cut ? `
  if (uIslesUnder.x > 0.5 && uIslesUnderCut > 0.5 && vIslesWorld.y > uIslesUnder.y) {
    mat3 islesBasis = mat3(modelMatrix);
#ifdef USE_INSTANCING
    islesBasis = islesBasis * mat3(instanceMatrix);
#endif
    vIslesCapTop = normalize(islesBasis * normal).y > 0.5 ? 1.0 : 0.0;
    vIslesWorld.y = uIslesUnder.y;
    mvPosition = viewMatrix * vec4(vIslesWorld, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }` : "") + (terrain ? "\n  vIslesGlow = islesGlow; vIslesThermal = islesThermal; vIslesElectro = islesElectro; vIslesPredtech = islesPredtech; vIslesNativeRed = islesNativeRed;" : ""));
    shader.fragmentShader = CUT_DECLARATIONS + (terrain ? "varying float vIslesGlow; varying vec3 vIslesThermal; varying vec3 vIslesElectro; varying vec3 vIslesPredtech; varying vec3 vIslesNativeRed;\n" + ACCENT_DECLARATIONS : "") + shader.fragmentShader
      .replace("void main() {", cut ? `void main() {
  if (uIslesUnder.x > 0.5 && uIslesUnderCut > 0.5 && vIslesWorld.z < uIslesUnder.w) discard;
  if (islesHidden()) { vec2 cell = mod(floor(gl_FragCoord.xy), 2.0); if (cell.x + cell.y > 0.5) discard; }` + (canopy ? `
  if (uIslesCanopy.x > 0.0 && vIslesWorld.y > uIslesFeet.y + uIslesCanopy.y && distance(vIslesWorld.xz, uIslesFeet.xz) < uIslesCanopy.x) {
    vec2 leaf = mod(floor(gl_FragCoord.xy), 3.0); if (leaf.x + leaf.y > 0.5) discard;
  }` : "") : "void main() {")
      .replace("#include <tonemapping_fragment>", (terrain ? "gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseColor.rgb, clamp(vIslesGlow * uIslesUnder.z, 0.0, 1.0));\n" : "")
        + (cut ? "if (uIslesUnder.x > 0.5 && vIslesCapTop > 0.5) gl_FragColor.rgb = uIslesUnderCap;\n" : "")
        // Preserve the authored underground accent before applying the shared vision response.
        + (terrain ? "if (uIslesUnder.x > 0.5 && uIslesAccent.w > 0.5) gl_FragColor.rgb += uIslesAccent.xyz * islesAccent(vIslesWorld, max(vIslesCapTop, step(uIslesFeet.y + 0.8, vIslesWorld.y)));\n" : "") + (terrain ? `
if (uIslesVision > 0.5) {
  float textureLight = clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
  vec3 response = uIslesVision < 1.5 ? vIslesThermal : uIslesVision < 2.5 ? vIslesElectro : uIslesVision < 3.5 ? vIslesPredtech : vIslesNativeRed;
  gl_FragColor.rgb = response * (0.82 + textureLight * 0.28);
}` : nativePalette ? "" : `
if (uIslesVision > 0.5) {
  float textureLight = clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
  int band = uIslesVision < 1.5 ? 0 : uIslesVision < 2.5 ? 2 : uIslesVision < 3.5 ? 4 : 6;
  gl_FragColor.rgb = mix(uIslesVisionPalette[band], uIslesVisionPalette[band + 1], textureLight);
}`) + "\n#include <tonemapping_fragment>");
  };
  material.customProgramCacheKey = () => (hot ? "isles-hot" : "isles-cold") + (cut ? "-cut" : "") + (canopy ? "-canopy" : "") + (terrain ? "-terrain" : "") + (nativePalette ? "-native-palette" : "");
  return material;
}

/** Trees, bushes and crates are instanced; their tile shows the ground they stand on. */
function groundOfV1(map: IslesMapV1, tx: number, tz: number): {kind: IslesTileKindV1; top: number; grounded?: boolean} {
  if (map.sample && tx >= 0 && tz >= 0 && tx < map.width && tz < map.depth) {
    const t = map.sample(tx, tz) as {kind: IslesTileKindV1; height: number; base?: number; ground?: IslesTileKindV1};
    return isTreeKindV1(t.kind) || isShrubKindV1(t.kind) || t.kind === "crate" ? {kind: t.ground ?? "grass", top: t.base ?? 0, grounded: true} : {kind: t.kind, top: t.height};
  }
  const kind = kindAtV1(map, tx, tz);
  // A map with its own grounds (islesMapV1 `bases`): the level and the kind of what a tree, a shrub or a crate stands on.
  if (map.bases && map.grounds && (isTreeKindV1(kind) || isShrubKindV1(kind) || kind === "crate")) {
    return {kind: map.grounds[tz * map.width + tx], top: map.bases[tz * map.width + tx], grounded: true};
  }
  if (isTreeKindV1(kind) || kind === "bush") return {kind: map.id.includes("verdant") ? "jungle" : "grass", top: 0, grounded: true};
  if (kind === "crate") return {kind: "grass", top: 0, grounded: true};
  return {kind, top: heightAtV1(map, tx, tz)};
}

/** Merged columns of one zone, with faces only where the neighbour is lower. */
function buildZoneGeometry(map: IslesMapV1, x0: number, z0: number, step = 1): BufferGeometry | null {
  // step > 1 (a far zone): step × step tiles merge into one column, the top of the highest and its kind.
  const t = map.tileMeters * step;
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], glows: number[] = [];
  const thermal: number[] = [], electro: number[] = [], predtech: number[] = [], nativeRed: number[] = [];
  const finishes: number[] = [];
  let spectral = islesTerrainVisionColorsV268("grass", true);
  const color = new Color();
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], shade: number, kind: IslesTileKindV1, grounded = false, glow = 0) => {
    const finish = ISLES_FINISH_V1[kind] ?? 0;
    // Tall facades need a larger unit so their existing lit window positions
    // are not compressed into the bottom 25.5 m of the wall.
    const scale = n[1] ? 0 : Math.max(1, Math.ceil((a[1] - b[1]) / 25.5));
    const height = scale ? Math.round((a[1] - b[1]) * 10 / scale) : 0;
    for (const p of [a, b, c, a, c, d]) {
      if (n[1]) finishes.push(finish, 0, grounded ? 1 : 0, 0);
      else finishes.push(finish, scale, p[1] === b[1] ? 0 : height, p[1] === a[1] ? 0 : height);
      positions.push(p[0], p[1], p[2]); normals.push(n[0], n[1], n[2]);
      colors.push(color.r * shade, color.g * shade, color.b * shade); glows.push(glow);
      thermal.push(...spectral[0]); electro.push(...spectral[1]); predtech.push(...spectral[2]); nativeRed.push(...spectral[3]);
    }
  };
  const groundOf = (tx: number, tz: number) => {
    if (step === 1) return groundOfV1(map, tx, tz);
    let best = groundOfV1(map, tx, tz);
    for (let dz = 0; dz < step; dz++) for (let dx = 0; dx < step; dx++) {
      if (!dx && !dz) continue;
      const other = groundOfV1(map, Math.min(map.width - 1, tx + dx), Math.min(map.depth - 1, tz + dz));
      if (other.top > best.top) best = other;
    }
    return best;
  };
  for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz += step) {
    for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx += step) {
      const {kind: groundKind, top, grounded} = groundOf(tx, tz);
      color.set(KIND_COLORS[groundKind]);
      spectral = islesTerrainVisionColorsV268(groundKind, true);
      const jitter = 0.92 + hash(tx, tz) * 0.12;
      const x = tx * map.tileMeters, z = tz * map.tileMeters;
      const firstTop = finishes.length;
      quad([x, top, z], [x, top, z + t], [x + t, top, z + t], [x + t, top, z], [0, 1, 0], jitter, groundKind, step === 1 && grounded, groundKind === "lava" ? 1 : 0);
      if (top > 0.6 && step === 1) {
        // Ground inside a tall column, seen only through the cut-away.
        const inner = color.clone();
        const innerSpectral=spectral;
        const innerKind=map.sample ? "road" : map.id.includes("verdant") ? "jungle" : "grass";
        color.set(KIND_COLORS[innerKind]);spectral=islesTerrainVisionColorsV268(innerKind, true);
        quad([x, 0.01, z], [x, 0.01, z + t], [x + t, 0.01, z + t], [x + t, 0.01, z], [0, 1, 0], jitter * 0.7, innerKind);
        color.copy(inner);spectral=innerSpectral;
      }
      const sides: [number, number, number[], (bottom: number) => number[][]][] = [
        [1, 0, [1, 0, 0], b => [[x + t, top, z + t], [x + t, b, z + t], [x + t, b, z], [x + t, top, z]]],
        [-1, 0, [-1, 0, 0], b => [[x, top, z], [x, b, z], [x, b, z + t], [x, top, z + t]]],
        [0, 1, [0, 0, 1], b => [[x, top, z + t], [x, b, z + t], [x + t, b, z + t], [x + t, top, z + t]]],
        [0, -1, [0, 0, -1], b => [[x + t, top, z], [x + t, b, z], [x, b, z], [x, top, z]]],
      ];
      // Reuse the four samples needed by the mesh, including across zone borders.
      let edges = 0;
      for (let side = 0; side < sides.length; side++) {
        const [dx, dz, n, corners] = sides[side];
        const nx = tx + dx * step, nz = tz + dz * step;
        const other = nx < 0 || nz < 0 || nx >= map.width || nz >= map.depth ? null : groundOf(nx, nz);
        const neighbour = other?.top ?? -1.2;
        if (step === 1 && other) {
          if (neighbour > top + 0.35) edges |= 1 << side;
          else if (Math.abs(neighbour - top) < 0.1) {
            const here = finishes[firstTop], there = ISLES_FINISH_V1[other.kind];
            if ((here === 1 && there === 2) || (here === 2 && there === 1)) edges |= 16 << side;
          }
        }
        if (neighbour >= top) continue;
        const [a, b, c, d] = corners(neighbour);
        quad(a, b, c, d, n, jitter * (dx !== 0 ? 0.78 : 0.88), groundKind);
      }
      if (edges) for (let i = 1; i < 24; i += 4) finishes[firstTop + i] = edges;
    }
  }
  if (!positions.length) return null;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("islesFinish", new Uint8BufferAttribute(finishes, 4));
  // Lava tops light themselves below and inside (uIslesUnder.z); unused on the surface.
  geometry.setAttribute("islesGlow", new Float32BufferAttribute(glows, 1));
  geometry.setAttribute("islesThermal", new Float32BufferAttribute(thermal, 3));
  geometry.setAttribute("islesElectro", new Float32BufferAttribute(electro, 3));
  geometry.setAttribute("islesPredtech", new Float32BufferAttribute(predtech, 3));
  geometry.setAttribute("islesNativeRed", new Float32BufferAttribute(nativeRed, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

function lambert(color: string, uniforms: Uniforms, hot = false, signature?: VisionSignature): MeshLambertMaterial {
  return withCutaway(new MeshLambertMaterial({color}), uniforms, hot, !hot, false, false, signature);
}

/** Simple-volume hunter: legs, torso, head, biomask, dreadlocks, shoulder cannon. */
function buildHunter(uniforms: Uniforms, tint: string): {group: Group; body: Mesh[]; outline: Group} {
  const group = new Group();
  const skin = lambert("#68714a", uniforms, true, {material: "yautja"}), armour = lambert(tint, uniforms, true, {material: "yautja", heat: 0.5}), mask = lambert("#c9c6b6", uniforms, true, {material: "yautja", heat: 0.35});
  const dark = lambert("#2b2a24", uniforms, true);
  const parts: [BufferGeometry, MeshLambertMaterial, number, number, number][] = [
    [new BoxGeometry(0.26, 0.95, 0.3), skin, -0.17, 0.48, 0], [new BoxGeometry(0.26, 0.95, 0.3), skin, 0.17, 0.48, 0],
    [new BoxGeometry(0.72, 0.8, 0.42), armour, 0, 1.35, 0], [new BoxGeometry(0.2, 0.75, 0.24), skin, -0.47, 1.3, 0],
    [new BoxGeometry(0.2, 0.75, 0.24), skin, 0.47, 1.3, 0], [new BoxGeometry(0.38, 0.38, 0.38), skin, 0, 1.95, -0.02],
    [new BoxGeometry(0.34, 0.3, 0.1), mask, 0, 1.97, 0.2], [new BoxGeometry(0.16, 0.12, 0.42), dark, -0.34, 1.86, 0.05],
  ];
  const body: Mesh[] = [];
  for (const [geometry, material, x, y, z] of parts) {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); body.push(mesh);
  }
  for (let i = 0; i < 6; i++) {
    const lock = new Mesh(new BoxGeometry(0.06, 0.5, 0.06), dark);
    lock.position.set(-0.15 + (i % 3) * 0.15, 1.7, -0.2 - Math.floor(i / 3) * 0.06); lock.rotation.x = -0.25; lock.castShadow = true;
    group.add(lock); body.push(lock);
  }
  // Thin outline kept on screen while cloaked (section 4.3).
  const outline = new Group();
  const edge = new MeshBasicMaterial({color: "#7fe3ff", side: BackSide, transparent: true, opacity: 0.85, depthWrite: false});
  for (const mesh of body) {
    const shell = new Mesh(mesh.geometry, edge); shell.position.copy(mesh.position); shell.rotation.copy(mesh.rotation);
    shell.scale.setScalar(1.18); outline.add(shell);
  }
  outline.visible = false;
  group.add(outline);
  return {group, body, outline};
}

function buildHuman(uniforms: Uniforms, vest: string): Group {
  const group = new Group();
  const skin = lambert("#c79a74", uniforms, true), cloth = lambert("#4d5640", uniforms, true), coat = lambert(vest, uniforms, true);
  const gun = lambert("#22221f", uniforms, true);
  const add = (geometry: BufferGeometry, material: MeshLambertMaterial, x: number, y: number, z: number, name?: string) => {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; if (name) mesh.name = name; group.add(mesh);
  };
  add(new BoxGeometry(0.2, 0.8, 0.22), cloth, -0.12, 0.4, 0); add(new BoxGeometry(0.2, 0.8, 0.22), cloth, 0.12, 0.4, 0);
  add(new BoxGeometry(0.5, 0.62, 0.3), coat, 0, 1.12, 0); add(new BoxGeometry(0.26, 0.26, 0.26), skin, 0, 1.58, 0);
  add(new BoxGeometry(0.08, 0.08, 0.8), gun, 0.2, 1.15, 0.35, "gun");
  return group;
}

function buildPlane(uniforms: Uniforms): Group {
  const group = new Group();
  const white = lambert("#e8e2d0", uniforms), yellow = lambert("#d9a531", uniforms), dark = lambert("#2d3330", uniforms);
  const add = (geometry: BufferGeometry, material: MeshLambertMaterial, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh);
  };
  add(new BoxGeometry(1.1, 1.1, 6), white, 0, 1.6, 0); add(new BoxGeometry(11, 0.18, 1.5), yellow, 0, 2.2, 0.4);
  add(new BoxGeometry(3.2, 0.14, 0.9), yellow, 0, 1.9, -2.7); add(new BoxGeometry(0.14, 1.2, 0.9), yellow, 0, 2.5, -2.7);
  add(new BoxGeometry(0.4, 0.4, 5), dark, -1.5, 0.3, 0); add(new BoxGeometry(0.4, 0.4, 5), dark, 1.5, 0.3, 0);
  return group;
}

function buildPrey(uniforms: Uniforms): Group {
  const group = new Group();
  const hide = lambert("#5a4334", uniforms, true), tusk = lambert("#e8dfc8", uniforms, true);
  const body = new Mesh(new BoxGeometry(0.7, 0.6, 1.3), hide); body.position.y = 0.55; body.castShadow = true; group.add(body);
  const head = new Mesh(new BoxGeometry(0.45, 0.42, 0.5), hide); head.position.set(0, 0.6, 0.85); group.add(head);
  const tusks = new Mesh(new BoxGeometry(0.5, 0.06, 0.08), tusk); tusks.position.set(0, 0.48, 1.08); group.add(tusks);
  return group;
}

/** One runtime model: GLB url, height in metres, yaw correction, optional run clip. */
export interface IslesModelSpecV1 { url: string; height?: number; length?: number; yaw?: number; runUrl?: string;
  /** A colour variant of the same model: its texture read as light and dark, recoloured with this tint (the military helicopters). */
  tint?: string;
  /** Small original additions over the model: `militaire` (side pods, a pale band, a tail stripe), `argos` (pods, a dark band). */
  kit?: string }

/** Options of the scene: zone streaming radius (in zones of 32 tiles) and runtime models. `undergroundStartTz`: first tile row
 * of the band of places below and inside (islesArchipelagoGenV1 `surfaceDepth`); with it, the surface north of the band is
 * not drawn while `underground` is set (a place near the top of its slot would show the sea through the dark). */
export interface IslesSceneOptionsV1 {
  streamRadius?: number;
  models?: Record<string, IslesModelSpecV1>;
  undergroundStartTz?: number;
  hunter?: IslesHunterLoadoutV268;
  reducedMotion?:boolean;
  /** The UI supplies the asynchronous native painter; this Three module never loads a React game. */
  loadHunterRenderer?: (kit?:IslesNativeHunterKitV269) => ReturnType<typeof createModularHunterCanvasRenderer>;
}

/** Creates the scene for a map on a canvas. */
export function createIslesSceneV1(canvas: HTMLCanvasElement, map: IslesMapV1, camera: IslesCameraTuningV1, options: IslesSceneOptionsV1 = {}): IslesSceneV1 {
  const renderer = new WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  const renderResources = createIslesRenderResourcesV270(), sharedResources = renderResources.scope();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor("#1d3a40");
  const scene = new Scene();
  const uniforms = createCutawayUniforms();
  const view = new OrthographicCamera(-10, 10, 10, -10, 0.1, camera.distance + 340);
  const firstPersonView = new PerspectiveCamera(75, 1, .06, camera.distance + 340);
  let activeView: OrthographicCamera | PerspectiveCamera = view;
  const hemi = new HemisphereLight("#dfeee6", "#3b4a32", 1.1);
  const sun = new DirectionalLight("#fff1d6", 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160});
  const ambient = new AmbientLight("#ffffff", 0.15);
  scene.add(hemi, sun, sun.target, ambient);
  // Below and inside: a lamp over the hunter, the glow of the lava nearby and the fog. They join the scene at the first
  // descent only (one shader rebuild then); on the surface afterwards they stay, at zero intensity and with a fog that never starts.
  const lamp = new PointLight("#ffe0b0", 0, 24, 1.4), lavaGlow = new PointLight("#ff6a1e", 0, 30, 1.2);
  // Light.dispose owns its shadow targets in the locked Three version. Track the
  // lights themselves, including these two before they ever enter the scene.
  sharedResources.own(lamp, "object"); sharedResources.own(lavaGlow, "object");
  const fog = new Fog("#000000", 1e6, 2e6);
  const accentColor = new Color();
  let undergroundReady = false, capPlane = 0, wasUnderground = false, glowKey = "";
  let glowAt: ReturnType<typeof islesLavaGlowV1> = null;

  const t = map.tileMeters, width = map.width * t, depth = map.depth * t;
  const skyColor = new Color();
  const surfaces = createIslesFpsSurfacesV1(scene, sharedResources, t, skyColor);
  const sea = new Mesh(new PlaneGeometry(Math.min(width, 1200) + 400, Math.min(depth, 1200) + 400), withCutaway(new MeshLambertMaterial({color: "#2a6f86", transparent: true, opacity: 0.72}), uniforms, false, false, false, false, {material: "water"}));
  surfaces.finish(sea.material, "water");
  sea.rotation.x = -Math.PI / 2; sea.position.set(width / 2, -0.06, depth / 2); sea.receiveShadow = true;
  scene.add(sea); sharedResources.tree(scene);

  // Terrain and props are streamed by 32 × 32 zones around the camera target (ISLES_MONDE_LEVEL_DESIGN §11).
  const terrain = withCutaway(new MeshLambertMaterial({vertexColors: true}), uniforms, false, true, false, true);
  const trunkGeometry = new CylinderGeometry(0.22, 0.32, 1, 6), crownGeometry = new DodecahedronGeometry(1, 0);
  const bushGeometry = new DodecahedronGeometry(0.55, 0), crateGeometry = new BoxGeometry(1.6, 1, 1.6);
  const trunkMaterial = lambert("#5b4630", uniforms, false, {material: "vegetation"}), leafMaterial = lambert("#ffffff", uniforms, false, {material: "vegetation"}), crateMaterial = lambert("#8a6a3a", uniforms);
  // Crowns open around a hunter on the ground (§4.1: the camera follows the three levels of Verdant).
  const crownMaterial = withCutaway(new MeshLambertMaterial({color: "#ffffff"}), uniforms, false, true, true, false, {material: "vegetation"});
  surfaces.finish(terrain, "terrain");
  surfaces.finish(trunkMaterial, "bark"); surfaces.finish(leafMaterial, "foliage");
  surfaces.finish(crownMaterial, "foliage"); surfaces.finish(crateMaterial, "crate");
  const matrix = new Matrix4(), q = new Quaternion(), s = new Vector3(), p = new Vector3(), up = new Vector3(0, 1, 0);
  const pineColors = [new Color("#1f4a3a"), new Color("#28584a")], palmColor = new Color("#5f9a52");
  const cactusColor = new Color("#4f7f4a"), burntColor = new Color("#2a2420"), reedColor = new Color("#9aa35a"), cropColor = new Color("#c2b04e");
  const crownColors = [new Color("#2f5d2a"), new Color("#3b6e30"), new Color("#28502a")], bushColors = [new Color("#4c7a37"), new Color("#3e6a30")];
  const unitBox = new BoxGeometry(1, 1, 1), unitCylinder = new CylinderGeometry(0.5, 0.5, 1, 8), unitCone = new ConeGeometry(0.5, 1, 6), unitRock = new DodecahedronGeometry(0.5, 0);
  for (const geometry of [trunkGeometry, crownGeometry, bushGeometry, crateGeometry, unitBox, unitCylinder, unitCone, unitRock]) sharedResources.own(geometry, "geometry");
  for (const material of [terrain, trunkMaterial, leafMaterial, crateMaterial, crownMaterial]) sharedResources.material(material);
  const propMaterials = new Map<string, MeshLambertMaterial>();
  const propMaterialFor = (kind: string) => {
    if (!propMaterials.has(kind)) {
      const material = lambert("#ffffff", uniforms, false, islesTileVisionSignatureV268(kind));
      propMaterials.set(kind, sharedResources.material(surfaces.finish(material, kind === "logs" ? "bark" : "metal")));
    }
    return propMaterials.get(kind)!;
  };
  interface ZoneV1 { objects: Mesh[]; triangles: number; instances: number; lod: 0 | 1; loadedTriangles: number; lights: Mesh[]; beams: Mesh[]; resources: IslesResourceScopeV270 }
  // Night: lit windows, lamp heads and lighthouse beams, shown when the night factor passes `lightsOn`.
  const windowMaterial = new MeshBasicMaterial({color: NIGHT.windowColor}), lampMaterial = new MeshBasicMaterial({color: NIGHT.lampColor});
  // Soft-edged pool: a radial alpha falloff (generated, no file) on the disc, bright under the lamp and fading to nothing.
  const poolSize = 64, poolPixels = new Uint8Array(poolSize * poolSize * 4);
  for (let py = 0; py < poolSize; py += 1) for (let px = 0; px < poolSize; px += 1) {
    const r = Math.hypot(px + 0.5 - poolSize / 2, py + 0.5 - poolSize / 2) / (poolSize / 2), a = Math.max(0, 1 - r) ** 1.8;
    poolPixels.set([255, 255, 255, Math.round(255 * a)], (py * poolSize + px) * 4);
  }
  const poolTexture = new DataTexture(poolPixels, poolSize, poolSize, RGBAFormat); poolTexture.needsUpdate = true;
  const poolMaterial = new MeshBasicMaterial({color: NIGHT.lampColor, map: poolTexture, transparent: true, opacity: NIGHT.poolOpacity, depthWrite: false, blending: AdditiveBlending});
  const beamMaterial = new MeshBasicMaterial({color: NIGHT.beamColor, transparent: true, opacity: 0.3, depthWrite: false, blending: AdditiveBlending, side: DoubleSide});
  const windowGeometry = new BoxGeometry(1, 1, 1), lampGeometry = new OctahedronGeometry(0.45, 0), poolGeometry = new CylinderGeometry(NIGHT.poolRadius, NIGHT.poolRadius, 0.05, 12, 1, false);
  const beamGeometry = new ConeGeometry(9, NIGHT.beamLength, 12, 1, true); beamGeometry.rotateZ(Math.PI / 2); beamGeometry.translate(NIGHT.beamLength / 2, 0, 0);
  const farCrownGeometry = new OctahedronGeometry(1, LOD.crownDetail);
  let lightsShown = false;
  for (const geometry of [windowGeometry, lampGeometry, poolGeometry, beamGeometry, farCrownGeometry]) sharedResources.own(geometry, "geometry");
  for (const material of [windowMaterial, lampMaterial, poolMaterial, beamMaterial]) sharedResources.material(material);
  const loaded = new Map<string, ZoneV1>();
  const zoneCountX = Math.ceil(map.width / ISLES_ZONE_TILES_V1), zoneCountZ = Math.ceil(map.depth / ISLES_ZONE_TILES_V1);
  const streamRadius = options.streamRadius ?? 3;

  function buildZone(zx: number, zz: number, lod: 0 | 1 = 0): ZoneV1 {
    const x0 = zx * ISLES_ZONE_TILES_V1, z0 = zz * ISLES_ZONE_TILES_V1, far = lod === 1;
    const zone: ZoneV1 = {objects: [], triangles: 0, instances: 0, lod, loadedTriangles: 0, lights: [], beams: [], resources: renderResources.scope()};
    const geometry = buildZoneGeometry(map, x0, z0, far ? LOD.terrainStep : 1);
    if (geometry) {
      const mesh = new Mesh(geometry, terrain); mesh.castShadow = !far; mesh.receiveShadow = true; mesh.name = "zone-" + x0 + "-" + z0;
      zone.objects.push(mesh); zone.triangles = geometry.getAttribute("position").count / 3;
    }
    const cells: Record<"tree" | "bush" | "crate", [number, number][]> = {tree: [], bush: [], crate: []};
    for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
      const kind = kindAtV1(map, tx, tz);
      if (isTreeKindV1(kind)) cells.tree.push([tx, tz]); else if (isShrubKindV1(kind)) cells.bush.push([tx, tz]); else if (kind === "crate") cells.crate.push([tx, tz]);
    }
    const instance = (shape: BufferGeometry, material: MeshLambertMaterial, list: [number, number][],
      place: (tx: number, tz: number) => [number, number, number, number, number, number, number], tint?: (tx: number, tz: number) => Color) => {
      if (!list.length) return;
      const mesh = new InstancedMesh(shape, material, list.length);
      list.forEach(([tx, tz], i) => {
        const [x, y, z, sx, sy, sz, rot] = place(tx, tz);
        p.set(x, y, z); s.set(sx, sy, sz); q.setFromAxisAngle(up, rot); matrix.compose(p, q, s); mesh.setMatrixAt(i, matrix);
        if (tint) mesh.setColorAt(i, tint(tx, tz));
      });
      mesh.castShadow = !far; mesh.receiveShadow = true; zone.objects.push(mesh); zone.instances += list.length;
      zone.loadedTriangles += list.length * triangleCount(shape);
    };
    const triangleCount = (shape: BufferGeometry) => (shape.index ? shape.index.count : shape.getAttribute("position").count) / 3;
    const base = (tx: number, tz: number) => groundOfV1(map, tx, tz).top;
    const tall = (tx: number, tz: number) => heightAtV1(map, tx, tz) - base(tx, tz);
    if (!far) instance(trunkGeometry, trunkMaterial, cells.tree, (tx, tz) => [(tx + .5) * t, base(tx, tz) + tall(tx, tz) * 0.3, (tz + .5) * t, 1, tall(tx, tz) * 0.6, 1, 0]);
    instance(far ? farCrownGeometry : crownGeometry, crownMaterial, cells.tree, (tx, tz) => {
      const kind = kindAtV1(map, tx, tz), h = tall(tx, tz);
      // Pines are narrow and tall, palms a small tuft, broadleaves a wide crown.
      // A cactus is a green column, a burnt tree keeps only a stump of crown.
      if (kind === "cactus") return [(tx + .5) * t, base(tx, tz) + h * 0.55, (tz + .5) * t, 0.3, h * 0.5, 0.3, hash(tx, tz) * 6];
      if (kind === "deadtree") return [(tx + .5) * t, base(tx, tz) + h - 0.4, (tz + .5) * t, 0.22, 0.4, 0.22, hash(tx, tz) * 6];
      return kind === "pine" ? [(tx + .5) * t, base(tx, tz) + h - 3, (tz + .5) * t, 0.85, 3, 0.85, hash(tx, tz) * 6]
        : kind === "palm" ? [(tx + .5) * t, base(tx, tz) + h - 0.8, (tz + .5) * t, 1.25, 0.8, 1.25, hash(tx, tz) * 6]
        : [(tx + .5) * t, base(tx, tz) + h - 1.7, (tz + .5) * t, 1.15, 1.7, 1.15, hash(tx, tz) * 6];
    }, (tx, tz) => { const kind = kindAtV1(map, tx, tz); return kind === "cactus" ? cactusColor : kind === "deadtree" ? burntColor : kind === "pine" ? pineColors[Math.floor(hash(tz, tx) * 2)] : kind === "palm" ? palmColor : crownColors[Math.floor(hash(tz, tx) * 3)]; });
    if (!far) instance(bushGeometry, leafMaterial, cells.bush, (tx, tz) => [(tx + .5) * t, base(tx, tz) + 0.35, (tz + .5) * t, 1.3, 0.8, 1.3, hash(tx, tz) * 6],
      (tx, tz) => { const kind = kindAtV1(map, tx, tz); return kind === "reed" ? reedColor : kind === "crop" ? cropColor : bushColors[Math.floor(hash(tz, tx) * 2)]; });
    if (!far) instance(crateGeometry, crateMaterial, cells.crate, (tx, tz) => [(tx + .5) * t, base(tx, tz) + 0.5, (tz + .5) * t, 1, 1, 1, hash(tx, tz) * 0.6]);
    // Small props of the streamed world (islesPropsV1.ts): one instanced volume per kind and per zone.
    // Night lights of the zone: lamp posts, windows on the faces of tall buildings, the lantern of a lighthouse.
    const lamps: [number, number][] = [], windows: [number, number, number, number, number][] = [], towers: [number, number, number][] = [];
    for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
      const kind = kindAtV1(map, tx, tz);
      if (map.sample && (map.sample(tx, tz) as {prop?: string}).prop === "lamp") lamps.push([tx, tz]);
      // A lighthouse: a pillar standing `lighthouseMinHeight` over the ground four tiles around (a lookout tower stays dark).
      if (kind === "pillar" && heightAtV1(map, tx, tz) - Math.min(...[[4, 0], [-4, 0], [0, 4], [0, -4]].map(([dx, dz]) => base(Math.max(0, Math.min(map.width - 1, tx + dx)), Math.max(0, Math.min(map.depth - 1, tz + dz))))) >= NIGHT.lighthouseMinHeight
        && !towers.some(([ax, az]) => Math.abs(ax - tx) < 6 && Math.abs(az - tz) < 6)) towers.push([tx, tz, heightAtV1(map, tx, tz)]);
      if (kind !== "building" && kind !== "roof") continue;
      // A facade: the face over a lower neighbour (a street, a yard), from the neighbour's ground up to under the roof.
      const top = heightAtV1(map, tx, tz);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = tx + dx, nz = tz + dz;
        if (nx < 0 || nz < 0 || nx >= map.width || nz >= map.depth) continue;
        const low = base(nx, nz);
        if (low >= top - 3) continue;
        for (let y = low + 1.6; y < top - 0.8; y += 3.2) if (hash(tx * 7 + dx + Math.round(y), tz * 5 + dz) < NIGHT.windowShare) windows.push([tx, tz, dx, dz, y]);
      }
    }
    const lit = (shape: BufferGeometry, material: MeshBasicMaterial, count: number, place: (i: number) => void) => {
      if (!count) return;
      const mesh = new InstancedMesh(shape, material, count);
      for (let i = 0; i < count; i++) { place(i); mesh.setMatrixAt(i, matrix); }
      mesh.visible = lightsShown; mesh.frustumCulled = false; zone.lights.push(mesh); zone.objects.push(mesh);
      zone.loadedTriangles += count * triangleCount(shape);
    };
    lit(windowGeometry, windowMaterial, windows.length, i => {
      const [tx, tz, dx, dz, y] = windows[i];
      p.set((tx + .5 + dx * .52) * t, y, (tz + .5 + dz * .52) * t); q.setFromAxisAngle(up, dx ? Math.PI / 2 : 0); s.set(1.1, 1.3, 0.08); matrix.compose(p, q, s);
    });
    lit(lampGeometry, lampMaterial, lamps.length, i => { const [tx, tz] = lamps[i]; p.set((tx + .5) * t, base(tx, tz) + 6.1, (tz + .5) * t); q.identity(); s.set(1, 1, 1); matrix.compose(p, q, s); });
    lit(poolGeometry, poolMaterial, lamps.length, i => { const [tx, tz] = lamps[i]; p.set((tx + .5) * t, base(tx, tz) + 0.06, (tz + .5) * t); q.identity(); s.set(1, 1, 1); matrix.compose(p, q, s); });
    for (const [tx, tz, top] of towers) {
      const beam = new Mesh(beamGeometry, beamMaterial); beam.position.set((tx + .5) * t, top - 1.5, (tz + .5) * t); beam.visible = lightsShown;
      const lantern = new Mesh(lampGeometry, lampMaterial); lantern.position.copy(beam.position); lantern.scale.setScalar(3); lantern.visible = lightsShown;
      zone.beams.push(beam); zone.lights.push(lantern); zone.objects.push(beam, lantern);
    }
    if (map.sample && !far) {
      const props = new Map<string, [number, number][]>();
      for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
        const prop = (map.sample(tx, tz) as {prop?: string}).prop;
        if (prop && PROP_SHAPES[prop]) { const list = props.get(prop) ?? []; list.push([tx, tz]); props.set(prop, list); }
      }
      for (const [prop, list] of props) {
        const shape = PROP_SHAPES[prop], geometry = shape.shape === "box" ? unitBox : shape.shape === "cylinder" ? unitCylinder : shape.shape === "cone" ? unitCone : unitRock;
        const [sx, sy, sz] = shape.size, colors = shape.colors.map(c => new Color(c));
        instance(geometry, propMaterialFor(prop), list, (tx, tz) => {
          // Cars, benches, containers line up with the streets; barrels, rocks and tents turn freely.
          const angle = shape.align ? Math.round(hash(tx, tz) * 2) * Math.PI / 2 : hash(tx, tz) * Math.PI * 2;
          return [(tx + .5) * t, base(tx, tz) + sy / 2 + (shape.lift ?? 0), (tz + .5) * t, sx, sy, sz, angle];
        }, (tx, tz) => colors[Math.floor(hash(tz, tx) * colors.length)]);
      }
    }
    zone.loadedTriangles += zone.triangles;
    for (const object of zone.objects) { zone.resources.tree(object); scene.add(object); }
    return zone;
  }
  function dropZone(zone: ZoneV1) {
    for (const object of zone.objects) scene.remove(object);
    zone.resources.dispose(); zone.objects.length = 0;
  }
  /** Loads the zones within the radius (nearest first, `budget` per call) and drops the far ones. */
  function stream(x: number, z: number, budget: number) {
    const cx = Math.floor(x / t / ISLES_ZONE_TILES_V1), cz = Math.floor(z / t / ISLES_ZONE_TILES_V1);
    const wanted: [number, number, number, 0 | 1][] = [];
    for (let zz = Math.max(0, cz - streamRadius); zz <= Math.min(zoneCountZ - 1, cz + streamRadius); zz++) {
      for (let zx = Math.max(0, cx - streamRadius); zx <= Math.min(zoneCountX - 1, cx + streamRadius); zx++) {
        // Level of detail by ring (islesZoneLodV1): a zone built at another level is rebuilt, nearest first, within the budget.
        const have = loaded.get(zx + ":" + zz), lod = lodEnabled ? islesZoneLodV1(Math.max(Math.abs(zx - cx), Math.abs(zz - cz)), have?.lod ?? null, LOD) : 0;
        if (!have || have.lod !== lod) wanted.push([zx, zz, Math.hypot(zx - cx, zz - cz), lod]);
      }
    }
    wanted.sort((a, b) => a[2] - b[2]);
    for (const [zx, zz, , lod] of wanted.slice(0, budget)) {
      const old = loaded.get(zx + ":" + zz);
      if (old) dropZone(old);
      loaded.set(zx + ":" + zz, buildZone(zx, zz, lod));
    }
    for (const [key, zone] of loaded) {
      const [zx, zz] = key.split(":").map(Number);
      if (Math.max(Math.abs(zx - cx), Math.abs(zz - cz)) > streamRadius + 1) { dropZone(zone); loaded.delete(key); }
    }
  }
  let streamedOnce = false, lodEnabled = true;

  // Runtime models (Meshy, public/game/isles/models), loaded once and cloned per entity.
  const modelLoading = new LoadingManager(), loader = new GLTFLoader(modelLoading);
  const modelCache = createIslesModelCacheV270<GLTF>(url => loader.loadAsync(url), renderResources);

  /** Tint the already-private spectral clone, keeping its live palette and the
   * entity's ownership instead of retaining a second material in a global cache. */
  function tinted(material: Material, tint: string): Material {
    const color = new Color(tint), before = material.onBeforeCompile, cacheKey = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      shader.uniforms.uIslesTint = {value: color};
      shader.fragmentShader = "uniform vec3 uIslesTint;\n" + shader.fragmentShader.replace("#include <map_fragment>",
        "#include <map_fragment>\n  diffuseColor.rgb = uIslesTint * (0.35 + 1.3 * dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));");
    };
    material.customProgramCacheKey = () => cacheKey + "-tint";
    return material;
  }
  /** Original small additions of a helicopter variant, along the facing (z): side pods, a band, a stripe on the tail. */
  function buildKit(kit: string, length: number): Group {
    const group = new Group(), argos = kit === "argos";
    const pod = lambert(argos ? "#3b3f44" : "#3d4630", uniforms), band = lambert(argos ? "#1d2024" : "#d8d2b8", uniforms);
    for (const side of [-1, 1]) {
      const body = new Mesh(new CylinderGeometry(0.32, 0.32, length * 0.2, 8), pod); body.rotation.x = Math.PI / 2; body.position.set(side * 1.55, 1.15, length * 0.05);
      const arm = new Mesh(new BoxGeometry(1.1, 0.12, 0.5), pod); arm.position.set(side * 1.05, 1.3, length * 0.05);
      group.add(body, arm);
    }
    const stripe = new Mesh(new BoxGeometry(0.5, 0.9, 0.35), band); stripe.position.set(0, 2.4, -length * 0.38); group.add(stripe);
    const belly = new Mesh(new BoxGeometry(2.05, 0.18, length * 0.12), band); belly.position.set(0, 1.9, length * 0.12); group.add(belly);
    group.name = "kit-" + kit;
    return group;
  }
  let modelsReady = 0;
  const modelDimensions=new Map<string,{width:number;height:number;length:number}>();
  /** Puts the model into `fallback` once loaded; the fallback volume is hidden then. */
  function withModel(entity: IslesViewEntityV1, fallback: Group): Slot {
    const object = new Group(); object.add(fallback);
    const slot = ownSlot({object, kind: entity.kind});
    const spec = entity.model ? options.models?.[entity.model] : undefined;
    if (!spec) return slot;
    void modelCache.bind(spec.url, spec.runUrl, slot.resources, (gltf, run) => {
      const model = slot.resources.tree(cloneSkinned(gltf.scene));
      const box = new Box3().setFromObject(gltf.scene);
      const height = Math.max(0.01, box.max.y - box.min.y), length = Math.max(0.01, box.max.x - box.min.x, box.max.z - box.min.z);
      const k = spec.length ? spec.length / length : (spec.height ?? 1.8) / height;
      model.scale.setScalar(k);
      if(entity.model)modelDimensions.set(entity.model,{width:(box.max.x-box.min.x)*k,height:(box.max.y-box.min.y)*k,length:(box.max.z-box.min.z)*k});
      model.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
      const holder = slot.resources.own(new Group(), "object"); holder.rotation.y = spec.yaw ?? 0; holder.add(model);
      model.traverse(object => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        const swap = (material: Material) => {
          const signature = islesEntityVisionSignatureV268(entity);
          const living = ["npc", "animal", "human", "prey", "yautja"].includes(entity.kind);
          const spectral = slot.resources.material(withCutaway(material.clone(), uniforms, living, !living, false, false, signature));
          return spec.tint ? tinted(spectral, spec.tint) : spectral;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      });
      fallback.visible = false;
      slot.object.add(holder);
      if (spec.kit) slot.object.add(slot.resources.tree(buildKit(spec.kit, spec.length ?? 13)));
      const clips: AnimationClip[] = gltf.animations ?? [];
      if (clips.length) {
        slot.mixer = new AnimationMixer(model);
        slot.walk = slot.mixer.clipAction(clips[0]); slot.walk.setLoop(LoopRepeat, Infinity).play();
        const runClip = run?.animations?.[0];
        if (runClip) { slot.run = slot.mixer.clipAction(runClip); slot.run.setLoop(LoopRepeat, Infinity).play(); slot.run.weight = 0; }
      }
      modelsReady++;
    });
    return slot;
  }

  // Native modular canvases share the depth/material pipeline. Each hunter owns its
  // painter and effect uniforms; the background refraction target is captured once.
  type ModularPainter = Awaited<ReturnType<typeof createModularHunterCanvasRenderer>>;
  let modularPainter: ModularPainter | null = null;
  let hunterTexture: CanvasTexture | null = null;
  let hunterOpticsTexture: CanvasTexture | null = null;
  let hunterMissing = 0;
  const captureSize = new Vector2(1,1);
  const cloakScene = sharedResources.own(new WebGLRenderTarget(1,1,{depthBuffer:true}), "target");
  const createCloakUniforms = () => ({uIslesBackground:{value:cloakScene.texture as Texture|null},uIslesScreen:{value:captureSize},
    uIslesCloak:{value:0},uIslesCloakTime:{value:0},uIslesCloakDistortion:{value:0},uIslesCloakStyle:{value:0},uIslesCloakEdge:{value:new Color("#b0d7ef")},
    uIslesCloakEdgeStrength:{value:0},uIslesOptics:{value:null as Texture|null},uIslesOpticsEnabled:{value:0}});
  const nativeTexture=(canvas:HTMLCanvasElement)=>{
    const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.minFilter=LinearFilter;texture.generateMipmaps=false;return texture;
  };
  if(options.loadHunterRenderer) void options.loadHunterRenderer().then(painter=>{
    if(disposed){painter.dispose();return;}modularPainter=sharedResources.own(painter);hunterMissing=painter.missingAssets.length;
    hunterTexture=sharedResources.texture(nativeTexture(painter.canvas));
    if(painter.maskOpticsCanvas)hunterOpticsTexture=sharedResources.texture(nativeTexture(painter.maskOpticsCanvas));
  }).catch(()=>{hunterMissing=-1;});
  const attachNative = (slot:Slot,painter:ModularPainter,texture:CanvasTexture,opticsTexture?:CanvasTexture|null) => {
    const cloakUniforms=slot.cloak=createCloakUniforms();
    cloakUniforms.uIslesOptics.value=opticsTexture??null;slot.opticsTexture=opticsTexture??undefined;
    const material=withCutaway(new MeshBasicMaterial({map:texture,transparent:true,alphaTest:.02,side:DoubleSide}),uniforms,
      slot.kind!=="biomask",slot.kind==="biomask",false,false,slot.kind==="biomask"?{material:"metal",heat:.08,electrical:0,predtech:0}:{material:"yautja"},true);
    const compile=material.onBeforeCompile;
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);Object.assign(shader.uniforms,cloakUniforms);
      shader.fragmentShader="uniform sampler2D uIslesBackground; uniform vec2 uIslesScreen; uniform float uIslesCloak; uniform float uIslesCloakTime; uniform float uIslesCloakDistortion; uniform float uIslesCloakStyle; uniform vec3 uIslesCloakEdge; uniform float uIslesCloakEdgeStrength; uniform sampler2D uIslesOptics; uniform float uIslesOpticsEnabled;\n"+shader.fragmentShader.replace("#include <tonemapping_fragment>",`
if(uIslesCloak>0.001 && uIslesVision<0.5){
  // Canvas source coordinates: every profile uses the same authored coverage as the hunt.
  vec2 local=vec2(vMapUv.x,1.0-vMapUv.y);
  float threshold=clamp(local.y+0.07*sin(local.x*10.0+local.y*8.0),0.0,1.0);
  if(uIslesCloakStyle<0.5)threshold=clamp(length(vec2((local.x-0.5)*1.3,(local.y-0.46)*1.65)),0.0,1.0);
  if(uIslesCloakStyle>1.5&&uIslesCloakStyle<2.5){uvec2 cell=uvec2(floor(local*vec2(11.0,19.0)));uint hash=((cell.x+17u)*73856093u)^((cell.y+53u)*19349663u);threshold=0.7*local.y+0.3*(float(hash)/4294967296.0);}
  if(uIslesCloakStyle>2.5)threshold=clamp(local.y+0.075*sin(local.x*17.0),0.0,1.0);
  float field=uIslesCloak>0.999?1.0:smoothstep(threshold-0.12,threshold+0.12,uIslesCloak);
  vec2 distortion=vec2(sin(local.y*35.0+uIslesCloakTime*8.0),cos(local.x*27.0-uIslesCloakTime*6.0))*uIslesCloakDistortion/uIslesScreen;
  vec2 screenUV=clamp(gl_FragCoord.xy/uIslesScreen+distortion,vec2(0.001),vec2(0.999));
  vec3 background=texture2D(uIslesBackground,screenUV).rgb;
  float edge=(1.0-abs(field*2.0-1.0))*uIslesCloakEdgeStrength;
  gl_FragColor.rgb=mix(gl_FragColor.rgb,background,field*0.97)+uIslesCloakEdge*edge;
  // Restore light from registered lenses, not the opaque mask. The regular body
  // texture already supplies this emission outside the camouflaged fraction.
  if(uIslesOpticsEnabled>0.5){vec4 optics=texture2D(uIslesOptics,vMapUv);gl_FragColor.rgb+=optics.rgb*optics.a*field*0.97;}
}
#include <tonemapping_fragment>`);
    };
    material.customProgramCacheKey=()=>"isles-native-hunter-spectral-cloak-optics-v271";
    const height=3.2,mesh=new Mesh(new PlaneGeometry(height*painter.canvas.width/painter.canvas.height,height),material);
    mesh.position.y=(painter.footAnchor.y-.5)*height;mesh.castShadow=false;mesh.name="native-modular-hunter";
    for(const child of slot.object.children)child.visible=false;
    slot.attachmentResources = renderResources.scope(); slot.attachmentResources.tree(mesh);
    if(opticsTexture)slot.attachmentResources.texture(opticsTexture);
    slot.object.add(mesh);slot.modular=mesh;
  };

  // Entity pool; the dropped mask uses the same native asset in its own fixed billboard.
  const updatePatrol = createIslesFpsPatrolsV1(sharedResources, (material, entity) =>
    withCutaway(material, uniforms, true, false, false, false, islesEntityVisionSignatureV268(entity)));
  interface Slot { patrol?: IslesFpsPatrolV1; resources:IslesResourceScopeV270; attachmentResources?:IslesResourceScopeV270; id?:string; kitKey?:string; frame?:ModularHunterCanvasFrame; cloak?:ReturnType<typeof createCloakUniforms>; painter?:ModularPainter; maskPainter?:ModularPainter; maskCanvas?:HTMLCanvasElement; maskRenderKey?:string; texture?:CanvasTexture; opticsTexture?:CanvasTexture; houndSprite?:Mesh; houndNativeFacing?:number; removed?:boolean; modular?:Mesh; object: Object3D; kind: IslesViewEntityV1["kind"]; hunter?: ReturnType<typeof buildHunter>; mixer?: AnimationMixer; walk?: AnimationAction; run?: AnimationAction; lights?: Group; weaponEffectV284?:ReturnType<typeof createIslesWeaponEffectMeshV284> }
  let disposed = false, lastSeconds = 0;
  const pool = new Map<string, Slot>();
  const ownSlot = (slot: Omit<Slot, "resources">): Slot => {
    const resources = renderResources.scope(); resources.tree(slot.object); return {...slot, resources};
  };
  const cloakMaterial = new MeshBasicMaterial({color: "#7fe3ff", transparent: true, opacity: 0.12, depthWrite: false, side: DoubleSide});
  const original = new WeakMap<Mesh, Material | Material[]>();
  const pieceMaterial = new MeshBasicMaterial({color: "#ffb547"});
  const beaconMaterial = new MeshBasicMaterial({color: "#ff5a3c", transparent: true, opacity: 0.35, depthWrite: false});
  const headMaterial = new MeshBasicMaterial({color: NIGHT.headlightColor}), tailMaterial = new MeshBasicMaterial({color: NIGHT.taillightColor});
  const throwMaterial = new MeshBasicMaterial({color: NIGHT.headlightColor, transparent: true, opacity: 0.18, depthWrite: false, blending: AdditiveBlending, side: DoubleSide});
  const searchMaterial = new MeshBasicMaterial({color: NIGHT.searchlightColor, transparent: true, opacity: 0.16, depthWrite: false, blending: AdditiveBlending, side: DoubleSide});
  /** Lights of a vehicle by night: headlights, tail lights and their throw on the road; a helicopter carries a searchlight. */
  function buildVehicleLights(model: string, length: number, width: number, height: number): Group {
    const group = new Group(); group.name = "lights";
    if (model.startsWith("helicoptere")) {
      const cone = new Mesh(new ConeGeometry(6, 22, 14, 1, true), searchMaterial); cone.position.set(0, -10, length * 0.25); group.add(cone);
      const lamp = new Mesh(new OctahedronGeometry(0.4, 0), headMaterial); lamp.position.set(0, 0.6, length * 0.3); group.add(lamp);
      return group;
    }
    for (const side of [-1, 1]) {
      const head = new Mesh(new BoxGeometry(0.4, 0.25, 0.1), headMaterial); head.position.set(side * width * 0.32, height * 0.32, length / 2 + 0.05);
      const tail = new Mesh(new BoxGeometry(0.35, 0.2, 0.1), tailMaterial); tail.position.set(side * width * 0.34, height * 0.34, -length / 2 - 0.05);
      group.add(head, tail);
    }
    const throwOf = new Mesh(new PlaneGeometry(width * 1.4, 12), throwMaterial); throwOf.rotation.x = -Math.PI / 2; throwOf.position.set(0, 0.08, length / 2 + 6); group.add(throwOf);
    return group;
  }

  for (const material of [cloakMaterial, pieceMaterial, beaconMaterial, headMaterial, tailMaterial, throwMaterial, searchMaterial]) sharedResources.material(material);
  // Two admitted partners and seven peers own the asset banks. Up to eight
  // ground masks have small private canvases copied from those banks (or the
  // local painter); a dropped piece never requests another native decoder.
  const nativePool=createIslesNativePoolV269<ModularPainter>(9);
  const detachNative=(slot:Slot)=>{
    if(slot.modular)slot.object.remove(slot.modular);
    slot.attachmentResources?.dispose();slot.attachmentResources=undefined;
    slot.texture=undefined;slot.opticsTexture=undefined;slot.modular=undefined;slot.painter=undefined;slot.cloak=undefined;
    if(slot.maskCanvas){slot.maskCanvas.width=1;slot.maskCanvas.height=1;}
    slot.maskCanvas=undefined;slot.maskPainter=undefined;slot.maskRenderKey=undefined;
    for(const child of slot.object.children)child.visible=child!==slot.hunter?.outline;
  };
  const attachPartner=(slot:Slot,entity:IslesViewEntityV1)=>{
    if(!options.loadHunterRenderer||!entity.hunterKit)return;
    const key=entity.hunterKitKey??entity.id;
    const painter=nativePool.ensure(entity.id,key,()=>options.loadHunterRenderer!(entity.hunterKit));
    if(slot.painter!==painter&&slot.modular)detachNative(slot);
    slot.kitKey=key;
    if(!painter||slot.painter===painter)return;
    slot.painter=painter;slot.texture=nativeTexture(painter.canvas);
    attachNative(slot,painter,slot.texture,painter.maskOpticsCanvas?nativeTexture(painter.maskOpticsCanvas):null);
  };
  const renderGroundMask=(slot:Slot,entity:IslesViewEntityV1,owners:ReadonlyMap<string,IslesViewEntityV1>,vision:VisionRenderMode,yaw:number)=>{
    const ownerId=entity.biomaskOwnerId??(entity.id==="local-biomask"?"me":null),owner=ownerId?owners.get(ownerId):null;
    const painter=ownerId==="me"?modularPainter:ownerId?pool.get(ownerId)?.painter:null;
    if(!owner||!painter||!entity.hunterFrame||entity.hunterKitKey!==owner.hunterKitKey){if(slot.modular)detachNative(slot);return;}
    if(slot.maskPainter!==painter){
      if(slot.modular)detachNative(slot);
      const target=document.createElement("canvas");target.width=painter.canvas.width;target.height=painter.canvas.height;
      slot.maskCanvas=target;slot.maskPainter=painter;slot.texture=nativeTexture(target);slot.kitKey=entity.hunterKitKey;
      attachNative(slot,painter,slot.texture,null);
    }
    const frame={...entity.hunterFrame,visionMode:vision};
    // The object is still when its owner turns or walks. Only its actual state,
    // exact appearance or observer palette can require repainting this copy.
    const key=JSON.stringify([frame.biomaskV1,vision]);
    if(slot.maskRenderKey!==key&&painter.renderBiomaskObjectV3(frame,slot.maskCanvas!)){
      slot.maskRenderKey=key;slot.texture!.needsUpdate=true;
    }
    slot.frame=entity.hunterFrame;slot.object.rotation.set(0,yaw,0);
    if(slot.modular)setIslesMaterialSignature(slot.modular.material as Material,islesEntityVisionSignatureV268(entity));
  };
  const attachHound=(slot:Slot,entity:IslesViewEntityV1)=>{
    if(!entity.houndKit)return;
    const entry=houndCatalogueEntryV147(entity.houndKit.catalogueId),img=new Image();img.src=entry?.imagePath??FIELD_HOUND_SPRITE_V147;
    void img.decode().then(()=>{
      if(disposed||slot.removed)return;
      let canvas=entity.houndKit?.appearance?renderAnimalAppearance(img,entity.houndKit.appearance,entry??undefined):null;
      if(!canvas){canvas=document.createElement("canvas");const [left,top,right,bottom]=entry?.alphaBounds??[0,0,img.naturalWidth,img.naturalHeight];
        canvas.width=Math.max(1,right-left);canvas.height=Math.max(1,bottom-top);canvas.getContext("2d")?.drawImage(img,left,top,right-left,bottom-top,0,0,canvas.width,canvas.height);}
      slot.texture=new CanvasTexture(canvas);slot.texture.colorSpace=SRGBColorSpace;slot.texture.minFilter=LinearFilter;slot.texture.generateMipmaps=false;
      const material=withCutaway(new MeshBasicMaterial({map:slot.texture,transparent:true,alphaTest:.02,side:DoubleSide}),uniforms,true,false,false,false,{material:"fauna"});
      const height=1.35,mesh=new Mesh(new PlaneGeometry(height*canvas.width/canvas.height,height),material);mesh.position.y=height/2;
      slot.attachmentResources=renderResources.scope();slot.attachmentResources.tree(mesh);
      for(const child of slot.object.children)child.visible=false;slot.object.add(mesh);slot.houndSprite=mesh;slot.houndNativeFacing=entry?.facing==="left"?-1:1;
    }).catch(()=>{/* Keep the animal fallback while the native image is unavailable. */});
  };
  const make = (entity: IslesViewEntityV1): Slot => {
    if (entity.kind === "biomask") return ownSlot({ id: entity.id, object: new Group(), kind: entity.kind });
    if(entity.kind==="equipment-effect"&&entity.weaponEffectV284){
      const resources=renderResources.scope();
      const effect=createIslesWeaponEffectMeshV284(entity.weaponEffectV284,resources,
        (material,signature)=>withCutaway(material,uniforms,false,false,false,false,signature),options.reducedMotion);
      return {resources,object:effect.object,kind:entity.kind,weaponEffectV284:effect};
    }
    if (entity.kind === "yautja") {
      const hunter = buildHunter(uniforms, entity.color ?? (entity.kind === "yautja" ? "#8c7f5a" : "#5a6f8c"));
      return ownSlot({id:entity.id,object:hunter.group,kind:entity.kind,hunter});
    }
    if(entity.kind === "projectile") {
      const group=new Group(),material=withCutaway(new MeshBasicMaterial({color:entity.color??"#7ddcff"}),uniforms,false,false,false,false,entity.signature??{material:"plasma"});
      const shape=new Mesh(new DodecahedronGeometry(entity.size?.[0]??.12,0),material);group.add(shape);return ownSlot({object:group,kind:entity.kind});
    }
    if (entity.kind === "human") {
      const body = buildHuman(uniforms, entity.color ?? "#a8742f");
      if (!islesPatrolTypeV1(entity)) return ownSlot({object: body, kind: entity.kind});
      return ownSlot({object: new Group().add(body), kind: entity.kind, patrol: islesPatrolStateV1(entity, body)});
    }
    if (entity.kind === "prey") return ownSlot({object: buildPrey(uniforms), kind: entity.kind});
    if (entity.kind === "plane") return ownSlot({object: buildPlane(uniforms), kind: entity.kind});
    if (entity.kind === "beacon") {
      const beam = new Mesh(new CylinderGeometry(0.5, 0.5, 30, 8, 1, true), withCutaway(beaconMaterial.clone(),uniforms,false,false,false,false,islesEntityVisionSignatureV268(entity))); beam.position.y = 15;
      const group = new Group(); group.add(beam); return ownSlot({object: group, kind: entity.kind});
    }
    if (entity.kind === "npc") {
      const body = buildHuman(uniforms, entity.color ?? "#6b6b52"), slot = withModel(entity, body);
      // A GLB has an authored facing and animation. Reserve it even while loading.
      if (entity.model && !options.models?.[entity.model] && islesPatrolTypeV1(entity)) slot.patrol = islesPatrolStateV1(entity, body);
      return slot;
    }
    if (entity.kind === "animal"){const slot=withModel(entity,buildPrey(uniforms));if(entity.houndKit)attachHound(slot,entity);return slot;}
    if (entity.kind === "decor") {
      // A simple volume: `size` (length along the facing, width, height) and `color` when given (the props of the cordon).
      const [length, width, height] = entity.size ?? [1.2, 2, 1];
      const stand = new Group(); const block = new Mesh(new BoxGeometry(width, height, length), lambert(entity.color ?? "#9a9078", uniforms)); block.position.y = height / 2;
      block.castShadow = !!entity.size; stand.add(block);
      return withModel(entity, stand);
    }
    if (entity.kind === "vehicle") {
      // A hull, a darker band of windows and a lighter roof: readable from above until the model loads.
      const [length, width, height] = entity.size ?? [8, 2.5, 3], group = new Group();
      const hull = new Mesh(new BoxGeometry(width, height * 0.72, length), lambert(entity.color ?? "#8d949c", uniforms)); hull.position.y = height * 0.36; hull.castShadow = true; group.add(hull);
      const band = new Mesh(new BoxGeometry(width * 1.02, height * 0.2, length * 0.94), lambert("#1f2a33", uniforms)); band.position.y = height * 0.72; group.add(band);
      const roof = new Mesh(new BoxGeometry(width * 0.96, height * 0.12, length * 0.98), lambert("#d9dde0", uniforms)); roof.position.y = height * 0.94; group.add(roof);
      const slot = withModel(entity, group);
      slot.lights = slot.resources.tree(buildVehicleLights(entity.model ?? "", length, width, height));
      slot.lights.visible = lightsShown; slot.object.add(slot.lights);
      return slot;
    }
    if (entity.kind === "marker") {
      const group = new Group();
      const glow = withCutaway(new MeshBasicMaterial({color: entity.color ?? "#7fe3ff", transparent: true, opacity: 0.85}),uniforms,false,false,false,false,{material:"technology",predtech:1});
      const glyph = new Mesh(new ConeGeometry(0.35, 0.8, 3), glow); glyph.position.y = 1.4; glyph.rotation.x = Math.PI; group.add(glyph);
      const ring = new Mesh(new CylinderGeometry(0.9, 0.9, 0.05, 16, 1, true), glow); ring.position.y = 0.1; group.add(ring);
      return ownSlot({object: group, kind: entity.kind});
    }
    const group = new Group();
    const material=withCutaway(pieceMaterial.clone(),uniforms,false,false,false,false,islesEntityVisionSignatureV268(entity));
    const box = new Mesh(new BoxGeometry(0.5, 0.35, 0.4), material); box.position.y = 0.4; group.add(box);
    const marker = new Mesh(new ConeGeometry(0.3, 0.6, 4), material); marker.position.y = 1.6; marker.rotation.x = Math.PI; group.add(marker);
    return ownSlot({object: group, kind: entity.kind});
  };

  // Every slot releases its private resources and its references to shared GLTF
  // assets. An obsolete asynchronous bind sees a closed scope before it can clone.
  const removeSlot=(slot:Slot)=>{
    if(slot.removed)return;
    slot.removed=true;scene.remove(slot.object);
    if(slot.id)nativePool.remove(slot.id);
    if(slot.mixer){slot.mixer.stopAllAction();slot.mixer.uncacheRoot(slot.mixer.getRoot());}
    slot.attachmentResources?.dispose();slot.resources.dispose();slot.object.clear();
    if(slot.maskCanvas){slot.maskCanvas.width=1;slot.maskCanvas.height=1;}
    slot.maskCanvas=undefined;slot.maskPainter=undefined;slot.maskRenderKey=undefined;
    slot.attachmentResources=undefined;slot.texture=undefined;slot.opticsTexture=undefined;slot.houndSprite=undefined;slot.modular=undefined;
    slot.painter=undefined;slot.cloak=undefined;slot.mixer=undefined;slot.walk=undefined;slot.run=undefined;
  };

  /** Light, fog and cut plane below or inside (state.underground), or back to the surface. Runs after the surface lighting. */
  function applyUnderground(state: IslesViewStateV1, horizon: Color) {
    const under = state.underground ?? null, settings = ISLES_UNDERGROUND_LOOK_V1;
    const look = under ? islesUndergroundLookV1(under.kind) : null;
    if (look && !undergroundReady) { scene.add(lamp, lavaGlow); scene.fog = fog; undergroundReady = true; }
    scene.fog = look || state.firstPerson || undergroundReady ? fog : null;
    // No sun below: its shadow map is no longer redrawn once it exists (the samplers need one; the 40 m rock would cast it whole),
    // and the sea is hidden.
    renderer.shadowMap.autoUpdate = !look || !sun.shadow.map;
    sea.visible = !look;
    // On the surface the fill lights drift to a deep moonlit blue by night, so the scene reads blue-black instead of grey.
    const nf = state.nightFactor ?? (state.night ? 1 : 0);
    if (look) hemi.color.set(look.hemiSky); else hemi.color.set("#dfeee6").lerp(nightTint.set(NIGHT.hemiSkyNight), nf);
    if (look) hemi.groundColor.set(look.hemiGround); else hemi.groundColor.set("#3b4a32").lerp(nightTint.set(NIGHT.hemiGroundNight), nf);
    if (look) ambient.color.set(look.ambient); else ambient.color.set("#ffffff").lerp(nightTint.set(NIGHT.ambientNight), nf);
    ambient.intensity = look ? look.ambientIntensity : 0.15 + (NIGHT.ambientNightIntensity - 0.15) * nf;
    if (!under || !look) {
      lamp.intensity = 0; lavaGlow.intensity = 0; fog.near = 1e6; fog.far = 2e6;
      if (state.firstPerson) {
        // The native streamed terrain stays opaque; only its distant edge fades into the existing sky.
        const distance = Math.max(ISLES_ZONE_TILES_V1 * t, streamRadius * ISLES_ZONE_TILES_V1 * t);
        fog.color.copy(horizon); fog.near = Math.max(24, distance * .4); fog.far = Math.max(fog.near + 24, distance * .85);
      }
      uniforms.uIslesUnder.value = [0, 0, 0, 0]; uniforms.uIslesAccent.value = [0, 0, 0, 0];
      wasUnderground = false; glowKey = ""; glowAt = null;
      return;
    }
    hemi.intensity = look.hemi; sun.intensity = 0;
    renderer.setClearColor(look.sky);
    fog.color.set(look.fog);
    const fogOffset = state.firstPerson ? 0 : camera.distance, fogScale = state.firstPerson ? 8 : state.zoomHalfHeight;
    fog.near = fogOffset + look.fogNear * fogScale;
    fog.far = fogOffset + look.fogFar * fogScale;
    lamp.color.set(look.lamp); lamp.intensity = look.lampIntensity; lamp.distance = look.lampDistance; lamp.decay = look.lampDecay;
    lamp.position.set(state.feet.x, state.feet.y + settings.lampLift, state.feet.z);
    const target = islesUndergroundCapV1(under.floor, state.feet.y, settings);
    capPlane = wasUnderground ? islesEaseTowardsV1(capPlane, target, settings.capEaseRate, Math.min(0.1, state.seconds - lastSeconds)) : target;
    wasUnderground = true;
    uniforms.uIslesUnder.value = [1, capPlane, look.lavaEmissive, (options.undergroundStartTz ?? 0) * t];
    (uniforms.uIslesUnderCap.value as Color).set(look.cap);
    const accent = accentColor.set(look.accent), pattern = look.accentPattern === "seams" ? 1 : look.accentPattern === "spots" ? 2 : 0;
    uniforms.uIslesAccent.value = [accent.r * look.accentIntensity, accent.g * look.accentIntensity, accent.b * look.accentIntensity, look.accentIntensity > 0 ? pattern : 0];
    uniforms.uIslesAccentScale.value = Math.max(0.5, look.accentScale);
    // The glow of the lava nearby: searched again only when the hunter changes tile.
    if (look.glowIntensity > 0) {
      const cx = Math.floor(state.feet.x / t), cz = Math.floor(state.feet.z / t), key = under.kind + ":" + cx + ":" + cz;
      if (key !== glowKey) {
        glowKey = key;
        glowAt = islesLavaGlowV1((tx, tz) => {
          if (map.sample && tx >= 0 && tz >= 0 && tx < map.width && tz < map.depth) return map.sample(tx, tz);
          return {kind: kindAtV1(map, tx, tz), height: heightAtV1(map, tx, tz)};
        }, cx, cz, settings.lavaGlowRadiusTiles);
      }
      lavaGlow.color.set(look.glow);
      lavaGlow.intensity = glowAt ? look.glowIntensity * Math.min(1, glowAt.count / settings.lavaGlowFullTiles) : 0;
      lavaGlow.distance = settings.lavaGlowRadiusTiles * t * 2.5;
      if (glowAt) lavaGlow.position.set(glowAt.x * t, glowAt.y + settings.lavaGlowLift, glowAt.z * t);
    } else { lavaGlow.intensity = 0; glowKey = ""; glowAt = null; }
  }

  let cssWidth = 1, cssHeight = 1, cutEnabled = true;
  const moonColor = new Color(), nightSky = new Color(), nightTint = new Color();
  const toCam = new Vector3(), right = new Vector3(), screenUp = new Vector3();
  const nativeUploadFrustum = new Frustum(), nativeUploadProjection = new Matrix4();

  function uploadNativeTextures() {
    // Canvas uploads can synchronise with preceding GPU work. Complete the
    // visible hunters' uploads together, before terrain/shadows/refraction, so
    // they are not interleaved with those draws in the transparent pass.
    // Keep Three's camera/layer/frustum admission: hidden or off-camera hunters
    // retain their dirty texture until they are actually visible again.
    if (renderer.getContext().isContextLost()) return;
    activeView.updateMatrixWorld();
    nativeUploadFrustum.setFromProjectionMatrix(nativeUploadProjection.multiplyMatrices(activeView.projectionMatrix, activeView.matrixWorldInverse), activeView.coordinateSystem, activeView.reversedDepth);
    for (const [id, slot] of pool) {
      const mesh = slot.modular, texture = id === "me" ? hunterTexture : slot.texture;
      if (!slot.object.visible || !mesh?.visible || !texture || !activeView.layers.test(mesh.layers)) continue;
      slot.object.updateWorldMatrix(true, true);
      if (mesh.frustumCulled && !nativeUploadFrustum.intersectsObject(mesh)) continue;
      renderer.initTexture(texture);
      const optics = slot.cloak?.uIslesOptics.value;
      if (optics) renderer.initTexture(optics);
    }
  }

  function render(state: IslesViewStateV1) {
    if(disposed)return;
    const firstPerson = state.firstPerson ? normalizeIslesFirstPersonV1(state.firstPerson) : null;
    const pitch = firstPerson?.pitch ?? camera.pitchDegrees * Math.PI / 180;
    const sy = Math.sin(state.yaw), cy = Math.cos(state.yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const aspect = cssWidth / cssHeight, half = state.zoomHalfHeight;
    const billboardYaw = firstPerson ? firstPerson.yaw + Math.PI : state.yaw;
    if (firstPerson) {
      const basis = islesFirstPersonBasisV1(firstPerson.yaw, firstPerson.pitch), ray = islesFirstPersonRayV1(state.feet, firstPerson);
      activeView = firstPersonView;
      firstPersonView.aspect = aspect; firstPersonView.fov = firstPerson.fovDegrees; firstPersonView.updateProjectionMatrix();
      firstPersonView.position.set(ray.origin.x, ray.origin.y, ray.origin.z); firstPersonView.up.set(0, 1, 0);
      firstPersonView.lookAt(ray.origin.x + basis.forward.x, ray.origin.y + basis.forward.y, ray.origin.z + basis.forward.z);
      toCam.set(-basis.forward.x, -basis.forward.y, -basis.forward.z);
      right.set(basis.right.x, basis.right.y, basis.right.z); screenUp.set(basis.up.x, basis.up.y, basis.up.z);
    } else {
      activeView = view;
      toCam.set(sy * cp, sp, cy * cp); right.set(cy, 0, -sy); screenUp.set(-sy * sp, cp, -cy * sp);
      Object.assign(view, {left: -half * aspect, right: half * aspect, top: half, bottom: -half});
      view.updateProjectionMatrix();
      view.position.set(state.target.x + toCam.x * camera.distance, state.target.y + toCam.y * camera.distance, state.target.z + toCam.z * camera.distance);
      view.up.set(0, 1, 0); view.lookAt(state.target.x, state.target.y, state.target.z);
    }
    sun.position.set(state.target.x - 30, state.target.y + 60, state.target.z + 20);
    sun.target.position.set(state.target.x, state.target.y, state.target.z);
    (uniforms.uIslesFeet.value as Vector3).set(state.feet.x, state.feet.y, state.feet.z);
    (uniforms.uIslesToCam.value as Vector3).copy(toCam);
    (uniforms.uIslesRight.value as Vector3).copy(right);
    (uniforms.uIslesUp.value as Vector3).copy(screenUp);
    uniforms.uIslesCut.value = [camera.cutawayRadius, camera.cutawayMinDepth, camera.cutawayFeetMargin, cutEnabled && !firstPerson ? 1 : 0];
    uniforms.uIslesUnderCut.value = firstPerson ? 0 : 1;
    uniforms.uIslesPitch.value = [sp, cp];
    const vision = state.vision ?? (state.thermal ? "thermal" : "normal");
    uniforms.uIslesVision.value = ISLES_VISION_INDEX_V268[vision];
    // On the ground the canopy opens in a 14 m circle; on the canopy itself it stays whole.
    uniforms.uIslesCanopy.value = !firstPerson && state.feet.y < 4 ? [14, 3] : [0, 0];
    sea.material.color.set("#2a6f86");
    // Day to night through the twilights: the sun gives way to a pale blue moon, the lights come on past `lightsOn`.
    const nightFactor = state.nightFactor ?? (state.night ? 1 : 0);
    hemi.intensity = 1.1 + (NIGHT.hemiNightIntensity - 1.1) * nightFactor;
    sun.intensity = 1.8 + (NIGHT.moonIntensity - 1.8) * nightFactor;
    sun.color.set("#fff1d6").lerp(moonColor.set(NIGHT.moonColor), nightFactor);
    renderer.setClearColor(skyColor.set(NIGHT.skyDay).lerp(nightSky.set(NIGHT.skyNight), nightFactor));
    const lightsOn = nightFactor >= NIGHT.lightsOn && !state.underground;
    if (lightsOn !== lightsShown) {
      lightsShown = lightsOn;
      for (const zone of loaded.values()) for (const light of zone.lights) light.visible = lightsOn;
      for (const zone of loaded.values()) for (const beam of zone.beams) beam.visible = lightsOn;
      for (const slot of pool.values()) if (slot.lights) slot.lights.visible = lightsOn;
    }
    if (lightsOn) for (const zone of loaded.values()) for (const beam of zone.beams) beam.rotation.y = state.seconds / NIGHT.beamTurnSeconds * Math.PI * 2;
    const horizon = surfaces.enable(!!firstPerson && vision === "normal" && !state.underground, nightFactor);
    applyUnderground(state, horizon);
    stream(state.target.x, state.target.z, streamedOnce ? 4 : Infinity);
    streamedOnce = true;
    sea.position.x = state.target.x; sea.position.z = state.target.z;

    const seen = new Set<string>();
    const nativeOwners=new Map(state.entities.filter(entity=>entity.kind==="yautja").map(entity=>[entity.id,entity]));
    const admittedMasks=new Set(state.entities.filter(entity=>entity.kind==="biomask")
      .sort((a,b)=>Number(b.id==="local-biomask")-Number(a.id==="local-biomask")||a.id.localeCompare(b.id)).slice(0,8).map(entity=>entity.id));
    let remoteNatives=0;
    for (const entity of state.entities) {
      seen.add(entity.id);
      let slot = pool.get(entity.id);
      if (slot && slot.kind !== entity.kind) { removeSlot(slot); pool.delete(entity.id); slot = undefined; }
      if (!slot) { slot = make(entity); pool.set(entity.id, slot); scene.add(slot.object); }
      const object = slot.object;
      object.traverse(node => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) if (material.userData.islesPalette&&!slot.weaponEffectV284) setIslesMaterialSignature(material, islesEntityVisionSignatureV268(entity));
      });
      object.position.set(entity.x, entity.y, entity.z);
      object.rotation.set(0, entity.facing, 0);
      object.scale.setScalar(entity.scale ?? 1);
      if(entity.weaponEffectV284)slot.weaponEffectV284?.update(entity.weaponEffectV284,state.yaw,entity.facing);
      if (slot.mixer) {
        const moving = Boolean(entity.moving), running = Boolean(entity.running);
        if (slot.walk) slot.walk.weight = moving && !(running && slot.run) ? 1 : moving ? 0 : 1;
        if (slot.run) slot.run.weight = moving && running ? 1 : 0;
        slot.mixer.timeScale = moving ? 1 : 0;
        slot.mixer.update(Math.max(0, Math.min(0.1, state.seconds - lastSeconds)));
      }
      if (entity.kind === "piece") object.children[1].position.y = 1.6 + Math.sin(state.seconds * 3) * 0.15;
      if ((entity.kind === "npc" || entity.kind === "animal") && entity.downed) {
        // Bodies lie on their side.
        object.rotation.set(0, entity.facing, Math.PI / 2);
        object.position.y += entity.kind === "npc" ? 0.3 : 0.2;
      }
      if (entity.kind === "human") {
        object.rotation.z = entity.downed ? Math.PI / 2 : 0;
        if (entity.downed) object.position.y += 0.3;
      }
      if (entity.kind === "human" || slot.patrol) {
        const gun = object.getObjectByName("gun");
        if (gun) gun.visible = (entity.kind === "npc" && !firstPerson) || !entity.surrendered;
      }
      if (slot.patrol) updatePatrol(slot.patrol, entity, object, slot.resources, state.seconds,
        firstPerson ? firstPersonView.position : null, billboardYaw);
      if(entity.id==="me"&&slot.hunter&&modularPainter&&hunterTexture&&!slot.modular)attachNative(slot,modularPainter,hunterTexture,hunterOpticsTexture);
      if(entity.kind==="biomask"){
        if(admittedMasks.has(entity.id))renderGroundMask(slot,entity,nativeOwners,vision,state.yaw);
        else if(slot.modular)detachNative(slot);
      }
      else if(entity.id!=="me"&&entity.hunterKit&&(!entity.id.startsWith("remote:")||remoteNatives++<7))attachPartner(slot,entity);
      else if(entity.id!=="me"){nativePool.remove(entity.id);if(slot.painter)detachNative(slot);}
      const painter=entity.id==="me"?modularPainter:slot.painter;
      if(painter&&slot.modular&&entity.hunterFrame){
        painter.render({...entity.hunterFrame,visionMode:vision,mud:entity.signature?.mud,alive:entity.signature?.alive??entity.alive,deadFor:entity.signature?.deadFor??entity.deadFor});(entity.id==="me"?hunterTexture:slot.texture)!.needsUpdate=true;
        const opticsIntensity=painter.maskOpticsIntensity??0;
        slot.frame=entity.hunterFrame;slot.object.rotation.set(0,billboardYaw,entity.downed?Math.PI/2:0);
        setIslesMaterialSignature(slot.modular.material as Material,islesEntityVisionSignatureV268(entity));
        const appearance=entity.hunterKit?.appearance??options.hunter?.appearance;
        const preference=normalizeYautjaEffectsPreferences(appearance?.effectsV267);
        const profile=entity.cloakProfile??(preference.cloakProfile==="auto"?yautjaCloakStyleForMaskV267(appearance?.biomaskId):preference.cloakProfile);
        const effect=sampleYautjaCloakV267({profile,cloaked:!!entity.cloaked,now:state.seconds,changedAt:entity.cloakChangedAt,fromAmount:entity.cloakFromAmount,rupture:entity.cloakRupture,reduceMotion:options.reducedMotion});
        const cloakUniforms=slot.cloak!;
        cloakUniforms.uIslesCloak.value=effect.cloakAmount;cloakUniforms.uIslesCloakDistortion.value=effect.refractionPx;cloakUniforms.uIslesCloakTime.value=state.seconds;
        cloakUniforms.uIslesCloakStyle.value=["classic-1987","surface-2010","upgrade-2018","feral-2022"].indexOf(profile);cloakUniforms.uIslesCloakEdge.value.set(effect.edgeColor);
        cloakUniforms.uIslesCloakEdgeStrength.value=effect.edgePulse;
        // The body texture already contains the lenses outside refraction.
        // Keep the separate sampler unbound until this draw actually uses it:
        // even a disabled sampler causes Three to upload a dirty CanvasTexture.
        // Every sampled image is uploaded, including the first after a vision
        // or camouflage transition, so moving lenses never reuse stale texels.
        const samplesOptics=!!slot.opticsTexture&&opticsIntensity>0&&vision==="normal"&&effect.cloakAmount>.001;
        if(samplesOptics)slot.opticsTexture!.needsUpdate=true;
        cloakUniforms.uIslesOptics.value=samplesOptics?slot.opticsTexture!:null;
        cloakUniforms.uIslesOpticsEnabled.value=samplesOptics?1:0;
      }
      if(slot.houndSprite){slot.object.rotation.set(0,billboardYaw,entity.downed?Math.PI/2:0);slot.houndSprite.scale.x=(Math.sin(entity.facing-billboardYaw)>=0?1:-1)*(slot.houndNativeFacing??1);}
      if (slot.hunter && !slot.modular) {
        const cloaked = Boolean(entity.cloaked);
        for (const mesh of slot.hunter.body) {
          if (!original.has(mesh)) original.set(mesh, mesh.material);
          mesh.material = cloaked ? cloakMaterial : original.get(mesh)!;
          mesh.castShadow = !cloaked;
        }
        slot.hunter.outline.visible = cloaked && entity.kind === "yautja";
      }
      object.visible = (entity.opacity ?? 1) > 0.02 && !(firstPerson && entity.id === "me");
    }
    for (const [id, slot] of pool) if (!seen.has(id)) { removeSlot(slot); pool.delete(id); }
    lastSeconds = state.seconds;
    uploadNativeTextures();
    const refracting=vision==="normal"?[...pool.values()].filter(slot=>slot.object.visible&&slot.modular&&(slot.cloak?.uIslesCloak.value??0)>.001):[];
    const shadowAutoUpdate=renderer.shadowMap.autoUpdate;
    try{
      if(refracting.length){
        // Native planes do not cast shadows. Reuse this image's background
        // shadows only while hiding these groups leaves every caster unchanged.
        // A future visible accessory that casts a shadow keeps both updates.
        let canReuseShadows=true;
        for(const slot of refracting)slot.object.traverseVisible(node=>{if(node.castShadow)canReuseShadows=false;});
        for(const slot of refracting)slot.object.visible=false;
        // Even a disabled sampler cannot remain bound to the active framebuffer.
        // The visible, non-cloaked native hunters still share this shader program.
        for(const slot of pool.values())if(slot.cloak)slot.cloak.uIslesBackground.value=null;
        try{
          renderer.setRenderTarget(cloakScene);renderer.render(scene,activeView);
        }finally{
          renderer.setRenderTarget(null);
          for(const slot of pool.values())if(slot.cloak)slot.cloak.uIslesBackground.value=cloakScene.texture;
          for(const slot of refracting)slot.object.visible=true;
        }
        // Keep explicit needsUpdate requests intact; only the automatic second
        // update is redundant. Never carry this decision into the next image.
        if(canReuseShadows)renderer.shadowMap.autoUpdate=false;
      }
      renderer.render(scene, activeView);
    }finally{
      renderer.shadowMap.autoUpdate=shadowAutoUpdate;
    }
  }

  return {
    render,
    resize(width, height, pixelRatio) {
      if(disposed)return;
      cssWidth = Math.max(1, width); cssHeight = Math.max(1, height);
      renderer.setPixelRatio(Math.min(2, pixelRatio));
      renderer.setSize(cssWidth, cssHeight, false);
      renderer.getDrawingBufferSize(captureSize);cloakScene.setSize(captureSize.x,captureSize.y);
    },
    project(x, y, z) {
      const v = new Vector3(x, y, z).project(activeView);
      return {x: (v.x + 1) / 2 * cssWidth, y: (1 - v.y) / 2 * cssHeight,
        visible: Math.abs(v.x) <= 1.1 && Math.abs(v.y) <= 1.1 && v.z < 1 && (activeView !== firstPersonView || v.z >= -1)};
    },
    setCutaway(enabled) { cutEnabled = enabled; },
    setLod(enabled) { lodEnabled = enabled; },
    modelDimensions(id){return modelDimensions.get(id)??null;},
    stats() {
      let triangles = 0, instances = 0, lodZones = 0, loadedTriangles = 0, nightLights = 0;
      for (const zone of loaded.values()) {
        triangles += zone.triangles; instances += zone.instances; loadedTriangles += zone.loadedTriangles; lodZones += zone.lod;
        for (const light of zone.lights) nightLights += light instanceof InstancedMesh ? light.count : 1;
      }
      return {zones: loaded.size, terrainTriangles: triangles, instances, drawCalls: renderer.info.render.calls, modelsReady,lodZones,loadedTriangles,renderTriangles:renderer.info.render.triangles,nightLights,hunterReady:!!modularPainter,hunterMissing,nativeSupportReady:[...pool.entries()].filter(([id,s])=>id.startsWith("support:")&&!!s.painter).length,
        nativeSupportMissing:[...pool.entries()].reduce((sum,[id,slot])=>sum+(id.startsWith("support:")?(slot.painter?.missingAssets.length??0):0),0),houndReady:[...pool.values()].some(s=>!!s.houndSprite),
        nativeRemoteReady:[...pool.entries()].filter(([id,s])=>id.startsWith("remote:")&&!!s.painter).length,
        nativeRemoteMissing:[...pool.entries()].reduce((sum,[id,slot])=>sum+(id.startsWith("remote:")?(slot.painter?.missingAssets.length??0):0),0),nativePool:nativePool.stats(),resources:renderResources.stats()};
    },
    hunterVisuals(){return [...pool.entries()].filter(([,slot])=>slot.kind==="yautja").map(([id,slot])=>({id,key:slot.kitKey??null,native:!!slot.modular,pose:slot.frame?.pose??null,maskWorn:slot.frame?.maskWorn??null,maskFlashAt:slot.frame?.maskFlashAt??null,crossboltLoaded:slot.frame?.crossboltLoaded??null,aiming:!!slot.frame?.aiming,facing:slot.frame?.facing??1,leapRig:!!slot.frame?.rigFrame,cloaked:slot.cloak?.uIslesCloak.value??0,optics:(id==="me"?modularPainter:slot.painter)?.maskOpticsIntensity??0,opticsTexture:!!slot.opticsTexture,missing:slot.painter?.missingAssets.length??(id==="me"?hunterMissing:0),vocalCue:slot.frame?.vocalReceipt?.cue??null,vocalAge:slot.frame?.vocalReceipt?.time()??null}));},
    nativeHunterCapture(id){const slot=pool.get(id),canvas=slot?.maskCanvas??(id==="me"?modularPainter:slot?.painter)?.canvas;return canvas?.toDataURL("image/png")??null;},
    weaponEffectsV284(){return [...pool.entries()].filter(([,slot])=>!!slot.weaponEffectV284).map(([id,slot])=>({id,ready:slot.weaponEffectV284!.ready,x:slot.object.position.x,y:slot.object.position.y,z:slot.object.position.z}));},
    dispose() {
      if(disposed)return;
      disposed = true;
      for(const slot of pool.values())removeSlot(slot);pool.clear();nativePool.dispose();
      for(const zone of loaded.values())dropZone(zone);loaded.clear();
      modelCache.dispose();modelLoading.abort();modelDimensions.clear();
      renderResources.dispose();propMaterials.clear();scene.clear();
      modularPainter=null;hunterTexture=null;hunterOpticsTexture=null;
      renderer.dispose();
    },
  };
}
