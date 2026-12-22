import {BufferGeometry, Color, DataTexture, Float32BufferAttribute, LinearFilter, RGBAFormat, Vector3, Vector4} from "three";
import data from "../data/islesWaterV1.json" with {type: "json"};

/** Water of the Isles (story ISLES-RENDU-C): one shader for the sea, the ponds and the marshes. A small map around the hunter
 * holds the depth and the distance to the shore, read tile by tile over a few images; the shader draws colour by depth, swell,
 * reflection of the sky of the hour, foam, rain rings and the ripples around the hunter. No extra rendering pass, nothing
 * read by the rules of the game. The same map lights the sea bed and wets the shore; molten rock flows with the same noise. */
export const ISLES_WATER_V1 = data;
const {tiles: SIZE, depthMeters: DEPTH, shoreMeters: SHORE} = data.map;

/** Depth of the water over a tile in metres; 0 on dry land. */
export type IslesWaterDepthV1 = (tx: number, tz: number) => number;

/** Height of the swell in metres for a wind in metres per second. */
export function islesSwellV1(wind: number): number {
  const s = data.swell;
  return Math.min(s.storm, Math.max(s.calm, wind * s.perWind));
}

/** Signed distance to the shore in tiles for a square of depths, positive in the water: two sweeps of a chamfer transform. */
export function islesShoreDistanceV1(depth: Float32Array, size: number): Float32Array {
  const far = size * 2, out = new Float32Array(size * size);
  const field = (wet: boolean) => {
    const d = new Float32Array(size * size).map((_, i) => (depth[i] > 0) === wet ? far : 0);
    const relax = (i: number, x: number, z: number, dx: number, dz: number, cost: number) => {
      const nx = x + dx, nz = z + dz;
      if (nx >= 0 && nz >= 0 && nx < size && nz < size) d[i] = Math.min(d[i], d[nz * size + nx] + cost);
    };
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
      const i = z * size + x; relax(i, x, z, -1, 0, 1); relax(i, x, z, 0, -1, 1); relax(i, x, z, -1, -1, 1.414); relax(i, x, z, 1, -1, 1.414);
    }
    for (let z = size - 1; z >= 0; z--) for (let x = size - 1; x >= 0; x--) {
      const i = z * size + x; relax(i, x, z, 1, 0, 1); relax(i, x, z, 0, 1, 1); relax(i, x, z, 1, 1, 1.414); relax(i, x, z, -1, 1, 1.414);
    }
    return d;
  };
  const inWater = field(true), onLand = field(false);
  // The border runs between two tiles: half a tile on each side.
  for (let i = 0; i < out.length; i++) out[i] = depth[i] > 0 ? inWater[i] - .5 : .5 - onLand[i];
  return out;
}

/** Mean of each cell with its neighbours: the coast loses the corners of the tiles. */
function soften(cells: Float32Array, size: number, passes: number): Float32Array {
  let from = cells;
  for (let pass = 0; pass < passes; pass++) {
    const to = new Float32Array(size * size);
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
      const l = Math.max(0, x - 1), r = Math.min(size - 1, x + 1), u = Math.max(0, z - 1) * size, d = Math.min(size - 1, z + 1) * size, m = z * size;
      to[m + x] = (from[u + l] + from[u + r] + from[d + l] + from[d + r] + 2 * (from[u + x] + from[d + x] + from[m + l] + from[m + r]) + 4 * from[m + x]) / 16;
    }
    from = to;
  }
  return from;
}

/** The map of the water around the hunter: `R` depth, `G` signed distance to the shore. Rows are read over several images
 * into a second buffer, so that walking or driving across the island never stalls an image. */
export function createIslesWaterMapV1(tileMeters: number, depthAt: IslesWaterDepthV1) {
  const pixels = new Uint8Array(SIZE * SIZE * 4), next = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) pixels.set([255, 255, 0, 255], i * 4);
  const texture = new DataTexture(pixels, SIZE, SIZE, RGBAFormat);
  texture.magFilter = texture.minFilter = LinearFilter; texture.needsUpdate = true;
  /** Corner (x, z) in metres, 1 / side in metres, ready (0 or 1). */
  const frame = new Vector4(0, 0, 1 / (SIZE * tileMeters), 0);
  let corner: [number, number] | null = null, reading: [number, number] | null = null, row = 0;
  return {
    texture, frame,
    /** Follows the hunter. The first call, or a jump out of the map, reads everything at once. */
    update(x: number, z: number) {
      const cx = Math.round(x / tileMeters), cz = Math.round(z / tileMeters), half = SIZE / 2;
      const away = corner ? Math.max(Math.abs(cx - corner[0] - half), Math.abs(cz - corner[1] - half)) : Infinity;
      if (!reading && away > data.map.recenterTiles) { reading = [cx - half, cz - half]; row = 0; }
      if (!reading) return;
      const until = away > half ? SIZE : Math.min(SIZE, row + data.map.rowsPerFrame);
      if (away > half) { reading = [cx - half, cz - half]; row = 0; }
      for (; row < until; row++) for (let i = 0; i < SIZE; i++) next[row * SIZE + i] = depthAt(reading[0] + i, reading[1] + row);
      if (row < SIZE) return;
      const shore = soften(islesShoreDistanceV1(next, SIZE), SIZE, 2), bed = soften(next, SIZE, 3);
      for (let i = 0; i < next.length; i++) {
        pixels[i * 4] = Math.round(Math.min(1, bed[i] / DEPTH) * 255);
        pixels[i * 4 + 1] = Math.round((Math.max(-1, Math.min(1, shore[i] * tileMeters / SHORE)) * .5 + .5) * 255);
      }
      corner = reading; reading = null;
      frame.set(corner[0] * tileMeters, corner[1] * tileMeters, 1 / (SIZE * tileMeters), 1);
      texture.needsUpdate = true;
    },
  };
}

/** The sea at eye level: rings of growing width around the hunter, in the plane of the flat sea it replaces. */
export function createIslesSeaMeshV1(): BufferGeometry {
  const {rings, sectors, near, radius} = data.mesh, at = [0, 0, 0], index: number[] = [];
  for (let r = 0; r < rings; r++) {
    const reach = near * (radius / near) ** (r / (rings - 1));
    for (let s = 0; s < sectors; s++) { const a = (s + (r % 2) * .5) / sectors * Math.PI * 2; at.push(Math.cos(a) * reach, Math.sin(a) * reach, 0); }
  }
  for (let s = 0; s < sectors; s++) index.push(0, 1 + s, 1 + (s + 1) % sectors);
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < sectors; s++) {
    const a = 1 + r * sectors + s, b = 1 + r * sectors + (s + 1) % sectors, odd = r % 2;
    const c = 1 + (r + 1) * sectors + (s + odd) % sectors, d = 1 + (r + 1) * sectors + (s + odd + sectors - 1) % sectors;
    index.push(a, d, c, a, c, b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(at, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(at.map((_, i) => i % 3 === 2 ? 1 : 0), 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(new Array(at.length / 3 * 2).fill(0), 2));
  geometry.setIndex(index);
  return geometry;
}

/** Uniforms shared by the water, the ground and the molten rock, written by the scene at each image. */
export function createIslesWaterUniformsV1() {
  const rgb = (hex: string) => ({value: new Color(hex)});
  return {
    uIslesShore: {value: null as DataTexture | null}, uIslesShoreFrame: {value: new Vector4(0, 0, 1, 0)},
    /** Seconds, height of the swell in metres, rain (0–1), wind in metres per second. */
    uIslesTide: {value: new Vector4(0, data.swell.calm, 0, 4)},
    /** Where the hunter disturbs the water: x, z, strength, height of the drawn sea. */
    uIslesWake: {value: new Vector4(0, 0, 0, -.06)},
    uIslesDeep: rgb(data.deep), uIslesShallow: rgb(data.shallow), uIslesStill: rgb(data.still), uIslesFoam: rgb(data.foam),
    uIslesAbsorb: {value: new Vector3(...(data.absorb as [number, number, number]))},
    uIslesLavaCrust: rgb(data.lava.crust), uIslesLavaHot: rgb(data.lava.hot), uIslesLavaCore: rgb(data.lava.core),
    /** 0: fewer reads per pixel (low quality). */
    uIslesFine: {value: 1},
  };
}
export type IslesWaterUniformsV1 = ReturnType<typeof createIslesWaterUniformsV1>;

/** Depth in metres and signed distance to the shore in metres at a place of the world. */
export const ISLES_SHORE_GLSL_V1 = `
uniform sampler2D uIslesShore; uniform vec4 uIslesShoreFrame, uIslesTide, uIslesWake;
vec2 islesShoreAt(vec2 p) {
  vec2 uv = (p - uIslesShoreFrame.xy) * uIslesShoreFrame.z;
  if (uIslesShoreFrame.w < 0.5 || min(uv.x, uv.y) < 0.004 || max(uv.x, uv.y) > 0.996) return vec2(${DEPTH.toFixed(1)}, ${SHORE.toFixed(1)});
  vec2 m = texture2D(uIslesShore, uv).rg;
  return vec2(m.r * ${DEPTH.toFixed(1)}, (m.g * 2. - 1.) * ${SHORE.toFixed(1)});
}
`;
/** Height and slope of the swell; waves shorter than `grain` metres fade out. */
const SWELL = `
vec3 islesSwell(vec2 p, float grain) {
  float t = uIslesTide.x, h = 0.; vec2 slope = vec2(0.);
  float len = 33., share = .4, turn = .52;
  for (int i = 0; i < 5; i++) {
    float keep = share * (1. - smoothstep(.12, .45, grain / len));
    if (keep > .001) {
      float k = 6.2832 / len; vec2 dir = vec2(cos(turn), sin(turn));
      float x = dot(dir, p) * k - t * sqrt(9.8 * k) * .8 + float(i) * 1.7, crest = exp(sin(x) - 1.) * 2.;
      h += keep * (crest - .93); slope += dir * (keep * crest * cos(x) * k);
    }
    len *= .56; share *= .66; turn += i == 1 ? -1.9 : .83;
  }
  return vec3(h, slope);
}
`;
export const ISLES_WATER_VERTEX_V1 = ISLES_SHORE_GLSL_V1 + SWELL + "uniform float uIslesSurface;\nvarying float vIslesStill, vIslesCrest;\n";
/** The flat sea rises with the swell, never near the shore: the beach stays where the rules have it. */
export const ISLES_WATER_LIFT_V1 = `
#ifdef USE_INSTANCING
  vIslesStill = 1.; vIslesCrest = 0.;
#else
  vIslesStill = 0.; vIslesCrest = 0.;
  if (uIslesSurface > .5) {
    vec2 islesAt = (modelMatrix * vec4(position, 1.)).xz;
    float islesAway = distance(islesAt, cameraPosition.xz), islesOpen = smoothstep(1.5, 9., islesShoreAt(islesAt).y);
    vec3 islesWave = islesSwell(islesAt, max(.3, islesAway * .09));
    vIslesCrest = islesWave.x;
    transformed.z += islesWave.x * uIslesTide.y * islesOpen * (1. - smoothstep(120., 260., islesAway));
  }
#endif
`;
/** `islesSky(ray)` and `islesGrain(p)` are given by islesFpsSurfaceV1. */
export const ISLES_WATER_FRAGMENT_V1 = ISLES_SHORE_GLSL_V1 + SWELL + `
varying float vIslesStill, vIslesCrest;
#ifndef USE_FOG
const vec3 fogColor = vec3(.1, .3, .33);
#endif
uniform vec3 uIslesDeep, uIslesShallow, uIslesStill, uIslesFoam, uIslesAbsorb; uniform float uIslesFine, uIslesSurface;
vec2 islesBed; vec3 islesUpward; float islesFroth, islesClear;
vec3 islesEye() { return isOrthographic ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(cameraPosition - vIslesWorld); }
vec2 islesRings(vec2 p, float t) {
  vec2 cell = floor(p), g = vec2(0.);
  vec4 dice = islesGrain(cell * 3. + .5);
  float age = fract(t * (.7 + dice.b * .5) + dice.a), r = length(p - cell - .3 - dice.rg * .4);
  if (dice.g < uIslesTide.z) g = (p - cell - .3 - dice.rg * .4) / max(r, .02) * sin((r - age * .42) * 60.) * smoothstep(.06, 0., abs(r - age * .42)) * (1. - age);
  return g;
}
/** Colour of the body of water before light, with the slope and the foam kept for the surface. */
vec3 islesWaterBody() {
  vec2 p = vIslesWorld.xz; float t = uIslesTide.x, far = isOrthographic ? 0. : length(vViewPosition);
  float grain = max(length(dFdx(p)), length(dFdy(p)));
  islesBed = islesShoreAt(p);
  // The tide: the water left over the bed, and a shore that follows it down the beach.
  float ebb = max(0., ${(-.06).toFixed(2)} - uIslesWake.w);
  if (ebb > .01) { islesBed.x = max(0., islesBed.x - ebb); islesBed.y = min(islesBed.y, islesBed.x * 3.2); }
  if (vIslesStill > .5) islesBed = vec2(max(.2, min(islesBed.x, 1.)), max(islesBed.y, .3));
  float open = smoothstep(.3, 9., islesBed.y) * (1. - vIslesStill);
  vec3 wave = islesSwell(p, grain * 2.);
  vec2 slope = wave.yz * uIslesTide.y * (.25 + .75 * open) * (1. - .8 * vIslesStill);
  float lace, gust = clamp(uIslesTide.w / 16., 0., 1.);
  if (uIslesSurface < .5) {
    vec4 a = islesGrain(p * 1.3 + t * vec2(.42, .24)), c = islesGrain(p * .31 + t * vec2(.08, .05));
    slope += (a.rg - .5) * (.1 + .3 * gust); lace = a.b * .3 + islesGrain(p * 3.7 + slope * 2.).r * .42 + c.g * .26;
  } else {
    // Ripples pushed by the wind; they melt into a rougher shine with the distance.
    float near = 1. / (1. + far * .035);
    vec4 a = islesGrain(p * 1.9 + t * vec2(.52, .31)), b = islesGrain(p * 4.7 - t * vec2(.44, -.62)), c = islesGrain(p * .37 + t * vec2(.09, .05));
    slope += ((a.rg - .5) * .34 + (b.ba - .5) * .3) * near * (.22 + .78 * gust + .25 * c.r) * (1. - .55 * vIslesStill);
    if (uIslesTide.z > .02 && uIslesFine > .5 && far < 26.) slope += (islesRings(p * 1.7, t) + islesRings(p * 2.6 + 31., t * 1.1)) * .5 * (1. - far / 26.);
    vec4 fleck = islesGrain(p * 7.3 + slope * 3.); lace = a.b * .34 + fleck.r * .4 + c.g * .26;
  }
  vec2 from = p - uIslesWake.xy; float r = length(from);
  slope += from / max(r, .1) * sin(r * 8. - t * 9.) * uIslesWake.z * exp(-r * .8) * .32;
  islesUpward = normalize(vec3(-slope.x, 1., -slope.y));
  // Foam: the edge of the water, the rolls that reach it, the crests of a strong wind, the hunter wading.
  float edge = 1. - smoothstep(.05, .75 + .5 * lace, islesBed.y);
  float roll = pow(.5 + .5 * sin(islesBed.y * .95 + t * .75 + lace * 2.6 + wave.x), 7.) * exp(-islesBed.y * .3) * (.35 + .65 * gust);
  if (isOrthographic) roll *= .55 * exp(-islesBed.y * .22);
  float cap = smoothstep(.75, 1.25, wave.x + .5 * (lace - .5)) * smoothstep(.45, .95, gust) * open;
  islesFroth = clamp((edge * .8 + roll + cap) * smoothstep(.38, .66, lace + .1 * edge) * (1. - .75 * vIslesStill) + uIslesWake.z * exp(-r * 2.2) * smoothstep(.45, .7, lace) * .6, 0., 1.);
  float path = islesBed.x / max(.22, islesEye().y) * (1. + vIslesStill * ${(data.stillMurk - 1).toFixed(1)});
  vec3 left = exp(-uIslesAbsorb * path);
  islesClear = dot(left, vec3(.25, .5, .25));
  vec3 body = mix(uIslesDeep, uIslesShallow, clamp(left.g * 1.15 - .1, 0., 1.));
  // Light through the back of a crest.
  body += uIslesShallow * .35 * smoothstep(.2, 1.2, wave.x) * open;
  if (isOrthographic) body = mix(body, uIslesDeep * 1.5, .45 * open) * 1. + body * (.22 * wave.x * open - 1.1 * (slope.x * .5 + slope.y));
  return mix(mix(body, uIslesStill, vIslesStill * .8), uIslesFoam, islesFroth);
}
`;
/** Surface over the lit body: reflection by angle, glints, transparency by depth. From below, the round window of the sky. */
export const ISLES_WATER_SURFACE_V1 = `
if (uIslesVision < .5) {
  vec3 eye = islesEye(); bool under = !gl_FrontFacing; vec3 up = under ? -islesUpward : islesUpward;
  float facing = clamp(dot(up, eye), 0., 1.), mirror = .02 + .98 * pow(1. - facing, 5.);
  vec3 bounce = reflect(-eye, up); bounce.y = max(abs(bounce.y), .03);
  vec3 above = isOrthographic ? mix(mist, sky, .6) : islesSky(normalize(bounce));
  float glint = pow(max(0., dot(normalize(bounce), uIslesSun)), mix(420., 90., smoothstep(10., 140., length(vViewPosition))));
  if (isOrthographic) glint = pow(max(0., dot(normalize(islesUpward + vec3(0., .1, 0.)), normalize(uIslesSun + eye))), 260.) * .5;
  above += uIslesSunTint * glint * (1. - night * .85) * (1. - uIslesGloom) * (1. - .7 * uIslesCover) * 1.6;
  mirror *= 1. - islesFroth;
  float veil = clamp(1. - islesClear, 0., 1.);
  // From above there is no grazing mirror to tell the water from its bed: it keeps more of its own colour.
  veil = max(isOrthographic ? .5 + .5 * veil : .12 + .88 * veil, islesFroth);
  float solid = 1. - (1. - veil) * (1. - mirror);
  outgoingLight = mix(outgoingLight * veil, above, mirror) / max(solid, .02);
  if (under) {
    // Inside the round window the ray leaves for the sky; outside, the surface mirrors the lit water below.
    float inside = smoothstep(.6, .72, facing + dot(islesUpward.xz, vec2(.35)));
    vec3 ray = refract(-eye, up, 1.33), body = outgoingLight * .55 + fogColor * .5; ray.y = max(ray.y, .05);
    vec3 out_ = islesSky(normalize(ray)) * vec3(.62, .95, .95) + uIslesSunTint * pow(max(0., dot(normalize(ray), uIslesSun)), 40.) * .7 * (1. - uIslesCover);
    outgoingLight = mix(body * (.8 + 1.4 * length(islesUpward.xz)), out_, inside); solid = 1.;
  }
  // The very edge of the water thins out over the sand.
  diffuseColor.a = under ? 1. : solid * max(smoothstep(-.12, .3, islesBed.y), vIslesStill) * min(1., opacity / .72);
}
`;
/** Ground: moving light on the bed of clear water, and the band that the last roll has wetted. */
export const ISLES_BED_COLOR_V1 = `
if (uIslesSurface > 0.5 && uIslesShoreFrame.w > 0.5 && vIslesUpright < 0.5 && vIslesWorld.y < 1.2) {
  vec2 islesBedAt = islesShoreAt(vIslesWorld.xz); float islesUnder = uIslesWake.w - vIslesWorld.y;
  if (islesUnder > 0.02 && islesBedAt.y > 0.) {
    // No lawn under the sea: the bed turns to silt and sand, keeping the grain of its picture.
    float silt = dot(diffuseColor.rgb, vec3(.35, .5, .15));
    diffuseColor.rgb = mix(diffuseColor.rgb, silt * vec3(1.3, 1.12, .8) + vec3(.03, .025, .012), .85 * smoothstep(.05, .5, islesUnder));
    vec2 q = vIslesWorld.xz; float t = uIslesTide.x;
    float a = islesGrain(q * 1.5 + t * vec2(.21, .13)).r, b = islesGrain(q * 1.8 - t * vec2(.16, .2)).g;
    float web = pow(max(0., 1. - abs(a - b) * 2.3), 7.);
    diffuseColor.rgb *= .8 + 1.5 * web * (1. - uIslesNight) * exp(-islesUnder * .5) * smoothstep(0., .5, islesUnder) * (1. - .8 * uIslesGloom);
  } else if (islesBedAt.y < 0.5) {
    float swash = .9 + .7 * sin(uIslesTide.x * .75) + 1.1 * islesGrain(vIslesWorld.xz * .8).r;
    diffuseColor.rgb *= 1. - .34 * smoothstep(swash + .5, swash - .3, -islesBedAt.y);
  }
}
`;
/** Molten rock: plates of dark crust carried by a slow flow, seams that glow between them. */
export const ISLES_LAVA_COLOR_V1 = `
float islesMelt = 0.;
if (vIslesGlow > 0.02 && vIslesUpright < 0.5 && uIslesSurface + uIslesRoom > 0.5) {
  vec2 q = vIslesWorld.xz; float t = uIslesTide.x;
  float blur = max(length(dFdx(q)), length(dFdy(q))), fine = 1. - smoothstep(.12, .5, blur);
  vec2 bend = islesGrain(q * .11 + t * .006).rg * 1.6;
  float plate = islesGrain(q * .21 + bend + vec2(t * .021, t * .008)).r * .74 + islesGrain(q * .57 + bend * 1.3 + vec2(t * .034, 0.)).g * .26;
  float skin = islesGrain(q * 2.3 + bend * 2.).b * fine + .5 * (1. - fine);
  float width = .05 + blur * .16, seam = (1. - smoothstep(0., width, abs(plate - .5 + (skin - .5) * .06))) * mix(1., .55, smoothstep(.2, 1.2, blur));
  float pulse = .82 + .18 * sin(t * .8 + plate * 9.);
  float hot = clamp(seam * pulse + smoothstep(.62, .76, plate) * (.5 + .3 * skin), 0., 1.);
  vec3 melt = mix(uIslesLavaCrust * (.5 + 1.6 * skin), uIslesLavaHot, smoothstep(.08, .6, hot));
  melt = mix(melt, uIslesLavaCore, smoothstep(.72, 1., hot) * .85);
  diffuseColor.rgb = mix(diffuseColor.rgb, melt, vIslesGlow); islesMelt = vIslesGlow * smoothstep(.05, .5, hot);
}
`;
export const ISLES_LAVA_LIGHT_V1 = "outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.25, islesMelt);\n";
