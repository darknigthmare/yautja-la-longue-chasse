/** The Isles V1 · three.js renderer (decision of 21 November 2026: three.js, WebGL2).
 * Terrain columns are merged per 32 × 32 tile zone; trees, bushes and crates are instanced.
 * Every world material shares the cut-away of islesCameraV1.cutawayHidesV1, in GLSL. */
import {
  AnimationMixer, Box3, LoopRepeat, LoadingManager, type AnimationAction, type AnimationClip, type Texture,
  AmbientLight, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DodecahedronGeometry,
  Float32BufferAttribute, Uint8BufferAttribute, Frustum, Group, HemisphereLight, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  Object3D, CircleGeometry, OrthographicCamera, PerspectiveCamera, PCFShadowMap, PlaneGeometry, Quaternion, Scene, Vector3, WebGLRenderer,
  BackSide, DoubleSide, RingGeometry, SphereGeometry, MeshPhongMaterial, type MeshStandardMaterial, DataTexture, RGBAFormat, Fog, Points, PointsMaterial, PointLight, AdditiveBlending, OctahedronGeometry, CanvasTexture, SRGBColorSpace, LinearFilter, WebGLRenderTarget, Vector2,
} from "three";
import {filmIslesColorV1, installIslesFilmV1, islesFilm} from "./islesFilmV1";
import {GLTFLoader, type GLTF} from "three/examples/jsm/loaders/GLTFLoader.js";
import {clone as cloneSkinned} from "three/examples/jsm/utils/SkeletonUtils.js";
import {BODY_ABOVE_CHEST_V1, BODY_BELOW_CHEST_V1, type IslesCameraTuningV1} from "./islesCameraV1";
import {islesFirstPersonBasisV1, islesFirstPersonRayV1, normalizeIslesFirstPersonV1, type IslesFirstPersonViewV1} from "./islesFirstPersonV1";
import {heightAtV1, isDeepWaterV1, isShrubKindV1, isTreeKindV1, kindAtV1, type IslesMapV1, type IslesTileKindV1} from "./islesMapV1";
import { type VisionRenderMode, type VisionSignature } from "../visionMaterials";
import { ISLES_VISION_INDEX_V268, islesEntityVisionSignatureV268, islesTileVisionSignatureV268, islesTerrainVisionColorsV268, islesVisionPaletteV268 } from "./islesVisionV268";
import type { ModularHunterCanvasFrame, createModularHunterCanvasRenderer } from "../HuntCanvas";
import type { IslesHunterLoadoutV268 } from "./islesHunterLoadoutV268";
import {createIslesFpsPatrolsV1, islesPatrolTypeV1, islesPatrolStateV1, type IslesFpsPatrolV1} from "./islesFpsPatrolV1";
import {islesBlendPoseV1, ISLES_NEUTRAL_POSE_V1, ISLES_POSE_TUNING_V1, type IslesBodyPoseV1} from "./islesActorPoseV1";
import {applyIslesBodyPoseV1, forgetIslesLimbsV1} from "./islesPoseRigV1";
import {ISLES_RELIEF_V1, islesReliefV1, type IslesReliefV1} from "./islesReliefV1";
import {outcastLookV1, poseYautjaV1, yautjaDetailV1, yautjaLookV1, yautjaRigV1, yautjaUrlV1, type YautjaRigV1} from "./islesYautjaBodyV1";
import {animalCoatV1, animalDetailV1, animalHasBodyV1, animalRigV1, animalUrlV1, poseAnimalV1, type AnimalRigV1} from "./islesAnimalBodyV1";
import {islesFootworkV1, type IslesFootworkV1} from "./islesFootworkV1";
import {HUMAN_WEAPONS_URL_V1, armHumanV1, humanBodyForV1, humanDetailV1, humanMotionV1, humanRigV1, humanUrlV1, humanWeaponForV1, poseHumanV1, tintHumanV1, type HumanMotionV1, type HumanRigV1} from "./islesHumanBodyV1";
import type {IslesBossAppearanceV1} from "./islesBossAppearanceV1";
import {islesCostumeFinishV1, islesCostumeTextureV1} from "./islesBossSculptV1";
import {createIslesBossRigV1} from "./islesBossRigV1";
import {ISLES_BOSS_TELEGRAPH_V2} from "./islesActorSensesV2";
import {buildIslesDoorV1} from "./islesDoorV1";
import {ISLES_FACADE_STRIDE_V1, islesFacadeFabricV1} from "./islesFacadeV1";
import {createIslesFpsSurfacesV1, ISLES_FINISH_V1} from "./islesFpsSurfaceV1";
import {decorBodyV1, turnDecorPartsV1, type DecorPartV1, decorLevelV1, decorMaterialV1, decorSheetOfV1, decorTintsV1, decorUrlV1, readDecorSheetV1, type DecorSheetV1} from "./islesDecorKitV1";
import type {IslesAntiTilingLevelV1} from "./islesAntiTilingV1";
import {islesPropFacingV1, type IslesPropFacingRulesV1, type IslesPropKindV1} from "./islesPropsV1";
import type {IslesAnimalLookV1, IslesPersonLookV1} from "./islesLivingLookV1";
import {createIslesNativePoolV269} from "./islesNativePoolV269";
import {createIslesWeaponEffectMeshV284} from "./islesWeaponEffectMeshV284";
import type {IslesWeaponEffectV284} from "./islesWeaponFeedbackV284";
import {createIslesModelCacheV270, loadIslesModelV270, createIslesRenderResourcesV270, type IslesResourceScopeV270} from "./islesRenderResourcesV270";
import {createIslesInfestationMeshKitV1, type IslesInfestationMeshInfoV1, type IslesInfestationMeshKitV1} from "./islesInfestationDnaMeshV1";
import {islesInfestationDnaFormV1, ISLES_INFESTATION_DNA_CONTEXT_V1} from "./islesInfestationDnaV1";
import type {IslesInfestationPartV1, IslesInfestationStandardKindV1} from "./islesInfestationDnaShapeV1";
import { measureBiomaskAlphaBoundsV4, type BiomaskBoundsV4 } from "../biomaskGroundContactV4";
import { createIslesGroundMaskSurfaceV5, type IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";

export type IslesNativeHunterKitV269 = Pick<IslesHunterLoadoutV268,"appearance"|"loadout"> & Partial<Pick<IslesHunterLoadoutV268,"gauntletVariantId"|"heavyWearV146">>;
import { sampleYautjaCloakV267, normalizeYautjaEffectsPreferences, yautjaCloakStyleForMaskV267, type YautjaCloakStyleV267, type YautjaCloakRupture } from "../biomaskStealthEffectsV267";
import {houndCatalogueEntryV147,FIELD_HOUND_SPRITE_V147} from "../systems/houndKennelV147";
import {renderAnimalAppearance} from "../animalAppearanceCanvas";
import type {AnimalAppearance} from "../systems/animalAppearance";
import undergroundLook from "../data/islesUndergroundLookV1.json";
import ambientJson from "../data/islesAmbientV1.json";
import natureLook from "../data/islesFpsNatureV1.json";
import {islesFpsLeafMaterialV1, islesFpsNatureGeometryV1, islesFpsNatureLeafyV1, type IslesFpsNatureShapeV1, type IslesFpsWindUniformsV1} from "./islesFpsNatureV1";
import {createIslesFpsFallV1} from "./islesFpsFallV1";
import freeHuntJson from "../data/islesFreeHuntV1.json";
import {createIslesSeaMeshV1, createIslesWaterMapV1, islesSwellV1, ISLES_WATER_V1} from "./islesWaterV1";
import {ISLES_DAYLIGHT_V1, islesDaylightEaseV1, islesDaylightWeatherV1, islesSunV1, type IslesDaylightFallV1, type IslesDaylightInputV1} from "./islesDaylightV1";
import {islesZoneLodV1, type IslesLodRulesV1} from "./islesAmbientV1";
import terrainLook from "../data/islesTerrainLookV1.json";
import natureData from "../data/islesTerrainNatureV1.json";
import archipelagoData from "../data/islesArchipelagoV1.json";
import verticaliteData from "../data/islesVerticaliteV1.json";
import lieuxMondeData from "../data/islesLieuxMondeV1.json";
import {islesLieuxMondeParkingRowV1, type IslesLieuxMondeParkingPlanV1} from "./islesLieuxMondeV1";
import {islesVerticalitePropShapesV1, type IslesVerticaliteV1} from "./islesVerticaliteV1";
import {ISLES_VIE_DRAWN_DEPTH_V1, ISLES_VIE_FLOOR_TILE_V1, ISLES_VIE_SCENE_REACH_V1, islesVieSeaCellV1} from "./islesVieSeaV1";
import type {IslesTerrainSeabedRulesV1} from "./islesTerrainSeabedV1";
import {islesDoorSidesV1, type IslesDoorRulesV1} from "./islesDoorsV1";
import {createIslesBuiltGroupsV1, createIslesSurfaceV1, islesBuiltHashV1, islesGroundDetailUniformV1, isOpenGroundV1, islesBareShareV1, islesCellHashV1, islesCoverCountV1, islesPatchNoiseV1, islesSteepnessV1, type IslesSurfaceV1, type IslesTerrainLookV1} from "./islesTerrainSurfaceV1";

/** Night lights and level of detail (app/game/data/islesAmbientV1.json, decisions of 6 December 2026). */
const NIGHT = ambientJson.night;
const ambientClock = freeHuntJson.clock;
const LOD = ambientJson.lod as IslesLodRulesV1;
/** Inland shallow water stands this far above the sea before it takes its own sheet, drawn this far over its bed (metres). */
const POND_OVER_SEA = 0.5, POND_SHEET = 0.27;
/** Height of the drawn sea at high water (metres). */
const SEA_LEVEL_V1 = -0.06;
/** Doors of the buildings (islesDoorsV1.ts). */
const DOORS = terrainLook.doors as IslesDoorRulesV1;

export const ISLES_ZONE_TILES_V1 = 32;
/** Layout of the marked car parks, the one the archipelago generator reads (islesLieuxMondeV1.json `parkings.plan`). */
const CAR_PARK_PLAN = (lieuxMondeData as unknown as {parkings: {plan: IslesLieuxMondeParkingPlanV1}}).parkings.plan;

/** Something drawn on the map this frame. */
export interface IslesViewEntityV1 {
  id: string;
  kind: "yautja" | "human" | "prey" | "plane" | "piece" | "beacon" | "npc" | "animal" | "decor" | "marker" | "vehicle" | "projectile" | "equipment-effect" | "biomask" | "infestation";
  weaponEffectV284?: IslesWeaponEffectV284;
  /** Rise of a simple decor volume along its facing, in radians (a span of cable climbing to its upper station). */
  pitch?: number;
  /** Mode « Infestation » (islesInfestationPlayV1): a body of the mesh kit (islesInfestationDnaMeshV1), a standard kind or the form
   * inherited from a host (`dna`: DNA id of the host); `host`: a taken host drawn lying down with what it carries. */
  infestation?: {mesh: IslesInfestationStandardKindV1; dna?: string; host?: {person: boolean}; progress?: number; structure?: "coeur" | "nid"; cocoon?: boolean};
  /** A marker seen through foliage and walls (the tracker's pulse on an egg). */
  xray?: boolean;
  /** Length, width and height in metres of a vehicle (its simple volume until a model loads). */
  size?: [number, number, number];
  /** Runtime model id (app/game/data/islesModelsV1.json); the simple volume stands in until it loads. */
  model?: string;
  moving?: boolean;
  running?: boolean;
  /** Extra scale (the legendary jaguar is larger). */
  scale?: number;
  /** Pale scars across the back of an animal (a season legendary, ISLES-FINITIONS-MONDE): colour, count, width as a share of
   * the body width, thickness in metres. Laid on the model once it is loaded, on the simple volume before. */
  scars?: {color: string; count: number; width: number; depth: number};
  x: number; y: number; z: number;
  facing: number;
  cloaked?: boolean;
  /** Live look of Kost or Hale (islesBossAppearanceV1): the costume of the subjective view. Absent: the plain volume in every view. */
  bossAppearance?: IslesBossAppearanceV1;
  /** Body colour for a human role. */
  color?: string;
  /** Coat of an animal: recolours the model it borrows, or its simple volume (islesLivingLookV1). */
  tint?: string;
  /** Simple silhouette of an animal that has no model: bird, serpent, seal, flat or small body. */
  shape?: IslesAnimalLookV1["shape"];
  /** Species whose own sculpted body is drawn (islesAnimalBodyV1), at true size; its simple shape only shows if the file is missing. */
  body?: string;
  /** A Yautja whose body is modelled (islesYautjaV1.json), when the player has not painted one. */
  yautja?: string;
  /** A bird in flight: its wings beat; on the ground they are folded. */
  airborne?: boolean;
  /** Clothes, skin, hair, hat and build of a person drawn as simple volumes. */
  person?: IslesPersonLookV1;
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
  /** Local terrain identity for a measured contact; remote display is not authority. */
  biomaskWorldV5?:string;
  biomaskSessionV5?:number;
  /** Physical pose applied to the static native copy, never baked into alpha. */
  biomaskMotionV6?:{angle:number;lift:number};
  houndKit?:{catalogueId:string|null;appearance?:AnimalAppearance};
  cloakProfile?: YautjaCloakStyleV267;
  cloakChangedAt?: number;
  cloakFromAmount?: number;
  cloakRupture?: YautjaCloakRupture;
  surrendered?: boolean;
  /** 0..1, used to fade out the dead and the far. */
  opacity?: number;
  /** Body pose of a person, an animal or a boss (islesActorPoseV1): eased, then applied by islesPoseRigV1. Absent: the
   * plain upright or lying body. */
  pose?: IslesBodyPoseV1;
  /** 0..1 telegraph of a boss attack about to strike (islesActorSensesV2): a ring on the ground that grows and brightens. */
  telegraph?: number;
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
  /** Colour-blind ramp of the thermal vision: five RGB stops (0–1) flattened, from cold to hot; null or absent: the usual
   * thermal colours. Applied in the shaders to the thermal response only (islesBibleSuiteFeelV1 islesSuiteThermalRampV1). */
  thermalRamp?: readonly number[] | null;
  /** Camera shake of the impacts and explosions, metres added to the eye (islesBibleSuiteFeelV1); absent or null: none. */
  cameraShake?: {x: number; y: number; z: number} | null;
  /** Night lowers the light (the reverse hunt draws day or night at the start). */
  night?: boolean;
  /** 0 day … 1 night, with the twilights (islesAmbientV1.islesNightFactorV1); `night` alone stands for 0 or 1. */
  nightFactor?: number;
  /** Hour and weather of the place (islesDaylightV1): the sun, the clouds, the haze and the wet ground follow them. Absent: the fixed
   * light of the first versions. */
  daylight?: IslesDaylightInputV1 | null;
  /** Graphics quality of the player: how far and how densely the eye-level plants are drawn (islesFpsNatureV1). Absent: medium. */
  quality?: "low" | "medium" | "high";
  seconds: number;
  /** Below or inside (islesUndergroundV1): the kind of the place and the floor under the hunter in metres. Dark sky and fog,
   * low light, a lamp over the hunter, and every wall above the floor + capAboveFloor (islesUndergroundLookV1.json) cut at
   * that plane with a dark top, like a cut model. Absent or null on the surface. */
  underground?: {kind: "cave" | "lava" | "metro" | "interior"; floor: number; exit?: {x: number; z: number} | null} | null;
  /** Mode « Infestation »: the resin cells around the hunter (centre, side in metres, density 0..1, owner hive). */
  infestationResin?: {x: number; z: number; size: number; density: number; owner: number; hx?: number; hz?: number; edge?: boolean}[];
  /** Under the sea (ISLES-VIE-B): how deep the hunter is (metres), the light left (0–1) and how far one sees (metres), as
   * islesVieSeaV1 reads them. The water turns blue-green then dark with depth and with the hour; shafts of light fall from
   * the surface near it and specks drift around the hunter. Null or absent: above the water. */
  underwater?: {depth: number; light: number; visibility: number} | null;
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

/** What a body of the infestation is built from (its mesh, DNA form, structure, host, cocoon), not where it stands nor
 * how far it has grown: a slot built for one key is rebuilt when the key changes (a larva moulting on screen keeps its id). */
export function islesInfestationSlotKeyV1(spec: IslesViewEntityV1["infestation"]): string {
  if (!spec) return "oeuf";
  return [spec.mesh, spec.dna ?? "", spec.structure ?? "", spec.host ? (spec.host.person ? "p" : "a") : "", spec.cocoon ? "c" : ""].join("|");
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
  stats(): {zones: number; terrainTriangles: number; instances: number; drawCalls: number; modelsReady: number; lodZones: number; loadedTriangles: number; renderTriangles: number; nightLights: number; hunterReady: boolean; hunterMissing: number; nativeSupportReady:number; nativeSupportMissing:number; houndReady:boolean; nativeRemoteReady:number; nativeRemoteMissing:number; nativePool:ReturnType<ReturnType<typeof createIslesNativePoolV269>["stats"]>; resources:ReturnType<ReturnType<typeof createIslesRenderResourcesV270>["stats"]>; infestationSlots?: number};
  hunterVisuals(): {id:string;key:string|null;native:boolean;pose:string|null;maskWorn:boolean|null;maskFlashAt:number|null;crossboltLoaded:boolean|null;cloaked:number;optics:number;opticsTexture:boolean;missing:number;aiming:boolean;facing:number;leapRig:boolean;vocalCue:string|null;vocalAge:number|null}[];
  nativeHunterCapture(id:string):string|null;
  weaponEffectsV284():{id:string;ready:boolean;x:number;y:number;z:number}[];
  /** How far a body standing at a point is drawn above the rule height of its tile (metres): the drawn ground is
   * softer than the tiles. Aiming uses it so that the reticle selects the body where it is seen. */
  standingLift(x: number, y: number, z: number): number;
  groundBiomaskSurfaceV5():IslesGroundMaskSurfaceV5|null;
  /** Turns the cut-away off (browser QA compares both renders). */
  setCutaway(enabled: boolean): void;
  /** Lowers the sea below its high-water line by `metres` (0 at high water): the tide uncovers the bank of the shore
   * (islesTerrainTidesV1). Kept above the floor of the water tiles, which are drawn flat. */
  setSeaDrop(metres: number): void;
  /** Turns the distant level of detail off (browser QA measures both). */
  setLod(enabled: boolean): void;
  dispose(): void;
}

/** One volume of a prop: shape, size in metres (width, height, length), place of its foot from the centre of the tile
 * (right, up, forward, before the prop is turned) and colours (one is drawn per prop; the first part gives the body colour). */
interface PropPartV1 { shape: "box" | "cylinder" | "cone" | "rock"; size: [number, number, number]; at?: [number, number, number]; colors: string[] }
/** A prop of the streamed world: a few simple volumes. `align`: lined up with the streets instead of turned freely. */
interface PropShapeV1 { parts: PropPartV1[]; align?: boolean }
const B = (size: [number, number, number], colors: string[], at?: [number, number, number]): PropPartV1 => ({shape: "box", size, colors, at});
const C = (size: [number, number, number], colors: string[], at?: [number, number, number]): PropPartV1 => ({shape: "cylinder", size, colors, at});
const K = (size: [number, number, number], colors: string[], at?: [number, number, number]): PropPartV1 => ({shape: "cone", size, colors, at});
const R = (size: [number, number, number], colors: string[], at?: [number, number, number]): PropPartV1 => ({shape: "rock", size, colors, at});
const TYRE = ["#1c1c1e"], GLASS = ["#2a3238"], STEEL = ["#3a3d40"], WOOD = ["#6b4a2f", "#7a5a3a"], STONE = ["#9a968c", "#8a8578"], LEAF = ["#3f7a3a", "#4f8a42", "#356b34"],
  CAR = ["#8c2f2f", "#2f4f7c", "#c9c2b0", "#3a3a3a", "#6b7b3a", "#d6d0c4"], CLOTH = ["#d63a3a", "#3a8ad6", "#e6c84a", "#f2f2f2"], CONCRETE = ["#a9a59c"];
const axles = (width: number, ...at: number[]): PropPartV1[] => at.map(z => B([width, 0.62, 0.7], TYRE, [0, 0, z]));
const PROP_SHAPES: Record<string, PropShapeV1> = {
  car: {align: true, parts: [B([1.8, 0.75, 4.2], CAR, [0, 0.3, 0]), B([1.6, 0.6, 2.2], GLASS, [0, 1.05, -0.2]), ...axles(1.95, 1.35, -1.35)]},
  taxi: {align: true, parts: [B([1.8, 0.75, 4.2], ["#e0b420"], [0, 0.3, 0]), B([1.6, 0.6, 2.2], GLASS, [0, 1.05, -0.2]), B([0.5, 0.2, 0.3], ["#f2f2f2"], [0, 1.65, -0.2]), ...axles(1.95, 1.35, -1.35)]},
  van: {align: true, parts: [B([1.9, 1.6, 4.8], ["#e8e8e4", "#3a5a7a", "#8a8f94", "#b06a2a"], [0, 0.35, 0]), B([1.7, 0.7, 0.9], GLASS, [0, 1.2, 2]), ...axles(2.05, 1.6, -1.6)]},
  truck: {align: true, parts: [B([2.4, 2.6, 5.2], ["#d8d4c8", "#3a5a7a", "#8c2f2f", "#5f6b4a"], [0, 0.7, -1.3]), B([2.2, 2, 1.9], ["#c9c2b0", "#2f4f7c", "#a83a2f"], [0, 0.5, 2.4]),
    B([2, 0.7, 0.2], GLASS, [0, 1.6, 3.3]), ...axles(2.5, 2.4, -0.6, -2.8)]},
  bus: {align: true, parts: [B([2.5, 2.6, 10], ["#3a6a9a", "#b0402a", "#d8d4c8"], [0, 0.4, 0]), B([2.56, 0.8, 9], GLASS, [0, 1.7, 0]), ...axles(2.6, 3.5, -3.5)]},
  "school-bus": {align: true, parts: [B([2.4, 2.4, 8], ["#e6b422"], [0, 0.4, 0]), B([2.46, 0.7, 7], GLASS, [0, 1.7, 0]), B([2.4, 0.9, 1.2], ["#e6b422"], [0, 0.4, 4.4]), ...axles(2.5, 3.2, -2.6)]},
  motorbike: {align: true, parts: [B([0.35, 0.7, 1.8], ["#2a2a2e", "#8c2f2f", "#2f4f7c"], [0, 0.3, 0]), B([0.7, 0.08, 0.1], STEEL, [0, 1.05, 0.6]), B([0.2, 0.62, 0.62], TYRE, [0, 0, 0.75]), B([0.2, 0.62, 0.62], TYRE, [0, 0, -0.75])]},
  "wreck-car": {parts: [B([1.8, 0.7, 4.2], ["#6b3d22", "#5a4a3a", "#4a3a30"], [0, 0.15, 0]), B([1.6, 0.5, 2], ["#4a3426", "#3a322c"], [0, 0.85, -0.2]), B([1.95, 0.5, 0.7], TYRE, [0, 0, -1.35])]},
  tractor: {align: true, parts: [B([1.2, 1, 2.6], ["#3a7a3a", "#b8342a", "#2f5f9a"], [0, 0.7, 0.2]), B([1.2, 1.1, 1.1], GLASS, [0, 1.7, -0.6]), B([1.9, 1.4, 0.95], TYRE, [0, 0, -0.7]), B([1.6, 0.75, 0.6], TYRE, [0, 0, 1.2])]},
  forklift: {align: true, parts: [B([1.1, 1, 1.8], ["#e0a820"], [0, 0.3, 0]), B([0.9, 2.2, 0.12], STEEL, [0, 0.2, 1]), B([0.8, 0.06, 1], STEEL, [0, 0.25, 1.5]), B([1.1, 0.08, 1.2], STEEL, [0, 2, -0.2]), ...axles(1.2, 0.6, -0.6)]},
  snowmobile: {align: true, parts: [B([0.9, 0.6, 2.4], ["#c8302a", "#e0b02a", "#2a2a2e"], [0, 0.2, 0]), B([0.7, 0.4, 0.1], GLASS, [0, 0.8, 0.5]), B([1.1, 0.08, 0.9], STEEL, [0, 0, 1])]},
  barrel: {parts: [C([0.6, 0.9, 0.6], ["#2f5f8a", "#7a2f22", "#5f6b2f", "#3a3a3a"]), C([0.64, 0.06, 0.64], STEEL, [0, 0.6, 0])]},
  lamp: {align: true, parts: [C([0.18, 6, 0.18], STEEL), B([0.1, 0.1, 1.3], STEEL, [0, 5.9, 0.55]), C([0.36, 0.3, 0.36], STEEL)]},
  post: {align: true, parts: [C([0.2, 8, 0.2], ["#6b5a48"]), B([1.7, 0.12, 0.12], ["#6b5a48"], [0, 7.2, 0]), B([1.1, 0.1, 0.1], ["#6b5a48"], [0, 6.6, 0])]},
  // The three lights are on the front (+z) only: the scene turns them to the drivers they stop.
  "traffic-light": {align: true, parts: [C([0.16, 3.4, 0.16], ["#2e3033"]), B([0.38, 1, 0.38], TYRE, [0, 3.3, 0]), B([0.22, 0.22, 0.12], ["#d8342c"], [0, 3.98, 0.2]),
    B([0.22, 0.22, 0.12], ["#e0a52a"], [0, 3.69, 0.2]), B([0.22, 0.22, 0.12], ["#3ac25a"], [0, 3.4, 0.2])]},
  hydrant: {parts: [C([0.3, 0.7, 0.3], ["#c8302a", "#d8b020"]), C([0.42, 0.12, 0.42], ["#c8302a", "#d8b020"], [0, 0.7, 0]), B([0.6, 0.14, 0.14], ["#8a8a8a"], [0, 0.4, 0])]},
  "street-tree": {parts: [C([0.26, 2.8, 0.26], ["#5a4632", "#4a3a2a"]), B([1.5, 0.06, 1.5], ["#55524c"]), R([2.8, 2.5, 2.8], LEAF, [0, 2.5, 0]), R([1.8, 1.6, 1.8], LEAF, [0.5, 3.8, -0.3])]},
  // Glass at the back, bench under the roof, open front (+z) on the road where the bus stops.
  "bus-stop": {align: true, parts: [B([3.2, 0.1, 1.4], ["#3d4a55"], [0, 2.4, 0]), B([3.2, 1.7, 0.08], ["#7fa3b3"], [0, 0.6, -0.65]), B([2.2, 0.45, 0.4], WOOD, [0, 0, -0.3]),
    C([0.1, 2.4, 0.1], STEEL, [1.5, 0, 0.6]), C([0.1, 2.4, 0.1], STEEL, [-1.5, 0, 0.6]), B([0.5, 0.5, 0.06], ["#2f6b9a"], [1.5, 2.5, 0.6])]},
  mailbox: {parts: [B([0.5, 0.9, 0.5], ["#2f4f9a", "#c8302a", "#d8b020"], [0, 0.35, 0]), B([0.12, 0.35, 0.12], STEEL), B([0.54, 0.08, 0.54], STEEL, [0, 1.25, 0])]},
  bike: {align: true, parts: [B([0.08, 0.5, 1.5], ["#c8302a", "#2f6b9a", "#3a3a3a", "#e0b02a"], [0, 0.4, 0]), B([0.08, 0.66, 0.66], TYRE, [0, 0, 0.6]), B([0.08, 0.66, 0.66], TYRE, [0, 0, -0.6]), B([0.5, 0.06, 0.06], STEEL, [0, 1, 0.5])]},
  planter: {parts: [B([1.2, 0.5, 1.2], CONCRETE), R([1.1, 0.8, 1.1], LEAF, [0, 0.45, 0])]},
  "flower-bed": {parts: [B([1.8, 0.22, 1.8], ["#5a4634"]), R([1.5, 0.45, 1.5], ["#d05a9a", "#e0b02a", "#c8302a", "#e8e2d0"], [0, 0.18, 0])]},
  hedge: {align: true, parts: [B([0.8, 1.2, 2], LEAF)]},
  bollard: {parts: [C([0.2, 0.9, 0.2], ["#2e3033"]), C([0.26, 0.08, 0.26], ["#d8d4c8"], [0, 0.9, 0])]},
  dumpster: {align: true, parts: [B([1.4, 1.2, 2], ["#2f6b4a", "#2f4f7c", "#5a5a52"]), B([1.46, 0.1, 2.06], ["#26282b"], [0, 1.2, 0])]},
  cone: {parts: [K([0.4, 0.7, 0.4], ["#e8702a"]), B([0.5, 0.05, 0.5], ["#e8702a"])]},
  barrier: {align: true, parts: [B([0.5, 0.8, 2.4], CONCRETE), B([0.3, 0.2, 2.4], ["#e8702a", "#f2f2f2"], [0, 0.8, 0])]},
  kiosk: {align: true, parts: [B([2, 2.4, 2], ["#3a6b5a", "#7a2f22", "#2f4f7c"]), B([2.7, 0.15, 2.7], CLOTH, [0, 2.4, 0]), B([1.6, 0.9, 0.1], GLASS, [0, 1.1, 1])]},
  fountain: {parts: [C([3.4, 0.6, 3.4], STONE), C([3, 0.1, 3], ["#5a94b0"], [0, 0.55, 0]), C([0.5, 1.6, 0.5], STONE, [0, 0.6, 0]), C([1.2, 0.15, 1.2], STONE, [0, 2.2, 0])]},
  statue: {parts: [B([1.2, 1.2, 1.2], STONE), C([0.5, 1.8, 0.5], ["#5d6b55", "#6b5a48"], [0, 1.2, 0]), R([0.45, 0.45, 0.45], ["#5d6b55", "#6b5a48"], [0, 3, 0])]},
  // Backrest behind (-z): whoever sits looks to the front.
  bench: {align: true, parts: [B([1.8, 0.08, 0.5], ["#6b4a2f", "#3d4a3a"], [0, 0.42, 0]), B([1.8, 0.5, 0.08], ["#6b4a2f", "#3d4a3a"], [0, 0.5, -0.25]), B([0.1, 0.42, 0.45], STEEL, [0.7, 0, 0]), B([0.1, 0.42, 0.45], STEEL, [-0.7, 0, 0])]},
  sign: {align: true, parts: [C([0.08, 2.3, 0.08], STEEL), B([1, 0.7, 0.06], ["#d8c04a", "#2f6b3a", "#c9c9c9", "#2f4f9a"], [0, 1.7, 0.06])]},
  bin: {parts: [C([0.6, 1, 0.6], ["#3a4a3a", "#4a4a52"]), C([0.66, 0.08, 0.66], ["#26282b"], [0, 1, 0])]},
  tent: {parts: [K([3, 2.2, 3], ["#7a6b4a", "#4f5f3a", "#c9b48a", "#2f4f5f"]), B([0.9, 1, 0.1], ["#2a2a26"], [0, 0, 1.2])]},
  campfire: {parts: [C([1.2, 0.2, 1.2], ["#5a554c"]), K([0.7, 0.5, 0.7], ["#3a2a1c"], [0, 0.15, 0]), K([0.3, 0.45, 0.3], ["#e0702a"], [0, 0.3, 0])]},
  boat: {parts: [B([1.6, 0.6, 4.8], ["#e6e2d6", "#2f5f7a", "#8c3a2f"]), B([1.1, 0.7, 1.4], ["#d6d0c4"], [0, 0.6, -0.9]), C([0.08, 2.6, 0.08], WOOD, [0, 0.6, 0.6]), B([1.2, 0.5, 0.9], ["#e6e2d6", "#2f5f7a", "#8c3a2f"], [0, 0.15, 2.6])]},
  canoe: {parts: [B([0.8, 0.4, 4.2], ["#b8342a", "#3a7a3a", "#c9a85a"]), B([0.5, 0.3, 0.8], ["#b8342a", "#3a7a3a", "#c9a85a"], [0, 0.1, 2.4]), B([0.1, 0.06, 1.6], WOOD, [0, 0.4, 0])]},
  buoy: {parts: [C([0.7, 0.5, 0.7], ["#d8342c", "#e8702a", "#e0b02a"]), C([0.08, 1.1, 0.08], STEEL, [0, 0.5, 0]), R([0.3, 0.3, 0.3], ["#e0b02a"], [0, 1.6, 0])]},
  "net-rack": {align: true, parts: [C([0.08, 1.8, 0.08], WOOD, [0, 0, 1.3]), C([0.08, 1.8, 0.08], WOOD, [0, 0, -1.3]), B([0.05, 1.2, 2.6], ["#6b7a6a", "#5a6a7a"], [0, 0.5, 0])]},
  "drying-rack": {align: true, parts: [C([0.08, 1.6, 0.08], WOOD, [0, 0, 1.2]), C([0.08, 1.6, 0.08], WOOD, [0, 0, -1.2]), B([0.06, 0.06, 2.6], WOOD, [0, 1.6, 0]), B([0.04, 0.6, 2.2], ["#b9a98a", "#c8bca0", "#a86a4a"], [0, 0.95, 0])]},
  deckchair: {align: true, parts: [B([0.6, 0.12, 1.6], CLOTH, [0, 0.3, 0]), B([0.6, 0.6, 0.1], CLOTH, [0, 0.4, -0.75]), B([0.5, 0.3, 0.08], WOOD, [0, 0, 0.6]), B([0.5, 0.3, 0.08], WOOD, [0, 0, -0.6])]},
  umbrella: {parts: [C([0.06, 2.2, 0.06], STEEL), K([2.4, 0.5, 2.4], CLOTH, [0, 2, 0])]},
  logs: {align: true, parts: [B([2.4, 0.5, 4], WOOD), B([1.7, 0.5, 4], WOOD, [0, 0.5, 0]), B([0.9, 0.45, 4], WOOD, [0, 1, 0])]},
  stump: {parts: [C([0.9, 0.5, 0.9], ["#5a4632", "#6b5238"]), C([0.7, 0.04, 0.7], ["#c9b08a"], [0, 0.5, 0])]},
  "fallen-log": {parts: [B([0.6, 0.55, 3.8], ["#4a3a2a", "#5a4632"]), R([0.9, 0.8, 0.9], ["#3f6b34"], [0.3, 0, 1.2]), B([0.14, 0.14, 1.1], ["#4a3a2a"], [0.5, 0.4, -0.8])]},
  boulder: {parts: [R([2.6, 1.9, 2.2], ["#8a8578", "#6f6a60", "#7a7468"]), R([1.2, 0.9, 1.1], ["#8a8578", "#6f6a60"], [1.5, 0, 0.6])]},
  bones: {parts: [B([0.12, 0.12, 1.5], ["#e2dccb"]), R([0.42, 0.36, 0.5], ["#e2dccb"], [0, 0, 1]), K([0.7, 0.5, 0.7], ["#d6cfba"], [0, 0, -0.2])]},
  hay: {parts: [C([1.6, 1.2, 1.6], ["#c9a85a", "#b8994a"]), C([1.64, 0.1, 1.64], ["#a8874a"], [0, 0.55, 0])]},
  fence: {align: true, parts: [B([0.06, 0.12, 2], ["#7a6b5a", "#8a8a8a"], [0, 0.85, 0]), B([0.06, 0.12, 2], ["#7a6b5a", "#8a8a8a"], [0, 0.45, 0]), C([0.1, 1.1, 0.1], ["#6b5a48"], [0, 0, 0.95]), C([0.1, 1.1, 0.1], ["#6b5a48"], [0, 0, -0.95])]},
  "rock-pile": {parts: [R([1.8, 1.1, 1.6], ["#8a8578", "#6f6a60"]), R([0.9, 0.6, 0.8], ["#8a8578", "#6f6a60"], [-0.9, 0, 0.5])]},
  termite: {parts: [K([1.2, 2.4, 1.2], ["#a8683a", "#9a5f35"]), K([0.7, 1.2, 0.7], ["#a8683a", "#9a5f35"], [0.5, 0, 0.3])]},
  grave: {align: true, parts: [B([0.2, 0.9, 0.6], ["#9a9a92", "#8a8a84"]), B([0.6, 0.1, 1.6], ["#8a8a84"], [0.4, 0, 0])]},
  container: {align: true, parts: [B([2.4, 2.6, 6], ["#a83a2f", "#2f5f8a", "#d6a83a", "#3a6b4a"]), B([2.44, 2.4, 0.08], ["#55524c"], [0, 0.1, 3])]},
  pallet: {align: true, parts: [B([1.2, 0.14, 1.2], ["#a8875a", "#8a6b3a"]), B([1, 0.8, 1], ["#c9b48a", "#8a8f94", "#b06a2a"], [0, 0.14, 0])]},
  "crate-stack": {align: true, parts: [B([1.2, 1, 1.2], ["#8a6a3a", "#7a5a34"]), B([1, 0.9, 1], ["#8a6a3a", "#9a7a44"], [0.1, 1, -0.1]), B([0.9, 0.8, 0.9], ["#7a5a34"], [1.15, 0, 0.2])]},
  trap: {parts: [B([0.8, 0.5, 0.8], ["#5a5a52", "#7a6b4a"]), B([0.84, 0.05, 0.84], WOOD, [0, 0.5, 0])]},
  flagpole: {parts: [C([0.12, 8, 0.12], ["#c9c9c9"]), B([0.05, 0.9, 1.5], ["#c8302a", "#2f4f9a", "#3a7a3a", "#e8e2d0"], [0, 6.9, 0.8]), B([0.6, 0.2, 0.6], CONCRETE)]},
  playground: {align: true, parts: [B([1.2, 2, 1.2], ["#c8302a", "#2f6b9a", "#e0b02a"], [-0.6, 0, 0]), B([0.7, 0.1, 3], ["#e0b02a", "#c8302a"], [1.2, 0.9, 0]), K([1.6, 0.7, 1.6], ["#3a7a3a", "#2f6b9a"], [-0.6, 2, 0]),
    B([0.12, 0.12, 3], STEEL, [-2.4, 2.2, 0]), C([0.1, 2.2, 0.1], STEEL, [-2.4, 0, 1.5]), C([0.1, 2.2, 0.1], STEEL, [-2.4, 0, -1.5]), B([0.4, 0.06, 0.5], ["#2a2a2e"], [-2.4, 0.6, 0.5]), B([0.4, 0.06, 0.5], ["#2a2a2e"], [-2.4, 0.6, -0.5])]},
  goal: {align: true, parts: [C([0.1, 2.4, 0.1], ["#f2f2f2"], [0, 0, 1.8]), C([0.1, 2.4, 0.1], ["#f2f2f2"], [0, 0, -1.8]), B([0.1, 0.1, 3.7], ["#f2f2f2"], [0, 2.4, 0]), B([0.04, 2.2, 3.6], ["#c9cdd0"], [-0.9, 0, 0])]},
  "picnic-table": {align: true, parts: [B([0.8, 0.08, 1.8], WOOD, [0, 0.75, 0]), B([0.3, 0.06, 1.8], WOOD, [0.7, 0.45, 0]), B([0.3, 0.06, 1.8], WOOD, [-0.7, 0.45, 0]), B([1.5, 0.75, 0.1], WOOD, [0, 0, 0.6]), B([1.5, 0.75, 0.1], WOOD, [0, 0, -0.6])]},
  scarecrow: {parts: [C([0.08, 1.9, 0.08], WOOD), B([0.08, 0.08, 1.4], WOOD, [0, 1.4, 0]), B([0.3, 0.6, 0.5], ["#8a6a3a", "#5a6f8c", "#a8442a"], [0, 0.95, 0]), R([0.32, 0.32, 0.32], ["#c9b27a"], [0, 1.72, 0]), K([0.6, 0.25, 0.6], ["#5a4a3a"], [0, 1.98, 0])]},
  trough: {align: true, parts: [B([0.7, 0.5, 2.2], WOOD), B([0.5, 0.05, 2], ["#5a94b0"], [0, 0.46, 0])]},
  well: {parts: [C([1.4, 0.8, 1.4], STONE), C([0.1, 1.5, 0.1], WOOD, [0.6, 0.8, 0]), C([0.1, 1.5, 0.1], WOOD, [-0.6, 0.8, 0]), K([1.9, 0.7, 1.9], ["#9b4f35", "#6b4a2f"], [0, 2.3, 0])]},
  cart: {align: true, parts: [B([1.2, 0.5, 2], WOOD, [0, 0.5, 0]), B([1.5, 0.9, 0.15], ["#3a322c"], [0, 0, -0.2]), B([0.08, 0.08, 1.4], WOOD, [0.4, 0.7, 1.6]), B([0.08, 0.08, 1.4], WOOD, [-0.4, 0.7, 1.6])]},
  beehive: {parts: [B([0.5, 0.7, 0.5], ["#e8e2d0", "#e0b02a", "#9fb0bd"], [0, 0.2, 0]), B([0.6, 0.08, 0.6], ["#8a8a84"], [0, 0.9, 0]), B([0.4, 0.2, 0.4], WOOD)]},
  antenna: {parts: [C([0.15, 12, 0.15], ["#b8342a", "#c9c9c9"]), B([1, 0.6, 1], CONCRETE), B([1.4, 0.08, 0.08], STEEL, [0, 9, 0]), B([0.08, 0.08, 1.4], STEEL, [0, 10.5, 0]), C([0.9, 0.12, 0.9], ["#d8d4c8"], [0.4, 7, 0])]},
  generator: {align: true, parts: [B([1, 0.9, 1.8], ["#e0a820", "#3a6b4a", "#b8342a"], [0, 0.1, 0]), B([1.1, 0.1, 2], STEEL), C([0.12, 0.5, 0.12], STEEL, [0.3, 1, 0.6])]},
  sandbags: {align: true, parts: [B([0.6, 0.7, 2.4], ["#a89a72", "#9a8c66"]), B([0.55, 0.35, 2], ["#b0a27a"], [0, 0.7, 0])]},
  tank: {parts: [C([2.2, 2.4, 2.2], ["#d8d4c8", "#8a8f94", "#5f6b4a"], [0, 0.3, 0]), K([2.2, 0.4, 2.2], ["#8a8f94"], [0, 2.7, 0]), B([1.8, 0.3, 1.8], STEEL)]},
  "solar-panel": {align: true, parts: [C([0.12, 1, 0.12], STEEL), B([1.8, 0.08, 1.2], ["#1e2a44"], [0, 1, 0]), B([1.86, 0.04, 1.26], ["#c9c9c9"], [0, 0.97, 0])]},
  "tire-stack": {parts: [C([0.8, 0.25, 0.8], TYRE), C([0.8, 0.25, 0.8], TYRE, [0.05, 0.25, 0]), C([0.8, 0.25, 0.8], TYRE, [-0.04, 0.5, 0.05])]},
  amphora: {parts: [C([0.5, 0.7, 0.5], ["#b0683a", "#a05a32"]), C([0.25, 0.3, 0.25], ["#b0683a", "#a05a32"], [0, 0.7, 0]), C([0.34, 0.06, 0.34], ["#b0683a"], [0, 1, 0])]},
  column: {parts: [C([0.7, 3.2, 0.7], ["#d8d2c4", "#c8c0ae"], [0, 0.2, 0]), B([0.95, 0.2, 0.95], ["#c8c0ae"]), B([0.95, 0.25, 0.95], ["#d8d2c4"], [0, 3.4, 0])]},
  trellis: {align: true, parts: [C([0.08, 2.1, 0.08], WOOD, [0, 0, 1.2]), C([0.08, 2.1, 0.08], WOOD, [0, 0, -1.2]), B([0.9, 0.08, 2.6], WOOD, [0, 2.1, 0]), B([0.7, 0.5, 2.4], ["#4f7a3a", "#5f8a42"], [0, 1.6, 0])]},
  // The counter runs across: buyers stand in front (+z).
  "market-stall": {align: true, parts: [B([2.2, 0.8, 1.2], WOOD), B([2.8, 0.1, 1.8], CLOTH, [0, 2.2, 0]), B([2, 0.2, 1], ["#c8302a", "#e0b02a", "#4f8a42", "#e8702a"], [0, 0.8, 0]),
    C([0.08, 2.2, 0.08], WOOD, [1.3, 0, 0.8]), C([0.08, 2.2, 0.08], WOOD, [-1.3, 0, 0.8]), C([0.08, 2.2, 0.08], WOOD, [1.3, 0, -0.8]), C([0.08, 2.2, 0.08], WOOD, [-1.3, 0, -0.8])]},
  "cable-reel": {parts: [C([1.6, 0.15, 1.6], WOOD), C([0.8, 0.9, 0.8], ["#2a2a2e", "#e8702a"], [0, 0.15, 0]), C([1.6, 0.15, 1.6], WOOD, [0, 1.05, 0])]},
  "pipe-stack": {align: true, parts: [B([1.8, 0.5, 6], ["#8a8f94", "#6b7078"]), B([1.2, 0.5, 6], ["#8a8f94", "#6b7078"], [0, 0.5, 0])]},
  // Furniture of the insides of buildings (ISLES-VIE-B): the front (+z) looks where the plan turns it.
  // A pupil's desk and its chair behind it: the pupil looks at the board ahead (+z).
  "school-desk": {parts: [B([1.2, 0.06, 0.65], ["#c9a46a"], [0, 0.7, 0.15]), B([1.1, 0.68, 0.06], ["#5a5f66"], [0, 0, 0.42]), B([0.5, 0.06, 0.5], ["#3a6a9a", "#c8302a", "#3a8a5a"], [0, 0.44, -0.55]),
    B([0.5, 0.5, 0.06], ["#3a6a9a", "#c8302a", "#3a8a5a"], [0, 0.48, -0.8]), B([0.06, 0.44, 0.06], STEEL, [0.2, 0, -0.55]), B([0.06, 0.44, 0.06], STEEL, [-0.2, 0, -0.55])]},
  // The board on the back wall and the teacher's desk before it: both look into the class (+z).
  blackboard: {parts: [B([3.4, 1.2, 0.08], ["#1f3a2e"], [0, 0.9, -0.85]), B([3.6, 0.1, 0.16], ["#8a6a3a"], [0, 0.85, -0.8]), B([1.5, 0.76, 0.75], ["#7a5a3a"], [0, 0, 0.2]), B([0.5, 0.9, 0.5], ["#2a2a2e"], [0, 0, 0.85])]},
  locker: {parts: [B([0.55, 1.9, 0.5], ["#3a6a9a", "#9a3a3a", "#5a7a3a", "#d0a030"], [-0.32, 0, -0.65]), B([0.55, 1.9, 0.5], ["#3a6a9a", "#9a3a3a", "#5a7a3a", "#d0a030"], [0.32, 0, -0.65]),
    B([0.04, 0.3, 0.02], STEEL, [-0.12, 1, -0.39]), B([0.04, 0.3, 0.02], STEEL, [0.52, 1, -0.39])]},
  bed: {parts: [B([1.5, 0.35, 2], ["#6b4a2f"], [0, 0.1, 0]), B([1.45, 0.2, 1.95], ["#f2f0ea"], [0, 0.45, 0]), B([1.5, 0.18, 1.3], ["#3a6a9a", "#9a3a5a", "#4a7a5a", "#d0a030"], [0, 0.6, 0.3]),
    B([1.1, 0.14, 0.4], ["#ffffff"], [0, 0.65, -0.7]), B([1.6, 1, 0.1], ["#6b4a2f"], [0, 0, -1])]},
  sofa: {parts: [B([2, 0.45, 0.9], ["#7a3a3a", "#3a5a7a", "#5f6b4a", "#8a7a5a"], [0, 0, 0]), B([2, 0.6, 0.25], ["#6a2f2f", "#2f4a6a", "#4f5a3a", "#7a6a4a"], [0, 0.45, -0.35]),
    B([0.22, 0.3, 0.9], ["#6a2f2f", "#2f4a6a", "#4f5a3a", "#7a6a4a"], [1, 0.45, 0]), B([0.22, 0.3, 0.9], ["#6a2f2f", "#2f4a6a", "#4f5a3a", "#7a6a4a"], [-1, 0.45, 0]), B([1, 0.4, 0.5], ["#8a6a4a"], [0, 0, 0.95])]},
  "dining-table": {parts: [B([1.4, 0.06, 0.9], ["#9a7a4a"], [0, 0.74, 0]), C([0.12, 0.74, 0.12], ["#6b4a2f"], [0, 0, 0]), B([0.42, 0.9, 0.42], ["#7a5a3a"], [0.4, 0, 0.75]),
    B([0.42, 0.9, 0.42], ["#7a5a3a"], [-0.4, 0, 0.75]), B([0.42, 0.9, 0.42], ["#7a5a3a"], [0.4, 0, -0.75]), B([0.42, 0.9, 0.42], ["#7a5a3a"], [-0.4, 0, -0.75])]},
  // Units along the back wall, a cooker in their middle and cupboards above.
  "kitchen-counter": {parts: [B([2, 0.88, 0.62], ["#e8e4dc", "#c8d8c0", "#d8c8a8"], [0, 0, -0.65]), B([2, 0.05, 0.66], ["#4a4a4a"], [0, 0.88, -0.65]), B([0.6, 0.06, 0.5], ["#1c1c1e"], [0.5, 0.93, -0.65]),
    B([0.5, 0.2, 0.05], ["#9aa0a6"], [-0.5, 0.95, -0.4]), B([2, 0.7, 0.35], ["#e8e4dc", "#c8d8c0", "#d8c8a8"], [0, 1.55, -0.82])]},
  bathtub: {parts: [B([0.8, 0.55, 1.7], ["#f4f4f2"], [0.45, 0, -0.1]), B([0.62, 0.05, 1.5], ["#8ac0d8"], [0.45, 0.5, -0.1]), C([0.45, 0.8, 0.45], ["#f4f4f2"], [-0.55, 0, -0.6]),
    B([0.55, 0.12, 0.4], ["#f4f4f2"], [-0.55, 0.8, -0.6]), B([0.5, 0.6, 0.04], ["#c8dce4"], [-0.55, 1.2, -0.85])]},
  // The counter of a reception or a police desk, high on the side of the public (+z), with a screen.
  "reception-desk": {parts: [B([2, 1.1, 0.25], ["#3a4a6a", "#5a3a2f", "#e8e4dc"], [0, 0, 0.3]), B([2, 0.75, 0.6], ["#8a8578"], [0, 0, -0.15]), B([2.1, 0.05, 0.4], ["#c9a46a"], [0, 1.1, 0.3]),
    B([0.5, 0.35, 0.04], ["#1c1c1e"], [0.4, 0.78, -0.2]), B([0.5, 0.9, 0.5], ["#2a2a2e"], [0, 0, -0.8])]},
  "office-desk": {parts: [B([1.5, 0.05, 0.8], ["#c9b48a", "#9a9a94"], [0, 0.73, 0]), B([0.06, 0.73, 0.75], STEEL, [0.7, 0, 0]), B([0.06, 0.73, 0.75], STEEL, [-0.7, 0, 0]), B([0.55, 0.35, 0.04], ["#1c1c1e"], [0, 0.8, 0.25]),
    B([0.4, 0.6, 0.6], ["#7a7a74"], [0.45, 0, 0.05]), B([0.5, 0.45, 0.5], ["#2a2a2e"], [0, 0, -0.6]), B([0.5, 0.55, 0.06], ["#2a2a2e"], [0, 0.45, -0.85]), B([0.3, 0.04, 0.22], ["#f2f2f2"], [-0.35, 0.78, -0.05])]},
  // The bars of a cell, across its tile, one walks between them only at the door.
  "cell-bars": {parts: [B([2, 0.1, 0.12], ["#2e3033"], [0, 2.3, 0]), B([2, 0.08, 0.1], ["#2e3033"], [0, 1.1, 0]), ...[-0.85, -0.5, -0.17, 0.17, 0.5, 0.85].map(x => C([0.06, 2.4, 0.06], ["#3a3d40"], [x, 0, 0]))]},
  "cell-bunk": {parts: [B([0.9, 0.45, 1.9], ["#6b6f74"], [0.4, 0, -0.1]), B([0.85, 0.12, 1.85], ["#8a7a5a"], [0.4, 0.45, -0.1]), C([0.45, 0.45, 0.45], ["#d8d8d4"], [-0.6, 0, -0.65]), B([0.4, 0.3, 0.05], ["#d8d8d4"], [-0.6, 0.6, -0.85])]},
  // A hospital bed with its rails, a drip on its pole, and the curtain hung on its side.
  "hospital-bed": {parts: [B([1, 0.6, 2], ["#d8dce0"], [0, 0.05, 0]), B([0.95, 0.15, 1.9], ["#f4f6f8"], [0, 0.65, 0]), B([0.95, 0.12, 1.1], ["#7ab0c8", "#a8c8a0"], [0, 0.78, 0.35]),
    B([1, 0.6, 0.06], ["#9aa0a6"], [0, 0.4, -1]), C([0.04, 1.9, 0.04], STEEL, [0.65, 0, -0.7]), B([0.18, 0.28, 0.08], ["#c8e4f0"], [0.65, 1.6, -0.7]), B([0.04, 2.1, 1.9], ["#a8d0c8", "#c8b8d8", "#d8d0b0"], [-0.85, 0.15, 0])]},
  curtain: {parts: [B([0.05, 0.05, 2], STEEL, [0, 2.3, 0]), B([0.04, 2, 1.8], ["#a8d0c8", "#c8b8d8", "#d8d0b0"], [0, 0.2, 0.05])]},
  trolley: {parts: [B([0.6, 0.04, 0.9], ["#c9ccd0"], [0, 0.85, 0]), B([0.6, 0.04, 0.9], ["#c9ccd0"], [0, 0.45, 0]), B([0.6, 0.04, 0.9], ["#c9ccd0"], [0, 0.15, 0]),
    C([0.04, 0.85, 0.04], STEEL, [0.27, 0, 0.42]), C([0.04, 0.85, 0.04], STEEL, [-0.27, 0, 0.42]), C([0.04, 0.85, 0.04], STEEL, [0.27, 0, -0.42]), C([0.04, 0.85, 0.04], STEEL, [-0.27, 0, -0.42]),
    B([0.2, 0.15, 0.2], ["#e8e8e8"], [0.1, 0.89, 0.2]), B([0.15, 0.2, 0.15], ["#c84a4a"], [-0.12, 0.89, -0.2])]},
  // A stall of the covered market: its counter heaped with goods of four colours under a striped awning.
  "indoor-stall": {parts: [B([1.9, 0.8, 1], ["#7a5a3a", "#6b4a2f"]), B([0.42, 0.22, 0.8], ["#c8302a", "#e8702a"], [-0.7, 0.8, 0]), B([0.42, 0.22, 0.8], ["#e0b02a", "#e8d84a"], [-0.23, 0.8, 0]),
    B([0.42, 0.22, 0.8], ["#4f8a42", "#7ab04a"], [0.23, 0.8, 0]), B([0.42, 0.22, 0.8], ["#7a3a8a", "#f2e8d8", "#c8a07a"], [0.7, 0.8, 0]), C([0.06, 2.1, 0.06], WOOD, [0.9, 0, -0.45]),
    C([0.06, 2.1, 0.06], WOOD, [-0.9, 0, -0.45]), B([2.1, 0.06, 1.4], ["#c8302a", "#2f6aaa", "#2f8a4a", "#e0a020"], [0, 2.1, 0.1]), B([2.1, 0.25, 0.04], ["#f2f2f2"], [0, 1.85, 0.8])]},
  "station-bench": {parts: [B([1.8, 0.06, 0.45], ["#8a5a2f"], [0, 0.45, 0]), B([1.8, 0.4, 0.06], ["#8a5a2f"], [0, 0.55, -0.22]), B([0.08, 0.45, 0.4], STEEL, [0.75, 0, 0]), B([0.08, 0.45, 0.4], STEEL, [-0.75, 0, 0])]},
  // A ticket window: counter, glass and the clerk's lamp.
  "ticket-counter": {parts: [B([2, 1.05, 0.7], ["#5a3a2f", "#3a4a6a"], [0, 0, 0]), B([1.9, 0.9, 0.04], ["#8ab0c0"], [0, 1.05, 0]), B([2, 0.1, 0.8], ["#c9a46a"], [0, 1.95, 0]), B([1.2, 0.25, 0.05], ["#1f3a6a"], [0, 2.05, 0.35])]},
  "departure-board": {parts: [C([0.1, 2.6, 0.1], STEEL, [0, 0, 0]), B([2, 1, 0.12], ["#141a24"], [0, 2.4, 0]), B([1.8, 0.08, 0.02], ["#e0b02a"], [0, 3, 0.07]), B([1.8, 0.08, 0.02], ["#e0b02a"], [0, 2.75, 0.07]), B([1.8, 0.08, 0.02], ["#e0b02a"], [0, 2.5, 0.07])]},
  // The edge of a platform: the white line, the yellow safety strip, the drop and two rails below.
  "platform-edge": {parts: [B([2, 0.02, 0.15], ["#f2f2f2"], [0, 0, -0.6]), B([2, 0.02, 0.4], ["#e0c020"], [0, 0, -0.2]), B([2, 0.02, 0.9], ["#3a3530"], [0, 0, 0.55]),
    B([2, 0.08, 0.08], ["#9aa0a6"], [0, 0.02, 0.3]), B([2, 0.08, 0.08], ["#9aa0a6"], [0, 0.02, 0.8])]},
  "fire-truck": {parts: [B([2.4, 2, 6.2], ["#c8202a"], [0, 0.5, -0.6]), B([2.3, 1.2, 1.6], ["#c8202a"], [0, 0.5, 3.1]), B([2.2, 0.6, 0.1], GLASS, [0, 1.3, 3.92]), B([1.6, 0.3, 5], ["#c9ccd0"], [0, 2.5, -0.8]),
    B([1.2, 0.18, 0.3], ["#3a8ad6"], [0, 1.7, 3.2]), B([2.42, 0.15, 6.2], ["#f2f2f2"], [0, 1.4, -0.6]), ...axles(2.5, 2.6, -1.4, -3)]},
  // A machine of a works: frame, drum, hopper and its control panel on the front.
  machine: {parts: [B([1.8, 1.2, 1.6], ["#4a6a8a", "#6a7a4a", "#8a5a2a"], [0, 0, 0]), C([0.9, 0.9, 0.9], ["#8a8f94"], [0, 1.2, -0.2]), K([0.9, 0.6, 0.9], ["#6b7078"], [0, 2.1, -0.2]),
    B([0.6, 0.7, 0.2], ["#2a2a2e"], [0.5, 0.7, 0.85]), B([0.12, 0.12, 0.04], ["#3ac25a"], [0.4, 1.15, 0.96]), B([0.12, 0.12, 0.04], ["#d8342c"], [0.6, 1.15, 0.96])]},
  // A belt across its tile (east–west), joined to the next one, with crates riding on it.
  conveyor: {parts: [B([2, 0.08, 0.8], ["#2a2a2e"], [0, 0.8, 0]), B([2, 0.12, 0.08], ["#e0a820"], [0, 0.78, 0.44]), B([2, 0.12, 0.08], ["#e0a820"], [0, 0.78, -0.44]),
    B([0.08, 0.8, 0.8], STEEL, [0.9, 0, 0]), B([0.08, 0.8, 0.8], STEEL, [-0.9, 0, 0]), B([0.5, 0.4, 0.5], ["#a07a4a", "#c8a07a"], [0.3, 0.88, 0])]},
  // Shelves of a shop: frame and four boards of goods.
  shelf: {parts: [B([2, 2, 0.08], ["#c9ccd0"], [0, 0, -0.35]), ...[0.15, 0.65, 1.15, 1.65].map((y, i) => B([1.9, 0.3, 0.55], [["#c8302a", "#3a8ad6", "#e0b02a"], ["#4f8a42", "#e8702a", "#f2f2f2"], ["#7a3a8a", "#2a6a6a", "#e8d84a"], ["#d85a8a", "#5a8ac8", "#a8c84a"]][i], [0, y, -0.05]))]},
  checkout: {parts: [B([0.9, 0.85, 2], ["#e8e4dc", "#3a4a6a"], [0, 0, 0]), B([0.7, 0.03, 1.2], ["#2a2a2e"], [0, 0.86, 0.3]), B([0.35, 0.25, 0.3], ["#1c1c1e"], [0.1, 0.86, -0.6]), B([0.5, 0.9, 0.5], ["#2a2a2e"], [-0.75, 0, -0.5])]},
  "filing-cabinet": {parts: [B([0.55, 1.3, 0.6], ["#8a8f94", "#5a6a7a"], [-0.4, 0, -0.6]), B([0.55, 1.3, 0.6], ["#8a8f94", "#5a6a7a"], [0.4, 0, -0.6]), B([0.3, 0.04, 0.02], STEEL, [-0.4, 1, -0.29]), B([0.3, 0.04, 0.02], STEEL, [0.4, 1, -0.29])]},
  wardrobe: {parts: [B([1.6, 2, 0.6], ["#6b4a2f", "#e8e4dc", "#8a6a4a"], [0, 0, -0.65]), B([0.03, 1.8, 0.02], ["#2a2a2e"], [0, 0.1, -0.34])]},
  "locker-bench": {parts: [B([0.55, 1.9, 0.5], ["#c8202a", "#8a8f94"], [-0.6, 0, -0.65]), B([0.55, 1.9, 0.5], ["#c8202a", "#8a8f94"], [0, 0, -0.65]), B([0.55, 1.9, 0.5], ["#c8202a", "#8a8f94"], [0.6, 0, -0.65]),
    B([1.8, 0.06, 0.4], ["#8a5a2f"], [0, 0.45, 0.1]), B([0.06, 0.45, 0.35], STEEL, [0.75, 0, 0.1]), B([0.06, 0.45, 0.35], STEEL, [-0.75, 0, 0.1]), B([0.5, 0.5, 0.4], ["#f2d020"], [0.6, 1.92, -0.65])]},
  // ISLES-LIEUX-MOBILIER, at true size: a 65 cm manhole cover, a 2 m bike rack of three hoops, a 1.6 m recycling bank,
  // a stair down to the metro behind its railing and its sign, a lifeguard tower on legs, a 1.5 m charging post.
  manhole: {parts: [C([0.65, 0.03, 0.65], ["#3a3a3c", "#4a4640"])]},
  "bike-rack": {align: true, parts: [B([0.06, 0.8, 0.7], STEEL, [0, 0, -0.8]), B([0.06, 0.8, 0.7], STEEL, [0, 0, 0]), B([0.06, 0.8, 0.7], STEEL, [0, 0, 0.8]), B([0.04, 0.04, 2], STEEL, [0, 0.02, 0])]},
  "recycling-bin": {align: true, parts: [B([1.3, 1.6, 1.3], ["#3a7a3a", "#2f5f9a", "#d8b020"]), B([0.5, 0.12, 0.25], ["#26282b"], [0, 1.3, 0.62])]},
  "metro-entrance": {align: true, parts: [B([1.6, 0.04, 3], ["#26282b"]), B([0.06, 1, 3], ["#4a5a52"], [0.85, 0, 0]), B([0.06, 1, 3], ["#4a5a52"], [-0.85, 0, 0]),
    B([1.76, 1, 0.06], ["#4a5a52"], [0, 0, -1.5]), C([0.12, 3, 0.12], ["#4a5a52"], [0.9, 0, 1.4]), B([0.6, 0.6, 0.1], ["#2f5f9a"], [0.9, 2.5, 1.4])]},
  "lifeguard-tower": {parts: [C([0.12, 2, 0.12], WOOD, [0.7, 0, 0.7]), C([0.12, 2, 0.12], WOOD, [-0.7, 0, 0.7]), C([0.12, 2, 0.12], WOOD, [0.7, 0, -0.7]),
    C([0.12, 2, 0.12], WOOD, [-0.7, 0, -0.7]), B([1.8, 0.12, 1.8], WOOD, [0, 2, 0]), B([1.5, 1.4, 1.5], ["#e8e4dc", "#c8302a"], [0, 2.12, -0.1]),
    B([2, 0.1, 2], ["#c8302a"], [0, 3.55, 0]), B([0.6, 2, 0.08], WOOD, [0, 0, 1.15])]},
  "ev-charger": {parts: [B([0.5, 1.5, 0.3], ["#e8e8e4", "#3a4a5a"]), B([0.3, 0.3, 0.02], ["#2a6a9a"], [0, 1, 0.16]), B([0.5, 0.06, 0.4], CONCRETE)]},
};
// Perches of ISLES-VERTICALITE: their shapes come from the data; the marker of a footprint draws nothing (so no crate).
Object.assign(PROP_SHAPES, islesVerticalitePropShapesV1(verticaliteData as unknown as IslesVerticaliteV1));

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
    // Colour-blind ramp of the thermal vision only (ISLES-BIBLE-SUITE-2): five stops, on when uIslesThermalRampOn > 0.5.
    uIslesThermalRamp: {value: [0, 1, 2, 3, 4].map(() => new Vector3())},
    uIslesThermalRampOn: {value: 0},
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


/** The colour-blind ramp (state.thermalRamp) remaps the luminance of the thermal response, and only in thermal vision:
 * normal sight, the other visions, the sky and the HUD keep their colours (ISLES-BIBLE-SUITE-2). */
const THERMAL_RAMP_APPLY = "\nif (uIslesThermalRampOn > 0.5 && uIslesVision > 0.5 && uIslesVision < 1.5) gl_FragColor.rgb = islesThermalRamp(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)));";

const CUT_DECLARATIONS = `
uniform vec3 uIslesFeet; uniform vec3 uIslesToCam; uniform vec3 uIslesRight; uniform vec3 uIslesUp;
uniform vec4 uIslesCut; uniform vec2 uIslesPitch; uniform float uIslesVision; uniform vec3 uIslesVisionPalette[8]; uniform vec2 uIslesCanopy;
uniform vec3 uIslesThermalRamp[5]; uniform float uIslesThermalRampOn;
vec3 islesThermalRamp(float l) {
  float t = clamp(l, 0.0, 1.0) * 4.0; int i = int(min(floor(t), 3.0)); float f = t - float(i);
  return i == 0 ? mix(uIslesThermalRamp[0], uIslesThermalRamp[1], f) : i == 1 ? mix(uIslesThermalRamp[1], uIslesThermalRamp[2], f)
    : i == 2 ? mix(uIslesThermalRamp[2], uIslesThermalRamp[3], f) : mix(uIslesThermalRamp[3], uIslesThermalRamp[4], f);
}
uniform vec4 uIslesUnder; uniform float uIslesUnderCut; uniform vec3 uIslesUnderCap;
varying vec3 vIslesWorld; varying float vIslesCapTop;
bool islesHidden() {
  if (uIslesCut.w < 0.5 || vIslesWorld.y <= uIslesFeet.y + uIslesCut.z) return false;
  // A swimmer is low: neither the water nor the bed before him hides him.
  if (uIslesUnder.x < 0.5 && vIslesWorld.y < 0.02) return false;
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
}`) + THERMAL_RAMP_APPLY + "\n#include <tonemapping_fragment>");
  };
  material.customProgramCacheKey = () => (hot ? "isles-hot" : "isles-cold") + (cut ? "-cut" : "") + (canopy ? "-canopy" : "") + (terrain ? "-terrain" : "") + (nativePalette ? "-native-palette" : "");
  return material;
}

/** Trees, bushes and crates are instanced; their tile shows the ground they stand on. */
/** The foreshore under a water tile one or two tiles from the land (islesTerrainLookV1 `foreshore`): wet sand, or rock
 * beside rocky ground, as a shelf the low tide uncovers. Null for open water. */
function foreshoreOfV1(map: IslesMapV1, tx: number, tz: number, rules: NonNullable<IslesTerrainLookV1["foreshore"]>): {kind: IslesTileKindV1; top: number} | null {
  for (const ring of [1, 2]) for (const [dx, dz] of [[ring, 0], [-ring, 0], [0, ring], [0, -ring]]) {
    const x = tx + dx, z = tz + dz;
    if (x < 0 || z < 0 || x >= map.width || z >= map.depth) continue;
    const land = (map.sample!(x, z) as {kind: IslesTileKindV1}).kind;
    if (land === "water" || land === "ford") continue;
    return {kind: rules.rocky.includes(land) ? "rock" : "mud", top: ring === 1 ? rules.near : rules.far};
  }
  return null;
}

/** The sea bed under open water (islesVieSeaV1, ISLES-VIE-B): its depth, capped to what the scene draws, and the
 * tile kind of its floor (sand, rock, mud, seagrass, kelp, reef). One reading per block of 4 × 4 tiles, kept. */
const SEABED = natureData.seabed as unknown as IslesTerrainSeabedRulesV1, SEA_SCALE = (archipelagoData as {scale: number}).scale;
const seaBeds = new Map<number, {kind: IslesTileKindV1; top: number}>();
function seaBedOfV1(map: IslesMapV1, tx: number, tz: number): {kind: IslesTileKindV1; top: number} {
  const bx = tx >> 2, bz = tz >> 2, key = bz * 1048576 + bx;
  let bed = seaBeds.get(key);
  if (!bed) {
    if (seaBeds.size > 60000) seaBeds.clear();
    const cell = islesVieSeaCellV1(SEABED, (x, z) => map.sample!(x, z) as {kind: string}, bx * 4 + 2, bz * 4 + 2, map.tileMeters, SEA_SCALE, ISLES_VIE_SCENE_REACH_V1);
    bed = {kind: (ISLES_VIE_FLOOR_TILE_V1[cell.floor] ?? "sand") as IslesTileKindV1, top: -Math.min(ISLES_VIE_DRAWN_DEPTH_V1, Math.max(1.2, cell.depth))};
    seaBeds.set(key, bed);
  }
  return bed;
}

function groundOfV1(map: IslesMapV1, tx: number, tz: number): {kind: IslesTileKindV1; top: number; grounded?: boolean} {
  if (map.sample && tx >= 0 && tz >= 0 && tx < map.width && tz < map.depth) {
    const t = map.sample(tx, tz) as {kind: IslesTileKindV1; height: number; base?: number; ground?: IslesTileKindV1};
    if (t.kind === "water" && LOOK.foreshore) { const shore = foreshoreOfV1(map, tx, tz, LOOK.foreshore); if (shore) return shore; }
    if (t.kind === "water" && map.id === "isles-archipelago-v1") return seaBedOfV1(map, tx, tz);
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

const SEA_BED_V1 = -1.2;
const LOOK = terrainLook as IslesTerrainLookV1;
const rgbOf = (hex: string): [number, number, number] => { const c = new Color(hex); return [c.r, c.g, c.b]; };
const PAVEMENT_RGB = rgbOf("#b3afa5"), CROSSING_RGB = rgbOf("#e2dfd4"), ASPHALT_RGB = rgbOf("#5a5b5e"), CAR_PARK_RGB = rgbOf("#67686a");
const KIND_RGB = Object.fromEntries(Object.entries(KIND_COLORS).map(([kind, hex]) => [kind, rgbOf(hex)])) as Record<IslesTileKindV1, [number, number, number]>;
const BARE_RGB = Object.fromEntries(Object.entries(LOOK.bare).map(([kind, hex]) => [kind, rgbOf(hex)])) as Record<string, [number, number, number]>;
// Story ISLES-LOT-T: colours of the built volumes drawn per building (islesTerrainLookV1 `overview.built`).
const BUILT_LOOK = LOOK.overview?.built;
const FACADE_RGB = (BUILT_LOOK?.facades ?? []).map(rgbOf), FLAT_ROOF_RGB = (BUILT_LOOK?.flatRoofs ?? []).map(rgbOf), ROOF_RGB = (BUILT_LOOK?.roofs ?? []).map(rgbOf);
const BUILT_GROUPS = new WeakMap<IslesSurfaceV1, (ix: number, iz: number) => [number, number]>();
/** The facade and the top colours of the building a cell belongs to, or null for a cell that is not built (or no palette). */
function builtColorsV1(surface: IslesSurfaceV1, columns: number, rows: number, ix: number, iz: number, kind: IslesTileKindV1, step: number):
  {top: readonly number[]; face: readonly number[]; fabric: number} | null {
  if ((kind !== "building" && kind !== "roof") || !FACADE_RGB.length) return null;
  let groups = BUILT_GROUPS.get(surface);
  if (!groups) {
    groups = createIslesBuiltGroupsV1((x, z) => { if (x < 0 || z < 0 || x >= columns || z >= rows) return null; const c = surface.cell(x, z);
      return c.kind === "building" || c.kind === "roof" ? c : null; }, BUILT_LOOK?.maxCells ?? 4096);
    BUILT_GROUPS.set(surface, groups);
  }
  // The key is in tiles, so that a far zone (larger cells) draws a building in the colour of its near zone.
  const [fx, fz] = groups(ix, iz), h = islesBuiltHashV1(fx * step, fz * step), h2 = islesBuiltHashV1(fz * step + 7, fx * step + 3);
  // Height of the building over the lowest ground beside its key cell, the same for all its faces.
  const own = surface.cell(fx, fz).top, high = own - Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => surface.cell(fx + dx, fz + dz).top));
  const tops = kind === "roof" ? ROOF_RGB : FLAT_ROOF_RGB;
  return {face: FACADE_RGB[Math.floor(h * FACADE_RGB.length) % FACADE_RGB.length], top: tops.length ? tops[Math.floor(h2 * tops.length) % tops.length] : KIND_RGB[kind], fabric: islesFacadeFabricV1(islesBuiltHashV1(fx * step + 11, fz * step + 5), high)};
}
/** Grounds that dry out in patches (the warm tint of islesTerrainLookV1 `dryTint`). */
const DRYING = new Set<IslesTileKindV1>(["grass", "jungle", "savanna", "mud", "sand"]);

/** Drawn ground of a map (islesTerrainSurfaceV1): one cell per `step` × `step` tiles, the highest of them for a far zone.
 * Open ground slopes on the surface only; the band of places below and inside (from `undergroundStartTz`) keeps its blocks. */
function createMapSurfaceV1(map: IslesMapV1, step: number, undergroundStartTz?: number): IslesSurfaceV1 {
  const columns = Math.ceil(map.width / step), rows = Math.ceil(map.depth / step);
  return createIslesSurfaceV1((ix, iz) => {
    if (ix < 0 || iz < 0 || ix >= columns || iz >= rows) return {kind: "water", top: SEA_BED_V1, soft: false};
    const tx = ix * step, tz = iz * step;
    let best = groundOfV1(map, tx, tz);
    for (let dz = 0; dz < step; dz++) for (let dx = 0; dx < step; dx++) {
      if (!dx && !dz) continue;
      const other = groundOfV1(map, Math.min(map.width - 1, tx + dx), Math.min(map.depth - 1, tz + dz));
      if (other.top > best.top) best = other;
    }
    return {kind: best.kind, top: best.top, soft: isOpenGroundV1(best.kind, Boolean(map.sample)) && (undergroundStartTz === undefined || tz < undergroundStartTz)};
  }, LOOK.cliffMeters);
}

/** Ground of one zone. Open ground is a sloping surface with blended colours; built tiles and cliffs keep sheer faces,
 * drawn only where the neighbour is lower. `surface` must have been made with the same `step`. */
function buildZoneGeometry(map: IslesMapV1, x0: number, z0: number, step: number, surface: IslesSurfaceV1): BufferGeometry | null {
  const t = map.tileMeters * step;
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], glows: number[] = [];
  const thermal: number[] = [], electro: number[] = [], predtech: number[] = [], nativeRed: number[] = [];
  // Four bytes per vertex for the close-up finish (islesFpsSurfaceV1). Ground: finish, wall-shadow and verge bits,
  // grounded instance, zero. Sheer faces: finish, unit in decimetres, height from the base, distance below the cap.
  const finishes: number[] = [];
  let spectral = islesTerrainVisionColorsV268("grass", true);
  type Vertex = [number, number, number, number, number, number, number, number, number];
  type Finish = [number, number, number, number];
  let finish: Finish = [0, 0, 0, 0];
  const push = (v: Vertex, glow: number, f: Finish = finish) => {
    positions.push(v[0], v[1], v[2]); normals.push(v[3], v[4], v[5]); colors.push(v[6], v[7], v[8]); glows.push(glow);
    thermal.push(...spectral[0]); electro.push(...spectral[1]); predtech.push(...spectral[2]); nativeRed.push(...spectral[3]);
    finishes.push(f[0], f[1], f[2], f[3]);
  };
  /** A triangle, wound so that it faces `facing` (up for the ground, outward for a face). */
  const triangle = (a: Vertex, b: Vertex, c: Vertex, facing: [number, number, number], glow = 0, fa = finish, fb = finish, fc = finish) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * facing[0] + (uz * vx - ux * vz) * facing[1] + (ux * vy - uy * vx) * facing[2];
    push(a, glow, fa); if (d >= 0) { push(b, glow, fb); push(c, glow, fc); } else { push(c, glow, fc); push(b, glow, fb); }
  };
  const UP: [number, number, number] = [0, 1, 0];
  /** Cells sharing a lattice point with the cell (same sets as the heights of islesTerrainSurfaceV1). */
  const sharers = (i: number, j: number): [number, number][] => {
    const dx = i - 1, dz = j - 1;
    return dx && dz ? [[dx, 0], [0, dz], [dx, dz]] : dx || dz ? [[dx, dz]] : [];
  };
  const ix0 = x0 / step, iz0 = z0 / step, ix1 = Math.min(map.width, x0 + ISLES_ZONE_TILES_V1) / step, iz1 = Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1) / step;
  for (let iz = iz0; iz < iz1; iz++) for (let ix = ix0; ix < ix1; ix++) {
    const cell = surface.cell(ix, iz), lattice = surface.lattice(ix, iz);
    // Pavements and pedestrian crossings of the town grids are paint on the street (near zones only).
    const paint = (px: number, pz: number, kind: IslesTileKindV1): readonly number[] => {
      const mark = step === 1 && kind === "road" && map.sample ? (map.sample(px, pz) as {mark?: number}).mark ?? 0 : 0;
      return mark === 1 ? PAVEMENT_RGB : mark === 2 ? CROSSING_RGB : mark === 3 ? ASPHALT_RGB : mark === 5 ? CAR_PARK_RGB : KIND_RGB[kind];
    };
    const built = builtColorsV1(surface, Math.ceil(map.width / step), Math.ceil(map.depth / step), ix, iz, cell.kind, step);
    const own = built ? built.top : paint(ix, iz, cell.kind);
    spectral = islesTerrainVisionColorsV268(cell.kind, true);
    // Close-up finish of the ground: shadow at the foot of a wall or cliff next door, verge where grass meets a road,
    // and the darker foot of a tree, shrub or crate standing on the tile (near zones only).
    const kindFinish = ISLES_FINISH_V1[cell.kind] ?? 0;
    let marks = 0;
    if (step === 1) for (const [side, [dx, dz]] of ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).entries()) {
      const nx = ix + dx, nz = iz + dz;
      if (nx < 0 || nz < 0 || nx >= map.width || nz >= map.depth) continue;
      const other = surface.cell(nx, nz);
      if (other.top > cell.top + 0.35 && !surface.joined(ix, iz, nx, nz)) marks |= 1 << side;
      // The edge of a roof above a drop: its parapet (the verge bits are otherwise used by grass and roads only).
      else if (kindFinish === 4 && other.top < cell.top - 0.35) marks |= 16 << side;
      else if (Math.abs(other.top - cell.top) < 0.1 || surface.joined(ix, iz, nx, nz)) {
        const there = ISLES_FINISH_V1[other.kind];
        if ((kindFinish === 1 && there === 2) || (kindFinish === 2 && there === 1)) marks |= 16 << side;
      }
    }
    finish = [kindFinish, marks, step === 1 && groundOfV1(map, ix, iz).grounded ? 1 : 0, 0];
    // Built tiles: wide, soft variation (weathering) instead of one shade per tile, which read as a checkerboard.
    const glow = cell.kind === "lava" ? 1 : 0, jitter = 0.93 + islesPatchNoiseV1(ix * t, iz * t, 14, 5) * 0.1 + hash(ix * step, iz * step) * 0.02;
    /** Drawn height near a point, read on this cell or on the cells joined to it only (a wall next door is not a slope). */
    const heightNear = (u: number, v: number, fallback: number) => {
      const cx = Math.floor(u), cz = Math.floor(v);
      return (cx === ix && cz === iz) || surface.joined(ix, iz, cx, cz) ? surface.heightAt(u, v) : fallback;
    };
    const vertex = (i: number, j: number): Vertex => {
      const u = ix + i / 2, v = iz + j / 2, h = lattice[j * 3 + i], x = u * t, z = v * t;
      if (!cell.soft) return [x, h, z, 0, 1, 0, own[0] * jitter, own[1] * jitter, own[2] * jitter];
      // Smooth normal from the slope of the drawn ground around the point.
      const e = 0.499, gx = (heightNear(u + e, v, h) - heightNear(u - e, v, h)) / (2 * e * t), gz = (heightNear(u, v + e, h) - heightNear(u, v - e, h)) / (2 * e * t);
      const inv = 1 / Math.hypot(gx, 1, gz), ny = inv;
      // Colour: mean of the grounds meeting at the point, patches of lighter, darker and drier ground, bare earth on slopes.
      let r = own[0], g = own[1], b = own[2], n = 1;
      for (const [dx, dz] of sharers(i, j)) if (surface.joined(ix, iz, ix + dx, iz + dz)) { const o = paint(ix + dx, iz + dz, surface.cell(ix + dx, iz + dz).kind); r += o[0]; g += o[1]; b += o[2]; n++; }
      r /= n; g /= n; b /= n;
      let shade = 1, wide = 0.5;
      LOOK.patches.forEach((patch, index) => { const value = islesPatchNoiseV1(x, z, patch.meters, index); if (!index) wide = value; shade += (value - 0.5) * 2 * patch.strength; });
      if (DRYING.has(cell.kind)) { const dry = Math.max(0, wide - 0.55) / 0.45; r *= 1 + (LOOK.dryTint[0] - 1) * dry; g *= 1 + (LOOK.dryTint[1] - 1) * dry; b *= 1 + (LOOK.dryTint[2] - 1) * dry; }
      const bare = islesBareShareV1(islesSteepnessV1(ny), LOOK), rock = BARE_RGB[cell.kind] ?? BARE_RGB.default;
      r += (rock[0] - r) * bare; g += (rock[1] - g) * bare; b += (rock[2] - b) * bare;
      return [x, h, z, -gx * inv, ny, -gz * inv, r * shade, g * shade, b * shade];
    };
    // Level ground needs two triangles only; where grounds of two kinds meet, their colours still blend through the corners.
    const level = !cell.soft || lattice.every(h => Math.abs(h - lattice[4]) < 1e-4);
    if (level) {
      const a = vertex(0, 0), b = vertex(0, 2), c = vertex(2, 2), d = vertex(2, 0);
      triangle(a, b, c, UP, glow); triangle(a, c, d, UP, glow);
    } else {
      const points: Vertex[] = [];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) points.push(vertex(i, j));
      for (const qj of [0, 2]) for (const qi of [0, 2]) {
        const centre = points[4], edgeX = points[3 + qi], edgeZ = points[qj * 3 + 1], corner = points[qj * 3 + qi];
        triangle(centre, edgeX, corner, UP, glow); triangle(centre, corner, edgeZ, UP, glow);
      }
    }
    if (!cell.soft && cell.top > 0.6 && step === 1) {
      // Ground inside a tall column, seen only through the cut-away.
      const outer = spectral, inner = KIND_RGB[map.sample ? "road" : map.id.includes("verdant") ? "jungle" : "grass"], k = jitter * 0.7;
      const innerKind: IslesTileKindV1 = map.sample ? "road" : map.id.includes("verdant") ? "jungle" : "grass";
      spectral = islesTerrainVisionColorsV268(innerKind, true);
      const floor = (i: number, j: number): Vertex => [(ix + i) * t, 0.01, (iz + j) * t, 0, 1, 0, inner[0] * k, inner[1] * k, inner[2] * k];
      const within: Finish = [ISLES_FINISH_V1[innerKind] ?? 0, 0, 0, 0];
      triangle(floor(0, 0), floor(0, 1), floor(1, 1), UP, 0, within, within, within); triangle(floor(0, 0), floor(1, 1), floor(1, 0), UP, 0, within, within, within);
      spectral = outer;
    }
    // Sheer faces: wherever the edge of this cell stands above the edge of its neighbour (a wall, a cliff, a quay).
    const face = cell.soft ? BARE_RGB[cell.kind] ?? BARE_RGB.default : built ? built.face : own;
    const sides: [number, number, [number, number][]][] = [
      [1, 0, [[2, 0], [2, 1], [2, 2]]], [-1, 0, [[0, 0], [0, 1], [0, 2]]], [0, 1, [[0, 2], [1, 2], [2, 2]]], [0, -1, [[0, 0], [1, 0], [2, 0]]],
    ];
    for (const [dx, dz, edge] of sides) {
      const other = surface.lattice(ix + dx, iz + dz), shade = (cell.soft ? 1 : jitter) * (dx !== 0 ? 0.78 : 0.88);
      // A zone drawn at another level of detail does not share these heights: its border also gets a short apron.
      const border = map.sample !== undefined && (dx ? ix + dx < ix0 || ix + dx >= ix1 : iz + dz < iz0 || iz + dz >= iz1) && !(cell.kind === "water" && cell.top <= SEA_BED_V1);
      for (let k = 0; k < 2; k++) {
        const [i0, j0] = edge[k], [i1, j1] = edge[k + 1];
        const a0 = lattice[j0 * 3 + i0], a1 = lattice[j1 * 3 + i1];
        // The same two points seen from the neighbour: mirrored across the shared edge.
        const b0 = other[j0 * 3 + i0 - dx * 2 - dz * 6], b1 = other[j1 * 3 + i1 - dx * 2 - dz * 6];
        if (!border && a0 <= b0 + 1e-3 && a1 <= b1 + 1e-3) continue;
        const drop = border ? step : 0, low0 = Math.min(a0, b0) - drop, low1 = Math.min(a1, b1) - drop;
        const x0m = (ix + i0 / 2) * t, z0m = (iz + j0 / 2) * t, x1m = (ix + i1 / 2) * t, z1m = (iz + j1 / 2) * t;
        const tint = (y: number): Vertex => [0, y, 0, dx, 0, dz, face[0] * shade, face[1] * shade, face[2] * shade];
        const p0 = tint(a0), p1 = tint(a1), q1 = tint(low1), q0 = tint(low0);
        p0[0] = q0[0] = x0m; p0[2] = q0[2] = z0m; p1[0] = q1[0] = x1m; p1[2] = q1[2] = z1m;
        // Tall facades use a larger unit so that the height still fits a byte (as on the block terrain).
        const tall = Math.max(a0 - low0, a1 - low1), unit = Math.max(1, Math.ceil(tall / 25.5));
        const h0 = Math.round((a0 - low0) * 10 / unit), h1 = Math.round((a1 - low1) * 10 / unit);
        const tag = built ? kindFinish + ISLES_FACADE_STRIDE_V1 * built.fabric : kindFinish;
        const top0: Finish = [tag, unit, h0, 0], foot0: Finish = [tag, unit, 0, h0];
        const top1: Finish = [tag, unit, h1, 0], foot1: Finish = [tag, unit, 0, h1];
        triangle(p0, q0, q1, [dx, 0, dz], 0, top0, foot0, foot1); triangle(p0, q1, p1, [dx, 0, dz], 0, top0, foot1, top1);
      }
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

function buildHuman(uniforms: Uniforms, vest: string, look?: IslesPersonLookV1): Group {
  const group = new Group();
  const skin = lambert(look?.skin ?? "#c79a74", uniforms, true), cloth = lambert(look?.legs ?? "#4d5640", uniforms, true), coat = lambert(vest, uniforms, true);
  const gun = lambert("#22221f", uniforms, true);
  const add = (parent: Group, geometry: BufferGeometry, material: MeshLambertMaterial, x: number, y: number, z: number, name?: string) => {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; if (name) mesh.name = name; parent.add(mesh);
  };
  /** A joint: a named group the poses turn (islesPoseRigV1), placed at the hip, the shoulder or the neck. */
  const joint = (parent: Group, name: string, x: number, y: number, z: number) => {
    const pivot = new Group(); pivot.name = name; pivot.position.set(x, y, z); parent.add(pivot); return pivot;
  };
  // Legs hang from the hips at 0.8 m; the body, the head, the arms and the weapon ride the upper part.
  add(joint(group, "legL", -0.12, 0.8, 0), new BoxGeometry(0.2, 0.8, 0.22), cloth, 0, -0.4, 0);
  add(joint(group, "legR", 0.12, 0.8, 0), new BoxGeometry(0.2, 0.8, 0.22), cloth, 0, -0.4, 0);
  const upper = joint(group, "upper", 0, 0.8, 0);
  add(upper, new BoxGeometry(0.5, 0.62, 0.3), coat, 0, 0.32, 0);
  add(joint(upper, "armL", -0.31, 0.58, 0), new BoxGeometry(0.12, 0.56, 0.14), coat, 0, -0.26, 0);
  add(joint(upper, "armR", 0.31, 0.58, 0), new BoxGeometry(0.12, 0.56, 0.14), coat, 0, -0.26, 0);
  const head = joint(upper, "head", 0, 0.65, 0);
  add(head, new BoxGeometry(0.26, 0.26, 0.26), skin, 0, 0.13, 0);
  add(upper, new BoxGeometry(0.08, 0.08, 0.8), gun, 0.2, 0.35, 0.35, "gun");
  if (look) {
    // Hair, then the hat of a trade over it (cap, helmet, hard hat): what tells a person from the next one at a distance.
    add(head, new BoxGeometry(0.28, 0.07, 0.28), lambert(look.hair, uniforms, true), 0, 0.29, -0.01);
    if (look.hat) { const hat = lambert(look.hat, uniforms, true); add(head, new BoxGeometry(0.3, 0.1, 0.3), hat, 0, 0.34, 0); add(head, new BoxGeometry(0.34, 0.03, 0.16), hat, 0, 0.3, 0.2); }
    group.scale.x = look.build;
  }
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

function buildPrey(uniforms: Uniforms, coat = "#5a4334"): Group {
  const group = new Group();
  const hide = lambert(coat, uniforms, true), tusk = lambert("#e8dfc8", uniforms, true);
  const body = new Mesh(new BoxGeometry(0.7, 0.6, 1.3), hide); body.position.y = 0.55; body.castShadow = true; group.add(body);
  const head = new Mesh(new BoxGeometry(0.45, 0.42, 0.5), hide); head.position.set(0, 0.6, 0.85); group.add(head);
  const tusks = new Mesh(new BoxGeometry(0.5, 0.06, 0.08), tusk); tusks.position.set(0, 0.48, 1.08); group.add(tusks);
  return group;
}

/** Simple silhouette of an animal without a model, `length` metres long (a bird: its wingspan), facing +z. */
function buildCreature(uniforms: Uniforms, shape: NonNullable<IslesAnimalLookV1["shape"]>): Group {
  const group = new Group(), L = shape.length, hide = lambert(shape.color, uniforms, true);
  const marked = shape.mark ? lambert(shape.mark, uniforms, true) : hide;
  const add = (w: number, h: number, l: number, x: number, y: number, z: number, roll = 0, material = hide, pitch = 0) => {
    const mesh = new Mesh(new BoxGeometry(w, h, l), material); mesh.position.set(x, y, z); mesh.rotation.z = roll; mesh.rotation.x = pitch; mesh.castShadow = true; group.add(mesh);
    return mesh;
  };
  /** Four legs under a body `wide` across, between `front` and `back` along it, `tall` high. Each hangs from a named joint
   * (`leg0`…`leg3`) the poses swing (islesPoseRigV1). */
  const legs = (wide: number, front: number, back: number, tall: number, thick: number) => {
    let index = 0;
    for (const x of [-wide, wide]) for (const z of [front, back]) {
      const pivot = new Group(); pivot.name = "leg" + index++; pivot.position.set(x, tall, z); group.add(pivot);
      const mesh = new Mesh(new BoxGeometry(thick, tall, thick), hide); mesh.position.y = -tall / 2; mesh.castShadow = true; pivot.add(mesh);
    }
  };
  if (shape.parts?.length) {
    // A species of the ecosystem: its own boxes, one material per colour.
    const paints = new Map<string, MeshLambertMaterial>();
    for (const part of shape.parts) {
      let paint = paints.get(part.color);
      if (!paint) { paint = lambert(part.color, uniforms, true); paints.set(part.color, paint); }
      add(part.size[0], part.size[1], part.size[2], part.at[0], part.at[1], part.at[2], 0, paint);
    }
  } else if (shape.kind === "bird") {
    const body = L * 0.3;
    add(L * 0.09, L * 0.08, body, 0, L * 0.08, 0); add(L * 0.06, L * 0.06, L * 0.08, 0, L * 0.11, body * 0.6);
    add(L * 0.46, L * 0.015, L * 0.16, -L * 0.26, L * 0.12, 0, -0.22); add(L * 0.46, L * 0.015, L * 0.16, L * 0.26, L * 0.12, 0, 0.22);
    add(L * 0.12, L * 0.012, L * 0.12, 0, L * 0.08, -body * 0.6);
  } else if (shape.kind === "serpent") {
    // A body of short links along a gentle S: thin tail, wider head.
    const thick = Math.min(0.26, Math.max(0.05, L * 0.045)), parts = Math.max(7, Math.round(L / 0.42)), step = L / parts;
    for (let i = 0; i < parts; i++) {
      const along = i / (parts - 1), girth = thick * (i === parts - 1 ? 1.3 : 0.45 + 0.55 * Math.sin(Math.min(1, along * 1.6) * Math.PI / 2));
      add(girth, girth * 0.75, step * 1.08, Math.sin(along * Math.PI * 2.2) * thick * 1.6, girth * 0.38, (i - (parts - 1) / 2) * step);
    }
  } else if (shape.kind === "seal") {
    add(L * 0.3, L * 0.24, L * 0.6, 0, L * 0.12, 0); add(L * 0.18, L * 0.18, L * 0.2, 0, L * 0.2, L * 0.38); add(L * 0.34, L * 0.05, L * 0.2, 0, L * 0.04, -L * 0.38);
  } else if (shape.kind === "horse") {
    // A horse, a pony or a zebra: `length` from nose to tail; long legs, a raised neck, no horns. `mark`: mane, tail and stripes.
    const tall = L * 0.42, deep = L * 0.24, wide = L * 0.2, trunk = L * 0.56;
    legs(wide * 0.36, trunk * 0.38, -trunk * 0.38, tall, L * 0.055);
    add(wide, deep, trunk, 0, tall + deep / 2, 0);
    add(wide * 0.6, L * 0.3, L * 0.13, 0, tall + deep + L * 0.07, trunk * 0.5, 0, hide, 0.6);
    add(wide * 0.55, L * 0.11, L * 0.25, 0, tall + deep + L * 0.2, trunk * 0.5 + L * 0.17, 0, hide, 0.35);
    add(L * 0.03, L * 0.26, L * 0.05, 0, tall + deep + L * 0.12, trunk * 0.5 - L * 0.05, 0, marked, 0.6);
    add(L * 0.04, L * 0.24, L * 0.04, 0, tall + deep * 0.45, -trunk * 0.5 - L * 0.03, 0, marked, -0.25);
    // Stripes: thin bands round the trunk, when the second colour is far from the coat (a zebra, not a pony's mane).
    if (shape.mark && shape.detail === "stripes") for (let i = 0; i < 5; i++) add(wide * 1.03, deep * 1.03, trunk * 0.07, 0, tall + deep / 2, (i - 2) * trunk * 0.19, 0, marked);
  } else if (shape.kind === "cattle") {
    // A cow or a wildebeest: a heavy trunk on short legs, the head carried low. `mark`: patches of the coat. `detail`: short or curved horns.
    const tall = L * 0.3, deep = L * 0.3, wide = L * 0.27, trunk = L * 0.62, horn = lambert("#d8d0bc", uniforms, true);
    legs(wide * 0.36, trunk * 0.38, -trunk * 0.38, tall, L * 0.065);
    add(wide, deep, trunk, 0, tall + deep / 2, 0);
    add(wide * 0.62, L * 0.17, L * 0.24, 0, tall + deep * 0.62, trunk * 0.5 + L * 0.1, 0, hide, 0.3);
    add(L * 0.03, L * 0.2, L * 0.03, 0, tall + deep * 0.5, -trunk * 0.5 - L * 0.02, 0, hide, -0.2);
    if (shape.mark) { add(wide * 1.03, deep * 0.6, trunk * 0.3, 0, tall + deep * 0.68, trunk * 0.12, 0, marked); add(wide * 1.03, deep * 0.45, trunk * 0.2, 0, tall + deep * 0.4, -trunk * 0.3, 0, marked); }
    const hx = wide * 0.38, hy = tall + deep * 0.62 + L * 0.1, hz = trunk * 0.5 + L * 0.06;
    if (shape.detail === "curved") for (const side of [-1, 1]) { add(L * 0.12, L * 0.03, L * 0.03, side * (hx + L * 0.04), hy, hz, 0, horn); add(L * 0.03, L * 0.1, L * 0.03, side * (hx + L * 0.1), hy + L * 0.04, hz, 0, horn); }
    else if (shape.detail === "short") for (const side of [-1, 1]) add(L * 0.07, L * 0.025, L * 0.025, side * (hx + L * 0.02), hy, hz, side * 0.5, horn);
  } else if (shape.kind === "quadruped") {
    // A small four-legged body (ISLES-IA-ANIM-2): fox, cat, rat, coypu, squirrel, rabbit, armadillo. `detail` gives the ears
    // and the tail; the legs hang from named joints so the poses trot them.
    const d = shape.detail ?? "", rabbit = d === "rabbit", armadillo = d === "armadillo";
    const tall = L * (rabbit ? 0.2 : armadillo ? 0.12 : 0.24), deep = L * (armadillo ? 0.24 : 0.2), wide = L * 0.18, trunk = L * 0.48;
    legs(wide * 0.38, trunk * 0.36, -trunk * 0.36, tall, L * 0.06);
    add(wide, deep, trunk, 0, tall + deep / 2, 0);
    const headY = tall + deep * 0.85, headZ = trunk * 0.5 + L * 0.06;
    add(wide * 0.8, L * 0.13, L * 0.14, 0, headY, headZ);
    add(wide * 0.4, L * 0.07, L * 0.1, 0, headY - L * 0.02, headZ + L * 0.1, 0, marked);
    const earH = L * (rabbit ? 0.2 : d === "rodent" || armadillo ? 0.05 : 0.09), earW = L * (d === "rodent" ? 0.07 : 0.04);
    // Named ears: the poses prick them up when the animal catches a smell (islesPoseRigV1).
    for (const side of [-1, 1]) add(earW, earH, L * 0.03, side * wide * 0.28, headY + L * 0.065 + earH / 2, headZ - L * 0.02, side * (d === "fox" ? -0.15 : -0.05)).name = side < 0 ? "earL" : "earR";
    if (d === "fox" || d === "squirrel") add(L * 0.1, L * 0.1, L * 0.34, 0, tall + deep * (d === "squirrel" ? 1.4 : 0.7), -trunk * 0.5 - L * 0.12, 0, marked, d === "squirrel" ? -1.1 : -0.35);
    else if (d === "rabbit") add(L * 0.08, L * 0.08, L * 0.06, 0, tall + deep * 0.7, -trunk * 0.5 - L * 0.03, 0, marked);
    else if (armadillo) { for (let i = 0; i < 4; i++) add(wide * 1.06, deep * 1.05, trunk * 0.08, 0, tall + deep / 2, (i - 1.5) * trunk * 0.2, 0, marked); add(L * 0.05, L * 0.05, L * 0.3, 0, tall + deep * 0.3, -trunk * 0.5 - L * 0.14, 0, hide, 0.25); }
    else add(L * (d === "rodent" ? 0.025 : 0.045), L * (d === "rodent" ? 0.025 : 0.045), L * 0.42, 0, tall + deep * 0.6, -trunk * 0.5 - L * 0.2, 0, hide, d === "cat" ? -0.5 : 0.15);
  } else if (shape.kind === "lizard") {
    // A salamander or an iguana: belly near the ground, legs splayed out to the sides, a long tapering tail.
    const tall = L * 0.07, wide = L * 0.12, trunk = L * 0.4;
    legs(wide * 0.75, trunk * 0.35, -trunk * 0.35, tall, L * 0.045);
    add(wide, L * 0.08, trunk, 0, tall + L * 0.04, 0);
    add(wide * 0.8, L * 0.07, L * 0.13, 0, tall + L * 0.05, trunk * 0.5 + L * 0.06);
    for (let i = 0; i < 4; i++) add(wide * (0.7 - i * 0.15), L * (0.06 - i * 0.01), L * 0.12, Math.sin(i * 0.9) * L * 0.03, tall + L * 0.03, -trunk * 0.5 - L * (0.06 + i * 0.115));
    if (shape.mark) add(wide * 0.3, L * 0.02, trunk * 0.9, 0, tall + L * 0.085, 0, 0, marked);
  } else if (shape.kind === "primate") {
    // A monkey: crouched trunk, long arms, short legs, a curled tail; limbs on the named joints of a person.
    const hip = L * 0.32, trunk = L * 0.42, joint = (name: string, x: number, y: number, z: number, w: number, h: number) => {
      const pivot = new Group(); pivot.name = name; pivot.position.set(x, y, z); group.add(pivot);
      const mesh = new Mesh(new BoxGeometry(w, h, w), hide); mesh.position.y = -h / 2; mesh.castShadow = true; pivot.add(mesh);
    };
    joint("legL", -L * 0.1, hip, 0, L * 0.09, hip); joint("legR", L * 0.1, hip, 0, L * 0.09, hip);
    add(L * 0.3, trunk, L * 0.22, 0, hip + trunk / 2, L * 0.04, 0, hide, 0.35);
    joint("armL", -L * 0.2, hip + trunk * 0.85, L * 0.12, L * 0.07, L * 0.48); joint("armR", L * 0.2, hip + trunk * 0.85, L * 0.12, L * 0.07, L * 0.48);
    const head = new Group(); head.name = "head"; head.position.set(0, hip + trunk + L * 0.02, L * 0.14); group.add(head);
    const skull = new Mesh(new BoxGeometry(L * 0.2, L * 0.18, L * 0.18), hide); skull.position.y = L * 0.08; skull.castShadow = true; head.add(skull);
    const face = new Mesh(new BoxGeometry(L * 0.14, L * 0.1, L * 0.04), marked); face.position.set(0, L * 0.07, L * 0.09); head.add(face);
    add(L * 0.04, L * 0.04, L * 0.4, 0, hip * 0.7, -L * 0.25, 0, hide, -0.6); add(L * 0.04, L * 0.2, L * 0.04, 0, hip * 0.95, -L * 0.42);
  } else if (shape.kind === "turtle") {
    // A tortoise: a domed shell in two tiers, the head and four stumpy legs out from under it.
    legs(L * 0.26, L * 0.22, -L * 0.22, L * 0.1, L * 0.1);
    add(L * 0.62, L * 0.14, L * 0.74, 0, L * 0.15, 0, 0, marked); add(L * 0.46, L * 0.1, L * 0.54, 0, L * 0.27, 0);
    add(L * 0.14, L * 0.12, L * 0.2, 0, L * 0.13, L * 0.44);
    add(L * 0.06, L * 0.05, L * 0.1, 0, L * 0.1, -L * 0.4);
  } else if (shape.kind === "crab") {
    // A crab: a wide flat shell, three legs a side bent outwards, two claws in front in the second colour.
    add(L * 0.6, L * 0.18, L * 0.42, 0, L * 0.22, 0);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) add(L * 0.36, L * 0.05, L * 0.05, side * L * 0.42, L * 0.14, (i - 1) * L * 0.13, side * 0.55);
      add(L * 0.12, L * 0.1, L * 0.2, side * L * 0.24, L * 0.22, L * 0.32, 0, marked);
      add(L * 0.04, L * 0.04, L * 0.08, side * L * 0.18, L * 0.38, L * 0.12);
    }
  } else if (shape.kind === "ray") {
    // A ray: a thin diamond of a body, a long whip of a tail.
    const wing = new Mesh(new BoxGeometry(L * 0.62, L * 0.05, L * 0.62), hide); wing.position.set(0, L * 0.05, 0); wing.rotation.y = Math.PI / 4; wing.castShadow = true; group.add(wing);
    add(L * 0.16, L * 0.07, L * 0.4, 0, L * 0.08, 0, 0, marked);
    add(L * 0.025, L * 0.025, L * 0.7, 0, L * 0.05, -L * 0.62);
  } else if (shape.kind === "flat") {
    add(L * 0.75, L * 0.16, L * 0.8, 0, L * 0.09, 0); add(L * 0.16, L * 0.1, L * 0.2, 0, L * 0.08, L * 0.48);
  } else {
    add(L * 0.3, L * 0.32, L * 0.62, 0, L * 0.3, 0); add(L * 0.22, L * 0.22, L * 0.24, 0, L * 0.42, L * 0.4); add(L * 0.07, L * 0.07, L * 0.4, 0, L * 0.36, -L * 0.5);
  }
  return group;
}

/** One runtime model: GLB url, height in metres, yaw correction, optional run clip. */
export interface IslesModelSpecV1 { url: string; height?: number; length?: number; yaw?: number; runUrl?: string;
  /** A colour variant of the same model: its texture read as light and dark, recoloured with this tint (the military helicopters). */
  tint?: string;
  /** The prop of a decor sheet (islesDecorKitV1) drawn as this model. Without `length` it keeps its true size and its place: a hull goes below its waterline. */
  decor?: string;
  /** Pieces mounted on it: rotors, propeller, landing gear. */
  parts?: DecorPartV1[];
  /** Lit lenses of a road signal: the one of the colour of the entity shines. */
  lenses?: {color: string; at: number[]}[];
  /** Metres of a hull brought to another length that stay below the water. */
  sink?: number;
  /** No headlights at the corners: a ship, a plane, a cabin, a car behind the head of a train. */
  unlit?: boolean }

/** Options of the scene: zone streaming radius (in zones of 32 tiles) and runtime models. `undergroundStartTz`: first tile row
 * of the band of places below and inside (islesArchipelagoGenV1 `surfaceDepth`); with it, the surface north of the band is
 * not drawn while `underground` is set (a place near the top of its slot would show the sea through the dark). */
export interface IslesSceneOptionsV1 {
  streamRadius?: number;
  /** How the props of the streamed world are turned from their surroundings (`props.facing` of the living-world data). */
  propFacing?: IslesPropFacingRulesV1;
  models?: Record<string, IslesModelSpecV1>;
  /** Props drawn with their models (islesDecorKitV1) instead of simple volumes, once their sheet is there. */
  decor?: boolean;
  undergroundStartTz?: number;
  hunter?: IslesHunterLoadoutV268;
  reducedMotion?:boolean;
  /** The UI supplies the asynchronous native painter; this Three module never loads a React game. */
  loadHunterRenderer?: (kit?:IslesNativeHunterKitV269) => ReturnType<typeof createModularHunterCanvasRenderer>;
}

/** Creates the scene for a map on a canvas. */
export function createIslesSceneV1(canvas: HTMLCanvasElement, map: IslesMapV1, camera: IslesCameraTuningV1, options: IslesSceneOptionsV1 = {}): IslesSceneV1 {
  const renderer = new WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  // A new hunt reuses the canvas, hence the WebGL context and its last blending: start from the defaults that three assumes.
  renderer.resetState();
  const renderResources = createIslesRenderResourcesV270(), sharedResources = renderResources.scope();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor("#1d3a40");
  installIslesFilmV1(renderer);
  const scene = new Scene();
  // Only the picture on screen takes the film curve, never the background read by a cloak.
  scene.onBeforeRender = (_renderer, _scene, _camera, target) => { haze.copy(fog.color); if (!target) filmIslesColorV1(fog.color, renderer.toneMappingExposure); };
  scene.onAfterRender = () => { fog.color.copy(haze); };
  const uniforms = createCutawayUniforms(), haze = new Color();
  const view = new OrthographicCamera(-10, 10, 10, -10, 0.1, camera.distance + 340);
  const firstPersonView = new PerspectiveCamera(75, 1, .06, camera.distance + 340);
  let activeView: OrthographicCamera | PerspectiveCamera = view;
  const hemi = new HemisphereLight("#dfeee6", "#3b4a32", 1.1);
  const sun = new DirectionalLight("#fff1d6", 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160}); sun.shadow.normalBias = 0.045;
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
  const surfaces = createIslesFpsSurfacesV1(scene, sharedResources, t, skyColor, islesGroundDetailUniformV1(LOOK.overview));
  // Story ISLES-LOT-AA, QA only (QA build under webdriver): switch the ground anti-tiling (off = the look before lot AA).
  if (process.env.NEXT_PUBLIC_ISLES_V1_QA === "1" && typeof navigator !== "undefined" && navigator.webdriver && typeof window !== "undefined")
    (window as unknown as {__islesAntiTilingV1?: unknown}).__islesAntiTilingV1 = {set: (level: IslesAntiTilingLevelV1) => surfaces.setAntiTiling(level), state: () => surfaces.antiTiling()};
  // The water tiles are drawn flat at -1.5 m: a low tide never lowers the sea down to them.
  const SEA_DROP_MAX = 1.2;
  const sea = new Mesh<BufferGeometry, MeshLambertMaterial>(new PlaneGeometry(Math.min(width, 1200) + 400, Math.min(depth, 1200) + 400), withCutaway(new MeshLambertMaterial({color: "#2a6f86", transparent: true, opacity: 0.72, side: DoubleSide, forceSinglePass: true}), uniforms, false, false, false, false, {material: "water"}));
  surfaces.finish(sea.material, "water");
  // Story ISLES-RENDU-C: depth of the water around the hunter, and the sea at eye level, whose rings follow the swell.
  const flatSea = sea.geometry, islesWater = createIslesWaterMapV1(t, (tx, tz) => {
    const ground = groundOfV1(map, tx, tz);
    if (tx < 0 || tz < 0 || tx >= map.width || tz >= map.depth) return ISLES_WATER_V1.map.depthMeters;
    if (kindAtV1(map, tx, tz) === "ford" && ground.top > POND_OVER_SEA) return POND_SHEET;
    return Math.max(0, SEA_LEVEL_V1 - ground.top);
  });
  let eyeSea: BufferGeometry | undefined, wadeX = 0, wadeZ = 0, wadeAt = -1, wade = 0;
  sharedResources.own(islesWater.texture, "texture");
  sea.rotation.x = -Math.PI / 2; sea.position.set(width / 2, SEA_LEVEL_V1, depth / 2); sea.receiveShadow = true;
  scene.add(sea); sharedResources.tree(scene);
  // Under the sea (state.underwater): specks drifting around the hunter (a few pixels whatever the zoom: the camera is orthographic) and shafts of light from the surface, both additive
  // and shown only while he dives; the fog and the clear colour take the tint of the water at his depth.
  const WATER_SPECKS = 420, SPECK_BOX = 26, waterBox = new Group(); waterBox.visible = false;
  const speckSeeds = new Float32Array(WATER_SPECKS * 3);
  for (let i = 0; i < speckSeeds.length; i++) speckSeeds[i] = islesCellHashV1(i, 977, 31);
  // The attribute keeps its own copy of the array: the specks are moved in that copy.
  const speckGeometry = new BufferGeometry(); speckGeometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(WATER_SPECKS * 3), 3));
  const speckPositions = speckGeometry.getAttribute("position").array as Float32Array;
  const speckMaterial = new PointsMaterial({color: "#d8efe6", size: 2.5, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false, fog: false});
  const specks = new Points(speckGeometry, speckMaterial); specks.frustumCulled = false; specks.renderOrder = 1; waterBox.add(specks);
  // Drawn after the surface, which is opaque from below.
  // A shaft: a soft vertical band, brightest under the surface, fading to nothing at its head, its foot and along its two edges.
  const shaftPixels = new Uint8Array(16 * 64 * 4);
  for (let v = 0; v < 64; v++) for (let u = 0; u < 16; u++) {
    const across = Math.sin((u + 0.5) / 16 * Math.PI), down = Math.pow((v + 0.5) / 64, 1.6) * Math.min(1, (63.5 - v) / 22), i = (v * 16 + u) * 4;
    shaftPixels[i] = 255; shaftPixels[i + 1] = 255; shaftPixels[i + 2] = 255; shaftPixels[i + 3] = Math.round(255 * across * across * down);
  }
  const shaftTexture = new DataTexture(shaftPixels, 16, 64, RGBAFormat); shaftTexture.magFilter = LinearFilter; shaftTexture.minFilter = LinearFilter; shaftTexture.needsUpdate = true;
  const shaftMaterial = new MeshBasicMaterial({color: "#cdeedd", map: shaftTexture, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false});
  const shaftGeometry = new PlaneGeometry(1, 1); shaftGeometry.translate(0, -0.5, 0);
  const shafts = Array.from({length: 7}, (_, i) => { const shaft = new Mesh(shaftGeometry, shaftMaterial); shaft.userData.seed = islesCellHashV1(i, 41, 7); shaft.renderOrder = 1; waterBox.add(shaft); return shaft; });
  sharedResources.own(speckGeometry, "geometry"); sharedResources.own(speckMaterial, "material"); sharedResources.own(shaftGeometry, "geometry");
  sharedResources.own(shaftMaterial, "material"); sharedResources.own(shaftTexture, "texture");
  scene.add(waterBox);
  const SHALLOW_WATER = new Color("#3f9a9c"), DEEP_WATER = new Color("#0d3140"), waterTint = new Color();
  let waterReady = false, waterShown = false;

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
  interface ZoneV1 { objects: Mesh[]; triangles: number; instances: number; lod: 0 | 1; loadedTriangles: number; lights: Mesh[]; beams: Mesh[]; resources: IslesResourceScopeV270; nature?: InstancedMesh[]; furniture: FurnitureV1[]; furnitureLevel: number }
  /** One kind of prop in a zone: where each stands, its colour, and the simple volumes shown until its model is there. */
  interface FurnitureV1 { prop: string; places: Matrix4[]; tints: Color[]; volumes: Mesh[]; mesh?: InstancedMesh }
  // Night: lit windows, lamp heads and lighthouse beams, shown when the night factor passes `lightsOn`.
  const doorMaterial = withCutaway(new MeshLambertMaterial({color: "#ffffff", vertexColors: true}), uniforms);
  const doorGeometries = DOORS.colors.map(leaf => sharedResources.own(buildIslesDoorV1(DOORS.width, DOORS.height, leaf, DOORS.frameColor), "geometry"));
  // Held by the scene: a far travel releases every zone with doors at once, and the next town must find them alive (QA ISLES-VIE-B).
  sharedResources.material(doorMaterial);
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
  const windowGeometry = new BoxGeometry(1, 1, 1), lampGeometry = new CylinderGeometry(0.255, 0.225, 0.42, 6), poolGeometry = new CylinderGeometry(NIGHT.poolRadius, NIGHT.poolRadius, 0.05, 12, 1, false);
  const pondGeometry = new PlaneGeometry(1, 1); pondGeometry.rotateX(-Math.PI / 2); sharedResources.own(pondGeometry, "geometry");
  const beamGeometry = new ConeGeometry(9, NIGHT.beamLength, 12, 1, true); beamGeometry.rotateZ(Math.PI / 2); beamGeometry.translate(NIGHT.beamLength / 2, 0, 0);
  const farCrownGeometry = new OctahedronGeometry(1, LOD.crownDetail);
  let lightsShown = false;
  for (const geometry of [windowGeometry, lampGeometry, poolGeometry, beamGeometry, farCrownGeometry]) sharedResources.own(geometry, "geometry");
  for (const material of [windowMaterial, lampMaterial, poolMaterial, beamMaterial]) sharedResources.material(material);
  const loaded = new Map<string, ZoneV1>();
  // Drawn ground (islesTerrainSurfaceV1): one surface per level of detail, forgotten when it has grown past a few zones.
  const nearSurface = createMapSurfaceV1(map, 1, options.undergroundStartTz), farSurface = createMapSurfaceV1(map, LOD.terrainStep, options.undergroundStartTz);
  /** Drawn height of the ground at a point in metres. */
  const drawnGround = (x: number, z: number) => nearSurface.heightAt(x / t, z / t);
  /** How far the drawn ground stands above (or below) the rule height of the tile under a point. */
  const drawnLift = (x: number, z: number) => {
    const tx = Math.floor(x / t), tz = Math.floor(z / t);
    if (tx < 0 || tz < 0 || tx >= map.width || tz >= map.depth) return 0;
    const cell = nearSurface.cell(tx, tz);
    return cell.soft ? drawnGround(x, z) - cell.top : 0;
  };
  /** Lift of a body (or of the eye) standing at a point: the drawn lift, fading out with the height above the ground. */
  const standingLift = (x: number, y: number, z: number) => {
    const lift = drawnLift(x, z);
    if (!lift) return 0;
    const above = y - nearSurface.cell(Math.floor(x / t), Math.floor(z / t)).top;
    return above > -0.5 ? lift * Math.max(0, 1 - Math.max(0, above - 0.6) / 3) : 0;
  };
  // Ground cover and tree variety (islesTerrainLookV1.json).
  const coverGeometries: Record<string, BufferGeometry> = {
    tuft: new ConeGeometry(0.5, 0.62, 4), fern: new DodecahedronGeometry(0.5, 0), stone: unitRock, flower: new OctahedronGeometry(0.5, 0), shrub: bushGeometry,
  };
  coverGeometries.tuft.translate(0, 0.31, 0); coverGeometries.fern.scale(1, 0.45, 1); coverGeometries.fern.translate(0, 0.2, 0); coverGeometries.flower.translate(0, 1.2, 0);
  for (const name of ["tuft", "fern", "flower"]) sharedResources.own(coverGeometries[name], "geometry");
  const stoneMaterial = sharedResources.material(lambert("#ffffff", uniforms, false, {material: "mineral"}));
  const COVER_NATURE: Record<string, IslesFpsNatureShapeV1> = {tuft: "tuft", fern: "fern", stone: "rock", flower: "flower", shrub: "bush"};
  const coverColors = new Map<string, Color[]>();
  const paletteOf = (key: string, hexes: string[]) => { if (!coverColors.has(key)) coverColors.set(key, hexes.map(hex => new Color(hex))); return coverColors.get(key)!; };
  const crownPalette = (kind: string) => paletteOf("crown:" + kind, LOOK.trees.crowns[kind] ?? LOOK.trees.crowns.tree);
  const zoneCountX = Math.ceil(map.width / ISLES_ZONE_TILES_V1), zoneCountZ = Math.ceil(map.depth / ISLES_ZONE_TILES_V1);
  const streamRadius = options.streamRadius ?? 3;

  function buildZone(zx: number, zz: number, lod: 0 | 1 = 0): ZoneV1 {
    const x0 = zx * ISLES_ZONE_TILES_V1, z0 = zz * ISLES_ZONE_TILES_V1, far = lod === 1;
    const zone: ZoneV1 = {objects: [], triangles: 0, instances: 0, lod, loadedTriangles: 0, lights: [], beams: [], furniture: [], furnitureLevel: lod ? 2 : 1, resources: renderResources.scope()};
    if (nearSurface.size > 400000) nearSurface.clear();
    if (farSurface.size > 200000) farSurface.clear();
    const geometry = buildZoneGeometry(map, x0, z0, far ? LOD.terrainStep : 1, far ? farSurface : nearSurface);
    if (geometry) {
      const mesh = new Mesh(geometry, terrain); mesh.castShadow = !far; mesh.receiveShadow = true; mesh.name = "zone-" + x0 + "-" + z0;
      zone.objects.push(mesh); zone.triangles = geometry.getAttribute("position").count / 3;
    }
    const cells: Record<"tree" | "bush" | "crate", [number, number][]> = {tree: [], bush: [], crate: []};
    for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
      const kind = kindAtV1(map, tx, tz);
      // A block that carries a drawn piece of furniture (the inside of a building) shows the piece, not a crate.
      if (isTreeKindV1(kind)) cells.tree.push([tx, tz]); else if (isShrubKindV1(kind)) cells.bush.push([tx, tz]);
      else if (kind === "crate" && !PROP_SHAPES[(map.sample?.(tx, tz) as {prop?: string} | undefined)?.prop ?? ""]) cells.crate.push([tx, tz]);
    }
    const instance = (shape: BufferGeometry, material: MeshLambertMaterial, list: [number, number][],
      place: (tx: number, tz: number) => [number, number, number, number, number, number, number], tint?: (tx: number, tz: number) => Color,
      nature?: (tx: number, tz: number) => IslesFpsNatureShapeV1) => {
      if (!list.length) return;
      const mesh = new InstancedMesh(shape, material, list.length);
      list.forEach(([tx, tz], i) => {
        const [x, y, z, sx, sy, sz, rot] = place(tx, tz);
        p.set(x, y, z); s.set(sx, sy, sz); q.setFromAxisAngle(up, rot); matrix.compose(p, q, s); mesh.setMatrixAt(i, matrix);
        if (tint) mesh.setColorAt(i, tint(tx, tz));
      });
      if (nature) mesh.userData.islesNature = list.map(([tx, tz]) => nature(tx, tz));
      mesh.castShadow = !far; mesh.receiveShadow = true; zone.objects.push(mesh); zone.instances += list.length;
      zone.loadedTriangles += list.length * triangleCount(shape);
    };
    const triangleCount = (shape: BufferGeometry) => (shape.index ? shape.index.count : shape.getAttribute("position").count) / 3;
    // `base`: the ground something stands on, as drawn. `tall`: the rule height of a tree or a shrub over its rule ground.
    const base = (tx: number, tz: number) => nearSurface.centre(tx, tz);
    const tall = (tx: number, tz: number) => heightAtV1(map, tx, tz) - groundOfV1(map, tx, tz).top;
    // No two trees alike: height, width and place on the tile vary with the tile (islesTerrainLookV1 `trees`).
    const TREES = LOOK.trees;
    const high = (tx: number, tz: number) => tall(tx, tz) * (1 + (islesCellHashV1(tx, tz, 3) - 0.5) * 2 * TREES.heightJitter);
    const wide = (tx: number, tz: number) => 1 + (islesCellHashV1(tx, tz, 4) - 0.5) * 2 * TREES.widthJitter;
    const offX = (tx: number, tz: number) => (tx + .5) * t + (islesCellHashV1(tx, tz, 5) - 0.5) * 2 * TREES.offsetMeters;
    const offZ = (tx: number, tz: number) => (tz + .5) * t + (islesCellHashV1(tx, tz, 6) - 0.5) * 2 * TREES.offsetMeters;
    const foot = (tx: number, tz: number) => nearSurface.cell(tx, tz).soft ? drawnGround(offX(tx, tz), offZ(tx, tz)) : base(tx, tz);
    const pick = (colors: Color[], tx: number, tz: number, channel = 7) => colors[Math.floor(islesCellHashV1(tx, tz, channel) * colors.length) % colors.length];
    if (!far) instance(trunkGeometry, trunkMaterial, cells.tree, (tx, tz) => [offX(tx, tz), foot(tx, tz) + high(tx, tz) * 0.3, offZ(tx, tz), wide(tx, tz), high(tx, tz) * 0.6, wide(tx, tz), 0], undefined, () => "trunk");
    const crown = (tx: number, tz: number): [number, number, number, number, number, number, number] => {
      const kind = kindAtV1(map, tx, tz), h = high(tx, tz), w = wide(tx, tz), x = offX(tx, tz), z = offZ(tx, tz), y = foot(tx, tz), turn = hash(tx, tz) * 6;
      // Pines are narrow and tall, palms a small tuft, broadleaves a wide crown.
      // A cactus is a green column, a burnt tree keeps only a stump of crown.
      if (kind === "cactus") return [x, y + h * 0.55, z, 0.3 * w, h * 0.5, 0.3 * w, turn];
      if (kind === "deadtree") return [x, y + h - 0.4, z, 0.22, 0.4, 0.22, turn];
      if (kind === "pine") { const cone = Math.min(h * 0.42, 3 + h * 0.12); return [x, y + h - cone, z, 0.85 * w, cone, 0.85 * w, turn]; }
      if (kind === "palm") return [x, y + h - 0.8, z, 1.25 * w, 0.8, 1.25 * w, turn];
      const ball = Math.min(h * 0.4, 1.7 * (0.8 + w * 0.3));
      return [x, y + h - ball, z, 1.15 * w, ball, 1.15 * w, turn];
    };
    const crownTint = (tx: number, tz: number) => { const kind = kindAtV1(map, tx, tz); return pick(crownPalette(kind === "pine" || kind === "palm" || kind === "cactus" || kind === "deadtree" ? kind : "tree"), tx, tz); };
    instance(far ? farCrownGeometry : crownGeometry, crownMaterial, cells.tree, crown, crownTint, far ? undefined : (tx, tz) => { const kind = kindAtV1(map, tx, tz); return kind === "pine" || kind === "palm" || kind === "cactus" || kind === "deadtree" ? kind : "tree"; });
    // Broadleaf trees: some carry a second, lower crown to one side, so that a wood is not a row of identical balls.
    if (!far) instance(crownGeometry, crownMaterial, cells.tree.filter(([tx, tz]) => kindAtV1(map, tx, tz) === "tree" && islesCellHashV1(tx, tz, 8) < TREES.secondCrownShare), (tx, tz) => {
      const [x, y, z, sx, sy] = crown(tx, tz), turn = islesCellHashV1(tx, tz, 9) * Math.PI * 2;
      return [x + Math.cos(turn) * sx * 0.75, y - sy * 0.55, z + Math.sin(turn) * sx * 0.75, sx * 0.7, sy * 0.7, sx * 0.7, turn];
    }, (tx, tz) => pick(crownPalette("tree"), tx, tz, 10), () => "tree");
    if (!far) instance(bushGeometry, leafMaterial, cells.bush, (tx, tz) => { const w = wide(tx, tz); return [offX(tx, tz), foot(tx, tz) + 0.35, offZ(tx, tz), 1.3 * w, 0.8 * (2 - w), 1.3 * w, hash(tx, tz) * 6]; },
      (tx, tz) => { const kind = kindAtV1(map, tx, tz); return pick(crownPalette(kind === "reed" || kind === "crop" ? kind : "bush"), tx, tz); },
      (tx, tz) => { const kind = kindAtV1(map, tx, tz); return kind === "reed" || kind === "crop" ? "reed" : "bush"; });
    // Ground cover: tufts, ferns, flowers, stones and low shrubs scattered in drifts on open ground, never on a prop.
    if (!far) {
      const scattered = new Map<string, {cells: [number, number][]; place: [number, number, number, number, number, number, number][]; tint: Color[]}>();
      for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
        const cell = nearSurface.cell(tx, tz), covers = cell.soft ? LOOK.cover[cell.kind] : undefined;
        if (!covers || kindAtV1(map, tx, tz) !== cell.kind || (map.sample && (map.sample(tx, tz) as {prop?: string}).prop)) continue;
        covers.forEach((cover, index) => {
          const count = islesCoverCountV1(cover, tx, tz, t, 20 + index * 7);
          if (!count || !coverGeometries[cover.shape]) return;
          const list = scattered.get(cover.shape) ?? {cells: [], place: [], tint: []}, colors = paletteOf("cover:" + cell.kind + ":" + index, cover.colors);
          for (let n = 0; n < count; n++) {
            const channel = 40 + index * 16 + n * 4, x = (tx + 0.1 + islesCellHashV1(tx, tz, channel) * 0.8) * t, z = (tz + 0.1 + islesCellHashV1(tx, tz, channel + 1) * 0.8) * t;
            const size = cover.size[0] + (cover.size[1] - cover.size[0]) * islesCellHashV1(tx, tz, channel + 2), squat = cover.shape === "stone" ? 0.6 : 1;
            list.cells.push([tx, tz]); list.place.push([x, drawnGround(x, z) + (cover.shape === "stone" ? size * 0.15 : 0), z, size, size * squat, size, islesCellHashV1(tx, tz, channel + 3) * 6]);
            list.tint.push(colors[Math.floor(islesCellHashV1(tx, tz, channel + 2) * 97) % colors.length]);
          }
          scattered.set(cover.shape, list);
        });
      }
      for (const [shape, list] of scattered) {
        let next = 0, tinted = 0;
        instance(coverGeometries[shape], shape === "stone" ? stoneMaterial : leafMaterial, list.cells, () => list.place[next++], () => list.tint[tinted++], () => COVER_NATURE[shape]);
        const mesh = zone.objects[zone.objects.length - 1]; mesh.castShadow = false;
      }
    }
    if (!far) instance(crateGeometry, crateMaterial, cells.crate, (tx, tz) => [(tx + .5) * t, base(tx, tz) + 0.5, (tz + .5) * t, 1, 1, 1, hash(tx, tz) * 0.6]);
    // Small props of the streamed world (islesPropsV1.ts): one instanced volume per kind and per zone.
    // Night lights of the zone: lamp posts, windows on the faces of tall buildings, the lantern of a lighthouse.
    const doors: [number, number, number, number][] = [];
    // Still water above the sea (a park pond, a pool, a marsh): a sheet of the sea's own water just under its banks.
    const ponds: [number, number][] = [];
    const lamps: [number, number][] = [], windows: [number, number, number, number, number][] = [], towers: [number, number, number][] = [];
    for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
      const kind = kindAtV1(map, tx, tz);
      if (map.sample && (map.sample(tx, tz) as {prop?: string}).prop === "lamp") lamps.push([tx, tz]);
      if (kind === "ford" && heightAtV1(map, tx, tz) > POND_OVER_SEA) ponds.push([tx, tz]);
      // A lighthouse: a pillar standing `lighthouseMinHeight` over the ground four tiles around (a lookout tower stays dark).
      if (kind === "pillar" && heightAtV1(map, tx, tz) - Math.min(...[[4, 0], [-4, 0], [0, 4], [0, -4]].map(([dx, dz]) => base(Math.max(0, Math.min(map.width - 1, tx + dx)), Math.max(0, Math.min(map.depth - 1, tz + dz))))) >= NIGHT.lighthouseMinHeight
        && !towers.some(([ax, az]) => Math.abs(ax - tx) < 6 && Math.abs(az - tz) < 6)) towers.push([tx, tz, heightAtV1(map, tx, tz)]);
      if (kind !== "building" && kind !== "roof") continue;
      if (!far && map.sample) for (const [dx, dz] of islesDoorSidesV1(DOORS, (x, z) => map.sample!(x, z), tx, tz)) doors.push([tx, tz, dx, dz]);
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
    if (ponds.length) {
      const sheet = new InstancedMesh(pondGeometry, sea.material, ponds.length);
      ponds.forEach(([tx, tz], i) => { p.set((tx + .5) * t, heightAtV1(map, tx, tz) + POND_SHEET, (tz + .5) * t); q.identity(); s.set(t, 1, t); matrix.compose(p, q, s); sheet.setMatrixAt(i, matrix); });
      sheet.castShadow = false; sheet.receiveShadow = true; zone.objects.push(sheet); zone.instances += ponds.length; zone.loadedTriangles += ponds.length * triangleCount(pondGeometry);
    }
    // Doors (islesDoorV1): casing, canopy, step and panelled leaf, standing on the ground the facade looks on.
    doorGeometries.forEach((shape, colour) => {
      const mine = doors.filter(([tx, tz]) => Math.floor(islesCellHashV1(tx, tz, 61) * doorGeometries.length) === colour); if (!mine.length) return;
      const mesh = new InstancedMesh(shape, doorMaterial, mine.length);
      mine.forEach(([tx, tz, dx, dz], i) => {
        p.set((tx + .5 + dx * .5) * t, base(tx + dx, tz + dz), (tz + .5 + dz * .5) * t); q.setFromAxisAngle(up, Math.atan2(dx, dz)); s.setScalar(1); matrix.compose(p, q, s); mesh.setMatrixAt(i, matrix);
      });
      mesh.castShadow = false; mesh.receiveShadow = true; zone.objects.push(mesh); zone.instances += mine.length; zone.loadedTriangles += mine.length * triangleCount(shape);
    });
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
      // Paint of the town streets (ISLES-VIE-B): the zebra of a crossing, the dashed middle line of a carriageway two
      // tiles wide or more, and the kerb stone where a pavement meets the carriageway.
      const markOf = (tx: number, tz: number) => { const t = map.sample!(tx, tz) as {kind: string; mark?: number}; return t.kind === "road" ? t.mark ?? 0 : 0; };
      const lane = (tx: number, tz: number) => { const mark = markOf(tx, tz); return mark === 3 || mark === 4; };
      const paint: [number, number, number, number, number, number, number, string][] = [];
      const run = (tx: number, tz: number, dx: number, dz: number) => { let k = 0; while (k < 12 && lane(tx + dx * (k + 1), tz + dz * (k + 1))) k++; return k; };
      for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
        const mark = markOf(tx, tz);
        if (!mark) continue;
        const cx = (tx + .5) * t, cz = (tz + .5) * t, y = base(tx, tz) + 0.03;
        if (mark === 2) {
          // The bars run with the traffic, side by side across the way the walkers go.
          const alongX = lane(tx - 1, tz) || lane(tx + 1, tz) || markOf(tx - 1, tz) === 2 || markOf(tx + 1, tz) === 2;
          for (const o of [-0.65, 0, 0.65]) paint.push(alongX ? [cx, y, cz + o * t / 2, t * 0.92, 0.02, t * 0.16, 0, "#f2f0e8"] : [cx + o * t / 2, y, cz, t * 0.16, 0.02, t * 0.92, 0, "#f2f0e8"]);
          continue;
        }
        if (mark === 5) {
          // A car park (the rows of the generator): bays two tiles deep centred on the row where the cars stand, from the
          // middle of row 0 to the middle of row 2, then the aisle; a white line between two bays, one per tile, and their ends.
          // The rows follow the plan of the data of the places (ISLES-FINITIONS-MONDE), as the generator lays them out.
          const {role, rang} = islesLieuxMondeParkingRowV1(CAR_PARK_PLAN, tz), x0 = tx * t + 0.07;
          if (role === "voiture") paint.push([x0, y, cz, 0.12, 0.02, t, 0, "#f2f0e8"]);
          else if (role === "bout") {
            const head = rang < CAR_PARK_PLAN.voitureRang, mid = tz * t + t / 2, from = head ? mid : tz * t, to = head ? (tz + 1) * t : mid;
            paint.push([x0, y, (from + to) / 2, 0.12, 0.02, to - from, 0, "#f2f0e8"], [cx, y, mid, t, 0.02, 0.12, 0, "#f2f0e8"]);
          }
          continue;
        }
        if (mark >= 3) {
          const ex = run(tx, tz, 1, 0) + run(tx, tz, -1, 0), ez = run(tx, tz, 0, 1) + run(tx, tz, 0, -1);
          // The road runs along its longer stretch; its width is the other one.
          const alongX = ex >= ez, before = alongX ? run(tx, tz, 0, -1) : run(tx, tz, -1, 0), width = (alongX ? ez : ex) + 1, along = alongX ? tx : tz;
          if (width < 2 || width > 8 || Math.floor(along / 2) % 2) continue;
          const middle = width / 2;
          if (width % 2 === 1 && before === Math.floor(middle)) paint.push(alongX ? [cx, y, cz, t * 0.9, 0.02, 0.14, 0, "#f2f0e8"] : [cx, y, cz, 0.14, 0.02, t * 0.9, 0, "#f2f0e8"]);
          else if (width % 2 === 0 && before === middle - 1) paint.push(alongX ? [cx, y, cz + t / 2, t * 0.9, 0.02, 0.14, 0, "#f2f0e8"] : [cx + t / 2, y, cz, 0.14, 0.02, t * 0.9, 0, "#f2f0e8"]);
          continue;
        }
        // Pavement: a kerb stone on each side that meets the carriageway.
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (lane(tx + dx, tz + dz))
          paint.push(dx ? [cx + dx * t * 0.46, y + 0.06, cz, 0.16, 0.14, t, 0, "#d8d4ca"] : [cx, y + 0.06, cz + dz * t * 0.46, t, 0.14, 0.16, 0, "#d8d4ca"]);
      }
      if (paint.length) {
        const tints = new Map<string, Color>();
        let k = 0, c = 0;
        instance(unitBox, propMaterialFor("road-paint"), paint.map(() => [0, 0] as [number, number]), () => { const [x, y, z, sx, sy, sz, r] = paint[k++]; return [x, y + sy / 2, z, sx, sy, sz, r]; },
          () => { const hex = paint[c++][7]; let color = tints.get(hex); if (!color) { color = new Color(hex); tints.set(hex, color); } return color; });
      }
      const props = new Map<string, [number, number][]>();
      for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
        const prop = (map.sample(tx, tz) as {prop?: string}).prop;
        if (prop && PROP_SHAPES[prop]) { const list = props.get(prop) ?? []; list.push([tx, tz]); props.set(prop, list); }
      }
      for (const [prop, list] of props) {
        const shape = PROP_SHAPES[prop], material = propMaterialFor(prop);
        // Turned by the rules of the street when one applies (a parked car along its kerb, a bus shelter open on the road);
        // otherwise cars, benches and containers line up by quarter turns, and barrels, rocks and tents turn freely.
        const turns = new Map<number, number>();
        const turnOf = (tx: number, tz: number): number => {
          const key = tz * map.width + tx; let angle = turns.get(key);
          const facing = (map.sample!(tx, tz) as {facing?: number}).facing;
          if (angle === undefined && typeof facing === "number") { angle = facing; turns.set(key, angle); }
          if (angle === undefined) { angle = islesPropFacingV1(options.propFacing, (x, z) => map.sample!(x, z), tx, tz, prop as IslesPropKindV1, hash(tx, tz), !!shape.align); turns.set(key, angle); }
          return angle;
        };
        const first = zone.objects.length, paints = decorTintsV1(prop, shape.parts[0].colors);
        if (decorSheetOfV1(prop)) zone.furniture.push({prop, volumes: [], places: list.map(([tx, tz]) => new Matrix4().makeRotationY(turnOf(tx, tz)).setPosition((tx + .5) * t, base(tx, tz), (tz + .5) * t)),
          tints: list.map(([tx, tz]) => new Color(paints[Math.floor(hash(tz, tx) * paints.length) % paints.length]))});
        // One instanced mesh per geometry of the prop: its parts of that geometry, for every tile that carries the prop.
        for (const [kind, geometry] of [["box", unitBox], ["cylinder", unitCylinder], ["cone", unitCone], ["rock", unitRock]] as const) {
          const parts = shape.parts.filter(part => part.shape === kind);
          if (!parts.length) continue;
          const entries = list.flatMap(tile => parts.map(() => tile)), tints = parts.map(part => part.colors.map(c => new Color(c)));
          let placed = 0, tinted = 0;
          instance(geometry, material, entries, (tx, tz) => {
            const part = parts[placed++ % parts.length], [sx, sy, sz] = part.size, [ox, oy, oz] = part.at ?? [0, 0, 0];
            const angle = turnOf(tx, tz), cos = Math.cos(angle), sin = Math.sin(angle);
            return [(tx + .5) * t + ox * cos + oz * sin, base(tx, tz) + oy + sy / 2, (tz + .5) * t - ox * sin + oz * cos, sx, sy, sz, angle];
          }, (tx, tz) => { const colors = tints[tinted++ % parts.length]; return colors[Math.floor(hash(tz, tx) * colors.length) % colors.length]; }, kind === "rock" && !far ? () => "rock" : undefined);
        }
        if (decorSheetOfV1(prop)) zone.furniture.at(-1)!.volumes = zone.objects.slice(first);
      }
    }
    zone.loadedTriangles += zone.triangles;
    for (const object of zone.objects) { zone.resources.tree(object); scene.add(object); }
    furnish(zone);
    return zone;
  }
  /** Gives the props of a zone their models (islesDecorKitV1) as soon as their sheet is read; asks for it the first time. */
  const decorSheets = new Map<string, DecorSheetV1 | null>(), decorMaterials = new Map<string, Material>();
  function furnish(zone: ZoneV1) {
    if (!options.decor) return;
    for (const item of zone.furniture) {
      const name = decorSheetOfV1(item.prop)!;
      if (item.mesh) continue;
      if (!decorSheets.has(name)) {
        decorSheets.set(name, null);
        void modelCache.bind(decorUrlV1(name), undefined, sharedResources, gltf => {
          decorSheets.set(name, readDecorSheetV1(gltf.scene)); sharedResources.tree(gltf.scene);
          for (const other of loaded.values()) furnish(other);
        });
      }
      const sheet = decorSheets.get(name), shape = sheet?.shapes.get(item.prop);
      if (!sheet || !shape) continue;
      const {levels, scale} = shape, size = new Vector3(scale, scale, scale);
      let material = decorMaterials.get(item.prop);
      if (!material) {
        material = decorMaterialV1(withCutaway(sheet.material.clone(), uniforms, false, true, false, false, islesTileVisionSignatureV268(item.prop)));
        decorMaterials.set(item.prop, sharedResources.material(material));
      }
      const mesh = item.mesh = new InstancedMesh(levels[zone.furnitureLevel] ?? levels[0], material, item.places.length);
      item.places.forEach((place, i) => { mesh.setMatrixAt(i, place.scale(size)); mesh.setColorAt(i, item.tints[i]); });
      mesh.name = "decor-" + item.prop; mesh.castShadow = zone.lod === 0; mesh.receiveShadow = true;
      if (item.volumes.some(volume => volume.userData.islesNature)) dropNature(zone); // Drawn for the volumes: made again without them.
      for (const volume of item.volumes) { scene.remove(volume); zone.objects.splice(zone.objects.indexOf(volume), 1); }
      item.volumes = []; zone.objects.push(zone.resources.tree(mesh)); scene.add(mesh);
    }
  }
  /** Full detail around an eye at ground level, less further away. */
  function detailFurniture(eyeLevel: boolean, x: number, z: number, quality: "low" | "medium" | "high", relief: boolean) {
    const size = ISLES_ZONE_TILES_V1 * t;
    for (const [key, zone] of loaded) {
      const [zx, zz] = key.split(":").map(Number), away = Math.hypot(Math.max(zx * size - x, 0, x - (zx + 1) * size), Math.max(zz * size - z, 0, z - (zz + 1) * size));
      const level = decorLevelV1(zone.lod === 1 || relief, eyeLevel, away, quality);
      if (level === zone.furnitureLevel) continue;
      zone.furnitureLevel = level;
      for (const {prop, mesh} of zone.furniture) if (mesh) mesh.geometry = decorSheets.get(decorSheetOfV1(prop)!)!.shapes.get(prop)!.levels[level] ?? mesh.geometry;
    }
  }
  const slowness: IslesReliefV1 = {last: 0, slow: 0, on: false};
  let reliefShown = false, cssPixels = 1;
  /** Story ISLES-RENDU-B: leaves, blades and worn stones of the zones around the eye. They take the matrices of the volumes they
   * stand for, which are only hidden: the view from above never draws, builds or pays for them. */
  const natureGeometries = new Map<string, BufferGeometry>();
  const natureGeometry = (shape: IslesFpsNatureShapeV1) => {
    let geometry = natureGeometries.get(shape);
    if (!geometry) { geometry = sharedResources.own(islesFpsNatureGeometryV1(shape), "geometry"); natureGeometries.set(shape, geometry); }
    return geometry;
  };
  let leafyMaterial: MeshLambertMaterial | null = null, crownLeafMaterial: MeshLambertMaterial | null = null, bladeMaterial: MeshLambertMaterial | null = null;
  const leafWind: IslesFpsWindUniformsV1 = {uIslesWind: {value: new Vector3(.94, .34, .05)}, uIslesWindTime: {value: 0}, uIslesEye: {value: new Vector3()},
    uIslesLeafFade: {value: new Vector3(0, 1, 0)}, uIslesLay: surfaces.air.uIslesLay, uIslesLayShare: surfaces.air.uIslesLayShare};
  const leaves = (short: boolean, canopy = false) => {
    const make = () => sharedResources.material(islesFpsLeafMaterialV1(withCutaway(new MeshLambertMaterial({color: "#ffffff", vertexColors: true, side: DoubleSide}),
      uniforms, false, true, canopy, false, {material: "vegetation"}), leafWind, short));
    return short ? bladeMaterial ??= make() : canopy ? crownLeafMaterial ??= make() : leafyMaterial ??= make();
  };
  function dropNature(zone: ZoneV1) {
    for (const mesh of zone.nature ?? []) { scene.remove(mesh); mesh.dispose(); }
    zone.nature = undefined;
  }
  const NATURE_GRASS = natureLook.grass as unknown as Record<string, {perTile: number; height: [number, number]}>;
  function buildNature(zone: ZoneV1, zx: number, zz: number): InstancedMesh[] {
    const meshes: InstancedMesh[] = [], color = new Color(), add = (shape: IslesFpsNatureShapeV1, material: Material, count: number, shadow: boolean) => {
      const mesh = new InstancedMesh(natureGeometry(shape), material, count); mesh.castShadow = shadow; mesh.userData.islesShadow = shadow; mesh.receiveShadow = true; mesh.name = "isles-fps-nature-" + shape;
      meshes.push(mesh); return mesh;
    };
    for (const object of zone.objects) {
      const shapes = object.userData.islesNature as IslesFpsNatureShapeV1[] | undefined, base = object as InstancedMesh;
      if (!shapes) continue;
      for (const shape of new Set(shapes)) {
        const at = shapes.flatMap((name, i) => name === shape ? [i] : []);
        const mesh = add(shape, islesFpsNatureLeafyV1(shape) ? leaves(false, base.material === crownMaterial) : base.material as Material, at.length, base.castShadow);
        at.forEach((from, i) => { base.getMatrixAt(from, matrix); mesh.setMatrixAt(i, matrix); if (base.instanceColor) { base.getColorAt(from, color); mesh.setColorAt(i, color); } });
      }
    }
    // Grass between the plants of the map, on open soft ground only.
    const x0 = zx * ISLES_ZONE_TILES_V1, z0 = zz * ISLES_ZONE_TILES_V1, squares = new Map<string, [number, number, number, number, number, Color][]>(), side = natureLook.grassCell;
    for (let tz = z0; tz < Math.min(map.depth, z0 + ISLES_ZONE_TILES_V1); tz++) for (let tx = x0; tx < Math.min(map.width, x0 + ISLES_ZONE_TILES_V1); tx++) {
      const cell = nearSurface.cell(tx, tz), rule = cell.soft ? NATURE_GRASS[cell.kind] : undefined;
      if (!rule || kindAtV1(map, tx, tz) !== cell.kind || (map.sample && (map.sample(tx, tz) as {prop?: string}).prop)) continue;
      const cover = LOOK.cover[cell.kind]?.findIndex(item => item.shape === "tuft") ?? -1;
      if (cover < 0) continue;
      const colors = paletteOf("cover:" + cell.kind + ":" + cover, LOOK.cover[cell.kind]![cover].colors), bare = islesPatchNoiseV1(tx * t, tz * t, 9, 5);
      const square = Math.floor((tx - x0) / side) + ":" + Math.floor((tz - z0) / side), spots = squares.get(square) ?? []; squares.set(square, spots);
      for (let n = 0; n < rule.perTile; n++) {
        // Thin drifts and worn places, so that a meadow is not a carpet.
        if (islesCellHashV1(tx, tz, 200 + n * 5) > .35 + bare) continue;
        const x = (tx + islesCellHashV1(tx, tz, 201 + n * 5)) * t, z = (tz + islesCellHashV1(tx, tz, 202 + n * 5)) * t, tall = islesCellHashV1(tx, tz, 203 + n * 5);
        spots.push([x, drawnGround(x, z) - .03, z, rule.height[0] + (rule.height[1] - rule.height[0]) * tall * (.5 + .7 * bare), islesCellHashV1(tx, tz, 204 + n * 5) * 6.3, colors[Math.floor(tall * 97) % colors.length]]);
      }
    }
    for (const [square, spots] of squares) {
      if (!spots.length) continue;
      const mesh = add("blades", leaves(true), spots.length, false), [cx, cz] = square.split(":").map(Number), half = side * t / 2;
      mesh.userData.islesGrassAt = [(x0 + cx * side) * t + half, (z0 + cz * side) * t + half, half];
      spots.forEach(([x, y, z, size, turn, tint], i) => { p.set(x, y, z); s.set(.75 + size * .5, size, .75 + size * .5); q.setFromAxisAngle(up, turn); matrix.compose(p, q, s); mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, tint); });
    }
    return meshes;
  }
  let natureShown = false;
  function applyNature(enabled: boolean, eye: {x: number; y: number; z: number}, wind: number, seconds: number, still: boolean, quality: "low" | "medium" | "high", above = 0) {
    if (!enabled && !natureShown) return;
    natureShown = enabled;
    // From above everything on the screen is dressed, `above` metres around the hunter; only a low setting keeps bare ground.
    const range = above ? {reach: above, keep: above + 34, grass: natureLook.quality[quality].grass && above} : natureLook.quality[quality];
    leafWind.uIslesLeafFade.value.set(range.grass * (above ? .9 : .55), Math.max(1, range.grass), 0);
    leafWind.uIslesEye.value.set(eye.x, eye.y, eye.z); leafWind.uIslesWindTime.value = still ? 0 : seconds % 3600; leafWind.uIslesWind.value.z = still ? 0 : Math.min(.34, .03 + wind * .012);
    const size = ISLES_ZONE_TILES_V1 * t; let budget = natureLook.perFrame;
    const zones = [...loaded].map(([key, zone]) => { const [zx, zz] = key.split(":").map(Number);
      return {zone, zx, zz, away: Math.hypot(Math.max(zx * size - eye.x, 0, eye.x - (zx + 1) * size), Math.max(zz * size - eye.z, 0, eye.z - (zz + 1) * size))}; }).sort((a, b) => a.away - b.away);
    for (const {zone, zx, zz, away} of zones) {
      if (zone.nature && away > range.keep) dropNature(zone);
      // The zone under the feet is dressed at once; its neighbours follow, one per image.
      if (enabled && !zone.nature && zone.lod === 0 && away < range.reach && (away === 0 || budget-- > 0)) { zone.nature = buildNature(zone, zx, zz); for (const mesh of zone.nature) scene.add(mesh); }
      const dressed = enabled && !!zone.nature && (away < range.reach + 8 || away === 0);
      for (const mesh of zone.nature ?? []) {
        const grass = mesh.userData.islesGrassAt as [number, number, number] | undefined;
        mesh.visible = dressed && (!grass || Math.hypot(Math.max(0, Math.abs(eye.x - grass[0]) - grass[2]), Math.max(0, Math.abs(eye.z - grass[1]) - grass[2])) < range.grass);
        if (mesh.userData.islesShadow) mesh.castShadow = away < natureLook.shadowReach;
      }
      for (const object of zone.objects) if (object.userData.islesNature) object.visible = !dressed;
    }
  }
  function dropZone(zone: ZoneV1) {
    for (const object of zone.objects) scene.remove(object);
    dropNature(zone);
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
  const modelCache = createIslesModelCacheV270<GLTF>(url => loadIslesModelV270(url, loader), renderResources);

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
  let modelsReady = 0;
  const modelDimensions=new Map<string,{width:number;height:number;length:number}>();
  /** Replaces the simple volume of a person by its modelled body (islesHumanBodyV1), once loaded. The volume only shows if the file
   * is missing. `still`: a body nobody moves (a host held by the resin). */
  function attachHuman(slot: Slot, entity: IslesViewEntityV1, shell: Group, volume: Group, still?: IslesBodyPoseV1): void {
    if (!options.models) return;
    const type = entity.kind === "npc" ? entity.model : undefined, look = entity.person;
    volume.visible = false;
    void modelCache.bind(humanUrlV1(humanBodyForV1(type, entity.id, entity.kind === "human" || !entity.surrendered && !still)), HUMAN_WEAPONS_URL_V1, slot.resources, (gltf, weapons) => {
      const model = slot.resources.tree(cloneSkinned(gltf.scene)), rig = humanRigV1(model);
      if (!rig) return;
      const signature = islesEntityVisionSignatureV268(entity), dress = (material: Material) => slot.resources.material(withCutaway(material.clone(), uniforms, true, false, false, false, signature));
      const tints = {skin: look?.skin ?? "#c79a74", coat: entity.color ?? look?.coat ?? "#6b6b52", legs: look?.legs ?? "#4d5640", hair: look?.hair ?? "#3a2a1c", hat: look?.hat ?? "#3a3d3a"};
      model.traverse(object => { const mesh = object as Mesh; if (mesh.isMesh) mesh.material = tintHumanV1(dress(mesh.material as Material), tints); });
      if (look) model.scale.set(look.build, 1, 1 + (look.build - 1) * 0.7);
      shell.remove(volume); shell.add(model); forgetIslesLimbsV1(slot.object);
      const kind = humanWeaponForV1(type);
      slot.human = {rig, motion: {}, arm() {
        const source = weapons?.scene.getObjectByName(kind), fore = source?.getObjectByName(kind + "-avant");
        if (rig.gun || !source || !fore) return;
        const gun = slot.resources.tree(source.clone()); gun.traverse(object => { const mesh = object as Mesh; if (mesh.isMesh) { mesh.material = dress(mesh.material as Material); mesh.castShadow = true; } });
        armHumanV1(rig, gun, fore.position, kind === "pistolet");
      }};
      if (still) { humanDetailV1(rig, 20); poseHumanV1(rig, still, 0, 0, false); }
      modelsReady++;
    }).then(() => { if (!slot.human) volume.visible = true; });
  }
  /** Scars of a season legendary: slashes across the back (at 62 % of the height of the model, its highest points are the head
   * and the tail), over its middle third, in the model's own size. */
  function addScars(slot: Slot, look: NonNullable<IslesViewEntityV1["scars"]>, size: Box3): void {
    const scars = new Group(), material = slot.resources.material(lambert(look.color, uniforms));
    const long = size.max.z - size.min.z >= size.max.x - size.min.x, length = long ? size.max.z - size.min.z : size.max.x - size.min.x, across = long ? size.max.x - size.min.x : size.max.z - size.min.z;
    for (let i = 0; i < look.count; i++) {
      const along = (i - (look.count - 1) / 2) * length * 0.32 / Math.max(1, look.count - 1);
      const scar = new Mesh(new BoxGeometry(across * look.width, look.depth, Math.max(0.06, length * 0.025)), material);
      scar.position.set(long ? (size.min.x + size.max.x) / 2 : along, size.min.y + (size.max.y - size.min.y) * 0.62, long ? along : (size.min.z + size.max.z) / 2);
      scar.rotation.y = (long ? 0 : Math.PI / 2) + (i % 2 ? 0.45 : -0.45);
      scars.add(scar);
    }
    slot.object.add(slot.resources.tree(scars));
  }
  /** Replaces the simple volume of a hunter by its sculpted body, once loaded (islesYautjaBodyV1). */
  function attachYautja(slot: Slot, entity: IslesViewEntityV1, look: string, shell: Group, volume: Group): void {
    if (!options.models || !yautjaLookV1(look)) return;
    volume.visible = false;
    void modelCache.bind(yautjaUrlV1(look), undefined, slot.resources, gltf => {
      const model = slot.resources.tree(cloneSkinned(gltf.scene)), signature = {...islesEntityVisionSignatureV268(entity), material: "yautja" as const};
      const rig = yautjaRigV1(model, look, entity.id, material => {
        // Two shaders in one: the matter of the hunter first, then what the islands lay over everything.
        const matter = material.onBeforeCompile, key = material.customProgramCacheKey(), dressed = withCutaway(material, uniforms, true, false, false, false, signature), island = dressed.onBeforeCompile, islandKey = dressed.customProgramCacheKey();
        dressed.onBeforeCompile = (shader, renderer) => { matter.call(dressed, shader, renderer); island.call(dressed, shader, renderer); };
        dressed.customProgramCacheKey = () => key + islandKey; return slot.resources.material(dressed);
      });
      if (!rig) return;
      const size = rig.look.height / 2.2 / (entity.scale ?? 1); model.scale.setScalar(size); model.rotation.y = Math.PI;
      shell.remove(volume); shell.add(model); forgetIslesLimbsV1(slot.object); slot.yautja = {rig, motion: {}}; modelsReady++;
    }).then(() => { if (!slot.yautja) volume.visible = true; });
  }
  /** Replaces the simple volume of an animal by the sculpted body of its species, once loaded (islesAnimalBodyV1). */
  function attachBeast(slot: Slot, entity: IslesViewEntityV1, species: string, volume: Group): void {
    volume.visible = false;
    void modelCache.bind(animalUrlV1(species), undefined, slot.resources, gltf => {
      const model = slot.resources.tree(cloneSkinned(gltf.scene)), rig = animalRigV1(model, species, entity.id);
      if (!rig) return;
      const signature = islesEntityVisionSignatureV268(entity), coat = animalCoatV1(species, entity.id);
      for (const mesh of rig.levels) {
        const hide = slot.resources.material(withCutaway((mesh.material as Material).clone(), uniforms, true, false, false, false, signature)) as MeshStandardMaterial;
        if (coat && !entity.tint) hide.color.setRGB(coat[0], coat[1], coat[2]);
        mesh.material = entity.tint ? tinted(hide, entity.tint) : hide;
      }
      slot.object.remove(volume); slot.object.add(model); forgetIslesLimbsV1(slot.object); slot.beast = rig;
      if (entity.scars) { model.updateMatrixWorld(true); addScars(slot, entity.scars, new Box3().setFromObject(rig.levels[0])); }
      modelsReady++;
    }).then(() => { if (!slot.beast) volume.visible = true; });
  }
  /** Puts the model into `fallback` once loaded; the fallback volume is hidden then. */
  function withModel(entity: IslesViewEntityV1, fallback: Group): Slot {
    const object = new Group(); object.add(fallback);
    const slot = ownSlot({object, kind: entity.kind});
    const spec = entity.model ? options.models?.[entity.model] : undefined;
    if (!spec) return slot;
    void modelCache.bind(spec.url, spec.runUrl, slot.resources, (gltf, run) => {
      const sheet = spec.decor ? readDecorSheetV1(gltf.scene) : null;
      const model = slot.resources.tree(sheet && decorBodyV1(sheet, spec.decor!, sheet.material) || cloneSkinned(gltf.scene));
      const box = new Box3().setFromObject(sheet ? model : gltf.scene);
      const height = Math.max(0.01, box.max.y - box.min.y), length = Math.max(0.01, box.max.x - box.min.x, box.max.z - box.min.z);
      const k = sheet && !spec.length ? 1 : spec.length ? spec.length / length : (spec.height ?? 1.8) / height;
      model.scale.setScalar(k);
      if(entity.model)modelDimensions.set(entity.model,{width:(box.max.x-box.min.x)*k,height:(box.max.y-box.min.y)*k,length:(box.max.z-box.min.z)*k});
      if (!sheet || spec.length) model.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k - (spec.sink ?? 0), -(box.min.z + box.max.z) / 2 * k);
      const holder = slot.resources.own(new Group(), "object"); holder.rotation.y = spec.yaw ?? 0; holder.add(model);
      if (sheet && spec.parts) {
        slot.parts = {rate: 0, list: spec.parts.flatMap(part => {
          const node = decorBodyV1(sheet, part.decor, sheet.material); if (!node) return [];
          slot.resources.tree(node); node.position.fromArray(part.at); model.add(node); return [{node, part}];
        })};
      }
      model.traverse(object => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        const swap = (material: Material) => {
          const signature = islesEntityVisionSignatureV268(entity);
          const living = ["npc", "animal", "human", "prey", "yautja"].includes(entity.kind);
          const spectral = slot.resources.material(withCutaway(material.clone(), uniforms, living, !living, false, false, signature));
          if (sheet) return decorMaterialV1(spectral, spec.tint ?? entity.color);
          // A helicopter variant is tinted by its model; an animal that borrows a model wears the coat of its own species.
          const tint = spec.tint ?? (entity.kind === "animal" ? entity.tint : undefined);
          return tint ? tinted(spectral, tint) : spectral;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      });
      if (spec.lenses) slot.lenses = spec.lenses.map(lens => {
        const node = slot.resources.tree(new Mesh(new CircleGeometry(0.1, 20), new MeshBasicMaterial({color: lens.color}))); node.position.fromArray(lens.at); holder.add(node); return {node, color: lens.color};
      });
      fallback.visible = false;
      // The size of the model in the frame of the body (the holder is not attached yet, so its world is its own).
      let scarSize: Box3 | null = null;
      if (entity.scars) { holder.updateMatrixWorld(true); scarSize = new Box3().setFromObject(holder); }
      slot.object.add(holder);
      if (entity.scars && scarSize) {
        addScars(slot, entity.scars, scarSize);
      }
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
  // 2D bodies stand upright in a world seen from above: stretched back to their drawn height (islesTerrainLookV1
  // `spriteFacing`), they read as painted instead of squashed, and a soft disc ties their feet to the ground.
  const spriteStretch = 1 + (1 / Math.cos(camera.pitchDegrees * Math.PI / 180) - 1) * LOOK.spriteFacing;
  const groundShadowGeometry = new PlaneGeometry(2, 2); groundShadowGeometry.rotateX(-Math.PI / 2); sharedResources.own(groundShadowGeometry, "geometry");
  const groundShadowMaterial = sharedResources.material(new MeshBasicMaterial({color: "#000000", map: poolTexture, transparent: true, opacity: LOOK.spriteShadow.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  const groundShadow = (radius: number) => { const disc = new Mesh(groundShadowGeometry, groundShadowMaterial); disc.scale.set(radius, 1, radius * 0.8); disc.position.y = 0.05; disc.name = "ground-shadow"; return disc; };
  // At eye level directional shadows can detach from the feet. Reuse the
  // existing soft disc below each supporting ankle, fading it on a lift.
  const anklePoint = new Vector3();
  function contactShadows(slot: Slot, left: Object3D, right: Object3D) {
    if (!slot.footShadowsV1) {
      slot.footShadowsV1 = [slot.resources.tree(groundShadow(.2)), slot.resources.tree(groundShadow(.2))];
      slot.object.add(...slot.footShadowsV1);
    }
    for (let i = 0; i < 2; i++) {
      const foot = i === 0 ? left : right, shadow = slot.footShadowsV1[i];
      slot.object.worldToLocal(foot.getWorldPosition(anklePoint));
      const radius = (slot.yautja ? .28 : .23) * Math.max(0, Math.min(1, (0.25 - anklePoint.y) / 0.16));
      shadow.visible = radius > .025;
      shadow.position.set(anklePoint.x, .012, anklePoint.z + .052);
      shadow.scale.set(radius, 1, radius * 1.4);
    }
  }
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
    // The dropped mask is a fixed billboard: no stretch against the camera pitch and no body shadow.
    const stretch=slot.kind==="biomask"?1:spriteStretch;
    mesh.scale.y=stretch;mesh.position.y=(painter.footAnchor.y-.5)*height*stretch;mesh.castShadow=false;mesh.name="native-modular-hunter";
    for(const child of slot.object.children)child.visible=false;
    slot.attachmentResources = renderResources.scope(); slot.attachmentResources.tree(mesh);
    if(slot.kind!=="biomask"){const shadow=groundShadow(LOOK.spriteShadow.radius);slot.attachmentResources.tree(shadow);slot.object.add(shadow);slot.groundShadow=shadow;}
    if(opticsTexture)slot.attachmentResources.texture(opticsTexture);
    slot.object.add(mesh);slot.modular=mesh;
  };

  // Entity pool; the dropped mask uses the same native asset in its own fixed billboard.
  const updatePatrol = createIslesFpsPatrolsV1(sharedResources, (material, entity) =>
    withCutaway(material, uniforms, true, false, false, false, islesEntityVisionSignatureV268(entity)));
  /** `bossBody`: the plain volume of a principal; `boss`: the costume worn over the same place in the subjective view; `bossStoodAt`:
   * clock of the last frame it stood, for its fall. */
  /** How far a body seems to be, in metres: seen from above through a parallel lens, only the height of the picture tells it. */
  const seenFrom = (object: Object3D): number => activeView === firstPersonView ? activeView.position.distanceTo(object.position) * Math.tan(firstPersonView.fov * Math.PI / 360) / 0.767 : (view.top - view.bottom) / view.zoom * 0.65;
  interface Slot { parts?: {rate: number; list: {node: Object3D; part: DecorPartV1}[]}; lenses?: {node: Mesh; color: string}[]; beast?: AnimalRigV1; yautja?: {rig: YautjaRigV1; motion: HumanMotionV1}; human?: {rig: HumanRigV1; motion: HumanMotionV1; arm(): void}; boss?: ReturnType<typeof createIslesBossRigV1>; bossBody?: Group; bossStoodAt?: number; patrol?: IslesFpsPatrolV1; resources:IslesResourceScopeV270; groundShadow?:Mesh; attachmentResources?:IslesResourceScopeV270; id?:string; kitKey?:string; frame?:ModularHunterCanvasFrame; cloak?:ReturnType<typeof createCloakUniforms>; painter?:ModularPainter; maskPainter?:ModularPainter; maskCanvas?:HTMLCanvasElement; maskRenderKey?:string; maskAlphaV5?:BiomaskBoundsV4|null; maskSurfaceV5?:IslesGroundMaskSurfaceV5|null; texture?:CanvasTexture; opticsTexture?:CanvasTexture; houndSprite?:Mesh; houndNativeFacing?:number; removed?:boolean; modular?:Mesh; object: Object3D; kind: IslesViewEntityV1["kind"]; hunter?: ReturnType<typeof buildHunter>; mixer?: AnimationMixer; walk?: AnimationAction; run?: AnimationAction; lights?: Group; weaponEffectV284?:ReturnType<typeof createIslesWeaponEffectMeshV284>;
    /** Eased pose and phase of the legs (in cycles) of a posed body. */
    poseV1?: IslesBodyPoseV1; strideV1?: number; feetV1?: IslesFootworkV1; footShadowsV1?: [Mesh, Mesh]; infestationKey?: string;
    /** Ring of the telegraph of a boss attack (ISLES-IA-ANIM-2), added to the scene, not to the posed body. */
    telegraphV2?: Mesh }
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
    if(slot.groundShadow){slot.object.remove(slot.groundShadow);slot.groundShadow=undefined;}
    slot.attachmentResources?.dispose();slot.attachmentResources=undefined;
    slot.texture=undefined;slot.opticsTexture=undefined;slot.modular=undefined;slot.painter=undefined;slot.cloak=undefined;
    if(slot.maskCanvas){slot.maskCanvas.width=1;slot.maskCanvas.height=1;}
    slot.maskCanvas=undefined;slot.maskPainter=undefined;slot.maskRenderKey=undefined;slot.maskAlphaV5=null;slot.maskSurfaceV5=null;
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
    const piece=frame.biomaskV1;
    // The recover gesture moves the hand, not the object before pickup. Its
    // cursor must not cause another full alpha readback of an unchanged copy.
    const key=JSON.stringify([piece?.maskId,piece?.condition,piece?.location,vision]);
    if(slot.maskRenderKey!==key){
      slot.maskAlphaV5=null;slot.maskSurfaceV5=null;
      if(painter.renderBiomaskObjectV3(frame,slot.maskCanvas!)){
        slot.maskRenderKey=key;slot.texture!.needsUpdate=true;
        // Read the already transformed native copy only when its pixels change.
        // A missing/tainted/empty copy provides no fallback contact box.
        const canvas=slot.maskCanvas!;
        try{const ctx=canvas.getContext("2d");slot.maskAlphaV5=ctx?measureBiomaskAlphaBoundsV4(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height):null;}
        catch{slot.maskAlphaV5=null;}
      }
    }
    slot.maskSurfaceV5=ownerId==="me"&&entity.id==="local-biomask"&&entity.biomaskWorldV5&&frame.biomaskV1?.location==="ground"&&(entity.scale??1)===1
      ?createIslesGroundMaskSurfaceV5({ownerId,session:entity.biomaskSessionV5??0,maskId:frame.biomaskV1.maskId,world:entity.biomaskWorldV5,
        ground:{x:entity.x,y:entity.y,z:entity.z},width:slot.maskCanvas!.width,height:slot.maskCanvas!.height,
        footY:painter.footAnchor.y*slot.maskCanvas!.height,alpha:slot.maskAlphaV5??null,motion:entity.biomaskMotionV6}):null;
    slot.frame=entity.hunterFrame;slot.object.rotation.set(0,yaw,0);
    if(slot.modular){
      const motion=entity.biomaskMotionV6,angle=Number.isFinite(motion?.angle)?motion!.angle:0;
      const lift=Number.isFinite(motion?.lift)?Math.max(0,motion!.lift):0;
      const center=(painter.footAnchor.y-.5)*3.2;
      // Canvas Y points down, so native roll becomes negative local Z. Rotate
      // the plane's centre too: the pivot is its ground grip, not its middle.
      slot.modular.rotation.set(0,0,-angle);
      slot.modular.position.set(Math.sin(angle)*center,Math.cos(angle)*center+lift/160,0);
      setIslesMaterialSignature(slot.modular.material as Material,islesEntityVisionSignatureV268(entity));
    }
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
      const height=1.35,mesh=new Mesh(new PlaneGeometry(height*canvas.width/canvas.height,height),material);mesh.scale.y=spriteStretch;mesh.position.y=height/2*spriteStretch;const shadow=groundShadow(LOOK.spriteShadow.radius*0.6);
      slot.attachmentResources=renderResources.scope();slot.attachmentResources.tree(mesh);slot.attachmentResources.tree(shadow);slot.object.add(shadow);slot.groundShadow=shadow;
      for(const child of slot.object.children)child.visible=false;slot.object.add(mesh);slot.houndSprite=mesh;slot.houndNativeFacing=entry?.facing==="left"?-1:1;
    }).catch(()=>{/* Keep the animal fallback while the native image is unavailable. */});
  };
  let costumeTexture: Texture | undefined;
  /** Kost and Hale wear their costume in the subjective view only, by the live phase of the fight. Returns whether it is shown;
   * otherwise the plain volume and its poses stay as in the view from above. The fight itself is only read. */
  function presentBoss(slot: Slot, entity: IslesViewEntityV1, seconds: number, subjective: boolean): boolean {
    const body = slot.bossBody, pose = entity.bossAppearance;
    if (!body) return false;
    if (!pose?.fallen) slot.bossStoodAt = seconds;
    const shown = subjective && pose && entity.id === "boss:" + pose.id;
    body.visible = !shown;
    if (slot.boss) slot.boss.root.visible = !!shown;
    if (!shown) return false;
    if (slot.boss?.phase !== pose.phase) {
      // Only a phase change rebuilds the costume: its joints and materials are released together before the next one.
      if (slot.boss) slot.object.remove(slot.boss.root);
      slot.attachmentResources?.dispose();
      const scope = slot.attachmentResources = renderResources.scope(), signature = islesEntityVisionSignatureV268(entity);
      const paint = scope.material(withCutaway(new MeshLambertMaterial({vertexColors: true}), uniforms, true, false, false, false, signature));
      const lenses = scope.material(withCutaway(new MeshBasicMaterial({vertexColors: true}), uniforms, true, false, false, false, signature));
      costumeTexture ??= sharedResources.texture(islesCostumeTextureV1());
      slot.boss = createIslesBossRigV1(pose, islesCostumeFinishV1(paint, costumeTexture), lenses);
      slot.object.add(scope.tree(slot.boss.root));
    }
    slot.boss.update(pose, entity.facing, entity.deadFor ?? (slot.bossStoodAt === undefined ? 1 : seconds - slot.bossStoodAt), !!options.reducedMotion);
    return true;
  }
  const make = (entity: IslesViewEntityV1): Slot => {
    if (entity.kind === "biomask") return ownSlot({ id: entity.id, object: new Group(), kind: entity.kind });
    if (entity.kind === "infestation") return makeInfestation(entity);
    if(entity.kind==="equipment-effect"&&entity.weaponEffectV284){
      const resources=renderResources.scope();
      const effect=createIslesWeaponEffectMeshV284(entity.weaponEffectV284,resources,
        (material,signature)=>withCutaway(material,uniforms,false,false,false,false,signature),options.reducedMotion);
      return {resources,object:effect.object,kind:entity.kind,weaponEffectV284:effect};
    }
    if (entity.kind === "yautja") {
      const hunter = buildHunter(uniforms, entity.color ?? (entity.kind === "yautja" ? "#8c7f5a" : "#5a6f8c"));
      if (!entity.yautja) return ownSlot({id:entity.id,object:hunter.group,kind:entity.kind,hunter});
      const slot = ownSlot({id: entity.id, object: new Group().add(hunter.group), kind: entity.kind}); attachYautja(slot, entity, entity.yautja, slot.object as Group, hunter.group); return slot;
    }
    if(entity.kind === "projectile") {
      const group=new Group(),material=withCutaway(new MeshBasicMaterial({color:entity.color??"#7ddcff"}),uniforms,false,false,false,false,entity.signature??{material:"plasma"});
      const shape=new Mesh(new DodecahedronGeometry(entity.size?.[0]??.12,0),material);group.add(shape);return ownSlot({object:group,kind:entity.kind});
    }
    if (entity.kind === "human") {
      const volume = buildHuman(uniforms, entity.color ?? "#a8742f"), body = new Group().add(volume), boss = entity.id === "boss:kost" || entity.id === "boss:hale";
      const slot = ownSlot({object: new Group().add(body), kind: entity.kind, ...(boss ? {bossBody: body} : islesPatrolTypeV1(entity) ? {patrol: islesPatrolStateV1(entity, body)} : {})});
      attachHuman(slot, entity, body, volume); return slot;
    }
    if (entity.kind === "prey") return ownSlot({object: buildPrey(uniforms), kind: entity.kind});
    if (entity.kind === "plane") return withModel({...entity, model: entity.model ?? "avion-brousse"}, buildPlane(uniforms));
    if (entity.kind === "beacon") {
      const beam = new Mesh(new CylinderGeometry(0.5, 0.5, 30, 8, 1, true), withCutaway(beaconMaterial.clone(),uniforms,false,false,false,false,islesEntityVisionSignatureV268(entity))); beam.position.y = 15;
      const group = new Group(); group.add(beam); return ownSlot({object: group, kind: entity.kind});
    }
    if (entity.kind === "npc") {
      // A Bad Blood is a Yautja among the humans of the island: the hunter volume, in its own armour colour.
      const outcast = entity.person?.hunter ? buildHunter(uniforms, entity.person.coat).group : null;
      if (outcast) outcast.scale.setScalar(entity.person!.scale);
      const volume = outcast ?? buildHuman(uniforms, entity.color ?? "#6b6b52", entity.person), body = new Group().add(volume), slot = withModel(entity, body);
      if (outcast) attachYautja(slot, entity, outcastLookV1(entity.id), body, volume);
      if (!outcast && !(entity.model && options.models?.[entity.model])) attachHuman(slot, entity, body, volume);
      // A GLB has an authored facing and animation. Reserve it even while loading.
      if (entity.model && !options.models?.[entity.model] && islesPatrolTypeV1(entity)) slot.patrol = islesPatrolStateV1(entity, body);
      return slot;
    }
    if (entity.kind === "animal") {
      if (entity.body && options.models && animalHasBodyV1(entity.body)) {
        const volume = entity.shape ? buildCreature(uniforms, entity.shape) : buildPrey(uniforms, entity.tint), slot = ownSlot({object: new Group().add(volume), kind: entity.kind});
        attachBeast(slot, entity, entity.body, volume); return slot;
      }
      if (entity.shape) return ownSlot({object: new Group().add(buildCreature(uniforms, entity.shape)), kind: entity.kind});
      const slot=withModel(entity,buildPrey(uniforms,entity.tint));if(entity.houndKit)attachHound(slot,entity);return slot;
    }
    if (entity.kind === "decor") {
      // A simple volume: `size` (length along the facing, width, height) and `color` when given (the props of the cordon).
      const [length, width, height] = entity.size ?? [1.2, 2, 1];
      const material = lambert(entity.color ?? "#9a9078", uniforms);
      // A see-through volume (the flood water of the season, ISLES-FINITIONS-MONDE): what stands in it stays visible.
      if ((entity.opacity ?? 1) < 1) { material.transparent = true; material.opacity = entity.opacity!; material.depthWrite = false; }
      const stand = new Group(); const block = new Mesh(new BoxGeometry(width, height, length), material); block.position.y = height / 2;
      if (material.transparent) block.renderOrder = 2;
      block.castShadow = !!entity.size; if (entity.pitch) block.rotation.x = -entity.pitch; stand.add(block);
      return withModel(entity, stand);
    }
    if (entity.kind === "vehicle") {
      // A hull, a darker band of windows and a lighter roof: readable from above until the model loads.
      const [length, width, height] = entity.size ?? [8, 2.5, 3], group = new Group();
      const hull = new Mesh(new BoxGeometry(width, height * 0.72, length), lambert(entity.color ?? "#8d949c", uniforms)); hull.position.y = height * 0.36; hull.castShadow = true; group.add(hull);
      const band = new Mesh(new BoxGeometry(width * 1.02, height * 0.2, length * 0.94), lambert("#1f2a33", uniforms)); band.position.y = height * 0.72; group.add(band);
      const roof = new Mesh(new BoxGeometry(width * 0.96, height * 0.12, length * 0.98), lambert("#d9dde0", uniforms)); roof.position.y = height * 0.94; group.add(roof);
      const slot = withModel(entity, group);
      if (!(entity.model && options.models?.[entity.model]?.unlit)) slot.lights = slot.resources.tree(buildVehicleLights(entity.model ?? "", length, width, height));
      if (slot.lights) { slot.lights.visible = lightsShown; slot.object.add(slot.lights); }
      return slot;
    }
    if (entity.kind === "marker") {
      const group = new Group();
      const glow = withCutaway(new MeshBasicMaterial({color: entity.color ?? "#7fe3ff", transparent: true, opacity: 0.85}),uniforms,false,false,false,false,{material:"technology",predtech:1});
      const glyph = new Mesh(new ConeGeometry(0.35, 0.8, 3), glow); glyph.position.y = 1.4; glyph.rotation.x = Math.PI; group.add(glyph);
      const ring = new Mesh(new CylinderGeometry(0.9, 0.9, 0.05, 16, 1, true), glow); ring.position.y = 0.1; group.add(ring);
      if (entity.xray) {
        // The tracker's pulse on an egg: a small, faint ring seen through the foliage, without the high glyph.
        glow.depthTest = false; glow.depthWrite = false; glow.opacity = 0.7; glyph.visible = false;
        ring.scale.set(0.8, 5, 0.8); ring.position.y = 0.4; ring.renderOrder = 20;
      }
      return ownSlot({object: group, kind: entity.kind});
    }
    const group = new Group();
    const material=withCutaway(pieceMaterial.clone(),uniforms,false,false,false,false,islesEntityVisionSignatureV268(entity));
    const box = new Mesh(new BoxGeometry(0.5, 0.35, 0.4), material); box.position.y = 0.4; group.add(box);
    const marker = new Mesh(new ConeGeometry(0.3, 0.6, 4), material); marker.position.y = 1.6; marker.rotation.x = Math.PI; group.add(marker);
    return ownSlot({object: group, kind: entity.kind});
  };

  /** Mode « Infestation »: the kit's bodies share their geometry and material (one per kind or form); only the host's
   * own simple volume belongs to the slot. The kit is made at the first body and freed with the scene. Creatures are
   * rigged (their limbs swing as they walk), drawn at a readable size and edged by a pale back-face rim. */
  let infestationKit: IslesInfestationMeshKitV1 | null = null, infestationRim: MeshBasicMaterial | null = null, infestationHiveMaterial: MeshLambertMaterial | null = null;
  const INFESTATION_MIN_HEIGHT: Partial<Record<IslesInfestationStandardKindV1, number>> = {ouvrier: 1.15, guerrier: 1.4, reine: 2.6};
  /** The volumes of the hive: its heart (the queen's chamber, ribbed like a ribcage) or a nest. */
  const hiveParts = (heart: boolean): IslesInfestationPartV1[] => {
    const ribs = heart ? 11 : 6, reach = heart ? 2.6 : 1.5, tall = heart ? 4.2 : 2.2, parts: IslesInfestationPartV1[] = [
      {shape: "orb", slot: "resin", size: heart ? [5, 2, 5] : [2.6, 1, 2.6], at: [0, heart ? 0.6 : 0.3, 0], tag: "body"},
      {shape: "orb", slot: "dark", size: heart ? [2.8, 2.6, 2.8] : [1.3, 1.1, 1.3], at: [0, heart ? 1.4 : 0.65, 0], tag: "body"},
    ];
    for (let i = 0; i < ribs; i++) {
      const a = i / ribs * Math.PI * 2 + (i % 2) * 0.12, t = 0.42 + (i % 3) * 0.06, len = tall * (0.82 + (i % 4) * 0.08);
      parts.push({shape: "cylinder", slot: i % 2 ? "bone" : "copper", size: [0.4, len, 0.4], at: [Math.cos(a) * reach, len / 2 - 0.1, Math.sin(a) * reach], rot: [-t * Math.sin(a), 0, t * Math.cos(a)], tag: "body"});
      parts.push({shape: "spike", slot: "acid", size: [0.3, 0.9, 0.3], at: [Math.cos(a) * (reach + 0.25), 0.35, Math.sin(a) * (reach + 0.25)], rot: [-0.9 * Math.sin(a), 0, 0.9 * Math.cos(a)], tag: "body"});
    }
    if (heart) parts.push({shape: "orb", slot: "glow", size: [1.2, 1.2, 1.2], at: [0, 2.7, 0], tag: "body"}, {shape: "orb", slot: "amber", size: [0.7, 0.7, 0.7], at: [1.0, 2.0, 0.5], tag: "body"});
    return parts;
  };
  /** The slab of resin a taken host is glued to, and the shell over its chest. */
  const COCOON_PARTS: IslesInfestationPartV1[] = [
    {shape: "box", slot: "resin", size: [1.5, 2.7, 0.55], at: [0, 1.35, -0.42], tag: "body"},
    {shape: "orb", slot: "resin", size: [1.05, 1.3, 0.75], at: [0, 1.05, 0.02], tag: "body"},
    {shape: "orb", slot: "dark", size: [1.7, 0.7, 0.9], at: [0, 2.55, -0.3], tag: "body"},
  ];
  const makeInfestation = (entity: IslesViewEntityV1): Slot => {
    const spec = entity.infestation ?? {mesh: "oeuf" as const}, group = new Group();
    infestationKit ??= createIslesInfestationMeshKitV1(ISLES_INFESTATION_DNA_CONTEXT_V1.rules, {
      material: () => withCutaway(new MeshLambertMaterial({vertexColors: true}), uniforms, false, false, false, false, {material: "xenomorph", heat: 0.05})});
    infestationRim ??= new MeshBasicMaterial({color: "#cfe0b8", side: BackSide});
    let slot: Slot;
    if (spec.structure) {
      slot = ownSlot({object: group, kind: entity.kind});
      const hive = infestationKit.parts(spec.structure === "coeur" ? "ruche-coeur" : "ruche-nid", hiveParts(spec.structure === "coeur"));
      infestationHiveMaterial ??= withCutaway(new MeshLambertMaterial({vertexColors: true}), uniforms, false, false, false, false, {material: "xenomorph", heat: 0.08});
      hive.traverse(node => { if ((node as Mesh).isMesh) (node as Mesh).material = infestationHiveMaterial as MeshLambertMaterial; });
      group.add(hive);
    } else if (spec.host && spec.cocoon) {
      // A host of the hive stands glued to its wall, facing out; only its head and limbs show out of the resin.
      const volume = spec.host.person ? buildHuman(uniforms, "#7a6a58") : buildPrey(uniforms, "#7a6a58"), body = new Group().add(volume);
      if (!spec.host.person) { body.rotation.x = -Math.PI / 2; body.position.set(0, 0.9, 0); }
      group.add(body);
      slot = ownSlot({object: group, kind: entity.kind});
      if (spec.host.person) attachHuman(slot, entity, body, volume, {...ISLES_NEUTRAL_POSE_V1, look: 0.5, crouch: 0.15});
      group.add(infestationKit.parts("ruche-cocon", COCOON_PARTS));
    } else if (spec.host) {
      // A taken host lies on its back; the resin holds it and the larva shows on its chest.
      const volume = spec.host.person ? buildHuman(uniforms, "#7a6a58") : buildPrey(uniforms, "#7a6a58"), body = new Group().add(volume);
      volume.rotation.z = Math.PI / 2; volume.position.y = 0.35; group.add(body);
      slot = ownSlot({object: group, kind: entity.kind});
      if (spec.host.person) { body.rotation.x = -Math.PI / 2; body.position.set(0, 0.14, 0.9); volume.rotation.set(Math.PI / 2, 0, 0); attachHuman(slot, entity, body, volume, {...ISLES_NEUTRAL_POSE_V1, fall: 1}); }
      const larva = infestationKit.standard("larve"); larva.scale.setScalar(0.5); larva.position.set(0, 0.7, 0); group.add(larva);
    } else {
      slot = ownSlot({object: group, kind: entity.kind});
      const form = spec.dna ? islesInfestationDnaFormV1(spec.dna) : null;
      const creature = spec.mesh === "ouvrier" || spec.mesh === "guerrier" || spec.mesh === "reine" || !!form;
      const body = form ? infestationKit.dna(form, true) : infestationKit.standard(spec.mesh, creature || spec.mesh === "parasite");
      if (creature) {
        // A readable size: a form keeps its host's build, but an adult is never smaller than a crouching man.
        const height = new Box3().setFromObject(body).getSize(new Vector3()).y, least = INFESTATION_MIN_HEIGHT[spec.mesh] ?? 1.15;
        if (height > 0.01 && height < least) body.scale.setScalar(least / height);
        for (const limb of Object.values((body.userData.infestation as IslesInfestationMeshInfoV1 | undefined)?.limbs ?? {})) {
          const rim = new Mesh(limb.geometry, infestationRim); rim.scale.setScalar(1.07); rim.castShadow = false; limb.add(rim);
        }
      }
      group.add(body);
      group.userData.infestationBody = body;
    }
    slot.infestationKey = islesInfestationSlotKeyV1(entity.infestation);
    return slot;
  };
  /** Walk of a creature: legs and arms swing in turn, the tail sways, the body bobs; still when it does not move. */
  const animateInfestation = (object: Object3D, x: number, z: number, dt: number) => {
    const body = object.userData.infestationBody as Group | undefined, limbs = (body?.userData.infestation as IslesInfestationMeshInfoV1 | undefined)?.limbs;
    if (!body || !limbs) return;
    const last = object.userData.infestationLast as {x: number; z: number; phase: number; base: number} | undefined;
    const memo = last ?? {x, z, phase: 0, base: body.position.y};
    const speed = dt > 0 ? Math.hypot(x - memo.x, z - memo.z) / dt : 0, moving = speed > 0.25 && speed < 40;
    memo.phase += moving ? dt * (5 + Math.min(10, speed) * 1.2) : 0; memo.x = x; memo.z = z; object.userData.infestationLast = memo;
    const swing = moving ? 0.6 : 0, p = memo.phase;
    for (const [name, limb] of Object.entries(limbs)) {
      if (name.startsWith("leg")) limb.rotation.x = Math.sin(p + (Number(name.slice(3)) % 2) * Math.PI) * swing;
      else if (name === "armL" || name === "armR") limb.rotation.x = Math.sin(p + (name === "armL" ? Math.PI : 0)) * swing * 0.7;
      else if (name === "tail") limb.rotation.y = Math.sin(p * 0.5 + 1) * (moving ? 0.35 : 0.12);
      else if (name === "head") limb.rotation.x = Math.sin(p * 2) * (moving ? 0.06 : 0.02);
      else if (name === "wingL" || name === "wingR") limb.rotation.z = Math.sin(p * 1.5) * (moving ? 0.4 : 0.05) * (name === "wingL" ? 1 : -1);
    }
    body.position.y = memo.base + (moving ? Math.abs(Math.sin(p)) * 0.07 : 0);
  };
  /** The resin of the hive, instanced: organic plates with ragged outlines laid on the ground, roofs and walls under
   * each cell, thicker and denser towards the heart, and tendrils reaching out of the edge cells. */
  const RESIN_MAX = 4000;
  let resinMesh: InstancedMesh | null = null;
  const resinMatrix = new Matrix4(), resinColor = new Color(), resinScale = new Vector3(), resinAt = new Vector3(), resinTurn = new Quaternion(), resinTilt = new Quaternion(), resinUp = new Vector3(0, 1, 0), resinSide = new Vector3(1, 0, 0);
  const resinPlate = (): BufferGeometry => {
    // A flattened sphere whose outline is pushed in and out by a fixed hash: a ragged plate with a soft, wet-looking top.
    const geometry = new SphereGeometry(0.5, 24, 6), position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i), a = Math.atan2(z, x);
      const r = 0.78 + 0.16 * Math.sin(a * 3 + 1.3) + 0.1 * Math.sin(a * 7 + 0.4) + 0.06 * Math.sin(a * 11);
      position.setXYZ(i, x * r, Math.max(0, y) * 0.5, z * r);
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  const drawResin = (cells: IslesViewStateV1["infestationResin"]) => {
    if (!cells?.length) { if (resinMesh) resinMesh.count = 0; return; }
    if (!resinMesh) {
      const material = withCutaway(new MeshPhongMaterial({color: "#ffffff", shininess: 70, specular: "#6f939b"}), uniforms, false, false, false, false, {material: "xenomorph", heat: 0.02});
      resinMesh = new InstancedMesh(resinPlate(), material, RESIN_MAX); resinMesh.receiveShadow = true; resinMesh.frustumCulled = false;
      sharedResources.tree(resinMesh); scene.add(resinMesh);
    }
    const mesh = resinMesh, tile = map.tileMeters, top = (x: number, z: number) => groundOfV1(map, Math.floor(x / tile), Math.floor(z / tile)).top;
    // Resin holds on ground, walls and roofs, never on water nor under the sea.
    const wet = (x: number, z: number) => { const ground = groundOfV1(map, Math.floor(x / tile), Math.floor(z / tile)); return isDeepWaterV1(ground.kind) || ground.kind === "ford" || ground.top < 0; };
    let count = 0;
    const put = (x: number, y: number, z: number, yaw: number, wall: boolean, sx: number, sy: number, sz: number, light: number, owner: number) => {
      if (count >= RESIN_MAX) return;
      resinTurn.setFromAxisAngle(resinUp, yaw);
      if (wall) resinTurn.multiply(resinTilt.setFromAxisAngle(resinSide, Math.PI / 2));
      resinMatrix.compose(resinAt.set(x, y, z), resinTurn, resinScale.set(sx, sy, sz));
      mesh.setMatrixAt(count, resinMatrix);
      // Blue-black chitin of the resin, a little lighter and warmer close to the heart; each hive keeps its own hue.
      mesh.setColorAt(count, resinColor.setHSL((0.5 + 0.06 * (Math.abs(owner) % 3)) % 1, 0.3, 0.025 + 0.045 * Math.min(1.5, light)));
      count++;
    };
    for (const cell of cells) {
      if (count >= RESIN_MAX) break;
      const rnd = (k: number) => Math.abs(Math.sin(cell.x * 12.9898 + cell.z * 78.233 + k * 37.719) * 43758.5453) % 1;
      const density = Math.min(1, Math.max(0, cell.density)), heart = cell.hx !== undefined && cell.hz !== undefined ? Math.hypot(cell.x - cell.hx, cell.z - cell.hz) : 80;
      // Many small plates rather than one sheet per cell: few and scattered at the edge (the ground shows between them),
      // packed and thick around the heart, where knots of resin swell out of them.
      const core = Math.max(0, 1 - heart / 56), mix = Math.min(1, 0.45 * density + 0.65 * core), size = cell.size;
      const plates = Math.max(3, Math.round((5 + 19 * mix) * (cell.edge ? 0.55 : 1)));
      for (let k = 0; k < plates; k++) {
        const px = cell.x + (rnd(k) - 0.5) * size * 0.95, pz = cell.z + (rnd(k + 9) - 0.5) * size * 0.95, y = top(px, pz);
        if (wet(px, pz)) continue;
        const knot = rnd(k + 11) < 0.12 + 0.35 * core;
        const span = knot ? 0.5 + 0.6 * rnd(k + 3) : (0.9 + 1.7 * rnd(k + 3)) * (0.75 + 0.55 * mix);
        const thick = knot ? 0.35 + 0.6 * rnd(k + 5) * (0.5 + core) : 0.07 + 0.14 * mix + 0.12 * rnd(k + 5);
        put(px, y + 0.02, pz, rnd(k + 7) * Math.PI * 2, false, span * (0.7 + 0.6 * rnd(k + 2)), thick, span * (0.6 + 0.5 * rnd(k + 4)), mix + (knot ? 0.4 : 0) + 0.5 * rnd(k + 6), cell.owner);
        // On a wall that rises beside the plate, the resin climbs: a plate stood against its face.
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const rise = top(px + dx * tile, pz + dz * tile) - y;
          if (rise < 1.2 || rnd(k + dx * 3 + dz * 5 + 20) > 0.15 + 0.45 * mix) continue;
          const high = Math.min(rise, 1.2 + 2.2 * density + 3 * core) * (0.6 + 0.4 * rnd(k + 23)), fx = (Math.floor(px / tile) + 0.5 + dx * 0.5) * tile, fz = (Math.floor(pz / tile) + 0.5 + dz * 0.5) * tile;
          put(dx ? fx - dx * 0.04 : px, y + high / 2, dz ? fz - dz * 0.04 : pz, Math.atan2(dx, dz), true, span * 0.9, 0.22, high, mix + 0.3 * rnd(k + 24), cell.owner);
        }
      }
      // Tendrils: thin runners creeping outwards from the edge of the resin, away from the heart, in two bent segments.
      if (cell.edge && cell.hx !== undefined && cell.hz !== undefined && heart > 1) {
        const ux = (cell.x - cell.hx) / heart, uz = (cell.z - cell.hz) / heart;
        for (let k = 0; k < 5; k++) {
          const side = (rnd(k + 36) - 0.5) * size * 0.8;
          let turn = (rnd(k + 30) - 0.5) * 1.3, reach = size * 0.3;
          for (let part = 0; part < 2; part++) {
            const dx = ux * Math.cos(turn) - uz * Math.sin(turn), dz = ux * Math.sin(turn) + uz * Math.cos(turn), length = size * (0.18 + 0.22 * rnd(k + 33 + part));
            const mx = cell.x + dx * (reach + length / 2) - dz * side, mz = cell.z + dz * (reach + length / 2) + dx * side;
            if (wet(mx, mz)) break;
            put(mx, top(mx, mz) + 0.02, mz, Math.atan2(dx, dz), false, (0.45 + 0.3 * rnd(k + 39)) * (1 - part * 0.4), 0.1, length, 0.3 + 0.4 * rnd(k + 40), cell.owner);
            reach += length * 0.9; turn += (rnd(k + 42 + part) - 0.5) * 0.8;
          }
        }
      }
    }
    mesh.count = count; mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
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
    slot.maskCanvas=undefined;slot.maskPainter=undefined;slot.maskRenderKey=undefined;slot.maskAlphaV5=null;slot.maskSurfaceV5=null;
    slot.attachmentResources=undefined;slot.boss=undefined;slot.texture=undefined;slot.opticsTexture=undefined;slot.houndSprite=undefined;slot.modular=undefined;slot.groundShadow=undefined;
    slot.painter=undefined;slot.cloak=undefined;slot.mixer=undefined;slot.walk=undefined;slot.run=undefined;
    if(slot.telegraphV2){scene.remove(slot.telegraphV2);slot.telegraphV2.geometry.dispose();(slot.telegraphV2.material as Material).dispose();slot.telegraphV2=undefined;}
  };

  /** Tint, fog, shafts and specks under the sea (state.underwater), or back to clear water. Runs after applyUnderground;
   * `fogOffset` is the distance from the camera to the hunter, so the fog starts past him and he stays readable; `facing`
   * turns the shafts to the camera like the other billboards. */
  function applyUnderwater(state: IslesViewStateV1, fogOffset: number, facing: number) {
    const under = state.underground ? null : state.underwater ?? null;
    if (!under || under.depth < 0.3) {
      if (waterShown) { waterBox.visible = false; sea.material.opacity = 0.72; waterShown = false; }
      if (waterReady && !scene.fog) scene.fog = fog;
      return;
    }
    if (!waterReady) waterReady = true;
    waterShown = true; waterBox.visible = true; scene.fog = fog;
    const deep = Math.min(1, under.depth / ISLES_VIE_DRAWN_DEPTH_V1), light = Math.max(0.05, Math.min(1, under.light));
    // Blue-green near the surface, dark blue below; the hour and the depth both take its light.
    waterTint.copy(SHALLOW_WATER).lerp(DEEP_WATER, deep).multiplyScalar(0.3 + 0.7 * light);
    fog.color.copy(waterTint); renderer.setClearColor(waterTint);
    const seeing = Math.max(4, under.visibility);
    fog.near = fogOffset + 1.5; fog.far = fogOffset + 1.5 + seeing * 1.6;
    hemi.color.lerp(waterTint, 0.35); ambient.color.lerp(waterTint, 0.25);
    // Seen from above, the surface is thinned so the hunter and the bed under him stay readable through it.
    sea.material.opacity = 0.42;
    const {x, y, z} = state.feet, seconds = state.seconds ?? 0;
    for (let i = 0; i < WATER_SPECKS; i++) {
      const k = i * 3, drift = seconds * (0.12 + speckSeeds[k + 2] * 0.18);
      const wrap = (value: number, size: number) => ((value % size) + size) % size - size / 2;
      speckPositions[k] = x + wrap(speckSeeds[k] * SPECK_BOX - x + Math.sin(drift + i) * 0.6, SPECK_BOX);
      speckPositions[k + 1] = Math.min(-0.2, y + 1 + wrap(speckSeeds[k + 1] * 10 + drift * 0.25, 10));
      speckPositions[k + 2] = z + wrap(speckSeeds[k + 2] * SPECK_BOX - z + Math.cos(drift * 0.7 + i) * 0.6, SPECK_BOX);
    }
    (speckGeometry.getAttribute("position") as Float32BufferAttribute).needsUpdate = true;
    speckMaterial.opacity = 0.25 + 0.45 * light;
    // Shafts from the surface down past the hunter, strongest in shallow water at midday, gone in the dark.
    shaftMaterial.opacity = 0.24 * light * (1 - deep * 0.5);
    for (const shaft of shafts) {
      const seed = shaft.userData.seed as number, angle = seed * Math.PI * 2, reach = 3 + seed * 9, sway = Math.sin(seconds * 0.35 + seed * 9) * 0.8;
      shaft.position.set(x + Math.cos(angle) * reach + sway, -0.1, z + Math.sin(angle) * reach);
      shaft.scale.set(1.2 + seed * 1.6, under.depth + 4, 1);
      shaft.rotation.set(0, facing, 0, "YXZ"); shaft.rotateZ(0.08 * Math.sin(seed * 20));
    }
  }

  /** Light, fog and cut plane below or inside (state.underground), or back to the surface. Runs after the surface lighting. */
  function applyUnderground(state: IslesViewStateV1, horizon: Color, clear = 1) {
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
        fog.color.copy(horizon); fog.near = Math.max(24 * clear, distance * .4 * clear * clear); fog.far = Math.max(fog.near + 24, distance * .85 * clear);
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
    surfaces.setVault(Math.max(capPlane, activeView.position.y + 0.7), fog.color, lamp.color, under.exit);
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

  const fall = createIslesFpsFallV1(); let falling: IslesDaylightFallV1 | undefined;
  scene.add(fall.mesh); sharedResources.tree(fall.mesh);
  const dayHorizon = new Color(), dayTint = new Color(), daySun = new Color();
  const air = {cover: 0.3, gloom: 0, clear: 1, wet: 0, lay: 0, wind: 4, share: 0, tint: new Color(), at: -1};
  /** Story ISLES-RENDU-A: sun of the hour and air of the weather. Returns how clear the air is (1: the usual range), or null
   * without `daylight` or in a biomask vision, where the light of the first versions is kept. */
  function applyDaylight(state: IslesViewStateV1, eyeLevel: boolean, night: number, plain: boolean): number | null {
    const u = surfaces.air, day = state.daylight;
    if (!day || !plain) { u.uIslesWet.value = 0; u.uIslesLayShare.value = 0; fall.mesh.visible = false; return null; }
    const want = islesDaylightWeatherV1(day.weather), look = ISLES_DAYLIGHT_V1, dt = state.seconds - air.at;
    // A first image, a loaded game or a long pause shows the weather at once.
    const ease = air.at < 0 || dt < 0 || dt > 20 ? 1 : islesDaylightEaseV1(dt), towards = (from: number, to: number) => from + (to - from) * ease;
    air.at = state.seconds;
    air.cover = towards(air.cover, want.cover); air.gloom = towards(air.gloom, want.gloom); air.clear = towards(air.clear, want.clear);
    air.wet = towards(air.wet, want.wet); air.wind = towards(air.wind, want.wind); air.share = towards(air.share, want.tintShare);
    // What lies melts or blows away faster than it settles.
    const lay = want.lay?.share ?? 0; if (want.lay) u.uIslesLay.value.set(want.lay.color);
    air.lay += (lay - air.lay) * (ease === 1 ? 1 : islesDaylightEaseV1(dt, look.layPerSecond * (lay < air.lay ? 3 : 1))); u.uIslesLayShare.value = air.lay;
    air.tint.lerp(dayTint.set(want.tint), ease);
    const at = islesSunV1(day.hour, ambientClock, !eyeLevel), reach = look.sun.distance;
    sun.position.set(state.target.x + at.x * reach, state.target.y + at.y * reach, state.target.z + at.z * reach);
    const low = at.up ? at.low : 1, veil = 1 - 0.72 * Math.min(1, air.gloom + 0.35 * Math.max(0, air.cover - 0.6));
    daySun.set(look.sunNoon).lerp(dayTint.set(look.sunDusk), low * 0.8);
    sun.color.copy(daySun).lerp(moonColor.set(NIGHT.moonColor), night);
    sun.intensity *= veil;
    hemi.intensity *= 1 - 0.3 * air.gloom + (day.flash ?? 0) * 0.9;
    dayHorizon.set(look.horizonDay).lerp(dayTint.set(look.horizonDusk), at.up ? low * 0.8 * (1 - air.gloom) : 0).lerp(dayTint.copy(air.tint).multiplyScalar(1 - 0.35 * air.gloom), air.share)
      .lerp(dayTint.set(look.horizonNight), night);
    u.uIslesSun.value.set(at.x, at.y, at.z); u.uIslesSunTint.value.copy(daySun); u.uIslesLow.value = low;
    u.uIslesCover.value = air.cover; u.uIslesGloom.value = air.gloom; u.uIslesFlash.value = day.flash ?? 0;
    u.uIslesAirTint.value.copy(air.tint); u.uIslesAirShare.value = air.share; u.uIslesWet.value = air.wet;
    // What falls thickens as the sky closes; it stops with the weather that brought it.
    falling = eyeLevel ? want.fall : undefined;
    fall.update(falling, activeView.position, ease === 1 ? 1 : 1 - Math.min(1, Math.abs(air.gloom - want.gloom) * 2 + Math.abs(air.cover - want.cover) * 2), day.still ? 0 : air.wind, state.seconds, day.still || ease === 1 ? 0 : dt, night);
    if (ease < 1 && !day.still) u.uIslesDrift.value.set((u.uIslesDrift.value.x + air.wind * dt * 0.006) % 128, (u.uIslesDrift.value.y + air.wind * dt * 0.0022) % 128);
    return air.clear;
  }

  /** The water of this image (islesWaterV1): its map follows the hunter, the wind raises it, the rain and the hunter ring it. */
  function applyWater(state: IslesViewStateV1, eyeLevel: boolean) {
    const u = surfaces.water, still = !!state.daylight?.still;
    islesWater.update(state.feet.x, state.feet.z);
    u.uIslesShore.value = islesWater.texture; u.uIslesShoreFrame.value.copy(islesWater.frame);
    u.uIslesFine.value = state.quality === "low" ? 0 : 1;
    const rain = falling && surfaces.air.uIslesWet.value > 0.3 ? falling.amount : 0;
    u.uIslesTide.value.set((still ? 0 : state.seconds) % 3600, islesSwellV1(air.wind), still ? 0 : rain, air.wind);
    // Rings around the hunter who wades or swims, wider with his pace.
    const dt = state.seconds - wadeAt, pace = dt > 0 && dt < 1 ? Math.hypot(state.feet.x - wadeX, state.feet.z - wadeZ) / dt : 0;
    if (dt !== 0) {
      const tile = [Math.floor(state.feet.x / t), Math.floor(state.feet.z / t)], wet = !state.underground && ["water", "ford"].includes(kindAtV1(map, tile[0], tile[1])) && state.feet.y < heightAtV1(map, tile[0], tile[1]) + 1.2;
      wade += ((wet ? Math.min(1, 0.12 + pace * 0.22) : 0) - wade) * Math.min(1, Math.max(0, dt) * 3);
      wadeX = state.feet.x; wadeZ = state.feet.z; wadeAt = state.seconds;
    }
    u.uIslesWake.value.set(state.feet.x, state.feet.z, still || state.underwater ? 0 : wade, sea.position.y);
    if (eyeLevel && !eyeSea) eyeSea = sharedResources.own(createIslesSeaMeshV1(), "geometry");
    sea.geometry = eyeLevel && eyeSea ? eyeSea : flatSea; sea.frustumCulled = !eyeLevel;
    // At eye level the rings stay centred on the eye; two metres at a time, so that the crests do not crawl.
    sea.position.x = eyeLevel ? Math.round(state.feet.x / 2) * 2 : state.target.x; sea.position.z = eyeLevel ? Math.round(state.feet.z / 2) * 2 : state.target.z;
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
      // The eye stands on the drawn ground, like the bodies (the rule height of the tile is unchanged).
      const eyeY = ray.origin.y + standingLift(state.feet.x, state.feet.y, state.feet.z);
      firstPersonView.position.set(ray.origin.x, eyeY, ray.origin.z); firstPersonView.up.set(0, 1, 0);
      firstPersonView.lookAt(ray.origin.x + basis.forward.x, eyeY + basis.forward.y, ray.origin.z + basis.forward.z);
      if (state.cameraShake) firstPersonView.position.set(ray.origin.x + state.cameraShake.x, eyeY + state.cameraShake.y, ray.origin.z + state.cameraShake.z);
      toCam.set(-basis.forward.x, -basis.forward.y, -basis.forward.z);
      right.set(basis.right.x, basis.right.y, basis.right.z); screenUp.set(basis.up.x, basis.up.y, basis.up.z);
    } else {
      activeView = view;
      toCam.set(sy * cp, sp, cy * cp); right.set(cy, 0, -sy); screenUp.set(-sy * sp, cp, -cy * sp);
      Object.assign(view, {left: -half * aspect, right: half * aspect, top: half, bottom: -half});
      view.updateProjectionMatrix();
      view.position.set(state.target.x + toCam.x * camera.distance, state.target.y + toCam.y * camera.distance, state.target.z + toCam.z * camera.distance);
      view.up.set(0, 1, 0); view.lookAt(state.target.x, state.target.y, state.target.z);
      // The shake moves the eye without turning it (the cut-away and the light keep following the hunter).
      if (state.cameraShake) view.position.set(view.position.x + state.cameraShake.x, view.position.y + state.cameraShake.y, view.position.z + state.cameraShake.z);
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
    const ramp = state.thermalRamp;
    uniforms.uIslesThermalRampOn.value = ramp && ramp.length >= 15 ? 1 : 0;
    if (ramp && ramp.length >= 15) (uniforms.uIslesThermalRamp.value as Vector3[]).forEach((stop, i) => stop.set(ramp[i * 3], ramp[i * 3 + 1], ramp[i * 3 + 2]));
    // On the ground the canopy opens in a 14 m circle; on the canopy itself it stays whole.
    uniforms.uIslesCanopy.value = !firstPerson && state.feet.y < 4 ? [14, 3] : [0, 0];
    sea.material.color.set("#2a6f86");
    // Day to night through the twilights: the sun gives way to a pale blue moon, the lights come on past `lightsOn`.
    const nightFactor = state.nightFactor ?? (state.night ? 1 : 0);
    // The mask's own colours and the map stay as they were drawn; in the dark the curve would swallow what must be seen.
    renderer.toneMappingExposure = firstPerson && vision === "normal" && !state.underground && !state.underwater ? islesFilm.strength * (1 - nightFactor) : 0;
    hemi.intensity = 1.1 + (NIGHT.hemiNightIntensity - 1.1) * nightFactor;
    sun.intensity = 1.8 + (NIGHT.moonIntensity - 1.8) * nightFactor;
    sun.color.set("#fff1d6").lerp(moonColor.set(NIGHT.moonColor), nightFactor);
    renderer.setClearColor(skyColor.set(NIGHT.skyDay).lerp(nightSky.set(NIGHT.skyNight), nightFactor));
    const airClear = applyDaylight(state, !!firstPerson, nightFactor, vision === "normal" && !state.underground);
    const lightsOn = nightFactor >= NIGHT.lightsOn && !state.underground;
    if (lightsOn !== lightsShown) {
      lightsShown = lightsOn;
      for (const zone of loaded.values()) for (const light of zone.lights) light.visible = lightsOn;
      for (const zone of loaded.values()) for (const beam of zone.beams) beam.visible = lightsOn;
      for (const slot of pool.values()) if (slot.lights) slot.lights.visible = lightsOn;
    }
    if (lightsOn) for (const zone of loaded.values()) for (const beam of zone.beams) beam.rotation.y = state.seconds / NIGHT.beamTurnSeconds * Math.PI * 2;
    const plainSight = vision === "normal" && !state.underground;
    // Below or inside, the subjective view has a ceiling of its own; the view from above keeps its cut plane.
    const room = firstPerson && vision === "normal" ? state.underground?.kind : undefined;
    const relief = !firstPerson && islesReliefV1(slowness, performance.now(), state.quality);
    if (relief !== reliefShown) { reliefShown = relief; sizePixels(); }
    const horizon = surfaces.enable(!!firstPerson && plainSight, nightFactor, plainSight, room, airClear === null ? undefined : dayHorizon, relief);
    applyUnderground(state, horizon, airClear ?? 1);
    applyUnderwater(state, firstPerson ? 0 : camera.distance, billboardYaw);
    stream(state.target.x, state.target.z, streamedOnce ? 4 : Infinity);
    streamedOnce = true;
    detailFurniture(!!firstPerson, activeView.position.x, activeView.position.z, state.quality ?? "medium", relief);
    applyNature(!state.underground, firstPerson ? activeView.position : state.target, air.wind, state.seconds, !!state.daylight?.still, relief ? "low" : state.quality ?? "medium", firstPerson ? 0 : half * Math.max(aspect, 1 / sp) + 6);
    applyWater(state, !!firstPerson && plainSight);

    const seen = new Set<string>();
    const nativeOwners=new Map(state.entities.filter(entity=>entity.kind==="yautja").map(entity=>[entity.id,entity]));
    const admittedMasks=new Set(state.entities.filter(entity=>entity.kind==="biomask")
      .sort((a,b)=>Number(b.id==="local-biomask")-Number(a.id==="local-biomask")||a.id.localeCompare(b.id)).slice(0,8).map(entity=>entity.id));
    let remoteNatives=0;
    for (const entity of state.entities) {
      seen.add(entity.id);
      let slot = pool.get(entity.id);
      // A body of the infestation that changes what it is (a larva that moults on screen keeps its id) is built again.
      if (slot && (slot.kind !== entity.kind || entity.kind === "infestation" && slot.infestationKey !== islesInfestationSlotKeyV1(entity.infestation))) {
        removeSlot(slot); pool.delete(entity.id); slot = undefined;
      }
      if (!slot) { slot = make(entity); pool.set(entity.id, slot); scene.add(slot.object); }
      const object = slot.object;
      object.traverse(node => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) if (material.userData.islesPalette&&!slot.weaponEffectV284) setIslesMaterialSignature(material, islesEntityVisionSignatureV268(entity));
      });
      // Bodies stand on the drawn ground: its lift over the rule height of the tile fades out with the height above it.
      object.position.set(entity.x, entity.y + standingLift(entity.x, entity.y, entity.z), entity.z);
      object.rotation.set(0, entity.facing, 0);
      object.scale.setScalar(entity.scale ?? 1);
      if(entity.weaponEffectV284)slot.weaponEffectV284?.update(entity.weaponEffectV284,state.yaw,entity.facing);
      if (slot.mixer) {
        const moving = Boolean(entity.moving), running = Boolean(entity.running);
        if (slot.walk) slot.walk.weight = moving && !(running && slot.run) ? 1 : moving ? 0 : 1;
        if (slot.run) slot.run.weight = moving && running ? 1 : 0;
        // A posed body sets the pace of its clip: a creeping predator, a cautious searcher move slower than the clip.
        const cadence = running ? ISLES_POSE_TUNING_V1.runCadence : ISLES_POSE_TUNING_V1.walkCadence;
        slot.mixer.timeScale = moving ? entity.pose ? Math.max(0.3, Math.min(1.6, entity.pose.stride / cadence || 0.3)) : 1 : 0;
        slot.mixer.update(Math.max(0, Math.min(0.1, state.seconds - lastSeconds)));
      }
      if (slot.parts) turnDecorPartsV1(slot.parts.list, slot.parts, Boolean(entity.moving), Math.max(0, Math.min(0.1, state.seconds - lastSeconds)));
      if (slot.lenses) for (const lens of slot.lenses) lens.node.visible = lens.color === entity.color;
      if (entity.kind === "piece") object.children[1].position.y = 1.6 + Math.sin(state.seconds * 3) * 0.15;
      if (entity.kind === "infestation") animateInfestation(object, entity.x, entity.z, Math.max(0, Math.min(0.1, state.seconds - lastSeconds)));
      if ((entity.kind === "npc" || entity.kind === "animal") && entity.downed) {
        // Bodies lie on their side.
        object.rotation.set(0, entity.facing, Math.PI / 2);
        object.position.y += entity.kind === "npc" ? 0.3 : 0.2;
      }
      const costumed = presentBoss(slot, entity, state.seconds, !!firstPerson);
      if (entity.kind === "human" && !costumed && !slot.human) {
        object.rotation.z = entity.downed ? Math.PI / 2 : 0;
        if (entity.downed) object.position.y += 0.3;
      }
      // A posed body (people, animals, bosses drawn as volumes or models): crouch, lean, limbs, a fall that takes its time.
      if (slot.footShadowsV1) for (const shadow of slot.footShadowsV1) shadow.visible = false;
      const dtHuman = Math.max(0, Math.min(0.1, state.seconds - lastSeconds)), drawn = entity.pose ?? (slot.human && !costumed && entity.kind !== "infestation" ? humanMotionV1(slot.human.motion, entity, dtHuman) : slot.yautja ? humanMotionV1(slot.yautja.motion, entity, dtHuman) : slot.beast ? {...ISLES_NEUTRAL_POSE_V1, fall: entity.downed ? 1 : 0} : undefined);
      if (drawn && !slot.modular && !slot.houndSprite && (entity.kind === "npc" || entity.kind === "human" || entity.kind === "animal" || slot.yautja)) {
        const dt = Math.max(0, Math.min(0.1, state.seconds - lastSeconds));
        slot.poseV1 = islesBlendPoseV1(slot.poseV1, drawn, ISLES_POSE_TUNING_V1.smoothing, dt);
        slot.strideV1 = ((slot.strideV1 ?? 0) + dt * slot.poseV1.stride) % 1024;
        object.rotation.set(0, entity.facing, 0);
        object.position.y = entity.y + standingLift(entity.x, entity.y, entity.z);
        // The costume has its own joints, crouch and fall: posing it as well would bend it twice.
        // A planted stance takes the lean and recoil through the spine. Rotating
        // the whole model around the world origin would lift a supporting boot.
        const planted = firstPerson && (slot.human || (slot.yautja && !slot.yautja.rig.look.staff)) &&
          !options.reducedMotion && !costumed && !slot.poseV1.fall && !entity.downed && !entity.airborne;
        slot.feetV1 = planted ? islesFootworkV1(slot.feetV1, entity, state.seconds,
          slot.yautja ? slot.yautja.rig.look.height / 2.2 : entity.scale, slot.human ? entity.person?.build : 1) : undefined;
        const cycle = slot.feetV1?.cycle ?? slot.strideV1;
        if (!costumed) applyIslesBodyPoseV1(object, planted ? {...slot.poseV1, lean: 0, kick: 0, tilt: 0} : slot.beast || slot.yautja ? {...slot.poseV1, lean: slot.poseV1.lean * 0.2} : slot.poseV1, slot.strideV1, entity.kind === "animal" ? "side" : "back", slot.human || slot.yautja ? 0 : ISLES_POSE_TUNING_V1.crouchSquash);
        if (slot.beast) {
          animalDetailV1(slot.beast, seenFrom(object));
          poseAnimalV1(slot.beast, slot.poseV1, slot.strideV1, state.seconds, Boolean(entity.airborne));
        }
        if (slot.yautja) { yautjaDetailV1(slot.yautja.rig, seenFrom(object)); poseYautjaV1(slot.yautja.rig, slot.poseV1, cycle, state.seconds, slot.feetV1); }
        if (slot.human && !costumed) {
          const armed = (Boolean(slot.patrol) && entity.kind === "npc" && !firstPerson) || !entity.surrendered;
          if (armed) slot.human.arm();
          humanDetailV1(slot.human.rig, seenFrom(object));
          poseHumanV1(slot.human.rig, slot.poseV1, cycle, state.seconds, armed, slot.feetV1);
        }
        if (planted && !entity.cloaked && seenFrom(object) < 9) {
          if (slot.human) contactShadows(slot, slot.human.rig.joints.footL, slot.human.rig.joints.footR);
          else if (slot.yautja) contactShadows(slot, slot.yautja.rig.joints.get("ankle-1")!, slot.yautja.rig.joints.get("ankle1")!);
        }
      }
      // The telegraph of a boss attack: a ring on the ground under it, growing and brightening as the blow comes.
      if ((entity.telegraph ?? 0) > 0 || slot.telegraphV2) {
        const strength = Math.max(0, Math.min(1, entity.telegraph ?? 0)), look = ISLES_BOSS_TELEGRAPH_V2;
        if (!slot.telegraphV2 && strength > 0) {
          slot.telegraphV2 = new Mesh(new RingGeometry(0.78, 1, 40), new MeshBasicMaterial({color: look.ringColor, transparent: true, depthWrite: false,
            side: DoubleSide, blending: AdditiveBlending}));
          slot.telegraphV2.rotation.x = -Math.PI / 2; slot.telegraphV2.renderOrder = 3; scene.add(slot.telegraphV2);
        }
        const ring = slot.telegraphV2;
        if (ring) {
          ring.visible = strength > 0;
          ring.position.set(entity.x, entity.y + standingLift(entity.x, entity.y, entity.z) + 0.06, entity.z);
          ring.scale.setScalar(look.ringRadius * (entity.scale ?? 1) * (1 + look.ringGrow * strength));
          (ring.material as MeshBasicMaterial).opacity = look.ringOpacity * (0.35 + 0.65 * strength);
        }
      }
      if (entity.kind === "human" || entity.kind === "npc" || slot.patrol) {
        // An unarmed person of the archipelago (`surrendered`) carries nothing; a patrol keeps its weapon in the outside view.
        const gun = slot.human ? null : object.getObjectByName("gun");
        if (gun) gun.visible = (Boolean(slot.patrol) && entity.kind === "npc" && !firstPerson) || !entity.surrendered;
      }
      if (slot.patrol && slot.human) { if (slot.patrol.mesh) slot.patrol.mesh.visible = false; slot.patrol.body.visible = true; }
      else if (slot.patrol) updatePatrol(slot.patrol, entity, object, slot.resources, state.seconds,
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
      if (slot.groundShadow) slot.groundShadow.visible = !entity.cloaked && !entity.downed;
      // The stretch answers the tilted map camera; seen at eye level a body keeps its true height.
      const plane = slot.kind === "biomask" ? undefined : slot.modular ?? slot.houndSprite, stretch = firstPerson ? 1 : spriteStretch;
      if (plane && plane.scale.y !== stretch) { plane.position.y *= stretch / plane.scale.y; plane.scale.y = stretch; }
      object.visible = (entity.opacity ?? 1) > 0.02 && !(firstPerson && entity.id === "me");
    }
    for (const [id, slot] of pool) if (!seen.has(id)) { removeSlot(slot); pool.delete(id); }
    drawResin(state.infestationResin);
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

  function sizePixels() {
    renderer.setPixelRatio(cssPixels * (reliefShown ? ISLES_RELIEF_V1.pixels : 1));
    renderer.setSize(cssWidth, cssHeight, false);
    renderer.getDrawingBufferSize(captureSize);cloakScene.setSize(captureSize.x,captureSize.y);
  }
  return {
    render,
    standingLift,
    resize(width, height, pixelRatio) {
      if(disposed)return;
      cssWidth = Math.max(1, width); cssHeight = Math.max(1, height);
      cssPixels = Math.min(2, pixelRatio); sizePixels();
    },
    project(x, y, z) {
      const v = new Vector3(x, y, z).project(activeView);
      return {x: (v.x + 1) / 2 * cssWidth, y: (1 - v.y) / 2 * cssHeight,
        visible: Math.abs(v.x) <= 1.1 && Math.abs(v.y) <= 1.1 && v.z < 1 && (activeView !== firstPersonView || v.z >= -1)};
    },
    setCutaway(enabled) { cutEnabled = enabled; },
    setSeaDrop(metres) { sea.position.y = SEA_LEVEL_V1 - Math.max(0, Math.min(SEA_DROP_MAX, metres)); },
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
        nativeRemoteMissing:[...pool.entries()].reduce((sum,[id,slot])=>sum+(id.startsWith("remote:")?(slot.painter?.missingAssets.length??0):0),0),nativePool:nativePool.stats(),resources:renderResources.stats(),
        infestationSlots:[...pool.values()].filter(slot=>slot.kind==="infestation").length};
    },
    hunterVisuals(){return [...pool.entries()].filter(([,slot])=>slot.kind==="yautja").map(([id,slot])=>({id,key:slot.kitKey??null,native:!!slot.modular,pose:slot.frame?.pose??null,maskWorn:slot.frame?.maskWorn??null,maskFlashAt:slot.frame?.maskFlashAt??null,crossboltLoaded:slot.frame?.crossboltLoaded??null,aiming:!!slot.frame?.aiming,facing:slot.frame?.facing??1,leapRig:!!slot.frame?.rigFrame,cloaked:slot.cloak?.uIslesCloak.value??0,optics:(id==="me"?modularPainter:slot.painter)?.maskOpticsIntensity??0,opticsTexture:!!slot.opticsTexture,missing:slot.painter?.missingAssets.length??(id==="me"?hunterMissing:0),vocalCue:slot.frame?.vocalReceipt?.cue??null,vocalAge:slot.frame?.vocalReceipt?.time()??null}));},
    nativeHunterCapture(id){const slot=pool.get(id),canvas=slot?.maskCanvas??(id==="me"?modularPainter:slot?.painter)?.canvas;return canvas?.toDataURL("image/png")??null;},
    weaponEffectsV284(){return [...pool.entries()].filter(([,slot])=>!!slot.weaponEffectV284).map(([id,slot])=>({id,ready:slot.weaponEffectV284!.ready,x:slot.object.position.x,y:slot.object.position.y,z:slot.object.position.z}));},
    groundBiomaskSurfaceV5(){const surface=pool.get("local-biomask")?.maskSurfaceV5;return surface?{
      ...surface,ground:{...surface.ground},bounds:{min:{...surface.bounds.min},max:{...surface.bounds.max}},source:{...surface.source,alpha:{...surface.source.alpha}}}:null;},
    dispose() {
      if(disposed)return;
      disposed = true;
      for(const slot of pool.values())removeSlot(slot);pool.clear();nativePool.dispose();
      infestationKit?.dispose();infestationKit=null;infestationRim?.dispose();infestationRim=null;infestationHiveMaterial?.dispose();infestationHiveMaterial=null;
      for(const zone of loaded.values())dropZone(zone);loaded.clear();
      // No modelLoading.abort(): three's FileLoader shares one fetch per URL across every
      // LoadingManager, so aborting here would fail the same model for a live scene.
      // The closed cache releases any template that resolves late.
      modelCache.dispose();modelDimensions.clear();
      renderResources.dispose();propMaterials.clear();scene.clear();
      modularPainter=null;hunterTexture=null;hunterOpticsTexture=null;
      renderer.dispose();
    },
  };
}
