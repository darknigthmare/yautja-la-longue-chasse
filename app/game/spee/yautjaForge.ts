import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Sculpture, type Volume, type XYZ} from './sculpt';
import {MATTER_GLSL, matterShade, matterTexture, sheen} from './matter';

/** Where armour, straps and trophies are made: every plate is beaten over the muscle it covers.
 * One mesh per joint comes out, whatever it is made of. */
export type Joint = 'scout' | 'neck' | 'mask' | 'flap-1' | 'flap1' | 'cape' | `${'shoulder' | 'elbow' | 'hip' | 'knee' | 'ankle'}${-1 | 1}`;
/** Colour, then roughness and metal. One more on the roughness asks for a carved face. */
export type Stuff = readonly [color: string, rough: number, metal: number];
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), {PI} = Math, TAU = PI * 2, lerp = T.MathUtils.lerp;

/** One smith's bench. `clays` are the limbs, each in the space of its joint. */
export class Forge {
  private readonly pieces = new Map<Joint, T.BufferGeometry[]>();
  constructor(private readonly clays: Partial<Record<Joint, Sculpture>>) {}

  /** Paints a shape and lays it on a joint. `shade` darkens hollows and wears edges. */
  add(joint: Joint, g: T.BufferGeometry, [color, rough, metal]: Stuff, shade?: (p: T.Vector3, i: number) => number) {
    if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]);
    g.deleteAttribute('uv');
    const p = g.getAttribute('position'), c = new Float32Array(p.count * 3), coat = new Float32Array(p.count * 2), tint = new T.Color(color), k = new T.Color(), v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { k.copy(tint).multiplyScalar(shade ? shade(v.fromBufferAttribute(p, i), i) : 1).toArray(c, i * 3); coat[i * 2] = rough; coat[i * 2 + 1] = metal; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('coat', new T.BufferAttribute(coat, 2)); g.setAttribute('shade', new T.BufferAttribute(new Uint8Array(p.count).fill(255), 1, true));
    (this.pieces.get(joint) ?? this.pieces.set(joint, []).get(joint)!).push(g); return this;
  }
  /** A point over the skin: height along the limb, angle from the front towards the right, then how far off. */
  over(joint: Joint, y: number, a: number, off = 0, centre: readonly [x: number, z: number] = [0, 0]) {
    const from = V(centre[0], y, centre[1]), dir = V(Math.sin(a), 0, -Math.cos(a));
    return from.addScaledVector(dir, this.clays[joint]!.cast(from, dir, .34) + off);
  }
  /** Any sheet with a face, a back and a worn rim. `at(s,t,lift)` runs over the unit square. */
  sheet(joint: Joint, at: (s: number, t: number, lift: number) => T.Vector3, stuff: Stuff, o: {thick?: number; rows?: number; cols?: number; ribs?: number; rim?: number} = {}) {
    const {thick = .007, rows = 8, cols = 14, ribs = 0} = o, n = cols + 1, face = (lift: number) => { const p: number[] = []; for (let i = 0; i <= rows; i++) for (let j = 0; j < n; j++) p.push(...at(i / rows, j / cols, lift).toArray()); return p; };
    const outer = face(thick), inner = face(0), p = [...outer, ...inner], index: number[] = [], m = n * (rows + 1);
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; index.push(a, b, c, b, d, c, m + a, m + c, m + b, m + b, m + c, m + d); }
    const edge: number[] = []; for (let j = 0; j < cols; j++) edge.push(j); for (let i = 0; i < rows; i++) edge.push(i * n + cols); for (let j = cols; j > 0; j--) edge.push(rows * n + j); for (let i = rows; i > 0; i--) edge.push(i * n);
    edge.forEach((a, k) => { const b = edge[(k + 1) % edge.length]; index.push(a, m + a, b, b, m + a, m + b); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(index);
    // Which way is out: away from the back face.
    let sum = 0; const [a, b, c, w] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    for (let k = 0; k < rows * cols * 12; k += 12) { const [x, y, z] = index.slice(k, k + 3); a.fromArray(p, x * 3); b.fromArray(p, y * 3); c.fromArray(p, z * 3); w.fromArray(p, (x + m) * 3); sum += b.sub(a).cross(c.sub(a)).dot(a.sub(w)); }
    if (sum < 0) for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
    g.setIndex(index); g.computeVertexNormals();
    return this.add(joint, g, stuff, (_v, i) => { if (i >= m) return .4; const s = Math.floor(i / n) / rows, t = i % n / cols, e = Math.min(s, 1 - s, t * 1.4, (1 - t) * 1.4); return (e < .02 ? 1 + (o.rim ?? .75) : e < .12 ? .62 : .86 + .16 * Math.sin(i * 12.9898) ** 2) * (ribs ? .78 + .34 * Math.sin(s * ribs * TAU) ** 2 : 1); });
  }
  /** A plate beaten on a limb between two heights and two angles. */
  plate(joint: Joint, o: {y: readonly [number, number]; a: readonly [number, number]; off?: number; /** Swells away from the skin in the middle. */ dome?: number; /** Narrows at the bottom, 0 to 1. */ point?: number; /** Flares at its lower edge. */ flare?: number; thick?: number; rows?: number; cols?: number; ribs?: number; rib?: number; centre?: readonly [number, number]; wave?: number}, stuff: Stuff) {
    const mid = (o.a[0] + o.a[1]) / 2, half = (o.a[1] - o.a[0]) / 2;
    return this.sheet(joint, (s, t, lift) => {
      const q = 2 * t - 1, y = lerp(o.y[0], o.y[1], s) - (o.wave ?? 0) * Math.cos(q * PI / 2) * s, w = half * (1 - (o.point ?? 0) * s ** 1.6), a = mid + q * w;
      return this.over(joint, y, a, (o.off ?? .006) + lift + (o.dome ?? 0) * Math.cos(q * PI / 2) * Math.sin(PI * (.15 + .7 * s)) + (o.flare ?? 0) * s * s + (o.rib ?? 0) * Math.abs(Math.sin(s * (o.ribs ?? 0) * PI)), o.centre);
    }, stuff[2] > .25 ? [stuff[0], stuff[1] + 1, stuff[2]] : stuff, {thick: o.thick, rows: o.rows ?? (o.ribs ? o.ribs * 4 : 8), cols: o.cols, ribs: 0});
  }
  /** Overlapping scales down a limb. */
  scales(joint: Joint, n: number, o: Parameters<Forge['plate']>[1], stuff: Stuff) {
    const [y0, y1] = o.y, h = (y1 - y0) / n;
    for (let k = 0; k < n; k++) this.plate(joint, {...o, y: [y0 + h * k, y0 + h * (k + 1.35)], off: (o.off ?? .006) + .002 * (n - k), flare: (o.flare ?? 0) + .008}, stuff);
    return this;
  }
  /** Straps and belts: a ribbon over the skin through these points, closed or not. */
  strap(joint: Joint, points: readonly (readonly [y: number, a: number])[], width: number, stuff: Stuff, o: {off?: number; closed?: boolean; steps?: number; centre?: readonly [number, number]; thick?: number} = {}) {
    const n = points.length, at = (t: number) => { const x = t * (n - 1), k = Math.min(n - 2, Math.floor(x)), f = x - k; return [lerp(points[k][0], points[k + 1][0], f), lerp(points[k][1], points[k + 1][1], f)]; };
    return this.sheet(joint, (s, t, lift) => { const [y, a] = at(t); return this.over(joint, y + (s - .5) * width, a, (o.off ?? .004) + lift, o.centre); }, stuff, {rows: 2, cols: o.steps ?? 28, thick: o.thick ?? .005, rim: .15});
  }
  belt(joint: Joint, y: number, width: number, stuff: Stuff, off = .006, centre?: readonly [number, number]) { return this.strap(joint, [[y, 0], [y, TAU / 2], [y, TAU]], width, stuff, {off, centre, steps: 36}); }
  /** Points, rivets, claws. */
  spike(joint: Joint, at: T.Vector3, dir: T.Vector3, r: number, long: number, stuff: Stuff, bend = 0) {
    const g = new T.ConeGeometry(r, long, 8, 5).translate(0, long * .46, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / long; p.setZ(i, p.getZ(i) + bend * long * t * t); }
    g.computeVertexNormals(); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize())).translate(at.x, at.y, at.z); return this.add(joint, g, stuff);
  }
  stud(joint: Joint, at: T.Vector3, r: number, stuff: Stuff) { return this.add(joint, new T.SphereGeometry(r, 8, 6).translate(at.x, at.y, at.z), stuff); }
  block(joint: Joint, at: XYZ, size: XYZ, stuff: Stuff, turn: XYZ = [0, 0, 0], round = .3) {
    // A box whose corners are eased, so that it catches the light like a casting.
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.getAttribute('position'), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const l = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)), q = v.clone().normalize().multiplyScalar(l * 1.25); v.lerp(q, round * .5); p.setXYZ(i, v.x * size[0], v.y * size[1], v.z * size[2]); }
    g.computeVertexNormals(); g.applyMatrix4(new T.Matrix4().compose(V(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), V(1, 1, 1))); return this.add(joint, g, stuff);
  }
  cord(joint: Joint, points: readonly T.Vector3[], r: number, stuff: Stuff, segments = 18) { return this.add(joint, new T.TubeGeometry(new T.CatmullRomCurve3([...points]), segments, r, 6), stuff); }
  /** A free casting: masks, skulls, bones. */
  cast(joint: Joint, volumes: readonly Volume[], stuffs: Stuff | Record<number, Stuff>, cell: number, box: T.Box3, relief?: (x: number, y: number, z: number) => number, place?: T.Matrix4) {
    const clay = new Sculpture().add(volumes), g = clay.skin(cell, box, relief), p = g.getAttribute('position'), n = g.getAttribute('normal'), c = new Float32Array(p.count * 3), coat = new Float32Array(p.count * 2), k = new T.Color(), plain = Array.isArray(stuffs);
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; clay.sample(x, y, z); const s = plain ? stuffs as unknown as Stuff : (stuffs as Record<number, Stuff>)[clay.tag] ?? (stuffs as Record<number, Stuff>)[0];
      // Hollows keep their dirt, ridges are rubbed bright.
      const e = .009, curve = clay.distance(x + n.getX(i) * e, y + n.getY(i) * e, z + n.getZ(i) * e) - e, wide = (clay.distance(x + e, y, z) + clay.distance(x - e, y, z) + clay.distance(x, y + e, z) + clay.distance(x, y - e, z) + clay.distance(x, y, z + e) + clay.distance(x, y, z - e)) / 6;
      k.set(s[0]).multiplyScalar(T.MathUtils.clamp(.92 + 260 * wide * .35 + Math.min(0, curve) * 90, .3, 1.55)).toArray(c, i * 3); coat[i * 2] = s[1]; coat[i * 2 + 1] = s[2];
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('coat', new T.BufferAttribute(coat, 2)); g.setAttribute('shade', new T.BufferAttribute(clay.hollows(g, .06), 1, true)); if (place) g.applyMatrix4(place);
    (this.pieces.get(joint) ?? this.pieces.set(joint, []).get(joint)!).push(g); return this;
  }
  build() { const out = new Map<Joint, T.BufferGeometry>(); for (const [j, list] of this.pieces) { out.set(j, mergeGeometries(list)!); for (const g of list) g.dispose(); } return out; }
}

/** One finish for metal, leather and bone: the vertex says which. Pitted, scratched, never clean. */
export function gearMaterial() {
  const m = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide});
  const wear=m.userData.shellWear={value:0},alloy=m.userData.alloy={value:new T.Vector4(1,1,1,0)};
  m.onBeforeCompile = shader => {
    shader.uniforms.mMap = {value: matterTexture()};
    shader.uniforms.shellWear=wear;shader.uniforms.fittedAlloy=alloy;
    shader.vertexShader = 'attribute vec2 coat;attribute float shade;varying vec2 gCoat;varying vec3 gPos,gNor;varying float gShade;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngCoat=coat;gPos=position;gNor=normal;gShade=shade;');
    shader.fragmentShader = `uniform float shellWear;uniform vec4 fittedAlloy;varying vec2 gCoat;varying vec3 gPos,gNor;varying float gShade;float gHigh=0.,gCave,gPolish;${MATTER_GLSL}
      float gHash(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      vec2 gCells(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),q=i+g,r=g+vec3(gHash(q),gHash(q+37.),gHash(q+71.))*.8+.1-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}
      float gNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gHash(i),gHash(i+vec3(1,0,0)),f.x),mix(gHash(i+vec3(0,1,0)),gHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(gHash(i+vec3(0,0,1)),gHash(i+vec3(1,0,1)),f.x),mix(gHash(i+vec3(0,1,1)),gHash(i+vec3(1,1,1)),f.x),f.y),f.z);}\n` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        {// Metal, bone or leather: how much it shines and how rough it is say which.
        float metal=smoothstep(.12,.3,gCoat.y),dull=fract(gCoat.x),pale=dot(diffuseColor.rgb,vec3(.33)),skel=(1.-metal)*smoothstep(.16,.3,pale)*step(diffuseColor.b*1.05,diffuseColor.r)*step(diffuseColor.r,diffuseColor.b*2.6),lay=metal>.5?2.:skel>.5?4.:3.;
        vec4 g=mLook(gPos,normalize(gNor),lay,lay>3.5?9.:lay>2.5?8.:6.,lay>2.5?.7:.5);gCave=mix(1.,smoothstep(.3,.74,g.z),.85);gPolish=g.w-.5;
        float a=gNoise(gPos*13.),b=gNoise(gPos*47.),grime=smoothstep(.42,.75,a*.55+b*.25+(1.-gShade)*.75);
        // Carved like a shell: rows of scales cut into the plate, worn smooth on the crests.
        float wide=length(fwidth(gPos)),far=1.-smoothstep(.002,.007,wide);vec2 s=far*step(1.,gCoat.x)>0.?gCells(gPos*vec3(64.,34.,64.)):vec2(0.,1.);float groove=(1.-smoothstep(.0,.13,s.y-s.x))*smoothstep(.42,.75,gNoise(gPos*11.))*far;gHigh=-groove*.0009;
        diffuseColor.rgb=mix(diffuseColor.rgb,fittedAlloy.rgb*(.25+.8*pale),fittedAlloy.a*metal);
        diffuseColor.rgb*=(.5+.56*gCave)*(.86+.3*b)*(1.-.42*groove);
        // Soot and dried mud settle in the hollows of a plate; its edges are rubbed bright.
        vec3 dirt=mix(vec3(.055,.045,.036),vec3(.15,.1,.06),b);diffuseColor.rgb=mix(diffuseColor.rgb,dirt,grime*mix(.35,.62,metal));gPolish+=grime*.5;
        diffuseColor.rgb+=metal*(1.-grime)*smoothstep(.93,1.,gShade)*smoothstep(.5,.8,a)*.05;
        // A deep diagonal score, then its branches. Coordinates are in the
        // forged shell so they follow the same piece to the ground and back.
        if(shellWear>0.){
          vec2 uv=gPos.xy-vec2(.042,.13);
          float t=uv.x+.58*uv.y+.009*(b-.5)+.004*sin(99.*uv.y);
          float d=min(abs(t),abs(uv.y+.017-.53*t+.008*(b-.5))+.003*(1.-shellWear));
          float edge=1.-smoothstep(.12*shellWear,.16*shellWear+.012,length(uv));
          float lip=1.-smoothstep(.0008,.003+.002*shellWear+wide,d);
          float cut=(1.-smoothstep(.0003,.0013+.001*shellWear+wide,d))*edge;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.44,.33),edge*lip*.65)*(1.-.91*cut);
          diffuseColor.rgb*=1.-.34*shellWear*grime;
          gHigh+=.001*lip*edge-.0025*cut;gPolish+=.7*cut;
        }}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(fract(gCoat.x)+gPolish*.55+(1.-gCave)*.2,.1,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gCoat.y*(1.-.45*(1.-gCave));')
      .replace('#include <emissivemap_fragment>', sheen('metalnessFactor*1.35', 1.2, 'gShade*gCave'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=mTilt(gPos,vViewPosition,normal,vec2(dFdx(gHigh),dFdy(gHigh)));`)
      .replace('#include <aomap_fragment>', matterShade('gShade*mix(1.,gCave,.5)'));
  };
  m.customProgramCacheKey = () => 'yautja-gear';
  return m;
}
