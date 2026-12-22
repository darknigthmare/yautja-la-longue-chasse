import * as T from 'three';
import type { HullFrame } from './flagshipShell';
import { plating, type Surface } from './flagshipPlates';
import type { Panels } from './Panels';

const { lerp, smoothstep, clamp } = T.MathUtils;
const { min, max, sin, cos, PI } = Math;
const rail = (...points: [number, number, number][]) => new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));

// Bord d'attaque et bord de fuite indépendants. Une lame n'est PAS le reste de
// la section du fuselage : le bord de fuite revient en avant avant la pointe.
export function blades(b: Panels, s: number, f: HullFrame) {
  const { wolf, at, colors: c } = f;
  const { sheet, tile } = plating(b, s);
  const leading = wolf ? rail([.85, 1.67, -1.74], [1.53, 1.53, -1.38], [1.93, 1.29, -.76],
    [2.3, .9, .6], [2.17, .59, 1.195], [1.975, .348, 2.12])
    : rail([1.14, 1.69, -2.64], [1.69, 1.39, -1.91], [1.93, .98, -.16],
      [2.28, .691, 1], [2.8, .415, 1.54], [3.28, .187, 2.025], [3.7, .056, 2.45],
      [3.56, .111, 2.536], [3.097, .238, 2.821]);
  const trailing = wolf ? rail([.86, 1.84, 2.32], [1.2, 1.61, 1.7], [1.31, 1.39, 1.23],
    [1.486, 1.21, 1.21], [1.729, .853, 1.67], [1.975, .348, 2.12])
    : rail([1.26, 2.02, 3.84], [1.71, 1.88, 3.25], [2.046, 1.72, 2.53],
      [2.39, 1.47, 2.204], [2.725, 1.21, 2.189], [2.99, .99, 2.267], [3.192, .763, 2.432],
      [3.237, .498, 2.616], [3.097, .238, 2.821]);
  function foil(u: number, v: number, d: number, upper: boolean): [number, number, number] {
    const p = trailing.getPoint(u).lerp(leading.getPoint(u), v);
    const a = at(p.z), thickness = (.215 - .122 * u) * sin(PI * v) * (1 - u ** 6);
    const offset = thickness + d * (1 - u ** 5);
    return [min(p.x, a.reach), clamp(p.y + (upper ? offset : -offset), a.bottom, a.top), p.z];
  }
  const skin: Surface = (u, v, d) => foil(u, v, d, true);
  const span = wolf ? 25 : 32;
  sheet(c.dark, span, 7, skin);
  sheet(c.iron, span, 6, (u, v) => foil(u, 1 - v, 0, false));
  for (let i = 0; i < 3; i++) {
    tile(i === 1 ? c.dark : c.alloy, 6, 4, .071, (u, v, d) => {
      const a = (i + u) / 3;
      return skin(.082 + .904 * a + .081 * sin(PI * a) * v, .154 + .76 * v, d);
    });
  }
  tile(c.edge, 21, 1, .057, (u, v, d) => skin(.12 + .858 * u, .035 + .091 * v, d));
  // Tranchant poli, contre-lame et sillon de la racine à la pointe.
  sheet(c.edge, span, 1, (u, v) => skin(u, .923 + .066 * v, .029));
  sheet(c.recess, span, 1, (u, v) => skin(u, .571 + .224 * u + .041 * v, .091));
  sheet(c.edge, span, 1, (u, v) => skin(u, .55 + .224 * u + .025 * v, .093));
  for (let i = 0; i < 4; i++) {
    tile(i % 2 ? c.dark : c.alloy, 5, 3, .085,
      (u, v, d) => foil((i + u) / 4, .934 - .849 * v, d, false));
  }
  for (let i = 0; i < 6; i++) {
    sheet(i === 4 ? c.glow : c.recess, 1, 3,
      (u, v) => skin(.43 + i * .027 + .012 * u + .026 * v, .22 + .23 * v, .09), i === 4);
  }
  if (!wolf) return;
  // Au-dessus du longeron, une lame de refroidissement remonte vers la poupe.
  const fin: Surface = (u, v, h) => {
    const z = -1.29 + 3.62 * u + .41 * v * (1 - u), width = sin(PI * u);
    const x = .72 + .976 * u + (.75 * v - .219) * width;
    return [x, min(at(z).top, 2.08 + .82 * u + h + .15 * sin(PI * v) * width - .183 * v * width), z];
  };
  tile(c.alloy, 10, 4, .091, fin);
  sheet(c.dark, 11, 4, (u, v) => fin(u, 1 - v, -.19 * sin(PI * v) * sin(PI * u)));
  sheet(c.edge, 12, 1, (u, v) => fin(.046 + .885 * u, .791 + .064 * v, .093));
  for (let i = 0; i < 6; i++) {
    sheet(i === 1 ? c.glow : c.recess, 1, 3,
      (u, v) => fin(.316 + i * .052 + .024 * u + .048 * v, .484 + .281 * v, .096), i === 1);
  }
}

export function claws(b: Panels, s: number, { colors: c, bow, at, lift }: HullFrame) {
  const { sheet, tile } = plating(b, s);
  // Quatre griffes fuselées, creux traversant entre la paire haute et la
  // paire basse aussi bien qu'entre les deux mandibules en vue de dessus.
  for (const up of [1, -1]) {
    const mandible: Surface = (u, v, h) => {
      const z = bow + (up > 0 ? .025 : 0) + 2.85 * u, a = at(z);
      const bend = sin(PI * u ** .72), swell = smoothstep(u, 0, .58);
      const radius = .009 + .21 * swell + .105 * bend;
      const x = .438 + .526 * bend + .37 * u ** 2;
      const y = lift + up * (.107 + .445 * bend + .184 * u);
      return [min(a.reach, x + (radius + h) * sin(2 * PI * v)),
        clamp(y + (.69 * radius + h) * cos(2 * PI * v), a.bottom, a.top), z];
    };
    sheet(c.dark, 19, 10, mandible);
    tile(c.alloy, 14, 3, .056, (u, v, h) => mandible(.022 + .944 * u,
      (up === 1 ? -.054 : .304) + v * .251, h * u));
    sheet(c.edge, 19, 1, (u, v) => mandible(.018 + .963 * u, .212 + v * .056, .029 * u));
    sheet(c.iron, 19, 1, (u, v) => mandible(.033 + .906 * u, .173 + v * .037, .056 * u));
    for (let j = 0; j < 4; j++) {
      sheet(c.glow, 1, 1, (u, v) => mandible(.64 + .032 * j + .019 * u, .253 + .029 * v, .022), true);
    }
  }
}

// Les bras cuirassés du U ont leur propre section fermée et leur propre axe.
// L'épaisseur se développe de part et d'autre du plan médian. La gorge n'est
// fermée par le pont qu'à partir de la baie (jamais par transparence).
export function prongs(b: Panels, s: number, f: HullFrame) {
  const { colors: c, glass, bow, at } = f;
  const { sheet, tile } = plating(b, s);
  const end = 5.39;
  const bulb = rail([4.48, 2.45, bow], [3.93, 2.42, -6.45], [3.45, 2.36, -3.78],
    [3.16, 2.32, -2.2], [2.78, 2.37, glass], [1.42, 2.44, .25], [1.24, 2.42, 2.52], [1.55, 2.57, end]);
  // Construire les rangées aux couples exacts de V1, y compris pour une
  // largeur retouchée dans la fiche. L'intérieur suit un congé indépendant.
  const zs = [...f.spec.silhouette.sections.map(k => k.z).filter(z => z < end), end];
  const zAt = (u: number) => {
    const t = u * (zs.length - 1), i = min(zs.length - 2, Math.floor(t));
    return lerp(zs[i], zs[i + 1], t - i);
  };
  const flank: Surface = (z, v, h) => {
    const a = at(z), u = (z - bow) / (end - bow);
    const p = bulb.getPointAt(u);
    const inner = max(z < glass ? 1.52 : 1.04, min(a.reach - .11, p.x));
    const tip = smoothstep(z, 2.36, end);
    const outer = a.reach - .91 * tip;
    const center = (inner + outer) / 2, w = (outer - inner) / 2;
    const angle = (v - .5) * PI, height = cos(angle);
    const limit = height > 0 ? min(a.top, 4.23 - .59 * tip) - p.y : p.y - max(a.bottom, .55 + .78 * tip);
    const ridge = clamp((limit - .154 + h) / limit, .51, 1);
    return [center + w * sin(angle), p.y + limit * ridge * height * (1 + .34 * (1 - height ** 2)), z];
  };
  for (const base of [0, 1]) {
    sheet(c.iron, 28, 8, (u, v) => flank(zAt(u), base + v, 0));
    const cuts = [bow, -5.8, -3.09, -1.2, .98, 3.18, end];
    for (let i = 1; i < cuts.length; i++) {
      tile(i % 3 === 1 ? c.dark : c.alloy, 4, 5, .148, (u, v, h) => {
        const z = lerp(cuts[i - 1], cuts[i], u);
        const sweep = sin(PI * (z - bow) / (end - bow)) * (v - .5) * (base ? -.93 : .93);
        return flank(z + sweep, base + .17 + v * .66, h);
      });
    }
    tile(c.dark, 22, 2, .131, (u, v, h) => flank(lerp(bow, end, u), base + .016 + v * .145, h));
    tile(c.dark, 22, 1, .115, (u, v, h) => flank(lerp(bow, end, u), base + .836 + v * .099, h));
    sheet(c.edge, 24, 1, (u, v) => flank(lerp(bow, end, u), base + .918 + v * .014, .144));
    for (const z of [-7.56, -6.13, -4.71, -3.18, -1.57, .32]) {
      sheet(c.glow, 4, 1, (u, v) => flank(z + .68 * u, base + .953 + v * .017, .157), true);
    }
  }
  // Fermeture de la pointe et de la section à la naissance de la tuyère.
  sheet(c.dark, 8, 1, (u, v) => flank(bow, (1 - v) * u + v * (2 - u), 0));
  sheet(c.iron, 8, 1, (u, v) => flank(end, v * u + (1 - v) * (2 - u), 0));
  // Rainures longitudinales et ouïes sur la tranche intérieure des armes.
  for (const offset of [.169, .744]) {
    sheet(c.recess, 24, 1, (u, v) => flank(lerp(bow + .243, 3.12, u), offset + .036 * v, .16));
    sheet(c.edge, 24, 1, (u, v) => flank(lerp(bow + .243, 3.12, u), offset + .04 + .014 * v, .16));
  }
  for (let i = 0; i < 3; i++) {
    tile(c.dark, 7, 2, .103, (u, v, h) => flank(lerp(bow + .19, 1.32, (i + u) / 3), .49 + .143 * v, .114 + h));
  }
  for (let i = 0; i < 8; i++) {
    sheet(c.recess, 1, 4, (u, v) => flank(-1.24 + .218 * i + .11 * u - .42 * v, .248 + .178 * v, .162));
  }
}

export function outriggers(b: Panels, s: number, { colors: c, lift }: HullFrame) {
  const { sheet, tile } = plating(b, s);
  const strut: Surface = (u, v, h) => {
    const w = 1.193 - .434 * v + .184 * cos(2 * PI * v);
    return [2.133 + 1.78 * v, lift + (.512 - .17 * v) * sin(PI * u) + h, .14 * v + w * (2 * u - 1)];
  };
  sheet(c.iron, 10, 6, strut);
  sheet(c.iron, 10, 6, (u, v) => {
    const [x, y, z] = strut(1 - u, v, 0);
    return [x, 2 * lift - y, z];
  });
  for (let i = 0; i < 3; i++) tile(i === 1 ? c.edge : c.alloy, 7, 2, .073,
    (u, v, h) => strut(.027 + .946 * u, (i + v) / 3, h));
  for (let i = 0; i < 5; i++) sheet(i === 2 ? c.glow : c.iron, 1, 3,
    (u, v) => strut(.34 + i * .069 + .03 * u, .296 + .219 * v, .076), i === 2);
}
