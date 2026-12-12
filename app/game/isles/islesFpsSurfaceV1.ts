/** Eye-level surface details, in metres. Only the albedo of scenery
 * changes. The same Lambert illumination, depth, cutaway and shadow casters
 * are used in both cameras and all biomask modes. */
import {
  Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MirroredRepeatWrapping, PlaneGeometry, RepeatWrapping,
  RGBAFormat, ShaderMaterial, TextureLoader, type MeshLambertMaterial, type Scene, type Texture,
} from "three";
import type {IslesResourceScopeV270} from "./islesRenderResourcesV270";
import {ISLES_ROOM_SURFACE_V1, ISLES_ROOM_V1, ISLES_VAULT_V1} from "./islesFpsVaultV1";
import type {IslesUndergroundKindV1} from "./islesUndergroundV1";
import type {IslesTileKindV1} from "./islesMapV1";

type Finish = "terrain" | "foliage" | "bark" | "crate" | "metal" | "water";

// The terrain carries four bytes per vertex. Horizontal faces: finish, four
// shadow bits and four verge bits, grounded instance, zero. Vertical faces:
// finish, unit in decimetres, height from base and distance below cap.
export const ISLES_FINISH_V1: Partial<Record<IslesTileKindV1, number>> = {
  grass: 1, jungle: 1, savanna: 1, road: 2, rail: 2, wall: 3, building: 4, roof: 4, ruin: 5, pillar: 5,
  rock: 6, sand: 7, snow: 7, water: 8, ford: 8, mud: 8,
};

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
uniform float uIslesSurface;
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
const TERRAIN = `
varying vec4 vIslesFinish;
varying float vIslesUpright; varying float vIslesAcross;
float islesEdge(float flags, vec4 edges) {
  vec4 marked = mod(floor(flags / vec4(1., 2., 4., 8.)), 2.);
  vec4 ds = mix(vec4(3.), edges, marked);
  return min(min(ds.x, ds.y), min(ds.z, ds.w));
}
// Offset only the albedo of the close material. Tile boundaries, verge
// masks, depth and the near-plane silhouettes use the unperturbed point.
vec2 islesParallax(vec2 p, vec3 point) {
  vec3 sight = point - cameraPosition;
  float falloff = 1. - smoothstep(3., 22., length(sight));
  vec2 onFace = vIslesUpright > 0.5 ? vec2(mix(sight.x, sight.z, step(0.5, vIslesAcross)), sight.y) : sight.xz;
  float depth = max(0.45, length(sight) * 0.56);
  return p + onFace * (falloff * (islesGrain(p * 0.76).r - 0.5) * 0.124 / depth);
}
` + ISLES_VAULT_V1 + ISLES_ROOM_SURFACE_V1 + `
vec3 islesTerrainFinish(vec3 paint, vec2 p, vec3 point) {
  // Only the wall distances interpolate. Recover integer tags after the
  // perspective division, including on long grazing triangles.
  float kind = floor(vIslesFinish.x + 0.5);
  vec2 gritPoint = islesParallax(p, point);
  vec4 fleck = islesGrain(gritPoint * 4.1), clouds = islesGrain(p * 0.52);
  float tooth = islesGrit(gritPoint);
  float bevel = tooth - islesGrit(gritPoint - vec2(0.018, 0.036));
  float relief = tooth * 2.4 + (fleck.g - 0.5) * 0.28 + clamp(bevel * 1.9, -0.28, 0.28);
  if (vIslesUpright > 0.5) {
    // Mineral cliff faces are continuous. Buildings get a separate scale
    // of panel joints, pilasters, rain marks, sill and coping stones.
    float unitScale = floor(vIslesFinish.y + 0.5) * 0.1;
    float base = vIslesFinish.z * unitScale, cap = vIslesFinish.w * unitScale;
    float rain = islesGrain(p * vec2(13., 0.55)).r;
    float wash = rain * 0.36 + clouds.r * 0.48 + fleck.r * 0.16;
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
    float grass = smoothstep(-0.15, 0.17, (kind == 1. ? verge : -verge) + fray);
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
`;

const INSTANCE: Record<Exclude<Finish, "terrain">, string> = {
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
  water: `
    float ripple = islesGrain(uv * vec2(1.9, 8.)).x + islesGrain(uv * vec2(0.33, 2.)).y;
    return paint * (0.56 + 0.41 * ripple) + 0.23 * smoothstep(1.28, 1.92, ripple);`,
};

function makeBackground(noise: Texture, skyColor: Color, horizon: Color, night: {value: number},
  room?: Record<string, {value: unknown}>) {
  const material = new ShaderMaterial({
    depthWrite: false,
    uniforms: room ?? {uIslesNoise: {value: noise}, sky: {value: skyColor}, mist: {value: horizon}, night},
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
        #include <colorspace_fragment>
      }` : NOISE + `
      varying vec3 vRay;
      uniform vec3 sky; uniform vec3 mist; uniform float night;
      void main() {
        vec3 ray = normalize(vRay);
        float h = max(0., ray.y);
        vec2 p = ray.xz * (2.75 / (0.105 + h));
        vec4 mass = islesGrain(p);
        float cloud = mass.r * 0.48 + islesGrain(p * 2.31 + mass.xy).g * 0.28
          + islesGrain(p * 5.3).b * 0.16 + islesGrain(p * 13.7).a * 0.08;
        float sun = max(0., dot(ray, normalize(vec3(-3., 6., 2.))));
        vec3 veil = mix(vec3(0.23, 0.295, 0.29), vec3(0.009, 0.016, 0.038), night);
        vec3 blue = sky * (1.5 - h * 0.62) + vec3(0.19, 0.16, 0.12) * pow(sun, 14.) * (1. - night);
        blue = mix(blue, veil, smoothstep(0.34, 0.74, cloud) * (0.63 + 0.27 * mass.g));
        // Two ridges on different radii, seen only through the sky pixels.
        // Fade to the exact streamed fog colour at the horizon and below.
        vec2 bearing = ray.xz / max(0.1, length(ray.xz));
        vec2 farRing = bearing * 14. + cameraPosition.xz * 0.011;
        vec2 nearRing = bearing * 28. + cameraPosition.xz * 0.071;
        float range = islesGrain(farRing).r * 0.125 + islesGrain(farRing * 3.9).g * 0.054 + 0.055;
        float hill = islesGrain(nearRing).a * 0.083 + islesGrain(nearRing * 5.3).r * 0.027 + 0.026;
        vec3 peaks = mix(mist * 0.62, blue, smoothstep(range, range + 0.008, h));
        peaks = mix(mist * vec3(0.32, 0.48, 0.42), peaks, smoothstep(hill, hill + 0.004, h));
        gl_FragColor = vec4(mix(mist, peaks, smoothstep(0., 0.12, h)), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new PlaneGeometry(2, 2), material);
  sky.name = room ? "isles-fps-vault" : "isles-fps-sky";
  sky.frustumCulled = false; sky.renderOrder = 1000;
  sky.raycast = () => {};
  return sky;
}

export function createIslesFpsSurfacesV1(scene: Scene, resources: IslesResourceScopeV270, tileMeters: number, skyColor: Color) {
  const horizon = new Color(), nightMist = new Color("#101d2a"), night = {value: 0};
  const uniforms = {
    uIslesSurface: {value: 0}, uIslesTile: {value: tileMeters},
    uIslesRoom: {value: 0}, uIslesCeiling: {value: 0}, uIslesRoomMist: {value: new Color()}, uIslesRoomLamp: {value: new Color()},
    uIslesNoise: {value: null as Texture | null}, uIslesPlate: {value: null as Texture | null}, uIslesFern: {value: null as Texture | null},
  };
  let sky: ReturnType<typeof makeBackground> | undefined, vault: typeof sky;
  function enable(enabled: boolean, nightFactor: number, room?: IslesUndergroundKindV1) {
    if ((enabled || room) && !sky) {
      const noise = resources.texture(valueNoise());
      uniforms.uIslesNoise.value = uniforms.uIslesPlate.value = noise;
      sky = resources.tree(makeBackground(noise, skyColor, horizon, night));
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
      }
    }
    if (room && !vault) {
      vault = resources.tree(makeBackground(uniforms.uIslesNoise.value!, skyColor, horizon, night, uniforms));
      scene.add(vault);
    }
    if (vault) vault.visible = !!room;
    uniforms.uIslesRoom.value = room ? ISLES_ROOM_V1[room] : 0;
    if (sky) sky.visible = enabled;
    uniforms.uIslesSurface.value = enabled ? 1 : 0;
    night.value = nightFactor;
    if (enabled) horizon.set("#648181").lerp(nightMist, nightFactor);
    return enabled ? horizon : skyColor;
  }
  function setVault(ceiling: number, fog: Color, lamp: Color) {
    uniforms.uIslesCeiling.value = ceiling;
    uniforms.uIslesRoomMist.value.copy(fog);
    uniforms.uIslesRoomLamp.value.copy(lamp);
  }
  function finish(material: MeshLambertMaterial, style: Finish) {
    const initial = material.onBeforeCompile, key = material.customProgramCacheKey();
    const terrain = style === "terrain";
    material.customProgramCacheKey = () => key + "-surface-" + style;
    material.onBeforeCompile = function(shader, renderer) {
      initial.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = "varying vec2 vIslesSurfaceUV;\n"
        + (terrain ? "attribute vec4 islesFinish; varying vec4 vIslesFinish; varying float vIslesUpright; varying float vIslesAcross;\n" : "")
        + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (terrain ? `
          vIslesFinish = islesFinish;
          vIslesUpright = 1. - abs(normal.y);
          vIslesAcross = abs(normal.x);
          vIslesSurfaceUV = normal.y > 0.5 ? position.xz : vec2(abs(normal.x) > 0.5 ? position.z : position.x, position.y);
        ` : "vIslesSurfaceUV = uv;"));
      const sample = terrain ? "islesTerrainFinish(diffuseColor.rgb, vIslesSurfaceUV, vIslesWorld)"
        : "islesInstanceFinish(diffuseColor.rgb, " + (style === "water" ? "vIslesWorld.xz" : "vIslesSurfaceUV") + ")";
      shader.fragmentShader = SURFACE
        + (terrain ? TERRAIN : "vec3 islesInstanceFinish(vec3 paint, vec2 uv) {\n" + INSTANCE[style] + "\n}\n")
        + shader.fragmentShader.replace("#include <color_fragment>",
          "#include <color_fragment>\nif (uIslesSurface > 0.5) diffuseColor.rgb = " + sample + ";" + (terrain ? `
            else if (uIslesRoom > 0.5) diffuseColor.rgb = islesRoomFace(diffuseColor.rgb, islesParallax(vIslesSurfaceUV, vIslesWorld), vIslesWorld, vIslesGlow);` : ""));
      if (terrain) {
        shader.fragmentShader = shader.fragmentShader.replace("#include <tonemapping_fragment>", `
          // A tall backing wall above the plane can show the same vault
          // as the background. Low ledges, stairs and roofs retain their tops.
          bool showVault = uIslesRoom > 0.5 && vIslesWorld.y > uIslesCeiling
            && vIslesUpright > 0.5 && (vIslesFinish.z + vIslesFinish.w) * vIslesFinish.y > 44.;
          if (showVault) gl_FragColor.rgb = islesVault(vIslesWorld - cameraPosition);
          #include <tonemapping_fragment>`)
          .replace("#include <fog_fragment>", "if (!showVault) {\n#include <fog_fragment>\n}");
      }
    };
    return material;
  }
  return {finish, enable, setVault};
}
