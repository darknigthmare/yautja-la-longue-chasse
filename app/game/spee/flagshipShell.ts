import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FlagshipHullSpec } from '../systems/flagshipHulls';
import { Panels } from './Panels';
import { patch, plating, type Surface } from './flagshipPlates';
import { blades, claws, prongs, outriggers } from './flagshipWings';
import { cannons, crest, folds, shoulderRing } from './flagshipFlight';

const { lerp } = T.MathUtils;
const { min, max, sin, cos, PI } = Math;
const sides = [-1, 1];

// La fiche est en mètres, nez vers −Z. Translation du plan médian seulement :
// le sol des patins est à −H/2. Les couples bornent l'ensemble, PAS le moyeu.
export function hullFrame(spec: FlagshipHullSpec) {
  const { sections, features } = spec.silhouette;
  const { height } = spec.dimensions;
  const lift = height / 2, bow = sections[0].z, stern = sections[sections.length - 1].z;
  const fork = features.includes('open-u'), scarab = features.includes('flat-scarab');
  const classic = features.includes('downturned-blade-wings'), wolf = features.includes('curved-nose-petals');
  const tint = (key: keyof typeof spec.palette) => new T.Color(spec.palette[key]);
  // Travailler en espace linéaire. Conserver les teintes franches pour les
  // commandes et les balises, désaturer les alliages exposés à l'extérieur.
  const alloy = tint('plate').lerp(tint('hull'), classic ? .49 : .24).lerp(tint('trim'),
    scarab ? .114 : wolf ? .13 : .032);
  const gray = alloy.r * .26 + alloy.g * .57 + alloy.b * .17;
  alloy.lerp(new T.Color(gray, gray, gray), fork ? .64 : .32);
  // The 1987 hull is pale blue grey on screen, the 1719 one almost black bronze.
  if (classic) alloy.setHex(0x8a97a3);
  if (scarab) alloy.multiplyScalar(.52);
  const colors = {
    hull: tint('hull').getHex(), plate: tint('plate').getHex(), trim: tint('trim').getHex(),
    glow: tint('glow').getHex(), thruster: classic ? 0xffc27a : tint('thruster').getHex(),
    recess: tint('hull').multiplyScalar(.21).getHex(),
    iron: tint('hull').lerp(alloy, .24).multiplyScalar(.68).getHex(),
    alloy: alloy.getHex(), dark: alloy.clone().multiplyScalar(.55).getHex(),
    edge: alloy.clone().lerp(classic ? new T.Color(0xdfe5e6) : tint('trim'), scarab ? .2 : .26).getHex(),
    plasma: tint('thruster').multiply(new T.Color(fork ? 0xff8737 : classic ? 0xff7a2c : 0x559fff)).getHex(),
  };
  function at(z: number) {
    let i = 1;
    while (i < sections.length - 1 && sections[i].z < z) i++;
    const a = sections[i - 1], b = sections[i], t = (z - a.z) / (b.z - a.z);
    return { z, reach: lerp(a.halfWidth, b.halfWidth, t),
      top: lift + lerp(a.top, b.top, t), bottom: lift + lerp(a.bottom, b.bottom, t) };
  }
  const sill = min(4, spec.anchors.ramp.z);
  const hatchZ = min(sill - .085, spec.anchors.aftHatch.z);
  const glass = spec.anchors.cockpitViewport.z;
  const end = wolf ? stern - 1.23 : classic ? stern - 1 : fork ? stern - 1.22 : stern;
  const roof = (z: number) => min(at(z).top - .23, fork ? 3.9 : wolf ? 2.76 : scarab ? 1.88 : 2.59);
  return { spec, colors, bow, stern, height, lift, glass, fork, scarab, classic, wolf, at, end, roof, sill, hatchZ };
}

export type HullFrame = ReturnType<typeof hullFrame>;

// Courbes intérieures de dessin : z, demi-largeur, ligne de séparation, dos,
// quille. Les moteurs, lames et élytres s'appuient dessus sans remplir les creux.
type Station = [number, number, number, number, number];
function body(f: HullFrame) {
  const { bow, glass, end, classic, wolf, scarab } = f;
  const keys: Station[] = classic ? [
    [bow, .17, 1.78, 1.9, 1.64], [-6.3, .43, 1.8, 2.04, 1.53], [-5.6, .66, 1.84, 2.19, 1.48], [glass, .99, 1.87, 2.47, 1.15],
    [-3.57, 1.22, 1.92, 2.88, .99], [-2, 1.51, 1.96, 3.07, .77], [.12, 1.71, 2, 3.09, .56],
    [2.1, 1.72, 1.97, 2.93, .55], [3.47, 1.86, 1.94, 2.68, .72], [end, 1.72, 1.92, 2.52, .95],
  ] : wolf ? [
    [bow + .45, .022, 1.61, 1.64, 1.59], [-3.06, .258, 1.63, 1.95, 1.31], [glass, .55, 1.69, 2.23, 1.01],
    [-1.5, 1, 1.79, 2.88, .9], [-.81, 1.17, 1.79, 3.03, .76], [.58, 1.25, 1.79, 2.84, .75],
    [1.48, 1.146, 1.82, 2.78, .77], [end, 1.06, 1.87, 2.73, .85],
  ] : scarab ? [
    [bow, .069, 1.21, 1.29, 1.12], [glass, 1.137, 1.25, 1.79, .81], [-3.45, 1.516, 1.27, 1.93, .68],
    [-2, 2.323, 1.31, 2.19, .42], [0, 2.563, 1.34, 2.39, .296], [1.65, 2.437, 1.31, 2.229, .37],
    [3.24, 1.995, 1.3, 1.97, .57], [4.22, 1.58, 1.29, 1.805, .77], [end, 1.27, 1.32, 1.646, .96],
  ] : [
    [glass, .082, 2.43, 2.5, 2.34], [glass + .045, .3, 2.46, 2.56, 2.22], [-.77, 1.29, 2.47, 3.46, .86],
    [.09, 1.85, 2.58, 4.21, .71], [1.97, 1.98, 2.6, 4.79, .57], [3.74, 1.72, 2.48, 4.38, .62],
    [5, 1.47, 2.43, 3.97, .73], [end, 1.28, 2.42, 3.73, 1.01],
  ];
  const start = keys[0][0], lip = f.fork ? keys[1][0] : glass;
  const lintel = keys[scarab || f.fork ? 2 : classic ? 4 : 3][0];
  function section(z: number) {
    let i = 1;
    while (i < keys.length - 1 && keys[i][0] < z) i++;
    const a = keys[i - 1], b = keys[i], p = keys[max(0, i - 2)], q = keys[min(keys.length - 1, i + 1)];
    const dz = b[0] - a[0], t = (z - a[0]) / dz;
    function spline(k: number) {
      const left = (b[k] - p[k]) * dz / (b[0] - p[0]), right = (q[k] - a[k]) * dz / (q[0] - a[0]);
      return lerp(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * lerp(left, -right, t);
    }
    return { width: spline(1), waist: spline(2), high: spline(3), keel: spline(4) };
  }
  // v de 0 (haut) à 2 (bas), en quarts de tour. Au droit du pont les deux
  // demi-coques s'arrêtent avant la trémie, y compris les lamelles rapportées.
  const surface: Surface = (z, v, h) => {
    const { width, high, waist, keel } = section(z), { reach, top, bottom } = f.at(z);
    const a = v * PI / 2, offset = h * min(1, 3 * (z - start));
    const y = v < 1 ? min(top, high + offset) : max(bottom, keel - offset);
    return [min(reach, width + offset) * sin(a), waist + (y - waist) * Math.abs(cos(a)), z];
  };
  const sole = (z: number) => 2 - 2 / PI * Math.asin(min(.998, .98 / section(z).width));
  return { start, lip, lintel, end, section, surface, sole };
}

type Body = ReturnType<typeof body>;

function airframe(b: Panels, cap: Panels, s: number, f: HullFrame, shape: Body) {
  const { colors: c, fork, wolf, scarab } = f;
  const { start, lip, lintel, end, surface, sole } = shape;
  const fixed = plating(b, s), hood = plating(cap, s);
  // Échancrure de vitrage limitée au raccord entre pointe et fronton.
  const shoulder = .62;
  const steps = (a: number, z: number) => max(2, Math.ceil((z - a) * 2.6));
  const rows = (a: number, z: number, from: number, to: number): Surface =>
    (u, v, h) => surface(lerp(a, z, u), lerp(from, to, v), h);
  fixed.sheet(c.iron, steps(start, lip), 7, rows(start, lip, 0, shoulder));
  hood.sheet(c.iron, steps(lintel, end), 7, rows(lintel, end, 0, shoulder));
  fixed.sheet(c.iron, steps(start, end), 6, rows(start, end, shoulder, 1));
  fixed.sheet(c.iron, steps(start, -.84), 9, rows(start, -.84, 1, 2));
  fixed.sheet(c.iron, steps(-.84, end), 6, (u, v) => {
    const z = lerp(-.84, end, u);
    return surface(z, lerp(1, sole(z), v), 0);
  });
  // Fond intérieur des bajoues, jusqu'à la tranche du plancher.
  for (const inside of [false, true]) fixed.sheet(inside ? c.dark : c.iron, 12, 1, (u, v) => {
    const z = lerp(-.84, end, u), [x, y] = surface(z, sole(z), 0);
    const ceiling = surface(z, shoulder, 0)[1];
    return [max(.948, x) - (inside ? .032 : 0), lerp(ceiling, min(.79, y), inside ? 1 - v : v), z];
  });
  // Retours pleins aux extrémités, sans fermeture en travers du sas.
  fixed.sheet(c.dark, 10, 1, (u, v) => {
    const [x, y] = surface(start, u * 2, 0);
    return [x * (1 - v), y, start];
  });
  fixed.sheet(c.dark, 8, 1, (u, v) => {
    const [x, y] = surface(end, lerp(shoulder, sole(end), u), 0);
    return [lerp(.96, x, v), y, end];
  });
  hood.sheet(c.dark, 1, 6, (u, v) => {
    const [x, y] = surface(end, shoulder * v, 0);
    return [x, y - (scarab ? .026 : .103) * u, end];
  });
  if (!fork) {
    // Une seconde peau s'amincit sous les joues à l'avant ; son extrémité
    // biseautée casse la ligne du plancher en vue de profil.
    fixed.tile(c.dark, 12, 3, .148, (u, v, h) => {
      const z = lerp(lip - .217, .713 - .743 * v, u);
      return surface(z, 1.085 + .246 * v, h);
    });
  }
  // Un décrochement sombre sous les plaques, clouté de feux de position.
  const split = (u: number, v: number, h: number) => surface(lerp(start, end, u), lerp(.92, 1.085, v), h);
  fixed.sheet(c.recess, steps(start, end), 3, (u, v) => split(u, v, .019));
  fixed.sheet(c.edge, steps(start, end), 1, (u, v) => split(u, v * .071, .04));
  const lights = wolf ? [.18, .47, .69] : [.12, .34, .67, .84];
  for (const a of lights) for (let j = 0; j < 4; j++) {
    fixed.sheet(c.glow, 1, 1, (u, v) => split(a + .012 * j + .006 * u, .34 + .22 * v, .034), true);
  }
  if (!fork) {
    fixed.tile(scarab ? c.edge : c.alloy, 6, 4, .084, rows(start + .015, lip - .014, .007, .601));
    fixed.tile(c.dark, 6, 3, .081, rows(start + .035, lip - .026, .624, .903));
    // Le vitrage reste encastré entre deux sourcils blindés. Leur bord
    // intérieur suit le cône de visée depuis l'assise du skiff.
    fixed.tile(c.dark, 5, 2, .106, (u, v, h) => {
      const z = lerp(lip - .27, lintel + .45, u);
      const clear = scarab ? 0 : .174 * Math.abs(z) + .034;
      const sight = 2 / PI * Math.asin(min(.84, clear / shape.section(z).width));
      return surface(z, lerp(max(.446 - .235 * u, sight), .654, v), h);
    });
    // Visière en porte-à-faux : sous le bord inférieur, le cône de vue à
    // y=2,67 traverse toujours le vitrage, même sur les côtés de l'assise.
    fixed.tile(c.alloy, 6, 4, .078, (u, v, h) => {
      const front = scarab ? lintel - .226 : wolf ? -1.946 : -3.91;
      const z = lerp(front + .21 * v * v, lintel + .409, u);
      const [x, y] = surface(z, .478 * v, h + .039);
      return [x, scarab ? y : max(y, 2.729 + .51 * h), z];
    });
    // Nervures effilées du rostre.
    fixed.tile(c.dark, 6, 2, .119, (u, v, h) => {
      const z = lerp(start + .026, lip - .036, u);
      return surface(z, .145 + .123 * v + .164 * u, h);
    });
  }
  // Plaques décalées : le bord arrière recouvre le bord avant de la suivante.
  const joints = fork ? [lintel, .78, 2.22, 4.5, end] : wolf ? [lip, -1.21, .17, 1.54, end]
    : scarab ? [lip, -2.04, .07, 2.66, end] : [lip, -2.67, -1.07, .48, 1.79, 2.98, end];
  if (f.classic) {
    folds(b, cap, s, f, surface, lip - .1, lintel, end);
    shoulderRing(b, s, f);
  } else for (let i = 1; i < joints.length; i++) {
    fixed.tile(scarab ? c.edge : c.alloy, 4, 3, scarab ? .142 : .106, (u, v, h) => {
      const sweep = (wolf ? .42 : .61) * (v - .44 + .15 * sin(PI * v));
      const z = lerp(joints[i - 1] + (i === 1 ? 0 : sweep), joints[i] + (i === joints.length - 1 ? 0 : sweep + .051), u);
      return surface(z, .594 + .323 * v, h * (1.12 - .43 * u));
    });
  }
  if (scarab) return;
  const cuts = [start, lip, -.84, ...(wolf ? [.82] : [1.18, 2.94]), end];
  for (let i = 1; i < cuts.length; i++) {
    fixed.tile(i % 2 ? c.dark : c.alloy, 5, 4, .097, (u, v, h) => {
      const z = lerp(cuts[i - 1], cuts[i], u);
      const lower = z < -.84 ? 1.96 : sole(z);
      return surface(z, lerp(1.08, lower, v), h * (.52 + .42 * sin(PI * v)));
    });
  }
}

function spine(cap: Panels, s: number, f: HullFrame, shape: Body) {
  const { colors: c, at, end } = f;
  const { lintel, surface } = shape, { sheet, tile } = plating(cap, s);
  tile(c.alloy, 7, 5, .136, (u, v, h) => surface(lerp(lintel, -1.37 - .43 * v, u), .009 + .58 * v, h));
  // Quille dorsale continue et vertèbres voûtées. L'arche se resserre aux
  // deux bouts ; sa crête épouse la hauteur disponible à chaque couple.
  const from = -1.86;
  const arch: Surface = (u, v, h) => {
    const breadth = .29 + .37 * sin(PI * u);
    const z = lerp(from, end - .195, u) + .185 * v * v;
    const crest = at(z).top - .203 * cos(PI * u) ** 4;
    return [v * breadth, crest - .136 + h - .445 * (1 - Math.sqrt(1 - v * v)), z];
  };
  sheet(c.recess, 19, 6, arch);
  for (let i = 0; i < 17; i++) {
    tile(i % 4 === 0 ? c.alloy : c.dark, 3, 4, .14,
      (u, v, h) => arch((i + .927 * u) / 17, v, h));
    sheet(c.edge, 1, 6, (u, v) => arch((i + .69 + .073 * u) / 17, v, .135));
    sheet(c.recess, 1, 6, (u, v) => arch((i + .87 + .11 * u) / 17, v, .12));
  }
  crest(cap, s, f);
}

function backplate(cap: Panels, s: number, f: HullFrame, shape: Body) {
  const { lintel, end, surface } = shape, { colors: c, wolf } = f;
  const { tile, sheet } = plating(cap, s);
  if (!wolf) {
    // Éperon de proue : deux arêtes convergeant à la limite exacte du U.
    tile(c.alloy, 8, 3, .166, (u, v, h) => {
      const z = lerp(f.glass, 1.4, u), width = .019 + 1.03 * u;
      const ceiling = surface(z, .27 * u * v, 0)[1];
      return [v * width, min(f.at(z).top, max(2.76, ceiling) + h - .061 * v), z];
    });
    sheet(c.edge, 10, 1, (u, v) => {
      const z = lerp(f.glass, .86, u);
      return [.037 * v, max(2.781, surface(z, 0, 0)[1]) + .164, z];
    });
  }
  const cuts = wolf ? [lintel, -.26, 1.2, end] : [lintel, .48, 1.46, 2.76, 4.32, end];
  for (let i = 1; i < cuts.length; i++) {
    tile(c.alloy, 5, 4, .136, (u, v, h) => {
      const z = lerp(cuts[i - 1], cuts[i], u), sweep = .48 * (v - .33) * sin(PI * (z - lintel) / (end - lintel));
      return surface(z + sweep, lerp(wolf ? .137 : .182, .595, v), h);
    });
  }
  tile(c.dark, 14, 3, wolf ? .164 : .115, (u, v, h) => surface(lerp(lintel, end, u), v * (wolf ? .128 : .172), h));
  const count = wolf ? 8 : 14;
  for (let i = 0; i < count; i++) {
    tile(i % 4 ? c.dark : c.alloy, 1, 2, wolf ? .184 : .224, (u, v, h) => {
      const z = lerp(wolf ? .05 : .47, end - .1, (i + u * .89) / count);
      return surface(z + v * .061, v * (wolf ? .104 : .15), h);
    });
  }
}

function elytra(cap: Panels, b: Panels, s: number, f: HullFrame, shape: Body) {
  const { colors: c } = f, { lintel, end, surface, sole } = shape;
  const { tile, sheet } = plating(cap, s);
  // Deux grandes coques emboîtées autour de la suture, bord d'os plus clair.
  const lobe: Surface = (u, v, h) => {
    const width = .216 + .217 * sin(PI * u);
    const z = lerp(lintel + .56 * v * v, end - .64 - .33 * v, u);
    return surface(z, .012 + width * v, h);
  };
  tile(c.alloy, 21, 8, .116, lobe);
  sheet(c.iron, 21, 1, (u, v) => lobe(u, .026 + .075 * v, .13));
  sheet(c.edge, 21, 1, (u, v) => lobe(u, .073 + .035 * v, .134));
  tile(c.edge, 18, 4, .103, (u, v, h) => {
    const t = .049 + .922 * u;
    return lobe(t, .777 + .198 * sin(PI * u) * (2 * v - 1), .116 + h);
  });
  sheet(c.dark, 21, 1, (u, v) => lobe(.051 + .916 * u, .728 - .199 * sin(PI * u) + .036 * v, .132));
  tile(c.edge, 17, 4, .139, (u, v, h) => {
    const z = lerp(lintel, end, u);
    return surface(z, lerp(.234 + .214 * sin(PI * u), .61, v), h);
  });
  tile(c.alloy, 4, 4, .104, (u, v, h) => surface(end - .92 + .91 * u, v * .398, h));
  const belly = plating(b, s);
  for (let i = 0; i < 10; i++) {
    const scale: Surface = (u, v, h) => {
      const z = -4.87 + .875 * i + .874 * v + .98 * u;
      const bottom = z < -.84 ? 1.946 : sole(z);
      return surface(z, lerp(1.062, bottom, v), h * (1.15 - .66 * u));
    };
    belly.tile(i % 3 ? c.alloy : c.dark, 4, 6, .241, scale);
    belly.sheet(c.edge, 1, 7, (u, v) => scale(.087 + .053 * u, v, .245));
    belly.sheet(c.recess, 1, 7, (u, v) => scale(.014 + .049 * u, v, .232));
  }
}

/** Le casque debout ne tient pas sous les coques basses. Les deux capots
 * se rangent sous les épaules à la rétraction du siège, pas à l'ouverture
 * du sas : même posé, un appareil au repos a son blindage dorsal complet. */
export function buildShell(b: Panels, f: HullFrame, caps: Panels[]) {
  const shape = body(f), { surface, lip, lintel } = shape;
  const panes: T.BufferGeometry[] = [];
  cannons(b, f);
  for (const [i, s] of sides.entries()) {
    const cap = f.fork ? b : caps[f.scarab ? 0 : i];
    airframe(b, cap, s, f, shape);
    if (f.classic) spine(cap, s, f, shape);
    else if (f.scarab) elytra(cap, b, s, f, shape);
    else backplate(cap, s, f, shape);
    if (f.wolf || f.classic) blades(b, s, f);
    if (f.wolf) claws(b, s, f);
    if (f.fork) prongs(b, s, f);
    if (f.scarab) outriggers(b, s, f);
    panes.push(patch(s, 4, 7, (u, v) => surface(lerp(lip, lintel, u), .62 * v, 0)));
  }
  const geometry = mergeGeometries(panes);
  panes.forEach(pane => pane.dispose());
  const viewport = new T.Mesh(geometry, new T.MeshStandardMaterial({
    color: f.colors.recess, roughness: .415, metalness: .32, transparent: true, opacity: .92,
    side: T.DoubleSide, forceSinglePass: true,
  }));
  viewport.name = 'cockpit-viewport';
  return viewport;
}
