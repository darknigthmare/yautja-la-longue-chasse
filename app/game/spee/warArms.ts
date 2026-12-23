import * as T from 'three';
import {Smith} from './ExoArsenalModels';

/** What the two warbands carry, drawn after the unit portraits of the clan war. `-z` is forward, `y` is up, the fist is the origin. */
const bronze = 0xb07030, dark = 0x4a3a30, plate = 0x57493d, wood = 0x5e2f1c, steel = 0xb9b2a8;
const rod = (r: number, long: number, sides = 10) => new T.CylinderGeometry(r, r, long, sides).rotateX(Math.PI / 2);
const point = [[0, .02], [.05, .034], [.07, .085], [.1, .07], [.34, 0], [.1, -.07], [.07, -.085], [.05, -.034], [0, -.02]] as const;

/** A shaft of wrapped bronze with a barbed leaf point; the double one carries a longer point at each end. */
function lance(twin: boolean) {
  const s = new Smith(), long = 2.05, at = twin ? 0 : .25;
  s.add(rod(.021, long), bronze, 0, 0, -at);
  for (let i = 0; i < 7; i++) { const z = -at - long / 2 + .12 + i * (long - .24) / 6; s.add(rod(.03, .05), i % 2 ? 0x8a5424 : 0xc4843c, 0, 0, z); }
  for (let i = 0; i < 24; i++) s.add(new T.TorusGeometry(.0225, .005, 5, 10), i % 2 ? 0x7c4a20 : 0xbd8040, 0, 0, -at - .84 + i * .073);
  const head = (sign: 1 | -1, k: number) => {
    const m = new Smith(); m.blade(point.map(([u, v]) => [u * k, v]), {color: steel, edge: 0xf0e8dc, thick: .02, bevel: .012}); m.blade([[.06, .03], [.22 * k, 0], [.06, -.03]], {color: 0x6a2c1c, edge: 0x8a4028, thick: .024, bevel: .004});
    const g = m.finish('point', .3, .45, .4) as T.Group; g.rotation.y = sign < 0 ? Math.PI : 0; g.position.z = sign * (-long / 2) - at; return g;
  };
  const g = s.finish('shaft', .45, .4, .6) as T.Group; g.add(head(1, 1)); if (twin) g.add(head(-1, 1.15));
  return g;
}
/** As tall as the chest is high: six sides, chevrons of leather and metal between bronze ribs. The arm holds it from behind. */
function shield() {
  const s = new Smith(), w = .3, top = .72, mid = .5, low = -.62, tip = -.86;
  const face = (k: number, z: number, thick: number, color: number) => { const p = new T.Shape(([[-w, mid], [0, top], [w, mid], [w * .94, low], [0, tip], [-w * .94, low]] as const).map(([x, y]) => new T.Vector2(x * k, y * k))); s.add(new T.ExtrudeGeometry(p, {depth: thick, bevelEnabled: true, bevelSize: .012, bevelThickness: .01, bevelSegments: 2}), color, 0, 0, z); };
  face(1, -.02, .03, bronze); face(.9, -.045, .03, plate);
  s.beam(bronze, [0, top * .92, -.06], [0, tip * .92, -.06], .034);
  for (const y of [.36, .02, -.32]) for (const x of [-1, 1]) { s.beam(bronze, [0, y - .13, -.058], [x * w * .9, y + .06, -.052], .026); s.beam(0x3c3028, [x * .05, y - .02, -.05], [x * w * .72, y + .12, -.05], .012); }
  s.add(rod(.05, .05, 14), 0xc4843c, 0, .19, -.06);
  s.box(dark, 0, .02, .05, .05, .3, .04);
  return s.finish('shield', .48, .42, .8) as T.Group;
}
/** Four long barrels under a sleeve, a wooden stock: the gun of the young. */
function rifle() {
  const s = new Smith();
  for (const [x, y] of [[-.022, .02], [.022, .02], [-.022, -.024], [.022, -.024]] as const) { s.add(rod(.014, .78), 0x6c6662, x, y, -.52); s.add(rod(.019, .05), steel, x, y, -.9); }
  for (const z of [-.24, -.5, -.76]) s.box(dark, 0, 0, z, .09, .096, .05);
  s.box(0x5b514a, 0, .004, -.06, .085, .12, .3); s.add(rod(.026, .3), 0x4a423d, 0, .095, -.12); s.box(wood, 0, -.03, .22, .06, .13, .34); s.box(wood, 0, -.075, .36, .06, .17, .08);
  s.box(wood, 0, -.1, .02, .045, .13, .06); s.box(bronze, 0, -.002, .08, .09, .03, .02);
  return s.finish('rifle', .4, .45, .7) as T.Group;
}
/** A heavy ring of steel, notched, with a spoked grip. */
function disc() {
  const s = new Smith(), flat = (g: T.BufferGeometry) => g.rotateY(Math.PI / 2);
  s.add(flat(new T.TorusGeometry(.2, .036, 8, 40).scale(1, 1, .45)), 0x9a938a, 0, 0, 0); s.add(flat(new T.TorusGeometry(.165, .012, 6, 34)), 0x6a2c1c, 0, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; s.add(new T.BoxGeometry(.035, .012, .05).rotateX(a), 0x4c4640, 0, Math.sin(a) * .215, -Math.cos(a) * .215); }
  s.box(dark, 0, 0, 0, .035, .3, .05); s.beam(bronze, [0, -.1, -.1], [0, .1, .1], .024);
  return s.finish('disc', .34, .5, .7) as T.Group;
}
/** Two slim curved claws under the wrist, dark at the root. The forearm is the origin, `-y` runs to the hand. */
function claws() {
  const s = new Smith();
  for (const x of [-.024, .024]) {
    const g = new T.CylinderGeometry(.0015, .0125, .34, 8, 12).scale(.55, 1, 1.25), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + .17) / .34; p.setZ(i, p.getZ(i) - .075 * t * t + .02 * t); }
    g.computeVertexNormals(); s.add(g.rotateX(Math.PI).scale(1, 1, -1), 0xc9c6c0, x, -.43, 0); s.box(dark, x, -.25, 0, .022, .06, .034);
  }
  s.box(0x5a4a3c, 0, -.2, .004, .09, .13, .03); s.box(bronze, 0, -.262, .004, .096, .014, .036);
  return s.finish('claws', .3, .5, .8) as T.Group;
}
const makers = {claws, lance: () => lance(false), stick: () => lance(true), shield, rifle, disc};
export const warArm = (id: keyof typeof makers) => { const g = makers[id](); g.name = 'arm-' + id; return g; };
