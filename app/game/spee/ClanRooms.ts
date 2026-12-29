import * as T from 'three';
import {Vivarium} from './Vivarium';
import {inVivarium} from './vivariumPlan';
import {Panels} from './Panels';
import {ClanWorkshop} from './ClanWorkshop';
import type {Watch} from './clanWatch';
import {clanDeck, clanPillars, gateOpening} from './clanDeck';
import {clanDress} from './clanLight';
import {RELIEF, carvedNormals, carvedPanel} from './clanRelief';
import {Slim} from './Slim';
import {hold, yautja} from './yautjaHunter';

const {gate, spine, trophies: R, west, bridge: B, south, hall: H} = clanDeck;
const {sin, cos, PI} = Math, TAU = 2 * PI;
type XYZ = [number, number, number];
const cream = 0xc79a63, bronze = 0x7a4a22, umber = 0x2b160b, soot = 0x100a07, slate = 0x39464a, black = 0x0c1012, bone = 0xb9b7a4;
/** Fixed sample, the same on every visit. */
const chance = (n: number) => { const s = sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const placed = (g: T.BufferGeometry, x: number, y: number, z: number, turn = 0) => g.rotateY(turn).translate(x, y, z);
const cloth = (name: string, geometry: T.BufferGeometry, material: T.Material) => Object.assign(new T.Mesh(geometry, material), {name});

function carving() {
  const {w, h} = RELIEF, height = carvedPanel(), color = new Uint8Array(w * h * 4), low = new T.Color(0x0d0502), mid = new T.Color(0x6a2f0e), high = new T.Color(0xd99342), c = new T.Color();
  for (let i = 0; i < w * h; i++) {
    const v = height[i], x = i % w, y = i / w | 0, rust = .5 + .5 * sin(x * .031 + 2 * sin(y * .023)) * cos(y * .037 + x * .011);
    if (v < .4) c.copy(low).lerp(mid, v / .4); else c.copy(mid).lerp(high, (v - .4) / .6);
    c.offsetHSL((rust - .5) * .025, 0, (rust - .5) * .05).convertLinearToSRGB();
    color.set([255 * c.r, 255 * c.g, 255 * c.b, 255], i * 4);
  }
  const make = (data: Uint8Array, srgb: boolean) => {
    const t = new T.DataTexture(data, w, h);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true; return t;
  };
  return {height, map: make(color, true), normal: make(carvedNormals(height), false)};
}
type Carving = ReturnType<typeof carving>;

/** One set piece of the wall: 2.7 m wide, carved for real, facing +z. Row 0 of the drawing is its top. */
function setPiece(height: Float32Array, wide: number, high: number, deep: number) {
  const g = new T.PlaneGeometry(wide, high, 60, 76), p = g.attributes.position, uv = g.attributes.uv, {w, h} = RELIEF;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i);
    p.setZ(i, height[Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w))] * deep);
    uv.setY(i, v);
  }
  g.computeVertexNormals();
  return g;
}
/** A revolved shell seen from inside. */
function shell(profile: [number, number][], turns: number, from = 0, sweep = TAU, cut = 96, rise = 1) {
  const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), cut, from, sweep), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * turns, uv.getY(i) * rise);
  return g;
}

/** The ember dome: a dark hub, twelve thin spokes, and pale petals eaten away from the rim. */
function emberDome() {
  const n = 512, data = new Uint8Array(n * n * 4), c = new T.Color(), ember = new T.Color(0xc23c12), dark = new T.Color(0x1d0703), petal = new T.Color(0xc79c5e);
  const cell = (x: number, y: number) => chance((x & 127) + (y & 127) * 157), noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), a = smooth(0, 1, x - i), b = smooth(0, 1, y - j);
    return (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x + .5) / n * 2 - 1, dy = (y + .5) / n * 2 - 1, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) / TAU + 1) % 1 * 12, k = Math.floor(a), f = a - k;
    // Each petal keeps its own height; its lobe is round, sometimes notched.
    const tall = .1 + .34 * chance(k + 40), lobe = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)) * (.82 + .3 * sin(f * 9 + k * 2));
    const edge = 1 - tall * (.45 + .55 * lobe) + .03 * (noise(dx * 14 + 50, dy * 14 + 50) - .5);
    const spots = noise(dx * 17 + 40, dy * 17 + 40) * .4 + noise(dx * 46 + 70, dy * 46 + 70) * .6;
    c.copy(dark).lerp(ember, smooth(.36, .8, spots) * (.35 + .5 * smooth(.1, .8, r)));
    if (r > edge) c.copy(petal).multiplyScalar(.72 + .4 * noise(dx * 19 + 90, dy * 19 + 90) - .5 * smooth(.015, 0, r - edge));
    const spoke = Math.min(f, 1 - f) / 12 * TAU * r;
    if (spoke < .009 || r < .13) c.multiplyScalar(.12);
    c.convertLinearToSRGB(); data.set([255 * c.r, 255 * c.g, 255 * c.b, 255].map(v => Math.min(255, v)), (y * n + x) * 4);
  }
  const t = new T.DataTexture(data, n, n); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  return t;
}

/** Slow sheets of mist, denser near the deck. */
function mist(shape: T.BufferGeometry, tone: number, clock: {value: number}, strength: number, scale: number) {
  return new T.Mesh(shape, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {clock, tone: {value: new T.Color(tone)}, strength: {value: strength}, scale: {value: scale}},
    vertexShader: 'attribute float edge;varying float rim;varying vec3 p;void main(){rim=edge;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float clock,strength,scale;uniform vec3 tone;varying float rim;varying vec3 p;
      float h(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*4371.5);}
      float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 q=p.xz*scale+vec2(p.y*3.1,p.y*5.3);
        float f=n(q+vec2(clock*.05,clock*.03))*.6+n(q*2.3-vec2(clock*.07,0.))*.4;
        float near=smoothstep(.25,2.2,distance(cameraPosition,p));
        gl_FragColor=vec4(tone*(.7+.6*f),strength*smoothstep(.15,.8,f)*rim*near);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}
const disc = (r: number, y: number, x: number, z: number) => {
  const g = new T.RingGeometry(.01, r, 48, 3).rotateX(-PI / 2), p = g.attributes.position;
  g.setAttribute('edge', new T.Float32BufferAttribute(Array.from({length: p.count}, (_, i) => 1 - smooth(.72, 1, Math.hypot(p.getX(i), p.getZ(i)) / r)), 1));
  return g.translate(x, y, z);
};

/** A doorway of stacked pale blocks, uneven like a spine. Local frame: opening faces +z. */
function vertebrae(b: Panels, half: number, high: number, at: (p: XYZ) => XYZ, turn: number, seed: number) {
  const path: [number, number][] = [], lean = .5;
  for (let i = 0; i <= 7; i++) path.push([-half - lean * (1 - i / 7) * .5, high * .72 * i / 7]);
  for (let i = 1; i < 8; i++) { const a = PI * i / 8; path.push([-half * cos(a), high * (.72 + .28 * sin(a))]); }
  for (let i = 7; i >= 0; i--) path.push([half + lean * (1 - i / 7) * .5, high * .72 * i / 7]);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], l = Math.hypot(bx - ax, by - ay), roll = Math.atan2(by - ay, bx - ax), r = chance(seed + i), thin = r < .3;
    const parts = thin ? 4 : 1;
    for (let k = 0; k < parts; k++) {
      const t = (k + .5) / parts, wide = .34 + .2 * chance(seed + i * 3 + k), g = new T.CylinderGeometry(wide * .5, wide * .62, l / parts * .94, 7, 1);
      g.scale(1, 1, 1.5).rotateZ(roll - PI / 2).rotateY(turn);
      const [x, y, z] = at([ax + (bx - ax) * t, ay + (by - ay) * t, 0]);
      b.add(g, thin ? 0x9b6a3a : r > .8 ? 0xd9b27c : cream, x, y, z);
    }
  }
}

function trophyRoom(carved: Carving, clock: {value: number}) {
  const root = new T.Group(), wall = 13.35, high = 4.5;
  root.name = 'clan-trophies';
  const relief = clanDress(new T.MeshStandardMaterial({map: carved.map, normalMap: carved.normal, normalScale: new T.Vector2(1.5, 1.5), roughness: .46, metalness: .22, side: T.DoubleSide}));
  const matter = clanDress(new T.MeshStandardMaterial({vertexColors: true, roughness: .55, metalness: .12, side: T.DoubleSide}));
  // The same carved set piece all around, parted by dark posts, as the film built it.
  const count = 28, spots: number[] = [], b = new Panels();
  const open = (a: number, at: number, half: number) => Math.abs(Math.atan2(sin(a - at), cos(a - at))) < half;
  const free = (a: number) => !open(a, PI, .19) && !open(a, 0, .19) && !open(a, -PI / 2, .19) && !open(a, PI / 2, .47);
  for (let i = 0; i < count; i++) {
    const a = (i + .5) / count * TAU, post = i / count * TAU;
    if (free(a)) spots.push(a);
    if (free(post) || free(post + .06) || free(post - .06)) {
      const x = R.x + (wall - .12) * sin(post), z = R.z + (wall - .12) * cos(post);
      for (let k = 0; k < 9; k++) b.add(new T.CylinderGeometry(.24 + .07 * (k % 2), .27 + .07 * (k % 2), .54, 8).scale(1, 1, 1.3).rotateY(post), k % 2 ? umber : soot, x, .27 + k * .54, z);
    }
  }
  const pieces = new T.InstancedMesh(setPiece(carved.height, 2.74, high + .1, .3), relief, spots.length), d = new T.Object3D();
  spots.forEach((a, i) => { d.position.set(R.x + (wall + .18) * sin(a), high / 2, R.z + (wall + .18) * cos(a)); d.rotation.set(0, a + PI, 0); d.updateMatrix(); pieces.setMatrixAt(i, d.matrix); });
  pieces.name = 'carved-wall'; root.add(pieces);
  // The vault over the walk, carved too, and the shadowed lintels over the openings.
  const vault = shell([[wall + .1, high - .1], [wall - .35, 5.35], [12.1, 6.25], [10.7, 6.95], [9.35, 7.2]], 20, 0, TAU, 120, .72);
  root.add(cloth('vault', vault.translate(R.x, 0, R.z), relief));
  for (const a of [0, PI, -PI / 2]) root.add(cloth('lintel', placed(shell([[wall + .02, 3.75], [wall + .02, high + .1]], .8, a - .2, .4, 8, .3), R.x, 0, R.z), relief));
  // The great collar: hooded shells with four slats each, a beaded lip, then the beam that carries the dome.
  const beads = 108;
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * TAU, put = (g: T.BufferGeometry, color: number, r: number, y: number) => b.add(g.rotateY(a), color, R.x + r * sin(a), y, R.z + r * cos(a));
    put(new T.TorusGeometry(.5, .11, 6, 12, PI).scale(1.1, 1.15, 1.6).rotateX(.62), cream, 9.1, 6.15);
    put(new T.BoxGeometry(1.34, .16, .34).rotateX(.62), bronze, 8.78, 5.72);
    put(new T.SphereGeometry(.52, 10, 6, 0, TAU, 0, PI / 2).scale(1.02, .5, 1).rotateX(.62 - PI / 2), umber, 9.3, 6.2);
    for (let k = 0; k < 4; k++) put(new T.BoxGeometry(.82 - .1 * Math.max(0, k - 1), .045, .12).rotateX(.62), 0xd2a25f, 8.98 + k * .045, 5.94 + k * .14);
    put(new T.CylinderGeometry(.1, .2, 1.25, 6).rotateX(.55), 0x54301a, 9.02, 6.2);
  }
  for (let i = 0; i < beads; i++) { const a = i / beads * TAU; b.add(new T.SphereGeometry(.155, 7, 5).scale(1, 1.25, 1), i % 3 ? 0x5d351a : bronze, R.x + 8.52 * sin(a), 5.5, R.z + 8.52 * cos(a)); }
  const beam = shell([[9.4, 7.2], [9.62, 6.5], [8.86, 5.62], [8.35, 5.42], [8.2, 4.92], [7.15, 4.72], [6.62, 4.98], [6.6, 5.42]], 1);
  beam.deleteAttribute('uv'); b.add(beam, 0x1c0f09, R.x, 0, R.z);
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; b.add(new T.BoxGeometry(.3, .5, .1).rotateX(-.3).rotateY(a), 0x351c0f, R.x + 8.3 * sin(a), 5.16, R.z + 8.3 * cos(a)); }
  // Six leaning pillars, wide in the foot, carrying the beam.
  for (const [i, p] of clanPillars.entries()) {
    const g = new T.LatheGeometry([[1.22, 0], [1.2, .28], [1.02, .55], [1.06, .9], [.86, 1.5], [.72, 2.3], [.68, 3.1], [.8, 3.9], [1.1, 4.5], [1.35, 4.86]].map(([r, y]) => new T.Vector2(r, y)), 14);
    const v = g.attributes.position;
    for (let k = 0; k < v.count; k++) { const a = Math.atan2(v.getX(k), v.getZ(k)), f = 1 + .07 * sin(a * 7) + .04 * sin(v.getY(k) * 9 + a * 2); v.setX(k, v.getX(k) * f); v.setZ(k, v.getZ(k) * f); }
    g.computeVertexNormals(); g.deleteAttribute('uv'); b.add(g, i % 2 ? 0x23120a : 0x2a160c, p.x, 0, p.z);
    for (let k = 0; k < 6; k++) b.add(new T.TorusGeometry(.76 - .02 * Math.abs(k - 3), .055, 5, 14).rotateX(PI / 2), 0x4a2913, p.x, 1.7 + k * .34, p.z);
  }
  // Pale doorways towards the hangar, the hall and the bridge.
  vertebrae(b, 1.95, 3.95, ([x, y, z]) => [x, y, R.z - wall + .15 + z], 0, 3);
  vertebrae(b, 1.95, 3.95, ([x, y, z]) => [x, y, R.z + wall - .15 + z], 0, 27);
  vertebrae(b, 1.95, 3.95, ([x, y, z]) => [R.x - wall + .15 + z, y, R.z + x], PI / 2, 61);
  // The floor: worn plates in rings.
  for (let r = 0; r < 6; r++) b.add(new T.RingGeometry(r * 2.3, r * 2.3 + 2.24, 72).rotateX(-PI / 2), r % 2 ? 0x1f120b : 0x261710, R.x, .004, R.z);
  b.add(new T.CircleGeometry(wall + .6, 72).rotateX(-PI / 2), 0x140b07, R.x, -.03, R.z);
  // Dark masonry between each doorway and the carved wall.
  const jamb = (to: (across: number, out: number) => [number, number], turned: boolean) => {
    for (const [across, wide, y, tall] of [[-2.6, 1.7, 2.35, 4.7], [2.6, 1.7, 2.35, 4.7], [0, 5, 4.3, 1.1]]) { const [x, z] = to(across, wall + .12); b.box(soot, x, y, z, turned ? .5 : wide, tall, turned ? wide : .5); }
  };
  jamb((a, o) => [R.x + a, R.z - o], false); jamb((a, o) => [R.x + a, R.z + o], false); jamb((a, o) => [R.x - o, R.z + a], true);
  alcove(b);
  const solid = b.build('clan-trophies-matter'), mesh = solid.children[0] as T.Mesh; (mesh.material as T.Material).dispose(); mesh.material = matter; root.add(solid);
  const niche = new T.InstancedMesh(setPiece(carved.height, 3.5, 4.6, .3), clanDress(new T.MeshStandardMaterial({map: carved.map, normalMap: carved.normal, color: 0x7f7bb0, roughness: .6, metalness: .1})), 5);
  const {wall: back, half} = R.alcove;
  [[back + .3, 43, -PI / 2], [back + .3, 39.5, -PI / 2], [back + .3, 46.5, -PI / 2], [14.6, R.z - half - .4, 0], [14.6, R.z + half + .4, PI]].forEach(([x, z, a], i) => { d.position.set(x, 2.3, z); d.rotation.set(0, a, 0); d.updateMatrix(); niche.setMatrixAt(i, d.matrix); });
  niche.name = 'alcove-wall'; root.add(niche);
  const ember = emberDome(), dome = new T.MeshStandardMaterial({map: ember, emissiveMap: ember, emissive: 0xffffff, emissiveIntensity: .42, roughness: .8});
  root.add(cloth('ember-dome', new T.CircleGeometry(6.66, 72).rotateX(PI / 2).translate(R.x, 5.35, R.z), clanDress(dome)));
  for (const [i, y] of [.16, .42, .72, 1.05].entries()) root.add(mist(disc(12.6, y, R.x, R.z), 0x7a3211, clock, .34 - .05 * i, .34));
  for (const y of [.22, .62]) root.add(mist(disc(4.6, y, 14.2, R.z), 0x6d5aa6, clock, .4, .5));
  return {root, ember};
}

/** The niche of the great prizes: what the clan took, never what the hunter did. */
function alcove(b: Panels) {
  const {wall, half} = R.alcove, put = (g: T.BufferGeometry, color: number, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) => b.add(g.scale(sx, sy, sz), color, x, y, z);
  b.box(0x2c2530, (12 + wall) / 2 + 1, 4.95, R.z, wall - 10, .5, half * 2 + 1);
  b.box(0x1d1720, 14.6, -.05, R.z, 6.6, .1, half * 2 + .4);
  for (const s of [-1, 1]) b.box(0x1a1520, 14.6, 2.4, R.z + s * (half + .55), 7.4, 5, .2);
  b.box(0x1a1520, wall + .55, 2.4, R.z, .2, 5, half * 2 + 1.2);
  b.box(0x3b3340, wall - .8, .4, R.z, 1.5, .8, half * 2);
  for (let i = 0; i < 9; i++) b.box(0x564a59, wall - 1.58, .4, R.z - half + .6 + i * 1.15, .1, .8, .2);
  // A man's skull upon his own spine.
  const head = (x: number, y: number, z: number, s: number) => {
    put(new T.SphereGeometry(.13, 14, 10), bone, x + .02 * s, y, z, s, 1.05 * s, .86 * s);
    put(new T.BoxGeometry(.1, .1, .12), 0xa9a48f, x - .09 * s, y - .12 * s, z, s);
    for (const k of [-1, 1]) put(new T.SphereGeometry(.036, 8, 6), 0x0c090c, x - .115 * s, y - .02 * s, z + k * .05 * s, s);
    put(new T.ConeGeometry(.022, .05, 4), 0x0c090c, x - .13 * s, y - .075 * s, z, s);
    for (let k = -2; k <= 2; k++) put(new T.BoxGeometry(.012, .03, .016), 0xd9d5c0, x - .142 * s, y - .145 * s, z + k * .02 * s, s);
  };
  const spineOf = (x: number, y: number, z: number, n: number, s: number) => {
    for (let i = 0; i < n; i++) { const w = s * (1 - .25 * i / n); put(new T.CylinderGeometry(.045, .05, .05, 8), bone, x + .03 * sin(i * .5), y - i * .072 * s, z, w); put(new T.BoxGeometry(.05, .018, .2), 0xa6a28e, x + .03 * sin(i * .5), y - i * .072 * s, z, w); }
  };
  head(wall - .7, 2.35, 41.7, 1); spineOf(wall - .68, 2.14, 41.7, 15, 1); b.box(0x4b4150, wall - .45, 1.7, 41.7, .1, 2.2, .1);
  // A rib cage hung beside it.
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.add(new T.TorusGeometry(.2 + .012 * Math.min(i, 5), .016, 5, 10, PI * .86).rotateX(PI / 2).rotateY(s > 0 ? .2 : PI - .2 + PI * .14).scale(.8, 1, 1), bone, wall - .6, 2.5 - i * .085, 40.35 + s * .02);
  spineOf(wall - .45, 2.6, 40.35, 12, 1);
  // The long smooth dome with its second jaw: the prey that every clan respects most.
  const dome = new T.SphereGeometry(1, 26, 16), v = dome.attributes.position;
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), t = (x + 1) / 2; v.setXYZ(i, x * .62, v.getY(i) * (.17 + .05 * sin(t * PI)) + .2 * t * t, v.getZ(i) * (.15 + .05 * sin(t * PI))); }
  dome.computeVertexNormals(); put(dome, 0x8f8a78, wall - .95, 1.75, 43, 1);
  put(new T.BoxGeometry(.3, .07, .17), 0x7d7866, wall - 1.4, 1.5, 43);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { put(new T.ConeGeometry(.012, .075, 5).rotateX(PI), 0xe2dfcf, wall - 1.52 + i * .035, 1.57, 43 + s * (.05 + i * .006)); put(new T.ConeGeometry(.011, .06, 5), 0xe2dfcf, wall - 1.52 + i * .035, 1.54, 43 + s * (.045 + i * .006)); }
  b.box(0x4b4150, wall - .6, 1.2, 43, .16, .85, .16);
  // A tall jaw of plates, taken from something that was larger than a ship's door.
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const y = 3.4 - i * .27, w = .36 - .014 * i;
    b.beam(i % 2 ? 0xb0ab97 : bone, [wall - .55, y, 45.2], [wall - .8, y + .16, 45.2 + s * w], .1);
    put(new T.ConeGeometry(.045, .32, 6).rotateZ(PI / 2 + .3), 0xd8d4c1, wall - 1.02, y + .12, 45.2 + s * w * .8);
  }
  b.box(0x9a9582, wall - .5, 2.2, 45.2, .2, 2.7, .22);
  // Horned heads on the side walls.
  for (const [n, s] of [[0, -1], [1, 1]] as const) for (let i = 0; i < 2; i++) {
    const x = 13.6 + i * 1.7, z = R.z + s * (half - .25), y = 2.2 + .5 * ((i + n) % 2);
    put(new T.SphereGeometry(.2, 12, 9), bone, x, y, z, 1, .9, 1.35); put(new T.ConeGeometry(.15, .5, 8).rotateX(-s * PI / 2), 0xaaa590, x, y - .08, z - s * .38);
    for (const k of [-1, 1]) { put(new T.SphereGeometry(.05, 7, 5), 0x0c090c, x + k * .12, y + .02, z - s * .2); for (let j = 0; j < 5; j++) b.beam(0x857d68, [x + k * (.16 + .09 * j), y + .1 + .1 * j - .012 * j * j, z], [x + k * (.25 + .09 * j), y + .2 + .1 * j - .012 * (j + 1) ** 2, z - s * .03 * j], .09 - .013 * j); }
  }
}

/** Corridor ribs: curved frames, slats between them, one low line of light. */
function corridor(b: Panels, length: number, half: number, high: number, at: (x: number, y: number, z: number) => XYZ, tones: {rib: number; skin: number; line: number}) {
  const beam = (c: number, p: XYZ, q: XYZ, w: number, lit = false) => b.beam(c, at(...p), at(...q), w, lit), n = Math.round(length / 1.25);
  const ring = (z: number, grow: number): XYZ[] => Array.from({length: 11}, (_, i) => { const a = PI * (i / 10), s = sin(a); return [-(half + grow) * cos(a) * (1 + .1 * s), .02 + (high + grow) * Math.pow(s, .72), z]; });
  // A closed dark skin behind the slats.
  const back = [ring(0, .34), ring(length, .34)], skin: number[] = [];
  for (let k = 1; k < 11; k++) for (const [e, j] of [[0, k - 1], [1, k - 1], [1, k], [0, k - 1], [1, k], [0, k]]) skin.push(...at(...back[e][j]));
  const hide = new T.BufferGeometry(); hide.setAttribute('position', new T.Float32BufferAttribute(skin, 3)); hide.computeVertexNormals(); b.add(hide, 0x0d0a09, 0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const z = i / n * length, r = ring(z, .12), q = i < n ? ring(z + length / n, .2) : null, o = ring(z, .2);
    for (let k = 1; k < r.length; k++) { beam(tones.rib, r[k - 1], r[k], .2); if (q) { for (const t of [.25, .5, .75]) { const mix = (a: XYZ, c: XYZ): XYZ => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2]]; beam(k % 2 ? tones.skin : 0x15100d, mix(o[k - 1], o[k]), mix(q[k - 1], q[k]), .19); } beam(tones.skin, o[k], q[k], .16); } }
    if (q) for (const s of [-1, 1]) beam(tones.line, [s * (half - .02), .16, z + .2], [s * (half - .02), .16, z + length / n - .2], .035, true);
  }
}

function bridgeRoom(clock: {value: number}) {
  // Built facing -z around the table, then turned to port.
  const root = new T.Group(), b = new Panels(), beam = (c: number, p: XYZ, q: XYZ, w: number, lit = false) => b.beam(c, p, q, w, lit);
  root.name = 'clan-bridge'; root.position.set(B.table.x, 0, B.table.z); root.rotation.y = PI / 2;
  const aft = B.to - B.table.x, bow = B.from - B.table.x, glass = B.window - B.table.x;
  const oval = (z: number, k = 1) => { const t = (z - glass) / (aft - glass); return {rx: (7.3 + 1.5 * sin(t * PI) + .3 * t) * k, ry: (4.1 + 1.55 * sin(t * PI * .8)) * k, y: .75 + .5 * t}; };
  const ring = (z: number, k: number, n = 40): XYZ[] => { const {rx, ry, y} = oval(z, k); return Array.from({length: n}, (_, i) => { const a = i / n * TAU; return [rx * cos(a), y + ry * sin(a), z]; }); };
  // Frames, and the pleated plates between them.
  const frames = [aft, 5.6, 2.2, -1.4, -5, -8.6, glass + .3];
  frames.forEach((z, i) => {
    const r = ring(z, .99);
    for (let k = 0; k < r.length; k++) beam(i > 4 ? 0x4c5b5f : slate, r[k], r[(k + 1) % r.length], .36);
    const z1 = frames[i + 1]; if (z1 === undefined) return;
    const o = ring(z, 1.035, 120), q = ring(z1, 1.035, 120);
    for (let k = 0; k < 120; k++) if (o[k][1] > -1.6) beam(chance(k * 7 + i * 131) > .82 ? 0x7f9598 : k % 3 ? 0x1b2325 : 0x2a3538, o[k], q[k], .15);
  });
  const skin = new T.CylinderGeometry(1, 1, 1, 40, 14, true).rotateX(PI / 2), sv = skin.attributes.position;
  for (let i = 0; i < sv.count; i++) { const z = glass + (sv.getZ(i) + .5) * (aft - glass), {rx, ry, y} = oval(z, 1.06); sv.setXYZ(i, sv.getX(i) * rx, y + sv.getY(i) * ry, z); }
  skin.computeVertexNormals(); b.add(skin, black, 0, 0, 0);
  // The stern wall, open on the corridor.
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (2.1 + i * .82), {rx, ry, y} = oval(aft), t = Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * ry; if (t > .2) b.box(i % 2 ? 0x1c2426 : 0x2c383b, x, y, aft + .15, .8, t * 2, .3); }
  b.box(0x232c2f, 0, 5, aft + .15, 3.5, 2.4, .3);
  // The stepped keel that hangs from the ceiling towards the window, red underneath.
  for (let i = 0; i < 4; i++) { const z = 3.4 - i * 3.3, {ry, y} = oval(z), r = 1.55 - i * .2; b.add(new T.CylinderGeometry(r, r * .82, 3.1, 14, 1).rotateX(PI / 2).scale(1, .78, 1), i % 2 ? 0x2b2524 : 0x3b302d, 0, y + ry - .42 + .02 * i, z); b.add(new T.SphereGeometry(r * .8, 14, 8).scale(1, .62, .5), 0x6d342c, 0, y + ry - .5, z - 1.5); }
  // The toothed rim of the window.
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * TAU, {rx, ry, y} = oval(glass + .3), p = (k: number, z: number): XYZ => [rx * k * cos(a), y + ry * k * sin(a), z];
    beam(0x1a2023, p(.97, glass + .75), p(.905, glass + .35), .13); beam(0x9fb6bb, p(.965, glass + .95), p(.955, glass + .5), .035); if (!(i % 11)) beam(0x0a0d0e, p(.95, glass + .4), p(.84, glass + .3), .12);
  }
  // The deck: a dark run between two lines of white light that close towards the window.
  const edge = (z: number) => 1.55 + (z - bow) / (aft - bow) * 1.75, half = B.half + .3;
  b.box(0x0a0c0d, 0, -.09, (aft + bow) / 2, half * 2, .16, aft - bow);
  for (let i = 0; i < 6; i++) { const z = bow + 1 + i * 2.75, l = 2.35; for (const s of [-1, 1]) { beam(0xf4fbff, [s * edge(z), .035, z], [s * edge(z + l), .035, z + l], .07, true); beam(0x7f1d1b, [s * (edge(z) - .02), .05, z - .3], [s * (edge(z) - .3), .05, z - .02], .07); beam(0xb32a23, [s * (edge(z) - .3), .05, z - .02], [s * (edge(z) - .32), .05, z + .28], .05); } }
  for (const s of [-1, 1]) beam(0xf4fbff, [s * .12, .035, bow + .55], [s * 1.36, .035, bow + .55], .08, true);
  for (let i = 0; i < 30; i++) for (const s of [-1, 1]) b.box(0x4c5759, s * .75, .012, bow + .22, 1.3 - .001 * i, .02, .012 + .005 * (i % 2));
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) for (let c = 0; c < 2; c++) {
    const z = bow + 1.5 + i * 2.35, x = s * (edge(z) + 1.05 + c * 1.42);
    b.box(0x141a1c, x, .008, z, 1.36, .02, 2.2); for (let k = 0; k < 13; k++) b.box(k % 2 ? 0x53686b : 0x7c9496, x, .02, z - .96 + k * .16, 1.2, .014, .11, true);
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const z = bow + 2.4 + i * 2.8; beam(0x8f9c9c, [s * (.62 + k * .15), .02, z - .5 - k * .07], [s * (.78 + k * .19), .02, z + .6 - k * .05], .085); }
  // Benches of ribs, a red pad at each shoulder, cables falling from the backs.
  for (const [x, z] of B.seats) {
    const at: XYZ = [z - B.table.z, 0, x - B.table.x], turn = Math.atan2(-at[0], -at[2]) , f = (p: XYZ): XYZ => { const v = new T.Vector3(...p).applyAxisAngle(T.Object3D.DEFAULT_UP, turn); return [at[0] + v.x, v.y, at[2] + v.z]; };
    for (let k = -3; k <= 3; k++) { beam(0x2e393c, f([k * .13, .5, -.42]), f([k * .15, 1.55, -.55]), .1); beam(slate, f([k * .15, 1.5, -.55]), f([k * .1, 2.15, -.3]), .08); beam(0x222a2d, f([k * .13, .46, -.4]), f([k * .12, .44, .3]), .1); }
    for (const s of [-1, 1]) { beam(0xff2a22, f([s * .55, 1.1, -.42]), f([s * .56, 1.5, -.46]), .1, true); beam(0x161b1d, f([s * .5, .1, -.3]), f([s * .5, .8, .25]), .16); for (let k = 0; k < 4; k++) beam(0x5b666a, f([s * (.1 + .1 * k), 1.6 - .1 * k, -.62]), f([s * (.3 + .1 * k), .2, -.75 - .06 * k]), .035); }
    beam(0x14191b, f([0, 0, -.1]), f([0, .45, -.1]), .5);
  }
  // The navigation table.
  b.add(new T.CylinderGeometry(1.45, 1.1, .75, 20), 0x171d1f, 0, .375, 0); b.add(new T.TorusGeometry(1.36, .11, 8, 40).rotateX(PI / 2), 0x4d5b5e, 0, .78, 0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; beam(0x323d40, [1.14 * sin(a), .06, 1.14 * cos(a)], [1.42 * sin(a), .72, 1.42 * cos(a)], .09); if (!(i % 5)) beam(0xff2f26, [1.5 * sin(a), .3, 1.5 * cos(a)], [1.53 * sin(a), .66, 1.53 * cos(a)], .09, true); }
  const built = b.build('clan-bridge-matter'), mesh = built.children[0] as T.Mesh; (mesh.material as T.Material).dispose(); mesh.material = clanDress(new T.MeshStandardMaterial({vertexColors: true, roughness: .5, metalness: .35, side: T.DoubleSide})); root.add(built);
  const light = (color: number, opacity: number) => new T.MeshBasicMaterial({color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false});
  root.add(cloth('table-dome', new T.SphereGeometry(1.22, 28, 10, 0, TAU, 0, PI / 2).scale(1, .32, 1).translate(0, .78, 0), light(0xb8e2ff, .85)));
  const holo = new T.Group(); holo.name = 'hologram'; holo.position.y = 1.42;
  // The buried temple, step by step, as the table shows it before a hunt.
  const steps = new Panels(); for (let i = 0; i < 8; i++) steps.box(0xffffff, 0, i * .085, 0, 1.5 - i * .17, .075, 1.5 - i * .17); for (let i = 0; i < 4; i++) { const a = i * PI / 2; steps.beam(0xffffff, [.78 * sin(a), 0, .78 * cos(a)], [.12 * sin(a), .72, .12 * cos(a)], .1); }
  const temple = steps.build('temple'), body = temple.children[0] as T.Mesh; (body.material as T.Material).dispose();
  body.material = new T.ShaderMaterial({uniforms: {clock}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float clock;varying vec3 p,n;void main(){float l=.5+.5*sin(p.y*190.+clock*4.),e=pow(1.-min(1.,min(fract(p.x*6.),fract(p.z*6.))*5.),2.);
      float s=smoothstep(.05,0.,abs(p.y-fract(clock*.22)*.9));gl_FragColor=vec4(mix(vec3(.3,.66,1.),vec3(1.,.16,.1),s),.1+.16*l+.3*e+.5*s+.12*abs(n.y));}`});
  holo.add(temple); root.add(holo);
  const glyphs = new Panels();
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, c = (i + 1) / 3 * TAU, at = (t: number): XYZ => [.36 * (sin(a) + (sin(c) - sin(a)) * t), .7 + .36 * (cos(a) + (cos(c) - cos(a)) * t), 0]; glyphs.beam(0xff3a2c, at(.1), at(.9), .02, true); }
  for (let k = 0; k < 44; k++) { const col = k % 11, row = k / 11 | 0, x = (col - 5) * .17 + (col > 4 ? .18 : -.18), y = .62 - row * .2; if (Math.abs(x) < .42) continue; for (let j = 0; j < 3; j++) { const t = chance(k * 5 + j) * PI, l = .025 + .035 * chance(k + j * 9); glyphs.beam(0xff3226, [x - l * cos(t), y - l * sin(t), 0], [x + l * cos(t), y + l * sin(t), 0], .012, true); } }
  for (const [x, y, w, h] of [[-.72, .5, .34, .42], [-.6, .22, .3, .3], [.62, .16, .36, .5], [.86, .32, .26, .6]]) glyphs.add(new T.PlaneGeometry(w, h), 0x4a0a06, x, y, -.01, true);
  const sign = glyphs.build('glyphs'); sign.position.set(0, 1.05, 0); holo.add(sign);
  for (const m of [sign.children[0] as T.Mesh]) { (m.material as T.Material).dispose(); m.material = light(0xffffff, .8); (m.material as T.MeshBasicMaterial).vertexColors = true; }
  return {root, holo, temple, sign};
}

function greatHall(clock: {value: number}) {
  const root = new T.Group(), b = new Panels(), put = (g: T.BufferGeometry, c: number, x: number, y: number, z: number, lit = false) => b.add(g, c, H.x + x, y, H.z + z, lit), w = H.radius + 1.2;
  root.name = 'clan-hall';
  const lathe = (profile: [number, number][], color: number, cut = 96, from = 0, sweep = TAU) => { const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), cut, from, sweep); g.deleteAttribute('uv'); put(g, color, 0, 0, 0); };
  // A low smooth wall, a belt of machinery, then the dark dome.
  const gap = .05;
  lathe([[w, 0], [w + .5, 5], [w - .4, 8.6]], 0x26323d, 96, PI + gap, TAU - 2 * gap); lathe([[w, 4], [w + .5, 5]], 0x26323d, 6, PI - gap, 2 * gap);
  lathe([[w - .4, 8.6], [w - 1.8, 9]], 0x3a4854); lathe([[w - 1.2, 9], [w - 1.2, 13]], 0x10171e); lathe([[w - 2.4, 13.1], [w - 1.2, 12.9]], 0x3a4854); lathe([[w - 2.4, 13.1], [31, 17], [H.ring, H.high]], 0x182029);
  for (let i = 0; i < 210; i++) { const a = i / 210 * TAU, r = w - 1.5 - .3 * chance(i), h = 3 + chance(i + 5); put(new T.CylinderGeometry(.09 + .14 * chance(i + 9), .12, h, 6), i % 4 ? 0x27343f : 0x43545f, r * sin(a), 9 + h / 2, r * cos(a)); }
  // The ring over the floor, toothed inside, and what rests above it.
  lathe([[H.ring, H.high], [H.ring + 1.6, 17], [H.ring + .4, 16.2], [H.ring - 2.2, 16.6], [H.ring - 2.4, 17.6], [H.ring - 1.4, H.high + .4]], 0x33434f, 120);
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; put(new T.BoxGeometry(.75, .5, 1.5).rotateX(.12).rotateY(a + .22), 0x475a66, (H.ring - .7) * sin(a), 16.35, (H.ring - .7) * cos(a)); }
  lathe([[H.ring - 1.6, H.high + .4], [H.ring + 2, 27], [15, 33], [.1, 35]], 0x090e14);
  // The scout at rest in its cradle, seen from below.
  const hullOf = new T.LatheGeometry([[.1, 0], [3, .15], [7.5, .9], [10.6, 2.1], [11.4, 2.9], [10.2, 3.8], [6, 4.8], [.1, 5.3]].map(([r, y]) => new T.Vector2(r, y)), 40).scale(1.05, 1, .72); hullOf.deleteAttribute('uv'); put(hullOf, 0x2b3843, 0, 18.4, 2);
  for (const s of [-1, 1]) { b.beam(0x3b4b57, [s * 6, 19.6, H.z + 2], [s * 21.5, 17.6, H.z + 6], 1.1); b.beam(0x3b4b57, [s * 5, 19.6, H.z - 2], [s * 21, 17.6, H.z - 7], .9); put(new T.CylinderGeometry(1.5, 2.1, 1.6, 12), 0x35444f, s * 5.4, 18.3, 4); }
  for (let i = 0; i < 9; i++) put(new T.BoxGeometry(13 - i * .7, .16, .4), 0x465763, 0, 18.35 + .05 * i, -3.4 + i * .5);
  // Doors: flattened hexagons of white light, a frame and a sill.
  for (const a of H.doors) {
    const {wide, high} = H.door, r = w - .15, hex: [number, number][] = [[-.5, .3], [-.37, 1], [.37, 1], [.5, .3], [.42, 0], [-.42, 0]], at = (x: number, y: number, z: number): XYZ => { const v = new T.Vector3(x, y, z).applyAxisAngle(T.Object3D.DEFAULT_UP, a); return [H.x + r * sin(a) + v.x, v.y, H.z + r * cos(a) + v.z]; };
    const s = new T.Shape(hex.map(([x, y]) => new T.Vector2(x * wide, .12 + y * high))); put(new T.ShapeGeometry(s).rotateY(a + PI), 0xf2fbff, r * sin(a), 0, r * cos(a), true);
    hex.forEach(([x, y], i) => { const [u, v] = hex[(i + 1) % 6]; b.beam(0x50626e, at(x * wide * 1.06, .1 + y * high * 1.05, -.12), at(u * wide * 1.06, .1 + v * high * 1.05, -.12), .28); });
    for (let k = 0; k < 4; k++) put(new T.BoxGeometry(wide * (.95 + .1 * k), .06, .5).rotateY(a), 0x2f3d48, (r - .5 - k * .5) * sin(a), .16 - k * .04, (r - .5 - k * .5) * cos(a));
  }
  // Rows of six-sided lamps, and the small lights of the galleries.
  const hexLamp = (a: number, r: number, y: number) => put(new T.CylinderGeometry(.42, .42, .08, 6).rotateX(PI / 2).scale(1.5, .8, 1).rotateY(a), 0xc7ecd9, r * sin(a), y, r * cos(a), true);
  for (const a of [...H.doors, -1.35, 1.35, -2.1, 2.1]) for (let k = -1.5; k < 2; k++) hexLamp(a + k * .07, w - 1.9, 8.2 + .12 * k);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + .1; if (i % 4) put(new T.CylinderGeometry(.3, .3, .06, 6).scale(1.7, 1, .8).rotateY(a), 0xaedfe0, 29.5 * sin(a), 15.1, 29.5 * cos(a), true); }
  for (let i = 0; i < 520; i++) { const a = chance(i) * TAU, belt = i < 330, r = belt ? w - 1.95 : 24 + 11 * chance(i + 700), y = belt ? 9 + 3.8 * chance(i + 300) : 13.3 + (w - 2.4 - r) * .38, s = .06 + .2 * chance(i + 50) ** 5; put(new T.BoxGeometry(s, s, s), chance(i + 80) > .85 ? 0xfff0cf : 0xaeddf4, r * sin(a), y, r * cos(a), true); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) put(new T.BoxGeometry(.08, .05, .08), 0xbfe8f5, s * (5 + k * 2.1), 18.1 - .04 * k, -4 + i * 2.2, true);
  relics(b);
  const built = b.build('clan-hall-matter'), mesh = built.children[0] as T.Mesh; (mesh.material as T.Material).dispose(); mesh.material = clanDress(new T.MeshStandardMaterial({vertexColors: true, roughness: .62, metalness: .2, side: T.DoubleSide})); root.add(built);
  // The wet floor.
  const floor = new T.RingGeometry(.01, w + .4, 96, 40).rotateX(-PI / 2), p = floor.attributes.position, shade = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = sin(x * .9 + sin(z * .7) * 2) * sin(z * 1.1 + 1.7 * sin(x * .43)), k = .5 + .5 * n; shade.set([.02 + .022 * k, .034 + .03 * k, .048 + .036 * k], i * 3); }
  floor.setAttribute('color', new T.BufferAttribute(shade, 3)); floor.translate(H.x, .002, H.z);
  const wet = clanDress(new T.MeshStandardMaterial({vertexColors: true, roughness: .3, metalness: .3}), {wet: 1}), before = wet.onBeforeCompile;
  wet.onBeforeCompile = (shader, renderer) => {
    before.call(wet, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec2 q=roomAt.xz*2.3;vec2 g=vec2(sin(q.x*2.1+1.7*sin(q.y*1.3))+.6*sin(q.x*5.3+q.y*3.1),sin(q.y*2.4+1.5*sin(q.x*1.7))+.6*sin(q.y*6.1-q.x*2.7));
       float near=1.-smoothstep(12.,46.,distance(cameraPosition,roomAt));
       normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*(.012+.034*near));}`);
  };
  wet.customProgramCacheKey = () => 'clan-room-wet';
  root.add(cloth('wet-floor', floor, wet));
  for (const [i, y] of [.3, .8, 1.5].entries()) root.add(mist(disc(36, y, H.x, H.z), 0x4d7ea8, clock, .2 - .04 * i, .1));
  // Light standing in the damp air in front of the doors.
  for (const a of H.doors) {
    const g = new T.CylinderGeometry(1.6, 6.5, 13, 20, 1, true).rotateX(PI / 2).scale(1, .42, 1), v = g.attributes.position;
    g.setAttribute('edge', new T.Float32BufferAttribute(Array.from({length: v.count}, (_, i) => v.getZ(i) > 0 ? 1 : 0), 1));
    const m = mist(g.rotateY(a).translate(H.x + (w - 6.5) * sin(a), 1.6, H.z + (w - 6.5) * cos(a)), 0x9fcdf0, clock, .16, .2); (m.material as T.Material).blending = T.AdditiveBlending; root.add(m);
  }
  return root;
}

/** Old bones, chests and the bier under its mast: what the hunts brought home and left there. */
function relics(b: Panels) {
  H.bones.forEach(([x, z, r], n) => {
    const s = r / 1.7, turn = chance(n + 4) * TAU, f = (p: XYZ): XYZ => { const v = new T.Vector3(...p).multiplyScalar(s).applyAxisAngle(T.Object3D.DEFAULT_UP, turn); return [x + v.x, v.y, z + v.z]; };
    if (n % 2 === 0) {
      for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const rib = Array.from({length: 7}, (_, j): XYZ => { const a = j / 6 * 2.2; return [k * (.15 + 1.05 * sin(a)), .1 + 1.15 * (1 - cos(a)) * (1 - .06 * i), (i - 2.5) * .42 + .1 * j * .3]; }); for (let j = 1; j < 7; j++) b.beam(j % 2 ? 0x8d979c : 0x9ba6aa, f(rib[j - 1]), f(rib[j]), (.13 - .013 * j) * s); }
      for (let i = 0; i < 9; i++) b.beam(0x7c878c, f([0, .12, -1.5 + i * .36]), f([0, .2, -1.25 + i * .36]), .2 * s);
    } else {
      const skull = new T.SphereGeometry(.7 * s, 14, 10).scale(.8, .7, 1.25); b.add(skull.rotateY(turn), 0x8d979c, ...f([0, .5, -.4]));
      b.beam(0x838e93, f([0, .34, .3]), f([0, .2, 1.4]), .5 * s); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) b.beam(0xb2bcbf, f([k * .22, .2, .5 + i * .16]), f([k * .25, -.02, .52 + i * .16]), .06 * s);
      for (const k of [-1, 1]) { b.add(new T.SphereGeometry(.16 * s, 8, 6), 0x0a1016, ...f([k * .4, .62, .1])); for (let j = 0; j < 5; j++) b.beam(0x77838a, f([k * (.45 + .22 * j), .8 + .2 * j, -.5 - .1 * j]), f([k * (.67 + .22 * j), 1 + .2 * j - .03 * j * j, -.6 - .1 * j]), (.17 - .03 * j) * s); }
    }
  });
  // Chests, drums and fallen columns against the wall, clear of the walk.
  for (let i = 0; i < 40; i++) {
    const a = 1 + chance(i + 11) * 4.3, r = 35.3 - 1.4 * chance(i + 60), x = H.x + r * sin(a), z = H.z + r * cos(a), h = .5 + .7 * chance(i + 31);
    if (Math.abs(x) < 3.4 && z < H.z) continue;
    if (i % 3) b.add(new T.BoxGeometry(1.1 + chance(i), h, .8).rotateY(a + chance(i + 3)), i % 2 ? 0x34434e : 0x495a64, x, h / 2, z); else b.add(new T.CylinderGeometry(.42, .5, h * 1.6, 10), 0x3e4e59, x, h * .8, z);
  }
  b.beam(0x55656f, [4.6, 0, 134.4], [4.6, 6.4, 134.4], .34); b.beam(0x55656f, [4.6, 5.6, 134.4], [1.4, 3.9, 134.4], .2); for (let i = 0; i < 5; i++) b.beam(0x43525c, [4.6, 0, 134.4], [4.6 + 1.5 * sin(i * 1.26), 0, 134.4 + 1.5 * cos(i * 1.26)], .22);
}

/** Who waits in the doors of the great hall. */
const watch: readonly [door: number, side: number, step: number, look: string][] = [[1, -1.45, 3.1, 'father'], [1, -.5, 2.7, 'scar'], [1, .5, 2.8, 'berserker'], [1, 1.45, 3.3, 'ancient'], [0, -.8, 2.6, 'jungle'], [0, .9, 2.9, 'north'], [2, -.9, 2.8, 'city'], [2, .7, 2.6, 'plains']];

/** The clan ship aft of the hangar. Nothing is built before the hunter is aboard, nothing is drawn behind a shut gate. */
export class ClanRooms {
  readonly root = new T.Group();
  private readonly clock = {value: 0};
  private readonly carved = carving();
  private readonly core = new T.Group();
  private readonly trophies = trophyRoom(this.carved, this.clock);
  private readonly bridge = bridgeRoom(this.clock);
  private readonly workshop = new ClanWorkshop();
  private wing?:Vivarium;
  private readonly hall = greatHall(this.clock);
  private readonly people = new T.Group();
  private readonly slim = new Slim();
  private asked = 0;

  constructor() {
    this.root.name = 'clan-rooms';
    const b = new Panels(), warm = {rib: 0x6e4320, skin: 0x331b0e, line: 0xff8b3a}, cold = {rib: 0x40505a, skin: 0x1f2a32, line: 0x9fd8ff}, red = {rib: 0x3a3230, skin: 0x201a19, line: 0xff3b2c};
    corridor(b, R.z - R.radius - 21 + .1, spine.half, spine.high, (x, y, z) => [x, y, 21 + z], warm);
    const service = clanDeck.service;
    for (const [from,to] of [[56.2,service.z-service.half],[service.z+service.half,H.z-H.radius+.3]])
      corridor(b, to-from, south.half, south.high, (x, y, z) => [x, y, from + z], cold);
    corridor(b, -13.1 - B.to, west.half, west.high, (x, y, z) => [-13.1 - z, y, west.z + x], red);
    b.box(0x1b120d, 0, -.06, 25.6, 4.5, .12, 9.6); b.box(0x12181d, 0, -.06, 61.2, 4.5, .12, 11); b.box(0x14100f, (west.from + west.to) / 2, -.06, west.z, 11, .12, 4.5);
    const built = b.build('clan-corridors'), mesh = built.children[0] as T.Mesh; (mesh.material as T.Material).dispose(); mesh.material = clanDress(new T.MeshStandardMaterial({vertexColors: true, roughness: .55, metalness: .2, side: T.DoubleSide}));
    this.core.add(built, this.trophies.root);
    this.hall.add(this.people);
    this.root.add(this.core, this.bridge.root, this.hall, this.workshop.root);
    this.root.updateMatrixWorld(true);
  }
  /** One figure at a time, from the moment the hunter has left the hangar. */
  private muster() {
    if (this.asked >= watch.length) return;
    const [door, side, step, look] = watch[this.asked++], a = H.doors[door], r = H.radius + 1 - step, who = yautja(look);
    who.position.set(H.x + r * sin(a) + side * cos(a), .97 * who.scale.y, H.z + r * cos(a) - side * sin(a)); who.rotation.y = a + (side < 0 ? .25 : -.2) + .3 * chance(this.asked);
    hold(who, 1, true); this.people.add(who);
  }
  update(p: {x: number; z: number}, time: number, camera: T.PerspectiveCamera, tall: number, w?: Watch,
    life?:import('./shipLife').ShipLife,underway=false,arms?:import('./exoArsenal').Loadout,bay?:import('./wildCargo').Bay,noise?:T.Texture) {
    const inside = p.z > gate.z, open = underway?0:gateOpening(p);
    this.root.visible = inside || open > 0; if (!this.root.visible) return;
    this.clock.value = time % 4096;
    this.bridge.root.visible = p.x < 3 && p.z > 30 && p.z < 56 && inside;
    const garden=inVivarium(p.x,p.z);
    const side = garden || Math.abs(p.x)>6 && p.z>56 && p.z<66;
    if(garden&&!this.wing){this.wing=new Vivarium(noise);this.root.add(this.wing.root);}
    if(this.wing){
      this.wing.root.visible=garden||p.x>13&&p.z>=57&&p.z<66;
      if(this.wing.root.visible)this.wing.update(time,camera,bay);
    }
    this.hall.visible = !side && (p.x > -15 || p.z > 66);
    this.people.visible = this.hall.visible && p.z>50;
    this.workshop.root.visible = p.z>34&&(!garden||p.x<44||Math.abs(p.z-67.64)<5);
    this.trophies.root.visible = !side && p.x > -36 && p.z < 90;
    this.bridge.temple.rotation.y = time * .12; this.bridge.sign.rotation.y = camera.rotation.y - PI / 2;
    this.bridge.holo.position.y = 1.4 + .02 * sin(time * 1.3);
    if (inside && p.z>40) this.muster();
    this.workshop.update(p,time,w,life,arms);
    this.slim.update(camera, tall, [this.people,this.workshop.actors]);
  }
  dispose() {
    this.root.removeFromParent();this.wing?.dispose();
    this.root.traverse(o => { if (o instanceof T.InstancedMesh) o.dispose(); if (o instanceof T.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } });
    this.carved.map.dispose(); this.carved.normal.dispose(); this.trophies.ember.dispose(); this.root.clear();
  }
}
