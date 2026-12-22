import * as T from 'three';
import tuning from './data/exoHuntTuning.json';
import {Panels} from './Panels';
import {gadgetReady, gadgetTuning, type Gadget, type GadgetMark} from './exoGadgets';
import type {ExoPoint} from './exoTerrain';

const black = 0x4a5058, steel = 0x868f96, bright = 0xb4bbc0, brass = 0x8a6a40, pale = 0xa58d62, rust = 0x4d351c, red = 0xff3a24;
const TAU = Math.PI * 2, MARKS = 10, RING = 72;
type XYZ = [number, number, number];

/** Flat plate of `sides`, bevelled, with an optional well in its middle. */
export function plate(p: Panels, tone: number, r: number, y: number, h: number, sides: number, hole = 0, turn = 0) {
  const at = (radius: number, k: number) => { const a = k / sides * TAU + turn; return new T.Vector2(Math.cos(a) * radius, Math.sin(a) * radius); };
  const shape = new T.Shape(Array.from({length: sides}, (_, k) => at(r, k)));
  if (hole) shape.holes.push(new T.Path(Array.from({length: 40}, (_, k) => { const a = -k / 40 * TAU; return new T.Vector2(Math.cos(a) * hole, Math.sin(a) * hole); })));
  const bevel = Math.min(.012, h * .35);
  p.add(new T.ExtrudeGeometry(shape, {depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2}).rotateX(-Math.PI / 2), tone, 0, y + bevel, 0);
}

/** Rubbed metal: each vertex a little darker or lighter, the same way every time. */
export function worn(root: T.Object3D, depth: number) {
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
    o.material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRub;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRub=position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRub;
        float rubHash(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453); }
        float rubNoise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(mix(rubHash(i),rubHash(i+vec3(1,0,0)),f.x),mix(rubHash(i+vec3(0,1,0)),rubHash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(rubHash(i+vec3(0,0,1)),rubHash(i+vec3(1,0,1)),f.x),mix(rubHash(i+vec3(0,1,1)),rubHash(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float rub=rubNoise(vRub*34.)*.5+rubNoise(vRub*95.)*.32+rubNoise(vRub*260.)*.18;
        diffuseColor.rgb*=mix(1.,.42+1.16*rub,${depth.toFixed(2)});`);
    };
    o.material.customProgramCacheKey = () => 'gadget-rub-' + depth;
  });
  return root;
}

/** Octagonal brass plate with its raised, pierced disc, over a crown of dark toothed steel. */
function snareModel() {
  const root = new T.Group(), base = new Panels(), turn = Math.PI / 8;
  plate(base, black, .27, 0, .035, 8, 0, turn);
  plate(base, brass, .272, .058, .03, 8, .2, turn);
  plate(base, pale, .188, .066, .036, 48, .078);
  base.add(new T.TorusGeometry(.198, .006, 6, 48).rotateX(Math.PI / 2), rust, 0, .087, 0);
  base.add(new T.TorusGeometry(.08, .005, 6, 32).rotateX(Math.PI / 2), rust, 0, .1, 0);
  base.add(new T.CylinderGeometry(.078, .078, .01, 32), 0x0a0b0c, 0, .062, 0);
  // Every other side of the frame carries a darker inlay and a double groove.
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a), side = (r: number, w: number, y: number): [XYZ, XYZ] => [[c * r - s * w, y, s * r + c * w], [c * r + s * w, y, s * r - c * w]];
    if (i % 2) base.beam(rust, ...side(.231, .066, .087), .02);
    else for (const r of [.222, .24]) base.beam(rust, ...side(r, .084, .089), .006);
  }
  root.add(worn(base.build('trap-plate', {roughness: .5, metalness: .22}), .85));
  // One lug per side with its pins and notches. The teeth wait inside it, and only show when it closes.
  const lug = new Panels(), teeth = new Panels();
  lug.box(steel, .034, .012, 0, .062, .03, .2); lug.box(black, .026, .032, 0, .04, .016, .11);
  for (const [z, w, out] of [[-.078, .034, .078], [-.022, .05, .07], [.05, .06, .082]]) lug.box(steel, out - .012, .008, z, .036, .022, w);
  for (const z of [-.074, .074]) { lug.add(new T.CylinderGeometry(.021, .021, .04, 16), bright, .034, .018, z); lug.add(new T.TorusGeometry(.013, .003, 5, 16).rotateX(Math.PI / 2), black, .034, .039, z); lug.add(new T.CylinderGeometry(.007, .007, .043, 10), 0x111315, .034, .018, z); }
  for (const [z, long] of [[-.07, .13], [-.012, .18], [.052, .15]])
    teeth.loft(bright, [[0, .024, .011], [long * .6, .017, .008], [long, .0015, .0015]].map(([x, w, h]) => [[x, h, z - w], [x, h, z + w], [x, -h, z + w], [x, -h, z - w]]));
  const metal = {roughness: .36, metalness: .22}, leaf = worn(lug.build('trap-lug', metal), .5), fangs = worn(teeth.build('teeth', metal), .4);
  fangs.position.set(.06, .01, 0);
  const jaws = Array.from({length: 8}, (_, i) => {
    const hinge = new T.Group(), a = -(i + .5) / 8 * TAU + Math.PI / 8;
    hinge.name = 'jaw'; hinge.rotation.order = 'YXZ'; hinge.rotation.y = a; hinge.position.set(Math.cos(a) * .236, .012, -Math.sin(a) * .236);
    hinge.add(i ? leaf.clone() : leaf, i ? fangs.clone() : fangs);
    return hinge;
  });
  root.add(...jaws);
  return root;
}

/** A long pointed blade with a raised ridge and engraved shoulders, bowed outwards. */
function petal(p: Panels) {
  const rows: [y: number, w: number, out: number][] = [[-.31, .0015, .1], [-.24, .024, .134], [-.15, .054, .162], [-.05, .082, .178], [.02, .1, .18], [.07, .1, .176], [.14, .07, .164], [.22, .036, .142], [.31, .0015, .1]];
  p.loft(black, rows.map(([y, w, out]) => [[0, y, out - .012], [w, y, out - w * .42], [0, y, out + .014], [-w, y, out - w * .42]]));
  for (const s of [-1, 1]) {
    for (let i = 1; i < rows.length - 2; i++) p.beam(steel, [s * rows[i][1] * .985, rows[i][0], rows[i][2] - rows[i][1] * .42], [s * rows[i + 1][1] * .985, rows[i + 1][0], rows[i + 1][2] - rows[i + 1][1] * .42], .0045);
    // Engraved shoulder: an arc from the ridge, then the straight cut under it.
    const arc = ([[.012, .15, .178], [.036, .12, .172], [.05, .07, .167], [.052, .02, .169], [.076, -.012, .152]] as XYZ[]);
    for (let i = 1; i < arc.length; i++) p.beam(bright, [s * arc[i - 1][0], arc[i - 1][1], arc[i - 1][2]], [s * arc[i][0], arc[i][1], arc[i][2]], .003);
    p.beam(steel, [s * .004, -.13, .182], [s * .05, -.045, .168], .004);
  }
  p.beam(bright, [0, -.28, .13], [0, .02, .194], .0035); p.beam(bright, [0, .02, .194], [0, .29, .124], .0035);
}

/** Four blades folded round a fluted core, under a flat cap whose edge glows through its slits. */
function sensorModel() {
  const root = new T.Group(), core = new Panels();
  core.add(new T.CylinderGeometry(.1, .086, .3, 16), black, 0, .02, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; core.box(i % 3 ? 0x2b3036 : steel, Math.cos(a) * .099, .03, Math.sin(a) * .099, .014, .27, .014); }
  core.add(new T.TorusGeometry(.103, .009, 6, 28).rotateX(Math.PI / 2), steel, 0, .17, 0);
  core.add(new T.CylinderGeometry(.04, .05, .06, 12), black, 0, .2, 0);
  core.add(new T.SphereGeometry(.15, 28, 10).scale(1, .16, 1), 0x24282d, 0, .245, 0);
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU, slit = new T.BoxGeometry(.05, .009, .008); slit.rotateY(Math.PI / 2 - a); core.add(slit, red, Math.cos(a) * .147, .24, Math.sin(a) * .147, true); }
  const body = worn(core.build('sensor-core', {roughness: .4, metalness: .22}), .35);
  const blade = new Panels(); petal(blade);
  for (const s of [-1, 1]) { blade.beam(black, [s * .1, .02, .1], [s * .115, -.24, .1], .022); const slit = new T.BoxGeometry(.034, .009, .012); slit.rotateZ(-s * .5); blade.add(slit, red, s * .098, .03, .116, true); }
  const first = worn(blade.build('sensor-blade', {roughness: .36, metalness: .22}), .35);
  root.add(body);
  for (let i = 0; i < 4; i++) { const hinge = new T.Group(), leaf = i ? first.clone() : first; leaf.position.y = .2; hinge.name = 'blade'; hinge.position.y = -.2; hinge.rotation.order = 'YXZ'; hinge.rotation.y = i * Math.PI / 2 + Math.PI / 4; hinge.add(leaf); root.add(hinge); }
  return root;
}

/** Dark case, rounded behind, with a tall panel of red glyphs and a wheel at its heel. */
export function decoyCase() {
  const p = new Panels(), n = 28;
  const profile: [y: number, r: number, deep: number][] = [[0, .035, .03], [.012, .066, .06], [.05, .082, .084], [.14, .084, .125], [.27, .086, .15], [.345, .092, .16], [.37, .094, .164]];
  /** On the skin of the case at this angle and height, pushed out by `off`. */
  const skin = (a: number, y: number, off = 0): XYZ => {
    const k = Math.max(1, profile.findIndex(v => v[0] >= y)), [y0, r0, d0] = profile[k - 1], [y1, r1, d1] = profile[k], t = (y - y0) / (y1 - y0);
    const r = r0 + (r1 - r0) * t, deep = d0 + (d1 - d0) * t, z = Math.sin(a);
    return [Math.cos(a) * (r + off), y, z * ((z > 0 ? r * .62 : deep) + off)];
  };
  const ring = (y: number): XYZ[] => Array.from({length: n}, (_, k) => skin(k / n * TAU, y));
  p.loft(0x3c4249, profile.map(([y]) => ring(y)).reverse());
  p.loft(0x08090a, [ring(.37).map(([x, , z]): XYZ => [x * .86, .3725, z * .88]), ring(.37).map(([x, , z]): XYZ => [x * .86, .3705, z * .88])]);
  // Overlapping crescents fall from the rim towards the back, each a little shorter than the last.
  for (const s of [-1, 1]) [[.36, .3, 0x4a525a], [.352, .215, 0x59626b], [.344, .14, 0x687179]].forEach(([top, low, tone], i) => {
    const edge = (t: number, side: number): XYZ => {
      const a = Math.PI * (.1 - .5 * t), y = top - (top - low) * t ** 1.7 - side * .05 * Math.sin(Math.PI * Math.min(1, .16 + t * .9)) * (1 - t * .35), [x, h, z] = skin(a, Math.max(.02, y), .004 + .003 * (2 - i));
      return [s * x, h, z];
    }, at: number[] = [], m = 14;
    for (let k = 0; k < m; k++) {
      const a = edge(k / m, 0), b = edge((k + 1) / m, 0), c = edge((k + 1) / m, 1), d = edge(k / m, 1);
      at.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
      p.beam(bright, d, c, .0026);
    }
    const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)); geo.computeVertexNormals(); p.add(geo, tone, 0, 0, 0);
  });
  for (const [y, z] of [[.1, -.06], [.17, -.075], [.23, -.05]]) for (const s of [-1, 1]) p.beam(0x3b4148, [s * .083, y, .01], [s * .066, y + .045, z - .025], .0045);
  const wheel = new T.CylinderGeometry(.031, .031, .05, 18).rotateZ(Math.PI / 2);
  p.add(wheel, 0x4a5058, 0, .075, -.125); p.box(0x111315, 0, .036, -.105, .07, .02, .075);
  // The panel: diamond, hourglass, oval, diamond, inside a broken frame.
  p.box(0x07080a, 0, .185, .05, .078, .27, .009);
  const z = .0565, line = (pts: number[][], w = .0035) => { for (let i = 1; i < pts.length; i++) p.beam(red, [pts[i - 1][0], pts[i - 1][1], z], [pts[i][0], pts[i][1], z], w, true); };
  for (const s of [-1, 1]) {
    line([[s * .012, .306], [s * .03, .306], [s * .03, .272], [s * .017, .254], [s * .03, .236], [s * .03, .196], [s * .017, .178], [s * .017, .146], [s * .029, .128], [s * .029, .096], [s * .009, .072], [s * .009, .056]]);
    line([[0, .296], [s * .018, .276], [0, .256]], .006); line([[0, .286], [s * .009, .276], [0, .266]], .006);
    line([[s * .022, .244], [s * .004, .226], [s * .022, .206]], .007); line([[s * .014, .239], [s * .014, .211]], .009);
    line([[0, .194], [s * .009, .186], [s * .009, .17], [0, .162]], .006); line([[0, .186], [0, .17]], .007);
    line([[0, .142], [s * .018, .122], [s * .018, .108], [0, .086]], .006); line([[0, .13], [s * .009, .117], [0, .1]], .007);
  }
  line([[0, .316], [0, .3]]); line([[-.022, .312], [.022, .312]]);
  const root = p.build('hunt-decoy', {roughness: .46, metalness: .22}); worn(root, .4);
  root.userData.glyphs = (root.children[1] as T.Mesh).material as T.MeshBasicMaterial;
  return root;
}

/** A lug swings up and in while its teeth come out. */
export function close(jaw: T.Object3D, shut: number, strain = 0) {
  jaw.rotation.z = 1.32 * shut + strain; jaw.children[1].scale.x = Math.max(.02, shut); jaw.children[1].visible = shut > .03;
}

type Chart = {position(p: ExoPoint): T.Vector3};
/** Traps and sensors as they fly, wait, close and watch. Reads the rules, never drives them. */
export class ExoGadgetView {
  readonly root = new T.Group();
  private readonly traps: T.Group[];
  private readonly sensors: T.Group[];
  /** Red circle on the ground, bent to its shape. */
  private readonly circles: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[];
  private readonly pips: T.Mesh[];
  private readonly laid = new WeakMap<object, string>();
  private readonly up = new T.Vector3(0, 1, 0);
  private readonly lean = new T.Quaternion();
  private readonly spin = new T.Quaternion();

  constructor() {
    const copies = (make: () => T.Group, count: number) => { const first = make(); return Array.from({length: count}, (_, i) => i ? first.clone() : first); };
    this.traps = copies(snareModel, gadgetTuning.trap.carry); this.sensors = copies(sensorModel, gadgetTuning.sensor.carry);
    this.circles = this.traps.map(() => {
      const geo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array((RING + 1) * 6), 3)), index: number[] = [];
      for (let i = 0; i < RING; i++) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
      geo.setIndex(index);
      const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({color: 0xff2a1a, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}));
      mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
    });
    const mark = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, 1.5, 0, 0, 0, 0, -.62, 1.5, 0, -.62, 1.5, 0, 0, 0, 0, 0, .62, 0, 1, 1.5, 0, .62, 1.5, 0, 0, 0, 0, .62, 1.5, 0, 0, .62, 0, 0, 0, 0], 3));
    this.pips = Array.from({length: MARKS}, () => { const m = new T.Mesh(mark, new T.MeshBasicMaterial({color: red, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false})); m.renderOrder = 19; m.frustumCulled = false; return m; });
    this.root.add(...this.traps, ...this.sensors, ...this.circles, ...this.pips);
  }

  update(all: readonly Gadget[], now: number, v: {chart: Chart; ground: (x: number, z: number) => number; feet: T.Vector3; camera: T.PerspectiveCamera; places: ReadonlyMap<string, T.Vector3>; marks: readonly GadgetMark[]; still: boolean}) {
    this.root.visible = all.length + v.marks.length > 0;
    if (!this.root.visible) return;
    const {hz} = tuning.clock;
    for (const kind of ['trap', 'sensor'] as const) {
      const pool = kind === 'trap' ? this.traps : this.sensors, mine = all.filter(g => g.kind === kind);
      pool.forEach((model, i) => {
        const g = mine[i], circle = kind === 'trap' ? this.circles[i] : undefined;
        model.visible = !!g; if (circle) circle.visible = false;
        if (!g) return;
        const at = v.chart.position(g), age = now - g.from, fly = Math.min(1, age / gadgetTuning.throwTicks), ready = gadgetReady(g, now);
        at.y = v.ground(at.x, at.z);
        const normal = new T.Vector3(v.ground(at.x - .5, at.z) - v.ground(at.x + .5, at.z), 1, v.ground(at.x, at.z - .5) - v.ground(at.x, at.z + .5)).normalize();
        const hand = v.feet.clone(); hand.y += 1.25;
        model.position.lerpVectors(hand, at, fly); model.position.y += (1 - fly) * fly * (1.2 + .12 * hand.distanceTo(at));
        this.lean.setFromUnitVectors(this.up, normal);
        model.quaternion.copy(this.lean).multiply(this.spin.setFromAxisAngle(this.up, g.from * 1.7 + (1 - fly) * 11));
        if (fly < 1) model.rotateX((1 - fly) * 1.1);
        if (kind === 'sensor') {
          model.position.addScaledVector(normal, .29 * fly);
          // It lands closed; the blades then spread and bite the surface.
          const open = T.MathUtils.smoothstep(age, gadgetTuning.throwTicks, gadgetTuning.sensor.armTicks), alarm = Object.keys(g.marks).length > 0;
          for (const b of model.children) if (b.name === 'blade') b.rotation.x = .34 * open;
          this.glow(model, ready ? alarm ? .8 + .7 * Math.max(0, Math.sin(now / hz * 11)) : .75 + .25 * Math.sin(now / hz * 2.4) : .3);
          return;
        }
        const shut = g.held ? 1 : g.spent ? .72 : 0, armed = T.MathUtils.smoothstep(age, gadgetTuning.throwTicks, gadgetTuning.trap.armTicks);
        const was = model.userData.shut ?? 0, next = was + (shut - was) * (shut > was ? .55 : .3); model.userData.shut = next;
        for (const j of model.children) if (j.name === 'jaw') close(j, next, g.held && !v.still ? .05 * Math.sin(now * .9 + j.rotation.y) : 0);
        if (!circle || g.spent || fly < 1) return;
        circle.visible = true;
        const beat = g.held || v.still ? 1 : .8 + .2 * Math.sin(now / hz * 3);
        circle.material.opacity = (g.held ? .95 : .72) * armed * beat;
        this.drape(circle, at, gadgetTuning.trap.reachM * (.35 + .65 * armed), Math.max(.07, Math.round(v.camera.position.distanceTo(at)) * .011), v.ground);
      });
    }
    this.pips.forEach((pip, i) => {
      const m = v.marks[i], at = m && (v.places.get(m.id) ?? v.chart.position(m));
      pip.visible = !!at;
      if (!m || !at) return;
      const far = v.camera.position.distanceTo(at);
      pip.position.copy(at); pip.position.y += 2.1 + far * .012;
      pip.quaternion.copy(v.camera.quaternion); pip.scale.setScalar(Math.max(.16, far * .0125));
      (pip.material as T.MeshBasicMaterial).color.setHex(m.hunter ? red : 0xffb37a);
    });
  }
  /** Copies share one lamp material: each keeps its own from the first time it is lit. */
  private glow(model: T.Group, level: number) {
    let lamps = model.userData.lamps as T.MeshBasicMaterial[] | undefined;
    if (!lamps) {
      const own: T.MeshBasicMaterial[] = [];
      model.traverse(o => { if (o instanceof T.Mesh && o.material instanceof T.MeshBasicMaterial) { o.material = o.material.clone(); own.push(o.material); } });
      lamps = own; model.userData.lamps = own;
    }
    for (const l of lamps) l.color.setScalar(level);
  }
  private drape(circle: T.Mesh<T.BufferGeometry>, at: T.Vector3, r: number, wide: number, ground: (x: number, z: number) => number) {
    const key = at.x.toFixed(2) + '/' + at.z.toFixed(2) + '/' + r.toFixed(2) + '/' + wide.toFixed(2);
    if (this.laid.get(circle) === key) return;
    this.laid.set(circle, key);
    const p = circle.geometry.attributes.position as T.BufferAttribute;
    for (let i = 0; i <= RING; i++) for (const k of [0, 1]) {
      const a = i / RING * TAU, d = r - wide * k, x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d;
      p.setXYZ(i * 2 + k, x, ground(x, z) + .035, z);
    }
    p.needsUpdate = true;
  }
}
