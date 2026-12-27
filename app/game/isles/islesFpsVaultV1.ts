/** The Isles store one height per cell. The 40 m rock perimeter and the
 * sky beyond it are already opaque. Shade their upper part at the same ray
 * intersection so an overhead vault never writes a new depth or hides an
 * actor. Heights, stairs, doors and all the playable surfaces stay native. */
import type {IslesUndergroundKindV1} from "./islesUndergroundV1";

/** Value of uIslesRoom for each kind of place; 0 is the open air and every outside view. */
export const ISLES_ROOM_V1: Record<IslesUndergroundKindV1, number> = {
  cave: 1, lava: 2, metro: 3, interior: 4,
};

/** Ceiling shared by the background and the terrain. Input and output in linear RGB.
 * Needs uIslesRoom, islesGrain and islesGrit (SURFACE of islesFpsSurfaceV1). */
// Do not use the wall's long fog distance on the ceiling immediately overhead.
export const ISLES_VAULT_V1 = `
uniform float uIslesCeiling;
uniform vec3 uIslesRoomMist;
uniform vec3 uIslesRoomLamp;
// XY is the native doorway in world metres. Z is availability. These are
// albedo landmarks only, with no disc in the scene and no new collision.
uniform vec3 uIslesExit;
float islesShaftRim(vec2 d) {
  vec2 fractured = d * vec2(.85, 1.18);
  float chip = dot(sin(d * vec2(9., 7.) + d.yx * 3.), vec2(.085, .092));
  return length(fractured) + chip + .067 * cos(13. * (d.x + d.y));
}
vec3 islesShaftLight() {
  if (uIslesRoom < 1.5) return vec3(.34, .78, .81);
  if (uIslesRoom < 2.5) return vec3(1., .49, .19);
  return uIslesRoom < 3.5 ? vec3(.62, .92, .78) : vec3(.96, .81, .54);
}

float islesLip(float x, float r) {
  return 1. - smoothstep(r, r + max(0.012, fwidth(x)), abs(x));
}
vec2 islesCourses(vec2 p, vec2 span) {
  return (fract(p / span + 0.5) - 0.5) * span;
}
vec3 islesVault(vec3 sight) {
  vec3 ray = normalize(sight);
  float distanceToRoof = max(0.7, uIslesCeiling - cameraPosition.y) / max(0.025, ray.y);
  vec2 p = cameraPosition.xz + ray.xz * distanceToRoof;
  vec4 rock = islesGrain(p * 0.73);
  float light = 1. / (1. + 0.047 * distanceToRoof * distanceToRoof);
  vec3 roof;
  if (uIslesRoom < 2.5) {
    // Two depths of fractured strata. The smaller inclusions sit closer
    // to the eye than the large fissures and slide across them on travel.
    vec2 face = p - ray.xz * (rock.r * 0.49 / max(0.32, ray.y));
    vec4 chip = islesGrain(face * 3.8 + rock.xy);
    float seam = abs(fract(dot(face, vec2(0.29, -0.54)) + rock.r * 0.55 + chip.b * 0.14) - 0.5);
    float stratum = smoothstep(0.015, 0.14, seam) + islesLip(seam - 0.075, 0.018) * 0.38;
    float grit = islesGrit(face);
    float tone = max(0.045, 0.43 + grit * 1.9 + (chip.r - 0.5) * 0.46 + (rock.g - 0.5) * 0.59);
    roof = uIslesRoomMist * (0.65 + stratum * rock.b * 3.)
      + uIslesRoomLamp * (0.15 * light * tone * stratum);
    if (uIslesRoom < 1.5) {
      float beads = smoothstep(0.86, 0.96, chip.g) * smoothstep(0.66, 0.84, rock.b);
      roof += vec3(0.035, 0.32, 0.27) * beads;
    } else {
      roof += vec3(0.45, 0.064, 0.009) * islesLip(seam, 0.009) * smoothstep(0.58, 0.86, rock.g);
    }
  } else {
    // Slotted service ribs over the metro, smaller coffered bays inside.
    bool metro = uIslesRoom < 3.5;
    vec2 span = metro ? vec2(4., 3.) : vec2(2.4, 2.4);
    vec2 bay = islesCourses(p, span);
    vec2 joint = span * 0.5 - abs(bay);
    float seam = min(joint.x, joint.y);
    float frame = islesLip(seam, 0.096) + 0.38 * islesLip(seam - 0.15, 0.014);
    float rib = islesLip(seam - 0.061, 0.013);
    float soot = max(0.13, 0.49 + rock.g * 0.4 + islesGrit(p) * 1.2 - frame * 0.44 + rib * 0.44);
    float duct = islesLip(abs(bay.y) - span.y * 0.34, 0.1);
    float slots = islesLip(islesCourses(p, vec2(0.16)).x, 0.026) * duct;
    float intact = smoothstep(0.18, 0.48, islesGrain(floor(p / span + 0.5) + 0.5).g);
    float lamp = islesLip(bay.x, metro ? 0.78 : 0.27) * islesLip(bay.y, metro ? 0.072 : 0.19);
    float socket = islesLip(bay.x, metro ? 0.93 : 0.35) * islesLip(bay.y, metro ? 0.16 : 0.27);
    float glow = (0.09 + 0.13 * light) / (1. + dot(bay, bay) * 8.);
    roof = uIslesRoomMist + uIslesRoomLamp * (0.095 * soot * (1. - slots * 0.74 - socket * 0.79)
      + (0.73 * lamp + glow) * intact);
  }
  // One shallow shaft exactly over the usable exit. The upper opening
  // shifts against the lower rim, giving it a visible wall on approach.
  if (uIslesExit.z > .5) {
    vec2 d = p - uIslesExit.xy;
    vec2 high = d + .58 * ray.xz / max(.23, ray.y);
    bool built = uIslesRoom > 2.5;
    float rim = built ? max(abs(d.x), abs(d.y)) : islesShaftRim(d) + (rock.b - .5) * .29;
    float inner = built ? max(abs(high.x), abs(high.y)) : islesShaftRim(high) + (rock.g - .5) * .28;
    float shaft = 1. - smoothstep(.91, .99, rim);
    float opening = (1. - smoothstep(.81, .9, inner)) * shaft;
    float grille = built ? islesLip(islesCourses(high, vec2(.22)).x, .024) : 0.;
    vec3 glow = islesShaftLight();
    roof *= 1. - .76 * shaft;
    float lip = built ? .22 * islesLip(rim - 1.04, .023) : rock.g * .24 * islesLip(rim - 1.04, .061);
    float strata = islesLip(fract((rim - .71 * inner) * 7. + .57 * rock.g) - .5, .14);
    roof += glow * (opening * (1. - .95 * grille) * (.61 + .24 * rock.b) + lip
      + shaft * (.039 + .08 * rock.r + .054 * strata) + .09 / (1. + dot(d, d) * .85));
  }
  return mix(uIslesRoomMist, roof, 1. - smoothstep(8., 26., distanceToRoof));
}
`;

/** Walls and floors of the same places. The height grit uses islesGroundGrit, the sampler without
 * visible repetition (islesAntiTilingV1), like the open ground. */
export const ISLES_ROOM_SURFACE_V1 = `
// Offset only the albedo of the close material. Tile boundaries, depth and
// silhouettes keep the unperturbed point. across: |x| of the world normal.
vec2 islesRoomParallax(vec2 p, vec3 point, float across) {
  vec3 sight = point - cameraPosition;
  float falloff = 1. - smoothstep(3., 22., length(sight));
  vec2 onFace = vIslesUpright > 0.5 ? vec2(across > 0.5 ? sight.z : sight.x, sight.y) : sight.xz;
  float depth = max(0.45, length(sight) * 0.56);
  return p + onFace * (falloff * (islesGrain(p * 0.76).r - 0.5) * 0.124 / depth);
}
vec3 islesRoomFace(vec3 paint, vec2 p, vec3 point, float glow) {
  // The emissive river uses only the map's own lava cells. Fracture the
  // crust in the upper layers, keeping both banks and crossings unchanged.
  if (glow > 0.5) {
    vec4 crust = islesGrain(p * 1.07);
    float seam = abs(crust.r * 0.66 + islesGrain(p * 5.2 + crust.xy).g * 0.34 - 0.5);
    return mix(paint * vec3(1.45, 2.45, 1.55), paint * 0.21, smoothstep(0.03, 0.23, seam));
  }
  bool wall = vIslesUpright > 0.5;
  float base = wall ? vIslesFinish.z * floor(vIslesFinish.y + 0.5) * 0.1 : 0.;
  float head = uIslesCeiling - point.y;
  vec4 stone = islesGrain(p * 1.16);
  vec4 grain = islesGrain(p * 7.3 + stone.xy);
  float grit = islesGroundGrit(p);
  float tone = 0.92 + grit * 1.75 + (grain.b - 0.5) * 0.34;
  if (uIslesRoom < 2.5) {
    // The short light-catching lip and its longer shadow turn around the
    // same water-worn bedding on rock, step risers and the cave floor.
    float fold = p.y * (wall ? 1.63 : 0.81) + p.x * 0.19 + stone.g * 0.76 + grain.b * 0.135;
    if (!wall) fold += stone.r * 0.75 + grain.r * 0.06;
    float joint = abs(fract(fold) - 0.5);
    float facet = smoothstep(0.01, 0.17, joint);
    float ridge = islesLip(joint - 0.077, 0.021) * step(0.5, fract(fold));
    float wet = smoothstep(0.45, 0.83, stone.b + grain.g * 0.21);
    tone *= (0.49 + 0.49 * facet + ridge * 0.44) * (0.55 + 0.83 * stone.r);
    vec3 vein = uIslesRoom < 1.5 ? vec3(0.48, 0.87, 0.83) : vec3(0.74, 0.45, 0.35);
    paint *= mix(vec3(1.), vein, wet);
  } else {
    bool metro = uIslesRoom < 3.5;
    vec2 span = wall ? (metro ? vec2(1.25, 0.53) : vec2(1.2, 2.5)) : vec2(metro ? 0.78 : 1.2);
    vec2 local = islesCourses(p, span);
    vec2 edge = span * 0.5 - abs(local);
    float border = min(edge.x, edge.y);
    float line = islesLip(border, 0.009);
    float bevel = islesLip(border - 0.035, 0.009) * sign(local.y);
    tone = 0.79 + grit * 0.92 + (stone.r - 0.5) * 0.26 - line * 0.46 + bevel * 0.17;
    if (wall) {
      float beam = abs(islesCourses(p, vec2(span.x * 3.)).x);
      float trim = min(abs(base - 0.23), abs(head - 0.37));
      tone *= 1. - islesLip(beam, 0.15) * 0.49 - islesLip(trim, 0.105) * 0.41;
      tone += islesLip(beam - 0.1, 0.015) * 0.39 + islesLip(trim - 0.086, 0.012) * 0.32;
      vec3 enamel = metro ? vec3(0.16, 0.46, 0.52) : vec3(0.51, 0.29, 0.19);
      paint *= mix(vec3(1.), enamel, islesLip(base - 1.24, 0.17) * 0.89);
    }
  }
  if (wall) tone *= 0.45 + 0.55 * smoothstep(0., 0.43, min(base, head));
  else {
    vec2 cell = fract(point.xz / uIslesTile);
    float gap = islesEdge(floor(vIslesFinish.y + 0.5), vec4(1. - cell.x, cell.x, 1. - cell.y, cell.y) * uIslesTile);
    tone *= 0.4 + 0.6 * smoothstep(0., 0.84, gap);
  }
  // A splash of light reveals the same threshold from the floor. Keep the
  // lava cells above untouched. The spill does not extend beyond three metres.
  if (uIslesExit.z > .5) {
    vec2 d = point.xz - uIslesExit.xy;
    float distance2 = dot(d, d);
    float falloff = 1. - smoothstep(1., 9., distance2);
    float mark = 0.;
    if (!wall && uIslesRoom > 2.5) {
      float edge = max(abs(d.x), abs(d.y));
      float hatch = islesLip(edge - .91, .121);
      float stripe = smoothstep(.09, .12, abs(islesCourses(vec2(d.x + d.y), vec2(.42)).x));
      mark = hatch * (.09 + .67 * stripe) + .63 * islesLip(edge - 1.12, .02);
    } else if (!wall) {
      float splash = 1. - smoothstep(.34, 1.4, islesShaftRim(d) + (stone.g - .5) * .46);
      mark = splash * (.28 + grain.g);
    }
    paint += islesShaftLight() * falloff * (.075 + .24 * stone.b + mark * .75);
    tone += falloff * (.32 + .26 * mark);
  }
  return paint * clamp(tone, 0.095, 1.65);
}
`;
