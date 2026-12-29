import * as T from 'three';
import type { FlagshipHullSpec } from '../systems/flagshipHulls';
import { Panels,type PilotLamp } from './Panels';
import {engineLamps} from './Propulsion';
import { patina, plating, type Surface } from './flagshipPlates';
import { buildShell, hullFrame, type HullFrame } from './flagshipShell';
import { flightParts } from './flagshipFlight';
import { WELL_Z } from './planetFrame';

const { PI, sin, cos } = Math;
const { lerp } = T.MathUtils;
const sides = [-1, 1];

// Conserver le mètre de plancher de hangarFloor, la trémie de RescueWinch et
// les pivots absolus de PilotSeat. Pas de mise à l'échelle du compartiment.
function deck(b: Panels, { colors: c, sill, fork }: HullFrame, recovery: boolean) {
  const doors: T.Group[] = [];
  function slab(out: Panels, x: number, width: number, fore: number, aft: number) {
    const z = (fore + aft) / 2;
    const base = fork && fore < 0 ? .629 : .6;
    out.box(c.hull, x, (base + .93) / 2, z, width, .93 - base, aft - fore);
    out.box(c.plate, x, .965, z, width, .07, aft - fore);
  }
  const fore = WELL_Z - .98, aft = WELL_Z + .98;
  if (!recovery) slab(b, 0, 2.16, -.84, sill);
  else {
    slab(b, 0, 2.16, -.84, fore);
    slab(b, 0, 2.16, aft, sill);
    for (const s of sides) {
      slab(b, s * .95, .26, fore, aft);
      const door = new Panels();
      // Même demi-largeur Float32 que BoxGeometry : joint exact sur l'axe du treuil.
      slab(door, s * Math.fround(.41), .82, fore, aft);
      for (let j = -3; j <= 3; j++) {
        const z = WELL_Z + .26 * j;
        door.box(c.recess, s * .4, 1.003, z, .66, .006, .214);
        door.box(c.trim, s * .44, .588, z, .67, .033, .056);
        b.box(c.glow, s * .852, .59, z, .045, .033, .16, true);
      }
      doors.push(door.build('belly-door' + s));
    }
  }
  for (let z = .91; z < sill - .16; z += .39) {
    if (recovery && z + .16 > fore && z - .16 < aft) continue;
    b.box(c.hull, 0, 1.003, z, 1.69, .007, .32);
    b.box(c.recess, 0, 1.008, z, .49, .006, .23);
    b.box(c.plate, 0, .584, z, 1.52, .035, .144);
  }
  for (const s of sides) {
    b.box(c.glow, s * .94, 1.005, sill / 2, .031, .014, sill, true);
    b.box(c.trim, s * .93, .587, sill / 2, .12, .036, sill);
    b.box(c.hull, s * .76, 1.511, -.32, .28, 1.022, .96);
    for (let i = 0; i < 6; i++) b.box(i ? c.glow : c.trim, s * .76, 2.03, -.68 + i * .134, .15, .018, .037, i > 0);
  }
  return doors;
}

function seat({ colors: c, scarab, spec }: HullFrame) {
  const pad = new Panels(), back = new Panels();
  if (spec.cockpit.seat === 'command-chair') {
    for (const s of sides) {
      pad.box(c.plate, .55*s, 1.56, -.04, .145, .36, .84);
      back.beam(c.trim, [.46*s, 1.54, .37], [.596*s, 2.43, .26], .133);
      back.box(c.recess, .489*s, 2.45, .36, .22, .285, .233);
    }
  }
  pad.box(c.hull, 0, 1.29, 0, .98, .58, .84);
  pad.box(c.plate, 0, 1.46, 0, 1.04, .3, .97);
  const height = scarab ? .843 : 1.24;
  back.box(c.recess, 0, 1.42 + height / 2, .38, .94, height, .24);
  back.box(c.trim, 0, 1.42 + height, .38, .8, .115, .27);
  for (const s of sides) {
    back.beam(c.plate, [s * .46, 1.56, .43], [s * .32, 1.42 + height, .47], .114);
    back.beam(scarab ? c.trim : c.glow, [s * .027, 1.95, .51], [s * .26, 2.16, .51], .033, !scarab);
  }
  return [back.build('pilot-backrest'), pad.build('pilot-cushion')];
}

function boardingRamp({ colors: c, sill }: HullFrame) {
  const ramp = new Panels();
  // Charnière locale (0,0,0), nez du plan incliné (0,−1,3). Biseauter le
  // dessous au contact du sol plutôt que d'enfoncer une boîte dans le quai.
  const board = new T.BoxGeometry(2.09, 1, 3);
  const p = board.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const tip = p.getZ(i) > 0, top = p.getY(i) > 0;
    p.setY(i, tip ? -1 : top ? 0 : -.09);
    p.setZ(i, tip ? (top ? 3 : 2.73) : 0);
  }
  board.computeVertexNormals();
  ramp.add(board, c.plate, 0, 0, 0);
  // Une rallonge solidaire comble les 40 cm manquants à l'arrière de Wolf.
  if (sill < 4) ramp.box(c.plate, 0, -.046, (sill - 4) / 2, 2.09, .092, 4 - sill);
  for (const s of sides) {
    ramp.beam(c.trim, [s, .019, 0], [s, -.951, 2.91], .071);
    ramp.beam(c.glow, [s * .91, .012, 0], [s * .91, -.971, 2.95], .027, true);
  }
  for (let i = 1; i < 12; i++) ramp.box(c.hull, 0, .009 - i / 12, .25 * i, 1.68, .017, .062);
  const slide = ramp.build('boarding-ramp');
  slide.userData.sillExtension = 4 - sill;
  return slide;
}

function landingGear({ spec, colors: c, lift, wolf, scarab, fork }: HullFrame) {
  const gear = new Panels();
  for (const { x, y, z } of spec.anchors.landingPads) {
    const ground = y + lift;
    gear.box(c.recess, x, ground + .065, z, .59, .13, .88);
    gear.box(c.dark, x, ground + .142, z, .51, .063, .74);
    gear.box(c.edge, x, ground + .131, z + .386, .42, .062, .071);
    // Les pieds suivent les ancres ; l'extrémité haute rentre sous le flanc,
    // notamment derrière l'échancrure des ailes de Wolf.
    const top = !x || scarab ? 1.106 : wolf ? 1.39 : fork ? 1.86 : 1.64;
    const pin = x - Math.sign(x) * (wolf ? .49 : .148);
    for (const s of sides) {
      gear.beam(c.edge, [x, ground + .17, z + s * .264], [pin, top, z + s * .065], .103);
      gear.beam(c.iron, [lerp(x, pin, .4), top * .53, z + s * .173], [pin, top, z + s * .065], .184);
      gear.add(new T.CylinderGeometry(.137, .161, .26, 10), c.dark, pin, top - .13, z + s * .095);
    }
  }
  return gear.build('landing-gear');
}

function hatch(b: Panels, { colors: c, wolf, classic, roof, hatchZ: z }: HullFrame, leaves: Panels[]) {
  const group = new T.Group();
  group.name = 'aft-hatch';
  group.userData.telescopic = classic || wolf;
  const h = roof(z) - 1.027;
  for (const [i, s] of sides.entries()) {
    const leaf = leaves[i];
    if (wolf) {
      // Les deux demi-tuyères font elles-mêmes office de battants.
      group.add(leaf.build('hatch-leaf' + s));
      continue;
    }
    leaf.box(c.hull, s * Math.fround(.53), 1 + h / 2, z, 1.06, h, .082);
    for (let j = 0; j < 5; j++) {
      leaf.box(c.plate, s * .53, 1 + (j + .5) * h / 5, z + .047, .91, h / 5 - .041, .018);
    }
    leaf.beam(c.recess, [s * .11, 1 + h * .18, z + .061], [s * .85, 1 + h * .81, z + .061], .069);
    leaf.box(c.glow, s * .042, 1 + h / 2, z + .057, .028, h * .46, .02, true);
    b.box(c.trim, s * 1.075, 1 + h / 2, z, .124, h, .12);
    b.box(c.glow, s * 1.075, 1 + h / 2, z + .073, .033, h * .77, .024, true);
    group.add(leaf.build('hatch-leaf' + s));
  }
  return group;
}

function cradle(b: Panels, { spec, lift, colors: c }: HullFrame) {
  const lug = spec.anchors.dropPodCradle;
  if (!lug) return;
  const { x, z } = lug, y = lug.y + lift;
  b.add(new T.CylinderGeometry(.58, .49, .46, 24, 1, true), c.dark, x, y + .276, z);
  b.add(new T.RingGeometry(.405, .49, 24).rotateX(PI / 2), c.edge, x, y + .046, z);
  b.add(new T.RingGeometry(.31, .405, 24).rotateX(PI / 2), c.glow, x, y + .057, z, true);
  for (const s of sides) {
    const rail = x + s * .85;
    b.add(new T.CylinderGeometry(.223, .223, 1.286, 16).rotateX(PI / 2), c.alloy, rail, y + .397, z);
    b.box(c.iron, rail, y + .207, z, .385, .104, 1.39);
    for (const t of sides) {
      b.beam(c.edge, [rail, y + .29, z + t * .46], [x + s * .35, y + .069, z + t * .31], .1);
      b.beam(c.dark, [rail, y + .214, z + t * .654], [rail, y + .676, z + t * 1.014], .156);
      b.add(new T.CylinderGeometry(.245, .245, .129, 16).rotateX(PI / 2), c.iron, rail, y + .397, z + .547 * t);
    }
    for (let j = -2; j <= 2; j++) b.box(j ? c.iron : c.glow, rail + s * .218, y + .418, z + .142 * j,
      .021, .067, .06, j === 0);
  }
}

type Profile = [radius: number, height: number][];
function turned(profile: Profile, steps: number, start = 0, arc = 2 * PI) {
  return new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), steps, start, arc);
}

// Axe local +Z, lèvre à l'ancre. Le réacteur unique de Wolf est coaxial au
// sas : demi-fût supérieur sous le capot, inférieur sur les vantaux du sas.
function nozzle(b: Panels, f: HullFrame, r: number, p: T.Vector3, ring: boolean, leaves: Panels[], caps: Panels[],lamp:PilotLamp) {
  const { colors: c, wolf } = f;
  if (wolf) for (const s of sides) {
    // Les demi-bâtis rejoignent la rampe par les côtés, sans tableau carré.
    const panel = plating(b, s);
    const skirt: Surface = (u, v, h) => {
      const width = .296 - .145 * u, a = 2 * PI * v;
      const low = .556 + .196 * u, high = 2.12 - 1.026 * u ** 3;
      return [1.014 + (width * .536 + h) * sin(a), lerp(low - h, high + h, .5 + .5 * cos(a)), 1.518 + 2.061 * u];
    };
    panel.sheet(c.iron, 11, 12, skirt);
    panel.tile(c.alloy, 9, 3, .057, (u, v, h) => skirt(u, -.021 + .259 * v, h));
    panel.tile(c.dark, 9, 3, .047, (u, v, h) => skirt(u, .268 + .224 * v, h));
    for (let j = 0; j < 8; j++) {
      panel.sheet(c.edge, 1, 3, (u, v) => skirt(.398 + .05 * j + .016 * u - .044 * v, .238 + .16 * v, .053));
    }
  }
  const steps = wolf ? 40 : 32, segments = wolf ? 4 : 1;
  const length = ring ? 1.13 : wolf ? 2.15 : 2.91;
  for (let i = 0; i < segments; i++) {
    const upper = i === 1 || i === 2;
    const out = !wolf ? b : (upper ? caps : leaves)[i < 2 ? 1 : 0];
    const band = (paint: number, profile: Profile, lit = false) => {
      const geo = turned(profile, steps / segments, i * PI / 2, 2 * PI / segments);
      geo.scale(r, r, r).rotateX(ring ? PI : PI / 2);
      if (ring) {
        // Le plan de pose ne touche le bas des couples qu'à z=2. Relever
        // légèrement le pourtour fixe, sans décaler l'axe du rotor.
        const v = geo.attributes.position;
        for (let j = 0; j < v.count; j++) {
          v.setY(j, Math.max(v.getY(j), f.at(p.z + v.getZ(j)).bottom - p.y));
        }
        geo.computeVertexNormals();
      }
      out.add(geo, paint, p.x, p.y, p.z, lit?lamp:false);
    };
    band(c.iron, [[.86, -length], [1, -.78], [.96, -.23], [.81, -.073], [.67, -.22], [.58, -.39]]);
    band(c.alloy, [[.978, -.81], [1.028, -.763], [1.028, -.612], [.976, -.566]]);
    band(c.edge, [[.955, -.372], [1.004, -.334], [.999, -.257], [.91, -.236]]);
    band(c.plasma, [[.99, -.259], [.992, -.074], [.916, -.017]], true);
    band(c.thruster, [[.916, -.017], [.864, 0], [.644, -.021]], true);
    if (ring) band(c.glow, [[1.01, -.52], [1.01, -.421]], true);
  }
  if (!ring) for (let i = 0; i < 16; i++) {
    const a = (i + .5) * PI / 8;
    const out = !wolf ? b : (cos(a) > 0 ? caps : leaves)[sin(a) > 0 ? 0 : 1];
    const d = length - .95;
    out.add(new T.BoxGeometry(.157, .093, d).translate(0, .948, -.83 - d / 2).scale(r, r, r).rotateZ(a),
      i % 4 ? c.dark : c.edge, p.x, p.y, p.z);
  }
  for (const [i, s] of sides.entries()) {
    const out = wolf ? leaves[i] : b;
    const disk = (paint: number, inner: number, outer: number, z: number, lit = false) => {
      const geo = new T.RingGeometry(inner * r, outer * r, steps / 2, 1, -s * PI / 2, PI);
      out.add(geo.translate(0, 0, z * r).rotateX(ring ? PI / 2 : 0), paint, p.x, p.y, p.z, lit?lamp:false);
    };
    disk(c.recess, ring ? .34 : 0, .823, -.247);
    if (ring) disk(c.thruster, .36, .43, -.088, true);
    else {
      // Dégradé radial dans la chambre, en retrait des pales et de la lèvre.
      const glow = new T.RingGeometry(.001, .628 * r, steps / 2, 3, -s * PI / 2, PI);
      const v = glow.attributes.position, colors: number[] = [];
      const hot = new T.Color(c.thruster), cold = new T.Color(c.plasma).multiplyScalar(.068);
      for (let j = 0; j < v.count; j++) {
        const t = Math.hypot(v.getX(j), v.getY(j)) / (.628 * r);
        colors.push(...hot.clone().lerp(cold, t ** 1.52).toArray());
      }
      glow.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      out.add(glow, c.thruster, p.x, p.y, p.z - .174 * r, lamp);
    }
  }
}

// Une rotule d'environ 2,4 m de diamètre par côté. La sortie vectorielle
// n'occupe que le petit méplat extérieur ; l'axe du cardan passe par l'ancre.
function nacelle(out: Panels, { colors: c, lift, at }: HullFrame, anchor: T.Vector3,lamp:PilotLamp) {
  const s = Math.sign(anchor.x), hub = -s * 1.06;
  const band = (color: number, profile: Profile, lit = false) => {
    // Réserver le débattement du cardan : à mi-course, le bord d'un
    // collier peut se retrouver plus bas que ses deux positions extrêmes.
    const rounded = profile.map(([r, y]): [number, number] => {
      const k = Math.min(1, (lift - .012) / Math.hypot(r, y));
      return [r * k, y * k];
    });
    const g = turned(rounded, 32), v = g.attributes.position;
    // Évider la joue arrière de la sphère : la petite sortie décentrée
    // doit réellement déboucher à l'air libre dans les deux orientations.
    for (let i = 0; i < v.count; i++) {
      if (v.getZ(i) < -.08) continue;
      const inset = T.MathUtils.smoothstep(Math.abs(v.getY(i)), .312, .67);
      v.setX(i, s * Math.min(s * v.getX(i), .673 + .56 * inset));
    }
    g.computeVertexNormals();
    out.add(g, color, hub, 0, 0, lit);
  };
  band(c.dark, [[.03, -1.19], [.45, -1.12], [.87, -.84], [1.12, -.42], [1.178, -.1], [1.17, .31],
    [1.02, .65], [.77, .927], [.55, 1.12], [.01, 1.14]]);
  band(c.iron, [[.034, -1.25], [.431, -1.244], [.58, -1.099], [.64, -.988]]);
  band(c.edge, [[.462, -1.219], [.571, -1.151], [.745, -1.007], [.732, -.943]]);
  band(c.glow, [[.262, -1.258], [.307, -1.258]], true);
  band(c.edge, [[1.06, -.6], [1.126, -.576], [1.16, -.43], [1.09, -.395]]);
  band(c.iron, [[1.153, -.37], [1.193, -.32], [1.195, -.137], [1.16, -.094]]);
  band(c.glow, [[1.197, -.263], [1.197, -.216]], true);
  band(c.alloy, [[1.151, -.05], [1.229, 0], [1.159, .416], [1.04, .649], [.959, .7]]);
  band(c.edge, [[.94, .69], [1.034, .726], [.884, .899], [.768, .95]]);
  band(c.recess, [[.74, .948], [.78, .99], [.6, 1.138], [.47, 1.163], [.034, 1.172]]);
  band(c.edge, [[.605, 1.138], [.59, 1.178], [.51, 1.178], [.49, 1.14]]);
  band(c.glow, [[.426, 1.174], [.368, 1.174]], true);
  for (let j = 0; j < 14; j++) {
    if (cos(j * PI / 7) > 0 && s * sin(j * PI / 7) > .512) continue;
    out.add(new T.BoxGeometry(.063, .636, .084).rotateX(-.29).translate(0, .319, 1.146).rotateY(j * PI / 7),
      j % 2 ? c.dark : c.edge, hub, 0, 0);
  }
  // Le biseau extérieur suit la décroissance des couples même pendant
  // le basculement du cardan : le plus grand |z| local est hypot(y, z).
  const rim = turned([[.157, -.471], [.311, -.179], [.394, -.011], [.369, 0], [.267, -.013]], 24).rotateX(PI / 2);
  const v = rim.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const travel = Math.hypot(v.getY(i), v.getZ(i));
    const limit = Math.min(at(anchor.z - travel).reach, at(anchor.z + travel).reach) - Math.abs(anchor.x);
    v.setX(i, s * Math.min(limit, s * v.getX(i)));
  }
  rim.computeVertexNormals();
  out.add(rim, c.edge, 0, 0, 0);
  out.add(new T.RingGeometry(.232, .351, 24), c.thruster, 0, 0, 0, lamp);
  out.add(new T.CircleGeometry(.255, 24), c.recess, 0, 0, -.04);
}

// Repères mesurés sur le blindage fixe du côté tribord, en mètres depuis le
// pont. Les éjecteurs opposés sont symétriques. N'ajouter ni moteur principal
// ni draw call : les lèvres entrent dans le même lot que la coque.
type Lip = readonly [number, number, number];
export type TrimPorts = { fore: Lip; roof: Lip; side: readonly Lip[] };
const trimPorts: Record<FlagshipHullSpec['id'], TrimPorts> = {
  'classic-predator-spaceship': { fore: [1, 1.66, -4.5], roof: [1.5, 2.56, 0],
    side: [[1.77, 1.72, -1], [1.92, 1.72, 1]] },
  'wolf-ship': { fore: [.5, 1.66, -2.7], roof: [1.5, 1.77, 0],
    side: [[1.54, 1.72, -.5], [1.36, 1.72, 1]] },
  'feral-spaceship': { fore: [1.25, 1.32, -3.86], roof: [1.7, 2.16, -1.5],
    side: [[2.37, 1.38, -2], [2.28, 1.38, 2.5]] },
  'kwei-ship': { fore: [1, 2.1, -.96], roof: [3.6, 4.37, 2],
    side: [[5.88, 1.72, -2], [5.66, 1.72, 1.5]] },
};

function trim(b: Panels, { colors: c, spec, fork }: HullFrame) {
  const ports = trimPorts[spec.id];
  for (const sign of sides) {
    const lip = ([x, y, z]: Lip, nx: number, ny: number, nz: number) => {
      const normal = new T.Vector3(nx, ny, nz);
      const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
      // A bevel without end caps keeps the six Kwei vents within 84 triangles.
      const socket = new T.CylinderGeometry(.076, .129, .067, 7, 1, true).rotateX(PI / 2).translate(0, 0, -.034);
      b.add(socket.applyQuaternion(turn), c.glow, sign * x, y, z, true);
    };
    lip(ports.fore, 0, 0, -1);
    if (!fork) lip(ports.roof, 0, 1, 0); // Les deux anneaux de Kwei ont déjà leur sortie dorsale.
    for (const p of ports.side) lip(p, sign, 0, 0);
  }
  return ports;
}

function engines(b: Panels, f: HullFrame, leaves: Panels[], caps: Panels[]) {
  const { spec, colors: c, lift } = f;
  const { features } = spec.silhouette;
  const fans = new T.Group(), mounts = new T.Group();
  fans.name = 'in-flight';
  mounts.name = 'vector-mounts';
  const vectoring = features.includes('rotating-side-thrusters');
  const single = features.includes('single-large-aft-thruster');
  fans.userData.ports = trim(b, f);
  fans.userData.vectoring = vectoring;
  fans.userData.liftRings = features.includes('ventral-lift-rings');
  const level=engineLamps(fans);
  for (const [i, anchor] of spec.anchors.thrusters.entries()) {
    const lamp={level,index:i};
    const p = new T.Vector3(anchor.x, anchor.y + lift, anchor.z);
    const s = Math.sign(p.x);
    // V1 : sur Kwei les deux sorties axiales précèdent les deux anneaux.
    const ring = fans.userData.liftRings && i >= 2;
    const pitch = ring ? PI / 2 : 0;
    const r = ring ? 1.095 : vectoring ? .39 : single ? .837 : f.fork ? 1.018 : .536;
    if (vectoring) {
      const pod = new Panels();
      nacelle(pod, f, p,lamp);
      const mount = pod.build('vector-nozzle' + s, finish);
      mount.position.copy(p);
      mounts.add(mount);
    } else nozzle(b, f, r, p, ring, leaves, caps,lamp);
    if (ring) {
      // Capot d'accès sur l'axe de chaque sustentateur.
      b.add(turned([[.806, -.332], [.81, .031], [.72, .139], [.545, .147], [.519, .066]], 24), c.dark, p.x, 4.213, p.z);
      b.add(new T.CircleGeometry(.56, 24).rotateX(-PI / 2), c.recess, p.x, 4.276, p.z);
      b.add(new T.RingGeometry(.376, .427, 24).rotateX(-PI / 2), c.glow, p.x, 4.282, p.z, lamp);
      b.add(new T.RingGeometry(.568, .607, 24).rotateX(-PI / 2), c.edge, p.x, 4.367, p.z);
      b.add(new T.CircleGeometry(.095, 16).rotateX(-PI / 2), c.thruster, p.x, 4.289, p.z, lamp);
    }

    const wheel = new Panels();
    for (let j = 0; j < 12; j++) {
      const a = j * PI / 6, inner = ring ? .39 : .2, z = ring ? -.15 : single ? -.022 : -.066;
      wheel.beam(j % 3 ? c.plate : c.trim, [r * inner * sin(a), r * inner * cos(a), r * z],
        [.602 * r * sin(a + .31), .602 * r * cos(a + .31), r * z], r * (single ? .023 : .072));
    }
    const fan = wheel.build((ring ? 'lift-ring' : 'reactor') + s);
    fan.position.copy(p);
    fan.rotation.x = pitch;
    // La même bouche pilote rotor, flamme et éclairage, y compris sur cardan.
    fan.userData.radius = r;
    fan.userData.thruster = c.thruster;
    fan.userData.lift = ring;
    fan.userData.overHatch = single;
    fans.add(fan);
  }
  return vectoring ? [fans, mounts] : [fans];
}

const finish = { roughness: .536, metalness: .43, onBeforeCompile: patina };

/** Assemblage local uniquement. Le choix de la fiche et la pose restent à l'appelant. */
export function buildFlagshipShip(spec: FlagshipHullSpec, recoveryBay: boolean) {
  const frame = hullFrame(spec), hull = new Panels();
  const leaves = sides.map(() => new Panels());
  const caps = frame.fork ? [] : frame.scarab ? [new Panels()] : sides.map(() => new Panels());
  const canopy = buildShell(hull, frame, caps);
  const belly = deck(hull, frame, recoveryBay);
  cradle(hull, frame);
  const drives = engines(hull, frame, leaves, caps);
  const doors = hatch(hull, frame, leaves);
  const ship = hull.build('survey-craft', finish);
  // Coupe subjective : la verrière externe est fumée et les tôles sont
  // opaques. Les lots de cabine restent indépendants du masque extérieur.
  for (const surface of [...ship.children, canopy]) surface.userData.exterior = true;
  ship.add(landingGear(frame), boardingRamp(frame), ...drives, doors, canopy, ...seat(frame), ...belly);
  const parts = flightParts(frame, finish);
  if (parts) ship.add(parts);
  if (caps.length) {
    const hood = new T.Group();
    hood.name = 'boarding-hood';
    hood.userData.exterior = true;
    for (const [i, batch] of caps.entries()) {
      // Les deux élytres se télescopent ensemble dans l'avant du scarabée.
      // Sur les intercepteurs, deux chariots latéraux sous les épaules.
      const cap = batch.build(frame.scarab ? 'elytra' : 'hood' + sides[i], finish);
      cap.userData.folded = frame.scarab
        ? { x: 0, y: -.437, z: -1.935, width: .708, depth: .154 }
        : { x: sides[i] * .88, y: -.21, z: 0, width: .25, depth: 1 };
      hood.add(cap);
    }
    ship.add(hood);
  }
  return ship;
}
