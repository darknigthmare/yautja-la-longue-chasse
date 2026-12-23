import * as T from 'three';
import {Panels} from './Panels';
import {worn} from './ExoGadgetView';
import type {CareKind} from './exoBody';
import {glow} from './ExoTechModels';

/** What the hunters of the films close a wound with. Every tool works at the origin, points to −z and is held further back, along +z. Metres. */
export type CareKit = CareKind;
export type CareTool = 'vial' | 'syringe' | 'clamp' | 'spatula' | 'needle' | 'stapler' | 'torch' | 'leaf';
type XYZ = [number, number, number];
const {PI, sin, cos} = Math, black = 0x24282b, dark = 0x3a4046, steel = 0x858d93, bright = 0xc3c9cc, brass = 0x8a7448, green = 0x6dff1c, blue = 0x2a5cff, bone = 0xc8bda2;
const V = (a: XYZ) => new T.Vector3(...a), chrome = {roughness: .24, metalness: .45}, dull = {roughness: .55, metalness: .3};
/** A turned rod between two points. */
function rod(p: Panels, color: number, a: XYZ, b: XYZ, r0: number, r1 = r0, lit = false, sides = 14) {
  const from = V(a), way = V(b).sub(from), g = new T.CylinderGeometry(r1, r0, way.length(), sides, 1);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())); const m = from.addScaledVector(way, .5); p.add(g, color, m.x, m.y, m.z, lit);
}
const ring = (p: Panels, color: number, z: number, r: number, thick: number, y = 0) => p.add(new T.TorusGeometry(r, thick, 8, 24), color, 0, y, z);
/** A bent bar through several points. */
function bent(p: Panels, color: number, points: XYZ[], r: number, end = r) {
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V)), 22, r, 9), at = g.getAttribute('position'), c = new T.CatmullRomCurve3(points.map(V)), q = new T.Vector3();
  if (end !== r) for (let i = 0; i < at.count; i++) { const t = Math.floor(i / 10) / 22, k = 1 + (end / r - 1) * t; c.getPointAt(t, q); at.setXYZ(i, q.x + (at.getX(i) - q.x) * k, q.y + (at.getY(i) - q.y) * k, q.z + (at.getZ(i) - q.z) * k); }
  g.computeVertexNormals(); p.add(g, color, 0, 0, 0);
}
const glass = (color: number, r: number, long: number, z: number) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, long, 18).rotateX(PI / 2), new T.MeshStandardMaterial({color, transparent: true, opacity: .42, roughness: .05, metalness: .1, emissive: color, emissiveIntensity: .22, depthWrite: false})); m.position.z = z; return m; };

/** `grip`: how far behind the point the fist closes. */
export function careTool(kind: CareTool): T.Group {
  const root = new T.Group(), p = new Panels(); let grip = .14, finish: {roughness: number; metalness: number} = chrome;
  if (kind === 'vial') {
    // A steel tube with a slanted mouth.
    rod(p, bright, [0, 0, .012], [0, 0, .1], .0105, .0125); rod(p, steel, [0, 0, .1], [0, 0, .128], .0125, .009); ring(p, steel, .03, .0125, .0018); ring(p, steel, .086, .0138, .0018); rod(p, green, [0, 0, .004], [0, 0, .013], .0088, .0088, true); grip = .08;
  } else if (kind === 'syringe') {
    // Three bars around the glass, a ringed barrel, the pierced trigger frame and its hose.
    for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .5; rod(p, bright, [cos(a) * .0145, sin(a) * .0145, .022], [cos(a) * .0145, sin(a) * .0145, .112], .003); }
    rod(p, bright, [0, 0, 0], [0, 0, .014], .0035, .008); rod(p, steel, [0, 0, .014], [0, 0, .026], .0175, .0175); rod(p, steel, [0, 0, .108], [0, 0, .126], .018, .0165); rod(p, bright, [0, 0, .126], [0, 0, .205], .0118); for (const z of [.14, .158, .19]) ring(p, steel, z, .0128, .0026);
    rod(p, steel, [0, 0, .205], [0, 0, .262], .006); rod(p, dark, [0, 0, .258], [0, 0, .272], .0105);
    for (const s of [-1, 1]) bent(p, s < 0 ? bright : 0xe4e7e6, [[0, -.006, .15], [s * .022, -.03, .162], [s * .012, -.055, .186], [s * .034, -.082, .176]], .0052, .0034); p.box(0xe4e7e6, 0, -.03, .17, .03, .026, .005);
    bent(p, black, [[0, -.04, .178], [0, -.075, .23], [.02, -.06, .3], [.05, .0, .34]], .0058); root.add(glass(0x9fd8d8, .0118, .082, .067)); grip = .165;
  } else if (kind === 'clamp') {
    // Two hooked jaws on one pivot, two bowed handles.
    for (const s of [-1, 1]) {
      const jaw = new T.Group(), q = new Panels(); q.add(new T.CylinderGeometry(.0125, .0125, .007, 20), s < 0 ? steel : bright, 0, s * .0035, 0);
      bent(q, bright, [[0, s * .003, 0], [s * .02, s * .003, -.022], [s * .021, 0, -.048], [s * .003, 0, -.07]], .0052, .0022); bent(q, steel, [[0, s * .003, 0], [-s * .014, s * .003, .025], [-s * .031, 0, .06], [-s * .026, 0, .1]], .0052, .004);
      q.add(new T.TorusGeometry(.0135, .003, 8, 22).rotateX(PI / 2), bright, -s * .029, 0, .113); jaw.add(q.build('jaw', chrome)); jaw.position.z = .07; jaw.name = 'jaw' + s; root.add(jaw);
    }
    grip = .165;
  } else if (kind === 'spatula') {
    rod(p, bright, [0, 0, .035], [0, 0, .19], .0032, .0046); p.add(new T.SphereGeometry(.017, 18, 10).scale(1, .32, 1.7), bright, 0, 0, .018); ring(p, steel, .15, .006, .0018);
    const gel = new T.Mesh(new T.IcosahedronGeometry(.0145, 3), new T.MeshStandardMaterial({color: 0x1636b8, emissive: blue, emissiveIntensity: .75, roughness: .12})), at = gel.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) { const n = 1 + .3 * sin(at.getX(i) * 610) * cos(at.getZ(i) * 540); at.setXYZ(i, at.getX(i) * n, Math.max(-.2, at.getY(i) * n * .8), at.getZ(i) * n * 1.25); } gel.geometry.computeVertexNormals(); gel.position.set(0, .009, .012); gel.name = 'gel'; root.add(gel); grip = .15;
  } else if (kind === 'needle') {
    // A hand long, winged like a bone, and a point that goes deep.
    rod(p, bright, [0, 0, 0], [0, 0, .105], .0008, .0024); rod(p, steel, [0, 0, .1], [0, 0, .128], .007, .019); rod(p, steel, [0, 0, .222], [0, 0, .24], .021, .017); rod(p, bright, [0, 0, .236], [0, 0, .31], .0042); p.add(new T.SphereGeometry(.011, 14, 10), bone, 0, 0, .314);
    for (const s of [-1, 1]) { bent(p, bone, [[s * .012, 0, .232], [s * .045, .004, .222], [s * .066, .008, .195], [s * .05, .004, .168]], .0085, .003); bent(p, bone, [[s * .012, 0, .236], [s * .036, .002, .262], [s * .05, .004, .29]], .0062, .0022); rod(p, bright, [s * .017, 0, .124], [s * .017, 0, .226], .0026); }
    root.add(glass(0x63c9ff, .0155, .096, .175)); grip = .19;
  } else if (kind === 'stapler') {
    rod(p, dark, [0, 0, .01], [0, 0, .06], .0095, .013); for (const s of [-1, 1]) rod(p, bright, [s * .009, 0, 0], [s * .009, 0, .03], .0018, .0032); rod(p, black, [0, 0, .06], [0, 0, .165], .019, .0205); rod(p, steel, [0, .021, .03], [0, .021, .16], .0048);
    for (let i = 0; i < 6; i++) p.add(new T.CylinderGeometry(.0245, .0245, .0032, 26).rotateX(PI / 2), i % 2 ? steel : dark, 0, 0, .07 + i * .0085); rod(p, dark, [0, -.012, .128], [0, -.082, .165], .0125, .0105); bent(p, steel, [[0, -.02, .1], [0, -.042, .096], [0, -.056, .112]], .0032); rod(p, 0x4ad2ff, [0, .0265, .1], [0, .0265, .128], .0022, .0022, true); finish = dull; grip = .15;
  } else if (kind === 'torch') {
    rod(p, bone, [0, 0, .014], [0, 0, .05], .0075, .0125); rod(p, 0xffa24a, [0, 0, .004], [0, 0, .015], .0042, .0062, true); rod(p, dark, [0, 0, .05], [0, 0, .15], .0165, .0145); for (const z of [.062, .084, .106]) ring(p, brass, z, .0172, .0026); bent(p, dark, [[0, -.008, .118], [0, -.045, .134], [0, -.085, .15]], .0135, .0115); bent(p, brass, [[0, -.016, .088], [0, -.038, .086], [0, -.05, .104]], .003);
    rod(p, bone, [0, .018, .06], [0, .018, .14], .0042, .0026); finish = dull; grip = .14;
  } else {
    // A thick leaf folded in two: sticky, red, it stretches when it is torn.
    const g = new T.PlaneGeometry(.075, .13, 12, 18).rotateX(-PI / 2), at = g.getAttribute('position'), tint = new Float32Array(at.count * 3), c = new T.Color(), a = new T.Color(0xe23a10), b = new T.Color(0x86a07a);
    for (let i = 0; i < at.count; i++) { const x = at.getX(i) / .0375, z = at.getZ(i) / .065, w = Math.sqrt(Math.max(0, 1 - z * z * .96)); at.setXYZ(i, x * .034 * w, .012 * x * x - .004 * sin(z * 5) + .0016 * sin(x * 9 + z * 14), at.getZ(i) + .06); c.copy(a).lerp(b, T.MathUtils.smoothstep(Math.abs(x) + .25 * sin(z * 7), .55, 1)); c.toArray(tint, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(tint, 3)); g.computeVertexNormals(); root.add(new T.Mesh(g, new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: .22, emissive: 0x7a1602, emissiveIntensity: .35}))); grip = .1; root.userData.grip = grip; return root;
  }
  if (kind !== 'clamp') root.add(p.build('care-' + kind, finish)); root.userData.grip = grip; return root;
}

const hex = (w: number, d: number) => (k: number, y: number): XYZ[] => ([[-w, 0], [-w * .62, -d], [w * .62, -d], [w, 0], [w * .62, d], [-w * .62, d]] as [number, number][]).map(([x, z]): XYZ => [x * k, y, z * k]);
/** The case on the ground. `userData.open(k)`; undefined for those who carry none. */
export function careCase(kit: CareKit): T.Group | undefined {
  if (kit === 'torch' || kit === 'leaves') return;
  const root = new T.Group(), p = new Panels(), lid = new T.Group(), q = new Panels(), W = kit === 'stapler' ? .15 : .2, D = kit === 'stapler' ? .085 : .12, at = hex(W, D);
  if (kit === 'burner') {
    // Two shells that part like an egg.
    const shells = [-1, 1].map(s => {
      const g = new T.Group(), h = new Panels(), dome = new T.SphereGeometry(1, 30, 16, 0, PI * 2, 0, PI / 2).scale(.2, .055, .125).rotateX(PI); h.add(dome, black, 0, .056, 0); h.add(new T.TorusGeometry(1, .035, 6, 34).rotateX(PI / 2).scale(.2, .12, .125), dark, 0, .056, 0); h.add(new T.CylinderGeometry(1, 1, .004, 34).scale(.19, 1, .117), 0x14171a, 0, .05, 0);
      for (let i = 0; i < 4; i++) { const x = -.12 + i * .075; if (s < 0) rod(h, i % 2 ? bright : steel, [x, .06, -.06], [x + .015, .06, .07], .0075, .005); else bent(h, i % 2 ? steel : bright, [[x, .058, -.05], [x + .028, .062, -.01], [x - .006, .062, .03], [x + .02, .058, .065]], .0042, .0026); }
      if (s > 0) h.add(new T.CylinderGeometry(.026, .026, .004, 26), bright, .1, .061, -.02); g.add(h.build('care-shell', dull)); const hinge = new T.Group(); hinge.position.z = s * .002; g.position.z = s * .127; hinge.add(g); root.add(hinge); return hinge;
    });
    root.userData.open = (k: number) => { shells[1].rotation.x = -PI * .96 * (1 - k); shells[1].position.y = .112 * (1 - k); };
    return root;
  }
  p.loft(black, [at(.94, 0), at(1, .02), at(1, .058)]); p.loft(0x101315, [at(.93, .0585), at(.92, .0595)]); p.loft(dark, [at(1.03, .05), at(1.03, .058)]);
  if (kit === 'field') {
    // As in the jungle: the hooked retractor in the base, mirror, hooks and forceps in the lid.
    bent(p, steel, [[-.12, .066, -.05], [-.08, .068, -.01], [-.09, .068, .03], [-.13, .066, .07]], .0062, .004); bent(p, bright, [[-.03, .066, -.05], [-.07, .068, -.01], [-.05, .068, .03], [-.01, .066, .07]], .0062, .004); p.add(new T.CylinderGeometry(.017, .017, .012, 20), bright, -.075, .069, -.008); rod(p, steel, [-.1, .07, -.045], [-.05, .07, -.052], .005);
    bent(p, dark, [[.03, .062, .08], [.05, .066, .02], [.045, .066, -.04], [.02, .062, -.085]], .0085); p.box(0x15181a, .1, .062, 0, .09, .004, .15);
  } else { for (let i = 0; i < 4; i++) rod(p, i % 2 ? bright : steel, [-.08 + i * .04, .066, -.05], [-.075 + i * .04, .066, .05], .0065, .005); }
  q.loft(dark, [at(1, 0), at(1, .014), at(.86, .032)]); const tray = new Panels(); tray.loft(0x121517, [at(.94, -.001), at(.94, -.003)]);
  if (kit === 'field') { tray.add(new T.CylinderGeometry(.024, .024, .005, 28), bright, -.035, -.006, -.05); rod(tray, steel, [-.035, -.006, -.028], [-.02, -.006, .06], .0048, .0038); bent(tray, steel, [[-.085, -.006, -.07], [-.075, -.006, 0], [-.07, -.006, .05], [-.045, -.006, .068], [-.035, -.006, .04]], .0044, .0024); tray.add(new T.CylinderGeometry(.013, .013, .004, 20), bright, .055, -.006, -.065); for (const s of [-1, 1]) rod(tray, bright, [.075, -.006, -.035], [.075 + s * .022, -.006, .06], .0052, .0028); rod(tray, steel, [.052, -.006, -.04], [.098, -.006, -.04], .004); }
  const leaf = new T.Group(); leaf.add(worn(q.build('care-lid', dull), .85), tray.build('care-tray', {roughness: .34, metalness: .4})); leaf.position.z = D; lid.add(leaf); lid.position.set(0, .06, -D); root.add(worn(p.build('care-case', dull), .8), lid);
  root.userData.open = (k: number) => { lid.rotation.x = -1.95 * k; }; return root;
}
/** A fan of thin plates around a ribbed cup, and the flame that turns anything into balm. */
export function burnerModel() {
  const root = new T.Group(), p = new Panels(), fan = new T.Group(); rod(p, steel, [0, 0, 0], [0, .012, 0], .03, .026, false, 24); rod(p, dark, [0, .012, 0], [0, .034, 0], .031, .02, false, 24); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; p.beam(bright, [cos(a) * .031, .012, sin(a) * .031], [cos(a) * .02, .036, sin(a) * .02], .0026); }
  for (let i = 0; i < 8; i++) { const g = new T.RingGeometry(.028, .125, 6, 3, i / 8 * 2 * PI, 2 * PI / 8 + .05).rotateX(-PI / 2), at = g.getAttribute('position'); for (let j = 0; j < at.count; j++) { const r = Math.hypot(at.getX(j), at.getZ(j)); at.setY(j, .01 + .034 * ((r - .028) / .097) ** 2 + (i % 2) * .0016); } g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({color: 0xb9b3a4, side: T.DoubleSide, roughness: .4, metalness: .3})); fan.add(m); }
  const fire = new T.Group(); for (const [c, r, h] of [[0xffd98a, .026, 3.4], [0xf6ffe8, .014, 4.6]] as const) { const m = glow(c, r); m.scale.y = h; m.position.y = .036 + r * h * .72; fire.add(m); } root.add(p.build('burner', dull), fan, fire);
  root.userData = {fan, fire}; return root;
}
/** Three small clamps that stay in the flesh. */
export function pinsModel() {
  const p = new Panels(); for (let i = 0; i < 3; i++) { const y = (i - 1) * .026; rod(p, bright, [-.017, y, 0], [.017, y + .003, 0], .0026); for (const s of [-1, 1]) rod(p, bright, [s * .017, y, 0], [s * .0155, y, .012], .0026, .0014); } return p.build('pins', chrome);
}
