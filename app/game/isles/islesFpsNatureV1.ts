/** Leaves, needles, fronds, blades and worn stones of the eye-level view (story ISLES-RENDU-B). Every shape fills the volume of
 * the simple one it stands for (islesSceneV1), so it takes the same instance matrices. Built once, no file, no randomness. */
import {BufferAttribute, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Vector3, type MeshLambertMaterial} from "three";

/** Shapes drawn at eye level in place of the volumes of the overview. */
export type IslesFpsNatureShapeV1 = "tree" | "pine" | "palm" | "cactus" | "deadtree" | "bush" | "reed" | "tuft" | "fern" | "flower" | "rock" | "trunk" | "blades";

/** Wind of the frame, shared by every leaf: direction and strength (metres at the tip), and the phase in seconds. */
export interface IslesFpsWindUniformsV1 {uIslesWind: {value: Vector3}; uIslesWindTime: {value: number}; uIslesEye: {value: Vector3}; uIslesLeafFade: {value: Vector3}; uIslesLay?: {value: Color}; uIslesLayShare?: {value: number}}

const GOLDEN = 2.399963, fract = (n: number) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };

/** Collects triangles with their light (0 dark, 1 full) and how far the wind moves them (0 root, 1 tip). */
class Builder {
  p: number[] = []; n: number[] = []; c: number[] = []; tip: number[] = []; index: number[] = [];
  vertex(at: Vector3, normal: Vector3, light: number, tip: number) {
    const l = Math.hypot(normal.x, normal.y, normal.z) || 1;
    this.p.push(at.x, at.y, at.z); this.n.push(normal.x / l, normal.y / l, normal.z / l); this.c.push(light * 1.02, light, light * .94); this.tip.push(tip);
    return this.p.length / 3 - 1;
  }
  /** A folded leaf from `root` along `along`: two triangles meeting on its rib. */
  leaf(root: Vector3, along: Vector3, side: Vector3, normal: Vector3, length: number, width: number, light: number, tip = 1, tipFrom = .4) {
    const v = new Vector3(), at = (u: number, w: number, lift: number, l: number, t: number) =>
      this.vertex(v.copy(root).addScaledVector(along, u * length).addScaledVector(side, w * width).addScaledVector(normal, lift * width), normal, l, t);
    const a = at(0, 0, 0, light * .66, tip * tipFrom), b = at(.45, -.5, .16, light * .9, tip * .8), c = at(.45, .5, .16, light * .9, tip * .8), d = at(1, 0, -.1, light, tip);
    this.index.push(a, b, d, a, d, c);
  }
  /** A narrow band bending from its root to its tip. */
  band(points: Vector3[], side: Vector3, normal: Vector3, width: (u: number) => number, light: number, tip = 1) {
    const v = new Vector3(); let before: [number, number] | null = null;
    points.forEach((at, i) => {
      const u = i / (points.length - 1), w = width(u), l = light * (.55 + .45 * u);
      const now: [number, number] = [this.vertex(v.copy(at).addScaledVector(side, -w), normal, l, tip * u * u), this.vertex(v.copy(at).addScaledVector(side, w), normal, l, tip * u * u)];
      if (before) this.index.push(before[0], before[1], now[1], before[0], now[1], now[0]);
      before = now;
    });
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.c, 3)); g.setAttribute("islesTip", new Float32BufferAttribute(this.tip, 1)); g.setIndex(this.index);
    return g;
  }
}

/** Ball of leaves: an outer shell in the light, a darker inside that closes the gaps. */
function leafBall(leaves: number, radius: number, leaf: number, squash = 1): BufferGeometry {
  const b = new Builder(), out = new Vector3(), along = new Vector3(), side = new Vector3(), root = new Vector3();
  for (let i = 0; i < leaves; i++) {
    const inner = i % 4 === 0, y = 1 - 1.9 * (i + .5) / leaves, r = Math.sqrt(1 - y * y), a = i * GOLDEN;
    out.set(r * Math.cos(a), y, r * Math.sin(a));
    along.set(fract(i + .1) - .5, -.45 * fract(i + .2) - .1, fract(i + .3) - .5).addScaledVector(out, .55).normalize();
    side.crossVectors(along, out).normalize();
    const lumps = .9 + .16 * Math.sin(a + y * 5) * Math.cos(y * 7), reach = radius * lumps * (inner ? .55 : .74 + .2 * fract(i));
    root.copy(out).multiplyScalar(reach); root.y *= squash;
    const size = leaf * (.75 + .5 * fract(i + .4)) * (inner ? 1.5 : 1);
    b.leaf(root, along, side, out, size, size * .72, (inner ? .42 : .7 + .36 * fract(i + .7)) * (.74 + .3 * y), inner ? .3 : 1);
  }
  return b.build();
}

/** Tiers of drooping boughs around the mast, on a unit ball that the scene stretches into a conifer. */
function pineTiers(): BufferGeometry {
  const b = new Builder(), along = new Vector3(), side = new Vector3(), normal = new Vector3(), root = new Vector3();
  for (let tier = 0; tier < 17; tier++) {
    const u = tier / 16, y = -1.02 + 1.96 * u, reach = 1.08 * Math.pow(1 - u, .8) + .14, count = 11 - Math.floor(u * 5);
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + tier * GOLDEN, long = reach * (.8 + .35 * fract(tier * 17 + i));
      along.set(Math.cos(a), -.07 - .05 * fract(tier + i * 3), Math.sin(a)); side.set(-Math.sin(a), 0, Math.cos(a)); normal.set(Math.cos(a) * .5, .8, Math.sin(a) * .5);
      root.set(0, y + .09, 0);
      b.leaf(root, along, side, normal, long, long * .42, .58 + .3 * u + .22 * fract(i + tier * 5), .6, 0);
      // The needles hang under each bough: seen from the ground they close the tier.
      side.set(0, .07 + .06 * u, 0); normal.set(Math.cos(a) * .8, .3, Math.sin(a) * .8);
      b.leaf(root, along, side, normal, long * .96, 1, .42 + .2 * fract(i), .6, 0);
    }
  }
  return b.build();
}

/** Arched fronds from one heart. `droop` bends them, `lift` raises them first. */
function fronds(count: number, reach: number, lift: number, droop: number, width: number, y0: number, leaflets = 0): BufferGeometry {
  const b = new Builder(), side = new Vector3(), normal = new Vector3(), along = new Vector3();
  for (let i = 0; i < count; i++) {
    const a = i * GOLDEN + fract(i) * .5, long = reach * (.78 + .34 * fract(i + .5)), high = lift * (.6 + .8 * fract(i + .8));
    const points = Array.from({length: 7}, (_, k) => { const u = k / 6; return new Vector3(Math.cos(a) * long * u, y0 + high * Math.sin(u * 1.9) - droop * u * u, Math.sin(a) * long * u); });
    side.set(-Math.sin(a), 0, Math.cos(a)); normal.set(Math.cos(a) * .3, .95, Math.sin(a) * .3);
    const light = .72 + .34 * fract(i + .2);
    if (!leaflets) { b.band(points, side, normal, u => width * Math.sin(Math.PI * Math.min(1, .1 + .9 * u)), light); continue; }
    b.band(points, side, normal, () => width * .06, light * .7);
    for (let k = 1; k <= leaflets; k++) for (const way of [-1, 1]) {
      const u = k / (leaflets + 1), at = u * 6, low = Math.floor(at), root = points[low].clone().lerp(points[Math.min(6, low + 1)], at - low);
      along.set(Math.cos(a) * .55 - way * Math.sin(a), -.35, Math.sin(a) * .55 + way * Math.cos(a)).normalize();
      b.leaf(root, along, new Vector3(Math.cos(a), .1, Math.sin(a)), normal, width * (1.25 - .8 * Math.abs(u - .4)), width * .3, light * (.8 + .2 * u), u, u);
    }
  }
  return b.build();
}

/** Blades springing from one foot. */
function blades(count: number, spread: number, low: number, high: number, bend: number, width: number, y0: number, joints = 3): BufferGeometry {
  const b = new Builder(), side = new Vector3(), normal = new Vector3();
  for (let i = 0; i < count; i++) {
    const a = i * GOLDEN, out = spread * Math.sqrt((i + .3) / count), tall = low + (high - low) * fract(i + .6), lean = bend * (.4 + fract(i + .9)), turn = a + fract(i) * 2;
    const points = Array.from({length: joints}, (_, k) => { const u = k / (joints - 1); return new Vector3(Math.cos(a) * out + Math.cos(turn) * lean * u * u, y0 + tall * u, Math.sin(a) * out + Math.sin(turn) * lean * u * u); });
    side.set(-Math.sin(turn), 0, Math.cos(turn)); normal.set(Math.cos(turn) * .35, .9, Math.sin(turn) * .35);
    b.band(points, side, normal, u => width * (1 - u * .92), .72 + .36 * fract(i + .3));
  }
  return b.build();
}

/** Four petals and a heart on a thin stem, as tall as the flower of the overview. */
function flower(): BufferGeometry {
  const b = new Builder(), along = new Vector3(), side = new Vector3(), up = new Vector3(0, 1, 0), root = new Vector3(0, 1.2, 0);
  b.band([new Vector3(0, 0, 0), new Vector3(.05, .6, 0), new Vector3(0, 1.2, 0)], new Vector3(1, 0, 0), up, () => .045, .3, .8);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; along.set(Math.cos(a), .35, Math.sin(a)).normalize(); side.set(-Math.sin(a), 0, Math.cos(a)); b.leaf(root, along, side, up, .5, .34, 1.05, .8, 1); }
  return b.build();
}

/** Sphere of radius .5 cut by a few planes, worn at the edges, with the `uv` the stone finish reads. */
function boulder(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 3), p = g.getAttribute("position"), v = new Vector3(), uv = new Float32Array(p.count * 2);
  const cuts = Array.from({length: 9}, (_, i) => { const y = 1 - 2 * (i + .5) / 9, r = Math.sqrt(1 - y * y); return {n: new Vector3(r * Math.cos(i * GOLDEN), y, r * Math.sin(i * GOLDEN)), d: .72 + .18 * fract(i + 7)}; });
  const sums = new Map<string, Vector3>(), key = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map(n => n.toFixed(4)).join();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); uv[2 * i] = .5 + Math.atan2(v.z, v.x) / (2 * Math.PI); uv[2 * i + 1] = .5 + Math.asin(Math.max(-1, Math.min(1, v.y))) / Math.PI;
    for (const cut of cuts) { const over = v.dot(cut.n) - cut.d; if (over > 0) v.addScaledVector(cut.n, -over * .9); }
    v.multiplyScalar(.56 * (1 + .04 * Math.sin(v.x * 9 + v.y * 5) * Math.cos(v.z * 8 - v.y * 6))); p.setXYZ(i, v.x, v.y, v.z);
  }
  // The seam of the sphere: a triangle that crosses it keeps its three corners on one side.
  for (let i = 0; i < p.count; i += 3) { const us = [uv[2 * i], uv[2 * i + 2], uv[2 * i + 4]]; if (Math.max(...us) - Math.min(...us) > .5) for (let j = 0; j < 3; j++) if (us[j] < .5) uv[2 * (i + j)] += 1; }
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), faces: Vector3[] = [];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    const face = new Vector3().crossVectors(b, c); faces.push(face.clone().normalize());
    for (let j = i; j < i + 3; j++) sums.set(key(j), (sums.get(key(j)) ?? new Vector3()).add(face));
  }
  const normals = new Float32Array(p.count * 3);
  // Half worn, half broken: the planes stay readable without the hard facets of a cut stone.
  for (let i = 0; i < p.count; i++) { v.copy(sums.get(key(i))!).normalize().multiplyScalar(.6).addScaledVector(faces[Math.floor(i / 3)], .4).normalize(); normals.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute("normal", new BufferAttribute(normals, 3)); g.setAttribute("uv", new BufferAttribute(uv, 2));
  return g;
}

/** A trunk that flares into its roots and never runs quite straight; same volume and `uv` as the cylinder of the overview. */
function trunk(): BufferGeometry {
  const g = new CylinderGeometry(.2, .27, 1, 10, 7), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), foot = Math.pow(Math.max(0, .5 - y), 5), a = Math.atan2(p.getZ(i), p.getX(i)), swell = 1 + foot * (.7 + .5 * Math.cos(a * 5)) + .06 * Math.sin(a * 3 + y * 9);
    p.setX(i, p.getX(i) * swell + .05 * Math.sin(y * 5)); p.setZ(i, p.getZ(i) * swell + .05 * Math.cos(y * 4) - .05);
  }
  g.computeVertexNormals();
  return g;
}

/** Ribbed column on the unit ball. */
function cactus(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 4), p = g.getAttribute("position"), n = g.getAttribute("normal"), colors = new Float32Array(p.count * 3), tips = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), rib = Math.cos(a * 11), r = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), 7)), .5) * (.94 + .07 * rib), flat = Math.hypot(x, z) || 1;
    p.setXYZ(i, x / flat * r, y, z / flat * r); const l = Math.hypot(x / flat, y * .4) || 1; n.setXYZ(i, x / flat / l, y * .4 / l, z / flat / l);
    colors.fill(.72 + .3 * rib, i * 3, i * 3 + 3);
  }
  n.needsUpdate = true; for (let i = 0; i < p.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); }
  g.setAttribute("color", new BufferAttribute(colors, 3)); g.setAttribute("islesTip", new BufferAttribute(tips, 1));
  return g;
}

/** Bare broken limbs, taller than the stump of crown they stand for. */
function deadBranches(): BufferGeometry {
  const b = new Builder(), side = new Vector3(), normal = new Vector3();
  for (let i = 0; i < 9; i++) {
    const a = i * GOLDEN, long = 2.2 + 3.4 * fract(i), y = -3 + 3.6 * fract(i + .5);
    const points = [0, .5, 1].map(u => new Vector3(Math.cos(a + u * .5) * long * u, y + 1.5 * u + .5 * u * u, Math.sin(a + u * .5) * long * u));
    for (const flat of [true, false]) { if (flat) side.set(-Math.sin(a), 0, Math.cos(a)); else side.set(0, .55, 0); normal.set(Math.cos(a) * .4, .8, Math.sin(a) * .4); b.band(points, side, normal, u => .28 * (1 - .85 * u), .8, .12); }
  }
  return b.build();
}

const BUILD: Record<IslesFpsNatureShapeV1, () => BufferGeometry> = {
  tree: () => leafBall(250, 1.12, .35), bush: () => leafBall(96, .62, .25, .9), pine: pineTiers, cactus, deadtree: deadBranches, trunk, rock: boulder, flower,
  palm: () => fronds(13, 1.95, .75, 1.35, .5, .1, 9), fern: () => fronds(9, .74, .42, .3, .2, 0, 6),
  reed: () => blades(18, .5, .9, 2.1, .3, .035, -.5, 4), tuft: () => blades(15, .3, .4, .95, .34, .03, 0),
  blades: () => blades(9, .62, .55, 1.05, .3, .035, 0),
};

/** Geometry of a shape. The caller keeps it and disposes of it. */
export function islesFpsNatureGeometryV1(shape: IslesFpsNatureShapeV1): BufferGeometry { return BUILD[shape](); }

/** Shapes that are leaves (own material, moved by the wind); the others keep the material of the volume they replace. */
export function islesFpsNatureLeafyV1(shape: IslesFpsNatureShapeV1): boolean { return shape !== "rock" && shape !== "trunk"; }

/** Wind and light of the leaves on a material already cut by the scene. `short`: grass, which shrinks away with distance. */
export function islesFpsLeafMaterialV1(material: MeshLambertMaterial, wind: IslesFpsWindUniformsV1, short = false): MeshLambertMaterial {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-leaf" + (short ? "-short" : "");
  material.onBeforeCompile = function(shader, renderer) {
    before.call(this, shader, renderer);
    Object.assign(shader.uniforms, {uIslesLay: {value: new Color(1, 1, 1)}, uIslesLayShare: {value: 0}}, wind);
    shader.vertexShader = "attribute float islesTip; varying float vIslesTip; varying float vIslesUp; uniform vec3 uIslesWind, uIslesEye, uIslesLeafFade; uniform float uIslesWindTime;\n"
      + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
  vIslesTip = islesTip; vIslesUp = normal.y;
#ifdef USE_INSTANCING
  {
    vec3 foot = instanceMatrix[3].xyz; mat3 frame = mat3(instanceMatrix);
    ${short ? "transformed *= 1. - smoothstep(uIslesLeafFade.x, uIslesLeafFade.y, distance(foot.xz, uIslesEye.xz));" : ""}
    // A gust crosses the land; each plant adds its own slower swing and the tips tremble.
    float gust = .55 + .45 * sin(dot(foot.xz, uIslesWind.xy) * .22 - uIslesWindTime * 1.6);
    float swing = sin(uIslesWindTime * 1.3 + foot.x * .7 + foot.z * .9), shiver = sin(uIslesWindTime * 5.3 + dot(position, vec3(7., 5., 9.)) + foot.x);
    vec3 push = vec3(uIslesWind.x, -.12, uIslesWind.y) * uIslesWind.z * islesTip * (gust + .35 * swing + .22 * shiver);
    transformed += vec3(dot(frame[0], push) / dot(frame[0], frame[0]), dot(frame[1], push) / dot(frame[1], frame[1]), dot(frame[2], push) / dot(frame[2], frame[2]));
  }
#endif`);
    // A leaf is lit as part of its plant whichever face is seen, and its tip lets some light through.
    shader.fragmentShader = "varying float vIslesTip; varying float vIslesUp; uniform vec3 uIslesLay; uniform float uIslesLayShare;\n" + shader.fragmentShader
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n  normal = normalize(vNormal);")
      .replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb *= vec3(1.16, 1.12, .92) * (.82 + .3 * vIslesTip);\n  diffuseColor.rgb = mix(diffuseColor.rgb, uIslesLay, uIslesLayShare * .85 * smoothstep(.1, .75, vIslesUp) * smoothstep(.15, .5, vColor.g + vIslesTip * .3));");
  };
  return material;
}
