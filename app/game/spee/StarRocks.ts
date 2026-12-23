import * as T from 'three';
import {spatialHash} from './exoTerrain';

export const ROCK_SHAPES = 3;
/** Stone, then what shines in its cracks: black metal, singing crystal, old resin. */
const stone = [0x9a938b, 0x7e8c94, 0xa08a70].map(c => new T.Color(c)), vein = [0x2c3d66, 0x3fb9d8, 0xd9791f].map(c => new T.Color(c)), power = [.3, .55, .5];
export function paintRock(mesh: T.InstancedMesh, glow: T.InstancedBufferAttribute, i: number, material: 0 | 1 | 2) {
  mesh.setColorAt(i, stone[material]); glow.setXYZW(i, vein[material].r, vein[material].g, vein[material].b, power[material]);
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t);
function grain(x: number, y: number, z: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, h = (a: number, b: number, c: number) => spatialHash(i + a, j + b, k + c, seed);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
/** A lump with a waist, shoulders and craters. Its largest reach is one. */
export function boulder(seed: number, detail: number) {
  const bowls = Array.from({length: 9}, (_, i) => {
    const y = 1 - 2 * spatialHash(i, 1, 0, seed), a = 6.283 * spatialHash(i, 2, 0, seed), r = Math.sqrt(1 - y * y);
    return {at: new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)), wide: .16 + .34 * spatialHash(i, 3, 0, seed) ** 2};
  });
  const stretch = new T.Vector3(1, .62 + .25 * spatialHash(0, 4, 0, seed), .74 + .22 * spatialHash(0, 5, 0, seed));
  const shape = (n: T.Vector3) => {
    let r = .62 + .42 * grain(n.x * 1.7 + 9, n.y * 1.7 + 9, n.z * 1.7 + 9, seed) + .16 * grain(n.x * 4 + 20, n.y * 4 + 20, n.z * 4 + 20, seed) + .05 * grain(n.x * 11 + 40, n.y * 11 + 40, n.z * 11 + 40, seed);
    for (const b of bowls) {
      const d = n.distanceTo(b.at) / b.wide;
      if (d < 1.35) r += b.wide * (d < 1 ? .42 * (d * d - 1) + .1 : .1 * (1 - (d - 1) / .35));
    }
    return n.clone().multiplyScalar(r).multiply(stretch);
  };
  const g = new T.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), normal = g.getAttribute('normal'), n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  let most = 0;
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize();
    // Slope read on the shape itself: no seam between the faces.
    a.set(0, 1, 0).cross(n); if (a.lengthSq() < .01) a.set(1, 0, 0).cross(n);
    a.normalize(); b.crossVectors(n, a);
    const o = shape(n), s = .03, u = shape(a.multiplyScalar(s).add(n).normalize()).sub(o), v = shape(b.multiplyScalar(s).add(n).normalize()).sub(o), slope = u.cross(v).normalize();
    p.setXYZ(i, o.x, o.y, o.z); normal.setXYZ(i, slope.x, slope.y, slope.z); most = Math.max(most, o.length());
  }
  return g.scale(1 / most, 1 / most, 1 / most);
}
/** Grain, cracks and glow are read in the rock itself: no texture to fetch, no seam. */
export function rockSkin(noise: T.Texture) {
  const m = new T.MeshStandardMaterial({roughness: 1, metalness: 0});
  m.onBeforeCompile = s => {
    s.uniforms.noiseMap = {value: noise};
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 glow;varying vec4 vGlow;varying vec3 vRock;varying mat3 vTurn;\nvoid main() {vGlow=glow;vRock=position;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvTurn=normalMatrix*mat3(normalize(instanceMatrix[0].xyz),normalize(instanceMatrix[1].xyz),normalize(instanceMatrix[2].xyz));');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `
      uniform sampler2D noiseMap;varying vec4 vGlow;varying vec3 vRock;varying mat3 vTurn;
      float n3(vec3 p){vec2 g=p.xy+vec2(57.,23.)*floor(p.z);float t=fract(p.z);return mix(texture2D(noiseMap,g/256.).r,texture2D(noiseMap,(g+vec2(57.,23.))/256.).r,t*t*(3.-2.*t));}
      float rough(vec3 p){return .55*n3(p*7.)+.3*n3(p*17.)+.15*n3(p*41.);}
      float crack(vec3 p){float a=abs(n3(p*3.3+11.)-.5)*2.,b=abs(n3(p*6.1+31.)-.5)*2.;return smoothstep(.055,.0,a)*smoothstep(.6,.1,b);}
      void main() {`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float e=.012,o=rough(vRock);vec3 d=vec3(rough(vRock+vec3(e,0.,0.))-o,rough(vRock+vec3(0.,e,0.))-o,rough(vRock+vec3(0.,0.,e))-o)/e;normal=normalize(normal-vTurn*d*.06);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float grit=rough(vRock),line=crack(vRock);
        diffuseColor.rgb*=(.42+1.05*grit)*mix(vec3(1.),vec3(1.16,.96,.8),n3(vRock*2.4+5.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vGlow.rgb,line*.8);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow.rgb*line*vGlow.a;');
  };
  m.customProgramCacheKey = () => 'space-rock';
  return m;
}
