/** Eye-level surface details, in metres. Only the albedo of scenery
 * changes. The same Lambert illumination, depth, cutaway and shadow casters
 * are used in both cameras and all biomask modes. */
import {
  Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MirroredRepeatWrapping, PlaneGeometry, RepeatWrapping,
  RGBAFormat, ShaderMaterial, TextureLoader, Vector2, Vector3, Vector4, DataArrayTexture, ImageLoader, type MeshLambertMaterial, type Scene, type Texture,
} from "three";
import type {IslesResourceScopeV270} from "./islesRenderResourcesV270";
import type {IslesTileKindV1} from "./islesMapV1";
import {ISLES_ROOM_SURFACE_V1, ISLES_ROOM_V1, ISLES_VAULT_V1} from "./islesFpsVaultV1";
import type {IslesUndergroundKindV1} from "./islesUndergroundV1";
import {ISLES_ANTI_TILING_FINISHES_V1, ISLES_ANTI_TILING_GLSL_V1, ISLES_ANTI_TILING_V1, islesAntiTilingUniformValuesV1, type IslesAntiTilingLevelV1} from "./islesAntiTilingV1";

import {
  createIslesWaterUniformsV1, ISLES_BED_COLOR_V1, ISLES_LAVA_COLOR_V1, ISLES_LAVA_LIGHT_V1, ISLES_SHORE_GLSL_V1, ISLES_WATER_FRAGMENT_V1, ISLES_WATER_LIFT_V1,
  ISLES_WATER_SURFACE_V1, ISLES_WATER_VERTEX_V1,
} from "./islesWaterV1";

import {ISLES_FACADE_GLSL_V1, ISLES_FACADE_SIGHT_V1, ISLES_FACADE_STRIDE_V1} from "./islesFacadeV1";

type Finish = "terrain" | "foliage" | "bark" | "crate" | "metal" | "water";

// The terrain carries four bytes per vertex. Horizontal faces: finish, four
// shadow bits and four verge bits, grounded instance, zero. Vertical faces:
// finish, unit in decimetres, height from base and distance below cap.
export const ISLES_FINISH_V1: Partial<Record<IslesTileKindV1, number>> = {
  grass: 1, jungle: 1, savanna: 1, road: 2, rail: 2, wall: 3, building: 4, roof: 4, ruin: 5, pillar: 5,
  rock: 6, sand: 7, snow: 7, water: 8, ford: 8, mud: 8,
};

/** A 1×1 single-layer array bound until the detail textures are packed (a sampler2DArray must never be unbound). */
function placeholderArray() {
  const texture = new DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1);
  texture.needsUpdate = true;
  return texture;
}

// Repeated, filtered value noise. No per-frame RNG, readback or canvas, and
// no extra network request when zooming or streaming the next zone.
function valueNoise() {
  const size = 128, bytes = new Uint8Array(size * size * 4);
  let seed = 0x692d572;
  for (let i = 0; i < bytes.length; i++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    bytes[i] = seed >>> 24;
  }
  const texture = new DataTexture(bytes, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter; texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}

const NOISE = `
uniform sampler2D uIslesNoise;
vec4 islesGrain(vec2 p) { return texture2D(uIslesNoise, p * (1.0 / 128.0)); }
`;
const SURFACE = NOISE + `
uniform float uIslesSurface, uIslesOverview;
uniform float uIslesRoom;
uniform sampler2D uIslesPlate;
uniform sampler2D uIslesFern;
uniform float uIslesTile;
varying vec2 vIslesSurfaceUV;
float islesGrit(vec2 p) {
  return texture2D(uIslesPlate, p * 0.19).r - 0.32;
}
float islesLine(float d, float width, float feather) {
  return 1.0 - smoothstep(width, width + feather, abs(d));
}
`;
// Rain (story ISLES-RENDU-A): the ground darkens, and at eye level its hollows mirror the air at grazing angles.
const WET_COLOR = `
float islesPool = 0.;
if (uIslesWet > 0.01 && vIslesUpright < 0.5) {
  float islesKind = floor(vIslesFinish.x + 0.5);
  if (vIslesWorld.y > 0.05) {
    if (uIslesSurface > 0.5) {
      float hollow = islesGrain(vIslesSurfaceUV * 0.55).r * 0.7 + islesGrain(vIslesSurfaceUV * 2.3).g * 0.3;
      islesPool = uIslesWet * smoothstep(0.5, 0.66, hollow) * (islesKind == 2. ? 1. : 0.5);
    }
    diffuseColor.rgb *= 1. - 0.3 * uIslesWet - 0.25 * islesPool;
  }
}
`;
// Snow, ash or sand that stays (story ISLES-RENDU-B): hollows and still places first, never on water.
const LAY_COLOR = `
if (uIslesLayShare > 0.01 && vIslesUpright < 0.5 && vIslesWorld.y > 0.05) {
  // From above the noise plate is not loaded: slow waves make the drifts.
  float islesHeap = uIslesSurface > 0.5 ? islesGrain(vIslesSurfaceUV * 0.21).b * 0.6 + islesGrain(vIslesSurfaceUV * 1.7).r * 0.4
    : 0.5 + 0.14 * sin(vIslesSurfaceUV.x * 0.9 + sin(vIslesSurfaceUV.y * 0.7) * 1.6) * cos(vIslesSurfaceUV.y * 0.8 - vIslesSurfaceUV.x * 0.31);
  diffuseColor.rgb = mix(diffuseColor.rgb, uIslesLay * (0.86 + 0.2 * islesHeap), 0.93 * smoothstep(1.02 - uIslesLayShare, 1.3 - uIslesLayShare, islesHeap + 0.3 * uIslesLayShare));
}
`;
const WET_SHEEN = `
if (islesPool > 0.01) {
  float islesGraze = 1. - max(0., dot(normalize(vNormal), normalize(vViewPosition)));
  outgoingLight += uIslesAirTint * mix(0.75, 0.08, uIslesNight) * islesPool * (0.03 + 0.8 * pow(islesGraze, 4.));
}
`;
const TERRAIN = `
uniform float uIslesWet, uIslesNight, uIslesLayShare, uIslesGloom; uniform vec3 uIslesAirTint, uIslesLay, uIslesLavaCrust, uIslesLavaHot, uIslesLavaCore;
varying vec4 vIslesFinish;
varying float vIslesUpright;
float islesEdge(float flags, vec4 edges) {
  vec4 marked = mod(floor(flags / vec4(1., 2., 4., 8.)), 2.);
  vec4 ds = mix(vec4(3.), edges, marked);
  return min(min(ds.x, ds.y), min(ds.z, ds.w));
}
float islesHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
` + ISLES_VAULT_V1 + ISLES_ROOM_SURFACE_V1 + ISLES_FACADE_GLSL_V1 + `
vec3 islesTerrainFinish(vec3 paint, vec2 p) {
  // Only the wall distances interpolate. Recover integer tags after the
  // perspective division, including on long grazing triangles.
  float kind = floor(vIslesFinish.x + 0.5);
  vec4 fleck = islesGrain(p * 4.1), clouds = islesGrain(p * 0.52);
  // Story ISLES-LOT-AA: the height grit is sampled without repetition (islesAntiTilingV1).
  float relief = islesGroundGrit(p) * 2.4 + (fleck.g - 0.5) * 0.28;
  if (vIslesUpright > 0.5) {
    // Mineral cliff faces are continuous. Buildings get a separate scale
    // of panel joints, pilasters, rain marks, sill and coping stones.
    float unitScale = floor(vIslesFinish.y + 0.5) * 0.1;
    float base = vIslesFinish.z * unitScale, cap = vIslesFinish.w * unitScale;
    float rain = islesGrain(p * vec2(13., 0.55)).r;
    float wash = rain * 0.36 + clouds.r * 0.48 + fleck.r * 0.16;
    if (kind == 4. && vIslesFabric > 0.5) return islesFacade(paint, p, base, cap, fleck, clouds, relief);
    float damp = 1.0 - smoothstep(0.1, 1.55, base + wash - 0.62);
    float tone = clamp(0.94 + relief + 0.84 * (wash - 0.5), 0.28, 1.65);
    vec3 surface = mix(paint, vec3(0.064, 0.089, 0.042), damp * 0.61);
    if (kind >= 3. && kind <= 5.) {
      float ancient = step(4.5, kind);
      vec2 unit = mix(vec2(1.95, 1.05), vec2(1.4, 0.65), ancient);
      vec2 course = (p + (relief * 0.028 + (fleck.r - 0.5) * 0.026)) / unit;
      course.x += mod(floor(course.y), 2.) * mix(0.13, 0.5, ancient);
      vec2 block = fract(course), joint = min(block, 1. - block) * unit;
      float gap = min(joint.x, joint.y);
      float seam = islesLine(gap, 0.012, 0.024);
      float chip = islesLine(joint.y - 0.044, 0.007, 0.019) * sign(block.y - 0.5);
      float rib = abs(mod(p.x + 2., 4.) - 2.);
      float band = min(cap - 0.21, base - 0.32);
      float support = max(islesLine(rib, 0.14, 0.02) * (1. - ancient), 1. - smoothstep(0., 0.025, band));
      float shade = max(islesLine(rib, 0.16, 0.15) * (1. - ancient), 1. - smoothstep(0., 0.18, band));
      float stone = islesGrain(floor(course) + 0.5).b;
      float nail = islesLine(length(joint - vec2(0.14)), 0.019, 0.015) * (1. - ancient);
      tone *= mix(0.84 + stone * 0.34 - seam * 0.67 + chip * 0.32 - nail * 0.68, 0.91, support);
      tone *= 1. - 0.51 * (shade - support) + 0.42 * islesLine(cap - 0.17, 0.014, 0.022);
      // A slotted lintel under the cap, and recessed window panes aligned
      // to the existing lit windows, only on inhabited building facades.
      float slots = islesLine(cap - 0.58, 0.118, 0.025) * islesLine(mod(p.x, 0.25) - 0.125, 0.055, 0.017);
      tone *= 1. - slots * (1. - support) * (1. - ancient) * 0.68;
      if (kind == 4.) {
        vec2 pane = abs(vec2(mod(p.x, uIslesTile) - 0.5 * uIslesTile, mod(base, 3.2) - 1.6));
        float windowEdge = max(pane.x - 0.55, pane.y - 0.65);
        surface = mix(surface, vec3(0.041, 0.071, 0.080), (1. - smoothstep(0., 0.025, windowEdge)) * smoothstep(0.05, 0.19, cap));
        tone *= 1. - islesLine(windowEdge - 0.04, 0.033, 0.029) * 0.62;
      }
    } else {
      float strata = fract(p.y * 1.23 + wash * 0.28 + clouds.g * 0.52);
      tone *= 0.64 + 0.36 * smoothstep(0.0, 0.12, strata) + 0.15 * clouds.b;
    }
    return surface * tone * (0.48 + 0.52 * smoothstep(0., 0.6, base));
  }

  vec2 within = fract(p / uIslesTile);
  vec4 edges = vec4(1. - within.x, within.x, 1. - within.y, within.y) * uIslesTile;
  float flags = floor(vIslesFinish.y + 0.5);
  float wall = islesEdge(flags, edges);
  float verge = islesEdge(floor(flags / 16.), edges);
  float shadow = 0.43 + 0.57 * smoothstep(0., min(uIslesTile, 0.94), wall);
  if (vIslesFinish.z > 0.5) shadow *= 0.30 + 0.70 * smoothstep(0.09, 0.49, length(within - 0.5));
  float earth = clamp(0.91 + relief + (clouds.r - 0.5) * 0.38, 0.26, 1.74);
  if (kind == 1. || kind == 2.) {
    // Both sides of the same grass/dirt boundary share world coordinates.
    float dryness = fleck.g * 0.24 + clouds.r * 0.35 + clouds.b * 0.41;
    float fray = relief * 0.21 + (fleck.r - 0.5) * 0.38 + (dryness - 0.5) * 0.48;
    // Story ISLES-LOT-AA: the grass/track border wanders with a large-scale noise and widens, instead of following the tile edges.
    float soft = 0.;
    if (uIslesAT.x > 0.5) { fray += (islesATValue(p / 3.1 + 1.7) - 0.5) * 2. * uIslesATDist.z; soft = uIslesATDist.w; }
    float grass = smoothstep(-0.15 - soft, 0.17 + soft, (kind == 1. ? verge : -verge) + fray);
    float stalks = islesGrain(p * vec2(23., 14.) + fleck.xy + p.yx * vec2(12., -3.)).b;
    vec3 weed = kind == 1. ? paint : vec3(0.16, 0.30, 0.064);
    vec3 dust = kind == 2. ? paint : vec3(0.26, 0.21, 0.16);
    weed = mix(weed, vec3(0.22, 0.17, 0.045), smoothstep(0.39, 0.84, dryness) * 0.68);
    weed *= 0.24 + 0.49 * stalks + 0.48 * fleck.b;
    dust *= 0.98 - 0.22 * islesLine(verge + fray * 0.3 - 0.46, 0.068, 0.12);
    paint = mix(dust, weed, grass);
  }
  if (kind == 7.) earth = mix(1., earth, 0.47);
  return paint * shadow * earth;
}
// Overview finish (camera above): built volumes only. Floors, bays of
// windows and a coping on the facades; a parapet, joints and a few roof
// units on flat roofs; courses of tiles on pitched red roofs. Arithmetic
// hash only: no texture is needed outside the eye-level camera.
uniform vec4 uIslesGround[9];
float islesValue(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(islesHash(i), islesHash(i + vec2(1., 0.)), f.x), mix(islesHash(i + vec2(0., 1.)), islesHash(i + vec2(1., 1.)), f.x), f.y);
}
// Story ISLES-LOT-T: open ground seen from above. Mottling, dark stains or
// patches (asphalt repairs, puddles, wet mud) and a dusty verge where a road
// meets grass, so paths read for the hunt. uIslesGround[finish]: mottle,
// size in metres, stain, verge (islesTerrainLookV1 "overview.ground").
vec3 islesGroundOverview(vec3 paint, vec2 p, float kind) {
  vec4 d = kind < 1.5 ? uIslesGround[1] : kind < 2.5 ? uIslesGround[2] : kind < 6.5 ? uIslesGround[6] : kind < 7.5 ? uIslesGround[7] : uIslesGround[8];
  if (kind > 2.5 && kind < 5.5) return paint;
  if (d.x + d.z + d.w <= 0.) return paint;
  vec2 q = p / d.y;
  float n = islesValue(q) * 0.65 + islesValue(q * 2.7 + 5.3) * 0.35;
  float shade = 1. + (n - 0.5) * 2. * d.x;
  shade *= 1. - smoothstep(0.6, 0.78, islesValue(q * 0.43 + 11.7)) * d.z;
  shade *= 0.97 + 0.06 * islesHash(floor(p * 2.));
  vec2 within = fract(p / uIslesTile);
  vec4 edges = vec4(1. - within.x, within.x, 1. - within.y, within.y) * uIslesTile;
  float verge = islesEdge(floor(floor(vIslesFinish.y + 0.5) / 16.), edges);
  vec3 dust = mix(paint, vec3(0.63, 0.58, 0.48), 0.55);
  return mix(paint, dust, d.w * (1. - smoothstep(0.15, 0.9 + 0.5 * n, verge))) * shade;
}
vec3 islesTerrainOverview(vec3 paint, vec2 p) {
  float kind = floor(vIslesFinish.x + 0.5);
  if (kind != 4.) return vIslesUpright > 0.5 || kind < 0.5 ? paint : islesGroundOverview(paint, p, kind);
  bool tiled = paint.r > paint.b * 1.6;
  if (vIslesUpright > 0.5) {
    float unitScale = floor(vIslesFinish.y + 0.5) * 0.1;
    float base = vIslesFinish.z * unitScale, cap = vIslesFinish.w * unitScale;
    float storey = floor(base / 3.2), bay = floor(p.x / uIslesTile);
    vec2 pane = abs(vec2(mod(p.x, uIslesTile) - 0.5 * uIslesTile, mod(base, 3.2) - 1.75));
    float edge = max(pane.x - 0.31 * uIslesTile, pane.y - 0.72);
    float glass = (1. - smoothstep(0., 0.1, edge)) * smoothstep(0.15, 0.45, cap);
    float lit = islesHash(vec2(bay, storey));
    vec3 pane3 = mix(vec3(0.085, 0.125, 0.155), vec3(0.30, 0.38, 0.43), step(0.82, lit) * 0.7);
    vec3 wall = tiled ? vec3(0.78, 0.73, 0.64) : paint * (0.92 + 0.16 * islesHash(vec2(floor(p.x / (uIslesTile * 6.)), 3.)));
    wall *= 1. - 0.22 * islesLine(mod(base, 3.2), 0.07, 0.06) * step(3., base);
    wall *= 1. + 0.28 * islesLine(cap - 0.14, 0.14, 0.05);
    return mix(wall, pane3, glass * 0.86);
  }
  vec2 within = fract(p / uIslesTile);
  vec4 edges = vec4(1. - within.x, within.x, 1. - within.y, within.y) * uIslesTile;
  float flags = floor(vIslesFinish.y + 0.5);
  float rim = islesEdge(floor(flags / 16.), edges), wallShadow = islesEdge(flags, edges);
  float grain = 0.95 + 0.1 * islesHash(floor(p * 3.));
  if (tiled) {
    // Courses of tiles across the slope, a lighter ridge at the eaves.
    float course = islesLine(mod(p.y, 0.6) - 0.3, 0.05, 0.07);
    return paint * grain * (1. - 0.2 * course) * (1. + 0.22 * (1. - smoothstep(0.12, 0.3, rim)));
  }
  vec3 roof = paint * grain * (0.9 + 0.16 * islesHash(floor(p / (uIslesTile * 8.))));
  // Parapet: a light coping on the drop, its shadow inside.
  roof *= 1. + 0.3 * (1. - smoothstep(0.22, 0.3, rim)) - 0.22 * islesLine(rim - 0.52, 0.16, 0.14);
  roof *= 0.7 + 0.3 * smoothstep(0., 0.9, wallShadow);
  // Roofing joints every four tiles, and a unit (vent, skylight) on a few tiles away from the edges.
  vec2 joint = abs(mod(p, uIslesTile * 4.) - uIslesTile * 2.);
  roof *= 1. - 0.1 * islesLine(min(joint.x, joint.y), 0.04, 0.05);
  vec2 cellId = floor(p / uIslesTile);
  if (rim > 2.9 && wallShadow > 2.9 && islesHash(cellId) > 0.9) {
    vec2 box = abs(within - 0.5) * uIslesTile;
    float inside = 1. - smoothstep(0., 0.06, max(box.x - 0.32 * uIslesTile, box.y - 0.26 * uIslesTile));
    float lid = 1. - smoothstep(0., 0.06, max(box.x - 0.24 * uIslesTile, box.y - 0.18 * uIslesTile));
    vec3 unit = islesHash(cellId + 7.) > 0.5 ? vec3(0.62, 0.64, 0.65) : vec3(0.16, 0.21, 0.25);
    roof = mix(roof, mix(roof * 0.55, unit, lid), inside);
  }
  return roof;
}
`;

const INSTANCE: Record<Exclude<Finish, "terrain" | "water">, string> = {
  foliage: `
    // Project the existing fern plate into the upper hemisphere. Only the
    // hue and value use the fern coverage, never the object's opacity.
    vec4 leaf = texture2D(uIslesFern, uv * vec2(2., 0.71) + vec2(0., 0.06));
    vec4 tip = texture2D(uIslesFern, uv * vec2(3., 0.86) + vec2(0.21, 0.17));
    float clump = islesGrain(uv * vec2(31., 14.)).g;
    float light = 0.52 + 0.93 * uv.y + 0.58 * (clump - 0.5);
    float detail = mix(0.63 + islesGrit(uv * 4.), 0.21 + 4.1 * leaf.g, leaf.a);
    detail = mix(detail, 0.19 + 4.3 * tip.g, tip.a * 0.64);
    return paint * vec3(1.46, 1.04, 1.09) * light * max(0.17, detail);`,
  bark: `
    vec4 broad = islesGrain(uv * vec2(18., 5.));
    float stripe = islesGrain(uv * vec2(39., 8.) + broad.xy).g;
    float grit = islesGrit(uv * vec2(5., 2.5));
    float moss = smoothstep(0.44, 0.82, broad.b + grit - 0.38 * uv.y);
    return mix(paint, vec3(0.12, 0.16, 0.04), moss) * max(0.19, 0.32 + stripe * 1.5 + grit * 3.) * (0.6 + 0.7 * uv.y);`,
  crate: `
    vec2 inset = min(uv, 1. - uv);
    float brace = min(min(inset.x, inset.y), abs(inset.x - inset.y));
    float board = 1. - islesLine(fract(uv.x * 7.), 0.015, 0.04) * 0.62;
    float band = islesLine(brace, 0.044, 0.012);
    float stud = islesLine(length(inset - 0.049), 0.014, 0.004);
    float grain = islesGrain(uv * vec2(61., 5.)).r;
    return mix(paint * board * (0.50 + grain), vec3(0.092, 0.081, 0.067) + stud * 0.18, band)
      * (1. - 0.7 * islesLine(brace - 0.058, 0.005, 0.014) + islesGrit(uv * 2.));`,
  metal: `
    vec2 inset = min(uv, 1. - uv);
    float rim = min(inset.x, inset.y);
    float weather = islesGrain(uv * vec2(19., 4.)).g;
    float lip = islesLine(rim - 0.063, 0.007, 0.016);
    return paint * max(0.19, 0.87 + weather * 0.29 - lip * 0.58 + islesGrit(uv * 2.) * 1.9);`,
};

/** Weather and hour as the sky and the ground read them, shared by reference (story ISLES-RENDU-A). */
function createAirUniforms() {
  return {uIslesSun: {value: new Vector3(-3, 6, 2).normalize()}, uIslesSunTint: {value: new Color("#fff1d6")}, uIslesLow: {value: 0}, uIslesCover: {value: 0.3},
    uIslesGloom: {value: 0}, uIslesFlash: {value: 0}, uIslesAirTint: {value: new Color("#8fb0b8")}, uIslesAirShare: {value: 0},
    uIslesDrift: {value: new Vector2()}, uIslesWet: {value: 0}, uIslesLay: {value: new Color("#e6edf2")}, uIslesLayShare: {value: 0}};
}
/** Air of the view, written by the scene at each image. */
export type IslesAirUniformsV1 = ReturnType<typeof createAirUniforms>;

/** Colour of the sky along a ray of length one: read by the background and by the water that mirrors it. */
const SKY = NOISE + `
uniform vec3 sky, mist, uIslesSun, uIslesSunTint, uIslesAirTint; uniform vec2 uIslesDrift;
uniform float night, uIslesLow, uIslesCover, uIslesGloom, uIslesFlash, uIslesAirShare;
float islesCloud(vec2 p) {
  vec4 mass = islesGrain(p);
  float d = mass.r * 0.5 + islesGrain(p * 2.31 + mass.xy).g * 0.27 + islesGrain(p * 5.3 + uIslesDrift * .4).b * 0.15 + islesGrain(p * 13.7).a * 0.08;
  float edge = mix(.72, .2, uIslesCover);
  return smoothstep(edge, edge + .26, d);
}
vec3 islesSky(vec3 ray) {
  float h = max(0., ray.y), day = 1. - night;
  float sun = max(0., dot(ray, uIslesSun));
  // Clear air: deep above, pale and warm near a low sun.
  vec3 blue = sky * (1.7 - h * 0.75) + mix(vec3(.13, .23, .27), vec3(.03, .105, .21), pow(h, .45)) * day * (1. - .45 * uIslesLow);
  blue += uIslesSunTint * day * (.16 * pow(sun, 9.) + .3 * pow(sun, 90.)) * (1. + uIslesLow);
  blue = mix(blue, uIslesSunTint * .95, min(1., day * 1.6) * uIslesLow * .85 * pow(1. - h, 4.) * (.3 + .7 * pow(sun, 2.)));
  // The disc of the sun, or the moon with its halo and the stars.
  blue += uIslesSunTint * day * 2.4 * smoothstep(.99935, .99965, sun);
  blue += vec3(.55, .62, .75) * night * (smoothstep(.99945, .9997, sun) * .9 + .1 * pow(sun, 60.));
  vec2 star = ray.xz / (.4 + h) * 90.; vec4 dust = islesGrain(floor(star) + .5);
  blue += night * step(.982, dust.r) * dust.g * .5 * smoothstep(.42, .1, length(fract(star) - .5)) * smoothstep(.03, .3, h);
  // A layer of clouds, thinned and lit by what stands between them and the light.
  vec2 p = ray.xz * (2.75 / (0.105 + h)) + uIslesDrift;
  float cloud = islesCloud(p);
  if (cloud > .003) {
    float behind = islesCloud(p + uIslesSun.xz * 1.5);
    float lit = exp(-1.7 * behind) * (1. - .75 * uIslesGloom);
    vec3 light = mix(vec3(.78, .8, .8), uIslesSunTint * .9, .35 + .65 * uIslesLow);
    vec3 shade = mix(vec3(.3, .35, .38), vec3(.085, .1, .12), uIslesGloom);
    vec3 mass = mix(mix(shade, light, lit * (.35 + .65 * (1. - cloud * .5))), mix(vec3(.009, .016, .038), vec3(.05, .06, .085), lit * (1. - uIslesGloom)), night);
    mass += uIslesSunTint * day * .45 * pow(sun, 24.) * (1. - cloud) * (1. - uIslesGloom);
    blue = mix(blue, mass, cloud * .94);
  }
  blue = mix(blue, uIslesAirTint * mix(1., .1, night) * mix(.62, .42, uIslesGloom), uIslesAirShare * .55);
  blue += vec3(.5, .56, .7) * uIslesFlash * (.35 + .65 * cloud);
  return mix(mist, blue, smoothstep(0., mix(.24, .5, uIslesAirShare), h));
}
`;

/** The screen behind the drawn world: the sky, or the ceiling of a place when `room` gives the shared uniforms. */
function makeBackground(noise: Texture, skyColor: Color, horizon: Color, night: {value: number}, air: IslesAirUniformsV1, room?: Record<string, {value: unknown}>) {
  const material = new ShaderMaterial({
    depthWrite: false,
    uniforms: room ?? {uIslesNoise: {value: noise}, sky: {value: skyColor}, mist: {value: horizon}, night, ...air},
    vertexShader: `
      varying vec3 vRay;
      void main() {
        vRay = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.) * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: room ? SURFACE + ISLES_VAULT_V1 + `
      varying vec3 vRay;
      void main() {
        gl_FragColor = vec4(islesVault(vRay), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` : SKY + `
      varying vec3 vRay;
      void main() {
        gl_FragColor = vec4(islesSky(normalize(vRay)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new PlaneGeometry(2, 2), material);
  sky.name = room ? "isles-fps-vault" : "isles-fps-sky";
  sky.frustumCulled = false; sky.renderOrder = 1000;
  sky.raycast = () => {};
  return sky;
}

/** `groundDetail`: nine (mottle, metres, stain, verge) of the overview ground, by finish code (Story ISLES-LOT-T); none: plain. */
export function createIslesFpsSurfacesV1(scene: Scene, resources: IslesResourceScopeV270, tileMeters: number, skyColor: Color, groundDetail?: readonly (readonly number[])[],
  antiTiling: IslesAntiTilingLevelV1 = ISLES_ANTI_TILING_V1.quality) {
  const horizon = new Color(), nightMist = new Color("#101d2a"), night = {value: 0}, air = createAirUniforms();
  // Story ISLES-LOT-AA: anti-tiling of the ground (islesAntiTilingV1.json); detail textures load with the eye-level view.
  const at = ISLES_ANTI_TILING_V1, detailLoaded = ISLES_ANTI_TILING_FINISHES_V1.map(() => false);
  let atLevel = antiTiling;
  const atValues = () => islesAntiTilingUniformValuesV1(at, atLevel, detailLoaded);
  const initialAt = atValues();
  const atUniforms = {
    uIslesAT: {value: new Vector4(...initialAt.main)}, uIslesATMacro: {value: new Vector4(...initialAt.macro)},
    uIslesATDist: {value: new Vector4(...initialAt.distance)}, uIslesATGrit: {value: initialAt.grit},
    uIslesATLod: {value: new Vector4(...initialAt.lod)}, uIslesATTune: {value: new Vector2(...initialAt.tune)},
    uIslesATDetail: {value: initialAt.detail.map(d => new Vector4(...d))}, uIslesATMean: {value: initialAt.mean.map(m => new Vector3(...m))},
    uIslesATDetailTex: {value: resources.texture(placeholderArray()) as Texture},
  };
  const refreshAt = () => { const v = atValues(); atUniforms.uIslesAT.value.set(...v.main); v.detail.forEach((d, i) => atUniforms.uIslesATDetail.value[i].set(...d)); };
  const water = createIslesWaterUniformsV1();
  const uniforms = {
    uIslesSurface: {value: 0}, uIslesOverview: {value: 0}, uIslesTile: {value: tileMeters},
    uIslesGround: {value: Array.from({length: 9}, (_, i) => new Vector4(...((groundDetail?.[i] ?? [0, 1, 0, 0]) as [number, number, number, number])))},
    uIslesWet: air.uIslesWet, uIslesLay: air.uIslesLay, uIslesLayShare: air.uIslesLayShare, uIslesAirTint: air.uIslesAirTint, uIslesNight: night, uIslesGloom: air.uIslesGloom, ...water,
    uIslesRoom: {value: 0}, uIslesCeiling: {value: 0}, uIslesRoomMist: {value: new Color()}, uIslesRoomLamp: {value: new Color()},
    uIslesExit: {value: new Vector3()},
    uIslesNoise: {value: null as Texture | null}, uIslesPlate: {value: null as Texture | null}, uIslesFern: {value: null as Texture | null},
  };
  let sky: ReturnType<typeof makeBackground> | undefined, vault: typeof sky;
  /** Eye-level finish and sky when `enabled`; otherwise the overview finish of built volumes when `overview`.
   * `day`: colour of the far air at this hour. `room`: the hunter looks from inside a place of this kind; its ceiling, walls and floor take their own finish. */
  function enable(enabled: boolean, nightFactor: number, overview = false, room?: IslesUndergroundKindV1, day?: Color, relief = false) {
    uniforms.uIslesOverview.value = overview && !enabled ? relief ? 2 : 1 : 0; // 2: plainer ground, for a slow machine (islesReliefV1)
    if ((enabled || room) && !sky) {
      const noise = grain(); uniforms.uIslesPlate.value = noise;
      sky = resources.tree(makeBackground(noise, skyColor, horizon, night, air));
      scene.add(sky);
      if (typeof document !== "undefined" && typeof document.createElementNS === "function") {
        const loader = new TextureLoader();
        const load = (src: string, sampler: {value: Texture | null}) => {
          const map = resources.texture(loader.load(src, texture => { if (!resources.closed) sampler.value = texture; }));
          map.wrapS = map.wrapT = MirroredRepeatWrapping;
          map.anisotropy = 2;
        };
        // Raw channels are height and foliage masks, never display colours.
        load("/game/assets/fps/terrain-v1/surface.png", uniforms.uIslesPlate);
        load("/game/props/v4/foreground-ferns.png", uniforms.uIslesFern);
        // Story ISLES-LOT-AA: detail albedo per finish, sRGB values read raw (the shader divides by their sRGB mean). A missing
        // or failed file leaves its slot off: that finish keeps the look it had before.
        if (enabled && atLevel !== "off") loadDetails();
      }
    }
    if (room && !vault) {
      vault = resources.tree(makeBackground(uniforms.uIslesNoise.value!, skyColor, horizon, night, air, uniforms));
      scene.add(vault);
    }
    if (overview && !enabled && atLevel !== "off") loadDetails(); // The ground seen from above wears the same materials.
    if (vault) vault.visible = !!room;
    uniforms.uIslesRoom.value = room ? ISLES_ROOM_V1[room] : 0;
    if (!room) uniforms.uIslesExit.value.set(0, 0, 0);
    if (sky) sky.visible = enabled;
    if (enabled && sky && atLevel !== "off") loadDetails();
    uniforms.uIslesSurface.value = enabled ? 1 : 0;
    night.value = nightFactor;
    if (enabled) { if (day) horizon.copy(day); else horizon.set("#648181").lerp(nightMist, nightFactor); }
    return enabled ? horizon : skyColor;
  }
  /** Height of the ceiling in metres, its mist and the colour of the lamp under it, for the place given to `enable`. */
  function setVault(ceiling: number, fog: Color, lamp: Color, exit?: {x: number; z: number} | null) {
    uniforms.uIslesExit.value.set(exit?.x ?? 0, exit?.z ?? 0, exit ? 1 : 0);
    uniforms.uIslesCeiling.value = ceiling;
    uniforms.uIslesRoomMist.value.copy(fog); uniforms.uIslesRoomLamp.value.copy(lamp);
  }
  let detailsRequested = false;
  /** Loads the five detail images and packs them into one array texture (layer = slot). A failed image leaves its layer off. */
  function loadDetails() {
    if (detailsRequested || typeof document === "undefined" || typeof document.createElementNS !== "function") return;
    detailsRequested = true;
    const size = 512, canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
    const context = canvas.getContext("2d", {willReadFrequently: true});
    if (!context) return;
    const loader = new ImageLoader();
    Promise.all(ISLES_ANTI_TILING_FINISHES_V1.map(name => loader.loadAsync(at.detail.path + at.detail.finishes[name].file).catch(() => null))).then(images => {
      if (resources.closed) return;
      const bytes = new Uint8Array(size * size * 4 * images.length);
      images.forEach((image, i) => {
        if (!image) return;
        context.clearRect(0, 0, size, size); context.drawImage(image, 0, 0, size, size);
        bytes.set(context.getImageData(0, 0, size, size).data, i * size * size * 4); detailLoaded[i] = true;
      });
      const texture = resources.texture(new DataArrayTexture(bytes, size, size, images.length));
      texture.wrapS = texture.wrapT = RepeatWrapping; texture.magFilter = LinearFilter; texture.minFilter = LinearMipmapLinearFilter;
      texture.generateMipmaps = true; texture.needsUpdate = true;
      atUniforms.uIslesATDetailTex.value = texture; refreshAt();
    });
  }
  /** Quality of the anti-tiling (islesAntiTilingV1): `off` restores the exact look before lot AA. */
  function setAntiTiling(level: IslesAntiTilingLevelV1) {
    atLevel = level; refreshAt();
    if (level !== "off" && sky) loadDetails();
    return atLevel;
  }
  /** The noise plate, made once in memory: the water reads it from above too. */
  function grain(): Texture { return uniforms.uIslesNoise.value ??= resources.texture(valueNoise()); }
  /** The sea, the ponds and the marshes (islesWaterV1). They mirror the sky of the hour with its own shader. */
  function finishWater(material: MeshLambertMaterial) {
    const initial = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "-water";
    material.onBeforeCompile = function(shader, renderer) {
      initial.call(this, shader, renderer); grain();
      Object.assign(shader.uniforms, {sky: {value: skyColor}, mist: {value: horizon}, night}, air, {uIslesNoise: uniforms.uIslesNoise, uIslesSurface: uniforms.uIslesSurface}, water);
      shader.vertexShader = ISLES_WATER_VERTEX_V1 + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + ISLES_WATER_LIFT_V1);
      shader.fragmentShader = shader.fragmentShader.replace("void main() {", SKY + ISLES_WATER_FRAGMENT_V1 + "void main() {")
        .replace("#include <color_fragment>", "#include <color_fragment>\nif (uIslesVision < .5) diffuseColor.rgb = islesWaterBody();")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (uIslesVision < .5) normal = normalize(mat3(viewMatrix) * islesUpward);")
        .replace("#include <opaque_fragment>", ISLES_WATER_SURFACE_V1 + "#include <opaque_fragment>");
    };
    return material;
  }
  function finish(material: MeshLambertMaterial, style: Finish) {
    if (style === "water") return finishWater(material);
    const initial = material.onBeforeCompile, key = material.customProgramCacheKey();
    const terrain = style === "terrain";
    material.customProgramCacheKey = () => key + "-surface-" + style;
    material.onBeforeCompile = function(shader, renderer) {
      initial.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms, terrain ? atUniforms : {});
      shader.vertexShader = "varying vec2 vIslesSurfaceUV;\n"
        + (terrain ? "attribute vec4 islesFinish; varying vec4 vIslesFinish; varying float vIslesUpright; varying float vIslesFabric;\n" : "")
        + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (terrain ? `
          vIslesFabric = floor(islesFinish.x / ${ISLES_FACADE_STRIDE_V1}.); vIslesFinish = vec4(islesFinish.x - vIslesFabric * ${ISLES_FACADE_STRIDE_V1}., islesFinish.yzw);
          vIslesUpright = 1. - abs(normal.y);
          vIslesSurfaceUV = normal.y > 0.5 ? position.xz : vec2(abs(normal.x) > 0.5 ? position.z : position.x, position.y);
        ` : "vIslesSurfaceUV = uv;"));
      const sample = terrain ? "islesAntiTiling(islesTerrainFinish(diffuseColor.rgb, vIslesSurfaceUV), vIslesSurfaceUV, floor(vIslesFinish.x + 0.5), vIslesUpright)"
        : "islesInstanceFinish(diffuseColor.rgb, vIslesSurfaceUV)";
      shader.fragmentShader = SURFACE
        + (terrain ? ISLES_ANTI_TILING_GLSL_V1 + ISLES_SHORE_GLSL_V1 + TERRAIN : "vec3 islesInstanceFinish(vec3 paint, vec2 uv) {\n" + INSTANCE[style] + "\n}\n")
        + shader.fragmentShader.replace("#include <color_fragment>",
          "#include <color_fragment>\n" + (terrain ? "islesViewDistance = uIslesOverview > 0.5 ? 9. : length(vViewPosition);\nif (uIslesOverview < 1.5) islesATPrepare(vIslesSurfaceUV);\n" + ISLES_FACADE_SIGHT_V1 : "") + "if (uIslesSurface > 0.5" + (terrain ? "" : " || uIslesOverview > 0.5") + ") diffuseColor.rgb = " + sample + ";"
          + (terrain ? "\nelse if (uIslesOverview > 0.5) { if (uIslesOverview > 1.5 || floor(vIslesFinish.x + 0.5) == 4. && (vIslesUpright < 0.5 || vIslesFabric < 0.5)) diffuseColor.rgb = islesTerrainOverview(diffuseColor.rgb, vIslesSurfaceUV) * (uIslesOverview > 1.5 ? 0.46 : 1.); else diffuseColor.rgb = min(vec3(1.), " + sample + " * 1.55); }" // The eye-level dress is made for a grazing light.
            + "\nelse if (uIslesRoom > 0.5) diffuseColor.rgb = islesRoomFace(diffuseColor.rgb, islesRoomParallax(vIslesSurfaceUV, vIslesWorld, abs((vec4(vNormal, 0.) * viewMatrix).x)), vIslesWorld, vIslesGlow);" + ISLES_BED_COLOR_V1 + WET_COLOR + LAY_COLOR + ISLES_LAVA_COLOR_V1 : ""));
      if (terrain) shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", WET_SHEEN + ISLES_LAVA_LIGHT_V1 + "#include <opaque_fragment>");
      // A tall backing wall above the plane shows the same ceiling as the background. Low ledges, stairs and roofs keep their tops.
      if (terrain) shader.fragmentShader = shader.fragmentShader.replace("#include <tonemapping_fragment>", `
  bool showVault = uIslesRoom > 0.5 && vIslesWorld.y > uIslesCeiling
    && vIslesUpright > 0.5 && (vIslesFinish.z + vIslesFinish.w) * vIslesFinish.y > 44.;
  if (showVault) gl_FragColor.rgb = islesVault(vIslesWorld - cameraPosition);
#include <tonemapping_fragment>`).replace("#include <fog_fragment>", "if (!showVault) {\n#include <fog_fragment>\n}");
    };
    return material;
  }
  return {finish, enable, air, water, setVault, setAntiTiling, antiTiling: () => ({level: atLevel, detailLoaded: [...detailLoaded]})};
}
