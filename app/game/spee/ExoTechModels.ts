import * as T from 'three';
import {Panels} from './Panels';
import {plate, worn} from './ExoGadgetView';
import {SIGNS} from './techSigns';

/** The devices of the bracelet, sculpted after the pieces seen on screen and in the games. Metres; the
 * ones worn on the arm follow its frame: fingers towards -z, back of the forearm towards +y. */
const TAU = Math.PI * 2, {sin, cos} = Math;
const black = 0x2c3136, dark = 0x3d444b, steel = 0x7d868e, bright = 0xb2babf, bronze = 0x6d4c30, bone = 0xb79f78, red = 0xff2c18, blue = 0x6fd2ff;
type XYZ = [number, number, number];
const metal = {roughness: .42, metalness: .3};

/** A ball of light: full at its heart, nothing at its edge. `rim`: a hollow shell instead. */
export function glow(color: number, radius: number, rim = false) {
  return new T.Mesh(new T.SphereGeometry(radius, 32, 20), new T.ShaderMaterial({
    uniforms: {uTint: {value: new T.Color(color)}, uPower: {value: 1}},
    vertexShader: 'varying float vFace;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vFace=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform vec3 uTint;uniform float uPower;varying float vFace;void main(){float k=${rim ? 'pow(1.-vFace,2.2)*.9+.07' : 'pow(vFace,3.)'};gl_FragColor=vec4((uTint+vec3(.5)*pow(k,3.))*k*uPower,1.);}`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: rim ? T.DoubleSide : T.FrontSide, fog: false,
  }));
}

/** One sign, flat in the plane of the screen (x across, z along). */
export function signGeometry(n: number, size: number) {
  const p = new Panels(), k = size / 12;
  for (const line of SIGNS[n % 10]) for (let i = 1; i < line.length; i++) p.beam(red, [(line[i - 1][0] - 6) * k, 0, (line[i - 1][1] - 5) * k], [(line[i][0] - 6) * k, 0, (line[i][1] - 5) * k], k * 1.5, true);
  const root = p.build('sign'), {geometry} = root.children[0] as T.Mesh;
  ((root.children[0] as T.Mesh).material as T.Material).dispose();
  return geometry;
}

/** Two dark tiers pierced with holes, thin red seams down the rim, three blades that carry it in the air. */
export function mineModel() {
  const root = new T.Group(), p = new Panels();
  plate(p, black, .2, 0, .04, 40); plate(p, dark, .208, .036, .026, 40); plate(p, black, .162, .06, .022, 40, .05);
  plate(p, steel, .07, .076, .012, 24, .03);
  p.add(new T.CylinderGeometry(.03, .03, .02, 16), 0x0b0c0d, 0, .078, 0);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, c = cos(a), s = sin(a);
    if (i % 3) { p.add(new T.CylinderGeometry(i % 2 ? .013 : .018, .018, .004, 14), 0x090a0b, c * .118, .0832, s * .118); p.add(new T.TorusGeometry(i % 2 ? .015 : .02, .002, 4, 14).rotateX(Math.PI / 2), steel, c * .118, .084, s * .118); }
    else p.beam(steel, [c * .082, .084, s * .082], [c * .15, .084, s * .15], .011);
    p.beam(steel, [c * .21, .008, s * .21], [c * .21, .03, s * .21], .007);
    p.beam(0x14171a, [cos(a + .13) * .2, .063, sin(a + .13) * .2], [cos(a + .4) * .2, .063, sin(a + .4) * .2], .006);
  }
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, c = cos(a), s = sin(a); for (const y of [.012, .024, .045]) p.beam(red, [c * .2105, y, s * .2105], [c * .2105, y + .009, s * .2105], .006, true); }
  for (const s of [-1, 1]) p.beam(red, [s * .012, .09, -.012], [s * -.004, .09, .014], .005, true);
  const body = worn(p.build('mine-body', metal), .55), lamp = (body.children[1] as T.Mesh).material as T.MeshBasicMaterial;
  const rotor = new T.Group(), blade = new Panels();
  blade.loft(steel, ([[.17, .026, .006], [.3, .034, .004], [.4, .008, .0015]] as XYZ[]).map(([x, w, h]): XYZ[] => [[x, h, -w], [x, -h * .4, w], [x, -h, w], [x, h * .4, -w]]));
  const first = worn(blade.build('mine-blade', metal), .3);
  for (let i = 0; i < 3; i++) { const b = i ? first.clone() : first, h = new T.Group(); h.rotation.y = i / 3 * TAU; h.add(b); rotor.add(h); }
  rotor.position.y = .052; root.add(body, rotor);
  root.userData = {lamp, rotor}; return root;
}

/** A clamp with three feet under a red lens; the web leaves it in every direction above the ground. */
export function laserModel(reach: number) {
  const root = new T.Group(), p = new Panels();
  plate(p, black, .085, .03, .05, 6, 0, Math.PI / 6); plate(p, dark, .068, .078, .018, 6, 0, Math.PI / 6);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU, c = cos(a), s = sin(a);
    p.beam(steel, [c * .06, .055, s * .06], [c * .125, .05, s * .125], .02); p.beam(steel, [c * .125, .055, s * .125], [c * .15, 0, s * .15], .014);
    p.beam(red, [cos(a + 1.05) * .078, .045, sin(a + 1.05) * .078], [cos(a + 1.05) * .078, .07, sin(a + 1.05) * .078], .009, true);
  }
  p.add(new T.SphereGeometry(.032, 16, 10), 0xff5a44, 0, .1, 0, true);
  const body = worn(p.build('laser-body', metal), .5);
  // A fan of rays, then the strands that join them: what the smoke shows of it.
  const at: number[] = [], n = 18, dir = (i: number, lift: number): XYZ => { const a = i / n * TAU; return [cos(a) * cos(lift), sin(lift), sin(a) * cos(lift)]; };
  const strip = (a: XYZ, b: XYZ, w: number) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), along = B.clone().sub(A).normalize();
    for (const up of [new T.Vector3(0, 1, 0), new T.Vector3(.7, .1, .7)]) { const o = along.clone().cross(up).setLength(w); for (const q of [A.clone().add(o), B.clone().add(o), B.clone().sub(o), A.clone().add(o), B.clone().sub(o), A.clone().sub(o)]) at.push(q.x, q.y, q.z); }
  };
  for (let i = 0; i < n; i++) for (const lift of [.1 + .05 * (i % 3), .52 + .1 * (i % 2)]) { const d = dir(i, lift), far = reach * (.86 + .14 * (i % 2)); strip([0, .1, 0], [d[0] * far, .1 + d[1] * far, d[2] * far], .005); }
  for (const [r, lift] of [[.55, .22], [.92, .3]]) for (let i = 0; i < n; i++) { const a = dir(i, lift + .08 * (i % 2)), b = dir(i + 1, lift + .08 * ((i + 1) % 2)); strip([a[0] * reach * r, .1 + a[1] * reach * r, a[2] * reach * r], [b[0] * reach * r, .1 + b[1] * reach * r, b[2] * reach * r], .003); }
  const web = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.MeshBasicMaterial({color: 0xff1c24, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, toneMapped: false}));
  web.frustumCulled = false; web.renderOrder = 5; root.add(body, web); root.userData = {web}; return root;
}

/** Ribbed barrel between two toothed collars; its core lights when it is about to speak. */
export function shockModel() {
  const p = new Panels();
  plate(p, dark, .092, 0, .03, 8); plate(p, dark, .092, .118, .03, 8); plate(p, black, .05, .146, .018, 8);
  p.add(new T.CylinderGeometry(.062, .062, .1, 20), 0x9fe6ff, 0, .075, 0, true);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, c = cos(a), s = sin(a); p.beam(steel, [c * .078, .02, s * .078], [c * .078, .13, s * .078], .017); p.beam(bright, [c * .096, .01, s * .096], [c * .112, .03, s * .112], .012); p.beam(bright, [c * .096, .138, s * .096], [c * .112, .12, s * .112], .012); }
  const root = worn(p.build('shock', metal), .5); root.userData = {lamp: (root.children[1] as T.Mesh).material}; return root;
}

const PLATES = 24;
/** An oval of overlapping dark plates with hooked edges, round a long spindle worn on the forearm.
 * `open(k)`: 0 folded along the arm, 1 the whole fan. */
export function shieldModel() {
  const root = new T.Group(), spine = new Panels(), long = .53, wide = .44;
  spine.loft(black, ([[-.5, .018, .012], [-.46, .05, .03], [-.2, .056, .04], [-.07, .05, .036]] as XYZ[]).map(([z, w, h]): XYZ[] => [[-w, 0, z], [-w * .6, h, z], [w * .6, h, z], [w, 0, z]]));
  spine.loft(black, ([[.07, .05, .036], [.2, .058, .04], [.42, .05, .032], [.49, .02, .012]] as XYZ[]).map(([z, w, h]): XYZ[] => [[-w, 0, z], [-w * .6, h, z], [w * .6, h, z], [w, 0, z]]));
  spine.add(new T.SphereGeometry(.06, 20, 12).scale(1, .6, 1), dark, 0, .016, 0); spine.add(new T.TorusGeometry(.066, .009, 6, 24).rotateX(Math.PI / 2), steel, 0, .016, 0);
  for (const s of [-1, 1]) for (const [a, b] of [[[.022, .043, .12], [.022, .043, .2]], [[.022, .043, .2], [.006, .043, .24]], [[.03, .04, .28], [.012, .04, .33]], [[.012, .04, .33], [.03, .037, .38]], [[.02, .043, -.12], [.02, .044, -.3]], [[.02, .044, -.3], [.005, .042, -.36]]] as [XYZ, XYZ][]) spine.beam(steel, [a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]], .006);
  root.add(worn(spine.build('shield-spine', metal), .55));
  const radius = (a: number) => 1 / Math.hypot(sin(a) / wide, cos(a) / long), fan: {leaf: T.Group; a: number}[] = [];
  for (let i = 0; i < PLATES; i++) {
    const a = (i + .5) / PLATES * TAU, r = radius(a), leaf = new T.Group(), p = new Panels(), half = Math.PI / PLATES * 1.32;
    const point = (rad: number, turn: number, y: number): XYZ => [sin(turn) * rad, y, -cos(turn) * rad];
    // Slightly dished, thin, thicker at the root; one corner ends in a hook.
    const row = (rad: number, y: number, t: number): XYZ[] => [point(rad, -half, y + .004), point(rad, half, y - .004), point(rad, half, y - .004 - t), point(rad, -half, y + .004 - t)];
    p.loft(i % 2 ? 0x5a666f : 0x6d7a84, [row(.055, .012, .008), row(r * .55, .008, .006), row(r * .93, -.012, .005), row(r, -.022, .002)].reverse());
    p.loft(steel, [row(r, -.022, .003).map(([x, y, z]): XYZ => [x, y, z]), [point(r + .012, half * .55, -.024), point(r + .03, half * .98, -.028), point(r + .03, half * .98, -.03), point(r + .012, half * .55, -.029)] as XYZ[]].reverse());
    p.beam(0x9aa6ae, point(.1, half * .15, .013), point(r * .9, half * .15, -.005), .0035); p.beam(0x14181b, point(.12, -half * .5, .014), point(r * .84, -half * .62, -.002), .003);
    p.beam(steel, point(r * .62, -half * .3, .009), point(r * .7, half * .7, .004), .003);
    leaf.add(worn(p.build('shield-leaf', {roughness: .36, metalness: .25}), .6)); leaf.position.y = (i % 2 ? .003 : 0) + i * .0002;
    root.add(leaf); fan.push({leaf, a: a > Math.PI ? a - TAU : a});
  }
  root.userData.open = (k: number) => fan.forEach(({leaf, a}, i) => {
    // Every plate turns from the nearer end of the spindle.
    const end = Math.abs(a) > Math.PI / 2 ? Math.sign(a) * Math.PI : 0, u = Math.min(1, Math.max(0, k * 1.5 - .5 * Math.abs(a - end) / (Math.PI / 2)));
    leaf.rotation.y = -(end + (a - end) * u); leaf.scale.setScalar(.55 + .45 * u); leaf.visible = k > .02; leaf.position.y = .002 * (i % 3) * (1 - u) + (i % 2 ? .003 : 0);
  });
  root.userData.open(0); return root;
}

/** Bundles of dark tubes for wings, bent like a boomerang, a hooked head with a single red eye. */
export function falconModel() {
  const root = new T.Group(), p = new Panels(), tube = (points: XYZ[], r: number, color: number) => p.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q))), 18, r, 6), color, 0, 0, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU, o = (k: number, r: number) => [cos(a + k) * r * .55, sin(a + k) * r];
    const at = (x: number, z: number, y: number, k: number, r: number): XYZ => { const [u, v] = o(k, r); return [s * x, y + v, z + u]; };
    const end = .6 + .05 * (i % 3);
    tube([at(.02, -.05, 0, 0, .03), at(.13, .05, .035, .5, .038), at(.26, .19, .055, 1, .036), at(.38, .31, .05, 1.5, .03), [s * end * .82, .045 + .012 * sin(a), .42 + .02 * cos(a)]], i % 3 ? .011 : .014, i % 2 ? 0x3a3d37 : 0x57564a);
    if (i < 4) tube([at(.08, 0, .02, a, .046), at(.1, .02, .03, a + 1.6, .046), at(.12, .015, .036, a + 3.1, .046)], .005, 0x8c8772);
  }
  p.loft(0x3f423b, ([[-.2, .002, -.045], [-.15, .018, -.03], [-.08, .04, -.004], [0, .05, .004], [.07, .02, .01]] as XYZ[]).map(([z, w, y]): XYZ[] => [[-w, y, z], [0, y + w * .8, z], [w, y, z], [0, y - w * .7, z]]));
  for (const s of [-1, 1]) { tube([[s * .03, -.01, -.06], [s * .05, -.03, -.12], [s * .026, -.06, -.19]], .007, 0x6d6a58); tube([[s * .04, .02, -.02], [s * .07, .035, -.09], [s * .06, .02, -.15]], .006, 0x6d6a58); }
  p.add(new T.SphereGeometry(.027, 16, 10), 0x1c1d1a, 0, .008, -.118); p.add(new T.SphereGeometry(.013, 14, 10), red, 0, .014, -.139, true);
  root.add(worn(p.build('falcon', {roughness: .55, metalness: .22}), .6)); return root;
}

/** Tusks of old bone around a round base, and a small forked rod that spins between them. */
export function siftModel() {
  const root = new T.Group(), p = new Panels();
  plate(p, black, .26, 0, .06, 10); plate(p, dark, .2, .058, .03, 10, .09); p.add(new T.TorusGeometry(.1, .012, 6, 28).rotateX(Math.PI / 2), steel, 0, .09, 0);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; p.beam(blue, [cos(a) * .14, .09, sin(a) * .14], [cos(a) * .18, .09, sin(a) * .18], .008, true); p.beam(steel, [cos(a + .3) * .25, .01, sin(a + .3) * .25], [cos(a + .3) * .22, .07, sin(a + .3) * .22], .018); }
  const body = worn(p.build('sift-base', metal), .6), tusk = new Panels();
  tusk.loft(0x4a3626, ([[.2, .05, .045], [.235, .14, .046], [.23, .2, .042]] as XYZ[]).map(([x, y, w]): XYZ[] => [[x - w, y, -w], [x + w, y, -w], [x + w, y, w], [x - w, y, w]]));
  tusk.loft(bone, ([[.235, .18, .036], [.255, .3, .034], [.235, .42, .028], [.18, .52, .019], [.105, .585, .003]] as XYZ[]).map(([x, y, w]): XYZ[] => Array.from({length: 7}, (_, k): XYZ => { const a = -k / 7 * TAU; return [x + cos(a) * w, y + cos(a) * w * .3, sin(a) * w]; })));
  tusk.loft(bone, ([[.225, .3, .02], [.17, .325, .013], [.14, .31, .002]] as XYZ[]).map(([x, y, w]): XYZ[] => [[x, y - w, -w], [x, y - w, w], [x, y + w, w], [x, y + w, -w]]));
  const first = worn(tusk.build('sift-tusk', {roughness: .7, metalness: .04}), .8), claws: T.Group[] = [];
  for (let i = 0; i < 5; i++) { const h = new T.Group(); h.rotation.order = 'YXZ'; h.rotation.y = i / 5 * TAU; h.add(i ? first.clone() : first); claws.push(h); root.add(h); }
  const rod = new Panels(); rod.beam(bright, [0, .08, 0], [0, .2, 0], .018); for (const s of [-1, 1]) { rod.beam(bright, [0, .2, 0], [s * .04, .26, 0], .012); rod.beam(blue, [s * .04, .26, 0], [s * .03, .33, 0], .009, true); }
  const spin = rod.build('sift-rod', metal);
  const light = glow(0x59c8ff, .2);
  light.position.y = .27;
  const at: number[] = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, up = .25 + (i * .618 % 1) * 1.1, d = new T.Vector3(cos(a), up, sin(a)).normalize(), o = new T.Vector3(-sin(a), 0, cos(a)).multiplyScalar(.022), e = d.clone().multiplyScalar(1.1); at.push(o.x, .27, o.z, e.x, .27 + e.y, e.z, -o.x, .27, -o.z); }
  const rays = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('color', new T.Float32BufferAttribute(at.map((_, i) => Math.floor(i / 3) % 3 === 1 ? 0 : 1), 3)), new T.MeshBasicMaterial({color: 0x3fb4f5, vertexColors: true, transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, toneMapped: false}));
  root.add(body, spin, light, rays); root.userData = {spin, light, rays, claws}; return root;
}

/** The lid of the bracelet over its four windows. Worn, it opens; on the ground, it counts. */
export function gauntletModel() {
  const root = new T.Group(), p = new Panels(), W = .062, L = .105;
  p.loft(bronze, ([[-L, .8], [-L + .015, 1], [L - .015, 1], [L, .8]] as [number, number][]).map(([z, k]): XYZ[] => [[-W * k, 0, z], [-W * k * .86, .022, z], [W * k * .86, .022, z], [W * k, 0, z]]));
  for (let i = 0; i < 4; i++) { const z = -.072 + i * .048; p.box(0x0a0706, 0, .0225, z, .08, .002, .037); for (const s of [-1, 1]) { p.beam(0x8d6845, [-.042, .024, z + s * .02], [.042, .024, z + s * .02], .004); p.beam(0x8d6845, [s * .042, .024, z - .02], [s * .042, .024, z + .02], .004); } }
  for (const s of [-1, 1]) for (const z of [-.09, 0, .09]) p.add(new T.CylinderGeometry(.005, .005, .006, 8), bright, s * .052, .02, z);
  const lid = new T.Group(), q = new Panels();
  q.loft(bronze, ([[-L, .82], [-L + .02, 1], [L - .02, 1], [L, .82]] as [number, number][]).map(([z, k]): XYZ[] => [[.002, 0, z], [.01, .012, z], [W * 2 * k - .01, .012, z], [W * 2 * k, 0, z]]));
  q.beam(0x8d6845, [.03, .013, -.07], [.03, .013, .07], .005); q.beam(0x8d6845, [.03, .013, .07], [.09, .013, .05], .005); q.beam(0x8d6845, [.055, .013, -.07], [.095, .013, -.03], .005);
  lid.add(worn(q.build('bracelet-lid', {roughness: .55, metalness: .3}), .8)); lid.position.set(-W, .024, 0);
  const signs = Array.from({length: 4}, (_, i) => { const m = new T.Mesh(glyph(i), new T.MeshBasicMaterial({color: 0xffffff, vertexColors: true, toneMapped: false, fog: false})); m.position.set(0, .0255, -.072 + i * .048); m.rotation.y = Math.PI / 2; return m; });
  root.add(worn(p.build('bracelet', {roughness: .55, metalness: .3}), .8), lid, ...signs); root.userData = {lid, signs}; return root;
}
const signs: T.BufferGeometry[] = [];
/** Shared shapes: the windows only swap them. */
export const glyph = (n: number) => signs[((n % 10) + 10) % 10] ??= signGeometry(((n % 10) + 10) % 10, .034);

/** Long six-sided case of battered dark metal, its tools, and the syringe that seals with green light. */
export function careModel() {
  const root = new T.Group(), p = new Panels(), lid = new Panels(), W = .2, D = .12;
  const outline = (k: number, y: number): XYZ[] => ([[-W, 0], [-W * .62, -D], [W * .62, -D], [W, 0], [W * .62, D], [-W * .62, D]] as [number, number][]).map(([x, z]): XYZ => [x * k, y, z * k]);
  p.loft(black, [outline(.94, 0), outline(1, .02), outline(1, .055)]); p.loft(0x14171a, [outline(.92, .0555), outline(.92, .057)]);
  for (let i = 0; i < 5; i++) { const x = -.11 + i * .05; p.beam(i % 2 ? bright : steel, [x, .064, -.07], [x + .008, .064, .055], .011); p.beam(steel, [x, .066, -.07], [x - .012, .066, -.09], .007); }
  p.add(new T.TorusGeometry(.03, .005, 6, 16).rotateX(Math.PI / 2), bright, .14, .064, .02); p.beam(0x8dff3a, [-.14, .066, -.03], [-.14, .066, .03], .014, true);
  lid.loft(dark, [outline(1, 0), outline(1, .014), outline(.84, .03)]); lid.loft(steel, [outline(.8, .0305), outline(.78, .033)]); lid.loft(dark, [outline(.74, .0335), outline(.72, .035)]);
  const top = new T.Group(), leaf = worn(lid.build('care-lid', {roughness: .62, metalness: .26}), .9); leaf.position.z = D; top.add(leaf); top.position.set(0, .056, -D);
  const syringe = new T.Group(), s = new Panels();
  for (const x of [-.012, .012]) s.beam(bright, [x, 0, .02], [x, 0, .1], .009); s.beam(0x8dff3a, [0, 0, .03], [0, 0, .095], .013, true); s.box(steel, 0, 0, .105, .044, .02, .016); s.box(steel, 0, 0, .018, .036, .018, .014); s.beam(bright, [0, 0, .015], [0, 0, -.06], .004); s.beam(steel, [0, 0, .11], [0, 0, .17], .008); s.box(dark, 0, 0, .172, .03, .012, .01);
  syringe.add(s.build('care-syringe', {roughness: .25, metalness: .4}));
  root.add(worn(p.build('care-case', {roughness: .6, metalness: .26}), .85), top); root.userData = {lid: top, syringe}; return root;
}

/** Forked head of the line: two barbs that close behind what they bite. */
export function hookModel() {
  const p = new Panels();
  p.beam(steel, [0, 0, .12], [0, 0, -.02], .022); p.box(dark, 0, 0, .02, .05, .036, .06);
  for (const s of [-1, 1]) { p.beam(bright, [s * .012, 0, -.02], [s * .055, 0, -.07], .014); p.loft(bright, [[[s * .062, .011, -.05], [s * .04, .011, -.06], [s * .04, -.011, -.06], [s * .062, -.011, -.05]], [[s * .034, .001, -.2], [s * .03, .001, -.2], [s * .03, -.001, -.2], [s * .034, -.001, -.2]]] as XYZ[][]); p.beam(steel, [s * .055, 0, -.06], [s * .09, 0, -.02], .009); }
  return worn(p.build('hook-head', metal), .4);
}
