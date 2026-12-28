import {telescopic} from './yautjaMechanics';
import * as T from 'three';
import {Panels} from './Panels';
import {plate, worn} from './ExoGadgetView';

/** The second half of the bracelet, sculpted after the pieces seen on screen and in the games. Metres. */
const TAU = Math.PI * 2, {sin, cos} = Math;
const black = 0x24282c, dark = 0x3b4148, steel = 0x7d868e, bright = 0xb2babf, bronze = 0x7a5432, bone = 0xc9b48c, red = 0xff2c18, green = 0x9dff5a;
type XYZ = [number, number, number];
const metal = {roughness: .42, metalness: .3};
const ring = (r: number, y: number, n: number, turn = 0): XYZ[] => Array.from({length: n}, (_, i): XYZ => { const a = -(i / n) * TAU + turn; return [cos(a) * r, y, sin(a) * r]; });
const flame = (color: number, opacity = 1) => new T.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, toneMapped: false});
const tube = (p: Panels, points: XYZ[], r: number, color: number, lit = false, taper = 0) => {
  const n = 22, geo = new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q))), n, r, 8), at = geo.attributes.position, curve = geo.parameters.path, c = new T.Vector3();
  if (taper) for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const k = 1 - taper * (i / n) ** 1.5; for (let j = 0; j <= 8; j++) { const m = i * 9 + j; at.setXYZ(m, c.x + (at.getX(m) - c.x) * k, c.y + (at.getY(m) - c.y) * k, c.z + (at.getZ(m) - c.z) * k); } }
  p.add(geo, color, 0, 0, 0, lit);
};

/** A thick dark drum of torn plates round one ringed eye. Thrown, it breaks into red chains. */
export function snareModel() {
  const root = new T.Group(), p = new Panels();
  p.loft(black, [ring(.062, 0, 14), ring(.082, .012, 14), ring(.088, .034, 14), ring(.074, .052, 14)]);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU, w = .3, r = .078 + .01 * (i % 2), h = .046 + .007 * ((i * 5) % 3), at = (u: number, k: number, y: number): XYZ => [cos(a + u) * k, y, sin(a + u) * k];
    p.loft(i % 2 ? dark : 0x2e3338, [[at(-w, r, .012), at(w, r, .012), at(w, r + .016, .014), at(-w, r + .016, .014)], [at(-w * .9, r + .004, h * .6), at(w * .9, r + .004, h * .6), at(w * .9, r + .02, h * .6), at(-w * .9, r + .02, h * .6)], [at(-w * .55, r - .012, h + .008), at(w * .8, r - .014, h), at(w * .8, r, h), at(-w * .55, r + .002, h + .008)]].reverse() as XYZ[][]);
  }
  for (const [r, w] of [[.04, .006], [.026, .004]]) p.add(new T.TorusGeometry(r, w, 8, 40).rotateX(Math.PI / 2), bright, 0, .054, 0);
  p.add(new T.CylinderGeometry(.018, .018, .006, 24), red, 0, .055, 0, true); plate(p, dark, .05, .05, .006, 20, .03);
  root.add(worn(p.build('snare', metal), .7)); root.userData = {lamp: root.children[0].children[1] ? (root.children[0].children[1] as T.Mesh).material : undefined};
  return root;
}
/** The cage that the snare leaves round a body: three hoops of links and the strands that tie them. Unit size. */
export function chainsModel() {
  const link = new T.TorusGeometry(.036, .0085, 5, 10).scale(1.55, 1, 1), all: T.Matrix4[] = [], o = new T.Object3D(), n = 26;
  for (const [r, y, tilt] of [[.62, .32, .16], [.7, .62, -.2], [.55, .94, .1]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU; o.position.set(cos(a) * r, y + sin(a + tilt * 9) * tilt, sin(a) * r); o.rotation.set(i % 2 ? Math.PI / 2 : 0, -a + Math.PI / 2, 0, 'YXZ'); o.updateMatrix(); all.push(o.matrix.clone());
  }
  for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) { const a = k / 6 * TAU, u = i / 8; o.position.set(cos(a + u * .5) * (1.05 - .5 * u), .02 + .95 * u, sin(a + u * .5) * (1.05 - .5 * u)); o.rotation.set(i % 2 ? Math.PI / 2 : 0, -a, 1.1, 'YXZ'); o.updateMatrix(); all.push(o.matrix.clone()); }
  const mesh = new T.InstancedMesh(link, flame(0xff2418), all.length); all.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.frustumCulled = false; mesh.renderOrder = 5;
  const root = new T.Group(); root.add(mesh); root.userData = {fire: mesh.material}; return root;
}

/** Two pegs and a loop of wire. At night nobody sees it. */
export function nooseModel() {
  const root = new T.Group(), p = new Panels();
  for (const s of [-1, 1]) { p.beam(steel, [s * .5, -.05, 0], [s * .5, .07, 0], .018); p.beam(bright, [s * .5, .07, 0], [s * .47, .09, 0], .012); }
  root.add(p.build('noose-pegs', metal));
  const wire = new T.Mesh(new T.TorusGeometry(.5, .0035, 5, 64).rotateX(Math.PI / 2), new T.MeshStandardMaterial({color: 0xaeb8bf, roughness: .2, metalness: .5, transparent: true, opacity: .5})); wire.position.y = .035;
  const cord = new T.Mesh(new T.CylinderGeometry(.005, .005, 1, 5).translate(0, .5, 0), wire.material); cord.visible = false; cord.frustumCulled = false;
  root.add(wire, cord); root.userData = {wire, cord}; return root;
}

/** One vial with red fire inside, drawn apart into two needles. `apart(k)`: 0 whole, 1 in both hands. */
export function shardModel() {
  const root = new T.Group(), halves = [-1, 1].map(s => {
    const p = new Panels(), y = (k: number) => s * k;
    const turned = (points: [number, number][], color: number, lit = false) => p.add(new T.LatheGeometry((s > 0 ? points : [...points].reverse()).map(([r, h]) => new T.Vector2(r, y(h))), 18), color, 0, 0, 0, lit);
    turned([[.001, .004], [.0135, .004], [.0135, .088], [.001, .088]], red, true);
    turned([[.018, .086], [.021, .094], [.021, .118], [.015, .126], [.001, .126]], dark); turned([[.0185, .0], [.0195, .006], [.0185, .014], [.014, .014]], steel);
    for (let i = 0; i < 4; i++) { const a = (i + (s > 0 ? 0 : .5)) / 4 * TAU; p.beam(steel, [cos(a) * .0165, y(.01), sin(a) * .0165], [cos(a) * .0165, y(.09), sin(a) * .0165], .005); }
    p.add(new T.ConeGeometry(.005, .062, 8).rotateX(s > 0 ? Math.PI : 0), bright, 0, -y(.03), 0);
    const g = worn(p.build('shard-half', metal), .5); root.add(g); return g;
  });
  root.userData.apart = (k: number) => halves.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * .11 * k, s * .035 * Math.min(1, k * 4), 0); g.rotation.z = s * 1.25 * k; });
  root.userData.apart(0); return root;
}

/** Scaled grip bent like a spine, a glass drum of green fluid lying under it, a long needle ahead. */
export function samplerModel() {
  const root = new T.Group(), p = new Panels();
  const spine: [number, number, number][] = [[.055, .015, .024], [.044, .05, .023], [.03, .09, .021], [.012, .13, .02], [-.012, .165, .022], [-.03, .188, .027]];
  p.loft(dark, spine.map(([z, y, r]) => ring(r, 0, 10).map(([x, , w]): XYZ => [x * .8, y + w * .25, z + w])));
  for (let i = 0; i < 6; i++) { const u = i / 5 * 4.6, k = Math.floor(u), f = u - k, [z0, y0, r0] = spine[k], [z1, y1, r1] = spine[k + 1], z = z0 + (z1 - z0) * f, y = y0 + (y1 - y0) * f, r = r0 + (r1 - r0) * f; p.add(new T.SphereGeometry(r * .82, 12, 8).scale(1.02, .72, .95), i % 2 ? 0x565e66 : 0x4a5159, 0, y, z - .008); }
  p.beam(steel, [.0, .02, .078], [0, .17, .008], .008); p.box(dark, 0, .2, -.035, .046, .03, .066); p.box(steel, 0, .218, -.04, .036, .01, .05); p.add(new T.CylinderGeometry(.009, .009, .05, 12).rotateZ(Math.PI / 2), bright, 0, .2, -.05);
  p.beam(steel, [0, .012, .1], [0, .0, -.02], .016);
  p.add(new T.CylinderGeometry(.034, .034, .02, 24).rotateX(Math.PI / 2), black, 0, -.022, .06); p.add(new T.TorusGeometry(.024, .004, 6, 24), steel, 0, -.022, .071); p.add(new T.CylinderGeometry(.031, .025, .014, 20).rotateX(Math.PI / 2), dark, 0, -.022, -.03);
  p.add(new T.CylinderGeometry(.02, .02, .074, 18).rotateX(Math.PI / 2), green, 0, -.022, .013, true);
  p.loft(steel, ([[-.036, .017], [-.06, .02], [-.085, .016], [-.1, .02], [-.112, .009]] as [number, number][]).map(([z, r]) => ring(r, 0, 12).map(([x, , w]): XYZ => [x, -.022 - w, z])).reverse());
  p.add(new T.CylinderGeometry(.0028, .0012, .1, 8).rotateX(-Math.PI / 2), bright, 0, -.022, -.16);
  const glass = new T.Mesh(new T.CylinderGeometry(.03, .03, .078, 24, 1, true).rotateX(Math.PI / 2), new T.MeshStandardMaterial({color: 0xcfe8dc, roughness: .08, metalness: 0, transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false})); glass.position.set(0, -.022, .012);
  root.add(worn(p.build('sampler', metal), .6), glass); return root;
}

/** Ribbed segments narrowing on four splayed claws, a red cap. Through the mask a green flag flies from it. */
export function beaconModel() {
  const root = new T.Group(), p = new Panels(), tone = 0x6f8790;
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + .5, c = cos(a), s = sin(a);
    p.loft(tone, ([[.03, .1, .018], [.075, .092, .016], [.115, .05, .011], [.135, 0, .002]] as XYZ[]).map(([r, y, w]): XYZ[] => [[c * r - s * w, y, s * r + c * w], [c * r + s * w, y, s * r - c * w], [c * (r - w) + s * w * .5, y - w, s * (r - w) - c * w * .5], [c * (r - w) - s * w * .5, y - w, s * (r - w) + c * w * .5]]));
  }
  let y = .08;
  for (const [r, h] of [[.056, .1], [.049, .095], [.043, .09]]) {
    p.add(new T.LatheGeometry([[r * .72, 0], [r, .012], [r * .94, h * .3], [r * .82, h * .72], [r * .98, h * .84], [r * .7, h]].map(q => new T.Vector2(...q as [number, number])), 20), tone, 0, y, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.beam(dark, [cos(a) * r * .97, y + h * .22, sin(a) * r * .97], [cos(a) * r * .86, y + h * .74, sin(a) * r * .86], .007); }
    y += h * .95;
  }
  p.add(new T.CylinderGeometry(.03, .026, .03, 16), dark, 0, y + .012, 0); p.add(new T.SphereGeometry(.024, 16, 8, 0, TAU, 0, Math.PI / 2), red, 0, y + .026, 0, true);
  root.add(worn(p.build('beacon', {roughness: .5, metalness: .28}), .7));
  const flag = new T.Group(), q = new Panels(), top = y + .04;
  for (const [a, b] of [[[0, top, 0], [-.12, top + .34, 0]], [[0, top, 0], [.13, top + .32, 0]], [[-.12, top + .34, 0], [.13, top + .32, 0]], [[.13, top + .32, 0], [.24, top + .86, 0]]] as [XYZ, XYZ][]) q.beam(green, a, b, .012, true);
  for (const at of [[0, top, 0], [-.12, top + .34, 0], [.13, top + .32, 0]] as XYZ[]) q.add(new T.IcosahedronGeometry(.032, 1), green, ...at, true);
  flag.add(q.build('flag-frame'));
  const N = 18, M = 8, cloth = new T.PlaneGeometry(1, 1, N, M), light = new Float32Array(cloth.attributes.position.count * 3);
  for (let i = 0; i < light.length / 3; i++) { const u = (i % (N + 1)) / N, v = Math.floor(i / (N + 1)) / M, k = u ** 1.5 * (.35 + .5 * Math.abs(sin(v * 19))); light.set([k * .35, k, k * .35], i * 3); }
  cloth.setAttribute('color', new T.BufferAttribute(light, 3));
  const sheet = new T.Mesh(cloth, flame(0xffffff, .9)); (sheet.material as T.MeshBasicMaterial).vertexColors = true; sheet.frustumCulled = false;
  // The mark of the clan: a broken ring, three claws through it. Never a letter.
  const mark = new Panels(), arc = (from: number, to: number) => { for (let i = 0; i < 12; i++) { const a = from + (to - from) * i / 12, b = from + (to - from) * (i + 1) / 12; mark.beam(green, [cos(a) * .12, sin(a) * .12, 0], [cos(b) * .12, sin(b) * .12, 0], .016, true); } };
  arc(.5, 2.5); arc(2.9, 5.9); for (const x of [-.055, 0, .055]) mark.loft(green, [[[x - .012, .09, 0], [x + .012, .09, 0], [x + .012, .09, .004]], [[x + .012, -.02, 0], [x + .03, -.02, 0], [x + .03, -.02, .004]], [[x + .004, -.15, 0], [x + .008, -.15, 0], [x + .008, -.15, .004]]] as XYZ[][], true);
  const sign = mark.build('flag-mark'); sign.position.set(-.08, top + .62, .05);
  flag.add(sheet, sign); root.add(flag);
  /** The cloth streams from the leaning pole. */
  const wave = (t: number) => { const at = cloth.attributes.position; for (let i = 0; i < at.count; i++) { const u = (i % (N + 1)) / N, v = Math.floor(i / (N + 1)) / M, far = 1 - u, px = .14 + .1 * (1 - v), py = top + .37 + .48 * (1 - v); at.setXYZ(i, px - far * 1.05, py - far * .07 + .03 * far * sin(far * 6 - t * 3), .09 * far * sin(far * 7 - t * 4 + v)); } at.needsUpdate = true; };
  wave(0); root.userData = {flag, wave}; return root;
}

/** Long keel of bronze and black plates worn on the forearm, sharp at the fingers, a slit for its small disc. Fingers towards -z. */
export function keelModel() {
  const root = new T.Group(), p = new Panels();
  p.loft(bronze, ([[-.2, .006, .004], [-.15, .032, .016], [-.05, .05, .03], [.07, .052, .034], [.13, .04, .024]] as XYZ[]).map(([z, w, h]): XYZ[] => [[-w, 0, z], [-w * .78, h * .7, z], [0, h, z], [w * .78, h * .7, z], [w, 0, z]]).reverse());
  for (const s of [-1, 1]) {
    p.loft(black, ([[-.17, .02, .008], [-.06, .058, .012], [.09, .064, .014], [.15, .05, .006]] as XYZ[]).map(([z, x, h]): XYZ[] => [[s * x, 0, z], [s * (x + .012), h, z], [s * (x - .012), h + .01, z], [s * (x - .02), 0, z]]).map(r => s > 0 ? r : r.reverse()));
    for (let i = 0; i < 4; i++) p.beam(0xb58a55, [s * .012, .026 + i * .003, -.09 + i * .045], [s * .036, .018 + i * .003, -.07 + i * .045], .005);
    p.beam(red, [s * .021, .036, .02], [s * .021, .037, .085], .004, true);
  }
  p.box(0x0c0d0e, 0, .012, -.175, .034, .006, .03); p.beam(0xb58a55, [0, .034, -.1], [0, .038, .1], .007);
  root.add(worn(p.build('keel', {roughness: .4, metalness: .35}), .7));
  // It slides whole out of the gauntlet.
  telescopic(root, {ahead: [[-.15, .19]]}); return root;
}
/** The disc it spits: six hooked teeth, no wider than a coin of old. */
export function dartModel() {
  const p = new Panels(), rim = (r: number, turn: number, y: number): XYZ[] => Array.from({length: 24}, (_, i): XYZ => { const a = -(i / 24) * TAU, k = i % 4 / 4; return [cos(a - turn) * r * (1 - .3 * k), y, sin(a - turn) * r * (1 - .3 * k)]; });
  p.loft(bright, [rim(.03, 0, -.002), rim(.034, .05, 0), rim(.03, 0, .002)]); p.add(new T.TorusGeometry(.012, .002, 6, 20).rotateX(Math.PI / 2), red, 0, .002, 0, true); return p.build('dart', {roughness: .2, metalness: .5});
}

/** A marble of dark mirror with one raised seam and a lip of light. */
export function pearlModel() {
  const root = new T.Group(), p = new Panels(), r = .019;
  p.add(new T.SphereGeometry(r, 32, 20), 0x56636b, 0, 0, 0); p.add(new T.SphereGeometry(r * 1.05, 32, 8, 0, TAU, 0, .95), 0x8d9aa2, 0, 0, 0);
  tube(p, Array.from({length: 13}, (_, i): XYZ => { const a = i / 12 * TAU; return [cos(a) * r * 1.03, sin(a * 2) * .0045, sin(a) * r * 1.03]; }), .0013, 0xc9f4ff, true);
  root.add(p.build('pearl', {roughness: .12, metalness: .55})); return root;
}

/** A dark grip that forks into two long pale tusks; the light burns where they face each other. Tip towards -z. */
export function flayerModel() {
  const root = new T.Group(), p = new Panels(), pale = 0x9fb0b4;
  p.loft(dark, ([[.13, .012], [.115, .018], [.05, .015], [0, .02], [-.03, .017]] as [number, number][]).map(([z, r]) => ring(r, 0, 10).map(([x, , w]): XYZ => [x, -w, z])).reverse());
  for (let i = 0; i < 5; i++) p.add(new T.TorusGeometry(.0168, .003, 6, 18), black, 0, 0, .1 - i * .018);
  for (const s of [-1, 1]) {
    tube(p, [[s * .006, 0, -.01], [s * .055, .004, -.045], [s * .082, .008, -.105], [s * .074, .006, -.17], [s * .045, 0, -.225]], .0145, pale, false, .82);
    for (let i = 0; i < 4; i++) p.beam(steel, [s * (.05 + .009 * i), .012, -.045 - i * .022], [s * (.066 + .007 * i), .014, -.036 - i * .022], .004);
    p.beam(red, [s * .066, .012, -.1], [s * .063, .01, -.16], .003, true);
  }
  p.add(new T.SphereGeometry(.008, 14, 10), red, 0, .012, -.028, true);
  const beam = new T.Mesh(new T.CylinderGeometry(.0022, .0008, .17, 6).rotateX(Math.PI / 2), flame(0xff3a2a)); beam.position.set(0, .006, -.115);
  root.add(worn(p.build('flayer', {roughness: .45, metalness: .2}), .8), beam); root.userData = {beam}; return root;
}

/** Ringed drum of red clay and lacquer: carved dome, tusks behind, the skull of a great beast in front. It never touches the ground. */
export function shrineModel() {
  const root = new T.Group(), p = new Panels(), clay = 0x9c4326, ember = 0x6e2a18, N = 28;
  const profile: [number, number][] = [[.12, 0], [.3, .05], [.46, .13], [.5, .17], [.44, .2], [.56, .25], [.6, .31], [.58, .35], [.5, .38], [.54, .42], [.52, .48], [.42, .52], [.3, .53]];
  profile.slice(1).forEach(([r, y], i) => { const [r0, y0] = profile[i]; p.loft(i % 3 === 1 ? black : i % 2 ? ember : clay, [ring(r0, y0, N), ring(r, y, N)]); });
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = cos(a), s = sin(a); p.beam(0xc46a38, [c * .575, .26, s * .575], [c * .6, .34, s * .6], .022); if (i % 2) p.beam(bronze, [c * .32, .06, s * .32], [c * .47, .15, s * .47], .024); }
  // The dome: scales in three crowns, like the skin of a cone.
  p.add(new T.SphereGeometry(.31, 28, 12, 0, TAU, 0, Math.PI / 2).scale(1, .42, 1), 0x2b2320, 0, .52, 0);
  for (const [r, y, n, h] of [[.3, .56, 14, .1], [.2, .625, 11, .09], [.1, .665, 7, .075]]) for (let i = 0; i < n; i++) { const a = (i + (n % 2) * .5) / n * TAU; p.add(new T.ConeGeometry(h * .52, h * 1.5, 4).rotateY(.78).scale(1, 1, .6).rotateX(-.75).rotateY(-a + Math.PI / 2), i % 2 ? 0x8d7a64 : 0x73614f, cos(a) * r, y, sin(a) * r); }
  for (const [a, k] of [[-2.35, .8], [-1.95, 1.05], [-1.57, 1.2], [-1.19, 1.05], [-.79, .8]]) { const c = cos(a), s = sin(a); tube(p, [[c * .5, .4, s * .5], [c * .68, .46, s * .68], [c * .76, .46 + .2 * k, s * .76], [c * .66, .46 + .42 * k, s * .66]], .05 * k, bone, false, .93); }
  for (const a of [.35, 2.79, -.25, 3.39]) { const c = cos(a), s = sin(a); tube(p, [[c * .56, .3, s * .56], [c * .7, .3, s * .7], [c * .73, .42, s * .73]], .028, bone, false, .9); }
  // The skull: long muzzle, two hollow eyes, teeth, horns laid back.
  p.loft(0xb79a72, ([[.42, .1, .09, .4], [.56, .15, .12, .42], [.7, .13, .1, .41], [.84, .085, .065, .37], [.98, .05, .03, .335]] as [number, number, number, number][]).map(([z, w, h, y]): XYZ[] => Array.from({length: 10}, (_, i): XYZ => { const a = i / 10 * TAU; return [cos(a) * w, y + sin(a) * h, z]; })));
  p.loft(0x9c7f5a, ([[.5, .09, .035, .27], [.72, .08, .03, .255], [.93, .04, .018, .25]] as [number, number, number, number][]).map(([z, w, h, y]): XYZ[] => Array.from({length: 8}, (_, i): XYZ => { const a = i / 8 * TAU; return [cos(a) * w, y + sin(a) * h, z]; })));
  for (const s of [-1, 1]) {
    p.add(new T.SphereGeometry(.036, 14, 10), 0x0d0705, s * .1, .47, .67); p.add(new T.SphereGeometry(.013, 10, 8), 0xff6a20, s * .117, .478, .69, true);
    tube(p, [[s * .1, .51, .55], [s * .22, .6, .5], [s * .33, .63, .36], [s * .36, .74, .24]], .034, bone, false, .92);
    for (let i = 0; i < 5; i++) { const z = .74 + i * .05; p.add(new T.ConeGeometry(.009, .05, 6).rotateX(Math.PI), 0xe8dcc0, s * (.082 - i * .011), .32 - i * .006, z); p.add(new T.ConeGeometry(.008, .042, 6), 0xe8dcc0, s * (.074 - i * .01), .285, z + .02); }
  }
  root.add(worn(p.build('shrine', {roughness: .68, metalness: .08}), .9));
  const lift = new T.Mesh(new T.CylinderGeometry(.34, .5, .3, 32, 1, true), flame(0xff7a30, .14)); lift.position.y = -.12; root.add(lift); root.userData = {lift}; return root;
}
