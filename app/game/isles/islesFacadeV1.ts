/** Building facades of The Isles (story ISLES-FACADES-V1): four wall fabrics, and windows with a casing, a sill, a frame,
 * a room seen in depth behind the glass and a reflection of the sky. Drawing only: the walls stay the terrain's own faces,
 * the panes keep the place of the lamps lit behind them at night. */

/** Finish tag of a building face: the finish code plus eight times its fabric. Zero stays the plain panel of the older maps. */
export const ISLES_FACADE_STRIDE_V1 = 8;
/** Fabrics: 1 render, 2 brick, 3 boards, 4 curtain wall (tall buildings only). `chance` in 0..1 comes from the building. */
export function islesFacadeFabricV1(chance: number, heightMeters: number): number {
  if (heightMeters > 14 && chance < 0.55) return 4;
  if (heightMeters < 8 && chance > 0.72) return 3;
  return chance * 7 % 1 < 0.5 ? 1 : 2;
}

/** Statement for the start of the colour stage: the line of sight in the frame of the wall (along, up, into it). */
export const ISLES_FACADE_SIGHT_V1 = `{
  vec3 sight = isOrthographic ? -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(vIslesWorld - cameraPosition);
  bool east = abs((vec4(vNormal, 0.) * viewMatrix).x) > 0.5;
  islesWall = vec3(east ? sight.z : sight.x, sight.y, max(0.04, abs(east ? sight.x : sight.z)));
}
`;

/** Needs islesGrain, islesHash, uIslesTile and uIslesNight in scope. */
export const ISLES_FACADE_GLSL_V1 = `
varying float vIslesFabric;
vec3 islesWall;
// What stands behind a pane: a room as deep as it is wide, its back wall, floor and ceiling, a piece of furniture, curtains.
vec3 islesPane(vec2 w, vec2 reach, float seed) {
  vec3 dir = islesWall;
  vec3 room = vec3(uIslesTile * 0.5, 1.35, 2.7), at = vec3(w, 0.), wall = (room - vec3(w * sign(dir.xy), 0.)) / (abs(dir) + 1e-4); float far = min(wall.x, min(wall.y, room.z / dir.z)); vec3 hit = at + dir * far;
  vec3 inside = mix(vec3(0.30, 0.27, 0.22), vec3(0.20, 0.25, 0.27), islesHash(vec2(seed, 1.)));
  if (far == wall.y) inside = dir.y < 0. ? vec3(0.13, 0.085, 0.055) : vec3(0.42);
  else if (far == wall.x) inside *= 0.74;
  float shelf = islesHash(vec2(seed, 2.));
  if (hit.z > 2. && hit.y < -0.5 + shelf * 0.9 && abs(hit.x - shelf + 0.5) < 0.42) inside = vec3(0.10, 0.072, 0.05) * (0.7 + 0.6 * step(0.5, fract(hit.y * 3.)));
  inside *= 0.62 * exp(-hit.z * 0.55);
  float drawn = islesHash(vec2(seed, 3.)), cloth = 0.;
  if (drawn > 0.4) cloth = smoothstep(0., 0.012, abs(w.x) - reach.x * (1.35 - drawn * 0.85) - 0.012 * sin(w.y * 7.));
  else if (drawn < 0.22) cloth = smoothstep(0., 0.01, w.y - reach.y + reach.y * drawn * 7.);
  vec3 linen = mix(vec3(0.56, 0.52, 0.45), vec3(0.33, 0.38, 0.42), islesHash(vec2(seed, 4.)));
  linen *= drawn < 0.22 ? 0.72 + 0.28 * smoothstep(0., 0.35, abs(fract(w.y * 17.) - 0.5)) : 0.72 + 0.28 * sin(w.x * 85. + sin(w.y * 5.));
  inside = mix(inside, linen * 0.62, cloth);
  // The sky and the street in the glass, stronger along the wall than in front of it.
  float slope = clamp(1. - dir.z, 0., 1.), sheen = 0.13 + 0.72 * slope * slope * slope;
  vec3 mirrored = dir.y > 0. ? mix(vec3(0.50, 0.58, 0.63), vec3(0.17, 0.32, 0.50), smoothstep(0., 0.7, dir.y)) : mix(vec3(0.36, 0.41, 0.43), vec3(0.10, 0.115, 0.09), smoothstep(0., 0.28, -dir.y));
  if (isOrthographic) mirrored = vec3(0.30, 0.42, 0.52);
  mirrored *= (0.82 + 0.36 * islesGrain(vec2(dir.x * 0.9 + islesHash(vec2(seed, 5.)) * 0.05, dir.y * 1.7)).r) * (1. - 0.88 * uIslesNight);
  return mix(inside, mirrored, clamp(sheen, 0., 0.9));
}
vec3 islesFacade(vec3 paint, vec2 p, float base, float cap, vec4 fleck, vec4 clouds, float relief) {
  float fabric = floor(vIslesFabric + 0.5), blur = fwidth(p.x) + fwidth(p.y), storey = floor(base / 3.2), up = base - storey * 3.2;
  float bay = floor(p.x / uIslesTile), seed = islesHash(vec2(bay, storey * 7. + 3.));
  float rain = islesGrain(p * vec2(9., 0.4)).r, tone = 0.97 + relief * 0.55 + (clouds.r - 0.5) * 0.32 + (rain - 0.5) * 0.22;
  vec3 wall = paint, trim = mix(paint * 1.25, vec3(0.62, 0.60, 0.55), 0.6);
  if (fabric == 2.) {
    vec2 course = p / vec2(0.235, 0.076); course.x += 0.5 * mod(floor(course.y), 2.);
    vec2 brick = fract(course), joint = min(brick, 1. - brick) * vec2(0.235, 0.076);
    float one = islesHash(floor(course)), near = 1. - smoothstep(0.02, 0.07, blur);
    vec3 clay = paint * mix(vec3(1.30, 0.66, 0.47), vec3(1.02, 0.60, 0.50), clouds.b);
    wall = mix(clay * 0.98, mix(clay * (0.70 + 0.58 * one), vec3(0.40, 0.375, 0.335), 1. - smoothstep(0.0035, 0.0085, min(joint.x, joint.y))), near);
  } else if (fabric == 3.) {
    float lap = mod(p.y, 0.185), near = 1. - smoothstep(0.03, 0.12, blur);
    wall = mix(paint, vec3(0.66, 0.65, 0.61), 0.5) * mix(0.93, (0.62 + 0.38 * smoothstep(0., 0.022, lap)) * (0.93 + 0.1 * lap / 0.185), near);
    wall *= 0.95 + 0.1 * islesGrain(vec2(p.x * 0.8, floor(p.y / 0.185) * 0.37)).g;
  } else {
    wall *= 0.97 + 0.07 * (fleck.b - 0.5);
    // A moulding between two storeys, and its shadow.
    if (storey > 0.5) wall = mix(wall, trim, 1. - smoothstep(0.10, 0.12, up));
    tone *= 1. - 0.32 * smoothstep(3.02, 3.19, up) * step(0.2, cap);
  }
  // Curtain wall: glass from side to side between slim mullions, a dark spandrel at each floor.
  vec2 reach = fabric == 4. ? vec2(uIslesTile * 0.5 - 0.05, 1.12) : vec2(0.55, 0.65), w = vec2(p.x - (bay + 0.5) * uIslesTile, up - 1.6);
  if (fabric == 4.) wall = mix(vec3(0.115, 0.125, 0.135), paint * 0.55, 0.35);
  float whole = step(storey * 3.2 + 1.6 + reach.y + 0.12, base + cap), edge = max(abs(w.x) - reach.x, abs(w.y) - reach.y), soft = 0.006 + blur * 0.5;
  // Plinth, coping, rain marks under the sills.
  float plinth = 1. - smoothstep(0.42, 0.44, base);
  wall = mix(wall, vec3(0.27, 0.265, 0.25) * (0.85 + 0.3 * fleck.g), plinth);
  float coping = 1. - smoothstep(0.20, 0.215, cap); wall = mix(wall, trim * 1.05, coping);
  tone *= 1. - 0.42 * (1. - coping) * (1. - smoothstep(0.2, 0.46, cap));
  if (whole > 0.5) {
    if (fabric != 4.) {
      float under = -(w.y + reach.y);
      tone *= 1. - 0.30 * smoothstep(0.5, 0.75, rain) * step(0.1, under) * exp(-max(0., under - 0.1) * 1.7) * (1. - smoothstep(0.5, 0.66, abs(w.x)));
      float casing = 1. - smoothstep(0.085, 0.085 + soft, edge), sill = (1. - smoothstep(0.70, 0.70 + soft, abs(w.x))) * step(0., under) * (1. - smoothstep(0.10, 0.10 + soft, under));
      wall = mix(wall, trim, max(casing, sill));
      tone *= 1. - 0.5 * (1. - smoothstep(0.70, 0.76, abs(w.x))) * step(0.1, under) * (1. - smoothstep(0.10, 0.22, under));
      tone *= mix(1., 1.14, sill) * (1. - 0.4 * casing * step(reach.y, w.y) * (1. - smoothstep(0., 0.02, w.y - reach.y)));
    }
    float pane = 1. - smoothstep(-soft, soft, edge);
    if (pane > 0.) {
      vec3 frame = fabric == 4. ? vec3(0.075, 0.08, 0.085) : islesHash(vec2(floor(paint.r / paint.b * 60.), fabric)) > 0.45 ? vec3(0.62, 0.61, 0.57) : vec3(0.085, 0.10, 0.095);
      float cross = fabric == 4. ? abs(w.y + 0.62) : min(abs(w.x), abs(w.y - 0.24)), bar = max(1. - smoothstep(0.022, 0.022 + soft, cross), smoothstep(-0.055 - soft, -0.055, edge));
      // The pane sits back in the wall: the head and one jamb throw their shadow on it.
      float hollow = 0.45 + 0.55 * smoothstep(0., 0.16, min(reach.y - w.y, w.x + reach.x + 0.05));
      vec3 glass = mix(islesPane(w, reach, seed), frame * (0.8 + 0.2 * hollow), bar) * hollow;
      return mix(wall * tone * (0.55 + 0.45 * smoothstep(0., 0.6, base)), glass, pane);
    }
  }
  float damp = 1. - smoothstep(0.1, 1.2, base + rain * 0.6 - 0.3);
  return mix(wall, wall * vec3(0.55, 0.62, 0.45), damp * 0.5) * tone * (0.55 + 0.45 * smoothstep(0., 0.6, base));
}
`;
