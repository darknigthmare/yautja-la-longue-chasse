/**
 * Story ISLES-LOT-AA — ground without visible repetition (islesAntiTilingV1.json), for the eye-level terrain finish of
 * islesFpsSurfaceV1. Three layers, all in world metres:
 * - stochastic sampling of the repeated maps: hex tiling after Heitz & Neyret (2018) in Mikkelsen's practical form (three
 *   fetches, each hex vertex with its own random offset and rotation, sharpened barycentric blend, variance kept) at `high`;
 *   two fetches mixed along a low-frequency index (Quilez's "texture repetition", technique 3) at `low`; the old single fetch at `off`;
 * - a macro variation: low-frequency value noise on the albedo, stronger far away, where the detail fades out;
 * - a detail albedo per finish (grass, road, rock, sand, mud: the GPT Image textures of terrain-detail-v1), near the camera only,
 *   loaded lazily; a finish whose texture is missing keeps the previous look.
 * The terrain is a Lambert material: it has no roughness channel, so only the albedo varies.
 * Cost (Story ISLES-RETOUR-DU-CHASSEUR): one hex grid in world metres (hex.cellMeters) and its hashes are computed once per
 * fragment (islesATPrepare) and shared by the grit and the detail layer; each vertex weight is lowered by a cut that grows with
 * the distance (lod), so a vertex below it costs no fetch: three fetches only along cell edges near the camera, one almost
 * everywhere far away. The blend stays continuous (weights minus the cut, renormalised). Fetches use textureLod with one mip
 * level derived once from the derivatives of the world position, so they are legal inside those branches.
 * Pure helpers here are unit-tested (tests/isles-anti-tiling-v1.test.mjs); the GLSL mirrors islesHexGridV1 and islesHexCutV1.
 */
import settingsJson from "../data/islesAntiTilingV1.json";

/** Quality levels: `off` is the exact path before lot AA. */
export type IslesAntiTilingLevelV1 = "off" | "low" | "high";
/** Finishes that receive a detail texture (codes of ISLES_FINISH_V1). */
export type IslesAntiTilingFinishV1 = "grass" | "road" | "rock" | "sand" | "mud";

/** One detail layer: finish code, file under `detail.path`, size of one repeat in metres, strength, mean colour of the texture (sRGB 0..1). */
export interface IslesAntiTilingDetailV1 { code: number; file: string; meters: number; strength: number; mean: [number, number, number] }

/** Settings of islesAntiTilingV1.json. */
export interface IslesAntiTilingSettingsV1 {
  quality: IslesAntiTilingLevelV1;
  levels: Record<IslesAntiTilingLevelV1, {code: number; fetches: number}>;
  hex: {cellMeters: number; blendExponent: number; rotate: boolean};
  /** Fetch LOD of the hex sampler: weight cut near / far (each in 0..1/3), distances in metres of the transition, mip bias,
   *  and the detail strength below which the detail layer is not fetched. */
  lod: {cutNear: number; cutFar: number; nearMeters: number; farMeters: number; mipBias: number; detailMinWeight: number};
  grit: {scale: number};
  macro: {meters: number; detailMeters: number; albedoNear: number; albedoFar: number};
  distance: {near: number; far: number};
  verge: {wanderMeters: number; softness: number};
  detail: {path: string; finishes: Record<IslesAntiTilingFinishV1, IslesAntiTilingDetailV1>};
}

/** Order of the detail layers in the shader (layers of uIslesATDetailTex). */
export const ISLES_ANTI_TILING_FINISHES_V1: readonly IslesAntiTilingFinishV1[] = ["grass", "road", "rock", "sand", "mud"];
const LEVELS: readonly IslesAntiTilingLevelV1[] = ["off", "low", "high"];

const positive = (value: unknown, name: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new Error(`islesAntiTilingV1: ${name} must be a positive number`);
  return value;
};
const share = (value: unknown, name: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) throw new Error(`islesAntiTilingV1: ${name} must be within 0..1`);
  return value;
};

/** Checks the settings (throws with the faulty field) and returns them typed. */
export function parseIslesAntiTilingV1(raw: unknown): IslesAntiTilingSettingsV1 {
  const s = raw as IslesAntiTilingSettingsV1;
  if (!s || !LEVELS.includes(s.quality)) throw new Error("islesAntiTilingV1: quality must be off, low or high");
  LEVELS.forEach((level, index) => { if (s.levels?.[level]?.code !== index) throw new Error(`islesAntiTilingV1: levels.${level}.code must be ${index}`); });
  positive(s.hex?.cellMeters, "hex.cellMeters"); positive(s.hex.blendExponent, "hex.blendExponent"); positive(s.grit?.scale, "grit.scale");
  positive(s.macro?.meters, "macro.meters"); positive(s.macro.detailMeters, "macro.detailMeters");
  share(s.macro.albedoNear, "macro.albedoNear"); share(s.macro.albedoFar, "macro.albedoFar");
  positive(s.distance?.near, "distance.near");
  if (positive(s.distance.far, "distance.far") <= s.distance.near) throw new Error("islesAntiTilingV1: distance.far must exceed distance.near");
  if (typeof s.verge?.wanderMeters !== "number" || s.verge.wanderMeters < 0) throw new Error("islesAntiTilingV1: verge.wanderMeters must be >= 0");
  share(s.verge.softness, "verge.softness");
  const cut = (value: unknown, name: string) => { if (share(value, name) >= 1 / 3) throw new Error(`islesAntiTilingV1: ${name} must stay below 1/3`); return value as number; };
  if (cut(s.lod?.cutNear, "lod.cutNear") > cut(s.lod.cutFar, "lod.cutFar")) throw new Error("islesAntiTilingV1: lod.cutFar must be >= lod.cutNear");
  if (typeof s.lod.nearMeters !== "number" || s.lod.nearMeters < 0 || positive(s.lod.farMeters, "lod.farMeters") <= s.lod.nearMeters) throw new Error("islesAntiTilingV1: lod.farMeters must exceed lod.nearMeters >= 0");
  if (typeof s.lod.mipBias !== "number" || !Number.isFinite(s.lod.mipBias) || Math.abs(s.lod.mipBias) > 2) throw new Error("islesAntiTilingV1: lod.mipBias must be within -2..2");
  share(s.lod.detailMinWeight, "lod.detailMinWeight");
  for (const finish of ISLES_ANTI_TILING_FINISHES_V1) {
    const d = s.detail?.finishes?.[finish];
    if (!d || !Number.isInteger(d.code) || typeof d.file !== "string" || !d.file) throw new Error(`islesAntiTilingV1: detail.finishes.${finish} is incomplete`);
    positive(d.meters, `detail.finishes.${finish}.meters`); share(d.strength, `detail.finishes.${finish}.strength`);
    if (!Array.isArray(d.mean) || d.mean.length !== 3 || d.mean.some(v => !(v > 0 && v <= 1))) throw new Error(`islesAntiTilingV1: detail.finishes.${finish}.mean must be three values in (0, 1]`);
  }
  return s;
}

/** The project settings (islesAntiTilingV1.json), checked once at load. */
export const ISLES_ANTI_TILING_V1: IslesAntiTilingSettingsV1 = parseIslesAntiTilingV1(settingsJson);

/** Level to use: a valid override (QA, settings menu) or the configured default. */
export function islesAntiTilingLevelV1(settings: IslesAntiTilingSettingsV1, override?: unknown): IslesAntiTilingLevelV1 {
  return LEVELS.includes(override as IslesAntiTilingLevelV1) ? override as IslesAntiTilingLevelV1 : settings.quality;
}

/** Shader slot of a finish code (ISLES_FINISH_V1), or -1 when the finish has no detail layer. */
export function islesAntiTilingSlotV1(settings: IslesAntiTilingSettingsV1, finishCode: number): number {
  return ISLES_ANTI_TILING_FINISHES_V1.findIndex(finish => settings.detail.finishes[finish].code === finishCode);
}

/** Uniform values (plain numbers) of a level; `loaded[i]` tells whether the detail texture of slot i is ready. */
export function islesAntiTilingUniformValuesV1(settings: IslesAntiTilingSettingsV1, level: IslesAntiTilingLevelV1, loaded: readonly boolean[] = []) {
  return {
    // y: scale from world metres to the skewed grid of islesHexGrid, whose cells are hex.cellMeters wide.
    main: [settings.levels[level].code, 1 / (settings.hex.cellMeters * 3.46410162), settings.hex.blendExponent, settings.hex.rotate ? 1 : 0] as [number, number, number, number],
    lod: [settings.lod.cutNear, settings.lod.cutFar, settings.lod.nearMeters, settings.lod.farMeters] as [number, number, number, number],
    tune: [settings.lod.detailMinWeight, settings.lod.mipBias] as [number, number],
    macro: [settings.macro.meters, settings.macro.detailMeters, settings.macro.albedoNear, settings.macro.albedoFar] as [number, number, number, number],
    distance: [settings.distance.near, settings.distance.far, settings.verge.wanderMeters, settings.verge.softness] as [number, number, number, number],
    grit: settings.grit.scale,
    detail: ISLES_ANTI_TILING_FINISHES_V1.map((finish, i) => {
      const d = settings.detail.finishes[finish];
      return [d.meters, d.strength, loaded[i] ? 1 : 0, d.code] as [number, number, number, number];
    }),
    mean: ISLES_ANTI_TILING_FINISHES_V1.map(finish => [...settings.detail.finishes[finish].mean] as [number, number, number]),
  };
}

/**
 * Hex grid of the stochastic sampler at point (x, y) in grid units (world metres × uIslesAT.y, cells hex.cellMeters wide): the three vertices of the enclosing triangle
 * of the skewed grid and their barycentric weights (non-negative, sum 1). Mirror of islesHexGrid in ISLES_ANTI_TILING_GLSL_V1.
 */
export function islesHexGridV1(x: number, y: number): {weights: [number, number, number]; vertices: [[number, number], [number, number], [number, number]]} {
  const sx = x * 3.46410162, sy = (-0.57735027 * x + 1.15470054 * y) * 3.46410162;
  const bx = Math.floor(sx), by = Math.floor(sy), fx = sx - bx, fy = sy - by, z = 1 - fx - fy;
  if (z > 0) return {weights: [z, fy, fx], vertices: [[bx, by], [bx, by + 1], [bx + 1, by]]};
  return {weights: [-z, 1 - fy, 1 - fx], vertices: [[bx + 1, by + 1], [bx + 1, by], [bx, by + 1]]};
}

/** Sharpened, normalised blend weights (GLSL: pow then divide by the sum). */
export function islesHexBlendV1(weights: readonly [number, number, number], exponent: number): [number, number, number] {
  const w = weights.map(v => Math.max(0, v) ** exponent) as [number, number, number], sum = w[0] + w[1] + w[2];
  return sum > 0 ? [w[0] / sum, w[1] / sum, w[2] / sum] : [1 / 3, 1 / 3, 1 / 3];
}

/** Weight cut at a view distance in metres (GLSL: mix(cutNear, cutFar, smoothstep(nearMeters, farMeters, distance))). */
export function islesAntiTilingCutV1(settings: IslesAntiTilingSettingsV1, distance: number): number {
  const {cutNear, cutFar, nearMeters, farMeters} = settings.lod, t = Math.min(1, Math.max(0, (distance - nearMeters) / (farMeters - nearMeters)));
  return cutNear + (cutFar - cutNear) * t * t * (3 - 2 * t);
}

/** Blend weights after the cut (GLSL: max(w - cut, 0) renormalised): continuous, the dominant vertex always kept for cut < 1/3. */
export function islesHexCutV1(weights: readonly [number, number, number], cut: number): [number, number, number] {
  const w = weights.map(v => Math.max(0, v - cut)) as [number, number, number], sum = w[0] + w[1] + w[2];
  return sum > 0 ? [w[0] / sum, w[1] / sum, w[2] / sum] : [1, 0, 0];
}

/** Texture fetches per terrain fragment for the repeated plate and the detail layer at a level (near the camera, at most). */
export function islesAntiTilingFetchesV1(settings: IslesAntiTilingSettingsV1, level: IslesAntiTilingLevelV1): number {
  return settings.levels[level].fetches;
}

/** GLSL of the stochastic sampler for one sampler type (islesATCell<suffix>, islesATSample<suffix>); `coord` wraps a uv expression. */
function islesATSamplerGlslV1(suffix: string, sampler: string, coord: (uv: string) => string): string {
  return `
// One fetch of a hex vertex: its offset and orientation come from islesATPrepare, its mip level is the one of the whole sample.
vec4 islesATCell${suffix}(${sampler} tex, float layer, vec2 uv, int i, float lod) {
  return textureLod(tex, ${coord("islesATOrient(uv, islesATO[i]) + islesATH[i] * 7.31")}, lod);
}
// The repeated map without its repetition. mean: mean value of the map, to keep its contrast after blending; scale: uv per metre.
vec4 islesATSample${suffix}(${sampler} tex, float layer, vec2 uv, vec4 mean, float scale) {
  if (uIslesAT.x < 0.5) return texture(tex, ${coord("uv")});
  if (uIslesAT.x < 1.5) {
    float l = islesATValue(uv * 0.37) * 8., f = fract(l), ia = floor(l);
    vec4 a = texture(tex, ${coord("uv + fract(vec2(0.37, 0.71) * ia) * 7.")}), b = texture(tex, ${coord("uv + fract(vec2(0.37, 0.71) * (ia + 1.)) * 7.")});
    vec4 d = a - b;
    return mix(a, b, smoothstep(0.2, 0.8, f - 0.1 * (d.x + d.y + d.z)));
  }
  float lod = islesATLodBase + log2(scale * float(textureSize(tex, 0).x));
  // A vertex whose weight fell under the cut costs nothing: one fetch inside the cells, two or three along their edges.
  vec4 c = vec4(0.);
  if (islesATW.x > 0.) c += islesATCell${suffix}(tex, layer, uv, 0, lod) * islesATW.x;
  if (islesATW.y > 0.) c += islesATCell${suffix}(tex, layer, uv, 1, lod) * islesATW.y;
  if (islesATW.z > 0.) c += islesATCell${suffix}(tex, layer, uv, 2, lod) * islesATW.z;
  // Variance-preserving blend (Heitz & Neyret): the mix of several samples would otherwise wash out.
  return clamp(mean + (c - mean) * islesATGain, 0., 1.);
}`;
}

/**
 * GLSL of the system (fragment, WebGL2 / GLSL ES 3.00 as compiled by three). The caller sets `islesViewDistance` from
 * vViewPosition, then calls islesATPrepare(world uv) in uniform control flow, before any sample. Needs uIslesSurface and uIslesRoom (SURFACE).
 * uIslesAT.x: 0 off, 1 low, 2 high.
 */
export const ISLES_ANTI_TILING_GLSL_V1 = `
uniform vec4 uIslesAT;
uniform vec4 uIslesATMacro;
uniform vec4 uIslesATDist;
uniform float uIslesATGrit;
uniform vec4 uIslesATLod;
uniform vec2 uIslesATTune;
uniform vec4 uIslesATDetail[5];
uniform vec3 uIslesATMean[5];
uniform highp sampler2DArray uIslesATDetailTex;
float islesViewDistance;
// Shared by every hex sample of the fragment (islesATPrepare): cut weights, variance gain, mip level of one metre, and per vertex
// its offset hash and orientation.
vec3 islesATW = vec3(1., 0., 0.);
float islesATGain = 1.;
float islesATLodBase = 0.;
vec2 islesATH[3];
vec3 islesATO[3];
// Arithmetic hashes (Hoskins, "hash without sine"): no trigonometry per fragment.
float islesATHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 islesATHash2(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float islesATValue(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(islesATHash(i), islesATHash(i + vec2(1., 0.)), f.x), mix(islesATHash(i + vec2(0., 1.)), islesATHash(i + vec2(1., 1.)), f.x), f.y);
}
void islesHexGrid(vec2 st, out vec3 w, out vec2 v1, out vec2 v2, out vec2 v3) {
  vec2 s = vec2(st.x, -0.57735027 * st.x + 1.15470054 * st.y) * 3.46410162;
  vec2 b = floor(s), f = s - b; float z = 1. - f.x - f.y;
  if (z > 0.) { w = vec3(z, f.y, f.x); v1 = b; v2 = b + vec2(0., 1.); v3 = b + vec2(1., 0.); }
  else { w = vec3(-z, 1. - f.y, 1. - f.x); v1 = b + 1.; v2 = b + vec2(1., 0.); v3 = b + vec2(0., 1.); }
}
// One of the eight symmetries of the square (swap, mirror x, mirror y) instead of a free rotation: no sin/cos, same effect on
// isotropic ground maps.
vec2 islesATOrient(vec2 v, vec3 o) { v = o.x > 0.5 ? v.yx : v; return v * vec2(o.y > 0.5 ? -1. : 1., o.z > 0.5 ? -1. : 1.); }
// Once per fragment, in uniform control flow (derivatives): the hex grid in world metres, its cut weights and vertex hashes.
void islesATPrepare(vec2 p) {
  vec2 dx = dFdx(p), dy = dFdy(p);
  islesATLodBase = 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-12)) + uIslesATTune.y;
  if (uIslesAT.x < 1.5 || uIslesSurface + uIslesRoom < 0.5) return;
  vec3 w; vec2 v1, v2, v3;
  islesHexGrid(p * uIslesAT.y, w, v1, v2, v3);
  w = exp2(log2(max(w, 1e-5)) * uIslesAT.z); w /= dot(w, vec3(1.));
  // Fetch LOD: the cut grows with the distance; below 1/3 the dominant vertex always stays, and the blend stays continuous.
  w = max(w - mix(uIslesATLod.x, uIslesATLod.y, smoothstep(uIslesATLod.z, uIslesATLod.w, islesViewDistance)), 0.);
  islesATW = w / dot(w, vec3(1.));
  islesATGain = inversesqrt(max(dot(islesATW, islesATW), 1e-3));
  islesATH[0] = islesATHash2(v1); islesATH[1] = islesATHash2(v2); islesATH[2] = islesATHash2(v3);
  for (int i = 0; i < 3; i++) islesATO[i] = uIslesAT.w > 0.5 ? fract(islesATH[i].xyx * vec3(2., 4., 8.)) : vec3(0.);
}
${islesATSamplerGlslV1("2D", "sampler2D", uv => uv)}
${islesATSamplerGlslV1("Array", "highp sampler2DArray", uv => `vec3(${uv}, layer)`)}
float islesATMacro(vec2 p) {
  vec2 q = p / uIslesATMacro.x;
  return islesATValue(q) * 0.6 + islesATValue(q * 2.3 + 7.1) * 0.25 + islesATValue(p / uIslesATMacro.y + 3.7) * 0.15;
}
// Height grit of the ground (was texture2D(uIslesPlate, p * 0.19).r - 0.32); far away the cut leaves it a single fetch.
float islesGroundGrit(vec2 p) {
  return islesATSample2D(uIslesPlate, 0., p * uIslesATGrit, vec4(0.32), uIslesATGrit).r - 0.32;
}
vec3 islesATDetail(vec3 paint, vec2 p, int slot, float fade) {
  vec4 d = uIslesATDetail[slot];
  // Strength minus a small threshold: continuous, and no fetch where the detail would barely show.
  float k = max(d.y * fade - uIslesATTune.x, 0.);
  if (d.z < 0.5 || k <= 0.) return paint;
  vec3 mean = uIslesATMean[slot]; vec2 uv = p / d.x; vec4 m = vec4(mean, 1.);
  // One array texture for the five finishes: a single code path, whatever the finish of the fragment.
  vec3 c = islesATSampleArray(uIslesATDetailTex, float(slot), uv, m, 1. / d.x).rgb;
  // Ratio to the mean colour, in sRGB then linearised: the tile colour stays, the texture adds its blades, grains and cracks.
  vec3 ratio = clamp(c / mean, 0., 3.); ratio *= ratio;  // gamma 2 approximation of the sRGB curve
  return paint * mix(vec3(1.), ratio, k);
}
vec3 islesAntiTiling(vec3 paint, vec2 p, float kind, float upright) {
  if (uIslesAT.x < 0.5 || (kind > 2.5 && kind < 5.5) || kind < 0.5) return paint;
  float fade = 1. - smoothstep(uIslesATDist.x, uIslesATDist.y, islesViewDistance);
  paint *= 1. + (islesATMacro(p) - 0.5) * 2. * mix(uIslesATMacro.w, uIslesATMacro.z, fade);
  int slot = kind < 1.5 ? 0 : kind < 2.5 ? 1 : kind < 6.5 ? 2 : kind < 7.5 ? 3 : 4;
  if (upright > 0.5 && slot != 2) return paint;
  return islesATDetail(paint, p, slot, fade);
}
`;
