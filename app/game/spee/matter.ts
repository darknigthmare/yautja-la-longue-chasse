import * as T from 'three';

/** What a surface is made of, seen from close: slopes, hollows and polish of each matter.
 * The layers are grown once from numbers, tile without a seam and are shared by every body, plate and mask. */
export const MATTER = {hide: 0, pebble: 1, metal: 2, leather: 3, bone: 4, lock: 5} as const;
export type Matter = keyof typeof MATTER;
export const MATTER_SIZE = 256;

const hash = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const wrap = (i: number, n: number) => (i % n + n) % n, ease = (t: number) => t * t * (3 - 2 * t), clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, step = (v: number, a: number, b: number) => ease(clamp((v - a) / (b - a)));
/** Gradient noise on a lattice of `n` by `m` cells over the tile: no direction shows. */
function noise(u: number, v: number, n: number, m: number, s: number) {
  const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, a = p * p * p * (p * (p * 6 - 15) + 10), b = q * q * q * (q * (q * 6 - 15) + 10), i0 = wrap(i, n), i1 = wrap(i + 1, n), j0 = wrap(j, m), j1 = wrap(j + 1, m);
  const g = (c: number, d: number, dx: number, dy: number) => { const t = hash(c, d, s) * 6.283185; return Math.cos(t) * dx + Math.sin(t) * dy; };
  const e = g(i0, j0, p, q), f = g(i1, j0, p - 1, q), h = g(i0, j1, p, q - 1), k = g(i1, j1, p - 1, q - 1), r = e + (f - e) * a; return clamp(.5 + .85 * (r + (h + (k - h) * a - r) * b));
}
const cell = {f1: 0, f2: 0, id: 0};
/** Nearest and second nearest of points scattered one per cell. */
function cells(u: number, v: number, n: number, m: number, s: number) {
  const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let l = -1; l < 2; l++) for (let k = -1; k < 2; k++) { const c = wrap(i + k, n), d = wrap(j + l, m), h = hash(c, d, s), p = i + k + .1 + .8 * h - x, q = j + l + .1 + .8 * hash(c, d, s + 1) - y, e = p * p + q * q; if (e < a) { b = a; a = e; id = h; } else if (e < b) b = e; }
  cell.f1 = Math.sqrt(a); cell.f2 = Math.sqrt(b); cell.id = id; return cell;
}
/** Thin creases where a slow field crosses its middle. */
const crease = (u: number, v: number, n: number, m: number, s: number, w: number) => (1 - step(Math.abs(noise(u, v, n, m, s) + .35 * (noise(u, v, n * 3, m * 3, s + 50) - .5) - .5), 0, w)) * step(noise(u, v, 6, 6, s + 70), .42, .62);
type Grain = (u: number, v: number) => [height: number, polish: number];
const GRAINS: Record<Matter, Grain> = {
  // Wet leather of a reptile: soft pads of every size, parted by folds that never form a grid.
  hide: (u, v) => {
    const a = u + .035 * noise(u, v, 5, 5, 3), b = v + .035 * noise(u, v, 5, 5, 4), c = cells(a, b, 34, 30, 11), pad = step(c.f2 - c.f1, 0, .34), size = c.id, d = cells(a, b, 13, 12, 17), big = step(d.f2 - d.f1, 0, .3);
    const fold = Math.max(crease(a, b, 9, 5, 21, .05), .8 * crease(a, b, 6, 11, 22, .045)), fine = noise(u, v, 96, 96, 31);
    return [.3 * pad * (.6 + .5 * size) + .14 * big + .1 * fine - .2 * fold + .3 * noise(u, v, 7, 7, 41), .5 + .3 * (pad - .5) - .12 * fold + .2 * (fine - .5)];
  },
  // Round scales, tight as gravel.
  pebble: (u, v) => { const a = u + .02 * noise(u, v, 6, 6, 5), c = cells(a, v, 22, 20, 51), dome = Math.sqrt(Math.max(0, 1 - Math.min(1, c.f1 * 1.25) ** 2)), gap = step(c.f2 - c.f1, .02, .22), e = noise(u, v, 90, 90, 52); return [.75 * dome * gap * (.65 + .4 * c.id) + .1 * e, .42 + .35 * gap - .2 * e]; },
  // Beaten, pitted, then dragged over stone for centuries.
  metal: (u, v) => {
    const c = cells(u, v, 11, 11, 61), dent = c.f1 * c.f1, p = cells(u, v, 44, 44, 62), pit = p.id > .86 ? (1 - step(p.f1, .04, .34)) * .7 : 0; let line = 0;
    for (let i = 0; i < 3; i++) { const k = [[1, 3], [2, -1], [3, 2]][i], q = u * k[0] + v * k[1], w = 34; const n = noise(q - Math.floor(q), u * k[1] - v * k[0] - Math.floor(u * k[1] - v * k[0]), w, 3, 63 + i); line = Math.max(line, step(n, .76, .88)); }
    const cloud = noise(u, v, 5, 5, 66) * .6 + noise(u, v, 17, 17, 67) * .4;
    return [.42 * dent - .5 * pit - .16 * line + .1 * noise(u, v, 80, 80, 68), .5 + .75 * (cloud - .5) + .35 * pit - .22 * line];
  },
  // Creased hide of something killed long ago.
  leather: (u, v) => { const c = cells(u, v, 42, 42, 71), pad = step(c.f2 - c.f1, 0, .3), k = Math.max(crease(u, v, 5, 9, 72, .035), crease(u, v, 9, 4, 73, .03)); return [.3 * pad + .1 * noise(u, v, 90, 90, 74) - .4 * k + .25 * noise(u, v, 6, 6, 75), .55 + .22 * (pad - .5) + .25 * k]; },
  bone: (u, v) => { const g = noise(u, v, 60, 6, 81) * .6 + noise(u, v, 110, 14, 82) * .4, p = cells(u, v, 30, 30, 83), hole = p.id > .8 ? 1 - step(p.f1, .06, .24) : 0, k = crease(u + .05 * noise(u, v, 8, 8, 84), v, 4, 3, 85, .014); return [.35 * g - .4 * hole - .5 * k, .5 + .4 * (g - .5) + .3 * hole + .2 * k]; },
  // Fibres along the lock, broken by faint rings.
  lock: (u, v) => { const f = noise(u + .015 * noise(u, v, 5, 5, 95), v, 54, 4, 91), r = noise(u + .04 * noise(u, v, 6, 6, 93), v, 3, 26, 92); return [.5 * f + .3 * step(r, .3, .75) + .1 * noise(u, v, 90, 90, 94), .5 + .4 * (f - .5)]; },
};
/** One layer: slope along both axes, hollow, polish. */
export function matterLayer(kind: Matter, size = MATTER_SIZE) {
  const n = size * size, h = new Float32Array(n), out = new Uint8Array(n * 4), soft = new Float32Array(n), row = new Float32Array(n), grain = GRAINS[kind];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const [a, b] = grain((i + .5) / size, (j + .5) / size); h[j * size + i] = a; out[(j * size + i) * 4 + 3] = clamp(b) * 255; }
  // What lies below the mean of its neighbours is a hollow: dirt and shade gather there.
  const r = Math.max(2, Math.round(size / 42)), w = 2 * r + 1;
  for (let j = 0; j < size; j++) { let s = 0; for (let k = -r; k <= r; k++) s += h[j * size + wrap(k, size)]; for (let i = 0; i < size; i++) { row[j * size + i] = s / w; s += h[j * size + wrap(i + r + 1, size)] - h[j * size + wrap(i - r, size)]; } }
  for (let i = 0; i < size; i++) { let s = 0; for (let k = -r; k <= r; k++) s += row[wrap(k, size) * size + i]; for (let j = 0; j < size; j++) { soft[j * size + i] = s / w; s += row[wrap(j + r + 1, size) * size + i] - row[wrap(j - r, size) * size + i]; } }
  const at = (i: number, j: number) => h[wrap(j, size) * size + wrap(i, size)];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const q = (j * size + i) * 4, x = (at(i + 1, j) - at(i - 1, j)) * size / 512, y = (at(i, j + 1) - at(i, j - 1)) * size / 512;
    out[q] = clamp(.5 + x * .9) * 255; out[q + 1] = clamp(.5 + y * .9) * 255; out[q + 2] = clamp(.72 + (at(i, j) - soft[j * size + i]) * 1.5) * 255;
  }
  return out;
}
let grown: T.DataArrayTexture | undefined;
/** Every layer in one texture, with all its distances. */
export function matterTexture() {
  if (grown) return grown;
  const kinds = Object.keys(MATTER) as Matter[], data = new Uint8Array(MATTER_SIZE ** 2 * 4 * kinds.length);
  for (const k of kinds) data.set(matterLayer(k), MATTER[k] * MATTER_SIZE ** 2 * 4);
  grown = new T.DataArrayTexture(data, MATTER_SIZE, MATTER_SIZE, kinds.length); grown.wrapS = grown.wrapT = T.RepeatWrapping; grown.minFilter = T.LinearMipmapLinearFilter; grown.magFilter = T.LinearFilter; grown.generateMipmaps = true; grown.anisotropy = 4; grown.needsUpdate = true;
  return grown;
}
/** `mLook` reads a layer from three sides; `mTilt` bends the light with the slopes it gathered. `per` counts tiles per metre. */
export const MATTER_GLSL = `
  uniform mediump sampler2DArray mMap;vec3 mSlope=vec3(0.);
  vec4 mLook(vec3 p,vec3 n,float layer,float per,float deep){vec3 w=pow(abs(n)+.001,vec3(5.));w/=w.x+w.y+w.z;
    vec4 a=texture(mMap,vec3(p.zy*per,layer)),b=texture(mMap,vec3(p.xz*per+.37,layer)),c=texture(mMap,vec3(p.xy*per+.71,layer));
    vec2 A=(a.xy-.502)*w.x,B=(b.xy-.502)*w.y,C=(c.xy-.502)*w.z;mSlope+=deep*vec3(B.x+C.x,A.y+C.y,A.x+B.y);return a*w.x+b*w.y+c*w.z;}
  vec3 mTilt(vec3 p,vec3 v,vec3 n,vec2 dh){vec3 px=dFdx(p),py=dFdy(p),vx=dFdx(-v),vy=dFdy(-v),r1=cross(vy,n),r2=cross(n,vx);float det=dot(vx,r1);
    dh+=vec2(dot(mSlope,px),dot(mSlope,py));return normalize(abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2));}`;
/** The sky that metal and wet hide give back: without it a body against the light is a black hole. */
export const sheen = (metal: string, edge: number, shade = '1.') => `#include <emissivemap_fragment>
        #if NUM_HEMI_LIGHTS>0
        {vec3 eye=normalize(vViewPosition),up=hemisphereLights[0].direction,back=reflect(-eye,normal);float rim=pow(1.-clamp(dot(normal,eye),0.,1.),4.),rise=dot(back,up),blur=mix(.1,1.,roughnessFactor);
        // Ground below, sky above, and between them the bright line of the horizon: sharp in a polished plate, drowned in a rough one.
        vec3 low=hemisphereLights[0].groundColor,high=hemisphereLights[0].skyColor,world=mix(low,high,smoothstep(-blur,blur,rise))*(.72+.5*clamp(rise,0.,1.))+high*exp(-abs(rise)*(2.+9.*(1.-roughnessFactor)))*.55*(1.-roughnessFactor);
        totalEmissiveRadiance+=world*RECIPROCAL_PI*(diffuseColor.rgb*(${metal})+(.03+diffuseColor.rgb*.5)*rim*(1.2-roughnessFactor)*${(edge * 1.5).toFixed(2)})*(${shade});}
        #endif`;
/** Gives grain to a plain material: `layer` tiled `per` metre, `deep` how much it catches the light. */
export function clad(m: T.MeshStandardMaterial, kind: Matter, per: number, deep: number, dirt = .55) {
  m.onBeforeCompile = shader => {
    shader.uniforms.mMap = {value: matterTexture()};
    shader.vertexShader = 'varying vec3 mPos,mNor;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmPos=position;mNor=normal;');
    shader.fragmentShader = `varying vec3 mPos,mNor;vec4 mGrain;float mCave;${MATTER_GLSL}\n` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nmGrain=mLook(mPos,normalize(mNor),${MATTER[kind].toFixed(1)},${per.toFixed(2)},${deep.toFixed(3)});mCave=smoothstep(.3,.75,mGrain.z);diffuseColor.rgb*=mix(1.,.45+.75*mCave,${dirt.toFixed(2)});`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(mGrain.w-.5)*.6+.15*(1.-mCave),.08,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=mTilt(mPos,vViewPosition,normal,vec2(0.));')
      .replace('#include <emissivemap_fragment>', sheen('.08+metalnessFactor*1.3', .8, 'mCave'))
      .replace('#include <aomap_fragment>', matterShade('mix(1.,mCave,.5)'));
  };
  m.customProgramCacheKey = () => `matter-${kind}-${per}-${deep}-${dirt}`; return m;
}
/** Hollows keep the sky out, and a little of the sun. */
export const matterShade = (shade: string) => `#include <aomap_fragment>
  {float mAo=${shade};reflectedLight.indirectDiffuse*=mAo;reflectedLight.indirectSpecular*=mAo*mAo;reflectedLight.directDiffuse*=mix(1.,mAo,.35);reflectedLight.directSpecular*=mix(1.,mAo,.7);}`;
/** Light that goes under the skin: it comes out red past the edge of the shade, and through what is thin against the sun. */
export const flesh = (tint: string, thin = '1.') => `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS>0
  {vec3 sun=directionalLights[0].direction,eye=normalize(vViewPosition);float turn=dot(normal,sun),under=smoothstep(-.42,.05,turn)*(1.-smoothstep(.02,.5,turn)),through=pow(clamp(dot(-eye,normalize(sun+normal*.35)),0.,1.),4.)*pow(1.-clamp(dot(normal,eye),0.,1.),1.5);
  // Half of it obeys the cast shadow; the rest has come through the flesh.
  vec3 come=mix(directionalLights[0].color,directLight.color,.6);reflectedLight.directDiffuse+=come*diffuseColor.rgb*(${tint})*(under*.16+through*.42*(${thin}));}
  #endif`;
